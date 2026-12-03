
document.addEventListener("DOMContentLoaded", () => {

    const registerForm = document.getElementById("registerForm");
    const loginForm = document.getElementById("loginForm");

    // ==============================
    // RO'YXATDAN O'TISH
    // ==============================

    if (registerForm) {

        registerForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            const button = registerForm.querySelector("button[type='submit']");

            if (name.length < 2) {
                alert("Ismingiz kamida 2 ta belgidan iborat bo'lishi kerak!");
                return;
            }

            if (password.length < 6) {
                alert("Parol kamida 6 ta belgidan iborat bo'lishi kerak!");
                return;
            }

            try {

                button.disabled = true;
                button.textContent = "Ro'yxatdan o'tilmoqda...";

                const data = await apiRequest("/auth/register", {
                    method: "POST",

                    body: JSON.stringify({
                        name,
                        email,
                        password
                    })
                });

                if (!data.token || !data.user) {
                    throw new Error("Serverdan sessiya ma'lumotlari olinmadi!");
                }

                saveSession(data.token, data.user);

                alert(data.message || "Ro'yxatdan muvaffaqiyatli o'tdingiz!");

                window.location.href = "courses.html";

            } catch (err) {

                alert(err.message);

            } finally {

                button.disabled = false;
                button.textContent = "Ro'yxatdan o'tish";

            }

        });

    }

    // ==============================
    // TIZIMGA KIRISH
    // ==============================

    if (loginForm) {

        loginForm.addEventListener("submit", async (e) => {

            e.preventDefault();

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            const button = loginForm.querySelector("button[type='submit']");

            if (!email || !password) {
                alert("Barcha maydonlarni to'ldiring!");
                return;
            }

            try {

                button.disabled = true;
                button.textContent = "Kirilmoqda...";

                const data = await apiRequest("/auth/login", {
                    method: "POST",

                    body: JSON.stringify({
                        email,
                        password
                    })
                });

                if (!data.token || !data.user) {
                    throw new Error("Login ma'lumotlari serverdan olinmadi!");
                }

                saveSession(data.token, data.user);

                alert(data.message || "Tizimga muvaffaqiyatli kirdingiz!");

                window.location.href = "courses.html";

            } catch (err) {

                alert(err.message);

            } finally {

                button.disabled = false;
                button.textContent = "Kirish";

            }

        });

    }

});
