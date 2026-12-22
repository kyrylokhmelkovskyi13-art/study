const STORE_KEY = "voidStudyMailItems";
const status = document.getElementById("extensionStatus");
const exportButton = document.getElementById("exportButton");

function setStatus(message) { status.textContent = message; }

async function refresh() {
  const data = await chrome.storage.local.get([STORE_KEY, "voidStudyMailLastScan"]);
  const items = Array.isArray(data[STORE_KEY]) ? data[STORE_KEY] : [];
  const graded = items.filter(item => Number.isFinite(item.score) && Number.isFinite(item.maxScore));
  document.getElementById("mailCount").textContent = String(items.length);
  document.getElementById("gradeCount").textContent = String(graded.length);
  exportButton.disabled = items.length === 0;
  if (data.voidStudyMailLastScan) {
    const when = new Date(data.voidStudyMailLastScan).toLocaleString();
    setStatus("Last scan: " + when + ". Opened Classroom messages are saved on this device.");
  } else {
    setStatus("Open mail.google.com, then open a Google Classroom message to capture it.");
  }
}

exportButton.addEventListener("click", async () => {
  const data = await chrome.storage.local.get(STORE_KEY);
  const items = Array.isArray(data[STORE_KEY]) ? data[STORE_KEY] : [];
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), messages: items }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "void-study-classroom-mail.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById("clearButton").addEventListener("click", async () => {
  if (!confirm("Delete all Classroom messages saved by VOID STUDY in this browser? This cannot be undone.")) return;
  await chrome.storage.local.remove([STORE_KEY, "voidStudyMailLastScan"]);
  await refresh();
  setStatus("Saved Classroom mail data cleared from this browser.");
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[STORE_KEY]) refresh();
});
refresh().catch(() => setStatus("Could not read local VOID STUDY storage."));
