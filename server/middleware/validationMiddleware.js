import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  MAX_STATUS_NOTE_LENGTH,
} from '../models/Complaint.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput(req, res, next) {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Name is required and must be at least 2 characters',
    });
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
  }

  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 8 characters long',
    });
  }

  return next();
}

export function validateLoginInput(req, res, next) {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
  }

  if (typeof password !== 'string' || password.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Password is required',
    });
  }

  return next();
}

export function validateObjectIdParam(paramName = 'id') {
  return (req, res, next) => {
    const id = req.params?.[paramName];
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint ID format',
      });
    }
    return next();
  };
}

export function validateCreateComplaint(req, res, next) {
  const { title, description, category, location, imageUrl } = req.body || {};

  if (typeof title !== 'string' || title.trim().length < 5) {
    return res.status(400).json({
      success: false,
      message: 'Title is required and must be at least 5 characters',
    });
  }

  if (title.trim().length > 150) {
    return res.status(400).json({
      success: false,
      message: 'Title cannot exceed 150 characters',
    });
  }

  if (typeof description !== 'string' || description.trim().length < 10) {
    return res.status(400).json({
      success: false,
      message: 'Description is required and must be at least 10 characters',
    });
  }

  if (description.trim().length > 2000) {
    return res.status(400).json({
      success: false,
      message: 'Description cannot exceed 2000 characters',
    });
  }

  if (
    typeof category !== 'string' ||
    !COMPLAINT_CATEGORIES.includes(category)
  ) {
    return res.status(400).json({
      success: false,
      message: `Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`,
    });
  }

  if (typeof location !== 'string' || location.trim().length < 3) {
    return res.status(400).json({
      success: false,
      message: 'Location is required and must be at least 3 characters',
    });
  }

  if (location.trim().length > 250) {
    return res.status(400).json({
      success: false,
      message: 'Location cannot exceed 250 characters',
    });
  }

  if (imageUrl !== undefined && imageUrl !== '') {
    if (typeof imageUrl !== 'string' || imageUrl.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Image URL must be a string up to 500 characters',
      });
    }

    try {
      const parsed = new URL(imageUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return res.status(400).json({
          success: false,
          message: 'Image URL must use http or https protocol',
        });
      }
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid image URL',
      });
    }
  }

  return next();
}

export function validateStatusUpdate(req, res, next) {
  const { status, note, resolutionNote, rejectionReason } = req.body || {};
  const maxLengthError = (fieldName) =>
    `${fieldName} cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`;

  if (typeof status !== 'string' || !COMPLAINT_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Status must be one of: ${COMPLAINT_STATUSES.join(', ')}`,
    });
  }

  if (status === 'Rejected') {
    if (
      typeof rejectionReason !== 'string' ||
      rejectionReason.trim().length < 5
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Rejection reason is required and must be at least 5 characters',
      });
    }
  }

  if (
    typeof rejectionReason === 'string' &&
    rejectionReason.trim().length > MAX_STATUS_NOTE_LENGTH
  ) {
    return res.status(400).json({
      success: false,
      message: maxLengthError('Rejection reason'),
    });
  }

  if (status === 'Resolved') {
    if (
      typeof resolutionNote !== 'string' ||
      resolutionNote.trim().length < 5
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Resolution note is required and must be at least 5 characters',
      });
    }
  }

  if (
    typeof resolutionNote === 'string' &&
    resolutionNote.trim().length > MAX_STATUS_NOTE_LENGTH
  ) {
    return res.status(400).json({
      success: false,
      message: maxLengthError('Resolution note'),
    });
  }

  if (note !== undefined && typeof note !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Note must be a string',
    });
  }

  if (typeof note === 'string' && note.trim().length > MAX_STATUS_NOTE_LENGTH) {
    return res.status(400).json({
      success: false,
      message: maxLengthError('Note'),
    });
  }

  return next();
}

export function validateDepartmentInput(req, res, next) {
  const { name, code, description } = req.body || {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Department name is required and must be at least 2 characters',
    });
  }

  if (name.trim().length > 100) {
    return res.status(400).json({
      success: false,
      message: 'Department name cannot exceed 100 characters',
    });
  }

  if (typeof code !== 'string' || code.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Department code is required and must be at least 2 characters',
    });
  }

  if (code.trim().length > 20 || !/^[a-zA-Z0-9_-]+$/.test(code.trim())) {
    return res.status(400).json({
      success: false,
      message:
        'Department code must be 2–20 alphanumeric characters (hyphens/underscores allowed)',
    });
  }

  if (
    description !== undefined &&
    (typeof description !== 'string' || description.trim().length > 500)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Description cannot exceed 500 characters',
    });
  }

  return next();
}

export function validateAssignComplaint(req, res, next) {
  const {
    departmentId,
    officerName,
    officerDesignation,
    officerContact,
    note,
  } = req.body || {};

  if (!departmentId || !mongoose.Types.ObjectId.isValid(departmentId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid department ID is required',
    });
  }

  if (typeof officerName !== 'string' || officerName.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message:
        'Responsible officer name is required and must be at least 2 characters',
    });
  }

  if (
    typeof officerDesignation !== 'string' ||
    officerDesignation.trim().length < 2
  ) {
    return res.status(400).json({
      success: false,
      message:
        'Officer designation is required and must be at least 2 characters',
    });
  }

  if (
    officerContact !== undefined &&
    (typeof officerContact !== 'string' || officerContact.trim().length > 50)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Officer contact cannot exceed 50 characters',
    });
  }

  if (
    note !== undefined &&
    (typeof note !== 'string' || note.trim().length > MAX_STATUS_NOTE_LENGTH)
  ) {
    return res.status(400).json({
      success: false,
      message: `Assignment note cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
    });
  }

  return next();
}

export function validateVerifyComplaint(req, res, next) {
  const { action, verificationNote } = req.body || {};

  if (!['verify', 'close', 'reopen'].includes(action)) {
    return res.status(400).json({
      success: false,
      message: 'Verification action must be one of: verify, close, reopen',
    });
  }

  if (
    typeof verificationNote !== 'string' ||
    verificationNote.trim().length < 5
  ) {
    return res.status(400).json({
      success: false,
      message:
        'Verification note is required and must be at least 5 characters',
    });
  }

  if (verificationNote.trim().length > MAX_STATUS_NOTE_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Verification note cannot exceed ${MAX_STATUS_NOTE_LENGTH} characters`,
    });
  }

  return next();
}
