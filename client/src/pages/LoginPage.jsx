import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { validateLoginForm } from '../utils/validators';

function LoginPage() {
  const { login, logout, isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const registrationSuccess = location.state?.registrationSuccess || '';

  if (loading) {
    return <LoadingSpinner label="Checking authentication..." />;
  }

  if (isAuthenticated && user?.role === 'citizen') {
    return <Navigate to="/citizen/dashboard" replace />;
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

      if (loggedInUser.role !== 'citizen') {
        await logout();
        setApiError(
          'This portal is for Citizens only. Please use your dedicated Admin or Officer login URL.'
        );
        return;
      }

      navigate('/citizen/dashboard', { replace: true });
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          'Unable to sign in. Please check your credentials and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-14">
      <div className="rounded-2xl border border-forest/15 bg-white p-8 shadow-xs">
        <div className="mb-6">
          <span className="inline-block rounded-full bg-sage px-3 py-1 text-xs font-semibold text-forest">
            CivicFix Account
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-forest">
            Sign in to CivicFix
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your Citizen or Administrator portal.
          </p>
        </div>

        {registrationSuccess && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {registrationSuccess}
          </div>
        )}

        <div className="mb-5">
          <FormError message={apiError} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-800"
            >
              Email Address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-forest/20 bg-warm-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-800"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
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
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to CivicFix?{' '}
          <Link
            to="/register"
            className="font-semibold text-forest underline decoration-gold/70 underline-offset-4 hover:text-forest-dark"
          >
            Create a Citizen account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
