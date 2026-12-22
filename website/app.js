const KEY = "void-study-grades-v1";
const $ = (selector) => document.querySelector(selector);
let grades = load();

function load() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(grades));
  render();
}
function average(items) {
  if (!items.length) return "—";
  return (items.reduce((sum, item) => sum + item.score, 0) / items.length).toFixed(2);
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
    return '<tr><td>' + escapeHtml(g.subject) + '</td><td>' + escapeHtml(g.title) + '</td><td>' + g.score + '</td><td>' + escapeHtml(g.date || "—") + '</td><td><button class="delete" data-delete="' + index + '" aria-label="Delete grade">×</button></td></tr>';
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
  const date = $("#dateInput").value;
  if (!subject || !title || !Number.isFinite(score) || score < 0 || score > 100) return;
  grades.push({ subject, title, score, date });
  event.target.reset();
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
    if (!Array.isArray(parsed) || parsed.some(g => typeof g.subject !== "string" || typeof g.title !== "string" || !Number.isFinite(g.score) || g.score < 0 || g.score > 100)) throw new Error("Invalid format");
    grades = parsed.map(g => ({subject:g.subject, title:g.title, score:g.score, date:String(g.date || "")}));
    save();
  } catch { alert("Could not import this file. Choose a VOID STUDY JSON export."); }
  event.target.value = "";
});
$("#clearButton").addEventListener("click", () => {
  if (confirm("Delete all locally saved grades from this browser?")) { grades = []; save(); }
});
render();
