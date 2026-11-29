const mysql = require('mysql2/promise');

const dbPort = Number(process.env.DB_PORT) || 3307;

// MySQL Connection Pool with automatic reconnection
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: dbPort,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'petalio_blossom',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

// Test connection on startup
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log(`✓ Connected to MySQL database '${process.env.DB_NAME || 'petalio_blossom'}' (localhost:${dbPort})`);
    connection.release();
  } catch (err) {
    console.error("✗ Failed to connect to MySQL database 'petalio_blossom':", err.message);
  }
})();

module.exports = pool;

