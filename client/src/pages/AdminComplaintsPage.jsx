import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ComplaintFilters from '../components/complaints/ComplaintFilters';
import PaginationControls from '../components/complaints/PaginationControls';
import StatusBadge from '../components/complaints/StatusBadge';
import { fetchAllComplaints } from '../services/complaintService';
import {
  formatCategoryLabel,
  formatDateTime,
} from '../utils/complaintConstants';

function AdminComplaintsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status') || '';

  const [filters, setFilters] = useState({
    search: '',
    status: urlStatus,
    category: '',
    dateFrom: '',
    dateTo: '',
  });
  const [page, setPage] = useState(1);
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync status filter when navigating via Admin sidebar links
  useEffect(() => {
    setFilters((prev) =>
      prev.status === urlStatus ? prev : { ...prev, status: urlStatus }
    );
    setPage(1);
  }, [urlStatus]);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAllComplaints({
        page,
        limit: 10,
        ...filters,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load complaints list.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    if (key === 'status') {
      if (value) {
        setSearchParams({ status: value });
      } else {
        setSearchParams({});
      }
    }
    setPage(1);
  };

  const handleReset = () => {
    setFilters({
      search: '',
      status: '',
      category: '',
      dateFrom: '',
      dateTo: '',
    });
    setSearchParams({});
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-forest">
            {filters.status
              ? `${filters.status} Complaints`
              : 'All Civic Complaints'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter, search, and manage reported civic issues across all
            categories.
          </p>
        </div>
        <Link
          to="/admin/dashboard"
          className="text-sm font-semibold text-forest underline decoration-gold/70 underline-offset-4 hover:text-forest-dark"
        >
          ← Back to Overview
        </Link>
      </div>

      <ComplaintFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
        showDateRange
      />

      {error && (
        <div className="space-y-3">
          <FormError message={error} />
          <button
            type="button"
            onClick={loadComplaints}
            className="rounded-lg border border-forest/20 bg-white px-4 py-2 text-xs font-semibold text-forest transition hover:bg-sage"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading complaints..." />
      ) : complaints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-10 text-center text-sm text-slate-600">
          No complaints matched your search or filter criteria.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-forest/15 bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-forest/10 bg-sage/40 text-xs uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Title &amp; Location</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Citizen</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest/10">
                {complaints.map((item) => (
                  <tr key={item._id} className="hover:bg-warm-white/80">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-forest">
                      {item.complaintId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.location}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatCategoryLabel(item.category)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p className="font-medium">
                        {item.reportedBy?.name || '—'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.reportedBy?.email || ''}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(item.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/complaints/${item._id}`}
                        className="inline-block rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-warm-white transition hover:bg-forest-dark"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

export default AdminComplaintsPage;
