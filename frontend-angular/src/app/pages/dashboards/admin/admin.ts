import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../environments/environment';
import { CurrencyService } from '../../../services/currency.service';
import { IconComponent } from '../../../shared/icon';
import { EmptyStateComponent, LoadingBlockComponent, PageHeaderComponent, ProductImageComponent, StarsComponent, StatComponent } from '../../../shared/ui';
import { errorMessage, formatDate } from '../../../shared/shop';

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

/** Chart geometry, in SVG units; the SVG scales to its container. */
const W = 640;
const H = 260;
const PAD = { left: 48, right: 12, top: 12, bottom: 28 };

@Component({
  selector: 'app-admin-dashboard',
  imports: [FormsModule, IconComponent, EmptyStateComponent, LoadingBlockComponent, PageHeaderComponent, ProductImageComponent, StarsComponent, StatComponent],
  templateUrl: './admin.html',
})
export class AdminDashboardComponent {
  private http = inject(HttpClient);
  currency = inject(CurrencyService);
  readonly formatDate = formatDate;
  readonly chart = { W, H, PAD };

  tab = signal<Tab>('overview');
  loading = signal(true);
  kpis = signal<Kpis | null>(null);
  forecast = signal<{ month: string; forecastedSales: number }[]>([]);
  reviews = signal<PendingReview[]>([]);
  logs = signal<AuditLog[]>([]);
  products = signal<AdminProduct[]>([]);
  categories = signal<Option[]>([]);
  brands = signal<Option[]>([]);
  message = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  formOpen = signal(false);
  editingId = signal<number | null>(null);
  form = { ...EMPTY_FORM };

  tabs = computed<[Tab, string][]>(() => [
    ['overview', 'Overview'],
    ['products', `Products (${this.products().length})`],
    ['reviews', `Reviews${this.reviews().length ? ` (${this.reviews().length})` : ''}`],
    ['activity', 'Activity log'],
  ]);

  /** Past monthly sales followed by the forecast, laid out as SVG coordinates. */
  chartData = computed(() => {
    const rows = [
      ...(this.kpis()?.monthlySales || []).slice().reverse().map((m) => ({ month: m.month, sales: Number(m.sales), forecast: null as number | null })),
      ...this.forecast().map((f) => ({ month: f.month.replace('Month +', 'Next +'), sales: null as number | null, forecast: Number(f.forecastedSales) })),
    ];
    if (rows.length === 0) return null;

    const max = Math.max(1, ...rows.map((r) => r.sales ?? r.forecast ?? 0));
    const step = niceStep(max / 4);
    const top = step * 4;
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (rows.length === 1 ? innerW / 2 : (i / (rows.length - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - (v / top) * innerH;

    const sales = rows.map((r, i) => (r.sales != null ? { x: x(i), y: y(r.sales), v: r.sales, month: r.month } : null)).filter((p) => !!p);
    const forecast = rows.map((r, i) => (r.forecast != null ? { x: x(i), y: y(r.forecast), v: r.forecast, month: r.month } : null)).filter((p) => !!p);
    const line = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const baseline = PAD.top + innerH;

    return {
      ticks: [0, 1, 2, 3, 4].map((i) => ({ y: y(step * i), label: compact(step * i) })),
      labels: rows.map((r, i) => ({ x: x(i), text: r.month })),
      salesLine: line(sales),
      salesArea: sales.length > 1 ? `${line(sales)} L${sales[sales.length - 1].x},${baseline} L${sales[0].x},${baseline} Z` : '',
      salesPoints: sales,
      forecastLine: line(forecast),
      forecastPoints: forecast,
    };
  });

  constructor() {
    this.loadData();
  }

  async loadData() {
    const get = <T>(path: string) => firstValueFrom(this.http.get<T>(`${API_BASE_URL}/api${path}`));
    const results = await Promise.allSettled([
      get<Kpis>('/dashboard/kpis'),
      get<{ month: string; forecastedSales: number }[]>('/dashboard/forecast'),
      get<PendingReview[]>('/reviews/pending'),
      get<AuditLog[]>('/audit-logs'),
      get<{ content: AdminProduct[] }>('/products?size=100&sortBy=name&direction=ASC'),
      get<Option[]>('/products/categories'),
      get<Option[]>('/products/brands'),
    ]);
    const value = <T>(i: number) => (results[i].status === 'fulfilled' ? (results[i] as PromiseFulfilledResult<T>).value : null);
    const kpis = value<Kpis>(0);
    if (kpis) this.kpis.set(kpis);
    this.forecast.set(value<{ month: string; forecastedSales: number }[]>(1) || []);
    this.reviews.set(value<PendingReview[]>(2) || []);
    this.logs.set(value<AuditLog[]>(3) || []);
    this.products.set(value<{ content: AdminProduct[] }>(4)?.content || []);
    this.categories.set(value<Option[]>(5) || []);
    this.brands.set(value<Option[]>(6) || []);
    this.loading.set(false);
  }

  flash(type: 'success' | 'error', text: string) {
    this.message.set({ type, text });
    setTimeout(() => this.message.set(null), 4000);
  }

  async approveReview(id: number) {
    try {
      await firstValueFrom(this.http.put(`${API_BASE_URL}/api/reviews/${id}/approve`, {}));
      this.reviews.update((list) => list.filter((r) => r.id !== id));
      this.flash('success', 'Review approved and published.');
    } catch {
      this.flash('error', 'Could not approve that review.');
    }
  }

  openNew() {
    this.editingId.set(null);
    this.form = { ...EMPTY_FORM, categoryId: String(this.categories()[0]?.id ?? ''), brandId: String(this.brands()[0]?.id ?? '') };
    this.formOpen.set(true);
  }

  openEdit(p: AdminProduct) {
    this.editingId.set(p.id);
    this.form = {
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      sku: p.sku,
      imageUrl: p.imageUrl || '',
      categoryId: String(p.categoryId),
      brandId: String(p.brandId),
      active: p.active,
    };
    this.formOpen.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async saveProduct() {
    const f = this.form;
    const payload = {
      name: f.name,
      description: f.description,
      price: Number(f.price),
      sku: f.sku,
      imageUrl: f.imageUrl,
      categoryId: Number(f.categoryId),
      brandId: Number(f.brandId),
      active: f.active,
    };
    const id = this.editingId();
    try {
      if (id) await firstValueFrom(this.http.put(`${API_BASE_URL}/api/products/${id}`, payload));
      else await firstValueFrom(this.http.post(`${API_BASE_URL}/api/products`, payload));
      this.flash('success', id ? 'Product updated.' : 'Product created.');
      this.formOpen.set(false);
      this.loadData();
    } catch (err) {
      this.flash('error', errorMessage(err, 'Could not save the product.'));
    }
  }

  async deactivate(p: AdminProduct) {
    if (!window.confirm(`Hide “${p.name}” from the store?`)) return;
    try {
      await firstValueFrom(this.http.delete(`${API_BASE_URL}/api/products/${p.id}`));
      this.flash('success', `${p.name} is no longer listed.`);
      this.loadData();
    } catch {
      this.flash('error', 'Could not deactivate the product.');
    }
  }

  dateTime(value?: string) {
    return value ? new Date(value).toLocaleString() : '—';
  }
}

/** A round step size (1, 2, 2.5 or 5 times a power of ten) at least as big as raw. */
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw || 1));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * power >= raw) return m * power;
  return 10 * power;
}

function compact(n: number): string {
  return n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(+n.toFixed(0));
}
