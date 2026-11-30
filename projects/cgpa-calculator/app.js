"use strict";

const gradePoints = {
  "A+": 4.00,
  "A": 3.75,
  "A-": 3.50,
  "B+": 3.25,
  "B": 3.00,
  "B-": 2.75,
  "C+": 2.50,
  "C": 2.25,
  "D": 2.00,
  "F": 0.00,
  "AB": 0.00,
  "I": null,
  "W": null,
  "S": null
};
const excludedGrades = new Set(["I", "W", "S"]);
const courseList = document.getElementById("courseList");
const emptyState = document.getElementById("emptyState");
const resultValue = document.getElementById("resultValue");
const resultMessage = document.getElementById("resultMessage");
let nextCourseId = 1;

function escapeHTML(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function courseRowMarkup(id) {
  const gradeOptions = [
    ["A+", "A+ · 4.00"], ["A", "A · 3.75"], ["A-", "A− · 3.50"],
    ["B+", "B+ · 3.25"], ["B", "B · 3.00"], ["B-", "B− · 2.75"],
    ["C+", "C+ · 2.50"], ["C", "C · 2.25"], ["D", "D · 2.00"],
    ["F", "F · 0.00"], ["AB", "AB · 0.00"],
    ["I", "I · Excluded"], ["W", "W · Excluded"], ["S", "S · Excluded"]
  ];
  const options = gradeOptions.map(([value, label]) => '<option value="' + value + '">' + label + '</option>').join("");
  return '<div class="course-row" data-course-id="' + id + '">' +
    '<div class="course-field course-name-field"><label for="courseName' + id + '">Course <span class="optional">optional</span></label><input id="courseName' + id + '" type="text" maxlength="60" placeholder="e.g. Data Structures" autocomplete="off" aria-label="Course name, optional"></div>' +
    '<div class="course-field course-credit-field"><label for="courseCredits' + id + '">Credits</label><input id="courseCredits' + id + '" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="3.00" aria-label="Course credits" required></div>' +
    '<div class="course-field grade-field"><label for="courseGrade' + id + '">Final grade</label><select id="courseGrade' + id + '" aria-label="Course final grade" required><option value="">Choose grade</option>' + options + '</select><span class="grade-points" id="gradePoints' + id + '">Points per credit: —</span></div>' +
    '<button class="icon-button remove-course" type="button" data-remove-course aria-label="Remove course row"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/></svg></button>' +
    '</div>';
}

function addCourse() {
  const id = nextCourseId++;
  courseList.insertAdjacentHTML("beforeend", courseRowMarkup(id));
  emptyState.hidden = true;
  updateCalculation();
  document.getElementById("courseName" + id).focus();
}

function updateGradeLabels() {
  courseList.querySelectorAll(".course-row").forEach((row) => {
    const select = row.querySelector("select");
    const output = row.querySelector(".grade-points");
    const value = select.value;
    output.classList.toggle("is-excluded", excludedGrades.has(value));
    if (!value) output.textContent = "Points per credit: —";
    else if (excludedGrades.has(value)) output.textContent = "Excluded from GPA";
    else output.textContent = "Points per credit: " + gradePoints[value].toFixed(2);
  });
}

function setMetric(id, value) {
  document.getElementById(id).textContent = value;
}

function updateCalculation() {
  const rows = Array.from(courseList.querySelectorAll(".course-row"));
  emptyState.hidden = rows.length > 0;
  updateGradeLabels();
  setMetric("countedCourses", rows.length ? "—" : "0");
  setMetric("gpaCredits", rows.length ? "—" : "0.00");
  setMetric("excludedCourses", rows.length ? "—" : "0");
  document.getElementById("resultMeter").setAttribute("aria-valuenow", "0");
  document.getElementById("resultFill").style.width = "0%";

  if (rows.length === 0) {
    resultValue.textContent = "—";
    resultMessage.textContent = "Add course details to calculate an estimate.";
    return;
  }

  const entries = rows.map((row) => {
    const creditsInput = row.querySelector('input[type="number"]');
    const grade = row.querySelector("select").value;
    const credits = creditsInput.value === "" ? null : Number(creditsInput.value);
    const validCredits = credits !== null && Number.isFinite(credits) && credits > 0;
    creditsInput.classList.toggle("is-invalid", creditsInput.value !== "" && !validCredits);
    return { grade, credits, validCredits };
  });
  const incomplete = entries.some((entry) => !entry.validCredits || !entry.grade);
  if (incomplete) {
    resultValue.textContent = "—";
    resultMessage.textContent = "Enter a positive credit value and select a grade for every course.";
    return;
  }

  const excluded = entries.filter((entry) => excludedGrades.has(entry.grade)).length;
  const counted = entries.filter((entry) => !excludedGrades.has(entry.grade));
  const creditsAttempted = counted.reduce((sum, entry) => sum + entry.credits, 0);
  const weightedPoints = counted.reduce((sum, entry) => sum + gradePoints[entry.grade] * entry.credits, 0);
  setMetric("countedCourses", String(counted.length));
  setMetric("gpaCredits", creditsAttempted.toFixed(2));
  setMetric("excludedCourses", String(excluded));

  if (creditsAttempted === 0) {
    resultValue.textContent = "—";
    resultMessage.textContent = "I, W, and S grades are excluded. Add a GPA-counted course to calculate an estimate.";
    return;
  }

  const cgpa = weightedPoints / creditsAttempted;
  resultValue.textContent = cgpa.toFixed(2);
  document.getElementById("resultMeter").setAttribute("aria-valuenow", cgpa.toFixed(2));
  document.getElementById("resultFill").style.width = Math.min(100, Math.max(0, (cgpa / 4) * 100)) + "%";
  resultMessage.textContent = weightedPoints.toFixed(2) + " weighted grade points across " + creditsAttempted.toFixed(2) + " GPA credits.";
}

document.querySelectorAll("[data-add-course]").forEach((button) => button.addEventListener("click", addCourse));
courseList.addEventListener("input", updateCalculation);
courseList.addEventListener("change", updateCalculation);
courseList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-course]");
  if (!button) return;
  button.closest(".course-row").remove();
  updateCalculation();
});

const themeToggle = document.getElementById("themeToggle");
function setTheme(theme) {
  const nextTheme = theme === "light" ? "light" : "dark";
  document.body.dataset.theme = nextTheme;
  themeToggle.setAttribute("aria-label", nextTheme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  themeToggle.innerHTML = nextTheme === "dark"
    ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"/></svg>';
  try { window.localStorage.setItem("pointwise-theme-v1", nextTheme); } catch { /* Theme still works for this page view. */ }
}
let savedTheme = "dark";
try { savedTheme = window.localStorage.getItem("pointwise-theme-v1") || "light"; } catch { /* Use the default theme. */ }
setTheme(savedTheme);
themeToggle.addEventListener("click", () => setTheme(document.body.dataset.theme === "dark" ? "light" : "dark"));
