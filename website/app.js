const KEY = "void-study-grades-v1";
const MAIL_KEY = "void-study-classroom-v1";
const TASK_KEY = "void-study-tasks-v1";
let tasks = loadTasks();
let classroomItems = loadClassroomItems();
const $ = (selector) => document.querySelector(selector);
// Bind the welcome action immediately so later dashboard rendering cannot prevent it.
document.addEventListener("click", event => {
  const button = event.target.closest("#continueButton");
  if (!button) return;
  event.preventDefault();
  const welcome = document.querySelector("#welcomeScreen");
  const app = document.querySelector("#appShell");
  if (welcome) welcome.hidden = true;
  if (app) app.hidden = false;
  if (typeof setTab === "function") setTab("home");
}, { once: false });
let grades = load();
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCalendarDate = new Date();

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseLocalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}
function normalizeGrade(item) {
  const score = Number(item.score);
  const maxScore = Number(item.maxScore ?? 100);
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) return null;
  const subject = String(item.subject || "").trim();
  const title = String(item.title || "").trim();
  const date = String(item.date || "");
  if (subject.length > 70 || title.length > 100 || date.length > 10) return null;
  return { subject, title, score, maxScore, date, sourceId: String(item.sourceId || "") };
}
function loadTasks() {
  try {
    const value = JSON.parse(localStorage.getItem(TASK_KEY) || "[]");
    return Array.isArray(value) ? value.filter(task => task && typeof task.id === "string" && typeof task.title === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(task.date)) : [];
  } catch { return []; }
}
function saveTasks() {
  try { localStorage.setItem(TASK_KEY, JSON.stringify(tasks)); renderTasks(); renderCalendar(); }
  catch { alert("Не вдалося зберегти завдання в цьому браузері."); }
}
function renderTasks() {
  const host = $("#taskList");
  if (!host) return;
  const today = dateKey(new Date());
  const pending = tasks.filter(task => !task.done).sort((a,b) => (a.date + (a.time || "23:59")).localeCompare(b.date + (b.time || "23:59")));
  const done = tasks.filter(task => task.done);
  const ordered = [...pending, ...done];
  const count = $(".task-count");
  if (count) count.textContent = String(pending.length);
  host.innerHTML = ordered.length ? ordered.map(task => {
    const overdue = !task.done && task.date < today;
    return `<article class="task-item ${task.done ? "task-done" : ""} ${overdue ? "task-overdue" : ""}">
      <label><input type="checkbox" data-task-done="${escapeHtml(task.id)}" ${task.done ? "checked" : ""}><span><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.subject || "Без предмета")} · ${escapeHtml(task.date)} ${escapeHtml(task.time || "")}</small></span></label>
      <button type="button" class="task-delete" data-task-delete="${escapeHtml(task.id)}" aria-label="Видалити завдання">×</button>
    </article>`;
  }).join("") : '<div class="task-empty"><div class="task-empty-icon">✦</div><strong>Поки немає завдань</strong><p>Додай завдання вище — воно з’явиться тут і в календарі.</p></div>';
  host.querySelectorAll("[data-task-done]").forEach(input => input.addEventListener("change", () => {
    const task = tasks.find(item => item.id === input.dataset.taskDone);
    if (task) { task.done = input.checked; saveTasks(); }
  }));
  host.querySelectorAll("[data-task-delete]").forEach(button => button.addEventListener("click", () => {
    tasks = tasks.filter(item => item.id !== button.dataset.taskDelete); saveTasks();
  }));
}
function loadClassroomItems() {
  try { const value = JSON.parse(localStorage.getItem(MAIL_KEY) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; }
}
function saveClassroomItems() { localStorage.setItem(MAIL_KEY, JSON.stringify(classroomItems.slice(-500))); renderClassroom(); }
function renderClassroom() {
  const host = $("#classroomItems"); if (!host) return;
  host.innerHTML = classroomItems.length ? [...classroomItems].reverse().slice(0, 40).map(item => {
    const heading = escapeHtml(item.subject || "Сповіщення Google Classroom");
    const preview = escapeHtml(item.excerpt || "");
    const comment = item.comment ? `<p class="classroom-comment"><b>Коментар:</b> ${escapeHtml(item.comment)}</p>` : "";
    const grade = Number.isFinite(Number(item.score)) && item.score !== null ? `<b class="classroom-grade">${escapeHtml(item.score)}/${escapeHtml(item.maxScore ?? "")}</b>` : "";
    return `<article class="classroom-card"><div class="classroom-card-top"><strong>${heading}</strong>${grade}</div><p>${preview}</p>${comment}<small>${escapeHtml(item.receivedAt || "")}</small></article>`;
  }).join("") : `<div class="empty compact"><h3>Повідомлень Classroom ще не синхронізовано</h3><p>Відкрий цей сайт у тому самому профілі Chrome, де встановлено розширення VOID STUDY, а потім натисни «Синхронізувати Classroom».</p></div>`;
  const count = $("#classroomCount"); if (count) count.textContent = classroomItems.length;
  renderAssignments();
}
function parseDueDate(text) {
  const months = { "січ":0,"лют":1,"бер":2,"квіт":3,"трав":4,"черв":5,"лип":6,"серп":7,"вер":8,"жовт":9,"лист":10,"груд":11 };
  const match = String(text || "").match(/(?:до\s*)?(\d{1,2})\s*(січ|лют|бер|квіт|трав|черв|лип|серп|вер|жовт|лист|груд)/i);
  if (!match) return "";
  const now = new Date(); let year = now.getFullYear(); const month = months[match[2].toLowerCase()];
  if (month < now.getMonth() - 1) year++;
  return dateKey(new Date(year, month, Number(match[1])));
}
function renderAssignments() {
  const host = $("#assignmentList");
  const missedHost = $("#missedAssignmentList");
  if (!host) return;
  const items = classroomItems.filter(item => item.assignmentTitle || item.assignmentDetails || /на завтра|до \d{1,2}\s*(?:груд|січ|лют|бер|квіт|трав|черв|лип|серп|вер|жовт|лист)/i.test(item.excerpt || ""));
  const unique = new Map();
  for (const item of items) {
    const key = item.id || [item.course || "", item.assignmentTitle || item.subject || "", item.dueDate || ""].join("|");
    if (!unique.has(key)) unique.set(key, item);
  }
  const list = [...unique.values()].reverse();
  const missed = list.filter(item => item.missed === true);
  const pending = list.filter(item => item.missed !== true);
  const status = $("#assignmentStatus");
  if (status) status.textContent = pending.length
    ? \`Знайдено звичайних завдань: \${pending.length}. Нагадування з пошти не підтверджує, чи роботу вже здано.\`
    : "Поки немає звичайних невиконаних завдань із повідомлень Classroom.";
  const linkFor = item => /^https:\/\/classroom\.google\.com\//i.test(item.classroomUrl || "")
    ? \`<a class="assignment-open-link" href="\${escapeHtml(item.classroomUrl)}" target="_blank" rel="noopener noreferrer">Відкрити завдання ↗</a>\`
    : "";
  const card = item => {
    const due = item.dueDate || parseDueDate(item.excerpt || "");
    const overdue = due && due < dateKey(new Date());
    return \`<article class="assignment-card \${overdue ? "assignment-overdue" : ""}"><div class="assignment-card-head"><span>\${escapeHtml(item.course || "Google Classroom")}</span><b>\${due ? "До " + escapeHtml(due) : "Термін не вказано"}</b></div><h3>\${escapeHtml(item.assignmentTitle || item.subject || "Завдання Classroom")}</h3><p>\${escapeHtml(item.assignmentDetails || item.excerpt || "")}</p><small>\${overdue ? "Термін минув · перевір статус у Classroom" : "Статус здачі не підтверджено · перевір у Classroom"}</small>\${linkFor(item)}</article>\`;
  };
  host.innerHTML = pending.length ? pending.map(card).join("") : '<div class="empty compact"><h3>Поки немає звичайних невиконаних завдань</h3><p>Вони з’являться після синхронізації Classroom.</p></div>';
  if (missedHost) {
    missedHost.innerHTML = missed.length ? missed.map(item => \`<article class="assignment-card assignment-missed"><div class="assignment-card-head"><span>\${escapeHtml(item.course || "Google Classroom")}</span><button type="button" class="missed-delete-button" data-missed-delete="\${escapeHtml(item.id)}">Видалити</button></div><h3>\${escapeHtml(item.assignmentTitle || item.subject || "Завдання Classroom")}</h3><p>\${escapeHtml(item.assignmentDetails || item.excerpt || "Позначено вручну як невиконане")}</p><small>Твоє особисте позначення · не змінює статус у Classroom</small>\${linkFor(item)}</article>\`).join("") : '<div class="empty compact"><h3>Тут поки порожньо</h3><p>Натисни «Позначити поточне завдання як пропущене» у розширенні — воно з’явиться тут.</p></div>';
    missedHost.querySelectorAll("[data-missed-delete]").forEach(button => button.addEventListener("click", () => {
      const id = button.dataset.missedDelete;
      if (!id || !confirm("Видалити це завдання зі списку позначених?")) return;
      classroomItems = classroomItems.filter(item => item.id !== id);
      saveClassroomItems();
      window.postMessage({ type: "VOID_STUDY_DELETE_ITEM", itemId: id }, window.location.origin);
    }));
  }
  const count = $("#missedAssignmentCount");
  if (count) count.textContent = String(missed.length);
}
function mergeClassroomItems(items) {
  if (!Array.isArray(items)) return;
  const byId = new Map(classroomItems.map(item => [item.id, item]));
  for (const item of items) if (item && typeof item.id === "string") {
    const previous = byId.get(item.id) || {};
    const merged = { ...previous, ...item };
    // A later task-list scan may not contain the grade; don't erase a grade
    // previously captured from a visible graded card or Classroom email.
    if (item.score == null && Number.isFinite(Number(previous.score)) && previous.score !== null) {
      merged.score = previous.score;
      merged.maxScore = previous.maxScore;
    }
    byId.set(item.id, merged);
  }
  classroomItems = [...byId.values()].slice(-500); saveClassroomItems();
  let added = 0, updated = 0;
  for (const item of items) {
    const score = Number(item.score), maxScore = Number(item.maxScore);
    if (item.score == null || !Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) continue;
    const subject = String(item.course || "Google Classroom").trim().slice(0,70) || "Google Classroom";
    const title = String(item.assignmentTitle || item.subject || "Classroom assignment").trim().slice(0,100) || "Classroom assignment";
    const date = String(item.receivedAt || "").slice(0,10);
    const sourceId = String(item.id || "");
    const bySource = sourceId ? grades.findIndex(g => g.sourceId === sourceId) : -1;
    if (bySource >= 0) {
      const previous = grades[bySource];
      if (previous.subject !== subject || previous.title !== title || previous.score !== score ||
          previous.maxScore !== maxScore || previous.date !== date) {
        grades[bySource] = { ...previous, subject, title, score, maxScore, date, sourceId };
        updated++;
      }
      continue;
    }
    const duplicate = grades.some(g => !sourceId && g.subject === subject && g.title === title &&
      g.score === score && g.maxScore === maxScore && g.date === date);
    if (!duplicate) { grades.push({subject,title,score,maxScore,date,sourceId}); added++; }
  }
  if (added || updated) save();
  const status = $("#syncStatus"); if (status) status.textContent = `Синхронізовано даних Classroom: ${items.length}; додано оцінок: ${added}; оновлено: ${updated}.`;
  renderAssignments(); render();
}
function requestClassroomSync() {
  const status = $("#syncStatus"); if (status) status.textContent = "Перевіряємо розширення VOID STUDY…";
  window.postMessage({ type: "VOID_STUDY_SYNC_REQUEST", requestId: String(Date.now()) }, window.location.origin);
  window.setTimeout(() => { if (status && status.textContent === "Перевіряємо розширення VOID STUDY…") status.textContent = "Розширення не знайдено. Переконайся, що його ввімкнено та що цьому сайту надано дозвіл у налаштуваннях."; }, 1800);
}
window.addEventListener("message", event => {
  if (event.source !== window || event.origin !== window.location.origin) return;
  if (event.data?.type === "VOID_STUDY_BRIDGE_READY") {
    const status = $("#syncStatus");
    if (status) status.textContent = "Розширення VOID STUDY підключено. Отримуємо збережені повідомлення…";
    return;
  }
  if (event.data?.type === "VOID_STUDY_SYNC_ERROR") {
    const status = $("#syncStatus");
    if (status) status.textContent = "Розширення знайдено, але не вдалося прочитати його локальне сховище. Перезавантаж розширення в Chrome.";
    return;
  }
  if (event.data?.type !== "VOID_STUDY_SYNC_RESPONSE" && event.data?.type !== "VOID_STUDY_SYNC_UPDATE") return;
  mergeClassroomItems(event.data.messages);
});
$("#syncClassroomButton")?.addEventListener("click", requestClassroomSync);
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value.map(normalizeGrade).filter(Boolean) : [];
  } catch { return []; }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(grades));
    render();
  } catch (error) {
    alert("Не вдалося зберегти зміни в цьому браузері. Попередні оцінки не видалялися навмисно. Експортуй резервну копію та перевір доступне місце у сховищі браузера.");
    console.error("VOID STUDY local save failed:", error);
  }
}
function average(items) {
  if (!items.length) return "—";
  const total = items.reduce((sum, item) => sum + (item.score / item.maxScore) * 12, 0);
  return (total / items.length).toFixed(2) + "/12";
}
function renderActivity() {
  const host = $("#activityGrid");
  if (!host) return;
  const counts = new Map();
  for (const grade of grades) if (grade.date) counts.set(grade.date, (counts.get(grade.date) || 0) + 1);
  const today = new Date();
  const mondayOffset = (today.getDay() + 6) % 7;
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset);
  end.setDate(end.getDate() + 6);
  const start = new Date(end);
  start.setDate(start.getDate() - 48);
  let activeDays = 0;
  const cells = [];
  for (let i = 0; i < 49; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dateKey(date);
    const count = counts.get(key) || 0;
    if (count) activeDays++;
    const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
    cells.push(`<span class="heat-cell level-${level}" title="${key}: ${count} saved grade(s)"></span>`);
  }
  host.innerHTML = cells.join("");
  const summary = $("#activitySummary");
  if (summary) summary.textContent = activeDays ? `Активних днів за цей період: ${activeDays} · на основі дат оцінок` : "Додавай оцінки з датами, щоб заповнювати карту активності.";
}
function renderCalendar() {
  const title = $("#calendarTitle"), grid = $("#calendarGrid");
  if (!title || !grid) return;
  title.textContent = calendarMonth.toLocaleDateString("uk-UA", { month: "long", year: "numeric" });
  const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(1 - offset);
  const todayKey = dateKey(new Date());
  const selectedKey = dateKey(selectedCalendarDate);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dateKey(date);
    const classes = ["calendar-day"];
    if (date.getMonth() !== calendarMonth.getMonth()) classes.push("muted-day");
    if (key === todayKey) classes.push("today");
    if (key === selectedKey) classes.push("selected");

    cells.push(`<button type="button" class="${classes.join(" ")}" data-date="${key}" aria-label="${date.toLocaleDateString()}">${date.getDate()}</button>`);
  }
  grid.innerHTML = cells.join("");
  grid.querySelectorAll("[data-date]").forEach(button => button.addEventListener("click", () => {
    selectedCalendarDate = parseLocalDate(button.dataset.date);
    renderCalendar();
  }));
  const label = $("#selectedDateLabel");
  const todayLabel = $("#selectedDateLabel")?.nextElementSibling;
  if (label) label.textContent = selectedCalendarDate.toLocaleDateString("uk-UA", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const dateInput = $("#taskDate"); if (dateInput && !dateInput.value) dateInput.value = dateKey(selectedCalendarDate);
  if (todayLabel) todayLabel.hidden = selectedKey !== todayKey;
}
$("#calendarPrev")?.addEventListener("click", () => { calendarMonth.setMonth(calendarMonth.getMonth() - 1); renderCalendar(); });
$("#calendarNext")?.addEventListener("click", () => { calendarMonth.setMonth(calendarMonth.getMonth() + 1); renderCalendar(); });

function render() {
  const subjects = [...new Set(grades.map(g => g.subject))].sort();
  $("#overallAverage").textContent = average(grades);
  const lateMetric = $("#lateCount"); if (lateMetric) lateMetric.textContent = classroomItems.filter(item => { const due = item.dueDate || parseDueDate(item.dueDateText || item.excerpt || ""); return due && due < dateKey(new Date()); }).length;
  $("#subjectCount").textContent = subjects.length;
  $("#gradeCount").textContent = grades.length;
  $("#subjectSummary").textContent = subjects.length ? subjects.length + " предметів у списку" : "Предметів поки немає";
  $("#subjectList").innerHTML = subjects.length ? subjects.map(subject => {
    const items = grades.filter(g => g.subject === subject);
    return '<article class="subject-card"><div><strong>' + escapeHtml(subject) + '</strong><small>' + items.length + ' оцінених робіт</small></div><b>' + average(items) + '</b></article>';
  }).join("") : '<div class="empty"><div class="empty-icon">✦</div><h3>Тут з’являться твої предмети</h3><p>Додай оцінку, щоб почати вести власну статистику.</p></div>';
  $("#gradeRows").innerHTML = grades.length ? [...grades].reverse().map((g, reverseIndex) => {
    const index = grades.length - 1 - reverseIndex;
    return '<tr><td>' + escapeHtml(g.subject) + '</td><td>' + escapeHtml(g.title) + '</td><td>' + g.score + '/' + g.maxScore + '</td><td>' + escapeHtml(g.date || "—") + '</td><td><button class="delete" data-delete="' + index + '" aria-label="Видалити оцінку">×</button></td></tr>';
  }).join("") : '<tr><td colspan="5" class="table-empty">Оцінок поки немає.</td></tr>';
  $("#gradeRows").querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => {
    grades.splice(Number(button.dataset.delete), 1); save();
  }));
  renderActivity();
  renderJournal();
  const late = classroomItems.filter(item => item.dueDate && item.dueDate < dateKey(new Date())).length;
  if (lateMetric) lateMetric.textContent = late;
}
function renderJournal() {
  const host = $("#journalMatrix"); if (!host) return;
  if (!grades.length) {
    host.innerHTML = '<div class="empty compact"><h3>Журнал поки порожній</h3><p>Коли оцінки з’являться у програмі, вони відобразяться тут.</p></div>';
    return;
  }
  const subjects = [...new Set(grades.map(g => g.subject || "Без предмета"))].sort();
  const dated = [...new Set(grades.map(g => g.date).filter(Boolean))].sort();
  const dates = [...dated, ...(grades.some(g => !g.date) ? ["__no_date__"] : [])];
  const columns = dates.map(d => d === "__no_date__" ? "Без дати" : new Date(d + "T00:00:00").toLocaleDateString("uk-UA",{day:"2-digit",month:"short"}));
  host.innerHTML = '<div class="table-wrap"><table class="journal-table"><thead><tr><th>ПРЕДМЕТ</th>' + columns.map(d => '<th>' + escapeHtml(d) + '</th>').join("") + '</tr></thead><tbody>' + subjects.map(subject => '<tr><th>' + escapeHtml(subject) + '</th>' + dates.map(date => {
    const matches = grades.filter(x => (x.subject || "Без предмета") === subject && (date === "__no_date__" ? !x.date : x.date === date));
    return '<td>' + (matches.length ? matches.map(g => '<b class="journal-grade">' + g.score + '/' + g.maxScore + '</b>').join(" ") : '<span class="journal-blank">—</span>') + '</td>';
  }).join("") + '</tr>').join("") + '</tbody></table></div>';
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
$("#gradeForm").addEventListener("submit", event => {
  event.preventDefault();
  const subject = $("#subjectInput").value.trim();
  const title = $("#titleInput").value.trim();
  const score = Number($("#scoreInput").value);
  const maxScore = Number($("#maxScoreInput").value);
  const date = $("#dateInput").value;
  if (!subject || !title || !Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) return;
  grades.push({ subject, title, score, maxScore, date });
  event.target.reset();
  $("#maxScoreInput").value = "12";
  save();
});
$("#exportButton").addEventListener("click", () => {
  const backup = { app: "VOID STUDY", version: 2, exportedAt: new Date().toISOString(), grades, tasks, classroomItems };
  const blob = new Blob([JSON.stringify(backup, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "void-study-backup.json"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#importButton").addEventListener("click", () => $("#importFile").click());
$("#importFile").addEventListener("change", async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const isLegacy = Array.isArray(parsed);
    const importedGrades = (isLegacy ? parsed : parsed?.grades);
    if (!Array.isArray(importedGrades)) throw new Error("Invalid format");
    const normalized = importedGrades.map(normalizeGrade);
    if (normalized.length > 5000 || normalized.some(g => !g || !g.subject || !g.title)) throw new Error("Invalid grades");
    const importedTasks = isLegacy ? [] : (Array.isArray(parsed.tasks) ? parsed.tasks : []);
    if (importedTasks.length > 2000 || importedTasks.some(t => !t || typeof t.title !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(t.date))) throw new Error("Invalid tasks");
    const importedMail = isLegacy ? [] : (Array.isArray(parsed.classroomItems) ? parsed.classroomItems : []);
    if (importedMail.length > 5000) throw new Error("Invalid mail archive");
    if (!confirm("Імпортувати резервну копію? Поточні оцінки, завдання та локальний архів Classroom буде замінено.")) return;
    grades = normalized;
    tasks = importedTasks.map(t => ({ id: String(t.id || (Date.now() + Math.random())), title: t.title.slice(0,100), subject: String(t.subject || "").slice(0,70), date: t.date, time: String(t.time || ""), done: Boolean(t.done), createdAt: String(t.createdAt || "") }));
    classroomItems = importedMail.filter(item => item && typeof item.id === "string").slice(-500);
    save();
    saveTasks();
    saveClassroomItems();
  } catch { alert("Не вдалося імпортувати файл. Вибери коректну резервну копію VOID STUDY або старий файл оцінок JSON."); }
  event.target.value = "";
});
$("#clearButton").addEventListener("click", () => {
  if (confirm("Видалити всі оцінки, збережені локально в цьому браузері?")) { grades = []; save(); }
});
$("#maxScoreInput").value = "12";
render();
renderClassroom();
renderTasks();
renderCalendar();
window.addEventListener("load", () => window.setTimeout(requestClassroomSync, 300));

function setTab(tab) {
  const titles = {home:["Дом","Твій навчальний прогрес в одному місці."],journal:["Журнал","Оцінки за предметами та датами."],assignments:["Задания","Роботи, знайдені в повідомленнях Classroom."]};
  document.querySelectorAll("[data-view]").forEach(node => { node.hidden = node.dataset.view !== tab; });
  document.querySelectorAll("[data-tab]").forEach(node => node.classList.toggle("active", node.dataset.tab === tab));
  $("#pageTitle").textContent = titles[tab][0]; $("#pageSubtitle").textContent = titles[tab][1];
  if (tab === "journal") renderJournal();
  if (tab === "assignments") renderAssignments();
  history.replaceState(null, "", "#" + tab);
}
document.querySelectorAll("[data-tab]").forEach(link => link.addEventListener("click", event => { event.preventDefault(); setTab(link.dataset.tab); }));
