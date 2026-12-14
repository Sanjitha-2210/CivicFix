import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { after, afterEach, before, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { errorHandler } from '../middleware/errorHandler.js';
import Complaint from '../models/Complaint.js';
import complaintRoutes from '../routes/complaintRoutes.js';
import {
  deleteCloudinaryAsset,
  generateSignedDeliveryUrl,
  isValidCloudinaryPublicId,
  uploadComplaintImage,
} from '../services/mediaService.js';
import { validateImageBuffer } from '../utils/imageValidator.js';

const JWT_SECRET = 'module08-media-tests-only';
const CITIZEN_A_ID = new mongoose.Types.ObjectId().toString();
const CITIZEN_B_ID = new mongoose.Types.ObjectId().toString();
const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const COMPLAINT_ID = new mongoose.Types.ObjectId();
const MEDIA_ID = new mongoose.Types.ObjectId();

// Minimal valid 1x1 PNG
const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

// Minimal valid 1x1 JPEG (SOI + SOF0 1x1 + EOI)
const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01,
  0x11, 0x00, 0xff, 0xd9,
]);

// Minimal valid WebP VP8L (1x1)
const VALID_WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56,
  0x50, 0x38, 0x4c, 0x0d, 0x00, 0x00, 0x00, 0x2f, 0x00, 0x00, 0x00, 0x00, 0x00,
]);

const originalReadyState = mongoose.connection.readyState;
const originalJwtSecret = process.env.JWT_SECRET;
const originalFindById = Complaint.findById;

const app = express();
app.use(express.json());
app.use('/api/complaints', complaintRoutes);
app.use(errorHandler);

let httpServer;
let baseUrl;

function tokenFor(id, role) {
  return jwt.sign({ role }, JWT_SECRET, { subject: id, expiresIn: '5m' });
}

function makeChain(value) {
  const chain = {
    populate: () => chain,
    then: (res, rej) => Promise.resolve(value).then(res, rej),
  };
  return chain;
}

before(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  mongoose.connection.readyState = 1;

  httpServer = http.createServer(app);
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

afterEach(() => {
  mongoose.connection.readyState = 1;
  Complaint.findById = originalFindById;
});

after(async () => {
  mongoose.connection.readyState = originalReadyState;
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
  await new Promise((resolve) => httpServer.close(resolve));
});

test('validateImageBuffer accepts valid PNG, JPEG, and WebP buffers', () => {
  const pngMeta = validateImageBuffer(VALID_PNG);
  const jpgMeta = validateImageBuffer(VALID_JPEG);
  const webpMeta = validateImageBuffer(VALID_WEBP);

  assert.equal(pngMeta.format, 'png');
  assert.equal(pngMeta.width, 1);
  assert.equal(jpgMeta.format, 'jpeg');
  assert.equal(jpgMeta.width, 1);
  assert.equal(webpMeta.format, 'webp');
  assert.equal(webpMeta.width, 1);
});

test('validateImageBuffer rejects spoofed, corrupted, and oversized buffers', () => {
  assert.throws(
    () => validateImageBuffer(Buffer.from('MZ executable spoof')),
    /Invalid or corrupted image/
  );
  assert.throws(
    () => validateImageBuffer(VALID_PNG.subarray(0, 20)),
    /Invalid or corrupted image/
  );
  assert.throws(
    () => validateImageBuffer(Buffer.alloc(5 * 1024 * 1024 + 10)),
    /exceeds the 5 MB/
  );
});

test('mediaService uploads, generates signed URL, and deletes with mocked Cloudinary client', async () => {
  const fakeClient = {
    uploader: {
      upload_stream(options, cb) {
        const stream = new PassThrough();
        stream.on('finish', () => {
          cb(null, {
            public_id: `${options.folder}/sample123`,
            resource_type: 'image',
            format: 'png',
            bytes: VALID_PNG.length,
            width: 1,
            height: 1,
          });
        });
        return stream;
      },
      async destroy() {
        return { result: 'ok' };
      },
    },
    url(publicId, opts) {
      assert.equal(opts.type, 'authenticated');
      assert.equal(opts.sign_url, true);
      return `https://res.cloudinary.com/demo/image/authenticated/s--sig--/${publicId}.${opts.format}`;
    },
  };

  const uploaded = await uploadComplaintImage(
    {
      buffer: VALID_PNG,
      complaintId: 'CF-20261214-TEST01',
      mediaCategory: 'citizen',
      uploadedBy: CITIZEN_A_ID,
    },
    fakeClient
  );

  assert.equal(
    uploaded.publicId,
    'civicfix/complaints/CF-20261214-TEST01/citizen/sample123'
  );
  assert.equal(uploaded.mediaCategory, 'citizen');

  const signedUrl = generateSignedDeliveryUrl(
    { publicId: uploaded.publicId, format: 'png' },
    fakeClient
  );
  assert.ok(signedUrl.includes('/authenticated/'));

  const delRes = await deleteCloudinaryAsset(
    uploaded.publicId,
    'image',
    fakeClient
  );
  assert.equal(delRes.result, 'ok');
});

test('mediaService rejects invalid publicId and handles upload/delete failures', async () => {
  assert.equal(isValidCloudinaryPublicId('../etc/passwd'), false);
  assert.equal(isValidCloudinaryPublicId('other-folder/img'), false);

  const failingClient = {
    uploader: {
      upload_stream(_opts, cb) {
        const stream = new PassThrough();
        stream.on('finish', () => cb(new Error('Network error')));
        return stream;
      },
      async destroy() {
        return { result: 'error' };
      },
    },
  };

  await assert.rejects(
    () =>
      uploadComplaintImage(
        {
          buffer: VALID_PNG,
          complaintId: 'CF-20261214-FAIL01',
          mediaCategory: 'citizen',
          uploadedBy: CITIZEN_A_ID,
        },
        failingClient
      ),
    /Cloud image upload failed/
  );

  await assert.rejects(
    () =>
      deleteCloudinaryAsset(
        'civicfix/complaints/CF-1/citizen/a',
        'image',
        failingClient
      ),
    /Cloud asset deletion did not succeed/
  );
});

test('rejects unauthenticated media upload and signed URL requests (401)', async () => {
  const [upRes, urlRes] = await Promise.all([
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/media`, { method: 'POST' }),
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/media/${MEDIA_ID}/url`),
  ]);

  assert.equal(upRes.status, 401);
  assert.equal(urlRes.status, 401);
});

test('rejects MIME-spoofed .jpg upload containing plain text with 400', async () => {
  const form = new FormData();
  form.append(
    'images',
    new Blob(['not really a jpeg'], { type: 'image/jpeg' }),
    'spoofed.jpg'
  );

  const res = await fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenFor(CITIZEN_A_ID, 'citizen')}` },
    body: form,
  });

  assert.equal(res.status, 400);
});

test('prevents Citizen B from accessing Citizen A private media URL or deleting Admin media (403)', async () => {
  const mockComplaint = {
    _id: COMPLAINT_ID,
    status: 'In Progress',
    reportedBy: { _id: CITIZEN_A_ID },
    media: {
      id: () => ({
        _id: MEDIA_ID,
        publicId: 'civicfix/complaints/CF-1/progress/img1',
        mediaCategory: 'progress',
      }),
    },
  };
  Complaint.findById = () => makeChain(mockComplaint);

  const [urlForbid, delForbid] = await Promise.all([
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/media/${MEDIA_ID}/url`, {
      headers: { Authorization: `Bearer ${tokenFor(CITIZEN_B_ID, 'citizen')}` },
    }),
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/media/${MEDIA_ID}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenFor(CITIZEN_A_ID, 'citizen')}` },
    }),
  ]);

  assert.equal(urlForbid.status, 403);
  assert.equal(delForbid.status, 403);
});

test('prevents Citizen from uploading progress/resolution mediaCategory (403)', async () => {
  Complaint.findById = () =>
    makeChain({
      _id: COMPLAINT_ID,
      status: 'Reported',
      reportedBy: { _id: CITIZEN_A_ID },
      media: [],
    });

  const form = new FormData();
  form.append('mediaCategory', 'progress');
  form.append('images', new Blob([VALID_PNG], { type: 'image/png' }), 'a.png');

  const res = await fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenFor(CITIZEN_A_ID, 'citizen')}` },
    body: form,
  });

  assert.equal(res.status, 403);
});

test('returns 503 when Cloudinary is not configured during upload attempt', async () => {
  const prevName = process.env.CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_CLOUD_NAME;

  await assert.rejects(
    () =>
      uploadComplaintImage({
        buffer: VALID_PNG,
        complaintId: 'CF-20261214-NOCONF',
        mediaCategory: 'citizen',
        uploadedBy: ADMIN_ID,
      }),
    /Cloud media storage is not configured/
  );

  if (prevName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prevName;
});
