import { Routes } from '@angular/router';
import { CatalogComponent } from './pages/catalog/catalog';
import { ProductDetailsComponent } from './pages/product-details/product-details';
import { LoginComponent } from './pages/auth/login/login';
import { RegisterComponent } from './pages/auth/register/register';
import { VerifyComponent } from './pages/auth/verify/verify';
import { ForgotPasswordComponent } from './pages/auth/forgot-password/forgot-password';
import { ResetPasswordComponent } from './pages/auth/reset-password/reset-password';
import { CartComponent } from './pages/cart/cart';
import { CheckoutComponent } from './pages/checkout/checkout';
import { OrdersComponent } from './pages/orders/orders';
import { WishlistComponent } from './pages/wishlist/wishlist';
import { authGuard } from './guards/auth.guard';

const customer = [authGuard(['ROLE_CUSTOMER'])];

export const routes: Routes = [
  { path: '', component: CatalogComponent, title: 'rb cart' },
  { path: 'product/:id', component: ProductDetailsComponent },

  { path: 'login', component: LoginComponent, title: 'Sign in · rb cart' },
  { path: 'register', component: RegisterComponent, title: 'Create account · rb cart' },
  { path: 'verify', component: VerifyComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },

  { path: 'cart', component: CartComponent, canActivate: customer, title: 'Cart · rb cart' },
  { path: 'checkout', component: CheckoutComponent, canActivate: customer, title: 'Checkout · rb cart' },
  { path: 'orders', component: OrdersComponent, canActivate: customer, title: 'Orders · rb cart' },
  { path: 'wishlist', component: WishlistComponent, canActivate: customer, title: 'Wishlist · rb cart' },

  // Staff dashboards load only when someone opens them.
  {
    path: 'admin',
    loadComponent: () => import('./pages/dashboards/admin/admin').then((m) => m.AdminDashboardComponent),
    canActivate: [authGuard(['ROLE_ADMIN'])],
    title: 'Admin · rb cart',
  },
  {
    path: 'warehouse',
    loadComponent: () => import('./pages/dashboards/warehouse/warehouse').then((m) => m.WarehouseDashboardComponent),
    canActivate: [authGuard(['ROLE_WAREHOUSE_MANAGER', 'ROLE_ADMIN'])],
    title: 'Warehouse · rb cart',
  },
  {
    path: 'supplier',
    loadComponent: () => import('./pages/dashboards/supplier/supplier').then((m) => m.SupplierDashboardComponent),
    canActivate: [authGuard(['ROLE_SUPPLIER', 'ROLE_ADMIN'])],
    title: 'Supplier portal · rb cart',
  },

  { path: '**', redirectTo: '' },
];
