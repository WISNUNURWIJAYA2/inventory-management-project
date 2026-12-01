import dotenv from 'dotenv';

dotenv.config();

export const config = {
  get port() {
    return parseInt(process.env.PORT, 10) || 5000;
  },
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get clientUrl() {
    return process.env.CLIENT_URL || 'http://localhost:5173';
  },
  get useMemoryDb() {
    return process.env.USE_MEMORY_DB === 'true' || process.env.NODE_ENV === 'test';
  },
  get db() {
    return {
      connectionString: process.env.DATABASE_URL || undefined,
      host: process.env.PGHOST || 'localhost',
      port: parseInt(process.env.PGPORT, 10) || 5432,
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || '',
      database: process.env.PGDATABASE || 'inventory_db',
      ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 3000
    };
  }
};
