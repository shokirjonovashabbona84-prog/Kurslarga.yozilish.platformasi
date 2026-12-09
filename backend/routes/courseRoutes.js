const express = require("express");
const { pool } = require("../config/db");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// 1. Barcha kurslarni olish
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

// 2. Yangi kurs qo'shish — faqat admin
router.post("/", protect, adminOnly, async (req, res) => {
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
        : "img/frontend.jpg";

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

// 3. Foydalanuvchining yozilgan kurslari (/:id dan oldin turishi shart!)
router.get("/my", protect, async (req, res) => {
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

// 4. Bitta kurs va uning darslarini olish (course-detail.html uchun)
router.get("/:id", async (req, res) => {
  try {
    const courseId = Number(req.params.id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({ message: "Kurs ID noto'g'ri." });
    }

    const [courses] = await pool.query(
      "SELECT id, title, description, price, image FROM courses WHERE id = ?",
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({ message: "Bunday kurs topilmadi." });
    }

    // Agar lessons jadvali mavjud bo'lsa, darslarni ham qo'shib yuboramiz
    let lessons = [];
    try {
      const [lessonRows] = await pool.query(
        "SELECT id, title, video_url, content, order_num FROM lessons WHERE course_id = ? ORDER BY order_num ASC, id ASC",
        [courseId]
      );
      lessons = lessonRows;
    } catch (e) {
      lessons = [];
    }

    return res.json({
      course: courses[0],
      lessons,
    });
  } catch (error) {
    console.error("Kurs tafsilotini olishda xato:", error);
    return res.status(500).json({ message: "Serverda xatolik yuz berdi." });
  }
});

// 5. Kursga yozilish
router.post("/:id/enroll", protect, async (req, res) => {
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

// 6. Kursni o'chirish — faqat admin (admin.html uchun)
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const courseId = Number(req.params.id);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({ message: "Kurs ID noto'g'ri." });
    }

    const [result] = await pool.query("DELETE FROM courses WHERE id = ?", [
      courseId,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Kurs topilmadi." });
    }

    return res.json({ message: "Kurs muvaffaqiyatli o'chirildi." });
  } catch (error) {
    console.error("Kursni o'chirishda xato:", error);
    return res.status(500).json({
      message: "Kursni o'chirishda xatolik yuz berdi.",
    });
  }
});

module.exports = router;