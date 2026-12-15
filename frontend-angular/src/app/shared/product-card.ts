import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyService } from '../services/currency.service';
import { IconComponent } from './icon';
import { ProductImageComponent } from './ui';

export interface ProductSummary {
  id: number;
  name: string;
  price: number;
  imageUrl?: string;
  brandName?: string;
  categoryName?: string;
  stockLevel?: number | null;
}

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, IconComponent, ProductImageComponent],
  template: `
    @let p = product();
    <a [routerLink]="['/product', p.id]" class="group block">
      <div class="relative overflow-hidden rounded bg-subtle">
        <app-product-image [src]="p.imageUrl" [alt]="p.name" class="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.02]" />
        @if (showWishlist()) {
          <button
            type="button"
            (click)="$event.preventDefault(); $event.stopPropagation(); toggleWishlist.emit(p.id)"
            class="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-surface/90 text-fg shadow-sm backdrop-blur transition hover:bg-surface"
            [attr.aria-label]="wishlisted() ? 'Remove from wishlist' : 'Save to wishlist'"
            [attr.aria-pressed]="wishlisted()"
          >
            <app-icon name="heart" [class]="'h-4 w-4' + (wishlisted() ? ' fill-fg text-fg' : '')" />
          </button>
        }
        @if (lowStock()) {
          <span class="absolute left-3.5 top-3.5 rounded-full bg-surface px-2.5 py-1 text-xs text-fg">Only {{ p.stockLevel }} left</span>
        }
        @if (outOfStock()) {
          <span class="absolute left-3.5 top-3.5 rounded-full bg-surface px-2.5 py-1 text-xs text-muted">Out of stock</span>
        }
        @if (showAddToCart() && !outOfStock()) {
          <button
            type="button"
            (click)="add($event)"
            class="btn btn-primary btn-sm absolute inset-x-3 bottom-3 translate-y-2 opacity-0 shadow-sm transition-all group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
          >
            <app-icon [name]="added() ? 'check' : 'plus'" class="h-3.5 w-3.5" />
            {{ added() ? 'Added to cart' : 'Add to cart' }}
          </button>
        }
      </div>
      <div class="mt-4 flex items-start justify-between gap-4 text-[15px]">
        <h3 class="text-fg">{{ p.name }}</h3>
        <p class="shrink-0 tabular-nums text-fg">{{ currency.formatPrice(+p.price) }}</p>
      </div>
      @if (p.brandName || p.categoryName) {
        <p class="mt-1 text-[13px] text-muted">{{ subtitle() }}</p>
      }
    </a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent {
  currency = inject(CurrencyService);

  product = input.required<ProductSummary>();
  wishlisted = input(false);
  showWishlist = input(false);
  showAddToCart = input(false);
  toggleWishlist = output<number>();
  addToCart = output<number>();
  added = signal(false);

  outOfStock = () => this.product().stockLevel != null && this.product().stockLevel! <= 0;
  lowStock = () => {
    const s = this.product().stockLevel;
    return s != null && s > 0 && s <= 10;
  };
  subtitle = () => [this.product().brandName, this.product().categoryName].filter(Boolean).join(' · ');

  add(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    this.addToCart.emit(this.product().id);
    this.added.set(true);
    setTimeout(() => this.added.set(false), 1500);
  }
}
