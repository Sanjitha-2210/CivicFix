import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  const fallbackPath = isAuthenticated
    ? user?.role === 'admin'
      ? '/admin/dashboard'
      : '/citizen/dashboard'
    : '/login';

  return (
    <div className="mx-auto max-w-lg px-6 py-20 text-center">
      <div className="rounded-2xl border border-forest/15 bg-white p-10 shadow-xs">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          HTTP 403 – Unauthorized
        </span>
        <h1 className="mt-4 text-2xl font-bold text-forest">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          You do not have permission to view this page with your current account
          role.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to={fallbackPath}
            className="rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
          >
            {isAuthenticated ? 'Go to My Dashboard' : 'Sign In'}
          </Link>
          <Link
            to="/"
            className="rounded-lg border border-forest/20 bg-warm-white px-4 py-2 text-sm font-semibold text-forest transition hover:bg-sage"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default UnauthorizedPage;
