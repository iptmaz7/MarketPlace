#!/usr/bin/env bash
# Run the actual download on a fresh database, on an ephemeral loopback port.
set -euo pipefail
cd "$(dirname "$0")/.."
archive="$PWD/release/Markket.zip"
unzip -tq "$archive"
if unzip -Z1 "$archive" | grep -E '(^|/)(\.git|\.env|node_modules|obj|bin|uploads|\.vscode)(/|$)|\.(key|pem|pfx)$'; then
    echo "Unexpected local file in release" >&2
    exit 1
fi
work=$(mktemp -d)
project="markket-test-${RANDOM}-$$"
cleanup() {
    if [[ -f "$work/Markket/compose.yaml" ]]; then
        (cd "$work/Markket" && docker compose -p "$project" down --volumes --rmi local) || true
    fi
    rm -rf "$work"
}
trap cleanup EXIT
unzip -q "$archive" -d "$work"
cd "$work/Markket"
export MARKKET_PORT=0 MARKKET_DEMO=true
docker compose -p "$project" up -d --build
url="http://$(docker compose -p "$project" port api 8080)"
curl -fsS --retry 25 --retry-delay 1 --retry-all-errors "$url/health"
export API_URL="$url"
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
const url = process.env.API_URL;
const html = await (await fetch(url)).text();
const asset = html.match(/src="(\/assets\/[^"]+\.js)"/)[1];
assert.equal((await fetch(url + asset)).status, 200);
const products = await (await fetch(url + '/api/products')).json();
assert.equal(products.totalCount, 8);
for (const [role, account] of ['buyer', 'seller'].entries()) {
  const response = await fetch(url + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: account + '@markket.test', password: 'MarkketDemo!' }),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).role, role);
}
console.log('ZIP smoke test passed: web assets, catalog, buyer and seller.');
JS
