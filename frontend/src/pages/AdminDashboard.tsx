import React, { useCallback, useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check, MessageSquare, Pencil, Plus, ScrollText, X } from 'lucide-react';
import API from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { EmptyState, LoadingBlock, PageHeader, ProductImage, Stars, Stat } from '../components/ui';
import { formatDate } from '../lib/shop';

interface Kpis {
  revenue: number;
  totalOrders: number;
  activeUsers: number;
  lowStockCount: number;
  pendingOrders: number;
  inventoryValue: number;
  bestSellers: { name: string; qty: number }[];
  monthlySales: { month: string; sales: number }[];
}

interface AdminProduct {
  id: number;
  name: string;
  description?: string;
  price: number;
  sku: string;
  imageUrl?: string;
  categoryId: number;
  categoryName?: string;
  brandId: number;
  brandName?: string;
  active: boolean;
  stockLevel?: number;
}

interface PendingReview {
  id: number;
  rating: number;
  reviewText?: string;
  createdAt?: string;
  product?: { name: string };
  customer?: { firstName?: string; lastName?: string };
}

interface AuditLog {
  id: number;
  userEmail?: string;
  action: string;
  details?: string;
  ipAddress?: string;
  createdAt?: string;
}

interface Option {
  id: number;
  name: string;
}

type Tab = 'overview' | 'products' | 'reviews' | 'activity';

const EMPTY_FORM = { name: '', description: '', price: '', sku: '', imageUrl: '', categoryId: '', brandId: '', active: true };

export const AdminDashboard: React.FC = () => {
  const { formatPrice } = useCurrency();
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [forecast, setForecast] = useState<{ month: string; forecastedSales: number }[]>([]);
  const [reviews, setReviews] = useState<PendingReview[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [brands, setBrands] = useState<Option[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = useCallback(async () => {
    const results = await Promise.allSettled([
      API.get('/dashboard/kpis'),
      API.get('/dashboard/forecast'),
      API.get('/reviews/pending'),
      API.get('/audit-logs'),
      API.get('/products?size=100&sortBy=name&direction=ASC'),
      API.get('/products/categories'),
      API.get('/products/brands'),
    ]);
    const data = results.map((r) => (r.status === 'fulfilled' ? r.value.data : null));
    if (data[0]) setKpis(data[0]);
    setForecast(data[1] || []);
    setReviews(data[2] || []);
    setLogs(data[3] || []);
    setProducts(data[4]?.content || []);
    setCategories(data[5] || []);
    setBrands(data[6] || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const flash = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const approveReview = async (id: number) => {
    try {
      await API.put(`/reviews/${id}/approve`);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      flash('success', 'Review approved and published.');
    } catch {
      flash('error', 'Could not approve that review.');
    }
  };

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0] ? String(categories[0].id) : '', brandId: brands[0] ? String(brands[0].id) : '' });
    setFormOpen(true);
  };

  const openEdit = (p: AdminProduct) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      sku: p.sku,
      imageUrl: p.imageUrl || '',
      categoryId: String(p.categoryId),
      brandId: String(p.brandId),
      active: p.active,
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      sku: form.sku,
      imageUrl: form.imageUrl,
      categoryId: Number(form.categoryId),
      brandId: Number(form.brandId),
      active: form.active,
    };
    try {
      if (editingId) await API.put(`/products/${editingId}`, payload);
      else await API.post('/products', payload);
      flash('success', editingId ? 'Product updated.' : 'Product created.');
      setFormOpen(false);
      loadData();
    } catch (err) {
      const e2 = err as { response?: { data?: { message?: string } } };
      flash('error', e2.response?.data?.message || 'Could not save the product.');
    }
  };

  const deactivate = async (p: AdminProduct) => {
    if (!window.confirm(`Hide “${p.name}” from the store?`)) return;
    try {
      await API.delete(`/products/${p.id}`);
      flash('success', `${p.name} is no longer listed.`);
      loadData();
    } catch {
      flash('error', 'Could not deactivate the product.');
    }
  };

  const chartData = [
    ...(kpis?.monthlySales || []).slice().reverse().map((m) => ({ month: m.month, sales: Number(m.sales) })),
    ...forecast.map((f) => ({ month: f.month.replace('Month +', 'Next +'), forecast: Number(f.forecastedSales) })),
  ];

  const field = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="container-page py-8 sm:py-10">
      <PageHeader title="Admin dashboard" description="Sales, catalog, moderation and activity in one place." />

      <div className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
        {([
          ['overview', 'Overview'],
          ['products', `Products (${products.length})`],
          ['reviews', `Reviews${reviews.length ? ` (${reviews.length})` : ''}`],
          ['activity', 'Activity log'],
        ] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm transition cursor-pointer ${tab === key ? 'border-fg font-medium text-fg' : 'border-transparent text-muted hover:text-fg'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {message && <div className={`alert mb-6 ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

      {loading ? (
        <LoadingBlock rows={4} />
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Revenue" value={formatPrice(Number(kpis?.revenue ?? 0))} />
            <Stat label="Orders" value={kpis?.totalOrders ?? 0} hint={`${kpis?.pendingOrders ?? 0} pending`} />
            <Stat label="Users" value={kpis?.activeUsers ?? 0} />
            <Stat label="Low-stock products" value={kpis?.lowStockCount ?? 0} tone={kpis?.lowStockCount ? 'danger' : 'default'} hint={`Inventory value ${formatPrice(Number(kpis?.inventoryValue ?? 0))}`} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <section className="card p-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">Sales and forecast</h2>
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent" /> Sales</span>
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted" /> Forecast</span>
                </div>
              </div>
              {chartData.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted">No sales yet. The chart fills in as orders come in.</p>
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ left: -12, right: 8 }}>
                      <defs>
                        <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.25} />
                          <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--line)" />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, fontSize: 13 }}
                        labelStyle={{ color: 'var(--fg)' }}
                        formatter={(v) => formatPrice(Number(v))}
                      />
                      <Area type="monotone" dataKey="sales" name="Sales" stroke="var(--accent)" strokeWidth={2} fill="url(#salesFill)" dot={{ r: 3, fill: "var(--accent)" }} />
                      <Area type="monotone" dataKey="forecast" name="Forecast" stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" fill="transparent" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="card p-6">
              <h2 className="text-base font-semibold">Best sellers</h2>
              {kpis?.bestSellers?.length ? (
                <ol className="mt-4 space-y-3">
                  {kpis.bestSellers.map((b, i) => (
                    <li key={b.name} className="flex items-center gap-3 text-sm">
                      <span className="w-4 text-muted tabular-nums">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{b.name}</span>
                      <span className="text-muted tabular-nums">{b.qty} sold</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-4 text-sm text-muted">Best sellers appear after the first orders.</p>
              )}
            </section>
          </div>
        </div>
      ) : tab === 'products' ? (
        <div className="space-y-6">
          {formOpen ? (
            <form onSubmit={saveProduct} className="card p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-base font-semibold">{editingId ? 'Edit product' : 'New product'}</h2>
                <button type="button" onClick={() => setFormOpen(false)} className="icon-btn" aria-label="Close form"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="p-name">Name</label>
                  <input id="p-name" required value={form.name} onChange={field('name')} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="p-sku">SKU</label>
                  <input id="p-sku" required value={form.sku} onChange={field('sku')} className="input font-mono" />
                </div>
                <div>
                  <label className="label" htmlFor="p-price">Price (USD)</label>
                  <input id="p-price" type="number" step="0.01" min="0" required value={form.price} onChange={field('price')} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="p-cat">Category</label>
                  <select id="p-cat" required value={form.categoryId} onChange={field('categoryId')} className="input">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="p-brand">Brand</label>
                  <select id="p-brand" required value={form.brandId} onChange={field('brandId')} className="input">
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="p-image">Image URL</label>
                  <div className="flex gap-3">
                    <ProductImage src={form.imageUrl} alt="Preview" className="h-10 w-10 shrink-0 rounded-md" />
                    <input id="p-image" value={form.imageUrl} onChange={field('imageUrl')} className="input" placeholder="/images/products/… or https://…" />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="p-desc">Description</label>
                  <textarea id="p-desc" rows={3} value={form.description} onChange={field('description')} className="input" />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="h-4 w-4 accent-[var(--fg)]" />
                  Listed in the store
                </label>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Save changes' : 'Create product'}</button>
              </div>
            </form>
          ) : (
            <div className="flex justify-end">
              <button type="button" onClick={openNew} className="btn btn-primary"><Plus className="h-4 w-4" /> New product</button>
            </div>
          )}

          <div className="card overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Stock</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <ProductImage src={p.imageUrl} alt={p.name} className="h-10 w-10 shrink-0 rounded-md" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-fg">{p.name}</p>
                          <p className="text-xs text-muted">{p.brandName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-xs">{p.sku}</td>
                    <td>{p.categoryName}</td>
                    <td className="text-right tabular-nums">{formatPrice(Number(p.price))}</td>
                    <td className={`text-right tabular-nums ${p.stockLevel != null && p.stockLevel <= 10 ? 'font-medium text-danger' : ''}`}>{p.stockLevel ?? '—'}</td>
                    <td><span className={`badge ${p.active ? 'badge-success' : 'badge-neutral'}`}>{p.active ? 'Listed' : 'Hidden'}</span></td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => openEdit(p)} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                        {p.active && <button type="button" onClick={() => deactivate(p)} className="btn btn-ghost btn-sm text-danger">Hide</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'reviews' ? (
        reviews.length === 0 ? (
          <EmptyState icon={<MessageSquare className="h-5 w-5" />} title="All caught up" description="New customer reviews waiting for approval will show up here." />
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium">{r.product?.name ?? 'Product'}</span>
                    <Stars value={r.rating} size="h-3.5 w-3.5" />
                  </div>
                  {r.reviewText && <p className="mt-2 text-sm text-muted">“{r.reviewText}”</p>}
                  <p className="mt-2 text-xs text-muted">
                    {r.customer?.firstName ?? 'Customer'} {r.customer?.lastName ?? ''} · {formatDate(r.createdAt)}
                  </p>
                </div>
                <button type="button" onClick={() => approveReview(r.id)} className="btn btn-primary btn-sm shrink-0"><Check className="h-3.5 w-3.5" /> Approve</button>
              </li>
            ))}
          </ul>
        )
      ) : logs.length === 0 ? (
        <EmptyState icon={<ScrollText className="h-5 w-5" />} title="No activity yet" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Action</th>
                <th>User</th>
                <th>Details</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap text-muted">{log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}</td>
                  <td><span className="badge badge-neutral">{log.action}</span></td>
                  <td className="whitespace-nowrap">{log.userEmail}</td>
                  <td className="max-w-md truncate text-muted" title={log.details}>{log.details}</td>
                  <td className="font-mono text-xs text-muted">{log.ipAddress}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
