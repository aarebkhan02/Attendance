const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from server/.env or project root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const isProduction = process.env.NODE_ENV === 'production';
const isTiDB = Boolean(
  (process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com')) ||
  (process.env.DATABASE_URL && process.env.DATABASE_URL.includes('tidbcloud.com'))
);

// SSL Configuration:
// Explicitly requested via DB_SSL=true, or automatically active for TiDB Cloud / remote production hosts
const useSSL = process.env.DB_SSL === 'true' ||
  isTiDB ||
  (isProduction && process.env.DB_HOST && !['localhost', '127.0.0.1'].includes(process.env.DB_HOST));

const sslConfig = useSSL ? {
  minVersion: 'TLSv1.2',
  rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'false' ? false : true
} : undefined;

let poolConfig;

if (process.env.DATABASE_URL) {
  poolConfig = {
    uri: process.env.DATABASE_URL,
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10', 10),
    maxIdle: 10,
    idleTimeout: 60000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    connectTimeout: 10000,
    dateStrings: true,
    charset: 'utf8mb4'
  };

  if (useSSL) {
    poolConfig.ssl = sslConfig;
  }
} else {
  // TiDB Cloud uses port 4000 by default; local MySQL uses 3306
  const defaultPort = isTiDB ? 4000 : 3306;
  const dbPort = parseInt(process.env.DB_PORT || String(defaultPort), 10);

  poolConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: dbPort,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'attendance_db',
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10', 10),
    maxIdle: 10,
    idleTimeout: 60000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000, // Sends TCP keepalive probes every 10s to prevent cloud idle timeout drops
    connectTimeout: 10000,
    dateStrings: true, // Return dates as strings to avoid UTC date shifting
    charset: 'utf8mb4'
  };

  if (useSSL) {
    poolConfig.ssl = sslConfig;
  }
}

const pool = mysql.createPool(poolConfig);

/**
 * Diagnostic connection check on server startup
 */
(async () => {
  try {
    const connection = await pool.getConnection();
    const targetDb = poolConfig.database || process.env.DB_NAME || 'attendance_db';
    const targetHost = poolConfig.host || 'cloud-cluster';
    console.log(`[Database] Connected successfully to MySQL/TiDB database '${targetDb}' on ${targetHost}`);
    connection.release();
  } catch (err) {
    console.error(`[Database] Connection failed: ${err.message}`);
    if (err.code === 'ECONNREFUSED') {
      console.error('[Database Diagnostic] Connection refused. Verify DB_HOST and DB_PORT (TiDB Cloud uses port 4000).');
    } else if (err.code === 'ENOTFOUND') {
      console.error('[Database Diagnostic] Host not found. Verify the DB_HOST endpoint copied from your TiDB Cloud cluster console.');
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('[Database Diagnostic] Access denied. Verify DB_USER and DB_PASSWORD. In TiDB Cloud, usernames often contain a prefix (e.g. prefix.root).');
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.error(`[Database Diagnostic] Database '${poolConfig.database || process.env.DB_NAME || 'attendance_db'}' was not found. Please execute 'database/attendance_db_init.sql' in your TiDB Cloud SQL Editor.`);
    } else if (err.code === 'ETIMEDOUT') {
      console.error('[Database Diagnostic] Connection timed out. Verify your internet/cloud network connectivity and that your TiDB cluster is active.');
    } else if (err.message && err.message.toLowerCase().includes('ssl')) {
      console.error('[Database Diagnostic] SSL/TLS handshake failed. TiDB Cloud requires TLS 1.2+ encryption. Check DB_SSL=true.');
    }
  }
})();

/**
 * Execute query with prepared statements
 */
const query = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return rows;
};

/**
 * Execute a transaction block
 * @param {Function} callback - async function(connection)
 */
const withTransaction = async (callback) => {
  const connection = await pool.getConnection();
  await connection.beginTransaction();
  try {
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

module.exports = {
  pool,
  query,
  withTransaction
};
