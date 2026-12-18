import mongoose from 'mongoose';

/**
 * Connects to MongoDB using the provided URI.
 * @param {string} uri
 */
export const connectDB = async (uri) => {
  await mongoose.connect(uri);
};
