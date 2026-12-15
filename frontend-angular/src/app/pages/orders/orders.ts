import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { CurrencyService } from '../../services/currency.service';
import { IconComponent } from '../../shared/icon';
import { EmptyStateComponent, LoadingBlockComponent, PageHeaderComponent, StatusBadgeComponent } from '../../shared/ui';
import { ORDER_STEPS, errorMessage, formatDate } from '../../shared/shop';

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  trackingNumber?: string;
  createdAt?: string;
  items: { productId: number; productName: string; quantity: number; price: number }[];
}

@Component({
  selector: 'app-orders',
  imports: [RouterLink, IconComponent, EmptyStateComponent, LoadingBlockComponent, PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './orders.html',
})
export class OrdersComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  currency = inject(CurrencyService);

  readonly steps = ORDER_STEPS;
  readonly formatDate = formatDate;
  orders = signal<Order[]>([]);
  loading = signal(true);
  message = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  constructor() {
    this.fetchOrders();
  }

  step(o: Order) {
    return ORDER_STEPS.indexOf(o.status as (typeof ORDER_STEPS)[number]);
  }
  inProgress(o: Order) {
    return this.step(o) >= 0 && o.status !== 'DELIVERED';
  }
  canCancel(o: Order) {
    return ['PENDING', 'CONFIRMED', 'PACKED'].includes(o.status);
  }
  canReturn(o: Order) {
    return ['DELIVERED', 'COMPLETED'].includes(o.status);
  }
  stepLabel(s: string) {
    return s.charAt(0) + s.slice(1).toLowerCase();
  }

  async fetchOrders() {
    const customerId = this.auth.currentUser()?.customerId;
    if (!customerId) return;
    try {
      const res = await firstValueFrom(this.http.get<{ content: Order[] }>(`${API_BASE_URL}/api/orders/customer/${customerId}`));
      this.orders.set(res.content || []);
    } catch {
      this.message.set({ type: 'error', text: 'Could not load your orders.' });
    } finally {
      this.loading.set(false);
    }
  }

  async act(orderId: number, action: 'cancel' | 'return') {
    const question = action === 'cancel' ? `Cancel order #${orderId}?` : `Return order #${orderId}? You’ll be refunded to your original payment method.`;
    if (!window.confirm(question)) return;
    try {
      await firstValueFrom(this.http.post(`${API_BASE_URL}/api/orders/${orderId}/${action}`, {}));
      this.message.set({
        type: 'success',
        text: action === 'cancel' ? `Order #${orderId} was cancelled.` : `Return started for order #${orderId}. Your refund is on its way.`,
      });
      this.fetchOrders();
    } catch (err) {
      this.message.set({ type: 'error', text: errorMessage(err, `Could not ${action} this order.`) });
    }
  }
}
