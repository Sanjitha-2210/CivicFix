import {
  getCloudinaryClient,
  isCloudinaryConfigured,
} from '../config/cloudinary.js';
import { validateImageBuffer } from '../utils/imageValidator.js';

const ALLOWED_MEDIA_CATEGORIES = new Set([
  'citizen',
  'progress',
  'resolution',
]);

const VALID_PUBLIC_ID_REGEX = /^civicfix\/complaints\/[a-zA-Z0-9_/-]+$/;

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function isValidCloudinaryPublicId(publicId) {
  return (
    typeof publicId === 'string' &&
    VALID_PUBLIC_ID_REGEX.test(publicId) &&
    !publicId.includes('..')
  );
}

/**
 * Uploads a validated image buffer to Cloudinary using authenticated delivery
 * under civicfix/complaints/{complaintId}/{mediaCategory}.
 */
export async function uploadComplaintImage(
  { buffer, complaintId, mediaCategory = 'citizen', uploadedBy },
  cloudinaryClient = null
) {
  if (!ALLOWED_MEDIA_CATEGORIES.has(mediaCategory)) {
    throw createHttpError('Invalid media category', 400);
  }

  const safeComplaintSegment = String(complaintId || '').replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  if (!safeComplaintSegment) {
    throw createHttpError('Invalid complaint identifier for media upload', 400);
  }

  const validated = validateImageBuffer(buffer);
  const client = cloudinaryClient || getCloudinaryClient();
  const folder = `civicfix/complaints/${safeComplaintSegment}/${mediaCategory}`;

  const uploadResult = await new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        type: 'authenticated',
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          return reject(
            createHttpError(
              `Cloud image upload failed: ${error.message || 'Unknown error'}`,
              502
            )
          );
        }
        return resolve(result);
      }
    );

    stream.end(buffer);
  });

  return {
    publicId: uploadResult.public_id,
    resourceType: uploadResult.resource_type || 'image',
    format: uploadResult.format || validated.format,
    bytes: uploadResult.bytes || buffer.length,
    width: uploadResult.width || validated.width,
    height: uploadResult.height || validated.height,
    mediaCategory,
    uploadedBy,
    uploadedAt: new Date(),
  };
}

/**
 * Generates a short-lived signed delivery URL for a private/authenticated Cloudinary asset.
 */
export function generateSignedDeliveryUrl(
  { publicId, resourceType = 'image', format, expiresInSeconds = 300 },
  cloudinaryClient = null
) {
  if (!isValidCloudinaryPublicId(publicId)) {
    throw createHttpError('Invalid cloud asset identifier', 400);
  }

  const client = cloudinaryClient || getCloudinaryClient();
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

  return client.url(publicId, {
    resource_type: resourceType,
    type: 'authenticated',
    format,
    sign_url: true,
    secure: true,
    expires_at: expiresAt,
  });
}

/**
 * Deletes an authenticated Cloudinary asset safely.
 */
export async function deleteCloudinaryAsset(
  publicId,
  resourceType = 'image',
  cloudinaryClient = null
) {
  if (!isValidCloudinaryPublicId(publicId)) {
    throw createHttpError('Invalid cloud asset identifier', 400);
  }

  const client = cloudinaryClient || getCloudinaryClient();

  try {
    const result = await client.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
      invalidate: true,
    });

    if (result?.result !== 'ok' && result?.result !== 'not found') {
      throw createHttpError('Cloud asset deletion did not succeed', 502);
    }

    return result;
  } catch (error) {
    if (error.statusCode) throw error;
    throw createHttpError(
      `Cloud asset deletion failed: ${error.message || 'Unknown error'}`,
      502
    );
  }
}

/**
 * Best-effort cleanup for orphaned Cloudinary assets if a DB write fails.
 */
export async function cleanupOrphanedAssets(
  mediaItems = [],
  cloudinaryClient = null
) {
  if (!mediaItems.length) return;
  if (!cloudinaryClient && !isCloudinaryConfigured()) return;

  await Promise.allSettled(
    mediaItems
      .filter((item) => item?.publicId && isValidCloudinaryPublicId(item.publicId))
      .map((item) =>
        deleteCloudinaryAsset(
          item.publicId,
          item.resourceType || 'image',
          cloudinaryClient
        )
      )
  );
}
