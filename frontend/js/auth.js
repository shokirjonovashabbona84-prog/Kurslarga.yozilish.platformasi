// ==============================
// API MANZILI VA SESSIYA SOZLAMALARI
// ==============================

const API_BASE_URL = "http://localhost:5000/api";

function saveSession(token, user) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    try {
        const user = localStorage.getItem("user");
        return user ? JSON.parse(user) : null;
    } catch (e) {
        return null;
    }
}

function isLoggedIn() {
    return Boolean(getToken() && getUser());
}

// ==============================
// UMUMIY API SO'ROV FUNKSIYASI
// ==============================

async function apiRequest(endpoint, options = {}) {
    const token = getToken();

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        // Agar token muddati tugagan bo'lsa, sessiyani tozalash
        if (response.status === 401 && isLoggedIn()) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "login.html";
        }
        throw new Error(data.message || "Server bilan bog'lanishda xatolik yuz berdi!");
    }

    return data;
}

// ==============================
// NAVBAR (MENYUNI) HOLATGA QARAB YANGILASH
// ==============================

function updateNavbar() {
    const navLinks = document.querySelector(".nav-links");
    if (!navLinks) return;

    const user = getUser();

    if (isLoggedIn() && user) {
        navLinks.innerHTML = `
            <a href="index.html">Bosh sahifa</a>
            <a href="courses.html">Kurslar</a>
            <a href="dashboard.html">Kabinet (${user.name || "Profil"})</a>
            ${user.role === "admin" ? `<a href="admin.html" style="color: #fbbf24; font-weight: bold;">Admin Panel</a>` : ""}
            <a href="#" id="navLogoutBtn" style="color: #f87171;">Chiqish</a>
        `;

        const logoutBtn = document.getElementById("navLogoutBtn");
        if (logoutBtn) {
            logoutBtn.addEventListener("click", (e) => {
                e.preventDefault();
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "login.html";
            });
        }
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
// YOPIQ SAHIFALARNI HIMOYALASH
// ==============================

function protectPages() {
    const path = window.location.pathname;
    const user = getUser();

    // Kabinetga faqat tizimga kirganlar kira oladi
    if (path.includes("dashboard.html") && !isLoggedIn()) {
        window.location.href = "login.html";
        return;
    }

    // Admin panelga faqat admin kira oladi
    if (path.includes("admin.html")) {
        if (!isLoggedIn() || !user || user.role !== "admin") {
            alert("Bu sahifaga faqat adminlar kira oladi!");
            window.location.href = "index.html";
        }
    }
}

// ==============================
// SAHIFA YUKLANGANDA ISHGA TUSHIRISH
// ==============================

document.addEventListener("DOMContentLoaded", () => {
    protectPages();
    updateNavbar();
});
