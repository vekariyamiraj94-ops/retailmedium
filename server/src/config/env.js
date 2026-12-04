import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRootDir = path.resolve(__dirname, '../..');
const serverEnvPath = path.join(serverRootDir, '.env');
const rootEnvPath = path.resolve(serverRootDir, '../.env');

// Load server/.env first (then fallback root .env if present) before any dependent module reads process.env.
// dotenv does not overwrite variables already injected by the hosting platform (e.g., Render or Vercel).
if (fs.existsSync(serverEnvPath)) {
    dotenv.config({ path: serverEnvPath });
}
else if (fs.existsSync(rootEnvPath)) {
    dotenv.config({ path: rootEnvPath });
}
else {
    dotenv.config();
}

export const DEFAULT_JWT_SECRET = 'retailmedium_admin_jwt_secret_2026';
export const DEFAULT_ADMIN_PASSWORD = 'admin123';
const LOCAL_DEV_MONGO_URI = 'mongodb://localhost:27017/retailmedium';

export function isProduction() {
    // Enforce strict production rules (Render / Node production); keep Vercel serverless fallback intact when VERCEL=1
    return process.env.NODE_ENV === 'production' && !process.env.VERCEL;
}

export function isLocalMongoUri(uri) {
    return /^mongodb(?:\+srv)?:\/\/(?:[^/@]+@)?(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|\?|$)/i.test(uri.trim());
}

export function getMongoUri() {
    const rawUri = (process.env.MONGODB_URI || '').trim();
    if (!isProduction()) {
        return rawUri || LOCAL_DEV_MONGO_URI;
    }

    if (!rawUri) {
        throw new Error('MONGODB_URI environment variable is required in production (MongoDB Atlas connection string).');
    }

    if (!rawUri.startsWith('mongodb+srv://') && !rawUri.startsWith('mongodb://')) {
        throw new Error('MONGODB_URI must be a valid MongoDB connection string (mongodb+srv:// or mongodb://).');
    }

    if (isLocalMongoUri(rawUri)) {
        throw new Error('Local MongoDB URIs (localhost / 127.0.0.1) are not allowed in production; configure MongoDB Atlas in MONGODB_URI.');
    }

    return rawUri;
}

export function getJwtSecret() {
    const rawSecret = (process.env.JWT_SECRET || '').trim();
    if (!isProduction()) {
        return rawSecret || DEFAULT_JWT_SECRET;
    }

    if (!rawSecret || rawSecret === DEFAULT_JWT_SECRET) {
        throw new Error('JWT_SECRET must be set to a non-default secret in production.');
    }

    if (rawSecret.length < 16) {
        throw new Error('JWT_SECRET must be at least 16 characters long in production.');
    }

    return rawSecret;
}

export function getInitialAdminPassword() {
    const rawPassword = (process.env.ADMIN_PASSWORD || '').trim();
    if (!isProduction()) {
        return rawPassword || DEFAULT_ADMIN_PASSWORD;
    }

    const forbiddenDefaults = new Set([DEFAULT_ADMIN_PASSWORD, 'admin', 'password', 'changeme', '12345678']);
    if (!rawPassword || forbiddenDefaults.has(rawPassword.toLowerCase())) {
        throw new Error('ADMIN_PASSWORD must be set to a strong non-default password in production.');
    }

    if (rawPassword.length < 8) {
        throw new Error('ADMIN_PASSWORD must be at least 8 characters long in production.');
    }

    return rawPassword;
}

export function validateProductionConfig() {
    if (!isProduction()) {
        return;
    }
    getMongoUri();
    getJwtSecret();
    getInitialAdminPassword();
}
