export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function parsePngDimensions(buffer) {
  // PNG signature (8 bytes) + IHDR length (4) + 'IHDR' (4) + width (4) + height (4)
  if (buffer.length < 33) return null;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i += 1) {
    if (buffer[i] !== sig[i]) return null;
  }
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') return null;

  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width <= 0 || height <= 0) return null;

  // Verify IEND chunk exists to catch truncated/corrupted PNGs
  const iendMarker = Buffer.from([
    0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  if (!buffer.includes(iendMarker)) return null;

  return { format: 'png', mimeType: 'image/png', width, height };
}

function parseJpegDimensions(buffer) {
  if (buffer.length < 10) return null;
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
    return null;
  }

  // Verify JPEG EOI (FF D9) exists
  let hasEoi = false;
  for (let i = buffer.length - 2; i >= 2; i -= 1) {
    if (buffer[i] === 0xff && buffer[i + 1] === 0xd9) {
      hasEoi = true;
      break;
    }
  }
  if (!hasEoi) return null;

  let offset = 2;
  while (offset + 4 < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];

    // Skip padding FF bytes
    if (marker === 0xff) {
      offset += 1;
      continue;
    }

    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }

    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2 || offset + 2 + segmentLength > buffer.length) {
      return null;
    }

    // Start of Frame markers (SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15)
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof && segmentLength >= 7) {
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      if (width > 0 && height > 0) {
        return { format: 'jpeg', mimeType: 'image/jpeg', width, height };
      }
      return null;
    }

    offset += 2 + segmentLength;
  }

  return null;
}

function parseWebpDimensions(buffer) {
  if (buffer.length < 25) return null;
  if (
    buffer.toString('ascii', 0, 4) !== 'RIFF' ||
    buffer.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return null;
  }

  const chunkHeader = buffer.toString('ascii', 12, 16);

  if (chunkHeader === 'VP8 ' && buffer.length >= 30) {
    // Keyframe signature 0x9d 0x01 0x2a at offset 23..25
    if (buffer[23] !== 0x9d || buffer[24] !== 0x01 || buffer[25] !== 0x2a) {
      return null;
    }
    const width = buffer.readUInt16LE(26) & 0x3fff;
    const height = buffer.readUInt16LE(28) & 0x3fff;
    if (width > 0 && height > 0) {
      return { format: 'webp', mimeType: 'image/webp', width, height };
    }
  } else if (chunkHeader === 'VP8L' && buffer.length >= 25) {
    if (buffer[20] !== 0x2f) return null;
    const b1 = buffer[21];
    const b2 = buffer[22];
    const b3 = buffer[23];
    const b4 = buffer[24];
    const width = 1 + (((b2 & 0x3f) << 8) | b1);
    const height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
    if (width > 0 && height > 0) {
      return { format: 'webp', mimeType: 'image/webp', width, height };
    }
  } else if (chunkHeader === 'VP8X' && buffer.length >= 30) {
    const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
    const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
    if (width > 0 && height > 0) {
      return { format: 'webp', mimeType: 'image/webp', width, height };
    }
  }

  return null;
}

/**
 * Validates an image buffer by inspecting magic bytes and structural headers
 * rather than trusting client-supplied MIME types or file extensions.
 */
export function validateImageBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const error = new Error('Uploaded image file is empty.');
    error.statusCode = 400;
    throw error;
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    const error = new Error('Uploaded image exceeds the 5 MB size limit.');
    error.statusCode = 400;
    throw error;
  }

  const parsed =
    parsePngDimensions(buffer) ||
    parseJpegDimensions(buffer) ||
    parseWebpDimensions(buffer);

  if (!parsed) {
    const error = new Error(
      'Invalid or corrupted image file. Only valid JPEG, PNG, and WebP images are supported.'
    );
    error.statusCode = 400;
    throw error;
  }

  return parsed;
}
