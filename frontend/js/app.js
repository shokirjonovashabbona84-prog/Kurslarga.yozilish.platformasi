const API_BASE_URL = "/api";

// ==============================
// TOKEN OLISH
// ==============================

function getToken() {
    return localStorage.getItem("token") || "";
}

// ==============================
// FOYDALANUVCHINI OLISH
// ==============================

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch (error) {
        return null;
    }
}

// ==============================
// SESSIYANI SAQLASH
// ==============================

function saveSession(token, user) {
    if (!token || !user) {
        throw new Error("Foydalanuvchi ma'lumotlari noto'g'ri!");
    }

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

// ==============================
// FOYDALANUVCHI TIZIMGA KIRGANMI?
// ==============================

function isLoggedIn() {
    return !!getToken() && !!getCurrentUser();
}

// ==============================
// LOGIN TALAB QILISH
// ==============================

function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// ==============================
// TIZIMDAN CHIQISH
// ==============================

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = "login.html";
}

// ==============================
// API SO'ROVLARI
// ==============================

async function apiRequest(endpoint, options = {}) {

    const token = getToken();

    const headers = {
        "Content-Type": "application/json",
        ...(token ? {
            Authorization: `Bearer ${token}`
        } : {}),
        ...(options.headers || {})
    };

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });
    } catch (error) {
        throw new Error(
            "Server bilan bog'lanib bo'lmadi. Backend ishlayotganini tekshiring."
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        }

        throw new Error(
            data.message || "So'rovni bajarishda xatolik yuz berdi!"
        );
    }

    return data;
}

// ==============================
// ADMIN TEKSHIRISH
// ==============================

function isAdmin() {
    const user = getCurrentUser();

    return !!user && user.role === "admin";
}

// ==============================
// NAVBAR (MENYUNI) AVTOMATIK YANGILASH
// ==============================

function updateNavbar() {
    const navLinks = document.querySelector(".nav-links");
    if (!navLinks) return;

    const user = getCurrentUser();

    if (isLoggedIn() && user) {
        navLinks.innerHTML = `
            <a href="index.html">Bosh sahifa</a>
            <a href="courses.html">Kurslar</a>
            <a href="dashboard.html">Kabinet (${user.name || "Profil"})</a>
            ${isAdmin() ? `<a href="admin.html" style="color: #fbbf24; font-weight: bold;">Admin Panel</a>` : ""}
            <a href="#" onclick="event.preventDefault(); logout();" style="color: #f87171;">Chiqish</a>
        `;
    } else {
        navLinks.innerHTML = `
            <a href="index.html">Bosh sahifa</a>
            <a href="courses.html">Kurslar</a>
            <a href="login.html">Kirish</a>
            <a href="register.html">Ro'yxatdan o'tish</a>
        `;
    }
}

// ==============================
// SAHIFA YUKLANGANDA ISHGA TUSHIRISH
// ==============================

document.addEventListener("DOMContentLoaded", () => {
    const path = window.location.pathname;

    // Yopiq sahifalarni himoyalash
    if (path.includes("dashboard.html")) {
        requireAuth();
    }

    if (path.includes("admin.html") && !isAdmin()) {
        alert("Bu sahifaga faqat adminlar kira oladi!");
        window.location.href = "index.html";
        return;
    }

    updateNavbar();
});