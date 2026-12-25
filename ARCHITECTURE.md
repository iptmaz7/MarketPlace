# Markket architecture

[Project overview](README.md) · [Development guide](docs/DEVELOPMENT.md) · [HTTP API](docs/API.md)

## Responsibilities

| Area | Implementation | Behavior |
| --- | --- | --- |
| Cart and checkout | [CartService](Services/CartService.cs) | PostgreSQL serializes writes for each buyer. |
| Registration | [RegistrationCodes](Services/RegistrationCodes.cs), [RegistrationController](Controllers/RegistrationController.cs) | Redis limits code requests and verification attempts. Unique PostgreSQL indexes prevent duplicate accounts during concurrent requests. |
| Sessions | [UserSession](Services/UserSession.cs), [LoginController](Controllers/LoginController.cs) | Login and registration issue the same claims. The browser restores the current account through the session cookie. |
| Catalog | [CatalogQueries](Data/CatalogQueries.cs) | Filters run before pagination. Rating summaries include all reviews for each product. |
| Images | [ImageStorageService](Services/ImageStorageService.cs), [ProductsController](Controllers/ProductsController.cs) | EF Core checks the original URL during replacement. The server removes the old file after saving the database change. |
| Client | [usePagedList](frontend/src/hooks/usePagedList.js), [usePurchases](frontend/src/hooks/usePurchases.js) | Filter changes cancel stale requests. Cart lines include names and prices independently of the visible catalog page. |

## Design decisions and regression tests

### One transaction per cart change

Concurrent requests previously created duplicate carts or lost quantity updates. Each writer now locks the buyer's row with `FOR NO KEY UPDATE` before reading the cart. That row exists even before the first item is added. Buyers can still modify different carts independently. Future cart writers must acquire locks in the same order.

A second product in a tracked cart previously caused an HTTP 500 because the new line already had a GUID. The service now marks it as a new entity using `CartItems.Add`. Decrementing a quantity also uses one request, so a failed second request can no longer remove an entire line.

Checkout snapshots each product's name and current price, saves the order and clears the cart in the same transaction. Deleting a listing later leaves order history intact. The [integration suite](tests/marketplace.test.mjs) covers concurrent updates, double checkout and adding items after checkout.

### Registration across Redis and PostgreSQL

A username conflict used to consume the registration ticket. The API now deletes the ticket after committing the user. A buyer or seller can choose a different name while the ticket remains valid. If Redis is unavailable after the commit, the unique email index prevents a second account from being created.

### Catalog and listing updates

The client previously requested up to 100 separate rating summaries and searched only the first page. A catalog page now takes one HTTP request. EF Core counts matching products and fetches the requested page with rating aggregates.

Listing creation and image upload are separate operations. If an upload fails after creation, the seller form switches to editing the saved listing so that retrying the upload does not create a duplicate product.

## Deployment considerations

| Priority | Risk | Follow-up |
| --- | --- | --- |
| High | Existing accounts may differ only in letter case. The API applies migrations at startup. | [Check for duplicate accounts](docs/DEVELOPMENT.md#upgrading-an-existing-database) before upgrading. Run migrations in a dedicated deployment step when hosting multiple API instances. |
| High | A seller can change the price between cart display and checkout. The order uses the price at checkout. | Decide when buyers must confirm a changed total. The server could compare an expected total or validate a cart version. |
| High | Login and code requests across different addresses lack a shared rate limit. A cookie may retain an old role. | Configure application or proxy limits and define a session revocation policy before public deployment. |
| Medium | Upload checks cover size and signature. File operations and database writes can fail independently and leave orphaned images. | Validate image decoding and dimensions. For multiple instances, use shared storage and reconcile files with database records. |
| Medium | Order history loads in full. Substring matching with `ILIKE` may become expensive as the catalog grows. | Introduce backward-compatible history pagination and measure query plans at realistic data volumes. |
| Medium | `/health` checks process liveness. Live SMTP delivery and resilience under load remain unverified. | Add dependency readiness checks and exercise external failures in a staging environment. |
