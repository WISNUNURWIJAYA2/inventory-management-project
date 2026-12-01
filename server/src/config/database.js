import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

let activePool = null;

/**
 * Initialize in-memory database using pg-mem (for testing or zero-config development)
 */
async function createMemoryPool() {
  const { newDb } = await import('pg-mem');
  const db = newDb();

  // Load and apply migrations
  const migrationPath = path.resolve(__dirname, '../db/migrations/001_create_products_table.sql');
  if (fs.existsSync(migrationPath)) {
    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');
    db.public.none(migrationSql);
  }

  // Load and apply seeds
  const seedPath = path.resolve(__dirname, '../db/seeds/001_seed_products.sql');
  if (fs.existsSync(seedPath)) {
    const seedSql = fs.readFileSync(seedPath, 'utf-8');
    db.public.none(seedSql);
  }

  const { Pool: MemPool } = db.adapters.createPg();
  return new MemPool();
}

/**
 * Initialize PostgreSQL connection pool
 */
export async function initPool() {
  if (activePool) {
    return activePool;
  }

  if (config.useMemoryDb) {
    activePool = await createMemoryPool();
    return activePool;
  }

  const poolConfig = config.db.connectionString
    ? { connectionString: config.db.connectionString, ssl: config.db.ssl }
    : {
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        ssl: config.db.ssl,
        max: config.db.max,
        idleTimeoutMillis: config.db.idleTimeoutMillis,
        connectionTimeoutMillis: config.db.connectionTimeoutMillis
      };

  activePool = new Pool(poolConfig);

  activePool.on('error', (err) => {
    console.error('Unexpected error on idle database client:', err.message);
  });

  return activePool;
}

/**
 * Get active connection pool, initializing if necessary
 */
export async function getPool() {
  if (!activePool) {
    await initPool();
  }
  return activePool;
}

/**
 * Set custom pool (useful for tests to inject failing/mock pool)
 */
export function setPool(customPool) {
  activePool = customPool;
}

/**
 * Execute parameterized query with connection safety
 */
export async function query(text, params) {
  const pool = await getPool();
  try {
    return await pool.query(text, params);
  } catch (error) {
    // If it's a network/connection error, tag it for error-handler middleware
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message?.includes('Connection terminated')) {
      error.isDatabaseConnectionError = true;
    }
    throw error;
  }
}

/**
 * Get a client from the pool (for transactions)
 */
export async function getClient() {
  const pool = await getPool();
  return await pool.connect();
}

/**
 * Test database connectivity
 */
export async function testConnection() {
  try {
    const res = await query('SELECT 1 as connected;');
    return {
      connected: true,
      timestamp: new Date().toISOString()
    };
  } catch (err) {
    return {
      connected: false,
      error: err.message
    };
  }
}

/**
 * Close active pool
 */
export async function closePool() {
  if (activePool) {
    await activePool.end();
    activePool = null;
  }
}
