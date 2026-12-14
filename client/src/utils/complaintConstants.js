export const COMPLAINT_CATEGORIES = [
  { value: 'pothole', label: 'Road Pothole' },
  { value: 'garbage', label: 'Garbage Overflow' },
  { value: 'water leakage', label: 'Water Leakage' },
  { value: 'drainage', label: 'Drainage Blockage' },
  { value: 'streetlight', label: 'Broken Streetlight' },
  { value: 'public property damage', label: 'Public Property Damage' },
  { value: 'other', label: 'Other' },
];

export const COMPLAINT_STATUSES = [
  'Reported',
  'Submitted',
  'Under Review',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'On Hold',
  'Resolved',
  'Verified',
  'Closed',
  'Reopened',
  'Rejected',
];

export const VALID_STATUS_TRANSITIONS = {
  Reported: ['Under Review', 'Acknowledged', 'Assigned', 'In Progress', 'On Hold', 'Rejected'],
  Submitted: ['Under Review', 'Acknowledged', 'Assigned', 'In Progress', 'On Hold', 'Rejected'],
  'Under Review': ['Acknowledged', 'Assigned', 'In Progress', 'On Hold', 'Rejected'],
  Acknowledged: ['Assigned', 'In Progress', 'On Hold', 'Resolved', 'Rejected'],
  Assigned: ['In Progress', 'On Hold', 'Resolved', 'Rejected'],
  'In Progress': ['On Hold', 'Resolved', 'Assigned', 'Rejected'],
  'On Hold': ['In Progress', 'Assigned', 'Resolved', 'Rejected'],
  Resolved: [],
  Verified: ['Closed', 'Reopened'],
  Closed: ['Reopened'],
  Reopened: ['Under Review', 'Assigned', 'In Progress', 'Rejected'],
  Rejected: [],
};

export function formatCategoryLabel(value) {
  const found = COMPLAINT_CATEGORIES.find((item) => item.value === value);
  return found ? found.label : value;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function getBackendAssetUrl(relativePath) {
  if (!relativePath) return '';
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  const apiBase =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  const serverOrigin = apiBase.replace(/\/api\/?$/, '');
  return `${serverOrigin}${relativePath.startsWith('/') ? '' : '/'}${relativePath}`;
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffSeconds = Math.floor(
    (Date.now() - new Date(isoString).getTime()) / 1000
  );
  if (Number.isNaN(diffSeconds) || diffSeconds < 60) return 'Just now';

  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }

  return formatDateTime(isoString);
}
