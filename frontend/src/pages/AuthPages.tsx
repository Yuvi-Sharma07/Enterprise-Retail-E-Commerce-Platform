import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string; error?: string } } };
  return e.response?.data?.message || e.response?.data?.error || fallback;
}

const AuthShell: React.FC<{ title: string; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }> = ({ title, subtitle, children, footer, wide }) => (
  <div className="container-page flex justify-center py-12 sm:py-20">
    <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-sm'}`}>
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="card p-6 sm:p-8">{children}</div>
      {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
    </div>
  </div>
);

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@ecomm.com', password: 'customer123' },
  { label: 'Admin', email: 'admin@ecomm.com', password: 'admin123' },
  { label: 'Warehouse', email: 'manager@ecomm.com', password: 'manager123' },
  { label: 'Supplier', email: 'supplier@ecomm.com', password: 'supplier123' },
];

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.roles.includes('ROLE_ADMIN')) navigate('/admin');
      else if (user.roles.includes('ROLE_WAREHOUSE_MANAGER')) navigate('/warehouse');
      else if (user.roles.includes('ROLE_SUPPLIER')) navigate('/supplier');
      else navigate('/');
    } catch (err) {
      setError(errorMessage(err, 'Incorrect email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your account"
      footer={<>New here? <Link to="/register" className="font-medium text-fg hover:underline">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="password">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs text-muted hover:text-fg">Forgot password?</Link>
          </div>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button type="submit" disabled={loading} className="btn btn-primary h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </button>
      </form>

      <div className="mt-6 border-t border-line pt-5">
        <p className="mb-3 text-xs text-muted">Demo accounts (fills the form):</p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword(a.password);
                setError('');
              }}
              className="btn btn-secondary btn-sm"
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
};

const ROLES = [
  { value: 'CUSTOMER', label: 'Shopper', description: 'Browse and buy products' },
  { value: 'SUPPLIER', label: 'Supplier', description: 'Fulfil purchase orders' },
  { value: 'WAREHOUSE_MANAGER', label: 'Warehouse', description: 'Manage stock' },
];

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState('CUSTOMER');
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phone: '', address: '' });
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isCustomer = role === 'CUSTOMER';

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const payload = {
        email: form.email,
        password: form.password,
        role,
        firstName: isCustomer ? form.firstName : undefined,
        lastName: isCustomer ? form.lastName : undefined,
        phone: isCustomer ? form.phone : undefined,
        address: isCustomer ? form.address : undefined,
      };
      const res = await API.post('/auth/register', payload);
      setSuccess(res.data.message || 'Account created. Check your email to verify it, then sign in.');
      setTimeout(() => navigate('/login'), 6000);
    } catch (err) {
      setError(errorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      wide
      title="Create your account"
      subtitle="It only takes a minute"
      footer={<>Already have an account? <Link to="/login" className="font-medium text-fg hover:underline">Sign in</Link></>}
    >
      {success ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
          <p className="mt-4 text-sm text-fg">{success}</p>
          <Link to="/login" className="btn btn-primary mt-6">Go to sign in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="label">Account type</legend>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => (
                <label key={r.value} className={`cursor-pointer rounded-lg border p-3 transition ${role === r.value ? 'border-fg bg-subtle' : 'border-line hover:border-line-strong'}`}>
                  <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="sr-only" />
                  <span className="block text-sm font-medium text-fg">{r.label}</span>
                  <span className="mt-0.5 block text-xs text-muted">{r.description}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {isCustomer && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="firstName">First name</label>
                <input id="firstName" required value={form.firstName} onChange={set('firstName')} className="input" autoComplete="given-name" />
              </div>
              <div>
                <label className="label" htmlFor="lastName">Last name</label>
                <input id="lastName" required value={form.lastName} onChange={set('lastName')} className="input" autoComplete="family-name" />
              </div>
            </div>
          )}

          <div>
            <label className="label" htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" required value={form.email} onChange={set('email')} className="input" autoComplete="email" placeholder="you@example.com" />
          </div>
          <div>
            <label className="label" htmlFor="reg-password">Password</label>
            <input id="reg-password" type="password" required minLength={6} value={form.password} onChange={set('password')} className="input" autoComplete="new-password" />
            <p className="hint">At least 6 characters.</p>
          </div>

          {isCustomer && (
            <>
              <div>
                <label className="label" htmlFor="phone">Phone <span className="font-normal text-muted">(optional)</span></label>
                <input id="phone" type="tel" value={form.phone} onChange={set('phone')} className="input" autoComplete="tel" />
              </div>
              <div>
                <label className="label" htmlFor="address">Delivery address <span className="font-normal text-muted">(optional)</span></label>
                <input id="address" value={form.address} onChange={set('address')} className="input" autoComplete="street-address" />
              </div>
            </>
          )}

          {error && <div className="alert alert-error">{error}</div>}
          <button type="submit" disabled={loading} className="btn btn-primary h-10 w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email…');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('This verification link is missing its token.');
      return;
    }
    API.get(`/auth/verify?token=${encodeURIComponent(token)}`)
      .then((res) => {
        setStatus('success');
        setMessage(res.data.message || 'Your email is verified. You can sign in now.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(errorMessage(err, 'This verification link is invalid or has expired.'));
      });
  }, [searchParams]);

  return (
    <AuthShell title="Email verification">
      <div className="text-center">
        {status === 'verifying' && <Loader2 className="mx-auto h-10 w-10 animate-spin text-muted" />}
        {status === 'success' && <CheckCircle2 className="mx-auto h-10 w-10 text-success" />}
        {status === 'error' && <XCircle className="mx-auto h-10 w-10 text-danger" />}
        <p className="mt-4 text-sm text-fg">{message}</p>
        {status !== 'verifying' && <Link to="/login" className="btn btn-primary mt-6">Go to sign in</Link>}
      </div>
    </AuthShell>
  );
};

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await API.post('/auth/forgot-password', { email });
      setSuccess(res.data.message || 'If that email has an account, a reset link is on its way.');
    } catch (err) {
      setError(errorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We’ll email you a link to choose a new one"
      footer={<Link to="/login" className="font-medium text-fg hover:underline">Back to sign in</Link>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="forgot-email">Email</label>
          <input id="forgot-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
        </div>
        {success && <div className="alert alert-success">{success}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <button type="submit" disabled={loading} className="btn btn-primary h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Send reset link
        </button>
      </form>
    </AuthShell>
  );
};

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const token = searchParams.get('token');
    if (!token) {
      setError('This reset link is missing its token.');
      return;
    }
    setLoading(true);
    try {
      const res = await API.post('/auth/reset-password', { token, newPassword: password });
      setSuccess(res.data.message || 'Your password has been changed. Redirecting to sign in…');
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(errorMessage(err, 'Could not reset your password. The link may have expired.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="new-password">New password</label>
          <input id="new-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input" autoComplete="new-password" />
        </div>
        {success && <div className="alert alert-success">{success}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <button type="submit" disabled={loading} className="btn btn-primary h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Update password
        </button>
      </form>
    </AuthShell>
  );
};
