const DRAFT_KEY = 'cadence-draft-v1';
const THEME_KEY = 'cadence-theme-v1';
const fillerPhrases = ['um', 'uh', 'er', 'basically', 'actually', 'you know', 'I mean', 'মানে', 'আসলে'];
const sampleDraft = `Good morning everyone. Today, I want to talk about the small habits that help us learn with more confidence. When a new idea feels difficult, it can be tempting to wait until we feel completely ready. But progress usually begins with one curious question, one page of notes, or one conversation with a friend. We do not need to know everything before we start. We need a little patience, a clear next step, and the courage to keep going when the first attempt is not perfect. Thank you for listening.`;

const byId = (id) => document.getElementById(id);
let isExampleDraft = false;
let saveTimer;
let timerInterval;
let elapsedBeforeStart = 0;
let startedAt = 0;

function readDraft() {
  try {
    const value = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    return value && typeof value.text === 'string' ? { text: value.text.slice(0, 12000), sample: value.sample === true } : { text: '', sample: false };
  } catch {
    return { text: '', sample: false };
  }
}

function saveDraft() {
  const status = byId('draftStatus');
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ text: byId('draftEditor').value, sample: isExampleDraft }));
    status.textContent = isExampleDraft ? 'EXAMPLE DRAFT · edit it freely' : 'Saved in this browser';
  } catch {
    status.textContent = 'This draft will stay until you close this tab';
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  byId('draftStatus').textContent = 'Saving…';
  saveTimer = setTimeout(saveDraft, 240);
}

function countWords(text) {
  const trimmed = text.trim();
  return trimmed ? (trimmed.match(/\S+/g) || []).length : 0;
}

function countPhrase(text, phrase) {
  const words = phrase.split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  const matcher = new RegExp(`(^|[^\\p{L}\\p{N}_])(?:${words})(?=$|[^\\p{L}\\p{N}_])`, 'giu');
  return [...text.matchAll(matcher)].length;
}

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function renderFillerBreakdown(text) {
  const container = byId('fillerBreakdown');
  container.replaceChildren();
  const found = fillerPhrases.map((phrase) => ({ phrase, count: countPhrase(text, phrase) })).filter((entry) => entry.count > 0);
  const total = found.reduce((sum, entry) => sum + entry.count, 0);
  byId('fillerTotal').textContent = String(total);

  if (!text.trim()) {
    const empty = document.createElement('span');
    empty.className = 'filler-empty';
    empty.textContent = 'Add a draft to scan for common filler phrases.';
    container.append(empty);
    return;
  }
  if (!found.length) {
    const clear = document.createElement('span');
    clear.className = 'filler-empty filler-clear';
    clear.textContent = 'No common filler phrases found in this draft.';
    container.append(clear);
    return;
  }
  found.forEach(({ phrase, count }) => {
    const chip = document.createElement('span');
    chip.className = 'filler-chip';
    const label = document.createElement('span');
    label.textContent = phrase;
    const amount = document.createElement('b');
    amount.textContent = String(count);
    chip.append(label, amount);
    container.append(chip);
  });
}

function renderDraft() {
  const text = byId('draftEditor').value;
  const words = countWords(text);
  const pace = Number(byId('paceRange').value);
  byId('wordCount').textContent = new Intl.NumberFormat('en').format(words);
  byId('estimatedTime').textContent = formatTime(words ? Math.round((words / pace) * 60) : 0);
  byId('paceValue').textContent = String(pace);
  renderFillerBreakdown(text);
}

function setTheme(theme) {
  const dark = theme !== 'light';
  document.body.dataset.theme = dark ? 'dark' : 'light';
  byId('themeToggle').setAttribute('aria-pressed', String(dark));
  byId('themeToggle').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  byId('themeToggle').innerHTML = dark
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.1A8.5 8.5 0 0 1 9.9 3.5 8.5 8.5 0 1 0 20.5 14.1Z"></path></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>';
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* Keep the chosen theme for this page view. */ }
}

function currentElapsed() {
  return elapsedBeforeStart + (timerInterval ? performance.now() - startedAt : 0);
}

function renderTimer() {
  const elapsedSeconds = Math.floor(currentElapsed() / 1000);
  const targetSeconds = Number(byId('targetSelect').value) * 60;
  const percent = targetSeconds > 0 ? Math.min(100, (elapsedSeconds / targetSeconds) * 100) : 0;
  byId('timerDisplay').textContent = formatTime(elapsedSeconds);
  byId('timerTarget').textContent = formatTime(targetSeconds);
  const progress = byId('timerProgress');
  progress.style.setProperty('--progress', `${percent}%`);
  progress.querySelector('span').style.width = `${percent}%`;
  progress.setAttribute('aria-valuemax', String(targetSeconds));
  progress.setAttribute('aria-valuenow', String(elapsedSeconds));
  progress.classList.toggle('target-passed', elapsedSeconds >= targetSeconds && elapsedSeconds > 0);

  if (elapsedSeconds >= targetSeconds && elapsedSeconds > 0) {
    byId('timerStatus').textContent = 'You reached your target. Keep going if you’d like.';
  } else if (!timerInterval && elapsedSeconds === 0) {
    byId('timerStatus').textContent = 'Take one breath. Start when you’re ready.';
  }
}

function updateTimerButtons() {
  const running = Boolean(timerInterval);
  byId('startButton').disabled = running;
  byId('startButton').innerHTML = `<span class="play-icon" aria-hidden="true">▶</span> ${elapsedBeforeStart > 0 ? 'Resume rehearsal' : 'Start rehearsal'}`;
  byId('pauseButton').disabled = !running;
  byId('resetButton').disabled = !running && elapsedBeforeStart === 0;
}

function startTimer() {
  if (timerInterval) return;
  startedAt = performance.now();
  timerInterval = window.setInterval(renderTimer, 200);
  byId('timerStatus').textContent = 'You’re on. Take your time.';
  updateTimerButtons();
  renderTimer();
}

function pauseTimer() {
  if (!timerInterval) return;
  elapsedBeforeStart = currentElapsed();
  clearInterval(timerInterval);
  timerInterval = undefined;
  byId('timerStatus').textContent = 'Paused. Pick up whenever you’re ready.';
  updateTimerButtons();
  renderTimer();
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = undefined;
  elapsedBeforeStart = 0;
  startedAt = 0;
  byId('timerStatus').textContent = 'Reset. Take one breath and begin again.';
  updateTimerButtons();
  renderTimer();
}

function loadSample() {
  if (byId('draftEditor').value.trim() && !isExampleDraft && !window.confirm('Replace the current draft with the sample?')) return;
  byId('draftEditor').value = sampleDraft;
  isExampleDraft = true;
  renderDraft();
  saveDraft();
  byId('draftEditor').focus();
}

function clearDraft() {
  if (byId('draftEditor').value.trim() && !window.confirm('Clear this draft from this browser?')) return;
  byId('draftEditor').value = '';
  isExampleDraft = false;
  renderDraft();
  clearTimeout(saveTimer);
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* The draft is still cleared in this page view. */ }
  byId('draftStatus').textContent = 'Ready for a fresh page';
  byId('draftEditor').focus();
}

function start() {
  const saved = readDraft();
  byId('draftEditor').value = saved.text;
  isExampleDraft = saved.sample;
  byId('draftStatus').textContent = isExampleDraft ? 'EXAMPLE DRAFT · edit it freely' : 'Saved in this browser';
  renderDraft();
  renderTimer();
  updateTimerButtons();

  let savedTheme = 'dark';
  try { savedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch { /* Keep the default dark theme. */ }
  setTheme(savedTheme);

  byId('draftEditor').addEventListener('input', () => {
    isExampleDraft = false;
    renderDraft();
    scheduleSave();
  });
  byId('paceRange').addEventListener('input', renderDraft);
  byId('targetSelect').addEventListener('change', () => {
    renderTimer();
    if (timerInterval) byId('timerStatus').textContent = 'Target updated. Keep finding your rhythm.';
  });
  byId('themeToggle').addEventListener('click', () => setTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark'));
  byId('sampleButton').addEventListener('click', loadSample);
  byId('clearButton').addEventListener('click', clearDraft);
  byId('startButton').addEventListener('click', startTimer);
  byId('pauseButton').addEventListener('click', pauseTimer);
  byId('resetButton').addEventListener('click', resetTimer);
}

start();
