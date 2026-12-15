import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../../environments/environment';
import { IconComponent } from '../../../shared/icon';
import { EmptyStateComponent, PageHeaderComponent, ProductImageComponent, StatusBadgeComponent } from '../../../shared/ui';
import { formatDate } from '../../../shared/shop';

interface Supplier {
  id: number;
  name: string;
  contactEmail?: string;
  phone?: string;
  address?: string;
}

interface PurchaseOrder {
  id: number;
  quantity: number;
  status: string;
  deliveryTrackingNumber?: string;
  createdAt?: string;
  product: { name: string; sku: string; imageUrl?: string };
  warehouse: { name: string };
  supplier: { id: number };
}

const EMPTY = { name: '', contactEmail: '', phone: '', address: '' };
const OPEN = ['PENDING', 'APPROVED'];

@Component({
  selector: 'app-supplier-dashboard',
  imports: [FormsModule, IconComponent, EmptyStateComponent, PageHeaderComponent, ProductImageComponent, StatusBadgeComponent],
  templateUrl: './supplier.html',
})
export class SupplierDashboardComponent {
  private http = inject(HttpClient);
  readonly formatDate = formatDate;

  suppliers = signal<Supplier[]>([]);
  orders = signal<PurchaseOrder[]>([]);
  selectedId = signal<number | null>(null);
  form = signal<typeof EMPTY | null>(null);
  editingId = signal<number | null>(null);
  shippingId = signal<number | null>(null);
  tracking = '';
  message = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  selected = computed(() => this.suppliers().find((s) => s.id === this.selectedId()));
  supplierOrders = computed(() => this.orders().filter((po) => po.supplier.id === this.selectedId()).sort((a, b) => b.id - a.id));
  openOrders = computed(() => this.supplierOrders().filter((po) => OPEN.includes(po.status)));

  constructor() {
    this.loadData();
  }

  isOpen(po: PurchaseOrder) {
    return OPEN.includes(po.status);
  }

  openCount(s: Supplier) {
    return this.orders().filter((po) => po.supplier.id === s.id && OPEN.includes(po.status)).length;
  }

  flash(type: 'success' | 'error', text: string) {
    this.message.set({ type, text });
    setTimeout(() => this.message.set(null), 4000);
  }

  async loadData() {
    const [sup, po] = await Promise.allSettled([
      firstValueFrom(this.http.get<Supplier[]>(`${API_BASE_URL}/api/suppliers`)),
      firstValueFrom(this.http.get<PurchaseOrder[]>(`${API_BASE_URL}/api/suppliers/pos`)),
    ]);
    if (sup.status === 'fulfilled') {
      this.suppliers.set(sup.value);
      if (sup.value.length && this.selectedId() == null) this.selectedId.set(sup.value[0].id);
    }
    if (po.status === 'fulfilled') this.orders.set(po.value);
  }

  newSupplier() {
    this.editingId.set(null);
    this.form.set({ ...EMPTY });
  }

  editSelected() {
    const s = this.selected();
    if (!s) return;
    this.editingId.set(s.id);
    this.form.set({ name: s.name, contactEmail: s.contactEmail || '', phone: s.phone || '', address: s.address || '' });
  }

  async saveSupplier() {
    const form = this.form();
    if (!form) return;
    const id = this.editingId();
    try {
      if (id) await firstValueFrom(this.http.put(`${API_BASE_URL}/api/suppliers/${id}`, form));
      else {
        const created = await firstValueFrom(this.http.post<Supplier>(`${API_BASE_URL}/api/suppliers`, form));
        this.selectedId.set(created.id);
      }
      this.flash('success', id ? 'Company details updated.' : 'Supplier added.');
      this.form.set(null);
      this.loadData();
    } catch {
      this.flash('error', 'Could not save the supplier.');
    }
  }

  startShipping(po: PurchaseOrder) {
    this.shippingId.set(po.id);
    this.tracking = '';
  }

  async ship(poId: number) {
    const tracking = this.tracking.trim();
    if (!tracking) return;
    try {
      await firstValueFrom(this.http.put(`${API_BASE_URL}/api/suppliers/pos/${poId}/ship?trackingNumber=${encodeURIComponent(tracking)}`, {}));
      this.flash('success', `PO #${poId} marked as shipped.`);
      this.shippingId.set(null);
      this.tracking = '';
      this.loadData();
    } catch {
      this.flash('error', 'Could not ship this order.');
    }
  }
}
