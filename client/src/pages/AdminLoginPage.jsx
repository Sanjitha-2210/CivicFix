import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { validateLoginForm } from '../utils/validators';

function AdminLoginPage() {
  const { login, logout, isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-white">
        <LoadingSpinner label="Verifying administrator session..." />
      </div>
    );
  }

  if (isAuthenticated && user?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validateLoginForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setApiError('');

    try {
      const loggedInUser = await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (loggedInUser.role !== 'admin') {
        await logout();
        setApiError('Invalid administrator credentials.');
        return;
      }

      navigate('/admin/dashboard', { replace: true });
    } catch (error) {
      setApiError(
        error.response?.data?.message || 'Invalid administrator credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-white text-slate-900">
      <header className="border-b border-forest/15 bg-forest text-warm-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-warm-white text-sm font-bold text-forest">
              CF
            </span>
            <span className="text-lg font-semibold tracking-tight">
              CivicFix
            </span>
            <span className="rounded-full border border-gold/60 bg-forest-dark px-2.5 py-0.5 text-xs font-semibold text-gold">
              Admin Portal
            </span>
          </div>
          <span className="text-xs text-sage">Restricted Access</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-forest/20 bg-white p-8 shadow-xs">
          <div className="mb-6">
            <span className="inline-flex items-center rounded-full border border-gold/50 bg-sage px-3 py-1 text-xs font-semibold text-forest">
              Administrator Login
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-forest">
              Admin Sign In
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Authorized municipal administrators only. Public registration is
              disabled for this portal.
            </p>
          </div>

          <div className="mb-5">
            <FormError message={apiError} />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-sm font-medium text-slate-800"
              >
                Administrator Email
              </label>
              <input
                id="admin-login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="admin@civicfix.gov"
                className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-sm font-medium text-slate-800"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter administrator password"
                  className="w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-2.5 my-auto h-7 rounded px-2 text-xs font-medium text-forest hover:bg-sage focus:outline-none focus:ring-2 focus:ring-forest/20"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-700">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-warm-white transition hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Sign In to Admin Portal'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default AdminLoginPage;
