# Markket Web

[Главная](../README.md) · [HTTP API](../docs/API.md)

Клиент на React 19 и Vite 8. В готовой сборке файлы сайта раздаёт ASP.NET Core.
Отдельный сервер Vite нужен только для разработки интерфейса.

## Запуск с горячей перезагрузкой

В корне проекта запустите `docker compose up -d --build`. Затем откройте второй терминал.

```bash
cd frontend
npm ci
npm run dev
```

Откройте [localhost:5173](http://localhost:5173). Vite направляет запросы
`/api` и `/uploads` на `http://127.0.0.1:8080`. Если API запущен отдельно
через `dotnet run`, укажите его адрес при запуске Vite.

```bash
API_TARGET=http://127.0.0.1:5208 npm run dev
```

## Навигация по коду

- [App.jsx](src/App.jsx) управляет сеансом и открытыми окнами.
- [api.js](src/api.js) отправляет HTTP-запросы и обрабатывает ошибки API.
- [usePagedList.js](src/hooks/usePagedList.js) загружает страницы каталога и отзывов.
- [usePurchases.js](src/hooks/usePurchases.js) синхронизирует корзину и историю заказов.
- [SellerStudio.jsx](src/pages/SellerStudio.jsx) отвечает за управление товарами и изображениями.

`npm run lint` проверяет код. `npm run build` собирает статические файлы в `dist/`.
