import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { errorHandler } from '../middleware/errorHandler.js';
import Assignment from '../models/Assignment.js';
import Complaint from '../models/Complaint.js';
import Department from '../models/Department.js';
import complaintRoutes from '../routes/complaintRoutes.js';
import departmentRoutes from '../routes/departmentRoutes.js';

const JWT_SECRET = 'module06-two-role-tests-only';
const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const CITIZEN_ID = new mongoose.Types.ObjectId().toString();
const DEPT_ID = new mongoose.Types.ObjectId();
const COMPLAINT_ID = new mongoose.Types.ObjectId();

const originalReadyState = mongoose.connection.readyState;
const originalJwtSecret = process.env.JWT_SECRET;

const originals = {
  deptFindOne: Department.findOne,
  deptFindById: Department.findById,
  deptCreate: Department.create,
  complaintFindById: Complaint.findById,
  complaintExists: Complaint.exists,
  assignmentExists: Assignment.exists,
  assignmentUpdateMany: Assignment.updateMany,
  assignmentCreate: Assignment.create,
};

const app = express();
app.use(express.json());
app.use('/api/departments', departmentRoutes);
app.use('/api/complaints', complaintRoutes);
app.use(errorHandler);

let server;
let baseUrl;

function tokenFor(id, role) {
  return jwt.sign({ role }, JWT_SECRET, { subject: id, expiresIn: '5m' });
}

before(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  mongoose.connection.readyState = 1;

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

afterEach(() => {
  mongoose.connection.readyState = 1;
  Department.findOne = originals.deptFindOne;
  Department.findById = originals.deptFindById;
  Department.create = originals.deptCreate;
  Complaint.findById = originals.complaintFindById;
  Complaint.exists = originals.complaintExists;
  Assignment.exists = originals.assignmentExists;
  Assignment.updateMany = originals.assignmentUpdateMany;
  Assignment.create = originals.assignmentCreate;
});

after(async () => {
  mongoose.connection.readyState = originalReadyState;
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
  await new Promise((resolve) => server.close(resolve));
});

test('blocks citizen access to departments, assignment, resolve, and verify endpoints (403)', async () => {
  const citizenHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${tokenFor(CITIZEN_ID, 'citizen')}`,
  };

  const [d1, d2, a1, r1, v1] = await Promise.all([
    fetch(`${baseUrl}/departments`, { headers: citizenHeaders }),
    fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: citizenHeaders,
      body: JSON.stringify({ name: 'Roads', code: 'ROADS' }),
    }),
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/assign`, {
      method: 'POST',
      headers: citizenHeaders,
      body: JSON.stringify({
        departmentId: DEPT_ID.toString(),
        officerName: 'Arjun',
        officerDesignation: 'Engineer',
      }),
    }),
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/resolve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenFor(CITIZEN_ID, 'citizen')}` },
    }),
    fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/verify`, {
      method: 'PATCH',
      headers: citizenHeaders,
      body: JSON.stringify({ action: 'close', verificationNote: 'Verified ok' }),
    }),
  ]);

  assert.equal(d1.status, 403);
  assert.equal(d2.status, 403);
  assert.equal(a1.status, 403);
  assert.equal(r1.status, 403);
  assert.equal(v1.status, 403);
});

test('rejects duplicate department name or code with 409', async () => {
  Department.findOne = async () => ({
    _id: DEPT_ID,
    name: 'Roads and Infrastructure',
    code: 'ROADS',
  });

  const res = await fetch(`${baseUrl}/departments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}`,
    },
    body: JSON.stringify({
      name: 'Roads and Infrastructure',
      code: 'ROADS',
    }),
  });

  assert.equal(res.status, 409);
});

test('prevents deleting a department that has existing assignments (409)', async () => {
  Department.findById = async () => ({
    _id: DEPT_ID,
    name: 'Water Supply',
    code: 'WATER',
  });
  Complaint.exists = async () => null;
  Assignment.exists = async () => ({ _id: new mongoose.Types.ObjectId() });

  const res = await fetch(`${baseUrl}/departments/${DEPT_ID}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}` },
  });

  assert.equal(res.status, 409);
});

test('rejects assigning a complaint to an inactive department (400)', async () => {
  Complaint.findById = async () => ({
    _id: COMPLAINT_ID,
    status: 'Reported',
  });
  Department.findById = async () => ({
    _id: DEPT_ID,
    name: 'Roads and Infrastructure',
    code: 'ROADS',
    isActive: false,
  });

  const res = await fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/assign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}`,
    },
    body: JSON.stringify({
      departmentId: DEPT_ID.toString(),
      officerName: 'Arjun Kumar',
      officerDesignation: 'Civil Engineer',
      note: 'Assigning to inactive dept',
    }),
  });

  assert.equal(res.status, 400);
});

test('rejects assignment without responsible officer name or designation (400)', async () => {
  const res = await fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/assign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}`,
    },
    body: JSON.stringify({
      departmentId: DEPT_ID.toString(),
      officerName: 'A',
      officerDesignation: '',
    }),
  });

  assert.equal(res.status, 400);
});

test('rejects invalid non-image file upload on admin resolve endpoint (400)', async () => {
  const form = new FormData();
  form.append('resolutionNote', 'Fixed the pothole completely');
  form.append(
    'afterImage',
    new Blob(['not an image'], { type: 'text/plain' }),
    'test.txt'
  );

  const res = await fetch(`${baseUrl}/complaints/${COMPLAINT_ID}/resolve`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}`,
    },
    body: form,
  });

  assert.equal(res.status, 400);
});
