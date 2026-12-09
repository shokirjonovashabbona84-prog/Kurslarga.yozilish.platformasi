const API_BASE_URL = "/api";

// ==============================
// YORDAMCHI FUNKSIYALAR
// ==============================

function isTokenExpired(token) {
    try {
        const parts = token.split(".");
        if (parts.length !== 3) return false;

        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64));

        if (!payload.exp) return false;
        return Date.now() >= payload.exp * 1000;
    } catch {
        return false;
    }
}

// ==============================
// TOKEN VA FOYDALANUVCHI
// ==============================

function getToken() {
    const token = localStorage.getItem("token") || "";
    if (!token) return "";

    if (isTokenExpired(token)) {
        clearSession();
        return "";
    }

    return token;
}

function getCurrentUser() {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        return null;
    }
}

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

function isLoggedIn() {
    return Boolean(getToken()) && Boolean(getCurrentUser());
}

function requireAuth(redirectTo = "login.html") {
    if (!isLoggedIn()) {
        const current = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `${redirectTo}?next=${current}`;
        return false;
    }
    return true;
}

function logout() {
    clearSession();
    window.location.href = "login.html";
}

function isAdmin() {
    const user = getCurrentUser();
    return Boolean(user) && String(user.role || "").toLowerCase() === "admin";
}

// ==============================
// API SO'ROVLARI
// ==============================

async function apiRequest(endpoint, options = {}) {
    const {
        redirectOn401 = false,
        headers: customHeaders = {},
        body,
        ...restOptions
    } = options;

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
    } catch (error) {
        throw new Error(
            "Server bilan bog'lanib bo'lmadi. Backend ishlayotganini tekshiring."
        );
    }

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await response.json().catch(() => ({}))
        : await response.text().catch(() => "");

    if (!response.ok) {
        if (response.status === 401) {
            clearSession();
            updateNavbar();
            if (redirectOn401) {
                window.location.href = "login.html";
            }
        }

        const message =
            (typeof data === "object" && data?.message) ||
            "So'rovni bajarishda xatolik yuz berdi!";
        throw new Error(message);
    }

    return data;
}

// ==============================
// NAVBAR (MENYUNI) AVTOMATIK YANGILASH
// ==============================

function updateNavbar() {
    const navLinks = document.querySelector(".nav-links");
    if (!navLinks) return;

    navLinks.innerHTML = "";

    const createLink = (href, text, style = "", onClick = null) => {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = text;
        if (style) a.style.cssText = style;
        if (onClick) a.addEventListener("click", onClick);
        return a;
    };

    navLinks.appendChild(createLink("index.html", "Bosh sahifa"));
    navLinks.appendChild(createLink("courses.html", "Kurslar"));

    const user = getCurrentUser();

    if (isLoggedIn() && user) {
        const displayName = user.name || "Profil";
        navLinks.appendChild(createLink("dashboard.html", `Kabinet (${displayName})`));

        if (isAdmin()) {
            navLinks.appendChild(
                createLink("admin.html", "Admin Panel", "color: #fbbf24; font-weight: bold;")
            );
        }

        navLinks.appendChild(
            createLink("#", "Chiqish", "color: #f87171;", (e) => {
                e.preventDefault();
                logout();
            })
        );
    } else {
        navLinks.appendChild(createLink("login.html", "Kirish"));
        navLinks.appendChild(createLink("register.html", "Ro'yxatdan o'tish"));
    }
}

// ==============================
// SAHIFA YUKLANGANDA ISHGA TUSHIRISH
// ==============================

document.addEventListener("DOMContentLoaded", () => {
    const path = window.location.pathname;

    if (path.endsWith("/dashboard.html") || path.includes("dashboard.html")) {
        if (!requireAuth()) return;
    }

    if (path.endsWith("/admin.html") || path.includes("admin.html")) {
        if (!requireAuth()) return;
        if (!isAdmin()) {
            window.location.href = "index.html";
            return;
        }
    }

    updateNavbar();
});