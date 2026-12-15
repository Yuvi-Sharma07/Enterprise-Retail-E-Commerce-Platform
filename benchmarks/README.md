# Benchmarks

Measured on 15 December 2026 on one machine (4 vCPU Intel Xeon, 16 GB RAM), with the full `docker-compose` stack (Spring Boot 3.5 on Java 21, PostgreSQL 15, Redis 7). The load generator ran on the same machine, so it competed with the stack for CPU. Treat the numbers as a baseline to compare against, not as production capacity.

## API throughput and latency

50 concurrent connections, 15 seconds per route after a warm-up, using [autocannon](https://github.com/mcollina/autocannon).

| Route | Requests/s | p50 (ms) | p97.5 (ms) | p99 (ms) | Errors |
|---|---:|---:|---:|---:|---:|
| Catalog page, 12 products: `GET /api/products` | 2,040 | 76 | 172 | 192 | 0 |
| Search with price filter: `GET /api/products?query=…&maxPrice=…` | 3,075 | 77 | 189 | 209 | 0 |
| Product details: `GET /api/products/{id}` | 3,545 | 73 | 180 | 197 | 0 |
| Categories: `GET /api/products/categories` | 7,420 | 80 | 166 | 182 | 0 |
| Cart, signed in: `GET /api/cart/{id}` | 1,723 | 77 | 197 | 217 | 0 |
| Product image (static file) | 2,883 | 82 | 188 | 218 | 0 |
| Login: `POST /api/auth/login` | 61 | 814 | 1,535 | 2,111 | 0 |

There were no errors or timeouts in any run.

- **Login is slow on purpose.** Each sign-in runs one BCrypt password check, which is designed to be expensive so that stolen password hashes are hard to crack.
- **Categories are fastest** because the list is cached (`@Cacheable`).

### The N+1 fix

The first run showed the catalog page far behind every other read route. Each product in a page triggered its own inventory query, so a 12-product page made 13 queries. `ProductService` now loads stock for the whole page in one `findByProductIdIn` query.

| Catalog page | Before | After |
|---|---:|---:|
| Requests/s | 850 | **2,040** (2.4×) |
| p50 latency | 91 ms | 76 ms |
| p99 latency | 255 ms | 192 ms |

## Frontend

### Lighthouse

Lighthouse 12 run against the home page of the static demo build, served with gzip as GitHub Pages serves it. The mobile score was the same in all three runs.

| | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Mobile (simulated slow 4G) | 95 | 100 | 100 | 100 | 2.0 s | 2.6 s | 20 ms | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.5 s | 0.6 s | 0 ms | 0 |

### First-load JavaScript

The admin dashboard's charts library used to load on every page. The staff dashboards are now loaded only when they are opened.

| | Before | After |
|---|---:|---:|
| JavaScript on first load (gzip) | 223 KB | **117 KB** (−48%) |
| Lighthouse performance, mobile, without gzip | 64 | 78 |
| Lighthouse performance, desktop, without gzip | 94 | 99 |

## Run it yourself

Start the stack, then run the API benchmark from this folder:

```bash
docker-compose up --build -d
```

```bash
npm install
```

```bash
npm run api -- http://localhost:8080 15 50
```

The arguments are the base URL, the seconds per route and the number of connections. The script prints a Markdown table like the one above.

For Lighthouse, build the demo (see the main README) or use the live demo, then run:

```bash
npx lighthouse https://yuvi-sharma07.github.io/Enterprise-Retail-E-Commerce-Platform/ --view
```
