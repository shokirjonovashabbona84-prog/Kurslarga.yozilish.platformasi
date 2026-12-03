const express = require("express");
const crypto = require("crypto");
const pool = require("../config/db");

const router = express.Router();

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Ism, email va parol majburiy." });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Bu email allaqachon ro'yxatdan o'tgan." });
    }

    const hashedPassword = hashPassword(password);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'student')",
      [name, email, hashedPassword]
    );

    const user = { id: result.insertId, name, email, role: "student" };
    return res.status(201).json({
      message: "Muvaffaqiyatli ro'yxatdan o'tdingiz.",
      user,
      token: Buffer.from(`${user.id}:${user.email}`).toString("base64"),
    });
  } catch (error) {
    console.error("Register xatosi:", error);
    return res.status(500).json({ message: "Serverda xatolik yuz berdi." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email va parolni kiriting." });
    }

    const hashedPassword = hashPassword(password);
    const [rows] = await pool.query(
      "SELECT id, name, email, role FROM users WHERE email = ? AND password = ?",
      [email, hashedPassword]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Email yoki parol noto'g'ri." });
    }

    const user = rows[0];
    return res.json({
      message: "Tizimga muvaffaqiyatli kirdingiz.",
      user,
      token: Buffer.from(`${user.id}:${user.email}`).toString("base64"),
    });
  } catch (error) {
    console.error("Login xatosi:", error);
    return res.status(500).json({ message: "Serverda xatolik yuz berdi." });
  }
});

module.exports = router;
