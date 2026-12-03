
const API_BASE_URL = "http://localhost:5000/api";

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
