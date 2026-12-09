const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET .env faylida belgilanmagan!");
}

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// RO'YXATDAN O'TISH
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Ism, email va parol majburiy.",
      });
    }

    if (String(name).trim().length < 2) {
      return res.status(400).json({
        message: "Ism kamida 2 ta belgidan iborat bo'lishi kerak.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Email manzili noto'g'ri.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Parol kamida 6 ta belgidan iborat bo'lishi kerak.",
      });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Bu email allaqachon ro'yxatdan o'tgan.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'student')",
      [String(name).trim(), normalizedEmail, hashedPassword]
    );

    const user = {
      id: result.insertId,
      name: String(name).trim(),
      email: normalizedEmail,
      role: "student",
    };

    return res.status(201).json({
      message: "Muvaffaqiyatli ro'yxatdan o'tdingiz.",
      user,
      token: createToken(user),
    });
  } catch (error) {
    console.error("Register xatosi:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Bu email allaqachon ro'yxatdan o'tgan.",
      });
    }

    return res.status(500).json({
      message: "Serverda xatolik yuz berdi.",
    });
  }
});

// TIZIMGA KIRISH
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email va parolni kiriting.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const [rows] = await pool.query(
      "SELECT id, name, email, password, role FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Email yoki parol noto'g'ri.",
      });
    }

    const dbUser = rows[0];
    const passwordIsValid = await bcrypt.compare(
      password,
      dbUser.password
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        message: "Email yoki parol noto'g'ri.",
      });
    }

    const user = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
    };

    return res.json({
      message: "Tizimga muvaffaqiyatli kirdingiz.",
      user,
      token: createToken(user),
    });
  } catch (error) {
    console.error("Login xatosi:", error);

    return res.status(500).json({
      message: "Serverda xatolik yuz berdi.",
    });
  }
});

// JORIY FOYDALANUVCHI MA'LUMOTLARINI OLISH (PROFIL UCHUN)
router.get("/me", protect, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;