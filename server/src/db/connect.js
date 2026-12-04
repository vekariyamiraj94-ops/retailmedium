import mongoose from 'mongoose';
import { db } from './store.js';

export async function connectMongoDB() {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/retailmedium';
    
    try {
        mongoose.set('strictQuery', false);
        // 4-second timeout so app boots instantly even if MongoDB isn't running locally
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 4000
        });
        console.log(`🍃 [MongoDB] Connected successfully to ${uri}`);
        db.setMongoReady(true);
    }
    catch (err) {
        console.log(`⚠️  [MongoDB] Local MongoDB server not detected (${err.message}).`);
        console.log(`⚡ [MongoDB] Running in high-performance memory document store mode.`);
        console.log(`ℹ️  [MongoDB] To connect real MongoDB: Set MONGODB_URI in .env or start mongod.`);
        db.setMongoReady(false);
    }
}
