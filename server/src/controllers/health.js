import mongoose from 'mongoose';

export async function getHealth(req, res) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ status: 'error', db: 'down' });
  }

  try {
    await mongoose.connection.db.command({ ping: 1 });
    return res.status(200).json({ status: 'ok', db: 'up' });
  } catch {
    return res.status(503).json({ status: 'error', db: 'down' });
  }
}
