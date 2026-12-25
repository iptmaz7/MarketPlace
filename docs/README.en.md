# Markket

[Русский](../README.md) · [Releases](https://github.com/iptmaz7/MarketPlace/releases) · [API examples](../Markket.http)

A full-stack marketplace built with **React 19, ASP.NET Core 9, EF Core, PostgreSQL and Redis**. Sellers manage listings and photos. Buyers browse the catalog, save favorites, write reviews and place orders. The demo records orders without charging a payment method or arranging shipment.

![Markket storefront](images/storefront.png)

## Run locally

Download **Markket.zip** from Releases and extract it. From the directory containing `compose.yaml`, run the following command with Docker Compose installed.

```bash
docker compose up -d --build
```

Open [the store](http://localhost:8080) or [Swagger UI](http://localhost:8080/swagger). The release includes the published API and React bundle. The same command builds both from source in a Git checkout.

| Account | Email | Try it |
| --- | --- | --- |
| Buyer | `buyer@markket.test` | Add two products to the cart, place an order and open History. |
| Seller | `seller@markket.test` | Select Sell to create a listing, upload a photo or change a price. |

Both local accounts use `MarkketDemo!`. An empty development database starts with eight products and three reviews. To register another user, read the email code with `docker compose logs -f api`. Use `docker compose down` to stop the demo and retain the data.

| Catalog | Cart | Seller workspace |
| --- | --- | --- |
| ![Catalog](images/catalog.png) | ![Cart](images/cart.png) | ![Seller workspace](images/seller.png) |

## Engineering highlights

- [CartService](../Services/CartService.cs) serializes cart mutations per buyer in PostgreSQL. Checkout saves the order, its price snapshot and cart changes in one transaction.
- [CatalogQueries](../Data/CatalogQueries.cs) returns review counts and average ratings in the product list response.
- [RegistrationCodes](../Services/RegistrationCodes.cs) uses Redis for verification timeouts, attempt limits and single-use registration tickets.
- [GitHub Actions](../.github/workflows/backend.yml) runs the [HTTP integration suite](../tests/marketplace.test.mjs) and tests the extracted archive before publishing tagged releases.

The local Compose configuration uses public demo credentials and development logging. Keep it on localhost. Before upgrading an existing database, check for duplicate emails and usernames ignoring case using the [preflight queries](DEVELOPMENT.md#перед-обновлением-существующей-базы).
