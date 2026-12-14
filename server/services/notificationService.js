import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { emitToUser } from '../sockets/socketServer.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;
const MAX_LIMIT = 50;

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function parsePagination(query = {}) {
  let page = DEFAULT_PAGE;
  let limit = DEFAULT_LIMIT;

  if (query.page !== undefined) {
    const parsedPage = Number(query.page);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      throw createHttpError('Page must be a positive integer', 400);
    }
    page = parsedPage;
  }

  if (query.limit !== undefined) {
    const parsedLimit = Number(query.limit);
    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_LIMIT
    ) {
      throw createHttpError(
        `Limit must be an integer between 1 and ${MAX_LIMIT}`,
        400
      );
    }
    limit = parsedLimit;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

/**
 * Persists a notification in MongoDB first, then emits it via Socket.IO.
 * Prevents duplicates using unique (recipient, eventKey).
 */
export async function createAndEmitNotification({
  recipientId,
  recipientRole,
  title,
  message,
  type,
  complaintId,
  trackingId = '',
  eventKey,
}) {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return null;
  }

  try {
    const notification = await Notification.create({
      recipient: recipientId,
      recipientRole,
      title,
      message,
      type,
      complaint: complaintId,
      trackingId,
      eventKey,
    });

    emitToUser(recipientId.toString(), 'notification:new', notification);
    return notification;
  } catch (error) {
    // Ignore duplicate eventKey inserts so idempotency never breaks workflows
    if (error.code === 11000) {
      return null;
    }
    console.error(`[NOTIFICATION] Failed to create notification: ${error.message}`);
    return null;
  }
}

/**
 * Notifies the Citizen who owns the complaint.
 */
export async function notifyCitizenForComplaint({
  complaint,
  type,
  title,
  message,
  eventKey,
}) {
  const citizenId =
    complaint.reportedBy?._id?.toString() || complaint.reportedBy?.toString();
  if (!citizenId) return null;

  return createAndEmitNotification({
    recipientId: citizenId,
    recipientRole: 'citizen',
    title,
    message,
    type,
    complaintId: complaint._id,
    trackingId: complaint.complaintId || '',
    eventKey,
  });
}

/**
 * Persists and emits a notification for every active Admin user.
 */
export async function notifyAdminsForNewComplaint(complaint) {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select(
      '_id'
    );
    if (!admins.length) return [];

    const results = await Promise.all(
      admins.map((admin) =>
        createAndEmitNotification({
          recipientId: admin._id,
          recipientRole: 'admin',
          title: 'New Civic Complaint Submitted',
          message: `Complaint ${complaint.complaintId} (${complaint.category}) was submitted at ${complaint.location}.`,
          type: 'NEW_COMPLAINT',
          complaintId: complaint._id,
          trackingId: complaint.complaintId || '',
          eventKey: `new-complaint:${complaint._id}:${admin._id}`,
        })
      )
    );

    return results.filter(Boolean);
  } catch (error) {
    console.error(
      `[NOTIFICATION] Failed to notify admins: ${error.message}`
    );
    return [];
  }
}

export async function getUserNotifications(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { recipient: userId };

  if (query.unreadOnly === 'true' || query.unreadOnly === true) {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getUnreadNotificationCount(userId) {
  return Notification.countDocuments({ recipient: userId, isRead: false });
}

export async function markNotificationAsRead(notificationId, userId) {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw createHttpError('Notification not found', 404);
  }

  if (notification.recipient.toString() !== userId.toString()) {
    throw createHttpError(
      'Access denied. You cannot modify another user\'s notification.',
      403
    );
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return notification;
}

export async function markAllNotificationsAsRead(userId) {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return result.modifiedCount || 0;
}

export async function deleteUserNotification(notificationId, userId) {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw createHttpError('Notification not found', 404);
  }

  if (notification.recipient.toString() !== userId.toString()) {
    throw createHttpError(
      'Access denied. You cannot delete another user\'s notification.',
      403
    );
  }

  await Notification.deleteOne({ _id: notification._id });
  return { deletedId: notificationId };
}
