import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { CartService } from '../services/cart.service';
import { ProductService } from '../services/product.service';

/** Wishlist ids for the signed-in customer, plus add-to-cart that sends guests to sign in. */
@Injectable({ providedIn: 'root' })
export class ShopperService {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private products = inject(ProductService);
  private router = inject(Router);

  readonly wishlistIds = signal<number[]>([]);
  /** Guests see the heart (and are asked to sign in); staff accounts do not. */
  readonly canWishlist = computed(() => !this.auth.currentUser() || !!this.auth.currentUser()?.customerId);
  readonly canBuy = this.canWishlist;

  constructor() {
    effect(() => {
      const customerId = this.auth.currentUser()?.customerId;
      if (!customerId) {
        this.wishlistIds.set([]);
        return;
      }
      this.products.getWishlist(customerId).subscribe({
        next: (data) => this.wishlistIds.set(data.map((w: { product: { id: number } }) => w.product.id)),
        error: () => this.wishlistIds.set([]),
      });
    });
  }

  async toggleWishlist(productId: number) {
    const customerId = this.auth.currentUser()?.customerId;
    if (!customerId) {
      this.router.navigate(['/login']);
      return;
    }
    if (this.wishlistIds().includes(productId)) {
      await firstValueFrom(this.products.removeFromWishlist(customerId, productId));
      this.wishlistIds.update((ids) => ids.filter((id) => id !== productId));
    } else {
      await firstValueFrom(this.products.addToWishlist(customerId, productId));
      this.wishlistIds.update((ids) => [...ids, productId]);
    }
  }

  async addToCart(productId: number, quantity = 1) {
    if (!this.auth.currentUser()) {
      this.router.navigate(['/login']);
      return false;
    }
    await this.cart.addItem(productId, quantity);
    return true;
  }
}
