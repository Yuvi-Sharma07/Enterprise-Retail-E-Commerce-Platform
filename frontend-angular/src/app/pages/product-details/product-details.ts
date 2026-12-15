import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CurrencyService } from '../../services/currency.service';
import { ProductService } from '../../services/product.service';
import { ShopperService } from '../../shared/wishlist.service';
import { IconComponent } from '../../shared/icon';
import { ProductCardComponent, ProductSummary } from '../../shared/product-card';
import { EmptyStateComponent, ProductImageComponent, QuantityStepperComponent, StarsComponent } from '../../shared/ui';
import { errorMessage, formatDate } from '../../shared/shop';

interface Product extends ProductSummary {
  description?: string;
  sku?: string;
  categoryId?: number;
}

interface Review {
  id: number;
  rating: number;
  reviewText?: string;
  createdAt?: string;
  customer?: { firstName?: string; lastName?: string };
}

@Component({
  selector: 'app-product-details',
  imports: [RouterLink, FormsModule, IconComponent, ProductCardComponent, EmptyStateComponent, ProductImageComponent, QuantityStepperComponent, StarsComponent],
  templateUrl: './product-details.html',
})
export class ProductDetailsComponent {
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  auth = inject(AuthService);
  currency = inject(CurrencyService);
  shopper = inject(ShopperService);

  readonly formatDate = formatDate;
  private id = toSignal(this.route.paramMap, { requireSync: true });

  product = signal<Product | null>(null);
  notFound = signal(false);
  reviews = signal<Review[]>([]);
  avgRating = signal(0);
  codes = signal<{ barcode?: string; qrcode?: string }>({});
  related = signal<ProductSummary[]>([]);
  quantity = signal(1);
  adding = signal(false);
  added = signal(false);
  rating = signal(5);
  reviewText = '';
  reviewMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  outOfStock = computed(() => {
    const s = this.product()?.stockLevel;
    return s != null && s <= 0;
  });
  lowStock = computed(() => {
    const s = this.product()?.stockLevel;
    return s != null && s > 0 && s <= 10;
  });
  maxQuantity = computed(() => {
    const s = this.product()?.stockLevel;
    return s && s > 0 ? Math.min(99, s) : 99;
  });
  wishlisted = computed(() => !!this.product() && this.shopper.wishlistIds().includes(this.product()!.id));
  ratingSummary = computed(() => {
    const n = this.reviews().length;
    return n > 0 ? `${this.avgRating().toFixed(1)} · ${n} ${n === 1 ? 'review' : 'reviews'}` : 'No reviews yet';
  });

  constructor() {
    effect((onCleanup) => {
      const id = Number(this.id().get('id'));
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      this.product.set(null);
      this.notFound.set(false);
      this.quantity.set(1);
      this.codes.set({});
      this.related.set([]);
      this.reviewMessage.set(null);
      window.scrollTo(0, 0);

      this.productService.getProduct(id).subscribe({
        next: (p: Product) => {
          if (cancelled) return;
          this.product.set(p);
          if (p.sku) {
            Promise.all([firstValueFrom(this.productService.getBarcode(encodeURIComponent(p.sku))), firstValueFrom(this.productService.getQrcode(encodeURIComponent(p.sku)))])
              .then(([b, qr]) => !cancelled && this.codes.set({ barcode: b.image, qrcode: qr.image }))
              .catch(() => this.codes.set({}));
          }
          if (p.categoryId) {
            this.productService.getProducts({ page: 0, size: 5, sortBy: 'id', direction: 'DESC', categoryId: String(p.categoryId) }).subscribe({
              next: (r) => !cancelled && this.related.set((r.content || []).filter((x: ProductSummary) => x.id !== p.id).slice(0, 4)),
            });
          }
        },
        error: () => !cancelled && this.notFound.set(true),
      });
      this.productService.getReviews(id).subscribe({ next: (r) => !cancelled && this.reviews.set(r), error: () => this.reviews.set([]) });
      this.productService.getAverageRating(id).subscribe({ next: (r) => !cancelled && this.avgRating.set(Number(r) || 0), error: () => this.avgRating.set(0) });
    });
  }

  reviewerName(r: Review): string {
    return r.customer ? `${r.customer.firstName ?? ''} ${(r.customer.lastName ?? '').charAt(0)}.`.trim() : 'Customer';
  }

  async addToCart() {
    const p = this.product();
    if (!p) return;
    this.adding.set(true);
    try {
      if (await this.shopper.addToCart(p.id, this.quantity())) {
        this.added.set(true);
        setTimeout(() => this.added.set(false), 2000);
      }
    } finally {
      this.adding.set(false);
    }
  }

  async submitReview() {
    const p = this.product();
    const customerId = this.auth.currentUser()?.customerId;
    if (!p || !customerId) return;
    try {
      await firstValueFrom(this.productService.submitReview(p.id, customerId, this.rating(), this.reviewText));
      this.reviewText = '';
      this.rating.set(5);
      this.reviewMessage.set({ type: 'success', text: 'Thanks! Your review will appear once it has been approved.' });
    } catch (err) {
      this.reviewMessage.set({ type: 'error', text: errorMessage(err, 'Could not submit your review.') });
    }
  }
}
