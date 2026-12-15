import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { useAuth } from './context/AuthContext';
import { useTheme } from './lib/theme';
import { Login, Register, VerifyEmail, ForgotPassword, ResetPassword } from './pages/AuthPages';
import { Catalog, ProductDetails, CartPage, CheckoutPage, CustomerProfile, WishlistPage } from './pages/CustomerPortal';
import { AdminDashboard } from './pages/AdminDashboard';
import { WarehouseDashboard } from './pages/WarehouseDashboard';
import { SupplierDashboard } from './pages/SupplierDashboard';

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
      <Navbar theme={theme} onToggleTheme={toggle} />
      <main className="flex-1">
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
      </main>
      <Footer />
    </div>
  );
}

export default App;
