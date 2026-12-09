// ==============================
// API MANZILI VA SESSIYA SOZLAMALARI
// ==============================

const API_BASE_URL =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
        ? "http://localhost:5000/api"
        : "/api";

function saveSession(token, user) {
    if (!token || typeof token !== "string" || !user || typeof user !== "object") {
        throw new Error("Foydalanuvchi ma'lumotlari noto'g'ri!");
    }
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}

function logout() {
    clearSession();
    window.location.href = "login.html";
}

function getToken() {
    return localStorage.getItem("token") || "";
}

function getUser() {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function isLoggedIn() {
    return Boolean(getToken() && getUser());
}

function isAdmin() {
    const user = getUser();
    return Boolean(user) && user.role === "admin";
}

// ==============================
// UMUMIY API SO'ROV FUNKSIYASI
// ==============================

async function apiRequest(endpoint, options = {}) {
    const { headers: customHeaders = {}, body, ...restOptions } = options;
    const token = getToken();
    const isFormData = body instanceof FormData;

    const headers = {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...customHeaders
    };

    const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, {
            ...restOptions,
            body,
            headers
        });
    } catch {
        throw new Error(
            "Server bilan bog'lanib bo'lmadi. Backend ishlayotganini tekshiring."
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401) {
            const hadSession = isLoggedIn();
            clearSession();
            if (hadSession && !window.location.pathname.endsWith("login.html")) {
                window.location.href = "login.html";
            }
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

    navLinks.innerHTML = "";

    const addLink = (href, text, style = "", onClick = null) => {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = text;
        if (style) a.style.cssText = style;
        if (onClick) a.addEventListener("click", onClick);
        navLinks.appendChild(a);
    };

    addLink("index.html", "Bosh sahifa");
    addLink("courses.html", "Kurslar");

    const user = getUser();

    if (isLoggedIn() && user) {
        addLink("dashboard.html", `Kabinet (${user.name || "Profil"})`);

        if (isAdmin()) {
            addLink("admin.html", "Admin Panel", "color: #fbbf24; font-weight: bold;");
        }

        addLink("#", "Chiqish", "color: #f87171;", (e) => {
            e.preventDefault();
            logout();
        });
    } else {
        addLink("login.html", "Kirish");
        addLink("register.html", "Ro'yxatdan o'tish");
    }
}

// ==============================
// YOPIQ SAHIFALARNI HIMOYALASH
// ==============================

function protectPages() {
    const path = window.location.pathname;

    if (path.includes("dashboard.html")) {
        if (!isLoggedIn()) {
            window.location.href = "login.html";
            return false;
        }
    }

    if (path.includes("admin.html")) {
        if (!isLoggedIn()) {
            window.location.href = "login.html";
            return false;
        }
        if (!isAdmin()) {
            alert("Bu sahifaga faqat adminlar kira oladi!");
            window.location.href = "index.html";
            return false;
        }
    }

    return true;
}

// ==============================
// SAHIFA YUKLANGANDA ISHGA TUSHIRISH
// ==============================

document.addEventListener("DOMContentLoaded", () => {
    const allowed = protectPages();
    if (allowed) {
        updateNavbar();
    }
});