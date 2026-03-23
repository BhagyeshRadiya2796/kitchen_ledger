import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/food-ordering-pos?replicaSet=rs0',
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'default-secret-change-me',
  AUDIT_MODE: (process.env.AUDIT_MODE || 'sync') as 'sync' | 'async',
} as const;
