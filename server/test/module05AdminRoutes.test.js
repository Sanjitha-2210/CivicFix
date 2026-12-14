import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { errorHandler } from '../middleware/errorHandler.js';
import Complaint from '../models/Complaint.js';
import authRoutes from '../routes/authRoutes.js';
import complaintRoutes from '../routes/complaintRoutes.js';

const JWT_SECRET = 'module05-admin-route-tests-only';
const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const CITIZEN_ID = new mongoose.Types.ObjectId().toString();
const COMPLAINT_ID = new mongoose.Types.ObjectId().toString();

const originalReadyState = mongoose.connection.readyState;
const originalFind = Complaint.find;
const originalCountDocuments = Complaint.countDocuments;
const originalAggregate = Complaint.aggregate;
const originalFindById = Complaint.findById;
const originalJwtSecret = process.env.JWT_SECRET;

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use(errorHandler);

let server;
let baseUrl;
let lastFilter = null;

function tokenFor(id, role, expiresIn = '5m') {
  return jwt.sign({ role }, JWT_SECRET, { subject: id, expiresIn });
}

function makeQueryChain(result) {
  const chain = {
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    populate: () => chain,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return chain;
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
  lastFilter = null;

  Complaint.find = (filter) => {
    lastFilter = filter;
    return makeQueryChain([
      {
        _id: COMPLAINT_ID,
        complaintId: 'CF-20261213-TEST01',
        title: 'Pothole near Central Park',
        category: 'pothole',
        location: 'Central Park',
        status: 'Reported',
        reportedBy: { _id: CITIZEN_ID, name: 'Citizen One', email: 'c1@example.com', role: 'citizen' },
        statusHistory: [{ status: 'Reported', note: 'Complaint reported by citizen', changedAt: new Date() }],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  };
  Complaint.countDocuments = async () => 1;
  Complaint.aggregate = async () => [
    {
      statusCounts: [
        { _id: 'Reported', count: 3 },
        { _id: 'Acknowledged', count: 2 },
        { _id: 'In Progress', count: 1 },
        { _id: 'Resolved', count: 4 },
        { _id: 'Rejected', count: 1 },
      ],
      categoryCounts: [
        { _id: 'pothole', count: 5 },
        { _id: 'streetlight', count: 6 },
      ],
      totalCount: [{ total: 11 }],
    },
  ];
  Complaint.findById = () => makeQueryChain(null);
});

after(async () => {
  mongoose.connection.readyState = originalReadyState;
  Complaint.find = originalFind;
  Complaint.countDocuments = originalCountDocuments;
  Complaint.aggregate = originalAggregate;
  Complaint.findById = originalFindById;

  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }

  await new Promise((resolve) => server.close(resolve));
});

test('rejects unauthenticated requests to admin endpoints with 401', async () => {
  const [listRes, statsRes, checkRes] = await Promise.all([
    fetch(`${baseUrl}/complaints`),
    fetch(`${baseUrl}/complaints/stats`),
    fetch(`${baseUrl}/auth/admin-check`),
  ]);

  assert.equal(listRes.status, 401);
  assert.equal(statsRes.status, 401);
  assert.equal(checkRes.status, 401);
});

test('rejects citizen role on all admin endpoints with 403', async () => {
  const headers = { Authorization: `Bearer ${tokenFor(CITIZEN_ID, 'citizen')}` };
  const [listRes, statsRes, checkRes] = await Promise.all([
    fetch(`${baseUrl}/complaints`, { headers }),
    fetch(`${baseUrl}/complaints/stats`, { headers }),
    fetch(`${baseUrl}/auth/admin-check`, { headers }),
  ]);

  assert.equal(listRes.status, 403);
  assert.equal(statsRes.status, 403);
  assert.equal(checkRes.status, 403);
});

test('rejects invalid and expired JWT tokens with 401', async () => {
  const expiredToken = tokenFor(ADMIN_ID, 'admin', '-10s');

  const [badRes, expRes] = await Promise.all([
    fetch(`${baseUrl}/complaints/stats`, {
      headers: { Authorization: 'Bearer not.a.valid.jwt' },
    }),
    fetch(`${baseUrl}/complaints/stats`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    }),
  ]);

  assert.equal(badRes.status, 401);
  assert.equal(expRes.status, 401);
});

test('admin GET /api/complaints/stats returns real counts and distributions', async () => {
  const res = await fetch(`${baseUrl}/complaints/stats`, {
    headers: { Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}` },
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.counts.total, 11);
  assert.equal(body.counts.reported, 3);
  assert.equal(body.counts.acknowledged, 2);
  assert.equal(body.counts.inProgress, 1);
  assert.equal(body.counts.resolved, 4);
  assert.equal(body.counts.rejected, 1);
  assert.equal(body.statusDistribution.length, 12);
  assert.equal(body.categoryDistribution.length, 7);
  assert.equal(Array.isArray(body.recentComplaints), true);
  assert.equal(Array.isArray(body.latestActivity), true);
});

test('admin GET /api/complaints supports search, status, category, date range, and pagination', async () => {
  const res = await fetch(
    `${baseUrl}/complaints?status=Reported&category=pothole&search=Central&dateFrom=2026-01-01&dateTo=2026-12-31&page=1&limit=10`,
    {
      headers: { Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}` },
    }
  );
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.pagination.page, 1);
  assert.equal(body.pagination.limit, 10);
  assert.equal(lastFilter.status, 'Reported');
  assert.equal(lastFilter.category, 'pothole');
  assert.equal(Array.isArray(lastFilter.$or), true);
  assert.ok(lastFilter.createdAt.$gte instanceof Date);
  assert.ok(lastFilter.createdAt.$lte instanceof Date);
});

test('admin GET /api/complaints rejects invalid filter and pagination parameters with 400', async () => {
  const headers = { Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}` };

  const [badPage, badLimit, badStatus, badCat, badDate] = await Promise.all([
    fetch(`${baseUrl}/complaints?page=0`, { headers }),
    fetch(`${baseUrl}/complaints?limit=999`, { headers }),
    fetch(`${baseUrl}/complaints?status=Bogus`, { headers }),
    fetch(`${baseUrl}/complaints?category=bogus`, { headers }),
    fetch(`${baseUrl}/complaints?dateFrom=not-a-date`, { headers }),
  ]);

  assert.equal(badPage.status, 400);
  assert.equal(badLimit.status, 400);
  assert.equal(badStatus.status, 400);
  assert.equal(badCat.status, 400);
  assert.equal(badDate.status, 400);
});

test('rejects invalid MongoDB ObjectId on detail route with 400', async () => {
  const res = await fetch(`${baseUrl}/complaints/invalid-id`, {
    headers: { Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}` },
  });
  assert.equal(res.status, 400);
});

test('returns controlled 503 when database is unavailable', async () => {
  mongoose.connection.readyState = 0;

  const res = await fetch(`${baseUrl}/complaints/stats`, {
    headers: { Authorization: `Bearer ${tokenFor(ADMIN_ID, 'admin')}` },
  });
  const body = await res.json();

  assert.equal(res.status, 503);
  assert.equal(body.success, false);
});
