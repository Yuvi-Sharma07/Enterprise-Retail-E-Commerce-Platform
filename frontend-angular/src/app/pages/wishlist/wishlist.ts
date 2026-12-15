import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { ShopperService } from '../../shared/wishlist.service';
import { ProductCardComponent, ProductSummary } from '../../shared/product-card';
import { EmptyStateComponent, LoadingBlockComponent, PageHeaderComponent } from '../../shared/ui';

interface WishlistEntry {
  id: number;
  product: { id: number; name: string; price: number; imageUrl?: string; brand?: { name: string } };
}

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink, ProductCardComponent, EmptyStateComponent, LoadingBlockComponent, PageHeaderComponent],
  template: `
    <div class="container-page py-8 sm:py-10">
      <app-page-header title="Wishlist" [description]="description()" />
      @if (loading()) {
        <app-loading-block [rows]="2" />
      } @else if (products().length === 0) {
        <app-empty-state icon="heart" title="Nothing saved yet" description="Tap the heart on any product to keep it here for later.">
          <a routerLink="/" class="btn btn-primary">Browse products</a>
        </app-empty-state>
      } @else {
        <div class="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          @for (p of products(); track p.id) {
            <app-product-card [product]="p" [wishlisted]="true" [showWishlist]="true" [showAddToCart]="true" (toggleWishlist)="remove($event)" (addToCart)="shopper.addToCart($event)" />
          }
        </div>
      }
    </div>
  `,
})
export class WishlistComponent {
  private auth = inject(AuthService);
  private productService = inject(ProductService);
  shopper = inject(ShopperService);

  entries = signal<WishlistEntry[]>([]);
  loading = signal(true);
  products = computed<ProductSummary[]>(() =>
    this.entries().map(({ product }) => ({ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, brandName: product.brand?.name })),
  );
  description = computed(() => (this.entries().length ? `${this.entries().length} saved ${this.entries().length === 1 ? 'item' : 'items'}` : ''));

  constructor() {
    const customerId = this.auth.currentUser()?.customerId;
    if (!customerId) return;
    this.productService.getWishlist(customerId).subscribe({
      next: (data) => {
        this.entries.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  async remove(productId: number) {
    await this.shopper.toggleWishlist(productId);
    this.entries.update((list) => list.filter((e) => e.product.id !== productId));
  }
}
