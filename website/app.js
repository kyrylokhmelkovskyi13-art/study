const KEY = "void-study-grades-v1";
const MAIL_KEY = "void-study-classroom-v1";
let classroomItems = loadClassroomItems();
const $ = (selector) => document.querySelector(selector);
let grades = load();

function normalizeGrade(item) {
  const score = Number(item.score);
  // Older backups used a 0–100 score without a maximum field.
  const maxScore = Number(item.maxScore ?? 100);
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) return null;
  const subject = String(item.subject || "").trim();
  const title = String(item.title || "").trim();
  const date = String(item.date || "");
  if (subject.length > 70 || title.length > 100 || date.length > 10) return null;
  return { subject, title, score, maxScore, date };
}
function loadClassroomItems() {\n  try { const value = JSON.parse(localStorage.getItem(MAIL_KEY) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; }\n}\nfunction saveClassroomItems() { localStorage.setItem(MAIL_KEY, JSON.stringify(classroomItems.slice(-500))); renderClassroom(); }\nfunction renderClassroom() {\n  const host = $("#classroomItems"); if (!host) return;\n  host.innerHTML = classroomItems.length ? [...classroomItems].reverse().slice(0, 40).map(item => {\n    const heading = escapeHtml(item.subject || "Google Classroom notification");\n    const preview = escapeHtml(item.excerpt || "");\n    const comment = item.comment ? `<p class="classroom-comment"><b>Comment:</b> ${escapeHtml(item.comment)}</p>` : "";\n    const grade = Number.isFinite(Number(item.score)) && item.score !== null ? `<b class="classroom-grade">${escapeHtml(item.score)}/${escapeHtml(item.maxScore ?? "")}</b>` : "";\n    return `<article class="classroom-card"><div class="classroom-card-top"><strong>${heading}</strong>${grade}</div><p>${preview}</p>${comment}<small>${escapeHtml(item.receivedAt || "")}</small></article>`;\n  }).join("") : `<div class="empty compact"><h3>No Classroom messages synced yet</h3><p>Open this site in the same Chrome profile as the VOID STUDY extension, then press Sync from Gmail.</p></div>`;\n  const count = $("#classroomCount"); if (count) count.textContent = classroomItems.length;\n}\nfunction mergeClassroomItems(items) {\n  if (!Array.isArray(items)) return;\n  const byId = new Map(classroomItems.map(item => [item.id, item]));\n  for (const item of items) if (item && typeof item.id === "string") byId.set(item.id, { ...byId.get(item.id), ...item });\n  classroomItems = [...byId.values()].slice(-500); saveClassroomItems();\n  let added = 0;\n  for (const item of items) {\n    const score = Number(item.score), maxScore = Number(item.maxScore);\n    if (item.score === null || !Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) continue;\n    const subject = String(item.course || "Google Classroom").slice(0,70);\n    const title = String(item.subject || "Classroom assignment").slice(0,100);\n    const date = String(item.receivedAt || "").slice(0,10);\n    const duplicate = grades.some(g => g.subject === subject && g.title === title && g.score === score && g.maxScore === maxScore && g.date === date);\n    if (!duplicate) { grades.push({subject,title,score,maxScore,date}); added++; }\n  }\n  if (added) save();\n  const status = $("#syncStatus"); if (status) status.textContent = `Synced ${items.length} Classroom message(s); added ${added} grade(s).`;\n}\nfunction requestClassroomSync() {\n  const status = $("#syncStatus"); if (status) status.textContent = "Checking the VOID STUDY extension…";\n  window.postMessage({ type: "VOID_STUDY_SYNC_REQUEST", requestId: String(Date.now()) }, window.location.origin);\n  window.setTimeout(() => { if (status && status.textContent === "Checking the VOID STUDY extension…") status.textContent = "Extension not detected. Check that it is enabled and that this site is allowed in its settings."; }, 1800);\n}\nwindow.addEventListener("message", event => {\n  if (event.source !== window || event.origin !== window.location.origin || event.data?.type !== "VOID_STUDY_SYNC_RESPONSE") return;\n  mergeClassroomItems(event.data.messages);\n});\n$("#syncClassroomButton")?.addEventListener("click", requestClassroomSync);\nfunction load() {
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
    alert("Could not save changes in this browser. Your previous saved grades were not intentionally cleared. Export a backup and check available browser storage.");
    console.error("VOID STUDY local save failed:", error);
  }
}
function average(items) {
  if (!items.length) return "—";
  const total = items.reduce((sum, item) => sum + (item.score / item.maxScore) * 12, 0);
  return (total / items.length).toFixed(2) + "/12";
}
function render() {
  const subjects = [...new Set(grades.map(g => g.subject))].sort();
  $("#overallAverage").textContent = average(grades);
  $("#subjectCount").textContent = subjects.length;
  $("#gradeCount").textContent = grades.length;
  $("#subjectSummary").textContent = subjects.length ? subjects.length + " subjects tracked" : "No subjects yet";
  $("#subjectList").innerHTML = subjects.length ? subjects.map(subject => {
    const items = grades.filter(g => g.subject === subject);
    return '<article class="subject-card"><div><strong>' + escapeHtml(subject) + '</strong><small>' + items.length + ' graded item(s)</small></div><b>' + average(items) + '</b></article>';
  }).join("") : '<div class="empty"><div class="empty-icon">✦</div><h3>Your subjects will appear here</h3><p>Add a grade to start your personal overview.</p></div>';
  $("#gradeRows").innerHTML = grades.length ? [...grades].reverse().map((g, reverseIndex) => {
    const index = grades.length - 1 - reverseIndex;
    return '<tr><td>' + escapeHtml(g.subject) + '</td><td>' + escapeHtml(g.title) + '</td><td>' + g.score + '/' + g.maxScore + '</td><td>' + escapeHtml(g.date || "—") + '</td><td><button class="delete" data-delete="' + index + '" aria-label="Delete grade">×</button></td></tr>';
  }).join("") : '<tr><td colspan="5" class="table-empty">No grades added yet.</td></tr>';
  $("#gradeRows").querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => {
    grades.splice(Number(button.dataset.delete), 1); save();
  }));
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
  const blob = new Blob([JSON.stringify(grades, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "void-study-grades.json"; link.click();
  URL.revokeObjectURL(url);
});
$("#importButton").addEventListener("click", () => $("#importFile").click());
$("#importFile").addEventListener("change", async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) throw new Error("Invalid format");
    const imported = parsed.map(normalizeGrade);
    if (imported.length > 5000 || imported.some(g => !g || !g.subject || !g.title)) throw new Error("Invalid format");
    if (!confirm("Import " + imported.length + " grades? This replaces the grades currently saved in this browser. Export a backup first if you want to keep them.")) return;
    grades = imported;
    save();
  } catch { alert("Could not import this file. Choose a valid VOID STUDY JSON export."); }
  event.target.value = "";
});
$("#clearButton").addEventListener("click", () => {
  if (confirm("Delete all locally saved grades from this browser?")) { grades = []; save(); }
});
$("#maxScoreInput").value = "12";
render();
\n// Ask the installed extension for its local archive when the dashboard opens.\nwindow.addEventListener("load", () => window.setTimeout(requestClassroomSync, 300));\n