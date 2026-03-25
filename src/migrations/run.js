'use strict';

require('dotenv').config();

const { Client } = require('pg');
const fs = require('fs/promises');
const path = require('path');
const logger = require('../utils/logger');

async function runMigrations() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await client.connect();

    // Ensure tracking table exists (idempotent — safe to run every time)
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   TEXT        PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Read and sort all .sql files in this directory
    const migrationsDir = __dirname;
    const allFiles = await fs.readdir(migrationsDir);
    const sqlFiles = allFiles
      .filter((f) => f.endsWith('.sql'))
      .sort();

    // Fetch already-applied migrations
    const { rows } = await client.query('SELECT filename FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.filename));

    for (const filename of sqlFiles) {
      if (applied.has(filename)) {
        logger.info({ filename }, 'Skipping already-applied migration');
        continue;
      }

      const filePath = path.join(migrationsDir, filename);
      const sql = await fs.readFile(filePath, 'utf8');

      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (filename) VALUES ($1)',
        [filename]
      );

      logger.info({ filename }, 'Applied migration');
    }

    logger.info('All migrations up to date');
  } catch (err) {
    logger.error({ err }, 'Migration failed');
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();
