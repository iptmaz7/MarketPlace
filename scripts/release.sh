#!/usr/bin/env bash
# Build only from an explicit set of source files. Never copy a developer's .env,
# local uploads, build caches or an existing publish directory into a release.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
src="$work/Markket"
mkdir -p "$src" release
sources=(
  .dockerignore .env.example .gitattributes .gitignore .github/workflows/*.yml
  README.md ARCHITECTURE.md docs/*.md docs/images/*.png
  Dockerfile compose.yaml Markket.csproj Markket.http Program.cs
  appsettings.json appsettings.Development.json Properties/launchSettings.json
  Controllers/*.cs DTOs/*.cs Data/*.cs Entities/*.cs Migrations/*.cs Services/*.cs
  frontend/.gitignore frontend/.oxlintrc.json frontend/README.md
  frontend/index.html frontend/package.json frontend/package-lock.json frontend/vite.config.js
  frontend/public/favicon.svg frontend/src/*.{js,jsx,css}
  frontend/src/components/*.jsx frontend/src/pages/*.jsx frontend/src/{hooks,utils}/*.js
  scripts/*.sh tests/*.sh tests/*.mjs
)
for file in "${sources[@]}"; do
    [[ -f "$file" && ! -L "$file" ]] || { echo "Missing or unsafe input: $file" >&2; exit 1; }
    mkdir -p "$src/$(dirname "$file")"
    cp "$file" "$src/$file"
done

# Keep generated files outside the source tree.
cp -R "$src" "$work/build"
(
    cd "$work/build/frontend"
    npm ci --no-fund --no-audit
    npm run build
)
mv "$work/build/frontend/dist" "$work/build/wwwroot"
dotnet publish "$work/build/Markket.csproj" -c Release -o "$src/app" -p:UseAppHost=false -p:DebugType=None
test -s "$src/app/wwwroot/index.html"
test -s "$src/app/Markket.dll"

# Compose picks the prebuilt bundle by default. The original source Dockerfile
# stays available with "docker compose -f compose.yaml up --build".
cat > "$src/compose.override.yaml" <<'YAML'
name: markket-demo
services:
  api:
    build: ./app
YAML
cat > "$src/app/Dockerfile" <<'DOCKER'
FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
COPY . .
ENTRYPOINT ["dotnet", "Markket.dll"]
DOCKER
(cd "$work" && zip -q -r Markket.zip Markket)
mv "$work/Markket.zip" release/Markket.zip
echo "Created release/Markket.zip"
