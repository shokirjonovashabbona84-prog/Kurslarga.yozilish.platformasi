require("dotenv").config();

const path = require("path"); // 1. YANGI QO'SHILDI
const express = require("express");
const cors = require("cors");
const { pool } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const courseRoutes = require("./routes/courseRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// 2. YANGI QO'SHILDI: Frontend fayllarini (HTML, CSS, JS) to'g'ridan-to'g'ri ochish
app.use(express.static(path.join(__dirname, "../frontend")));

// Server va database holatini tekshirish
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    return res.json({
      status: "ok",
      database: "connected",
      message: "Server va ma'lumotlar bazasi ishlayapti.",
    });
  } catch (error) {
    console.error("Database health check xatosi:", error.message);

    return res.status(500).json({
      status: "error",
      database: "disconnected",
      message: "Ma'lumotlar bazasiga ulanib bo'lmadi.",
    });
  }
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);

// Noto'g'ri API manzili
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "Bunday API manzili mavjud emas.",
  });
});

// Umumiy xatoliklarni qayta ishlash
app.use((err, req, res, next) => {
  console.error("Server xatosi:", err);

  res.status(500).json({
    message: "Serverda kutilmagan xatolik yuz berdi.",
  });
});

// Serverni ishga tushirish
app.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} manzilida ishlamoqda`);
});