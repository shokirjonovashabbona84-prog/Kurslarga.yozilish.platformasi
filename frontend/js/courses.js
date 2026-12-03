
// ==============================
// XAVFSIZ HTML MATN
// ==============================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ==============================
// KURS RASMINI ANIQLASH
// ==============================

function getCourseImage(image) {
    return image && image.trim()
        ? image
        : "img/frontend.jpg";
}

// ==============================
// KURS KARTOCHKASI
// ==============================

function createCourseCard(course, enrolled = false) {
    const title = escapeHTML(course.title);
    const description = escapeHTML(course.description || "Kurs haqida ma'lumot mavjud emas.");
    const image = escapeHTML(getCourseImage(course.image));

    return `
        <div class="course-card">

            <img
                src="${image}"
                alt="${title}"
                class="course-img"
                onerror="this.onerror=null;this.src='img/logo.jpg'"
            >

            <div class="course-card-body">

                <h3>${title}</h3>

                <p>${description}</p>

                ${enrolled ? `
                    <p>
                        <strong>Yozilgan sana:</strong>
                        ${course.enrolled_at
                            ? new Date(course.enrolled_at).toLocaleDateString("uz-UZ")
                            : "Ma'lumot mavjud emas"}
                    </p>
                ` : `
                    <p>
                        <strong>Narxi:</strong>
                        ${Number(course.price || 0).toLocaleString("uz-UZ")} so'm
                    </p>

                    <button type="button" onclick="enrollCourse(${Number(course.id)})">
                        Kursga yozilish
                    </button>
                `}

            </div>
        </div>
    `;
}

// ==============================
// BARCHA KURSLARNI YUKLASH
// ==============================

async function loadCourses() {

    const list = document.getElementById("coursesList");

    if (!list) return;

    list.innerHTML = "<p>Kurslar yuklanmoqda...</p>";

    try {

        const data = await apiRequest("/courses");

        const courses = Array.isArray(data.courses)
            ? data.courses
            : [];

        if (courses.length === 0) {
            list.innerHTML = "<p>Hozircha kurslar mavjud emas.</p>";
            return;
        }

        list.innerHTML = courses
            .map(course => createCourseCard(course))
            .join("");

    } catch (err) {

        list.innerHTML = `<p>${escapeHTML(err.message)}</p>`;

    }
}

// ==============================
// KURSGA YOZILISH
// ==============================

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

// ==============================
// MENING KURSLARIM
// ==============================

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

        const courses = Array.isArray(data.courses)
            ? data.courses
            : [];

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

// ==============================
// SAHIFA YUKLANGANDA
// ==============================

document.addEventListener("DOMContentLoaded", () => {

    loadCourses();
    loadMyCourses();

});
