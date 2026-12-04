import mongoose from 'mongoose';
import { getMongoUri, isProduction, validateProductionConfig } from '../config/env.js';
import { db } from './store.js';

let listenersRegistered = false;

function registerMongoListeners() {
    if (listenersRegistered) {
        return;
    }
    listenersRegistered = true;

    mongoose.connection.on('disconnected', () => {
        db.isMongoReady = false;
        if (isProduction()) {
            console.error('❌ [MongoDB] Lost connection to MongoDB Atlas in production.');
        }
    });

    mongoose.connection.on('reconnected', () => {
        db.isMongoReady = true;
        console.log('🍃 [MongoDB] Reconnected to MongoDB.');
    });
}

export async function connectMongoDB() {
    if (process.env.VERCEL && !process.env.MONGODB_URI) {
        console.log('⚡ [MongoDB] Vercel environment without MONGODB_URI — using seeded in-memory store.');
        db.isMongoReady = false;
        return;
    }

    if (isProduction()) {
        validateProductionConfig();
    }

    const uri = getMongoUri();

    try {
        mongoose.set('strictQuery', false);
        registerMongoListeners();
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: isProduction() ? 10000 : 4000
        });
        const maskedUri = uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
        console.log(`🍃 [MongoDB] Connected successfully to ${maskedUri}`);
        await db.setMongoReady(true);
    }
    catch (err) {
        db.isMongoReady = false;
        if (isProduction()) {
            console.error(`❌ [MongoDB] Production MongoDB Atlas connection failed: ${err.message}`);
            throw err;
        }
        console.log(`⚠️  [MongoDB] Local MongoDB server not detected (${err.message}).`);
        console.log(`⚡ [MongoDB] Running in high-performance memory document store mode.`);
        console.log(`ℹ️  [MongoDB] To connect real MongoDB: Set MONGODB_URI in server/.env or start mongod.`);
    }
}
