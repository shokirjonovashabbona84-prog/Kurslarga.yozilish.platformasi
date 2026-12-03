```js
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "kurslar_platformasi",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Database ulanishini tekshirish
async function checkDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("MySQL bazasiga muvaffaqiyatli ulandi!");
    connection.release();
  } catch (error) {
    console.error("MySQL ulanish xatosi:", error.message);
  }
}

module.exports = { pool, checkDatabaseConnection };
```