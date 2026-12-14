import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment files: project root .env.local / .env and backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config(); // fallback if run from elsewhere

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET;

if (nodeEnv === 'production' && (!jwtSecret || jwtSecret === 'dev-secret-key-change-in-production')) {
  throw new Error('FATAL: JWT_SECRET environment variable must be set to a secure value in production.');
}

export const config = {
  env: nodeEnv,
  port: parseInt(process.env.PORT, 10) || 5001,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  directUrl: process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '',
  neonBranch: process.env.NEON_BRANCH || 'production',
  neonBranchId: process.env.NEON_BRANCH_ID || '',
  jwtSecret: jwtSecret || 'dev-secret-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  demoUser: {
    name: process.env.DEMO_USER_NAME || 'Alex Morgan',
    email: process.env.DEMO_USER_EMAIL || 'demo@cloudlens.local',
    password: process.env.DEMO_USER_PASSWORD || ''
  }
};

