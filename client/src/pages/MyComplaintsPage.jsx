import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FormError from '../components/common/FormError';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ComplaintFilters from '../components/complaints/ComplaintFilters';
import PaginationControls from '../components/complaints/PaginationControls';
import StatusBadge from '../components/complaints/StatusBadge';
import { fetchMyComplaints } from '../services/complaintService';
import {
  formatCategoryLabel,
  formatDateTime,
} from '../utils/complaintConstants';

const INITIAL_FILTERS = { search: '', status: '', category: '' };

function MyComplaintsPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyComplaints({
        page,
        limit: 8,
        ...filters,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load your complaints.'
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
    setPage(1);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-forest">
            My Complaints
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track the status and resolution history of issues you have reported.
          </p>
        </div>
        <Link
          to="/citizen/complaints/new"
          className="inline-flex items-center justify-center rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
        >
          + Report New Issue
        </Link>
      </div>

      <ComplaintFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
      />

      {error && (
        <div className="mt-5">
          <FormError message={error} />
        </div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <LoadingSpinner label="Loading your complaints..." />
        ) : complaints.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">
              No complaints matched your current filters.
            </p>
            <Link
              to="/citizen/complaints/new"
              className="mt-4 inline-block rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-forest-dark"
            >
              Report a New Issue
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {complaints.map((item) => (
                <article
                  key={item._id}
                  className="flex flex-col justify-between rounded-2xl border border-forest/15 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-forest">
                        {item.complaintId}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-3 text-xs text-slate-500">
                    <div>
                      <span className="font-medium text-forest">
                        {formatCategoryLabel(item.category)}
                      </span>{' '}
                      · {item.location}
                      <p className="mt-0.5">{formatDateTime(item.createdAt)}</p>
                    </div>
                    <Link
                      to={`/citizen/complaints/${item._id}`}
                      className="rounded-lg border border-forest/20 bg-warm-white px-3 py-1.5 font-semibold text-forest transition hover:bg-sage"
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <PaginationControls
              pagination={pagination}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default MyComplaintsPage;
