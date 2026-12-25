# HTTP API

[Project overview](../README.md) · [HTTP request examples](../Markket.http) · [Swagger UI](http://localhost:8080/swagger)

Docker Compose exposes the API at `http://localhost:8080`. The default `dotnet run` profile uses port 5208. In Development, the OpenAPI document is available at `/openapi/v1.json`.

```bash
curl 'http://localhost:8080/api/products?category=1&pageSize=4'
```

## Accounts and sessions

Registration has three steps. Request a code, verify it and pass the returned `registrationToken` to the registration endpoint. Set `role` to `0` for a buyer or `1` for a seller. After registration or login, send the `Marketplace.Auth` cookie with subsequent requests.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/registration/send-code` | Request a six-digit email code. |
| POST | `/api/registration/verify-code` | Exchange a valid code for a registration token. |
| POST | `/api/registration/register` | Create an account and start a session. |
| POST | `/api/login` | Sign in with an email address and password. |
| GET | `/api/login/me` | Return the current user or HTTP 401 if the session is missing. |
| POST | `/api/login/logout` | End the session. |

## Products

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/products` | Public, paginated catalog |
| GET | `/api/products/{id}` | Public, single listing |
| POST | `/api/products` | Sellers |
| PUT | `/api/products/{id}` | Listing owner |
| DELETE | `/api/products/{id}` | Listing owner |
| POST | `/api/products/{id}/image` | Listing owner, multipart form field `image` |

The catalog supports `search`, `category`, `minPrice`, `maxPrice`, `authorId`, `page` and `pageSize`. Repeat `ids` to request up to 100 specific products. Search matches names and descriptions case-insensitively. The default page size is 20 and the maximum is 100.

Each product includes `averageRating` and `reviewCount`. Prices accept up to two decimal places. Category values are `0` Other, `1` Electronics, `2` Clothing, `3` Home, `4` Beauty and `5` Accessories.

## Reviews

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/reviews` | List reviews with optional `productId`, `rating`, `page` and `pageSize` filters. |
| GET | `/api/reviews/{id}` | Read one review. |
| POST | `/api/reviews` | Create a review with `productId`, `rating` and `comment`. |
| PUT | `/api/reviews/{id}` | Update your own rating and comment. |
| DELETE | `/api/reviews/{id}` | Delete your own review. |
| GET | `/api/products/{productId}/reviews` | List reviews for a product. |
| GET | `/api/products/{productId}/rating` | Get the average rating and review count. |

Writing a review requires a session. Each user can leave one review per product with a rating from 1 to 5.

## Cart and orders

All cart and order endpoints require a session and operate on the signed-in user's data.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/cart` | Read the cart, including product names and prices. |
| POST | `/api/cart/items` | Add `quantity` units of `productId`. |
| POST | `/api/cart/items/{productId}/decrement` | Remove one unit. |
| DELETE | `/api/cart/items/{productId}` | Remove the entire cart line. |
| POST | `/api/orders` | Create an order at current prices and clear the cart. |
| GET | `/api/orders` | Read order history, newest first. |
