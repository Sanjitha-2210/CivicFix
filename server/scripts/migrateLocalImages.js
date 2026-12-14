import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { connectDB } from '../config/db.js';
import { migrateLegacyComplaintImages } from '../services/migrationService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

async function runMigration() {
  if (!isCloudinaryConfigured()) {
    console.error(
      '[MIGRATION] Error: Cloudinary environment variables are not configured.'
    );
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[MIGRATION] Error: Could not connect to MongoDB Atlas.');
    process.exit(1);
  }

  try {
    const report = await migrateLegacyComplaintImages();
    console.log('[MIGRATION] Report:', JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(`[MIGRATION] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runMigration();
