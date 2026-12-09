const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// 1. O'quvchi kursga yozilishi
router.post("/enroll", protect, async (req, res) => {
    const courseId = Number(req.body.course_id);
    const userId = req.user.id;

    if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({ message: "Kurs ID noto'g'ri!" });
    }

    try {
        // Kurs mavjudligini tekshirish
        const [courses] = await db.query(
            "SELECT id, title FROM courses WHERE id = ?",
            [courseId]
        );

        if (courses.length === 0) {
            return res.status(404).json({ message: "Bunday kurs topilmadi!" });
        }

        await db.query(
            "INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)",
            [userId, courseId]
        );

        return res.status(201).json({
            message: `"${courses[0].title}" kursiga muvaffaqiyatli ariza topshirildi!`,
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Siz bu kursga allaqachon yozilgansiz!" });
        }
        console.error("Enroll xatosi:", error);
        return res.status(500).json({ message: "Serverda xatolik yuz berdi!" });
    }
});

// 2. Shaxsiy kabinet uchun: o'quvchining o'z kurslari
router.get("/my-courses", protect, async (req, res) => {
    try {
        const [courses] = await db.query(
            `SELECT c.id, c.title, c.description, c.price, c.image,
                    e.id AS enrollment_id, e.status, e.enrolled_at
             FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             WHERE e.user_id = ?
             ORDER BY e.enrolled_at DESC`,
            [req.user.id]
        );

        return res.json({ courses });
    } catch (error) {
        console.error("My-courses xatosi:", error);
        return res.status(500).json({ message: "Kurslarni yuklashda xatolik yuz berdi!" });
    }
});

// 3. Admin uchun: barcha kelib tushgan arizalarni ko'rish
router.get("/", protect, adminOnly, async (req, res) => {
    try {
        const [enrollments] = await db.query(
            `SELECT e.id, e.status, e.enrolled_at,
                    u.id AS user_id, u.name AS user_name, u.email AS user_email,
                    c.id AS course_id, c.title AS course_title, c.price AS course_price
             FROM enrollments e
             JOIN users u ON e.user_id = u.id
             JOIN courses c ON e.course_id = c.id
             ORDER BY e.enrolled_at DESC`
        );

        return res.json({ enrollments });
    } catch (error) {
        console.error("Arizalarni olishda xato:", error);
        return res.status(500).json({ message: "Arizalarni yuklashda xatolik yuz berdi!" });
    }
});

// 4. Admin uchun: arizani tasdiqlash yoki rad etish
router.put("/status/:id", protect, adminOnly, async (req, res) => {
    const enrollmentId = Number(req.params.id);
    const { status } = req.body;
    const allowedStatuses = ["pending", "approved", "rejected"];

    if (!Number.isInteger(enrollmentId) || enrollmentId <= 0) {
        return res.status(400).json({ message: "Ariza ID noto'g'ri!" });
    }

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: "Holat faqat pending, approved yoki rejected bo'lishi mumkin!" });
    }

    try {
        const [result] = await db.query(
            "UPDATE enrollments SET status = ? WHERE id = ?",
            [status, enrollmentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Ariza topilmadi!" });
        }

        return res.json({ message: "Ariza holati muvaffaqiyatli yangilandi!" });
    } catch (error) {
        console.error("Status yangilashda xato:", error);
        return res.status(500).json({ message: "Holatni yangilashda xatolik yuz berdi!" });
    }
});

module.exports = router;