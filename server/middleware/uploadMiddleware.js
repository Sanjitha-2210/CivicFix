import multer from 'multer';
import {
  MAX_IMAGE_SIZE_BYTES,
  validateImageBuffer,
} from '../utils/imageValidator.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const error = new Error(
      'Invalid file type. Only JPEG, PNG, and WEBP images are allowed.'
    );
    error.statusCode = 400;
    return cb(error, false);
  }
  return cb(null, true);
}

export const uploadAfterImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
  },
});

/**
 * Validates actual file signatures and image headers on all uploaded files
 * in req.file or req.files, rejecting MIME-spoofed or corrupted binaries.
 */
export function validateUploadedImages(req, _res, next) {
  try {
    const files = [];
    if (req.file) {
      files.push(req.file);
    }
    if (Array.isArray(req.files)) {
      files.push(...req.files);
    } else if (req.files && typeof req.files === 'object') {
      Object.values(req.files).forEach((group) => {
        if (Array.isArray(group)) files.push(...group);
      });
    }

    for (const file of files) {
      const meta = validateImageBuffer(file.buffer);
      file.validatedMeta = meta;
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
