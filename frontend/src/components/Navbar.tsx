import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, Heart, LayoutDashboard, LogOut, Moon, Package, Search, ShoppingBag, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCurrency, CURRENCY_MAP, type CurrencyCode } from '../context/CurrencyContext';

interface Props {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function dashboardFor(roles: string[]): { to: string; label: string } | null {
  if (roles.includes('ROLE_ADMIN')) return { to: '/admin', label: 'Admin dashboard' };
  if (roles.includes('ROLE_WAREHOUSE_MANAGER')) return { to: '/warehouse', label: 'Warehouse' };
  if (roles.includes('ROLE_SUPPLIER')) return { to: '/supplier', label: 'Supplier portal' };
  return null;
}

export const Navbar: React.FC<Props> = ({ theme, onToggleTheme }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const { cartItems } = useCart();
  const { currency, setCurrency } = useCurrency();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isCustomer = !!user?.roles.includes('ROLE_CUSTOMER');
  const dashboard = user ? dashboardFor(user.roles) : null;
  const cartCount = cartItems.reduce((n, item) => n + item.quantity, 0);

  useEffect(() => {
    setSearch(params.get('q') ?? '');
  }, [params]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  };

  const signOut = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-4 sm:gap-6">
        <Link to="/" className="flex shrink-0 items-center gap-2 text-fg" aria-label="rb cart home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-fg">
            <ShoppingBag className="h-4 w-4" strokeWidth={2.25} />
          </span>
          <span className="hidden text-lg font-semibold tracking-tight sm:inline">rb cart</span>
        </Link>

        <nav className="hidden items-center gap-1 text-sm md:flex">
          <NavLink to="/" end className={({ isActive }) => `rounded-md px-3 py-1.5 transition ${isActive ? 'text-fg font-medium' : 'text-muted hover:text-fg'}`}>
            Shop
          </NavLink>
          {dashboard && (
            <NavLink to={dashboard.to} className={({ isActive }) => `rounded-md px-3 py-1.5 transition ${isActive ? 'text-fg font-medium' : 'text-muted hover:text-fg'}`}>
              {dashboard.label}
            </NavLink>
          )}
        </nav>

        <form onSubmit={submitSearch} className="relative ml-auto w-full max-w-md" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, e.g. shoes under 150"
            className="input h-10 rounded-full pl-9"
            aria-label="Search products"
          />
        </form>

        <div className="flex shrink-0 items-center gap-1">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="hidden h-9 cursor-pointer rounded-md bg-transparent px-2 text-sm text-muted hover:text-fg focus:outline-none lg:block"
            aria-label="Currency"
          >
            {(Object.keys(CURRENCY_MAP) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_MAP[code].symbol} {code}
              </option>
            ))}
          </select>

          <button type="button" onClick={onToggleTheme} className="icon-btn" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          {isCustomer && (
            <>
              <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
                <Heart className="h-[18px] w-[18px]" />
              </Link>
              <Link to="/cart" className="icon-btn relative" aria-label={`Cart, ${cartCount} items`}>
                <ShoppingBag className="h-[18px] w-[18px]" />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          )}

          {isAuthenticated && user ? (
            <div className="relative ml-1" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-1.5 rounded-full border border-line pl-1 pr-2 transition hover:bg-subtle cursor-pointer"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-subtle text-xs font-semibold uppercase text-fg">
                  {user.email.charAt(0)}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted" />
              </button>
              {menuOpen && (
                <div role="menu" className="card absolute right-0 mt-2 w-60 overflow-hidden p-1 shadow-lg">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-medium text-fg">{user.email}</p>
                    <p className="text-xs text-muted">{user.roles.map((r) => r.replace('ROLE_', '').replace('_', ' ').toLowerCase()).join(', ')}</p>
                  </div>
                  <div className="my-1 border-t border-line" />
                  {dashboard && <MenuLink to={dashboard.to} icon={<LayoutDashboard className="h-4 w-4" />} label={dashboard.label} onClick={() => setMenuOpen(false)} />}
                  {isCustomer && <MenuLink to="/orders" icon={<Package className="h-4 w-4" />} label="Orders" onClick={() => setMenuOpen(false)} />}
                  {isCustomer && <MenuLink to="/wishlist" icon={<Heart className="h-4 w-4" />} label="Wishlist" onClick={() => setMenuOpen(false)} />}
                  <div className="my-1 border-t border-line" />
                  <button type="button" role="menuitem" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-subtle hover:text-fg cursor-pointer">
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-1">
              <Link to="/login" className="btn btn-ghost btn-sm">
                <User className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm hidden sm:inline-flex">
                Create account
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const MenuLink: React.FC<{ to: string; icon: React.ReactNode; label: string; onClick: () => void }> = ({ to, icon, label, onClick }) => (
  <Link to={to} role="menuitem" onClick={onClick} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted hover:bg-subtle hover:text-fg">
    {icon} {label}
  </Link>
);
