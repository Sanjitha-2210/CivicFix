import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { errorHandler } from '../middleware/errorHandler.js';
import Complaint from '../models/Complaint.js';
import complaintRoutes from '../routes/complaintRoutes.js';

const JWT_SECRET = 'complaint-status-route-tests-only';
const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const CITIZEN_ID = new mongoose.Types.ObjectId().toString();
const COMPLAINT_ID = new mongoose.Types.ObjectId().toString();
const originalReadyState = mongoose.connection.readyState;
const originalFindById = Complaint.findById;
const originalJwtSecret = process.env.JWT_SECRET;

const app = express();
app.use(express.json());
app.use('/api/complaints', complaintRoutes);
app.use(errorHandler);

let server;
let baseUrl;
let findByIdCalls = 0;
let saveCalls = 0;
let currentComplaint;

function tokenFor(id, role) {
  return jwt.sign({ role }, JWT_SECRET, { subject: id, expiresIn: '5m' });
}

function createComplaint(status) {
  const complaint = new Complaint({
    complaintId: 'CF-20261213-ABC123',
    title: 'Road damage',
    description: 'A sufficiently long description for testing.',
    category: 'pothole',
    location: 'Main Street',
    reportedBy: CITIZEN_ID,
    status,
  });
  complaint.save = async function saveWithoutDatabase() {
    saveCalls += 1;
    await this.validate();
    return this;
  };
  complaint.populate = async function populateWithoutDatabase() {
    return this;
  };
  return complaint;
}

async function patchStatus(body, role = 'admin') {
  const headers = { 'content-type': 'application/json' };
  if (role) {
    const userId = role === 'admin' ? ADMIN_ID : CITIZEN_ID;
    headers.authorization = `Bearer ${tokenFor(userId, role)}`;
  }

  return fetch(`${baseUrl}/api/complaints/${COMPLAINT_ID}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });
}

before(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  mongoose.connection.readyState = 1;
  Complaint.findById = async () => {
    findByIdCalls += 1;
    return currentComplaint;
  };

  server = await new Promise((resolve, reject) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    listener.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  Complaint.findById = originalFindById;
  mongoose.connection.readyState = originalReadyState;
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

afterEach(() => {
  findByIdCalls = 0;
  saveCalls = 0;
  currentComplaint = undefined;
});

test('rejects a 501-character resolutionNote before database access', async () => {
  const response = await patchStatus({
    status: 'Resolved',
    resolutionNote: 'x'.repeat(501),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /Resolution note cannot exceed 500 characters/);
  assert.equal(findByIdCalls, 0);
});

test('rejects a 501-character rejectionReason before database access', async () => {
  const response = await patchStatus({
    status: 'Rejected',
    rejectionReason: 'x'.repeat(501),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /Rejection reason cannot exceed 500 characters/);
  assert.equal(findByIdCalls, 0);
});

test('accepts a 500-character resolutionNote and completes a valid update', async () => {
  currentComplaint = createComplaint('Acknowledged');

  const response = await patchStatus({
    status: 'Resolved',
    resolutionNote: 'x'.repeat(500),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.complaint.resolutionNote.length, 500);
  assert.equal(currentComplaint.status, 'Resolved');
  assert.equal(saveCalls, 1);
});

test('accepts a 500-character rejectionReason and completes a valid update', async () => {
  currentComplaint = createComplaint('Reported');

  const response = await patchStatus({
    status: 'Rejected',
    rejectionReason: 'x'.repeat(500),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.complaint.rejectionReason.length, 500);
  assert.equal(currentComplaint.status, 'Rejected');
  assert.equal(saveCalls, 1);
});

test('accepts a 500-character optional status note', async () => {
  currentComplaint = createComplaint('Reported');

  const response = await patchStatus({
    status: 'Acknowledged',
    note: 'x'.repeat(500),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.complaint.statusHistory[0].note.length, 500);
  assert.equal(saveCalls, 1);
});

test('rejects requests without authentication', async () => {
  const response = await patchStatus({ status: 'Acknowledged' }, null);

  assert.equal(response.status, 401);
  assert.equal(findByIdCalls, 0);
});

test('rejects a citizen attempting the admin status route', async () => {
  const response = await patchStatus({ status: 'Acknowledged' }, 'citizen');

  assert.equal(response.status, 403);
  assert.equal(findByIdCalls, 0);
});

test('rejects invalid status transitions without saving', async () => {
  currentComplaint = createComplaint('Resolved');

  const response = await patchStatus({ status: 'In Progress' });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /Invalid status transition/);
  assert.equal(findByIdCalls, 1);
  assert.equal(saveCalls, 0);
});

test('maps Mongoose validation errors to a sanitized HTTP 400 response', async () => {
  currentComplaint = createComplaint('Acknowledged');
  currentComplaint.save = async () => {
    throw new mongoose.Error.ValidationError(currentComplaint);
  };

  const response = await patchStatus({
    status: 'Resolved',
    resolutionNote: 'A valid resolution note',
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.message, 'Request validation failed');
  assert.equal(JSON.stringify(body).includes('Complaint validation failed'), false);
});
