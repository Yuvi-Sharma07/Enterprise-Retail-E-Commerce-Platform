import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { useAuth } from './context/AuthContext';
import { useTheme } from './lib/theme';
import { IS_DEMO } from './services/api';
import { Login, Register, VerifyEmail, ForgotPassword, ResetPassword } from './pages/AuthPages';
import { Catalog, ProductDetails, CartPage, CheckoutPage, CustomerProfile, WishlistPage } from './pages/CustomerPortal';
// Staff dashboards (and the charts library) load only when someone opens them.
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const WarehouseDashboard = lazy(() => import('./pages/WarehouseDashboard').then((m) => ({ default: m.WarehouseDashboard })));
const SupplierDashboard = lazy(() => import('./pages/SupplierDashboard').then((m) => ({ default: m.SupplierDashboard })));

const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) return <div className="container-page py-24 text-center text-sm text-muted">Loading…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (allowedRoles && user) {
    const allowed = user.roles.some((role) => allowedRoles.includes(role));
    if (!allowed) return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const DemoBar: React.FC = () => {
  const reset = async () => {
    if (!window.confirm('Reset the demo? Your cart, orders and other changes in this browser will be cleared.')) return;
    (await import('./demo/mockApi')).resetDemo();
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.href = import.meta.env.BASE_URL;
  };
  return (
    <div className="bg-fg text-bg">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center text-xs">
        <span>Live demo: the backend runs in your browser and nothing you do here is sent anywhere.</span>
        <button type="button" onClick={reset} className="cursor-pointer underline underline-offset-2 hover:opacity-80">Reset demo</button>
      </div>
    </div>
  );
};

const Footer: React.FC = () => (
  <footer className="mt-24 border-t border-line">
    <div className="container-page flex flex-col gap-2 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
      <p>© {new Date().getFullYear()} rb cart</p>
      <nav className="flex gap-5">
        <Link to="/" className="hover:text-fg">Shop</Link>
        <Link to="/orders" className="hover:text-fg">Orders</Link>
        <Link to="/cart" className="hover:text-fg">Cart</Link>
      </nav>
    </div>
  </footer>
);

function App() {
  const { theme, toggle } = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      {IS_DEMO && <DemoBar />}
      <Navbar theme={theme} onToggleTheme={toggle} />
      <main className="flex-1">
        <Suspense fallback={<div className="container-page py-24 text-center text-sm text-muted">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/product/:id" element={<ProductDetails />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/cart" element={<ProtectedRoute allowedRoles={['ROLE_CUSTOMER']}><CartPage /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute allowedRoles={['ROLE_CUSTOMER']}><CheckoutPage /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute allowedRoles={['ROLE_CUSTOMER']}><CustomerProfile /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute allowedRoles={['ROLE_CUSTOMER']}><WishlistPage /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/warehouse" element={<ProtectedRoute allowedRoles={['ROLE_WAREHOUSE_MANAGER', 'ROLE_ADMIN']}><WarehouseDashboard /></ProtectedRoute>} />
          <Route path="/supplier" element={<ProtectedRoute allowedRoles={['ROLE_SUPPLIER', 'ROLE_ADMIN']}><SupplierDashboard /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

export default App;
