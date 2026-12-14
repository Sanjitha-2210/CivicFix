import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/complaints/StatCard';
import StatusBadge from '../components/complaints/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { fetchCitizenDashboardData } from '../services/complaintService';
import {
  formatCategoryLabel,
  formatDateTime,
} from '../utils/complaintConstants';

function CitizenDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ stats: null, recentComplaints: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const result = await fetchCitizenDashboardData();
        if (active) {
          setData(result);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              'Unable to load your complaint statistics.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-forest/15 bg-sage/60 p-7 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center rounded-full border border-gold/40 bg-warm-white px-3 py-1 text-xs font-semibold text-forest">
            Citizen Portal
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-forest sm:text-3xl">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Report civic infrastructure issues and track municipal resolution
            progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/citizen/complaints/new"
            className="rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
          >
            + Report New Issue
          </Link>
          <Link
            to="/citizen/complaints"
            className="rounded-lg border border-forest/20 bg-warm-white px-4 py-2.5 text-sm font-semibold text-forest transition hover:bg-sage"
          >
            My Complaints
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <FormError message={error} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your complaint overview..." />
      ) : (
        <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Total Reported" value={data.stats?.total ?? 0} />
            <StatCard
              label="Pending"
              value={data.stats?.pending ?? 0}
              accent="sage"
            />
            <StatCard
              label="In Progress"
              value={data.stats?.inProgress ?? 0}
              accent="gold"
            />
            <StatCard
              label="Resolved"
              value={data.stats?.resolved ?? 0}
              accent="emerald"
            />
            <StatCard
              label="Rejected"
              value={data.stats?.rejected ?? 0}
              accent="red"
            />
          </section>

          <section className="mt-8 rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-forest">
                Recent Complaints
              </h2>
              <Link
                to="/citizen/complaints"
                className="text-sm font-semibold text-forest underline decoration-gold/70 underline-offset-4 hover:text-forest-dark"
              >
                View all
              </Link>
            </div>

            {data.recentComplaints.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-forest/20 bg-warm-white p-8 text-center">
                <p className="text-sm text-slate-600">
                  You have not submitted any civic complaints yet.
                </p>
                <Link
                  to="/citizen/complaints/new"
                  className="mt-4 inline-block rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
                >
                  Report Your First Issue
                </Link>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-forest/10">
                {data.recentComplaints.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-forest">
                          {item.complaintId}
                        </span>
                        <StatusBadge status={item.status} />
                        <span className="rounded bg-sage px-2 py-0.5 text-xs font-medium text-forest">
                          {formatCategoryLabel(item.category)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.location} · {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <Link
                      to={`/citizen/complaints/${item._id}`}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-forest/20 bg-warm-white px-3.5 py-1.5 text-xs font-semibold text-forest transition hover:bg-sage"
                    >
                      Track Details
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default CitizenDashboard;
