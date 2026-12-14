import assert from 'node:assert/strict';
import http from 'node:http';
import { after, afterEach, before, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { io as createClient } from 'socket.io-client';
import { errorHandler } from '../middleware/errorHandler.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import notificationRoutes from '../routes/notificationRoutes.js';
import { emitToUser, initSocketServer } from '../sockets/socketServer.js';

const JWT_SECRET = 'module07-notification-tests-only';
const CITIZEN_A_ID = new mongoose.Types.ObjectId().toString();
const CITIZEN_B_ID = new mongoose.Types.ObjectId().toString();
const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const NOTIF_ID = new mongoose.Types.ObjectId().toString();
const COMPLAINT_ID = new mongoose.Types.ObjectId().toString();

const originalReadyState = mongoose.connection.readyState;
const originalJwtSecret = process.env.JWT_SECRET;
const originals = {
  notifFind: Notification.find,
  notifFindById: Notification.findById,
  notifCountDocuments: Notification.countDocuments,
  notifUpdateMany: Notification.updateMany,
  notifDeleteOne: Notification.deleteOne,
  userFindById: User.findById,
};

const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRoutes);
app.use(errorHandler);

let httpServer;
let ioServer;
let baseUrl;
let socketUrl;

function tokenFor(id, role, expiresIn = '5m') {
  return jwt.sign({ role }, JWT_SECRET, { subject: id, expiresIn });
}

function makeQueryChain(result) {
  const chain = {
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    select: () => chain,
    then: (res, rej) => Promise.resolve(result).then(res, rej),
  };
  return chain;
}

before(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  mongoose.connection.readyState = 1;

  httpServer = http.createServer(app);
  ioServer = initSocketServer(httpServer);

  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
  socketUrl = `http://127.0.0.1:${port}`;
});

afterEach(() => {
  mongoose.connection.readyState = 1;
  Notification.find = originals.notifFind;
  Notification.findById = originals.notifFindById;
  Notification.countDocuments = originals.notifCountDocuments;
  Notification.updateMany = originals.notifUpdateMany;
  Notification.deleteOne = originals.notifDeleteOne;
  User.findById = originals.userFindById;
});

after(async () => {
  mongoose.connection.readyState = originalReadyState;
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
  await new Promise((resolve) => ioServer.close(resolve));
});

test('rejects unauthenticated notification REST requests with 401', async () => {
  const [listRes, countRes] = await Promise.all([
    fetch(`${baseUrl}/notifications`),
    fetch(`${baseUrl}/notifications/unread-count`),
  ]);

  assert.equal(listRes.status, 401);
  assert.equal(countRes.status, 401);
});

test('returns scoped notifications, unreadCount, and pagination for authenticated user', async () => {
  let capturedFilter = null;
  Notification.find = (filter) => {
    capturedFilter = filter;
    return makeQueryChain([
      {
        _id: NOTIF_ID,
        recipient: CITIZEN_A_ID,
        recipientRole: 'citizen',
        title: 'Complaint Submitted',
        message: 'Submitted successfully',
        type: 'COMPLAINT_SUBMITTED',
        complaint: COMPLAINT_ID,
        isRead: false,
      },
    ]);
  };
  Notification.countDocuments = async () => 1;

  const res = await fetch(
    `${baseUrl}/notifications?unreadOnly=true&page=1&limit=10`,
    {
      headers: { Authorization: `Bearer ${tokenFor(CITIZEN_A_ID, 'citizen')}` },
    }
  );
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.unreadCount, 1);
  assert.equal(body.notifications.length, 1);
  assert.equal(capturedFilter.recipient, CITIZEN_A_ID);
  assert.equal(capturedFilter.isRead, false);
});

test('prevents user from marking another user notification as read (403)', async () => {
  Notification.findById = async () => ({
    _id: NOTIF_ID,
    recipient: CITIZEN_A_ID,
    isRead: false,
    save: async () => {},
  });

  const res = await fetch(`${baseUrl}/notifications/${NOTIF_ID}/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokenFor(CITIZEN_B_ID, 'citizen')}` },
  });

  assert.equal(res.status, 403);
});

test('allows owner to mark notification read, mark all read, and delete', async () => {
  let saved = false;
  Notification.findById = async () => ({
    _id: NOTIF_ID,
    recipient: CITIZEN_A_ID,
    isRead: false,
    readAt: null,
    save: async () => {
      saved = true;
    },
  });
  Notification.updateMany = async () => ({ modifiedCount: 3 });
  Notification.deleteOne = async () => ({ deletedCount: 1 });

  const headers = {
    Authorization: `Bearer ${tokenFor(CITIZEN_A_ID, 'citizen')}`,
  };

  const [readRes, allRes, delRes] = await Promise.all([
    fetch(`${baseUrl}/notifications/${NOTIF_ID}/read`, {
      method: 'PATCH',
      headers,
    }),
    fetch(`${baseUrl}/notifications/read-all`, { method: 'PATCH', headers }),
    fetch(`${baseUrl}/notifications/${NOTIF_ID}`, {
      method: 'DELETE',
      headers,
    }),
  ]);

  assert.equal(readRes.status, 200);
  assert.equal(saved, true);
  assert.equal(allRes.status, 200);
  assert.equal((await allRes.json()).modifiedCount, 3);
  assert.equal(delRes.status, 200);
});

test('prevents user from deleting another user notification (403) and rejects invalid ID (400)', async () => {
  Notification.findById = async () => ({
    _id: NOTIF_ID,
    recipient: CITIZEN_A_ID,
  });

  const [forbidDel, badId] = await Promise.all([
    fetch(`${baseUrl}/notifications/${NOTIF_ID}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenFor(CITIZEN_B_ID, 'citizen')}` },
    }),
    fetch(`${baseUrl}/notifications/not-an-id/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenFor(CITIZEN_A_ID, 'citizen')}` },
    }),
  ]);

  assert.equal(forbidDel.status, 403);
  assert.equal(badId.status, 400);
});

test('Socket.IO rejects missing, invalid, expired tokens and deactivated users', async () => {
  User.findById = () =>
    makeQueryChain({
      _id: CITIZEN_A_ID,
      name: 'Inactive Citizen',
      role: 'citizen',
      isActive: false,
    });

  const attemptConnect = (token) =>
    new Promise((resolve) => {
      const client = createClient(socketUrl, {
        auth: token ? { token } : undefined,
        reconnection: false,
      });
      client.on('connect', () => {
        client.disconnect();
        resolve('connected');
      });
      client.on('connect_error', (err) => {
        client.disconnect();
        resolve(err.message);
      });
    });

  const [noTok, badTok, expTok, inactUser] = await Promise.all([
    attemptConnect(null),
    attemptConnect('invalid.jwt.token'),
    attemptConnect(tokenFor(CITIZEN_A_ID, 'citizen', '-10s')),
    attemptConnect(tokenFor(CITIZEN_A_ID, 'citizen')),
  ]);

  assert.notEqual(noTok, 'connected');
  assert.notEqual(badTok, 'connected');
  assert.notEqual(expTok, 'connected');
  assert.notEqual(inactUser, 'connected');
});

test('Socket.IO delivers private room notifications only to target user and blocks cross-user/admin room leaks', async () => {
  User.findById = (id) => {
    if (id === ADMIN_ID) {
      return makeQueryChain({
        _id: ADMIN_ID,
        name: 'Admin User',
        role: 'admin',
        isActive: true,
      });
    }
    return makeQueryChain({
      _id: CITIZEN_A_ID,
      name: 'Citizen A',
      role: 'citizen',
      isActive: true,
    });
  };

  const citClient = createClient(socketUrl, {
    auth: { token: tokenFor(CITIZEN_A_ID, 'citizen') },
    reconnection: false,
  });
  const admClient = createClient(socketUrl, {
    auth: { token: tokenFor(ADMIN_ID, 'admin') },
    reconnection: false,
  });

  await Promise.all([
    new Promise((res) => citClient.once('connect', res)),
    new Promise((res) => admClient.once('connect', res)),
  ]);

  let citReceived = null;
  let admReceivedOther = false;

  citClient.on('notification:new', (payload) => {
    citReceived = payload;
  });
  admClient.on('notification:new', () => {
    admReceivedOther = true;
  });

  // Citizen attempts to join admins room (must be rejected/ignored)
  citClient.emit('join', 'admins');

  emitToUser(CITIZEN_A_ID, 'notification:new', {
    _id: NOTIF_ID,
    recipient: CITIZEN_A_ID,
    title: 'Private Citizen Update',
  });

  await new Promise((res) => setTimeout(res, 150));

  assert.equal(citReceived?.title, 'Private Citizen Update');
  assert.equal(admReceivedOther, false);

  citClient.disconnect();
  admClient.disconnect();
});
