import app from './app.js';
import { config } from './config/env.js';
import { initPool, testConnection } from './config/database.js';

const PORT = config.port;

async function startServer() {
  await initPool();
  const dbStatus = await testConnection();

  if (dbStatus.connected) {
    console.log(`[Database] Connected successfully (${config.useMemoryDb ? 'in-memory pg-mem' : 'PostgreSQL'})`);
  } else {
    console.warn('[Database] WARNING: Could not connect to PostgreSQL database:', dbStatus.error);
    console.warn('[Database] API is running, but database-dependent endpoints will return 503.');
  }

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    console.log(`Products API: http://localhost:${PORT}/api/products`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
