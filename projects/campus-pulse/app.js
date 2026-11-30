const form = document.getElementById("campusSurvey");
const nameField = document.getElementById("studentName");
const emailField = document.getElementById("studentEmail");
const hoursField = document.getElementById("weeklyHours");
const spotField = document.getElementById("studySpot");
const progressCount = document.getElementById("progressCount");
const progressFill = document.getElementById("progressFill");
const progressTrack = document.getElementById("progressTrack");
const progressMessage = document.getElementById("progressMessage");
const successPanel = document.getElementById("successPanel");
const successSummary = document.getElementById("successSummary");
const anotherResponse = document.getElementById("anotherResponse");

function updateProgress() {
  const checks = [
    nameField.value.trim().length > 0,
    emailField.value.trim().length > 0 && emailField.validity.valid,
    hoursField.value !== "" && hoursField.validity.valid,
    spotField.value !== "",
    Boolean(form.querySelector('input[name="routine"]:checked'))
  ];
  const completed = checks.filter(Boolean).length;
  const percent = Math.round((completed / checks.length) * 100);

  progressCount.textContent = completed + " / " + checks.length;
  progressFill.style.width = percent + "%";
  progressTrack.setAttribute("aria-valuenow", String(completed));

  if (completed === checks.length) {
    progressMessage.textContent = "You’re ready to share.";
  } else if (completed === 0) {
    progressMessage.textContent = "Start anywhere in the form.";
  } else {
    progressMessage.textContent = "You’re " + percent + "% through the essentials.";
  }
}

form.addEventListener("input", updateProgress);
form.addEventListener("change", updateProgress);
form.addEventListener("reset", function () {
  window.requestAnimationFrame(updateProgress);
});

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const data = new FormData(form);
  const firstName = String(data.get("studentName") || "friend").trim().split(/\s+/)[0];
  const routine = form.querySelector('input[name="routine"]:checked');
  const routineLabels = {
    steady: "a steady rhythm",
    stretched: "a full plate",
    "finding-it": "a routine still taking shape"
  };
  const placeLabels = {
    library: "the campus library",
    home: "home",
    "shared-space": "a shared campus space",
    "it-depends": "different places on different days"
  };

  document.getElementById("thanksName").textContent = firstName || "friend";
  successSummary.textContent =
    "You study about " + data.get("weeklyHours") + " hours a week, focus best at " +
    placeLabels[data.get("studySpot")] + ", and described your routine as " +
    routineLabels[routine.value] + ". Thanks for sharing a little of your week.";

  form.hidden = true;
  successPanel.hidden = false;
  successPanel.focus();
});

anotherResponse.addEventListener("click", function () {
  successPanel.hidden = true;
  form.hidden = false;
  form.reset();
  updateProgress();
  nameField.focus();
});

updateProgress();
