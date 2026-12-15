import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../environments/environment';
import { IconComponent } from '../../../shared/icon';
import { EmptyStateComponent, PageHeaderComponent, ProductImageComponent, StatusBadgeComponent } from '../../../shared/ui';
import { errorMessage, formatDate } from '../../../shared/shop';

interface Warehouse {
  id: number;
  name: string;
  location: string;
  maxCapacity: number;
}

interface StockRow {
  id: number;
  stockQuantity: number;
  product: { id: number; name: string; sku: string; imageUrl?: string };
}

interface PurchaseOrder {
  id: number;
  quantity: number;
  status: string;
  deliveryTrackingNumber?: string;
  createdAt?: string;
  product: { id: number; name: string; sku: string; imageUrl?: string };
  warehouse: { id: number; name: string };
  supplier: { id: number; name: string };
}

interface Option {
  id: number;
  name: string;
}

@Component({
  selector: 'app-warehouse-dashboard',
  imports: [FormsModule, IconComponent, EmptyStateComponent, PageHeaderComponent, ProductImageComponent, StatusBadgeComponent],
  templateUrl: './warehouse.html',
})
export class WarehouseDashboardComponent {
  private http = inject(HttpClient);
  readonly formatDate = formatDate;

  warehouses = signal<Warehouse[]>([]);
  selectedId = signal<number | null>(null);
  stock = signal<StockRow[]>([]);
  orders = signal<PurchaseOrder[]>([]);
  products = signal<Option[]>([]);
  suppliers = signal<Option[]>([]);
  filter = signal('');
  message = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  transfer = { source: '', target: '', productId: '', quantity: '' };
  newWarehouse = signal<{ name: string; location: string; capacity: string } | null>(null);
  newPo = signal<{ supplierId: string; warehouseId: string; productId: string; quantity: string } | null>(null);

  selected = computed(() => this.warehouses().find((w) => w.id === this.selectedId()));
  totalUnits = computed(() => this.stock().reduce((n, s) => n + s.stockQuantity, 0));
  incoming = computed(() => this.orders().filter((o) => ['PENDING', 'APPROVED', 'SHIPPED'].includes(o.status)));
  visibleStock = computed(() => {
    const q = this.filter().trim().toLowerCase();
    const rows = q ? this.stock().filter((s) => s.product.name.toLowerCase().includes(q) || s.product.sku.toLowerCase().includes(q)) : this.stock();
    return [...rows].sort((a, b) => a.stockQuantity - b.stockQuantity);
  });

  constructor() {
    this.loadData();
    effect(() => {
      if (this.selectedId()) this.loadStock();
    });
  }

  private api<T>(method: 'get' | 'post' | 'put', path: string, body?: unknown) {
    const url = `${API_BASE_URL}/api${path}`;
    return firstValueFrom(method === 'get' ? this.http.get<T>(url) : method === 'post' ? this.http.post<T>(url, body ?? {}) : this.http.put<T>(url, body ?? {}));
  }

  flash(type: 'success' | 'error', text: string) {
    this.message.set({ type, text });
    setTimeout(() => this.message.set(null), 4000);
  }

  async loadData() {
    const [wh, po, prod, sup] = await Promise.allSettled([
      this.api<Warehouse[]>('get', '/warehouses'),
      this.api<PurchaseOrder[]>('get', '/suppliers/pos'),
      this.api<{ content: Option[] }>('get', '/products?size=100&sortBy=name&direction=ASC'),
      this.api<Option[]>('get', '/suppliers'),
    ]);
    if (wh.status === 'fulfilled') {
      this.warehouses.set(wh.value);
      if (wh.value.length && this.selectedId() == null) this.selectedId.set(wh.value[0].id);
    }
    if (po.status === 'fulfilled') this.orders.set(po.value);
    if (prod.status === 'fulfilled') this.products.set(prod.value.content || []);
    if (sup.status === 'fulfilled') this.suppliers.set(sup.value);
  }

  async loadStock() {
    const id = this.selectedId();
    if (!id) return;
    try {
      this.stock.set(await this.api<StockRow[]>('get', `/warehouses/${id}/stock`));
    } catch {
      this.stock.set([]);
    }
  }

  usage(w: Warehouse) {
    return Math.min(100, (this.totalUnits() / Math.max(1, w.maxCapacity)) * 100);
  }

  openNewPo() {
    this.newPo.set({
      supplierId: String(this.suppliers()[0]?.id ?? ''),
      warehouseId: String(this.selectedId() ?? ''),
      productId: String(this.products()[0]?.id ?? ''),
      quantity: '',
    });
  }

  async createWarehouse() {
    const w = this.newWarehouse();
    if (!w) return;
    try {
      await this.api('post', '/warehouses', { name: w.name, location: w.location, maxCapacity: Number(w.capacity) });
      this.newWarehouse.set(null);
      this.flash('success', 'Warehouse created.');
      this.loadData();
    } catch (err) {
      this.flash('error', errorMessage(err, 'Could not create the warehouse.'));
    }
  }

  async transferStock() {
    try {
      await this.api('post', '/warehouses/transfer', {
        sourceWarehouseId: Number(this.transfer.source),
        targetWarehouseId: Number(this.transfer.target),
        productId: Number(this.transfer.productId),
        quantity: Number(this.transfer.quantity),
      });
      this.transfer = { ...this.transfer, quantity: '' };
      this.flash('success', 'Stock transferred.');
      this.loadStock();
    } catch (err) {
      this.flash('error', errorMessage(err, 'Transfer failed.'));
    }
  }

  async createPo() {
    const po = this.newPo();
    if (!po) return;
    try {
      await this.api('post', '/suppliers/pos', {
        supplierId: Number(po.supplierId),
        warehouseId: Number(po.warehouseId),
        productId: Number(po.productId),
        quantity: Number(po.quantity),
      });
      this.newPo.set(null);
      this.flash('success', 'Purchase order sent to the supplier.');
      this.loadData();
    } catch (err) {
      this.flash('error', errorMessage(err, 'Could not create the purchase order.'));
    }
  }

  async receive(po: PurchaseOrder) {
    try {
      await this.api('put', `/suppliers/pos/${po.id}/status?status=DELIVERED`);
      this.flash('success', `Received ${po.quantity} × ${po.product.name} into ${po.warehouse.name}.`);
      this.loadData();
      this.loadStock();
    } catch (err) {
      this.flash('error', errorMessage(err, 'Could not receive this shipment.'));
    }
  }
}
