import mongoose from 'mongoose';
import dns from 'dns';

// Configure DNS to resolve MongoDB Atlas SRV records reliably on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Use default if custom cannot be set
}

export const connectDB = async () => {
  const primaryUri = process.env.MONGODB_URI;
  const localUri = 'mongodb://127.0.0.1:27017/locogro';

  // 1. Try Primary URI (Atlas or custom)
  if (primaryUri && !primaryUri.includes('<username>') && !primaryUri.includes('<password>')) {
    try {
      const conn = await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
      return true;
    } catch (err) {
      console.warn(`⚠️  MongoDB Atlas Connection Failed (${err.message}).`);
      console.log('🔄 Attempting fallback to local MongoDB instance (mongodb://127.0.0.1:27017/locogro)...');
    }
  }

  // 2. Try Local MongoDB instance
  try {
    const conn = await mongoose.connect(localUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`✅ Local MongoDB Connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
    return true;
  } catch (localErr) {
    console.error(`❌ Could not connect to local MongoDB (${localErr.message}). Operating with in-memory store.`);
    return false;
  }
};
