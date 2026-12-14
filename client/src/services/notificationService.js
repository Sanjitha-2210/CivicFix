import api from './api';

export async function fetchNotifications({
  page = 1,
  limit = 15,
  unreadOnly = false,
} = {}) {
  const response = await api.get('/notifications', {
    params: {
      page,
      limit,
      ...(unreadOnly ? { unreadOnly: 'true' } : {}),
    },
  });
  return response.data;
}

export async function fetchUnreadCount() {
  const response = await api.get('/notifications/unread-count');
  return response.data;
}

export async function markNotificationAsRead(id) {
  const response = await api.patch(`/notifications/${id}/read`);
  return response.data;
}

export async function markAllNotificationsAsRead() {
  const response = await api.patch('/notifications/read-all');
  return response.data;
}

export async function deleteNotification(id) {
  const response = await api.delete(`/notifications/${id}`);
  return response.data;
}
