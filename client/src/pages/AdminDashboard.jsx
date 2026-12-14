import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import DistributionChart from '../components/complaints/DistributionChart';
import StatCard from '../components/complaints/StatCard';
import StatusBadge from '../components/complaints/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { fetchAdminStats } from '../services/complaintService';
import {
  formatCategoryLabel,
  formatDateTime,
} from '../utils/complaintConstants';

const STATUS_BAR_COLORS = {
  Reported: 'bg-gold',
  Acknowledged: 'bg-forest/70',
  'In Progress': 'bg-amber-600',
  Resolved: 'bg-emerald-700',
  Rejected: 'bg-red-600',
};

function AdminDashboard() {
  const { user } = useAuth();
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAdminStats();
      setStatsData(result);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load administrator dashboard statistics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const counts = statsData?.counts || {
    total: 0,
    reported: 0,
    acknowledged: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  };

  const statusChartItems = (statsData?.statusDistribution || []).map(
    (entry) => ({
      label: entry.status,
      count: entry.count,
      colorClass: STATUS_BAR_COLORS[entry.status] || 'bg-forest',
    })
  );

  const categoryChartItems = (statsData?.categoryDistribution || []).map(
    (entry) => ({
      label: formatCategoryLabel(entry.category),
      count: entry.count,
    })
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-forest/15 bg-sage/60 p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-forest">
            Municipal Overview
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Welcome back, <span className="font-medium">{user?.name}</span>.
            Monitor live complaint metrics and manage municipal resolutions.
          </p>
        </div>

        <Link
          to="/admin/complaints"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
        >
          Manage All Complaints
        </Link>
      </div>

      {error && (
        <div className="space-y-3">
          <FormError message={error} />
          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-lg border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest transition hover:bg-sage"
          >
            Retry Loading Statistics
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading municipal statistics..." />
      ) : (
        <>
          {/* 6 Summary Cards */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Total" value={counts.total} />
            <StatCard label="Reported" value={counts.reported} accent="gold" />
            <StatCard
              label="Acknowledged"
              value={counts.acknowledged}
              accent="sage"
            />
            <StatCard
              label="In Progress"
              value={counts.inProgress}
              accent="gold"
            />
            <StatCard
              label="Resolved"
              value={counts.resolved}
              accent="emerald"
            />
            <StatCard label="Rejected" value={counts.rejected} accent="red" />
          </section>

          {/* Status & Category Distributions */}
          <section className="grid gap-6 lg:grid-cols-2">
            <DistributionChart
              title="Complaint Status Distribution"
              items={statusChartItems}
              total={counts.total}
            />
            <DistributionChart
              title="Complaint Category Distribution"
              items={categoryChartItems}
              total={counts.total}
              barColorClass="bg-forest"
            />
          </section>

          {/* Recent Complaints & Latest Activity */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs lg:col-span-2">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base font-semibold text-forest">
                  Recent Complaints
                </h2>
                <Link
                  to="/admin/complaints"
                  className="text-xs font-semibold text-forest underline decoration-gold/70 underline-offset-4 hover:text-forest-dark"
                >
                  View all
                </Link>
              </div>

              {(statsData?.recentComplaints || []).length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  No complaints have been reported yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-forest/10 text-xs uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 pr-3">ID</th>
                        <th className="py-2.5 pr-3">Title</th>
                        <th className="py-2.5 pr-3">Category</th>
                        <th className="py-2.5 pr-3">Status</th>
                        <th className="py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-forest/10">
                      {statsData.recentComplaints.map((item) => (
                        <tr key={item._id} className="hover:bg-warm-white/70">
                          <td className="py-3 pr-3 font-mono text-xs font-semibold text-forest">
                            {item.complaintId}
                          </td>
                          <td className="py-3 pr-3 font-medium text-slate-900">
                            {item.title}
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-600">
                            {formatCategoryLabel(item.category)}
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/admin/complaints/${item._id}`}
                              className="rounded-lg border border-forest/20 bg-warm-white px-2.5 py-1 text-xs font-semibold text-forest transition hover:bg-sage"
                            >
                              Review
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-forest/15 bg-white p-6 shadow-xs">
              <h2 className="text-base font-semibold text-forest">
                Latest Complaint Activity
              </h2>

              {(statsData?.latestActivity || []).length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No recent activity recorded.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {statsData.latestActivity.map((act) => (
                    <li
                      key={`${act.complaintObjectId}-${act.changedAt}`}
                      className="border-b border-forest/10 pb-3 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/admin/complaints/${act.complaintObjectId}`}
                          className="font-mono text-xs font-semibold text-forest hover:underline"
                        >
                          {act.complaintId}
                        </Link>
                        <StatusBadge status={act.status} />
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-slate-800">
                        {act.title}
                      </p>
                      {act.note && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {act.note}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDateTime(act.changedAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminDashboard;
