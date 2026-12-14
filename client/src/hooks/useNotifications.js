import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService';
import { connectSocket, disconnectSocket } from '../services/socketClient';

export function useNotifications() {
  const { isAuthenticated, token, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchNotifications({
        page: 1,
        limit: 20,
        unreadOnly,
      });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load notifications.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, unreadOnly]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }

    loadNotifications();

    const socket = connectSocket(token);
    if (!socket) return undefined;

    const handleConnect = () => {
      loadNotifications();
    };

    const handleNewNotification = (incoming) => {
      if (!incoming?._id) return;
      if (user?.id && incoming.recipient && incoming.recipient !== user.id) {
        return;
      }

      setNotifications((prev) => {
        if (prev.some((n) => n._id === incoming._id)) {
          return prev;
        }
        return [incoming, ...prev];
      });
      setUnreadCount((prev) => prev + (incoming.isRead ? 0 : 1));
    };

    const handleConnectError = (err) => {
      const msg = String(err?.message || '').toLowerCase();
      if (
        msg.includes('invalid') ||
        msg.includes('expired') ||
        msg.includes('inactive') ||
        msg.includes('unauthorized') ||
        msg.includes('authentication')
      ) {
        disconnectSocket();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('notification:new', handleNewNotification);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('notification:new', handleNewNotification);
      socket.off('connect_error', handleConnectError);
    };
  }, [isAuthenticated, token, user?.id, loadNotifications]);

  const markAsRead = useCallback(async (id) => {
    try {
      const data = await markNotificationAsRead(id);
      const updated = data.notification;
      setNotifications((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to mark notification as read.'
      );
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) =>
        prev.map((item) => ({
          ...item,
          isRead: true,
          readAt: item.readAt || new Date().toISOString(),
        }))
      );
      setUnreadCount(0);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to mark all as read.'
      );
    }
  }, []);

  const removeNotification = useCallback(async (id) => {
    try {
      await deleteNotification(id);
      setNotifications((prev) => {
        const target = prev.find((item) => item._id === id);
        if (target && !target.isRead) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
        return prev.filter((item) => item._id !== id);
      });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete notification.'
      );
    }
  }, []);

  return {
    notifications,
    unreadCount,
    unreadOnly,
    setUnreadOnly,
    loading,
    error,
    refresh: loadNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
  };
}
