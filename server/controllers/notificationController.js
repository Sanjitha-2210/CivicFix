import {
  deleteUserNotification,
  getUnreadNotificationCount,
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';

export async function getNotifications(req, res, next) {
  try {
    const result = await getUserNotifications(req.user.id, req.query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getUnreadCount(req, res, next) {
  try {
    const unreadCount = await getUnreadNotificationCount(req.user.id);
    return res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    return next(error);
  }
}

export async function markAsRead(req, res, next) {
  try {
    const notification = await markNotificationAsRead(
      req.params.id,
      req.user.id
    );
    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      notification,
    });
  } catch (error) {
    return next(error);
  }
}

export async function markAllAsRead(req, res, next) {
  try {
    const modifiedCount = await markAllNotificationsAsRead(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      modifiedCount,
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeNotification(req, res, next) {
  try {
    await deleteUserNotification(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}
