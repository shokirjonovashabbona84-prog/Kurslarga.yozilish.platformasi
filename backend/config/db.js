const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "kurslar_platformasi",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

// Database ulanishini tekshirish
async function checkDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("MySQL bazasiga muvaffaqiyatli ulandi!");
    connection.release();
    return true;
  } catch (error) {
    console.error("MySQL ulanish xatosi:", error.message);
    return false;
  }
}

module.exports = {
  pool,
  query: (...args) => pool.query(...args),
  checkDatabaseConnection,
};