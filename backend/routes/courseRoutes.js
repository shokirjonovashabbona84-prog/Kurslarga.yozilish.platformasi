const express = require("express");
const pool = require("../config/db");

const router = express.Router();

function getUserIdFromToken(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const decoded = token ? Buffer.from(token, "base64").toString("utf8") : "";
  return Number(decoded.split(":")[0]) || null;
}

// Barcha kurslarni rasmi bilan olish
router.get("/", async (req, res) => {
  try {
    const [courses] = await pool.query(
      "SELECT id, title, description, price, image FROM courses ORDER BY id DESC"
    );
    return res.json({ courses });
  } catch (error) {
    console.error("Kurslarni olishda xato:", error);
    return res.status(500).json({ message: "Kurslarni yuklashda xatolik yuz berdi." });
  }
});

// Yangi kurs qo'shish (rasm manzili bilan)
router.post("/", async (req, res) => {
  try {
    const { title, description, price, image } = req.body;
    if (!title) {
      return res.status(400).json({ message: "Kurs nomi majburiy." });
    }

    const courseImage = image && image.trim() ? image.trim() : "img/default-course.png";
    const [result] = await pool.query(
      "INSERT INTO courses (title, description, price, image) VALUES (?, ?, ?, ?)",
      [title, description || "", Number(price) || 0, courseImage]
    );

    return res.status(201).json({
      message: "Yangi kurs muvaffaqiyatli qo'shildi.",
      course: { id: result.insertId, title, description, price, image: courseImage },
    });
  } catch (error) {
    console.error("Kurs qo'shishda xato:", error);
    return res.status(500).json({ message: "Kurs qo'shishda xatolik yuz berdi." });
  }
});

// Foydalanuvchi yozilgan kurslarni rasmi bilan olish
router.get("/my", async (req, res) => {
  try {
    const userId = getUserIdFromToken(req);
    if (!userId) {
      return res.status(401).json({ message: "Avval tizimga kiring." });
    }

    const [courses] = await pool.query(
      `SELECT c.id, c.title, c.description, c.price, c.image, e.enrolled_at
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`,
      [userId]
    );
    return res.json({ courses });
  } catch (error) {
    console.error("Mening kurslarim xatosi:", error);
    return res.status(500).json({ message: "Serverda xatolik yuz berdi." });
  }
});

// Kursga yozilish
router.post("/:id/enroll", async (req, res) => {
  try {
    const courseId = Number(req.params.id);
    const userId = getUserIdFromToken(req);

    if (!userId) {
      return res.status(401).json({ message: "Kursga yozilish uchun avval tizimga kiring." });
    }

    const [courses] = await pool.query("SELECT id, title FROM courses WHERE id = ?", [courseId]);
    if (courses.length === 0) {
      return res.status(404).json({ message: "Bunday kurs topilmadi." });
    }

    const [already] = await pool.query(
      "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?",
      [userId, courseId]
    );
    if (already.length > 0) {
      return res.status(400).json({ message: "Siz bu kursga allaqachon yozilgansiz." });
    }

    await pool.query("INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)", [
      userId,
      courseId,
    ]);

    return res.status(201).json({
      message: `"${courses[0].title}" kursiga muvaffaqiyatli yozildingiz!`,
    });
  } catch (error) {
    console.error("Kursga yozilishda xato:", error);
    return res.status(500).json({ message: "Kursga yozilishda xatolik yuz berdi." });
  }
});

module.exports = router;