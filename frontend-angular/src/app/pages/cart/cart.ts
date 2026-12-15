import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { CurrencyService } from '../../services/currency.service';
import { EmptyStateComponent, PageHeaderComponent, ProductImageComponent, QuantityStepperComponent } from '../../shared/ui';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, EmptyStateComponent, PageHeaderComponent, ProductImageComponent, QuantityStepperComponent],
  templateUrl: './cart.html',
})
export class CartComponent {
  cart = inject(CartService);
  currency = inject(CurrencyService);

  itemCount = computed(() => this.cart.cartItems().reduce((n, i) => n + i.quantity, 0));
  description = computed(() => (this.itemCount() ? `${this.itemCount()} ${this.itemCount() === 1 ? 'item' : 'items'}` : ''));
}
