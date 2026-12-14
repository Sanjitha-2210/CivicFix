import { formatDateTime } from '../../utils/complaintConstants';
import ImagePreview from '../media/ImagePreview';
import StatusBadge from './StatusBadge';

function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <p className="text-sm text-slate-500">
        No status updates recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-forest/20 pl-5">
      {history.map((entry, index) => (
        <li
          key={`${entry.status}-${entry.changedAt}-${index}`}
          className="relative"
        >
          <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-warm-white bg-forest" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={entry.status} />
            <time className="text-xs text-slate-500">
              {formatDateTime(entry.changedAt)}
            </time>
          </div>
          {entry.note && (
            <p className="mt-1.5 text-sm text-slate-700">{entry.note}</p>
          )}
          {entry.imageUrl && (
            <div className="mt-2 max-w-44">
              <ImagePreview
                src={entry.imageUrl}
                alt={`${entry.status} update`}
                className="h-28 w-44 rounded-lg border border-forest/15 object-cover"
              />
            </div>
          )}
          {entry.changedBy && (
            <p className="mt-1 text-xs text-slate-500">
              Updated by {entry.changedBy.name || 'System'} (
              {entry.changedBy.role || 'user'})
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

export default StatusTimeline;
