import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from './complaintConstants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

export function validateLoginForm({ email, password }) {
  const errors = {};

  if (!email || !email.trim()) {
    errors.email = 'Email is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

export function validateRegisterForm({
  name,
  email,
  password,
  confirmPassword,
}) {
  const errors = {};

  if (!name || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }

  if (!email || !email.trim()) {
    errors.email = 'Email is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateComplaintForm({
  title,
  description,
  category,
  location,
  imageUrl,
}) {
  const errors = {};
  const validCategories = COMPLAINT_CATEGORIES.map((c) => c.value);

  if (!title || title.trim().length < 5) {
    errors.title = 'Title must be at least 5 characters.';
  } else if (title.trim().length > 150) {
    errors.title = 'Title cannot exceed 150 characters.';
  }

  if (!description || description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  } else if (description.trim().length > 2000) {
    errors.description = 'Description cannot exceed 2000 characters.';
  }

  if (!category || !validCategories.includes(category)) {
    errors.category = 'Please select a valid category.';
  }

  if (!location || location.trim().length < 3) {
    errors.location = 'Location must be at least 3 characters.';
  } else if (location.trim().length > 250) {
    errors.location = 'Location cannot exceed 250 characters.';
  }

  if (imageUrl && imageUrl.trim()) {
    try {
      const parsed = new URL(imageUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.imageUrl = 'Image URL must start with http:// or https://.';
      }
    } catch {
      errors.imageUrl = 'Please enter a valid URL.';
    }
  }

  return errors;
}

export function validateStatusUpdateForm({
  status,
  resolutionNote,
  rejectionReason,
}) {
  const errors = {};

  if (!status || !COMPLAINT_STATUSES.includes(status)) {
    errors.status = 'Please select a valid target status.';
  }

  if (status === 'Resolved') {
    if (!resolutionNote || resolutionNote.trim().length < 5) {
      errors.resolutionNote =
        'Resolution note is required and must be at least 5 characters.';
    }
  }

  if (status === 'Rejected') {
    if (!rejectionReason || rejectionReason.trim().length < 5) {
      errors.rejectionReason =
        'Rejection reason is required and must be at least 5 characters.';
    }
  }

  return errors;
}
