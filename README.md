<div align="center">

# rb cart: Enterprise Retail E-Commerce Platform

A full-stack store with a customer shop, an admin back office, warehouse operations and a supplier portal.<br>
Spring Boot API · React and Angular frontends · PostgreSQL · Redis · Docker

**[Open the live demo](https://yuvi-sharma07.github.io/Enterprise-Retail-E-Commerce-Platform/)** · [Mirror on Vercel](https://enterprise-ecommerce-system.vercel.app/) · [Benchmarks](benchmarks/README.md) · [Run it locally](#quick-start)

[![CI](https://github.com/Yuvi-Sharma07/Enterprise-Retail-E-Commerce-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/Yuvi-Sharma07/Enterprise-Retail-E-Commerce-Platform/actions/workflows/ci.yml)
[![Live demo](https://github.com/Yuvi-Sharma07/Enterprise-Retail-E-Commerce-Platform/actions/workflows/pages.yml/badge.svg)](https://yuvi-sharma07.github.io/Enterprise-Retail-E-Commerce-Platform/)
![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F)
![React](https://img.shields.io/badge/React-19-61DAFB)
![Angular](https://img.shields.io/badge/Angular-22-DD0031)
![Lighthouse](https://img.shields.io/badge/Lighthouse-95%20mobile%20%C2%B7%20100%20desktop-0cce6b)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<img src="docs/screenshots/home.jpg" alt="The rb cart home page: a 'Fewer things. Better made.' hero with a chair, a lamp and a mug" width="900">

</div>



Open the **[live demo](https://yuvi-sharma07.github.io/Enterprise-Retail-E-Commerce-Platform/)** and sign in with one of the buttons on the login page:

| Role | Email | Password | What to try |
|---|---|---|---|
| Customer | customer@ecomm.com | customer123 | Search "shoes under 80", add to cart, pay with code `SUMMER20` |
| Admin | admin@ecomm.com | admin123 | See your order in revenue, edit products, moderate reviews |
| Warehouse manager | manager@ecomm.com | manager123 | Receive a supplier shipment, transfer stock between warehouses |
| Supplier | supplier@ecomm.com | supplier123 | Ship a purchase order with a tracking number |

> The live demo is a static build on GitHub Pages. In demo mode the React app swaps its HTTP layer for an in-browser mock of the API, seeded from the real backend's data and saved in `localStorage`, so every flow works without a server and nothing leaves your browser. **Reset demo** in the top bar restores the original data. Run it with Docker (below) to use the real Spring Boot backend.

## Highlights

- **Four roles, four workspaces.** Customers shop, admins run the catalog and analytics, warehouse managers move stock, suppliers fulfil purchase orders. Every API route is protected with JWT and `@PreAuthorize` role checks.
- **Complete order lifecycle.** Cart and save-for-later, coupons, Stripe payment intents, stock reserved at payment, then Pending → Confirmed → Packed → Shipped → Delivered, with cancel and return.
- **Inventory across warehouses.** Per-warehouse stock with low-stock alerts, transfers, and supplier purchase orders that add stock when they are received.
- **Natural-language search.** "running shoes under 150" becomes a category plus a price cap. Filters live in the URL, so any results page can be shared.
- **Admin analytics.** Revenue and order KPIs, a sales forecast, best sellers, an audit log, and Excel or PDF exports.
- **Fast.** The catalog serves 2,040 requests per second after an N+1 query fix (2.4× faster), and the storefront scores 95 on mobile and 100 on desktop in Lighthouse. See [Benchmarks](#benchmarks).
- **Secure by default.** BCrypt passwords, refresh tokens, email verification, password reset, and a test that keeps password hashes and tokens out of every JSON response.
- **Two frontends, one API, one design.** A React 19 storefront and an Angular 22 app (standalone components and signals) share the same design system and talk to the same backend.

## Screenshots

| | |
|---|---|
| <img src="docs/screenshots/catalog.jpg" alt="Product grid with category tabs"> | <img src="docs/screenshots/product.jpg" alt="Product page for a smartwatch"> |
| **Catalog**: category tabs, filters and sorting | **Product page**: stock, reviews, related products |
| <img src="docs/screenshots/cart.jpg" alt="Cart with three items and an order summary"> | <img src="docs/screenshots/orders.jpg" alt="Order history with status trackers"> |
| **Cart**: quantities, save for later | **Orders**: live status tracker, cancel and return |
| <img src="docs/screenshots/admin.jpg" alt="Admin dashboard with revenue, orders and a sales chart"> | <img src="docs/screenshots/warehouse.jpg" alt="Warehouse dashboard with stock levels and a transfer form"> |
| **Admin**: KPIs, forecast, best sellers | **Warehouse**: stock per site, transfers, purchase orders |
| <img src="docs/screenshots/supplier.jpg" alt="Supplier portal listing purchase orders"> | <img src="docs/screenshots/home-dark.jpg" alt="The home page in dark mode"> |
| **Supplier portal**: ship purchase orders | **Dark mode**: follows the system setting |

## Benchmarks

Measured on a 4 vCPU, 16 GB machine against the full Docker stack. Full method and results are in [benchmarks/README.md](benchmarks/README.md).

| API route (50 connections) | Requests/s | p99 |
|---|---:|---:|
| Catalog page, 12 products | 2,040 | 192 ms |
| Search with a price filter | 3,075 | 209 ms |
| Product details | 3,545 | 197 ms |
| Categories (cached) | 7,420 | 182 ms |
| Cart, signed in | 1,723 | 217 ms |

| Frontend | Result |
|---|---|
| Lighthouse, mobile | 95 performance · 100 accessibility · 100 best practices · 100 SEO |
| Lighthouse, desktop | 100 · 100 · 100 · 100 |
| JavaScript on first load | 117 KB gzip, down from 223 KB once the staff dashboards were lazy-loaded |

## Architecture

```text
  React storefront (:80)        Angular app (:81)        Live demo (GitHub Pages)
            │                          │                 React + in-browser mock API
            └────────────┬─────────────┘
                         ▼
          Spring Boot 3.5 REST API (:8080)
   Spring Security + JWT · JPA/Hibernate · OpenAPI
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
         PostgreSQL 15          Redis 7 (cache)
```

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security, JWT (jjwt), Spring Data JPA, Bean Validation, springdoc OpenAPI, Stripe, ZXing barcodes, Apache POI and OpenPDF exports |
| Data | PostgreSQL in Docker, H2 in the `dev` profile, Redis for caching |
| React frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, Recharts, Lucide icons |
| Angular frontend | Angular 22 standalone components and signals, HttpClient interceptors, route guards |
| Delivery | Docker Compose, GitHub Actions CI (backend tests, lint, builds, Angular tests), GitHub Pages for the demo |

<details>
<summary><b>Project structure</b></summary>

```text
.
├── backend/                 Spring Boot API
│   └── src/main/java/com/enterprise/ecommerce/
│       ├── config/          security, CORS, cache, seed data
│       ├── controller/      15 REST controllers
│       ├── dto/  model/  repository/  service/
│       ├── exception/       global error handling
│       └── security/        JWT filter and token service
├── frontend/                React storefront and dashboards
│   └── src/
│       ├── components/  context/  lib/  pages/  services/
│       └── demo/            in-browser mock API for the live demo
├── frontend-angular/        Angular app
├── benchmarks/              API load test and results
├── docs/screenshots/
├── .github/workflows/       CI and the Pages deploy
└── docker-compose.yml
```
</details>

<details>
<summary><b>API overview</b></summary>

All routes are under `/api`. Swagger UI is at http://localhost:8080/swagger-ui.html.

| Area | Routes |
|---|---|
| Auth | `POST /auth/login`, `/auth/register`, `/auth/refresh-token`, `/auth/forgot-password`, `/auth/reset-password`, `GET /auth/verify` |
| Catalog | `GET /products` (search, filters, paging), `GET /products/{id}`, `/products/frequently-viewed`, `/products/categories`, `/products/brands`; admin `POST`/`PUT`/`DELETE` |
| Cart and wishlist | `GET /cart/{customerId}`, `POST /cart/{id}/add`, `PUT /cart/{id}/update`, `POST /cart/{id}/toggle-save`, `DELETE /cart/{id}/remove`; `/wishlist/...` |
| Orders | `POST /orders/checkout`, `POST /orders/{id}/pay`, `/cancel`, `/return`, `PUT /orders/{id}/status`, `GET /orders/customer/{customerId}` |
| Reviews and coupons | `GET /reviews/product/{id}`, `POST /reviews`, `PUT /reviews/{id}/approve`; `GET /coupons/validate` |
| Inventory | `GET /warehouses`, `/warehouses/{id}/stock`, `POST /warehouses/transfer`, `GET /inventory/low-stock` |
| Suppliers | `GET /suppliers`, `GET /suppliers/pos`, `POST /suppliers/pos`, `PUT /suppliers/pos/{id}/status`, `PUT /suppliers/pos/{id}/ship` |
| Admin | `GET /dashboard/kpis`, `/dashboard/forecast`, `/audit-logs`, `/export/excel`, `/export/pdf` |
</details>

## Quick start

### With Docker (recommended)

```bash
git clone https://github.com/Yuvi-Sharma07/Enterprise-Retail-E-Commerce-Platform.git
```

```bash
cd Enterprise-Retail-E-Commerce-Platform
```

```bash
docker compose up --build
```

- React storefront: http://localhost
- Angular app: http://localhost:81
- API and Swagger UI: http://localhost:8080/swagger-ui.html

On first start the backend seeds 31 products in 7 categories, two warehouses, two suppliers with purchase orders, the demo accounts above, and the coupons `SUMMER20` (20% off) and `WELCOME10` ($10 off). Product photos ship with the backend, so no external image host is needed. To reseed from scratch, run `docker compose down -v` and start again.

### Without Docker

Backend (Java 21). The default `dev` profile uses in-memory H2, so PostgreSQL and Redis are not needed:

```bash
cd backend && ./mvnw spring-boot:run
```

React (Node.js 22.22+ or 24.15+):

```bash
cd frontend && npm install && npm run dev
```

Angular:

```bash
cd frontend-angular && npm install && npm start
```

### Build the demo yourself

```bash
cd frontend && VITE_DEMO=true npm run build
```

On every push to `master` the demo is deployed twice: the [Pages workflow](.github/workflows/pages.yml) publishes it to GitHub Pages, and Vercel builds it from [`frontend/vercel.json`](frontend/vercel.json). Both copy the product images from the backend into the build.

<details>
<summary><b>Environment variables (prod profile)</b></summary>

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/ecomm
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=postgres

SPRING_DATA_REDIS_HOST=localhost
SPRING_DATA_REDIS_PORT=6379
SPRING_DATA_REDIS_PASSWORD=
SPRING_DATA_REDIS_SSL_ENABLED=false

JWT_SECRET=your_long_random_secret
CORS_ALLOWED_ORIGINS=http://localhost,http://localhost:81

STRIPE_SECRET_KEY=
MAIL_HOST=smtp.gmail.com
MAIL_USERNAME=
MAIL_PASSWORD=
```

The React app reads `VITE_API_URL` at build time (default `http://localhost:8080`).
</details>

## Testing

```bash
cd backend && ./mvnw test
```

```bash
cd frontend && npm run lint && npm run build
```

```bash
cd frontend-angular && npx ng test --watch=false
```

Backend tests cover authentication, orders, the application context and JSON exposure of sensitive fields. CI runs all three suites on every push and pull request.

## Roadmap

- Razorpay alongside Stripe
- Elasticsearch for catalog search
- Kafka events for orders and stock
- Real-time notifications over WebSockets
- Recommendations from purchase history
- Social login
- Kubernetes manifests

## License

The code is released under the [MIT License](LICENSE).

The product photos in `backend/src/main/resources/static/images/products/` are from [Unsplash](https://unsplash.com) and are used under the [Unsplash License](https://unsplash.com/license). They are not covered by the MIT License.

## Author

**Yuvraj Sharma**, Computer Science student and full-stack developer.

If this project helped you, consider giving it a star.
