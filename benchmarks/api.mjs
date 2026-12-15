// Load-tests the main API routes of a running stack (docker-compose up) with autocannon
// and prints a Markdown table. Usage: npm run api -- [baseUrl] [seconds] [connections]
import autocannon from 'autocannon';
import os from 'node:os';

const BASE = process.argv[2] || 'http://localhost:8080';
const DURATION = Number(process.argv[3] || 15);
const CONNECTIONS = Number(process.argv[4] || 50);

async function login(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Login failed for ${email}: ${res.status}`);
  return (await res.json()).accessToken;
}

const customerToken = await login('customer@ecomm.com', 'customer123');
const auth = { Authorization: `Bearer ${customerToken}` };

const scenarios = [
  { name: 'Catalog page (12 products)', path: '/api/products?page=0&size=12&sortBy=id&direction=DESC' },
  { name: 'Search + price filter', path: '/api/products?query=sneaker&maxPrice=150&size=12' },
  { name: 'Product details', path: '/api/products/1' },
  { name: 'Categories', path: '/api/products/categories' },
  { name: 'Cart (authenticated)', path: '/api/cart/1', headers: auth },
  { name: 'Product image (static)', path: '/images/products/aura-smartwatch-white.jpg' },
  {
    name: 'Login (BCrypt)',
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'customer@ecomm.com', password: 'customer123' }),
  },
];

const run = (s) =>
  autocannon({
    url: BASE + s.path,
    method: s.method || 'GET',
    headers: s.headers,
    body: s.body,
    duration: DURATION,
    connections: CONNECTIONS,
  });

// Warm up the JVM (JIT, connection pools, caches) before measuring.
for (const s of scenarios) await autocannon({ url: BASE + s.path, method: s.method || 'GET', headers: s.headers, body: s.body, duration: 3, connections: 10 });

const rows = [];
for (const s of scenarios) {
  const r = await run(s);
  const errors = r.errors + r.timeouts + r.non2xx;
  rows.push(
    `| ${s.name} | ${Math.round(r.requests.average).toLocaleString('en-US')} | ${r.latency.p50} | ${r.latency.p97_5} | ${r.latency.p99} | ${errors} |`,
  );
  console.error(`done: ${s.name}`);
}

console.log(`Run on ${os.cpus().length} vCPU (${os.cpus()[0].model.trim()}), ${Math.round(os.totalmem() / 2 ** 30)} GB RAM, Node ${process.version}.`);
console.log(`${CONNECTIONS} concurrent connections, ${DURATION} s per scenario after a warm-up, against ${BASE}.\n`);
console.log('| Scenario | Requests/s | p50 (ms) | p97.5 (ms) | p99 (ms) | Errors |');
console.log('|---|---:|---:|---:|---:|---:|');
console.log(rows.join('\n'));
