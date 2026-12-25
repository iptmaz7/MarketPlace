# Development and configuration

[Project overview](../README.md) · [HTTP API](API.md) · [Architecture](../ARCHITECTURE.md)

## Build from source

```bash
docker compose -f compose.yaml up -d --build
```

Specifying `compose.yaml` selects the source Dockerfile even inside an extracted release. Without that flag, the release uses `compose.override.yaml` and the compiled application in `app/`. To stop the source build, run `docker compose -f compose.yaml down`.

Copy [the example configuration](../.env.example) to `.env` in the project root to override local defaults.

| Variable | Effect |
| --- | --- |
| `MARKKET_PORT` | Change the host port from 8080 to another port, such as 8088. |
| `MARKKET_DEMO` | Set to `false` to skip demo data when initializing an empty database. Existing data stays intact. |
| `POSTGRES_PASSWORD` | Set a local database password before initializing the PostgreSQL volume. |

PostgreSQL and Redis communicate over the internal Compose network. Only the application port is published to the host, on `127.0.0.1`.

## Upgrading an existing database

The API applies migrations at startup. Migration `20261225145548_MarketplaceQueryIndexes` creates unique indexes on `lower("Email")` and `lower("UserName")`. Check an existing database for duplicates before upgrading.

```sql
SELECT lower("Email"), count(*) FROM "Users"
GROUP BY lower("Email") HAVING count(*) > 1;

SELECT lower("UserName"), count(*) FROM "Users"
GROUP BY lower("UserName") HAVING count(*) > 1;
```

If either query returns rows, resolve the conflicts before starting the API. The migration stops on duplicates and leaves the accounts intact. Schedule a maintenance window for large databases because index creation can block writes. A new database needs no manual preparation.

## Run the API without Compose

Start PostgreSQL and Redis locally. Adjust the connection strings to match those services. The following example uses Bash and the .NET 9 SDK.

```bash
export ASPNETCORE_ENVIRONMENT=Development
export ConnectionStrings__DefaultConnection='Host=localhost;Port=5432;Database=marketplace;Username=marketplace;Password=change-me'
export ConnectionStrings__Redis='localhost:6379'
dotnet restore Markket.csproj
dotnet run --project Markket.csproj
```

The default profile listens on `http://localhost:5208`. To populate an empty database, set `Demo__Enabled=true` in Development before startup. See the [sample requests](../Markket.http) and [Vite setup guide](../frontend/README.md).

To create a new migration after changing the EF Core model, install the matching `dotnet-ef` tool and run `dotnet ef migrations add MigrationName`.

## Production email delivery

Use HTTPS, the Production environment and private credentials for external deployments. Keep demo accounts and development logs local. Production sends email codes through SMTP and never logs them.

```text
Email__Provider=Smtp
Email__FromAddress=no-reply@example.com
Email__FromName=Markket
Email__SmtpHost=smtp.example.com
Email__SmtpPort=587
Email__SmtpUser=user
Email__SmtpPassword=replace-with-a-secret
Email__EnableSsl=true
```

If email delivery is unavailable, the code request returns `503 Service Unavailable` without revealing the code.

## Build and test

Install Bash, Docker, the .NET 9 SDK and Node.js 22 with npm.

```bash
dotnet build Markket.csproj -c Release -warnaserror
(cd frontend && npm ci && npm run lint -- --deny-warnings && npm run build)
bash tests/integration.sh --no-build
```

The integration script starts temporary PostgreSQL and Redis containers on free loopback ports, publishes the API to a temporary directory and tests it over HTTP. It removes those containers and the temporary directory on exit. It works independently of your running Compose stack and local `.env` file.

For an API-only run, use `bash tests/integration.sh`. If `frontend/dist` exists, the suite also checks that the server delivers the client bundle.

## Create and verify a release

On Linux, add Docker Compose, zip, unzip and curl to the tools listed above.

```bash
bash scripts/release.sh
bash tests/release.sh
```

The packaging script builds `release/Markket.zip` from an isolated copy of the source. The release test extracts that archive, starts a temporary Compose project and checks the HTML page, JavaScript bundle, product catalog and both demo accounts. It removes its own containers and volumes afterward.

[GitHub Actions](../.github/workflows/backend.yml) runs on pushes and pull requests to `main`, `Backend` and `master`, on version tags and on manual dispatch. Each successful build exposes the ZIP as a workflow artifact. A version tag such as `v1.0.1` also publishes the tested archive as a GitHub Release. Use a new tag for each version.
