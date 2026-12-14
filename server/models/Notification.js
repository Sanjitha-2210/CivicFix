import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'COMPLAINT_SUBMITTED',
  'NEW_COMPLAINT',
  'COMPLAINT_ASSIGNED',
  'COMPLAINT_REASSIGNED',
  'STATUS_UPDATED',
  'COMPLAINT_RESOLVED',
  'COMPLAINT_VERIFIED',
  'COMPLAINT_CLOSED',
  'COMPLAINT_REOPENED',
  'COMPLAINT_REJECTED',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipientRole: {
      type: String,
      enum: ['citizen', 'admin'],
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
    },
    trackingId: {
      type: String,
      trim: true,
      default: '',
    },
    eventKey: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, eventKey: 1 }, { unique: true });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
