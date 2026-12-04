import mongoose from 'mongoose';

export const config = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGODB_URI,
};

export async function connectDB() {
  if (!config.mongoUri) {
    console.error('MONGODB_URI no está definida');
    process.exit(1);
  }

  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('MongoDB conectado correctamente');
  } catch {
    console.error('Error al conectar con MongoDB');
    process.exit(1);
  }
}
