<div align="center">
  <h1>Markket</h1>
  <p>A full-stack marketplace with a storefront, a seller workspace and order history.</p>
  <p><strong>React 19</strong> · ASP.NET Core 9 · Entity Framework Core · PostgreSQL 17 · Redis · Docker Compose</p>
  <p>
    <a href="https://github.com/iptmaz7/MarketPlace/releases/latest/download/Markket.zip"><strong>Download Markket.zip</strong></a> ·
    <a href="#quick-start">Quick start</a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="ARCHITECTURE.md">Architecture</a> ·
    <a href="docs/API.md">HTTP API</a>
  </p>
</div>

![Markket storefront with product search and category navigation](docs/images/storefront.png)

Markket lets you try both sides of a purchase. Sign in as a seller to publish a listing, upload a photo and set a price. Switch to the buyer account to find the item, read reviews and place an order. The demo saves orders in PostgreSQL without collecting payments or arranging shipping.

## Quick start

You only need **Docker with Docker Compose**. [Download the latest release](https://github.com/iptmaz7/MarketPlace/releases/latest/download/Markket.zip), extract it and open a terminal in the folder containing `compose.yaml`.

```bash
docker compose up -d --build
```

Open **[the storefront](http://localhost:8080)** or [Swagger UI](http://localhost:8080/swagger). The first launch downloads the container images, applies database migrations and adds eight products and three reviews to an empty database.

The ZIP includes the compiled React client, the ASP.NET Core API and the source code. The same command works in a Git checkout, where Docker builds the application from source.

### Try both accounts

Select **Log in**. Both demo accounts use the password `MarkketDemo!`.

| Role | Email | Try it |
| --- | --- | --- |
| Buyer | `buyer@markket.test` | Search for **Orbit Headphones**, add them to the cart and select **Cart → Place Order**. Open **History** to see the purchase. |
| Seller | `seller@markket.test` | Open **Sell → Edit**. Change the price or upload a JPEG or PNG up to 5 MB. Check the updated listing in the catalog. |

To create a new account, select **Log in → Register**. The local demo prints the six-digit verification code in the API log.

```bash
docker compose logs -f api
```

Press `Ctrl+C` to stop following the log. Run `docker compose down` to stop the demo and keep your data.

> **Local use only.** The demo uses public credentials and binds to `127.0.0.1`. If port 8080 is busy, add `MARKKET_PORT=8088` to a file named `.env` beside `compose.yaml`, run the start command again and open [localhost:8088](http://localhost:8088). If you have an existing database, [check for duplicate accounts](docs/DEVELOPMENT.md#upgrading-an-existing-database) before starting.

## Screenshots

| Product catalog | Shopping cart | Seller workspace |
| :---: | :---: | :---: |
| [![Products with prices and ratings](docs/images/catalog.png)](docs/images/catalog.png) | [![Two items in the shopping cart](docs/images/cart.png)](docs/images/cart.png) | [![Editing a product in the seller workspace](docs/images/seller.png)](docs/images/seller.png) |

## How it works

```mermaid
flowchart LR
    UI["React · Vite"] -->|HTTP and session cookie| API["ASP.NET Core"]
    API -->|EF Core| DB[("PostgreSQL")]
    API -->|Verification codes and tickets| Cache[("Redis")]
    API -->|Product photos| Volume["Uploads volume"]
```

- **Checkout.** [CartService](Services/CartService.cs) serializes cart changes for each buyer. A single transaction creates the order and clears the cart. Each order keeps the product names and prices at checkout, even if a seller later deletes a listing.
- **Catalog.** [EF Core queries](Data/CatalogQueries.cs) filter listings by name, description, category and price. One HTTP request returns a page of products with average ratings and review counts.
- **Accounts.** [RegistrationCodes](Services/RegistrationCodes.cs) limits repeat sends and verification attempts. The API stores bcrypt password hashes and checks the seller's role and ownership before allowing changes to a listing.
- **Frontend.** The [React client](frontend/README.md) cancels stale searches, stores favorites in the browser and restores sessions using a cookie. ASP.NET Core serves the compiled client and the API from the same origin.

## Testing and releases

The [12 integration tests](tests/marketplace.test.mjs) make HTTP requests against a running API with temporary PostgreSQL and Redis containers. They cover concurrent cart updates, duplicate checkout requests, access control and order history after a product is deleted.

To run the suite locally, install Bash, Docker, the .NET 9 SDK and Node.js 22, then run the following command from the repository root.

```bash
bash tests/integration.sh
```

[GitHub Actions](https://github.com/iptmaz7/MarketPlace/actions/workflows/backend.yml) builds the API and client, runs the tests and starts the extracted ZIP with Docker Compose. For version tags matching `v*`, the [release workflow](.github/workflows/backend.yml) publishes that tested ZIP on [GitHub Releases](https://github.com/iptmaz7/MarketPlace/releases).

[Development guide](docs/DEVELOPMENT.md) · [HTTP request examples](Markket.http) · [Design decisions and limitations](ARCHITECTURE.md)
