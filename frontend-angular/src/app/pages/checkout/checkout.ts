import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { CurrencyService } from '../../services/currency.service';
import { IconComponent } from '../../shared/icon';
import { EmptyStateComponent, PageHeaderComponent, ProductImageComponent, StatusBadgeComponent } from '../../shared/ui';
import { errorMessage } from '../../shared/shop';

interface Coupon {
  code: string;
  discountType: 'PERCENTAGE' | 'FLAT';
  discountValue: number;
}

interface Order {
  id: number;
  totalAmount: number;
  status: string;
}

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, FormsModule, IconComponent, EmptyStateComponent, PageHeaderComponent, ProductImageComponent, StatusBadgeComponent],
  templateUrl: './checkout.html',
})
export class CheckoutComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  cart = inject(CartService);
  currency = inject(CurrencyService);

  readonly testCards = [
    { token: 'pm_card_visa', label: 'Visa ending 4242', note: 'Payment succeeds' },
    { token: 'pm_card_chargeDeclined', label: 'Visa ending 0002', note: 'Card is declined' },
  ];

  couponCode = '';
  coupon = signal<Coupon | null>(null);
  couponError = signal('');
  stripeToken = this.testCards[0].token;
  submitting = signal(false);
  error = signal('');
  order = signal<Order | null>(null);

  discount = computed(() => {
    const c = this.coupon();
    const total = this.cart.totalAmount();
    if (!c) return 0;
    return c.discountType === 'PERCENTAGE' ? (total * Number(c.discountValue)) / 100 : Math.min(total, Number(c.discountValue));
  });
  total = computed(() => Math.max(0, this.cart.totalAmount() - this.discount()));
  couponLabel = computed(() => {
    const c = this.coupon();
    if (!c) return '';
    return c.discountType === 'PERCENTAGE' ? `${c.discountValue}% off` : `${this.currency.formatPrice(Number(c.discountValue))} off`;
  });

  async applyCoupon() {
    const code = this.couponCode.trim();
    if (!code) return;
    this.couponError.set('');
    try {
      this.coupon.set(await firstValueFrom(this.http.get<Coupon>(`${API_BASE_URL}/api/coupons/validate?code=${encodeURIComponent(code)}`)));
    } catch (err) {
      this.coupon.set(null);
      this.couponError.set(errorMessage(err, 'That code is not valid.'));
    }
  }

  removeCoupon() {
    this.coupon.set(null);
    this.couponCode = '';
  }

  async placeOrder() {
    const customerId = this.auth.currentUser()?.customerId;
    if (!customerId) return;
    this.submitting.set(true);
    this.error.set('');
    try {
      const checkout = await firstValueFrom(this.http.post<Order>(`${API_BASE_URL}/api/orders/checkout`, { customerId, couponCode: this.coupon()?.code }));
      const paid = await firstValueFrom(this.http.post<Order>(`${API_BASE_URL}/api/orders/${checkout.id}/pay?stripeToken=${this.stripeToken}`, {}));
      this.order.set(paid);
      this.cart.clearCart();
    } catch (err) {
      this.error.set(errorMessage(err, 'Checkout failed. Please try again.'));
    } finally {
      this.submitting.set(false);
    }
  }
}
