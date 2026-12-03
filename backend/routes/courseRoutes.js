const express = require("express");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

// Tokenni tekshirish
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : "";

  if (!token) {
    return res.status(401).json({
      message: "Avval tizimga kiring.",
    });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Token yaroqsiz yoki muddati tugagan.",
    });
  }
}

// Faqat admin uchun
function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Bu amal faqat administrator uchun.",
    });
  }

  next();
}

// Barcha kurslarni olish
router.get("/", async (req, res) => {
  try {
    const [courses] = await pool.query(
      `SELECT id, title, description, price, image
       FROM courses
       ORDER BY id DESC`
    );

    return res.json({ courses });
  } catch (error) {
    console.error("Kurslarni olishda xato:", error);
    return res.status(500).json({
      message: "Kurslarni yuklashda xatolik yuz berdi.",
    });
  }
});

// Yangi kurs qo'shish — faqat admin
router.post("/", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { title, description, price, image } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        message: "Kurs nomi majburiy.",
      });
    }

    const coursePrice = Number(price ?? 0);

    if (!Number.isFinite(coursePrice) || coursePrice < 0) {
      return res.status(400).json({
        message: "Kurs narxi noto'g'ri.",
      });
    }

    const courseTitle = String(title).trim();
    const courseDescription = String(description || "").trim();
    const courseImage =
      typeof image === "string" && image.trim()
        ? image.trim()
        : "img/default-course.png";

    const [result] = await pool.query(
      `INSERT INTO courses (title, description, price, image)
       VALUES (?, ?, ?, ?)`,
      [courseTitle, courseDescription, coursePrice, courseImage]
    );

    return res.status(201).json({
      message: "Yangi kurs muvaffaqiyatli qo'shildi.",
      course: {
        id: result.insertId,
        title: courseTitle,
        description: courseDescription,
        price: coursePrice,
        image: courseImage,
      },
    });
  } catch (error) {
    console.error("Kurs qo'shishda xato:", error);
    return res.status(500).json({
      message: "Kurs qo'shishda xatolik yuz berdi.",
    });
  }
});

// Foydalanuvchining kurslari
router.get("/my", authenticateToken, async (req, res) => {
  try {
    const [courses] = await pool.query(
      `SELECT c.id, c.title, c.description, c.price, c.image,
              e.enrolled_at
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`,
      [req.user.id]
    );

    return res.json({ courses });
  } catch (error) {
    console.error("Mening kurslarim xatosi:", error);
    return res.status(500).json({
      message: "Serverda xatolik yuz berdi.",
    });
  }
});

// Kursga yozilish
router.post("/:id/enroll", authenticateToken, async (req, res) => {
  try {
    const courseId = Number(req.params.id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        message: "Kurs ID noto'g'ri.",
      });
    }

    const [courses] = await pool.query(
      "SELECT id, title FROM courses WHERE id = ?",
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        message: "Bunday kurs topilmadi.",
      });
    }

    try {
      await pool.query(
        "INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)",
        [req.user.id, courseId]
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "Siz bu kursga allaqachon yozilgansiz.",
        });
      }

      throw error;
    }

    return res.status(201).json({
      message: `"${courses[0].title}" kursiga muvaffaqiyatli yozildingiz!`,
    });
  } catch (error) {
    console.error("Kursga yozilishda xato:", error);
    return res.status(500).json({
      message: "Kursga yozilishda xatolik yuz berdi.",
    });
  }
});

module.exports = router;