/**
 * In-browser stand-in for the Spring Boot API, used only by the static demo build
 * (VITE_DEMO=true, e.g. GitHub Pages). It answers the same routes with the same
 * response shapes, starting from the backend's seed catalog, and keeps every change
 * in localStorage so the demo behaves like a real store for each visitor.
 */
import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import seed from './seed.json';

type Role = 'ROLE_ADMIN' | 'ROLE_CUSTOMER' | 'ROLE_WAREHOUSE_MANAGER' | 'ROLE_SUPPLIER';

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  sku: string;
  imageUrl: string;
  categoryId: number;
  categoryName: string;
  brandId: number;
  brandName: string;
  active: boolean;
}
interface StockRow { id: number; productId: number; stockQuantity: number }
interface Warehouse { id: number; name: string; location: string; maxCapacity: number }
interface Supplier { id: number; name: string; contactEmail?: string; phone?: string; address?: string }
interface PurchaseOrder { id: number; supplierId: number; warehouseId: number; productId: number; quantity: number; status: string; deliveryTrackingNumber: string | null; createdAt?: string }
interface CartItem { id: number; productId: number; quantity: number; savedForLater: boolean }
interface OrderItem { productId: number; productName: string; quantity: number; price: number }
interface Order { id: number; customerId: number; totalAmount: number; status: string; trackingNumber: string | null; items: OrderItem[]; createdAt: string }
interface Review { id: number; productId: number; customerId: number; rating: number; reviewText: string; approved: boolean; createdAt: string }
interface AuditLog { id: number; userEmail: string; action: string; details: string; ipAddress: string; createdAt: string }

interface Db {
  version: number;
  nextId: number;
  products: Product[];
  categories: { id: number; name: string; slug: string }[];
  brands: { id: number; name: string }[];
  warehouses: Warehouse[];
  stock: Record<string, StockRow[]>;
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  cart: CartItem[];
  wishlist: number[];
  orders: Order[];
  reviews: Review[];
  views: Record<string, number>;
  auditLogs: AuditLog[];
}

const STORAGE_KEY = 'rbcart-demo-db';
const DB_VERSION = 1;

const ACCOUNTS: Record<string, { id: number; password: string; role: Role; customerId: number | null }> = {
  'admin@ecomm.com': { id: 1, password: 'admin123', role: 'ROLE_ADMIN', customerId: null },
  'manager@ecomm.com': { id: 2, password: 'manager123', role: 'ROLE_WAREHOUSE_MANAGER', customerId: null },
  'supplier@ecomm.com': { id: 3, password: 'supplier123', role: 'ROLE_SUPPLIER', customerId: null },
  'customer@ecomm.com': { id: 4, password: 'customer123', role: 'ROLE_CUSTOMER', customerId: 1 },
};

const COUPONS = [
  { code: 'SUMMER20', discountType: 'PERCENTAGE', discountValue: 20 },
  { code: 'WELCOME10', discountType: 'FLAT', discountValue: 10 },
];

function freshDb(): Db {
  const now = new Date().toISOString();
  return {
    version: DB_VERSION,
    nextId: 1000,
    products: seed.products as Product[],
    categories: seed.categories,
    brands: seed.brands,
    warehouses: seed.warehouses,
    stock: seed.stock as Record<string, StockRow[]>,
    suppliers: seed.suppliers,
    purchaseOrders: (seed.purchaseOrders as PurchaseOrder[]).map((p) => ({ ...p, createdAt: now })),
    cart: [],
    wishlist: [],
    orders: [],
    reviews: [],
    views: {},
    auditLogs: [],
  };
}

function load(): Db {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const db = JSON.parse(raw) as Db;
      if (db.version === DB_VERSION) return db;
    }
  } catch {
    /* fall through to a fresh copy */
  }
  return freshDb();
}

let db = load();
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
const nextId = () => ++db.nextId;
const round = (n: number) => Math.round(n * 100) / 100;

/** Wipes the visitor's demo data back to the seed catalog. */
export function resetDemo() {
  db = freshDb();
  save();
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/* ---------- helpers that mirror the backend's DTOs ---------- */

const stockLevel = (productId: number) =>
  Object.values(db.stock).flat().filter((s) => s.productId === productId).reduce((n, s) => n + s.stockQuantity, 0);

const productDto = (p: Product) => ({ ...p, barcode: p.sku, stockLevel: stockLevel(p.id) });

const productEntity = (p: Product) => ({
  id: p.id, name: p.name, description: p.description, price: p.price, sku: p.sku, imageUrl: p.imageUrl, active: p.active,
  category: { id: p.categoryId, name: p.categoryName }, brand: { id: p.brandId, name: p.brandName },
});

const findProduct = (id: number) => {
  const p = db.products.find((x) => x.id === id);
  if (!p) throw new HttpError(404, 'Product not found');
  return p;
};

const CUSTOMER = { id: 1, firstName: 'Demo', lastName: 'Customer' };

function cartDto() {
  const items = db.cart.map((c) => {
    const p = findProduct(c.productId);
    return { id: c.id, productId: p.id, productName: p.name, price: p.price, imageUrl: p.imageUrl, quantity: c.quantity, savedForLater: c.savedForLater };
  });
  const totalAmount = round(items.filter((i) => !i.savedForLater).reduce((n, i) => n + i.price * i.quantity, 0));
  return { id: 1, customerId: 1, items, totalAmount };
}

const orderDto = (o: Order) => ({ ...o, customerName: 'Demo Customer', updatedAt: o.createdAt });

function poDto(po: PurchaseOrder) {
  const supplier = db.suppliers.find((s) => s.id === po.supplierId);
  const warehouse = db.warehouses.find((w) => w.id === po.warehouseId);
  return { ...po, supplier, warehouse, product: productEntity(findProduct(po.productId)) };
}

function adjustStock(warehouseId: number, productId: number, delta: number) {
  const rows = (db.stock[warehouseId] ||= []);
  let row = rows.find((r) => r.productId === productId);
  if (!row) {
    row = { id: nextId(), productId, stockQuantity: 0 };
    rows.push(row);
  }
  if (row.stockQuantity + delta < 0) throw new HttpError(400, 'Insufficient stock in the source warehouse');
  row.stockQuantity += delta;
}

function log(user: string, action: string, details: string) {
  db.auditLogs.unshift({ id: nextId(), userEmail: user, action, details, ipAddress: '127.0.0.1', createdAt: new Date().toISOString() });
  db.auditLogs = db.auditLogs.slice(0, 100);
}

/* ---------- routing ---------- */

interface Req {
  method: string;
  path: string;
  q: URLSearchParams;
  body: Record<string, unknown>;
  user: (typeof ACCOUNTS)[string] & { email: string } | null;
}

function requireRole(req: Req, ...roles: Role[]) {
  if (!req.user) throw new HttpError(401, 'Please sign in');
  if (roles.length && !roles.includes(req.user.role)) throw new HttpError(403, 'You do not have permission to do that');
}

function route(req: Req): unknown {
  const { method, path, q, body } = req;
  const m = (pattern: RegExp) => path.match(pattern);
  let r: RegExpMatchArray | null;

  /* auth */
  if (method === 'POST' && path === '/auth/login') {
    const email = String(body.email || '').toLowerCase();
    const acct = ACCOUNTS[email];
    if (!acct || acct.password !== body.password) throw new HttpError(401, 'Incorrect email or password.');
    log(email, 'LOGIN', 'Signed in to the demo');
    return { accessToken: `demo.${email}`, refreshToken: `demo.${email}`, id: acct.id, email, roles: [acct.role], customerId: acct.customerId };
  }
  if (path === '/auth/register') throw new HttpError(400, 'Sign-up is turned off in the live demo. Use one of the demo accounts on the sign-in page.');
  if (path === '/auth/forgot-password' || path === '/auth/reset-password' || path === '/auth/verify')
    return { message: 'Emails are not sent in the live demo. Use a demo account to sign in.' };

  /* catalog */
  if (method === 'GET' && path === '/products/categories') return db.categories;
  if (method === 'GET' && path === '/products/brands') return db.brands;
  if (method === 'GET' && path === '/products/frequently-viewed') {
    const limit = Number(q.get('limit') || 5);
    const ranked = Object.entries(db.views).sort((a, b) => b[1] - a[1]).map(([id]) => Number(id));
    const ids = ranked.length ? ranked : db.products.map((p) => p.id);
    return ids.slice(0, limit).map((id) => productDto(findProduct(id)));
  }
  if (method === 'GET' && path === '/products') {
    const query = (q.get('query') || '').toLowerCase();
    const active = q.get('active') !== 'false';
    let list = db.products.filter((p) => p.active === active);
    if (query) list = list.filter((p) => p.name.toLowerCase().includes(query) || p.description.toLowerCase().includes(query));
    if (q.get('categoryId')) list = list.filter((p) => p.categoryId === Number(q.get('categoryId')));
    if (q.get('brandId')) list = list.filter((p) => p.brandId === Number(q.get('brandId')));
    if (q.get('minPrice')) list = list.filter((p) => p.price >= Number(q.get('minPrice')));
    if (q.get('maxPrice')) list = list.filter((p) => p.price <= Number(q.get('maxPrice')));
    const sortBy = (q.get('sortBy') || 'id') as keyof Product;
    const dir = (q.get('direction') || 'DESC').toUpperCase() === 'ASC' ? 1 : -1;
    list = [...list].sort((a, b) => (a[sortBy] > b[sortBy] ? dir : a[sortBy] < b[sortBy] ? -dir : 0));
    const size = Number(q.get('size') || 10);
    const page = Number(q.get('page') || 0);
    return {
      content: list.slice(page * size, page * size + size).map(productDto),
      totalElements: list.length,
      totalPages: Math.max(1, Math.ceil(list.length / size)),
      number: page,
      size,
    };
  }
  if (method === 'POST' && path === '/products') {
    requireRole(req, 'ROLE_ADMIN');
    const p = toProduct(nextId(), body);
    db.products.push(p);
    log(req.user!.email, 'CREATE_PRODUCT', `Created ${p.name}`);
    return productDto(p);
  }
  if ((r = m(/^\/products\/(\d+)$/))) {
    const id = Number(r[1]);
    if (method === 'GET') {
      db.views[id] = (db.views[id] || 0) + 1;
      return productDto(findProduct(id));
    }
    requireRole(req, 'ROLE_ADMIN');
    const i = db.products.findIndex((p) => p.id === id);
    if (i < 0) throw new HttpError(404, 'Product not found');
    if (method === 'PUT') {
      db.products[i] = toProduct(id, body);
      log(req.user!.email, 'UPDATE_PRODUCT', `Updated ${db.products[i].name}`);
      return productDto(db.products[i]);
    }
    if (method === 'DELETE') {
      db.products[i].active = false;
      log(req.user!.email, 'DEACTIVATE_PRODUCT', `Hid ${db.products[i].name}`);
      return null;
    }
  }
  if (method === 'GET' && (path === '/util/barcode' || path === '/util/qrcode')) return { image: '' };

  /* reviews */
  if ((r = m(/^\/reviews\/product\/(\d+)(\/average)?$/))) {
    const list = db.reviews.filter((x) => x.productId === Number(r![1]) && x.approved);
    if (r[2]) return list.length ? round(list.reduce((n, x) => n + x.rating, 0) / list.length) : 0;
    return list.map((x) => ({ ...x, customer: CUSTOMER }));
  }
  if (method === 'POST' && path === '/reviews') {
    requireRole(req, 'ROLE_CUSTOMER');
    const review: Review = { id: nextId(), productId: Number(q.get('productId')), customerId: 1, rating: Number(q.get('rating')), reviewText: q.get('reviewText') || '', approved: false, createdAt: new Date().toISOString() };
    db.reviews.push(review);
    return review;
  }
  if (method === 'GET' && path === '/reviews/pending') {
    requireRole(req, 'ROLE_ADMIN');
    return db.reviews.filter((x) => !x.approved).map((x) => ({ ...x, customer: CUSTOMER, product: productEntity(findProduct(x.productId)) }));
  }
  if ((r = m(/^\/reviews\/(\d+)\/approve$/))) {
    requireRole(req, 'ROLE_ADMIN');
    const review = db.reviews.find((x) => x.id === Number(r![1]));
    if (!review) throw new HttpError(404, 'Review not found');
    review.approved = true;
    log(req.user!.email, 'APPROVE_REVIEW', `Approved review #${review.id}`);
    return review;
  }

  /* cart and wishlist (the demo has one customer, id 1) */
  if ((r = m(/^\/cart\/\d+(\/[a-z-]+)?$/))) {
    requireRole(req, 'ROLE_CUSTOMER');
    const action = r[1];
    const productId = Number(q.get('productId'));
    const item = db.cart.find((c) => c.productId === productId);
    if (action === '/add') {
      findProduct(productId);
      if (item) {
        item.quantity += Number(q.get('quantity') || 1);
        item.savedForLater = false;
      } else db.cart.push({ id: nextId(), productId, quantity: Number(q.get('quantity') || 1), savedForLater: false });
    } else if (action === '/update' && item) item.quantity = Math.max(1, Number(q.get('quantity')));
    else if (action === '/remove') db.cart = db.cart.filter((c) => c.productId !== productId);
    else if (action === '/toggle-save' && item) item.savedForLater = !item.savedForLater;
    return cartDto();
  }
  if ((r = m(/^\/wishlist\/\d+(\/add|\/remove)?$/))) {
    requireRole(req, 'ROLE_CUSTOMER');
    const productId = Number(q.get('productId'));
    if (r[1] === '/add' && !db.wishlist.includes(productId)) db.wishlist.push(productId);
    if (r[1] === '/remove') db.wishlist = db.wishlist.filter((id) => id !== productId);
    return db.wishlist.map((id) => ({ id, product: productEntity(findProduct(id)) }));
  }

  /* coupons, checkout and orders */
  if (method === 'GET' && path === '/coupons/validate') {
    const coupon = COUPONS.find((c) => c.code === (q.get('code') || '').toUpperCase());
    if (!coupon) throw new HttpError(400, 'Invalid or expired coupon code');
    return coupon;
  }
  if (method === 'POST' && path === '/orders/checkout') {
    requireRole(req, 'ROLE_CUSTOMER');
    const lines = db.cart.filter((c) => !c.savedForLater);
    if (!lines.length) throw new HttpError(400, 'Your cart is empty');
    const items = lines.map((c) => {
      const p = findProduct(c.productId);
      if (stockLevel(p.id) < c.quantity) throw new HttpError(400, `Not enough stock for ${p.name}`);
      return { productId: p.id, productName: p.name, quantity: c.quantity, price: p.price };
    });
    let total = items.reduce((n, i) => n + i.price * i.quantity, 0);
    const coupon = COUPONS.find((c) => c.code === body.couponCode);
    if (coupon) total = coupon.discountType === 'PERCENTAGE' ? total * (1 - coupon.discountValue / 100) : Math.max(0, total - coupon.discountValue);
    const order: Order = { id: nextId(), customerId: 1, totalAmount: round(total), status: 'PENDING', trackingNumber: null, items, createdAt: new Date().toISOString() };
    db.orders.unshift(order);
    return orderDto(order);
  }
  if ((r = m(/^\/orders\/(\d+)\/(pay|cancel|return)$/))) {
    requireRole(req, 'ROLE_CUSTOMER');
    const order = db.orders.find((o) => o.id === Number(r![1]));
    if (!order) throw new HttpError(404, 'Order not found');
    if (r[2] === 'pay') {
      if (q.get('stripeToken') === 'pm_card_chargeDeclined') throw new HttpError(400, 'Your card was declined.');
      for (const item of order.items) {
        let left = item.quantity;
        for (const w of db.warehouses) {
          const row = (db.stock[w.id] || []).find((s) => s.productId === item.productId);
          const take = Math.min(left, row?.stockQuantity || 0);
          if (row && take) row.stockQuantity -= take;
          left -= take;
        }
      }
      db.cart = db.cart.filter((c) => c.savedForLater);
      order.status = 'CONFIRMED';
      log(req.user!.email, 'CHECKOUT', `Order #${order.id} paid, ${order.totalAmount.toFixed(2)} USD`);
    } else if (r[2] === 'cancel') {
      if (!['PENDING', 'CONFIRMED', 'PACKED'].includes(order.status)) throw new HttpError(400, `Order cannot be cancelled at this stage: ${order.status}`);
      order.status = 'CANCELLED';
    } else {
      if (!['DELIVERED', 'COMPLETED'].includes(order.status)) throw new HttpError(400, 'Only delivered orders can be returned');
      order.status = 'RETURNED';
    }
    return orderDto(order);
  }
  if ((r = m(/^\/orders\/customer\/\d+$/))) {
    requireRole(req, 'ROLE_CUSTOMER');
    return { content: db.orders.map(orderDto), totalElements: db.orders.length, totalPages: 1 };
  }

  /* admin analytics */
  if (method === 'GET' && path === '/dashboard/kpis') {
    requireRole(req, 'ROLE_ADMIN');
    const paid = db.orders.filter((o) => !['CANCELLED', 'REFUNDED', 'RETURNED', 'PENDING'].includes(o.status));
    const sold: Record<string, number> = {};
    paid.forEach((o) => o.items.forEach((i) => (sold[i.productName] = (sold[i.productName] || 0) + i.quantity)));
    const monthly: Record<string, number> = {};
    paid.forEach((o) => (monthly[o.createdAt.slice(0, 7)] = (monthly[o.createdAt.slice(0, 7)] || 0) + o.totalAmount));
    return {
      revenue: round(paid.reduce((n, o) => n + o.totalAmount, 0)),
      totalOrders: db.orders.length,
      activeUsers: Object.keys(ACCOUNTS).length,
      pendingOrders: db.orders.filter((o) => o.status === 'PENDING').length,
      inventoryValue: round(db.products.reduce((n, p) => n + p.price * stockLevel(p.id), 0)),
      lowStockCount: db.products.filter((p) => p.active && stockLevel(p.id) <= 10).length,
      bestSellers: Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, qty]) => ({ name, qty })),
      monthlySales: Object.entries(monthly).sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([month, sales]) => ({ month, sales: round(sales) })),
    };
  }
  if (method === 'GET' && path === '/dashboard/forecast') {
    requireRole(req, 'ROLE_ADMIN');
    const paid = db.orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'PENDING');
    const avg = paid.length ? paid.reduce((n, o) => n + o.totalAmount, 0) : 0;
    return [1, 2, 3].map((i) => ({ month: `Month +${i}`, forecastedSales: round(avg) }));
  }
  if (method === 'GET' && path === '/audit-logs') {
    requireRole(req, 'ROLE_ADMIN');
    return db.auditLogs;
  }

  /* warehouses */
  if (path === '/warehouses') {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_WAREHOUSE_MANAGER');
    if (method === 'POST') {
      const w: Warehouse = { id: nextId(), name: String(body.name), location: String(body.location), maxCapacity: Number(body.maxCapacity) };
      db.warehouses.push(w);
      db.stock[w.id] = [];
      log(req.user!.email, 'CREATE_WAREHOUSE', `Created ${w.name}`);
      return w;
    }
    return db.warehouses;
  }
  if ((r = m(/^\/warehouses\/(\d+)\/stock$/))) {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_WAREHOUSE_MANAGER');
    return (db.stock[r[1]] || []).map((s) => ({ id: s.id, stockQuantity: s.stockQuantity, product: productEntity(findProduct(s.productId)) }));
  }
  if (method === 'POST' && path === '/warehouses/transfer') {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_WAREHOUSE_MANAGER');
    const qty = Number(body.quantity);
    if (!(qty > 0)) throw new HttpError(400, 'Quantity must be positive');
    adjustStock(Number(body.sourceWarehouseId), Number(body.productId), -qty);
    adjustStock(Number(body.targetWarehouseId), Number(body.productId), qty);
    log(req.user!.email, 'STOCK_TRANSFER', `Moved ${qty} × ${findProduct(Number(body.productId)).name}`);
    return { message: 'Transfer complete' };
  }

  /* suppliers and purchase orders */
  if (path === '/suppliers') {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_WAREHOUSE_MANAGER', 'ROLE_SUPPLIER');
    if (method === 'POST') {
      const s: Supplier = { id: nextId(), name: String(body.name), contactEmail: String(body.contactEmail || ''), phone: String(body.phone || ''), address: String(body.address || '') };
      db.suppliers.push(s);
      return s;
    }
    return db.suppliers;
  }
  if ((r = m(/^\/suppliers\/(\d+)$/)) && method === 'PUT') {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_SUPPLIER');
    const s = db.suppliers.find((x) => x.id === Number(r![1]));
    if (!s) throw new HttpError(404, 'Supplier not found');
    Object.assign(s, { name: body.name, contactEmail: body.contactEmail, phone: body.phone, address: body.address });
    return s;
  }
  if (path === '/suppliers/pos') {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_WAREHOUSE_MANAGER', 'ROLE_SUPPLIER');
    if (method === 'POST') {
      const po: PurchaseOrder = { id: nextId(), supplierId: Number(body.supplierId), warehouseId: Number(body.warehouseId), productId: Number(body.productId), quantity: Number(body.quantity), status: 'PENDING', deliveryTrackingNumber: null, createdAt: new Date().toISOString() };
      db.purchaseOrders.push(po);
      return poDto(po);
    }
    return db.purchaseOrders.map(poDto);
  }
  if ((r = m(/^\/suppliers\/pos\/(\d+)\/(status|ship)$/))) {
    requireRole(req, 'ROLE_ADMIN', 'ROLE_WAREHOUSE_MANAGER', 'ROLE_SUPPLIER');
    const po = db.purchaseOrders.find((x) => x.id === Number(r![1]));
    if (!po) throw new HttpError(404, 'Purchase order not found');
    if (r[2] === 'ship') {
      if (!['PENDING', 'APPROVED'].includes(po.status)) throw new HttpError(400, 'Only approved or pending POs can be shipped');
      po.status = 'SHIPPED';
      po.deliveryTrackingNumber = q.get('trackingNumber');
    } else {
      if (['DELIVERED', 'CANCELLED'].includes(po.status)) throw new HttpError(400, 'Finished purchase order status cannot be modified');
      po.status = q.get('status') || po.status;
      if (po.status === 'DELIVERED') adjustStock(po.warehouseId, po.productId, po.quantity);
    }
    return poDto(po);
  }

  throw new HttpError(404, `The demo does not support ${method} ${path}`);
}

function toProduct(id: number, body: Record<string, unknown>): Product {
  const category = db.categories.find((c) => c.id === Number(body.categoryId));
  const brand = db.brands.find((b) => b.id === Number(body.brandId));
  if (!category || !brand) throw new HttpError(400, 'Choose a category and a brand');
  return {
    id, name: String(body.name), description: String(body.description || ''), price: Number(body.price), sku: String(body.sku),
    imageUrl: String(body.imageUrl || ''), categoryId: category.id, categoryName: category.name, brandId: brand.id, brandName: brand.name,
    active: body.active !== false,
  };
}

/** Axios adapter: answers requests from the in-browser store instead of the network. */
export async function demoAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const url = new URL(config.url || '', 'http://demo.local');
  if (config.params) Object.entries(config.params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const auth = String(config.headers?.Authorization || '');
  const email = auth.startsWith('Bearer demo.') ? auth.slice('Bearer demo.'.length) : '';
  const req: Req = {
    method: (config.method || 'get').toUpperCase(),
    path: url.pathname.replace(/^\/api/, ''),
    q: url.searchParams,
    body: typeof config.data === 'string' && config.data ? JSON.parse(config.data) : (config.data as Record<string, unknown>) || {},
    user: ACCOUNTS[email] ? { ...ACCOUNTS[email], email } : null,
  };

  await new Promise((resolve) => setTimeout(resolve, 120)); // feel like a network call
  const headers = new AxiosHeaders({ 'content-type': 'application/json' });
  try {
    const data = route(req);
    save();
    return { data: data === undefined ? null : JSON.parse(JSON.stringify(data)), status: 200, statusText: 'OK', headers, config };
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected error';
    const response = { data: { message }, status, statusText: message, headers, config } as AxiosResponse;
    throw new AxiosError(message, String(status), config, null, response);
  }
}
