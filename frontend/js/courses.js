let allLoadedCourses = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getCourseImage(image) {
    return image && image.trim() ? image : "img/frontend.jpg";
}

function getStatusBadge(status) {
    if (!status) return "";
    const statuses = {
        pending: '<span style="color: #d97706; font-weight: bold;">⏳ Tasdiqlash kutilmoqda</span>',
        approved: '<span style="color: #059669; font-weight: bold;">✅ Tasdiqlangan</span>',
        rejected: '<span style="color: #dc2626; font-weight: bold;">❌ Rad etilgan</span>'
    };
    return statuses[status] || escapeHTML(status);
}

function createCourseCard(course, enrolled = false) {
    const id = Number(course.id);
    const title = escapeHTML(course.title);
    const description = escapeHTML(course.description || "Kurs haqida ma'lumot mavjud emas.");
    const image = escapeHTML(getCourseImage(course.image));

    return `
        <div class="course-card">
            <a href="course-detail.html?id=${id}" style="text-decoration: none; color: inherit;">
                <img
                    src="${image}"
                    alt="${title}"
                    class="course-img"
                    onerror="this.onerror=null;this.src='img/logo.jpg'"
                >
            </a>

            <div class="course-card-body">
                <h3>
                    <a href="course-detail.html?id=${id}" style="text-decoration: none; color: inherit;">
                        ${title}
                    </a>
                </h3>

                <p>${description}</p>

                ${enrolled ? `
                    <p>
                        <strong>Yozilgan sana:</strong>
                        ${course.enrolled_at
                            ? new Date(course.enrolled_at).toLocaleDateString("uz-UZ")
                            : "Ma'lumot mavjud emas"}
                    </p>
                    ${course.status ? `<p><strong>Holati:</strong> ${getStatusBadge(course.status)}</p>` : ""}

                    <div style="display: flex; gap: 10px; margin-top: 10px;">
                        <a href="course-detail.html?id=${id}" class="main-btn" style="text-decoration: none; text-align: center;">
                            Darslarni ko'rish
                        </a>
                        <button type="button" onclick="unenrollCourse(${id})" style="background: #dc2626; color: white;">
                            Bekor qilish
                        </button>
                    </div>
                ` : `
                    <p>
                        <strong>Narxi:</strong>
                        ${Number(course.price || 0).toLocaleString("uz-UZ")} so'm
                    </p>

                    <div style="display: flex; gap: 10px; margin-top: 10px;">
                        <a href="course-detail.html?id=${id}" style="padding: 8px 12px; border: 1px solid #1d63dc; color: #1d63dc; border-radius: 5px; text-decoration: none;">
                            Batafsil
                        </a>
                        <button type="button" onclick="enrollCourse(${id})">
                            Kursga yozilish
                        </button>
                    </div>
                `}
            </div>
        </div>
    `;
}

async function loadCourses() {
    const list = document.getElementById("coursesList");
    if (!list) return;

    list.innerHTML = "<p>Kurslar yuklanmoqda...</p>";

    try {
        const data = await apiRequest("/courses");
        allLoadedCourses = Array.isArray(data.courses) ? data.courses : [];
        renderCourseList(allLoadedCourses, list);
    } catch (err) {
        list.innerHTML = `<p>${escapeHTML(err.message)}</p>`;
    }
}

function renderCourseList(courses, container) {
    if (courses.length === 0) {
        container.innerHTML = "<p>Mos keluvchi kurslar topilmadi.</p>";
        return;
    }

    container.innerHTML = courses
        .map(course => createCourseCard(course))
        .join("");
}

function setupSearchAndFilter() {
    const searchInput = document.getElementById("searchInput");
    const sortSelect = document.getElementById("sortSelect");
    const list = document.getElementById("coursesList");

    if (!list) return;

    function filterAndSort() {
        let filtered = [...allLoadedCourses];

        if (searchInput && searchInput.value.trim()) {
            const query = searchInput.value.toLowerCase().trim();
            filtered = filtered.filter(c =>
                (c.title && c.title.toLowerCase().includes(query)) ||
                (c.description && c.description.toLowerCase().includes(query))
            );
        }

        if (sortSelect) {
            const sortType = sortSelect.value;
            if (sortType === "price-asc") {
                filtered.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
            } else if (sortType === "price-desc") {
                filtered.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
            }
        }

        renderCourseList(filtered, list);
    }

    if (searchInput) searchInput.addEventListener("input", filterAndSort);
    if (sortSelect) sortSelect.addEventListener("change", filterAndSort);
}

async function enrollCourse(courseId) {
    if (!isLoggedIn()) {
        alert("Kursga yozilish uchun tizimga kiring!");
        window.location.href = "login.html";
        return;
    }

    if (!Number.isInteger(Number(courseId)) || Number(courseId) <= 0) {
        alert("Kurs identifikatori noto'g'ri!");
        return;
    }

    try {
        const data = await apiRequest(`/courses/${courseId}/enroll`, {
            method: "POST"
        });
        alert(data.message || "Kursga muvaffaqiyatli yozildingiz!");
    } catch (err) {
        alert(err.message);
    }
}

async function unenrollCourse(courseId) {
    if (!confirm("Haqiqatan ham ushbu kursdan chiqmoqchimisiz?")) return;

    try {
        const data = await apiRequest(`/courses/${courseId}/unenroll`, {
            method: "DELETE"
        });
        alert(data.message || "Kursdan muvaffaqiyatli chiqdingiz!");
        loadMyCourses();
    } catch (err) {
        alert(err.message);
    }
}

async function loadMyCourses() {
    const myList = document.getElementById("myCoursesList");
    if (!myList) return;

    if (!isLoggedIn()) {
        myList.innerHTML = `
            <p>
                Kurslaringizni ko'rish uchun
                <a href="login.html">tizimga kiring</a>.
            </p>
        `;
        return;
    }

    myList.innerHTML = "<p>Kurslaringiz yuklanmoqda...</p>";

    try {
        const data = await apiRequest("/courses/my");
        const courses = Array.isArray(data.courses) ? data.courses : [];

        if (courses.length === 0) {
            myList.innerHTML = `
                <p>Siz hali birorta kursga yozilmagansiz.</p>
                <a href="courses.html" class="main-btn">
                    Kurslarni ko'rish
                </a>
            `;
            return;
        }

        myList.innerHTML = courses
            .map(course => createCourseCard(course, true))
            .join("");
    } catch (err) {
        myList.innerHTML = `<p>${escapeHTML(err.message)}</p>`;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadCourses();
    loadMyCourses();
    setupSearchAndFilter();
});