import api from './api';

function cleanQueryParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  });
  return cleaned;
}

export async function createComplaint(payload, onUploadProgress = null) {
  const hasFiles =
    payload.file || (Array.isArray(payload.files) && payload.files.length > 0);

  if (hasFiles) {
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('category', payload.category);
    formData.append('location', payload.location);
    if (payload.imageUrl) {
      formData.append('imageUrl', payload.imageUrl);
    }
    if (payload.file) {
      formData.append('image', payload.file);
    }
    if (Array.isArray(payload.files)) {
      payload.files.forEach((f) => formData.append('images', f));
    }

    const response = await api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onUploadProgress
        ? (evt) => {
            if (evt.total) {
              onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
            }
          }
        : undefined,
    });
    return response.data;
  }

  const response = await api.post('/complaints', payload);
  return response.data;
}

export async function fetchMyComplaints(params = {}) {
  const response = await api.get('/complaints/my', {
    params: cleanQueryParams(params),
  });
  return response.data;
}

export async function fetchComplaintById(id) {
  const response = await api.get(`/complaints/${id}`);
  return response.data;
}

export async function fetchAllComplaints(params = {}) {
  const response = await api.get('/complaints', {
    params: cleanQueryParams(params),
  });
  return response.data;
}

export async function updateComplaintStatus(id, payload) {
  if (payload.file) {
    const formData = new FormData();
    formData.append('status', payload.status);
    if (payload.note) formData.append('note', payload.note);
    if (payload.resolutionNote) {
      formData.append('resolutionNote', payload.resolutionNote);
    }
    if (payload.rejectionReason) {
      formData.append('rejectionReason', payload.rejectionReason);
    }
    formData.append('progressImage', payload.file);

    const response = await api.patch(`/complaints/${id}/status`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  const response = await api.patch(`/complaints/${id}/status`, payload);
  return response.data;
}

async function computeComplaintStats(fetcher) {
  const [all, reported, acknowledged, inProgress, resolved, rejected] =
    await Promise.all([
      fetcher({ page: 1, limit: 5 }),
      fetcher({ page: 1, limit: 1, status: 'Reported' }),
      fetcher({ page: 1, limit: 1, status: 'Acknowledged' }),
      fetcher({ page: 1, limit: 1, status: 'In Progress' }),
      fetcher({ page: 1, limit: 1, status: 'Resolved' }),
      fetcher({ page: 1, limit: 1, status: 'Rejected' }),
    ]);

  const reportedCount = reported.pagination?.total || 0;
  const acknowledgedCount = acknowledged.pagination?.total || 0;

  return {
    stats: {
      total: all.pagination?.total || 0,
      reported: reportedCount,
      acknowledged: acknowledgedCount,
      pending: reportedCount + acknowledgedCount,
      inProgress: inProgress.pagination?.total || 0,
      resolved: resolved.pagination?.total || 0,
      rejected: rejected.pagination?.total || 0,
    },
    recentComplaints: all.complaints || [],
  };
}

export function fetchCitizenDashboardData() {
  return computeComplaintStats(fetchMyComplaints);
}

export function fetchAdminDashboardData() {
  return computeComplaintStats(fetchAllComplaints);
}

export async function fetchAdminStats() {
  const response = await api.get('/complaints/stats');
  return response.data;
}

export async function assignComplaint(id, payload) {
  const response = await api.post(`/complaints/${id}/assign`, payload);
  return response.data;
}

export async function fetchComplaintAssignments(id) {
  const response = await api.get(`/complaints/${id}/assignments`);
  return response.data;
}

export async function resolveComplaintWithEvidence(
  id,
  { resolutionNote, file }
) {
  const formData = new FormData();
  formData.append('resolutionNote', resolutionNote);
  if (file) {
    formData.append('afterImage', file);
  }

  const response = await api.post(`/complaints/${id}/resolve`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function verifyComplaintResolution(id, payload) {
  const response = await api.patch(`/complaints/${id}/verify`, payload);
  return response.data;
}

export async function deleteComplaintMedia(complaintId, mediaId) {
  const response = await api.delete(
    `/complaints/${complaintId}/media/${mediaId}`
  );
  return response.data;
}
