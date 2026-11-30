const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function initDatabase() {
  console.log('[DB-Init] Initializing database...');
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    const schemaSql = fs.readFileSync(path.resolve(__dirname, '../../../database/schema.sql'), 'utf-8');
    const seedSql = fs.readFileSync(path.resolve(__dirname, '../../../database/seed.sql'), 'utf-8');

    console.log('[DB-Init] Running schema.sql...');
    await connection.query(schemaSql);
    console.log('[DB-Init] Running seed.sql...');
    await connection.query(seedSql);
    console.log('[DB-Init] Database initialization and seed completed successfully!');
  } catch (err) {
    console.error('[DB-Init] Error initializing database:', err);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDatabase();
}

module.exports = { initDatabase };
