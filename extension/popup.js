const STORE_KEY = "voidStudyMailItems";
const status = document.getElementById("extensionStatus");
const exportButton = document.getElementById("exportButton");

function setStatus(message) { status.textContent = message; }

const missedButton = document.getElementById("missedButton");
missedButton.addEventListener("click", async () => {
  missedButton.disabled = true;
  setStatus("Перевіряю відкриту вкладку Classroom…");
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id || !/^https:\/\/classroom\.google\.com\//i.test(tab.url || "")) {
      setStatus("Спочатку відкрий конкретне завдання в Google Classroom.");
      return;
    }
    const response = await chrome.tabs.sendMessage(tab.id, { type: "VOID_STUDY_MARK_MISSED" });
    if (!response?.ok) {
      setStatus(response?.error || "Не вдалося позначити завдання. Онови сторінку Classroom і спробуй ще раз.");
      return;
    }
    setStatus("Завдання додано як пропущене. Відкрий VOID STUDY та синхронізуй Classroom.");
    await refresh();
  } catch {
    setStatus("Скрипт не підключений до цієї сторінки. Онови вкладку Classroom і повтори.");
  } finally {
    missedButton.disabled = false;
  }
});


async function refresh() {
  const data = await chrome.storage.local.get([STORE_KEY, "voidStudyMailLastScan"]);
  const items = Array.isArray(data[STORE_KEY]) ? data[STORE_KEY] : [];
  const graded = items.filter(item => Number.isFinite(item.score) && Number.isFinite(item.maxScore));
  document.getElementById("mailCount").textContent = String(items.length);
  document.getElementById("gradeCount").textContent = String(graded.length);
  exportButton.disabled = items.length === 0;
  if (data.voidStudyMailLastScan) {
    const when = new Date(data.voidStudyMailLastScan).toLocaleString("uk-UA");
    setStatus("Останнє сканування: " + when + ". Відкриті повідомлення Classroom зберігаються на цьому пристрої.");
  } else {
    setStatus("Відкрий mail.google.com, а потім повідомлення Google Classroom, щоб зберегти його.");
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
  if (!confirm("Видалити всі повідомлення Classroom, збережені VOID STUDY у цьому браузері? Цю дію не можна скасувати.")) return;
  await chrome.storage.local.remove([STORE_KEY, "voidStudyMailLastScan"]);
  await refresh();
  setStatus("Збережені дані Classroom видалено з цього браузера.");
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[STORE_KEY]) refresh();
});
refresh().catch(() => setStatus("Не вдалося прочитати локальне сховище VOID STUDY."));
