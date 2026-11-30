const STORAGE_KEY = 'poysha-monthly-ledger-v1';
const THEME_KEY = 'poysha-theme-v1';

const categories = [
  { id: 'food', name: 'Food & tea', detail: 'Meals, snacks, little treats', mark: 'FO', tone: 'food' },
  { id: 'transport', name: 'Getting around', detail: 'Bus, rickshaw, rides', mark: 'GO', tone: 'transport' },
  { id: 'study', name: 'Study things', detail: 'Books, print, supplies', mark: 'ST', tone: 'study' },
  { id: 'mobile', name: 'Phone & data', detail: 'Mobile, internet, top-ups', mark: 'PH', tone: 'mobile' },
  { id: 'personal', name: 'Personal', detail: 'The things that are just yours', mark: 'ME', tone: 'personal' },
  { id: 'other', name: 'Other bits', detail: 'Anything that needs a home', mark: '＋', tone: 'other' }
];

const byId = (id) => document.getElementById(id);
const money = (amount) => `৳${new Intl.NumberFormat('en-BD', { maximumFractionDigits: 2 }).format(amount || 0)}`;
const categoryFor = (id) => categories.find((category) => category.id === id) || categories[categories.length - 1];
const makeMonthKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const daysInMonth = (key) => {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month, 0).getDate();
};
const dateForMonth = (key) => new Date(`${key}-01T12:00:00`);

let monthKey = makeMonthKey();
let monthStore = readMonthStore();
let monthState = normalizeMonth(monthStore[monthKey]);
let toastTimeout;

function freshMonth() {
  return {
    budget: 0,
    limits: Object.fromEntries(categories.map((category) => [category.id, 0])),
    expenses: []
  };
}

function readMonthStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeMonth(saved) {
  const clean = freshMonth();
  if (!saved || typeof saved !== 'object') return clean;
  clean.budget = Number.isFinite(Number(saved.budget)) ? Math.max(0, Number(saved.budget)) : 0;
  categories.forEach((category) => {
    const value = Number(saved.limits?.[category.id]);
    clean.limits[category.id] = Number.isFinite(value) ? Math.max(0, value) : 0;
  });
  clean.expenses = Array.isArray(saved.expenses) ? saved.expenses.filter((expense) => {
    return expense && typeof expense.title === 'string' && Number.isFinite(Number(expense.amount)) && Number(expense.amount) > 0 && categories.some((category) => category.id === expense.category) && typeof expense.date === 'string' && expense.date.startsWith(`${monthKey.slice(0, 4)}-${monthKey.slice(5, 7)}-`);
  }).map((expense) => ({
    id: String(expense.id || makeId()),
    title: expense.title.slice(0, 48),
    amount: Number(expense.amount),
    category: expense.category,
    date: expense.date,
    createdAt: Number(expense.createdAt) || 0
  })) : [];
  return clean;
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveMonth() {
  monthStore[monthKey] = monthState;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(monthStore));
    return true;
  } catch {
    showToast('This browser could not save the update. Check its storage settings.');
    return false;
  }
}

function formatMonth(key) {
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(dateForMonth(key));
}

function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2500);
}

function setTheme(theme) {
  const dark = theme === 'dark';
  document.body.dataset.theme = dark ? 'dark' : 'light';
  const button = byId('themeToggle');
  button.setAttribute('aria-pressed', String(dark));
  button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  button.innerHTML = dark
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.1A8.5 8.5 0 0 1 9.9 3.5 8.5 8.5 0 1 0 20.5 14.1Z"></path></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>';
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* Theme still works for this page view. */ }
}

function initCategoryChoices() {
  categories.forEach((category) => {
    const option = document.createElement('option');
    option.value = category.id;
    option.textContent = category.name;
    byId('expenseCategory').append(option);

    const filterOption = document.createElement('option');
    filterOption.value = category.id;
    filterOption.textContent = category.name;
    byId('categoryFilter').append(filterOption);

    const field = document.createElement('label');
    field.className = 'budget-category-field';
    field.innerHTML = `<span class="field-label">${category.name}</span><span class="budget-category-input"><span aria-hidden="true">৳</span><input id="limit-${category.id}" type="number" min="0" step="1" inputmode="decimal" placeholder="0" aria-label="${category.name} monthly limit"></span>`;
    byId('budgetCategoryFields').append(field);
  });
}

function renderCategoryRows(spentByCategory) {
  const list = byId('categoryRows');
  list.replaceChildren();
  categories.forEach((category) => {
    const spent = spentByCategory[category.id] || 0;
    const limit = monthState.limits[category.id] || 0;
    const percent = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
    const row = document.createElement('div');
    row.className = `category-row tone-${category.tone}`;

    const top = document.createElement('div');
    top.className = 'category-row-top';
    const nameWrap = document.createElement('div');
    nameWrap.className = 'category-name-wrap';
    const mark = document.createElement('span');
    mark.className = `category-mark tone-${category.tone}`;
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = category.mark;
    const titleWrap = document.createElement('span');
    const title = document.createElement('span');
    title.className = 'category-title';
    title.textContent = category.name;
    const subtitle = document.createElement('span');
    subtitle.className = 'category-subtitle';
    subtitle.textContent = category.detail;
    titleWrap.append(title, subtitle);
    nameWrap.append(mark, titleWrap);
    const totals = document.createElement('span');
    totals.className = 'category-totals';
    totals.append(document.createTextNode(money(spent)));
    const limitHint = document.createElement('small');
    limitHint.textContent = limit > 0 ? `of ${money(limit)}` : 'no limit set';
    totals.append(limitHint);
    top.append(nameWrap, totals);

    const track = document.createElement('div');
    track.className = 'category-track';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', `${category.name} spending against its limit`);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(limit || 0));
    track.setAttribute('aria-valuenow', String(spent));
    const fill = document.createElement('span');
    fill.className = `category-fill${limit > 0 && spent > limit ? ' over-limit' : ''}`;
    fill.style.width = `${percent}%`;
    track.append(fill);
    row.append(top, track);
    list.append(row);
  });
}

function renderExpenses() {
  const list = byId('expenseList');
  list.replaceChildren();
  const filter = byId('categoryFilter').value;
  const shown = [...monthState.expenses]
    .filter((expense) => filter === 'all' || expense.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  shown.forEach((expense) => {
    const category = categoryFor(expense.category);
    const row = document.createElement('div');
    row.className = `expense-entry tone-${category.tone}`;
    const main = document.createElement('div');
    main.className = 'expense-entry-main';
    const mark = document.createElement('span');
    mark.className = `category-mark tone-${category.tone}`;
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = category.mark;
    const copy = document.createElement('span');
    copy.className = 'expense-entry-copy';
    const title = document.createElement('span');
    title.className = 'expense-entry-title';
    title.textContent = expense.title;
    const meta = document.createElement('span');
    meta.className = 'expense-entry-meta';
    meta.textContent = `${category.name} · ${new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${expense.date}T12:00:00`))}`;
    copy.append(title, meta);
    main.append(mark, copy);
    const side = document.createElement('span');
    side.className = 'expense-entry-side';
    const amount = document.createElement('span');
    amount.className = 'expense-entry-amount';
    amount.textContent = `−${money(expense.amount)}`;
    const remove = document.createElement('button');
    remove.className = 'delete-expense';
    remove.type = 'button';
    remove.dataset.expenseId = expense.id;
    remove.setAttribute('aria-label', `Delete ${expense.title}`);
    remove.textContent = '×';
    side.append(amount, remove);
    row.append(main, side);
    list.append(row);
  });

  byId('emptyExpenses').hidden = shown.length > 0;
  byId('emptyExpenses').querySelector('strong').textContent = monthState.expenses.length && shown.length === 0 ? 'No notes in this envelope yet.' : 'Nothing here yet.';
  byId('emptyExpenses').querySelector('span:last-child').textContent = monthState.expenses.length && shown.length === 0 ? 'Choose another envelope to see your notes.' : 'Your first note can be a small one.';
  byId('exportCsv').disabled = monthState.expenses.length === 0;
  byId('clearMonth').disabled = monthState.expenses.length === 0 && monthState.budget === 0 && Object.values(monthState.limits).every((limit) => limit === 0);
}

function render() {
  byId('monthLabel').textContent = formatMonth(monthKey);
  byId('expenseDate').min = `${monthKey}-01`;
  byId('expenseDate').max = `${monthKey}-${String(daysInMonth(monthKey)).padStart(2, '0')}`;
  const currentDateValue = byId('expenseDate').value;
  if (!currentDateValue || !currentDateValue.startsWith(`${monthKey}-`)) {
    const today = new Date();
    byId('expenseDate').value = makeMonthKey(today) === monthKey ? `${monthKey}-${String(today.getDate()).padStart(2, '0')}` : `${monthKey}-01`;
  }

  const spentByCategory = Object.fromEntries(categories.map((category) => [category.id, 0]));
  const spent = monthState.expenses.reduce((sum, expense) => {
    spentByCategory[expense.category] += expense.amount;
    return sum + expense.amount;
  }, 0);
  const budget = monthState.budget;
  const remaining = budget - spent;
  const progress = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;

  byId('budgetTotal').textContent = money(budget);
  byId('spentTotal').textContent = money(spent);
  byId('spentHint').textContent = monthState.expenses.length === 1 ? 'One note, and a clearer picture.' : `${monthState.expenses.length} ${monthState.expenses.length === 1 ? 'note' : 'notes'} in this month.`;
  byId('remainingTotal').textContent = budget > 0 && remaining < 0 ? `−${money(Math.abs(remaining))}` : money(Math.max(0, remaining));
  byId('remainingHint').textContent = budget <= 0 ? 'Set a cap to see your room.' : remaining < 0 ? 'That’s how far over your cap you are.' : 'A little room for what matters next.';
  byId('pacePercent').textContent = `${progress}%`;
  byId('paceBar').style.width = `${progress}%`;
  byId('paceBar').parentElement.setAttribute('role', 'progressbar');
  byId('paceBar').parentElement.setAttribute('aria-label', 'Monthly spending against your cap');
  byId('paceBar').parentElement.setAttribute('aria-valuemin', '0');
  byId('paceBar').parentElement.setAttribute('aria-valuemax', String(budget));
  byId('paceBar').parentElement.setAttribute('aria-valuenow', String(spent));

  if (budget <= 0) {
    byId('paceMessage').textContent = 'Set a monthly cap when you’re ready. You can change it any time.';
  } else if (remaining < 0) {
    byId('paceMessage').textContent = `You’re ${money(Math.abs(remaining))} over this month’s cap. Take a breath and adjust your plan if you need to.`;
  } else if (spent === 0) {
    byId('paceMessage').textContent = 'Your cap is set, and your month is still a clean page.';
  } else {
    const now = new Date();
    const todayKey = makeMonthKey(now);
    const monthEnd = daysInMonth(monthKey);
    const elapsedDays = monthKey < todayKey ? monthEnd : monthKey > todayKey ? 0 : now.getDate();
    const expected = budget * (elapsedDays / monthEnd);
    const difference = Math.abs(expected - spent);
    byId('paceMessage').textContent = difference < 1
      ? 'You’re moving close to a steady pace for this month.'
      : spent <= expected
        ? `You’re ${money(difference)} below a steady pace so far. Keep choosing what feels right.`
        : `You’re ${money(difference)} ahead of a steady pace so far. That’s a cue to check in, not a score.`;
  }

  renderCategoryRows(spentByCategory);
  renderExpenses();
}

function openBudgetDialog() {
  byId('monthlyCapInput').value = monthState.budget || '';
  categories.forEach((category) => {
    byId(`limit-${category.id}`).value = monthState.limits[category.id] || '';
  });
  byId('budgetDialog').showModal();
  byId('monthlyCapInput').focus();
}

function moveMonth(amount) {
  const date = dateForMonth(monthKey);
  date.setMonth(date.getMonth() + amount);
  monthKey = makeMonthKey(date);
  monthState = normalizeMonth(monthStore[monthKey]);
  byId('categoryFilter').value = 'all';
  render();
}

function csvCell(value) {
  let safe = String(value ?? '');
  if (/^\s*[=+\-@]/.test(safe)) safe = `'${safe}`;
  return `"${safe.replaceAll('"', '""')}"`;
}

function exportCsv() {
  const rows = [['Date', 'Description', 'Envelope', 'Amount (BDT)']];
  [...monthState.expenses].sort((a, b) => a.date.localeCompare(b.date)).forEach((expense) => {
    rows.push([expense.date, expense.title, categoryFor(expense.category).name, expense.amount.toFixed(2)]);
  });
  const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `poysha-${monthKey}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('Your month was exported to a CSV file.');
}

function start() {
  initCategoryChoices();
  try { setTheme(localStorage.getItem(THEME_KEY) || 'light'); } catch { setTheme('light'); }
  render();

  byId('themeToggle').addEventListener('click', () => setTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark'));
  byId('previousMonth').addEventListener('click', () => moveMonth(-1));
  byId('nextMonth').addEventListener('click', () => moveMonth(1));
  byId('openBudget').addEventListener('click', openBudgetDialog);
  byId('openBudgetSecondary').addEventListener('click', openBudgetDialog);
  byId('closeBudget').addEventListener('click', () => byId('budgetDialog').close());
  byId('cancelBudget').addEventListener('click', () => byId('budgetDialog').close());
  byId('budgetForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const monthly = Number(byId('monthlyCapInput').value || 0);
    monthState.budget = Number.isFinite(monthly) ? Math.max(0, monthly) : 0;
    categories.forEach((category) => {
      const value = Number(byId(`limit-${category.id}`).value || 0);
      monthState.limits[category.id] = Number.isFinite(value) ? Math.max(0, value) : 0;
    });
    saveMonth();
    byId('budgetDialog').close();
    render();
    showToast('Your limits are saved for this month.');
  });

  byId('expenseForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const title = byId('expenseTitle').value.trim();
    const amount = Number(byId('expenseAmount').value);
    const date = byId('expenseDate').value;
    const category = byId('expenseCategory').value;
    if (!title || !Number.isFinite(amount) || amount <= 0 || !date.startsWith(`${monthKey}-`)) {
      showToast('Add a description, amount, and date from this month.');
      return;
    }
    monthState.expenses.push({ id: makeId(), title, amount, category, date, createdAt: Date.now() });
    saveMonth();
    byId('expenseForm').reset();
    byId('expenseCategory').value = category;
    render();
    byId('expenseTitle').focus();
    showToast('Added to your month.');
  });

  byId('categoryFilter').addEventListener('change', renderExpenses);
  byId('expenseList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-expense-id]');
    if (!button) return;
    monthState.expenses = monthState.expenses.filter((expense) => expense.id !== button.dataset.expenseId);
    saveMonth();
    render();
    showToast('Note removed.');
  });
  byId('exportCsv').addEventListener('click', exportCsv);
  byId('clearMonth').addEventListener('click', () => {
    if (!window.confirm(`Clear the entries and limits for ${formatMonth(monthKey)}? This cannot be undone.`)) return;
    monthState = freshMonth();
    delete monthStore[monthKey];
    saveMonth();
    render();
    showToast('This month is a clean page again.');
  });
}

start();
