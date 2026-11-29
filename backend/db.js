const mysql = require('mysql2/promise');

// MySQL Connection Pool with automatic reconnection
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'petalio_blossom',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

// Test connection on startup and ensure tolerant sql_mode
(async () => {
  try {
    const connection = await pool.getConnection();
    await connection.query("SET GLOBAL sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''))").catch(() => {});
    await connection.query("SET SESSION sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''))").catch(() => {});
    console.log("✓ Connected to MySQL database 'petalio_blossom' (localhost:3306)");
    connection.release();
  } catch (err) {
    console.error("✗ Failed to connect to MySQL database 'petalio_blossom':", err.message);
  }
})();

module.exports = pool;

