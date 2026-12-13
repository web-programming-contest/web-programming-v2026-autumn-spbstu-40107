import {
  Course,
  delay,
  groupCoursesByStudentCount,
  getUniqueStudents,
  findCoursesByStudent,
  groupStudentsByCourse,
  findLargestCourses,
} from './model.js';

function saveCourses() {
  localStorage.setItem('lab4Courses', JSON.stringify(courses));
}

function loadCourses() {
  const data = localStorage.getItem('lab4Courses');

  if (data) {
    return JSON.parse(data).map(
      (course) => new Course(course.courseId, course.title, course.students),
    );
  }

  return [
    new Course(1, 'Java', [
      {id: 1, name: 'Иван'},
      {id: 2, name: 'Александр'},
    ]),

    new Course(2, 'JavaScript', [{id: 1, name: 'Иван'}]),

    new Course(3, 'Python', [
      {id: 3, name: 'Дмитрий'},
      {id: 4, name: 'Андрей'},
      {id: 1, name: 'Иван'},
    ]),
  ];
}

let courses = loadCourses();
let viewMode = 'all';
let searchId = null;
let busy = false;

async function addCourse(id, title) {
  await delay();

  if (courses.some((course) => course.courseId === id)) {
    throw new Error('Курс с таким ID уже существует');
  }

  courses.push(new Course(id, title));
}

async function removeCourse(id) {
  await delay();

  courses = courses.filter((course) => course.courseId !== id);
}

async function runOperation(operation) {
  if (busy) {
    return;
  }

  busy = true;

  document.querySelectorAll('button').forEach((button) => {
    button.disabled = true;
  });

  try {
    await operation();
    saveCourses();
    renderCourses();
  } catch (error) {
    alert(error.message);
  } finally {
    busy = false;

    document.querySelectorAll('button').forEach((button) => {
      button.disabled = false;
    });
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderCourseCard(course) {
  let studentsHtml = '';

  for (const student of course.students) {
    studentsHtml += `
            <div class="student">
                <span>
                    ${student.id}. ${escapeHtml(student.name)}
                </span>

                <button class="delete"
                    type="button" data-action="delete-student"
                    data-course-id="${course.courseId}" data-student-id="${student.id}">
                    Удалить студента
                </button>
            </div>
        `;
  }

  return `
        <div class="course" data-testid="entity-card">
            <h2>${escapeHtml(course.title)}</h2>

            <p>ID курса: ${course.courseId}</p>

            <p>Количество студентов: ${course.studentCount}</p>

            ${studentsHtml || '<p>Нет студентов</p>'}

            <br>

            <button class="delete"
                type="button" data-testid="delete-entity"
                data-action="delete-course" data-course-id="${course.courseId}">
                Удалить курс
            </button>
        </div>
    `;
}

function renderCourses() {
  const container = document.getElementById('courses');
  const select = document.getElementById('courseSelect');
  const title = document.getElementById('listTitle');

  const selectedCourse = select.value;

  container.innerHTML = '';
  select.innerHTML = '';

  for (const course of courses) {
    select.add(new Option(course.title, course.courseId));
  }

  if (courses.some((c) => String(c.courseId) === selectedCourse)) {
    select.value = selectedCourse;
  }

  let displayedCourses = courses;

  if (viewMode === 'all') {
    title.textContent = 'Список курсов';
  }

  if (viewMode === 'grouped') {
    title.textContent = 'Курсы по количеству студентов';

    const groups = groupCoursesByStudentCount(courses);

    const counts = Object.keys(groups).sort((a, b) => b - a);

    for (const count of counts) {
      container.innerHTML += `
                <h3 class="group-title">
                    Количество студентов: ${count}
                </h3>
            `;

      for (const course of groups[count]) {
        container.innerHTML += renderCourseCard(course);
      }
    }

    if (counts.length === 0) {
      container.textContent = 'Курсы отсутствуют';
    }

    return;
  }

  if (viewMode === 'search') {
    title.textContent = `Курсы студента с ID ${searchId}`;

    displayedCourses = findCoursesByStudent(courses, searchId);
  }

  if (viewMode === 'max') {
    title.textContent = 'Самые популярные курсы';

    displayedCourses = findLargestCourses(courses);
  }

  if (viewMode === 'unique') {
    title.textContent = 'Уникальные студенты';

    const students = getUniqueStudents(courses);

    container.innerHTML = `
            <p>Всего уникальных студентов: ${students.length}</p>
        `;

    for (const student of students) {
      container.innerHTML += `
                <div class="course">
                    ID: ${student.id} —
                    ${escapeHtml(student.name)}
                </div>
            `;
    }

    return;
  }

  if (viewMode === 'students') {
    title.textContent = 'Студенты по курсам';

    const groups = groupStudentsByCourse(courses);

    for (const course of courses) {
      let html = `
                <div class="course">
                    <h2>${escapeHtml(course.title)}</h2>
                    <p>Количество студентов: ${course.studentCount}</p>
            `;

      for (const student of groups[course.courseId]) {
        html += `
                    <p>${student.id}. ${escapeHtml(student.name)}</p>
                `;
      }

      html += '</div>';

      container.innerHTML += html;
    }

    if (courses.length === 0) {
      container.textContent = 'Курсы отсутствуют';
    }

    return;
  }

  for (const course of displayedCourses) {
    container.innerHTML += renderCourseCard(course);
  }

  if (displayedCourses.length === 0) {
    container.textContent = 'Курсы не найдены';
  }
}

function changeView(mode) {
  viewMode = mode;
  renderCourses();
}

function deleteStudent(courseId, studentId) {
  const course = courses.find((c) => c.courseId === courseId);

  if (course) {
    runOperation(() => course.removeStudent(studentId));
  }
}

document.getElementById('courseForm').onsubmit = function (event) {
  event.preventDefault();

  const id = Number(document.getElementById('courseId').value);
  const title = document.getElementById('courseTitle').value.trim();

  if (!title) {
    alert('Введите название курса');
    return;
  }

  runOperation(async () => {
    await addCourse(id, title);
    this.reset();
  });
};

document.getElementById('studentForm').onsubmit = function (event) {
  event.preventDefault();

  const courseId = Number(document.getElementById('courseSelect').value);
  const id = Number(document.getElementById('studentId').value);
  const name = document.getElementById('studentName').value.trim();

  const course = courses.find((c) => c.courseId === courseId);

  if (!course || !name) {
    alert('Выберите курс и введите имя студента');
    return;
  }

  runOperation(async () => {
    const existingStudent = getUniqueStudents(courses).find(
      (student) => student.id === id,
    );

    if (existingStudent && existingStudent.name !== name) {
      throw new Error('Этот ID уже принадлежит другому студенту');
    }

    await course.addStudent({id, name});

    this.reset();
  });
};

document.getElementById('searchForm').onsubmit = function (event) {
  event.preventDefault();

  searchId = Number(document.getElementById('searchId').value);

  viewMode = 'search';

  renderCourses();
};

renderCourses();

document.querySelector('.controls').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-view]');
  if (button && !busy) {
    changeView(button.dataset.view);
  }
});

document.getElementById('courses').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || busy) {
    return;
  }
  const courseId = Number(button.dataset.courseId);
  if (button.dataset.action === 'delete-course') {
    runOperation(() => removeCourse(courseId));
  } else {
    deleteStudent(courseId, Number(button.dataset.studentId));
  }
});
