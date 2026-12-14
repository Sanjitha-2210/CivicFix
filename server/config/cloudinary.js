import { v2 as cloudinary } from 'cloudinary';

const PLACEHOLDERS = new Set([
  'your_cloudinary_cloud_name',
  'your_cloudinary_api_key',
  'your_cloudinary_api_secret',
]);

export function isCloudinaryConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !PLACEHOLDERS.has(cloudName) &&
      !PLACEHOLDERS.has(apiKey) &&
      !PLACEHOLDERS.has(apiSecret)
  );
}

/**
 * Configures and returns the Cloudinary v2 SDK instance.
 * Throws a 503 error if required environment variables are missing.
 */
export function getCloudinaryClient() {
  if (!isCloudinaryConfigured()) {
    const error = new Error(
      'Cloud media storage is not configured. Please set Cloudinary credentials on the server.'
    );
    error.statusCode = 503;
    throw error;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });

  return cloudinary;
}
