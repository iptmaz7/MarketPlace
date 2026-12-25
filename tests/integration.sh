#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

work=$(mktemp -d)
cleanup() {
    if [[ -n ${server:-} ]]; then
        kill "$server" 2>/dev/null || true
        wait "$server" || true
    fi
    if [[ -n ${pg:-} ]]; then docker rm -f "$pg" >/dev/null || true; fi
    if [[ -n ${redis:-} ]]; then docker rm -f "$redis" >/dev/null || true; fi
    rm -rf "$work"
}
trap cleanup EXIT

dotnet publish Markket.csproj -c Release -o "$work/api" "$@"
if [[ -f frontend/dist/index.html ]]; then
    mkdir -p "$work/api/wwwroot"
    cp -R frontend/dist/. "$work/api/wwwroot/"
    export TEST_FRONTEND=1
fi
pg=$(docker run -d --rm -p 127.0.0.1::5432 -e POSTGRES_PASSWORD=integration postgres:17-alpine)
redis=$(docker run -d --rm -p 127.0.0.1::6379 redis:7.4-alpine)
for i in {1..60}; do
    if docker exec "$pg" pg_isready -h 127.0.0.1 -U postgres >/dev/null &&
        docker exec "$redis" redis-cli ping | grep -q PONG; then break; fi
    if [[ $i == 60 ]]; then echo "Test databases did not start" >&2; exit 1; fi
    sleep 0.5
done
export ConnectionStrings__DefaultConnection="Host=127.0.0.1;Port=$(docker port "$pg" 5432 | cut -d: -f2);Database=postgres;Username=postgres;Password=integration"
export ConnectionStrings__Redis="$(docker port "$redis" 6379)"
export ASPNETCORE_ENVIRONMENT=Development DOTNET_ENVIRONMENT=Development
export Email__Provider=Console
export API_LOG="$work/api.log"
(cd "$work/api" && exec dotnet Markket.dll --urls http://127.0.0.1:0) >"$API_LOG" 2>&1 &
server=$!
for i in {1..120}; do
    API_URL=$(sed -n 's/.*Now listening on: \(http:\/\/127.0.0.1:[0-9]*\).*/\1/p' "$API_LOG" | head -1)
    if [[ -n "$API_URL" ]]; then break; fi
    if ! kill -0 "$server" 2>/dev/null; then break; fi
    sleep 0.25
done
if [[ -z "$API_URL" ]]; then tail -50 "$API_LOG"; exit 1; fi
export API_URL
node --test tests/*.test.mjs
