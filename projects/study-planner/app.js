"use strict";

const TASKS_KEY = "studyspace-tasks-v1";
const THEME_KEY = "studyspace-theme-v1";
const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const emptyTitle = document.getElementById("emptyTitle");
const emptyDescription = document.getElementById("emptyDescription");
const searchInput = document.getElementById("searchInput");
const themeToggle = document.getElementById("themeToggle");
const toast = document.getElementById("toast");
const saveMessage = document.getElementById("saveMessage");
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));

const icons = {
  check: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/></svg>',
  sun: '<svg class="theme-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>',
  moon: '<svg class="theme-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"/></svg>'
};

let activeFilter = "all";
let tasks = loadTasks();
let toastTimer;

function safeStorageGet(key) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function dateFromString(value) {
  return new Date(value + "T00:00:00");
}

function loadTasks() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(TASKS_KEY) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((task) => task && typeof task.id === "string" && typeof task.title === "string" && typeof task.dueDate === "string")
      .map((task) => ({
        id: task.id,
        title: task.title.slice(0, 100),
        course: typeof task.course === "string" ? task.course.slice(0, 40) : "",
        dueDate: task.dueDate,
        priority: ["low", "normal", "high"].includes(task.priority) ? task.priority : "normal",
        completed: Boolean(task.completed),
        createdAt: Number(task.createdAt) || Date.now()
      }));
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    saveMessage.textContent = "Saved on this device";
    document.getElementById("saveStatus").classList.remove("save-error");
  } catch {
    saveMessage.textContent = "Browser storage is unavailable";
    document.getElementById("saveStatus").classList.add("save-error");
  }
}

function escapeHTML(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function formatDate(value, options) {
  return new Intl.DateTimeFormat(undefined, options).format(dateFromString(value));
}

function dueStatus(task) {
  const today = localDateString(new Date());
  if (task.completed) return "complete";
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  return "upcoming";
}

function dueSoon(task) {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const todayString = localDateString(today);
  return !task.completed && task.dueDate >= todayString && task.dueDate <= localDateString(end);
}

function renderTask(task) {
  const safeId = escapeHTML(task.id);
  const safeTitle = escapeHTML(task.title);
  const safeCourse = escapeHTML(task.course);
  const status = dueStatus(task);
  const dueClass = status === "overdue" ? " is-overdue" : status === "today" ? " is-today" : "";
  const dueLabel = status === "overdue" ? "Overdue · " : status === "today" ? "Due today · " : "Due · ";
  const dueDate = formatDate(task.dueDate, { weekday: "short", month: "short", day: "numeric" });
  const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
  const courseMarkup = safeCourse ? '<span class="course-pill">' + safeCourse + '</span>' : "";
  const completeClass = task.completed ? " is-complete" : "";
  const checked = task.completed ? " checked" : "";

  return '<article class="task-item' + completeClass + '" data-task-id="' + safeId + '">' +
    '<label class="task-check"><input type="checkbox" data-action="toggle" data-id="' + safeId + '" aria-label="Mark ' + safeTitle + ' complete"' + checked + '><span class="checkmark">' + icons.check + '</span></label>' +
    '<div class="task-content"><div class="task-title-line"><h3 class="task-title">' + safeTitle + '</h3><span class="priority-tag priority-' + task.priority + '">' + priorityLabel + '</span></div>' +
    '<div class="task-meta">' + courseMarkup + '<span class="due-meta' + dueClass + '">' + icons.calendar + '<time datetime="' + escapeHTML(task.dueDate) + '">' + dueLabel + dueDate + '</time></span></div></div>' +
    '<button class="icon-button delete-button" type="button" data-action="delete" data-id="' + safeId + '" aria-label="Delete ' + safeTitle + '">' + icons.trash + '</button>' +
    '</article>';
}

function updateStats() {
  const complete = tasks.filter((task) => task.completed).length;
  const open = tasks.length - complete;
  const soon = tasks.filter(dueSoon).length;
  const percent = tasks.length ? Math.round((complete / tasks.length) * 100) : 0;

  document.getElementById("openCount").textContent = String(open);
  document.getElementById("completedCount").textContent = String(complete);
  document.getElementById("dueSoonCount").textContent = String(soon);
  document.getElementById("allCount").textContent = String(tasks.length);
  document.getElementById("openFilterCount").textContent = String(open);
  document.getElementById("doneFilterCount").textContent = String(complete);
  document.getElementById("progressValue").textContent = percent + "%";
  document.getElementById("progressTrack").setAttribute("aria-valuenow", String(percent));
  document.getElementById("progressFill").style.width = percent + "%";
  document.getElementById("progressMessage").textContent = tasks.length ? (percent === 100 ? "Everything is complete" : "Keep your pace steady") : "Start with one task";
  document.getElementById("progressCaption").textContent = tasks.length ? complete + " of " + tasks.length + " tasks completed" : "Add a study task to see your progress here.";
}

function render() {
  updateStats();
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visible = tasks.filter((task) => {
    const matchesFilter = activeFilter === "all" || (activeFilter === "open" && !task.completed) || (activeFilter === "done" && task.completed);
    const matchesSearch = !query || (task.title + " " + task.course).toLocaleLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  }).sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate) || a.createdAt - b.createdAt);

  taskList.innerHTML = visible.map(renderTask).join("");
  const isEmpty = visible.length === 0;
  emptyState.hidden = !isEmpty;
  if (isEmpty && tasks.length === 0) {
    emptyTitle.textContent = "Your plan starts here";
    emptyDescription.textContent = "Add a study task above to give your next study session a clear focus.";
  } else if (isEmpty) {
    emptyTitle.textContent = query ? "No matching tasks" : "Nothing in this view";
    emptyDescription.textContent = query ? "Try a different search term." : "Switch filters or add a new task to keep going.";
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function setTheme(theme, persist) {
  const nextTheme = theme === "light" ? "light" : "dark";
  document.body.dataset.theme = nextTheme;
  themeToggle.innerHTML = nextTheme === "dark" ? icons.sun : icons.moon;
  themeToggle.setAttribute("aria-label", nextTheme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  if (persist) {
    try { window.localStorage.setItem(THEME_KEY, nextTheme); } catch { /* Theme still works for this page view. */ }
  }
}

document.getElementById("todayDate").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
document.getElementById("taskDue").value = localDateString(new Date());
setTheme(safeStorageGet(THEME_KEY) || "light", false);

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!taskForm.reportValidity()) return;
  const formData = new FormData(taskForm);
  const title = String(formData.get("title") || "").trim();
  const dueDate = String(formData.get("dueDate") || "");
  if (!title || !dueDate) return;
  const id = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  tasks.push({
    id,
    title,
    course: String(formData.get("course") || "").trim(),
    dueDate,
    priority: String(formData.get("priority") || "normal"),
    completed: false,
    createdAt: Date.now()
  });
  saveTasks();
  taskForm.reset();
  document.getElementById("taskDue").value = localDateString(new Date());
  document.getElementById("taskPriority").value = "normal";
  searchInput.value = "";
  activeFilter = "all";
  filterButtons.forEach((button) => {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  render();
  document.getElementById("taskTitle").focus();
  showToast("Task added to your study plan.");
});

taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest('input[data-action="toggle"]');
  if (!checkbox) return;
  const task = tasks.find((item) => item.id === checkbox.dataset.id);
  if (!task) return;
  task.completed = checkbox.checked;
  saveTasks();
  render();
  showToast(task.completed ? "Nice work — task completed." : "Task moved back to open.");
});

taskList.addEventListener("click", (event) => {
  const button = event.target.closest('button[data-action="delete"]');
  if (!button) return;
  const task = tasks.find((item) => item.id === button.dataset.id);
  tasks = tasks.filter((item) => item.id !== button.dataset.id);
  saveTasks();
  render();
  showToast(task ? "Removed “" + task.title + "” from your plan." : "Task removed.");
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("is-active", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    render();
  });
});

searchInput.addEventListener("input", render);
themeToggle.addEventListener("click", () => setTheme(document.body.dataset.theme === "dark" ? "light" : "dark", true));

render();
