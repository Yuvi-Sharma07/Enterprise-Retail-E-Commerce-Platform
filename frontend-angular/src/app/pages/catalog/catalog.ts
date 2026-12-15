import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { ShopperService } from '../../shared/wishlist.service';
import { IconComponent } from '../../shared/icon';
import { ProductCardComponent, ProductSummary } from '../../shared/product-card';
import { EmptyStateComponent, ProductImageComponent } from '../../shared/ui';
import { SORT_OPTIONS, SortKey, parseSearch } from '../../shared/shop';

const PAGE_SIZE = 12;

interface Category {
  id: number;
  name: string;
}

@Component({
  selector: 'app-catalog',
  imports: [FormsModule, IconComponent, ProductCardComponent, ProductImageComponent, EmptyStateComponent],
  templateUrl: './catalog.html',
})
export class CatalogComponent {
  private productService = inject(ProductService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  shopper = inject(ShopperService);

  readonly sortOptions = SORT_OPTIONS;
  readonly approach = [
    ['Free delivery', 'On every order, in 3–5 days'],
    ['30-day returns', 'Free, no questions asked'],
    ['Secure checkout', 'Payments handled by Stripe'],
  ];

  private params = toSignal(this.route.queryParamMap, { requireSync: true });
  q = computed(() => this.params().get('q') ?? '');
  categoryId = computed(() => this.params().get('category') ?? '');
  sort = computed(() => (this.params().get('sort') as SortKey) || 'newest');
  page = computed(() => Math.max(0, Number(this.params().get('page') ?? 0) || 0));
  minPrice = computed(() => this.params().get('min') ?? '');
  maxPriceParam = computed(() => this.params().get('max') ?? '');
  parsed = computed(() => parseSearch(this.q()));
  maxPrice = computed(() => this.maxPriceParam() || (this.parsed().maxPrice != null ? String(this.parsed().maxPrice) : ''));

  products = signal<ProductSummary[]>([]);
  totalPages = signal(1);
  totalItems = signal(0);
  loading = signal(true);
  error = signal('');
  categories = signal<Category[]>([]);
  trending = signal<ProductSummary[]>([]);
  filtersOpen = signal(false);
  priceDraft = { min: '', max: '' };

  activeCategory = computed(() => this.categories().find((c) => String(c.id) === this.categoryId()));
  filtered = computed(() => !!(this.q() || this.categoryId() || this.minPrice() || this.maxPriceParam()));
  showHome = computed(() => !this.filtered() && this.page() === 0);
  popular = computed(() => this.trending().filter((t) => !this.products().some((p) => p.id === t.id)));
  title = computed(() => (this.q() ? `Results for “${this.q()}”` : this.activeCategory()?.name ?? 'All products'));
  pages = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i));
  searchedFor = computed(() => {
    const query = this.parsed().query;
    return query && query.toLowerCase() !== this.q().trim().toLowerCase() ? query : '';
  });
  chips = computed(() => {
    const chips: { key: string; label: string }[] = [];
    if (this.q()) chips.push({ key: 'q', label: `“${this.q()}”` });
    const category = this.activeCategory();
    if (category) chips.push({ key: 'category', label: category.name });
    if (this.minPrice()) chips.push({ key: 'min', label: `From $${this.minPrice()}` });
    if (this.maxPriceParam()) chips.push({ key: 'max', label: `Up to $${this.maxPriceParam()}` });
    return chips;
  });
  skeletons = Array.from({ length: 8 });

  constructor() {
    this.productService.getCategories().subscribe({ next: (data) => this.categories.set(data), error: () => this.categories.set([]) });
    this.productService.getFrequentlyViewed(4).subscribe({ next: (data) => this.trending.set(data || []), error: () => this.trending.set([]) });

    effect(() => {
      this.priceDraft = { min: this.minPrice(), max: this.maxPriceParam() };
    });

    effect((onCleanup) => {
      const option = SORT_OPTIONS.find((o) => o.key === this.sort()) ?? SORT_OPTIONS[0];
      this.loading.set(true);
      this.error.set('');
      const sub = this.productService
        .getProducts({
          page: this.page(),
          size: PAGE_SIZE,
          sortBy: option.sortBy,
          direction: option.direction,
          query: this.parsed().query,
          categoryId: this.categoryId(),
          minPrice: this.minPrice(),
          maxPrice: this.maxPrice(),
        })
        .subscribe({
          next: (data) => {
            this.products.set(data.content || []);
            this.totalPages.set(data.totalPages || 1);
            this.totalItems.set(data.totalElements ?? (data.content || []).length);
            this.loading.set(false);
          },
          error: () => {
            this.error.set('We could not load products. Check that the backend is running and try again.');
            this.loading.set(false);
          },
        });
      onCleanup(() => sub.unsubscribe());
    });
  }

  update(changes: Record<string, string | null>, resetPage = true) {
    const next: Params = { ...this.route.snapshot.queryParams };
    for (const [key, value] of Object.entries(changes)) {
      if (value) next[key] = value;
      else delete next[key];
    }
    if (resetPage && !('page' in changes)) delete next['page'];
    this.router.navigate([], { queryParams: next });
  }

  goToPage(i: number) {
    this.update({ page: i > 0 ? String(i) : null });
    window.scrollTo({ top: (document.getElementById('products')?.offsetTop ?? 0) - 80 });
  }

  applyPrice() {
    this.update({ min: this.priceDraft.min ? String(this.priceDraft.min) : null, max: this.priceDraft.max ? String(this.priceDraft.max) : null });
  }

  removeFilter(key: string) {
    this.update({ [key]: null });
  }

  clearAll() {
    this.router.navigate([], { queryParams: {} });
  }

  scrollTo(id: string, event: Event) {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }
}
