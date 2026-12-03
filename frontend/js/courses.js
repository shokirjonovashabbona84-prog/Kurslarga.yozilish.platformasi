async function loadCourses() {
  const list = document.getElementById("coursesList");
  if (!list) return;

  try {
    const data = await apiRequest("/courses");
    list.innerHTML = data.courses
      .map(
        (c) => `
        <div class="course-card">
          <img
            src="${c.image || "img/nodejs.png"}"
            alt="${c.title}"
            class="course-img"
            onerror="this.src='img/logo.webp'"
          />
          <div class="course-body">
            <h3>${c.title}</h3>
            <p>${c.description || ""}</p>
            <p><strong>Narxi:</strong> ${Number(c.price).toLocaleString()} so'm</p>
            <button onclick="enrollCourse(${c.id})">Kursga yozilish</button>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    list.innerHTML = `<p>${err.message}</p>`;
  }
}

async function enrollCourse(courseId) {
  try {
    const data = await apiRequest(`/courses/${courseId}/enroll`, {
      method: "POST",
    });
    alert(data.message);
  } catch (err) {
    alert(err.message);
  }
}

async function loadMyCourses() {
  const myList = document.getElementById("myCoursesList");
  if (!myList) return;

  try {
    const data = await apiRequest("/courses/my");
    if (data.courses.length === 0) {
      myList.innerHTML = "<p>Siz hali birorta kursga yozilmagansiz.</p>";
      return;
    }
    myList.innerHTML = data.courses
      .map(
        (c) => `
        <div class="course-card">
          <img
            src="${c.image || "img/nodejs.png"}"
            alt="${c.title}"
            class="course-img"
            onerror="this.src='img/logo.webp'"
          />
          <div class="course-body">
            <h3>${c.title}</h3>
            <p>${c.description || ""}</p>
            <small>Yozilgan sana: ${new Date(c.enrolled_at).toLocaleDateString()}</small>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    myList.innerHTML = `<p>${err.message}</p>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadCourses();
  loadMyCourses();
});