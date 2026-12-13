import { useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/healthService';

const ISSUE_CATEGORIES = [
  'Road Potholes',
  'Garbage Overflow',
  'Water Leakage',
  'Drainage Blockage',
  'Broken Streetlights',
  'Public Property Damage',
];

function HomePage() {
  const [health, setHealth] = useState({
    loading: true,
    apiConnected: false,
    message: '',
    database: 'unknown',
    error: '',
  });

  const checkHealth = async () => {
    setHealth((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await fetchHealthStatus();
      setHealth({
        loading: false,
        apiConnected: Boolean(data?.success),
        message: data?.message || 'API responded',
        database: data?.database || 'disconnected',
        error: '',
      });
    } catch (err) {
      setHealth({
        loading: false,
        apiConnected: false,
        message: '',
        database: 'disconnected',
        error:
          err.response?.data?.message ||
          err.message ||
          'Unable to reach backend API',
      });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const isDbConnected = health.database === 'connected';

  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      {/* Hero Section */}
      <section className="rounded-2xl border border-forest/10 bg-sage/60 p-8 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-warm-white px-3 py-1 text-xs font-medium text-forest">
          <span className="h-2 w-2 rounded-full bg-gold" />
          Real-Time Civic Issue Reporting &amp; Tracking
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-forest sm:text-4xl">
          CivicFix
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
          A civic infrastructure reporting platform enabling citizens to report
          local public issues and helping municipal administrators review,
          track, and resolve them efficiently.
        </p>

        {/* Supported Issue Categories */}
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-forest/80">
            Supported Infrastructure Categories
          </h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {ISSUE_CATEGORIES.map((category) => (
              <span
                key={category}
                className="rounded-lg border border-forest/15 bg-warm-white px-3.5 py-1.5 text-sm font-medium text-forest"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* System Health Verification Card */}
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-forest">
              System Health Check
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live verification of frontend-to-backend API and MongoDB Atlas
              connectivity.
            </p>
          </div>
          <button
            type="button"
            onClick={checkHealth}
            disabled={health.loading}
            className="inline-flex items-center justify-center rounded-lg bg-forest px-4 py-2 text-sm font-medium text-warm-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {health.loading ? 'Checking...' : 'Refresh Status'}
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-forest/10 bg-warm-white p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Backend API
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  health.loading
                    ? 'bg-gold'
                    : health.apiConnected
                      ? 'bg-emerald-600'
                      : 'bg-red-600'
                }`}
              />
              <span className="text-sm font-semibold text-slate-900">
                {health.loading
                  ? 'Checking...'
                  : health.apiConnected
                    ? health.message
                    : 'Disconnected'}
              </span>
            </div>
            {health.error && (
              <p className="mt-2 text-xs text-red-700">{health.error}</p>
            )}
          </div>

          <div className="rounded-xl border border-forest/10 bg-warm-white p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Database (MongoDB Atlas)
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  health.loading
                    ? 'bg-gold'
                    : isDbConnected
                      ? 'bg-emerald-600'
                      : 'bg-amber-600'
                }`}
              />
              <span className="text-sm font-semibold capitalize text-slate-900">
                {health.loading ? 'Checking...' : health.database}
              </span>
            </div>
            {!health.loading && !isDbConnected && (
              <p className="mt-2 text-xs text-slate-600">
                Configure <code className="font-mono">MONGO_URI</code> in{' '}
                <code className="font-mono">server/.env</code> to connect.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
