const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "kurslar_platformasi_secret_key";

// 1. Oddiy foydalanuvchini tekshirish
const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Tizimga kirmagansiz!" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);

        // Foydalanuvchi bazada hali ham mavjudligini va joriy rolini tekshirish
        const [users] = await pool.query(
            "SELECT id, name, email, role FROM users WHERE id = ?",
            [decoded.id]
        );

        if (users.length === 0) {
            return res.status(401).json({ message: "Foydalanuvchi topilmadi!" });
        }

        req.user = users[0]; // { id, name, email, role }
        next();
    } catch (error) {
        return res.status(401).json({ message: "Token yaroqsiz yoki muddati tugagan!" });
    }
};

// 2. Faqat Admin uchun ruxsat
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === "admin") {
        next();
    } else {
        return res.status(403).json({ message: "Faqat adminlar uchun ruxsat berilgan!" });
    }
};

module.exports = { protect, adminOnly };