const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

async function initDatabase() {
  console.log('[DB-Init] Initializing database...');
  let connConfig;

  const isTiDB = Boolean(
    (process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com')) ||
    (process.env.DATABASE_URL && process.env.DATABASE_URL.includes('tidbcloud.com'))
  );

  const useSSL = process.env.DB_SSL === 'true' ||
    isTiDB ||
    (process.env.NODE_ENV === 'production' && process.env.DB_HOST && !['localhost', '127.0.0.1'].includes(process.env.DB_HOST));

  if (process.env.DATABASE_URL) {
    connConfig = {
      uri: process.env.DATABASE_URL,
      multipleStatements: true
    };
  } else {
    const defaultPort = isTiDB ? 4000 : 3306;
    connConfig = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || String(defaultPort), 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    };
  }

  if (useSSL) {
    connConfig.ssl = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'false' ? false : true
    };
  }

  const connection = await mysql.createConnection(connConfig);

  try {
    const initSqlPath = path.resolve(__dirname, '../../../database/attendance_db_init.sql');
    if (fs.existsSync(initSqlPath)) {
      console.log('[DB-Init] Running attendance_db_init.sql for attendance_db...');
      const initSql = fs.readFileSync(initSqlPath, 'utf-8');
      await connection.query(initSql);
    } else {
      console.log('[DB-Init] Running schema.sql & seed.sql...');
      const schemaSql = fs.readFileSync(path.resolve(__dirname, '../../../database/schema.sql'), 'utf-8');
      const seedSql = fs.readFileSync(path.resolve(__dirname, '../../../database/seed.sql'), 'utf-8');
      await connection.query(schemaSql);
      await connection.query(seedSql);
    }
    console.log('[DB-Init] Database initialization completed successfully!');
  } catch (err) {
    console.error('[DB-Init] Error initializing database:', err.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDatabase();
}

module.exports = { initDatabase };
