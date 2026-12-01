import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query, closePool } from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runSeeds() {
  const seedsDir = path.resolve(__dirname, 'seeds');
  const files = fs.readdirSync(seedsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  console.log(`[Seeds] Found ${files.length} seed file(s).`);

  for (const file of files) {
    const filePath = path.join(seedsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');
    console.log(`[Seeds] Executing: ${file}...`);
    await query(sql);
    console.log(`[Seeds] Completed: ${file}`);
  }

  console.log('[Seeds] All seeds executed successfully.');
}

// Run directly if called as a script
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSeeds()
    .then(async () => {
      await closePool();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Seeds] Seeding failed:', err.message);
      await closePool();
      process.exit(1);
    });
}
