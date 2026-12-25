# Markket Web

[Project overview](../README.md) · [HTTP API](../docs/API.md) · [Development guide](../docs/DEVELOPMENT.md)

The storefront and seller workspace use React 19 and Vite 8. ASP.NET Core serves the compiled client in the release bundle. Use the Vite development server for hot reloading while editing the UI.

## Run the development server

Start the backend stack from the repository root with `docker compose up -d --build`. Open a second terminal and run the following commands with Node.js 22 and npm installed.

```bash
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Vite proxies `/api` and `/uploads` to `http://127.0.0.1:8080`. This keeps the storefront and API on the same origin from the browser's perspective.

If you run the API separately with `dotnet run`, point Vite at the API's development port.

```bash
API_TARGET=http://127.0.0.1:5208 npm run dev
```

## Code map

| File | Responsibility |
| --- | --- |
| [App.jsx](src/App.jsx) | Restores the current session and coordinates dialogs and actions after login. |
| [api.js](src/api.js) | Sends HTTP requests and extracts messages from API errors. |
| [usePagedList.js](src/hooks/usePagedList.js) | Loads catalog and review pages and cancels stale requests. |
| [usePurchases.js](src/hooks/usePurchases.js) | Keeps the cart and order history in sync with the API. |
| [SellerStudio.jsx](src/pages/SellerStudio.jsx) | Manages product listings, prices and image uploads. |

## Check and build

```bash
npm run lint -- --deny-warnings
npm run build
```

Vite writes the production files to `dist/`. The [release script](../scripts/release.sh) packages these files with the API under `app/wwwroot/`.
