const STATUS_STYLES = {
  Reported: 'border-gold/50 bg-amber-50 text-amber-900',
  Submitted: 'border-gold/50 bg-amber-50 text-amber-900',
  'Under Review': 'border-forest/20 bg-sage text-forest',
  Acknowledged: 'border-forest/20 bg-sage text-forest',
  Assigned: 'border-amber-300 bg-amber-50 text-amber-900',
  'In Progress': 'border-amber-300 bg-amber-100/80 text-amber-950',
  'On Hold': 'border-slate-300 bg-slate-100 text-slate-800',
  Resolved: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  Verified: 'border-emerald-400 bg-emerald-100/80 text-emerald-950',
  Closed: 'border-forest bg-forest text-warm-white',
  Reopened: 'border-amber-400 bg-amber-100 text-amber-950',
  Rejected: 'border-red-200 bg-red-50 text-red-800',
};

function StatusBadge({ status }) {
  const styleClass =
    STATUS_STYLES[status] || 'border-slate-200 bg-slate-100 text-slate-800';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styleClass}`}
    >
      {status}
    </span>
  );
}

export default StatusBadge;
