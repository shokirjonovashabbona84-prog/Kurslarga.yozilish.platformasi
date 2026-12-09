CREATE DATABASE IF NOT EXISTS kurslar_platformasi
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kurslar_platformasi;

-- 1. FOYDALANUVCHILAR JADVALI
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. KURSLAR JADVALI
CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  image VARCHAR(255) NOT NULL DEFAULT 'img/frontend.jpg',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. DARSLAR JADVALI (course-detail.html uchun)
CREATE TABLE IF NOT EXISTS lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  video_url VARCHAR(255) DEFAULT NULL,
  content TEXT,
  order_num INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lessons_course
    FOREIGN KEY (course_id) REFERENCES courses(id)
    ON DELETE CASCADE
);

-- 4. KURSGA YOZILISHLAR JADVALI (status ustuni qo'shildi)
CREATE TABLE IF NOT EXISTS enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  course_id INT NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_enrollment (user_id, course_id),
  CONSTRAINT fk_enrollments_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_enrollments_course
    FOREIGN KEY (course_id) REFERENCES courses(id)
    ON DELETE CASCADE
);

-- TEST KURSLAR
INSERT INTO courses (title, description, price, image) VALUES
  ('Node.js va Express Backend', 'REST API va MySQL bilan ishlash amaliy kursi', 350000.00, 'img/frontend.jpg'),
  ('Frontend (HTML, CSS, JS)', 'Zamonaviy veb sahifalar va fetch API bilan ishlash', 250000.00, 'img/frontend.jpg');

-- TEST DARSLAR
INSERT INTO lessons (course_id, title, video_url, content, order_num) VALUES
  (1, '1-dars: Node.js va NPM o''rnatish', 'https://www.youtube.com', 'Muhitni sozlash va birinchi serverni ishga tushirish', 1),
  (1, '2-dars: Express.js da REST API yaratish', 'https://www.youtube.com', 'GET, POST, PUT, DELETE so''rovlari bilan ishlash', 2),
  (2, '1-dars: HTML5 va CSS3 asoslari', 'https://www.youtube.com', 'Zamonaviy responsiv dizayn qurish', 1);