document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = loginForm.querySelector('[name="email"]')?.value.trim() || document.getElementById("email")?.value.trim() || "";
            const password = loginForm.querySelector('[name="password"]')?.value || document.getElementById("password")?.value || "";

            try {
                const data = await apiRequest("/auth/login", {
                    method: "POST",
                    body: JSON.stringify({ email, password })
                });

                if (data.token && data.user) {
                    saveSession(data.token, data.user);
                    window.location.href = data.user.role === "admin" ? "admin.html" : "dashboard.html";
                }
            } catch (err) {
                alert(err.message || "Kirishda xatolik yuz berdi!");
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const name = registerForm.querySelector('[name="name"]')?.value.trim() || document.getElementById("name")?.value.trim() || "";
            const email = registerForm.querySelector('[name="email"]')?.value.trim() || document.getElementById("email")?.value.trim() || "";
            const password = registerForm.querySelector('[name="password"]')?.value || document.getElementById("password")?.value || "";

            try {
                const data = await apiRequest("/auth/register", {
                    method: "POST",
                    body: JSON.stringify({ name, email, password })
                });

                if (data.token && data.user) {
                    saveSession(data.token, data.user);
                    window.location.href = "dashboard.html";
                }
            } catch (err) {
                alert(err.message || "Ro'yxatdan o'tishda xatolik yuz berdi!");
            }
        });
    }
});
