import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createAdmin() {
  const adminName = process.env.ADMIN_NAME?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminName || adminName.length < 2) {
    console.error(
      '[ADMIN SCRIPT] Error: ADMIN_NAME must be set in server/.env (minimum 2 characters).'
    );
    process.exit(1);
  }

  if (!adminEmail || !EMAIL_REGEX.test(adminEmail)) {
    console.error(
      '[ADMIN SCRIPT] Error: ADMIN_EMAIL must be a valid email address in server/.env.'
    );
    process.exit(1);
  }

  if (
    !adminPassword ||
    adminPassword === 'replace_with_a_strong_password' ||
    adminPassword.length < 8
  ) {
    console.error(
      '[ADMIN SCRIPT] Error: ADMIN_PASSWORD must be set in server/.env (minimum 8 characters, non-placeholder).'
    );
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[ADMIN SCRIPT] Error: Could not connect to MongoDB Atlas.');
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ email: adminEmail });
    if (existing) {
      console.error(
        `[ADMIN SCRIPT] Error: An account with email ${adminEmail} already exists. Aborting without overwriting.`
      );
      process.exitCode = 1;
      return;
    }

    const admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
    });

    console.log(
      `[ADMIN SCRIPT] Admin account created successfully: ${admin.email} (role: ${admin.role})`
    );
  } catch (error) {
    console.error(`[ADMIN SCRIPT] Failed to create admin: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
