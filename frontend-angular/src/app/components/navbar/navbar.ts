import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { CURRENCY_MAP, CurrencyCode, CurrencyService } from '../../services/currency.service';
import { ThemeService } from '../../shared/theme.service';
import { IconComponent } from '../../shared/icon';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, FormsModule, IconComponent],
  templateUrl: './navbar.html',
  // The host is the sticky element: a sticky <header> inside it could only stick within the host's own height.
  host: { class: 'sticky top-0 z-40 block' },
})
export class NavbarComponent {
  auth = inject(AuthService);
  cart = inject(CartService);
  currency = inject(CurrencyService);
  theme = inject(ThemeService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private el = inject(ElementRef<HTMLElement>);

  currencies = (Object.keys(CURRENCY_MAP) as CurrencyCode[]).map((code) => ({ code, symbol: CURRENCY_MAP[code].symbol }));
  search = '';
  menuOpen = signal(false);

  user = this.auth.currentUser;
  isCustomer = computed(() => !!this.user()?.roles.includes('ROLE_CUSTOMER'));
  cartCount = computed(() => this.cart.cartItems().reduce((n, item) => n + item.quantity, 0));
  roleLabel = computed(() => (this.user()?.roles ?? []).map((r) => r.replace('ROLE_', '').replace('_', ' ').toLowerCase()).join(', '));
  dashboard = computed(() => {
    const roles = this.user()?.roles ?? [];
    if (roles.includes('ROLE_ADMIN')) return { to: '/admin', label: 'Admin dashboard' };
    if (roles.includes('ROLE_WAREHOUSE_MANAGER')) return { to: '/warehouse', label: 'Warehouse' };
    if (roles.includes('ROLE_SUPPLIER')) return { to: '/supplier', label: 'Supplier portal' };
    return null;
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => (this.search = params.get('q') ?? ''));
  }

  @HostListener('document:mousedown', ['$event'])
  closeMenu(event: MouseEvent) {
    if (this.menuOpen() && !this.el.nativeElement.querySelector('[data-menu]')?.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  submitSearch() {
    const q = this.search.trim();
    this.router.navigate(['/'], { queryParams: q ? { q } : {} });
  }

  setCurrency(code: string) {
    this.currency.setCurrency(code as CurrencyCode);
  }

  signOut() {
    this.menuOpen.set(false);
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
