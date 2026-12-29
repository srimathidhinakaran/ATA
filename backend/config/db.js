const mongoose = require('mongoose');

let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI || (!process.env.VERCEL ? 'mongodb://127.0.0.1:27017/ata_db' : '');
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set.');
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((conn) => {
        console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        cached.promise = null;
        console.error(`[MongoDB] Connection error: ${error.message}`);
        console.error(
          '[MongoDB] Make sure MongoDB Server is running on 127.0.0.1:27017 or update MONGODB_URI in backend/.env'
        );
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

module.exports = connectDB;
