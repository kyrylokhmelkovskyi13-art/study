// VOID STUDY: manual, read-only Classroom export. No background polling.
const status = document.getElementById("extensionStatus");
const syncButton = document.getElementById("syncButton");
const exportButton = document.getElementById("exportButton");
let exportRows = [];

const API = "https://classroom.googleapis.com/v1";
const PAGE_SIZE = 100;
const oauthClientId = chrome.runtime.getManifest().oauth2?.client_id || "";
const oauthConfigured = oauthClientId.endsWith(".apps.googleusercontent.com") &&
  !oauthClientId.includes("REPLACE_WITH");

if (!oauthConfigured) {
  syncButton.disabled = true;
  setStatus("Setup required: add your Google OAuth client ID to extension/manifest.json using the setup guide.");
}

function setStatus(message) {
  status.textContent = message;
}

function getToken() {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, token => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else if (!token) reject(new Error("Google did not return an access token."));
      else resolve(token);
    });
  });
}

async function apiList(token, path, params = {}) {
  const items = [];
  let pageToken = "";
  do {
    const query = new URLSearchParams({ pageSize: String(PAGE_SIZE), ...params });
    if (pageToken) query.set("pageToken", pageToken);
    const response = await fetch(API + path + "?" + query.toString(), {
      headers: { Authorization: "Bearer " + token }
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error("Google denied access. The Classroom API or school permission may be unavailable.");
      if (response.status === 401) throw new Error("Google authorization expired. Reconnect and try again.");
      throw new Error("Classroom API error (" + response.status + ").");
    }
    const data = await response.json();
    const collection = data.courses || data.courseWork || data.studentSubmissions || [];
    items.push(...collection);
    pageToken = data.nextPageToken || "";
  } while (pageToken);
  return items;
}

async function readClassroom(token) {
  const courses = await apiList(token, "/courses");
  const rows = [];

  for (const course of courses) {
    const courseId = encodeURIComponent(course.id);
    const [work, submissions] = await Promise.all([
      apiList(token, "/courses/" + courseId + "/courseWork"),
      apiList(token, "/courses/" + courseId + "/courseWork/-/studentSubmissions", { userId: "me" })
    ]);
    const workById = new Map(work.map(item => [String(item.id), item]));

    for (const submission of submissions) {
      const assignment = workById.get(String(submission.courseWorkId));
      const score = Number(submission.assignedGrade);
      const maxScore = Number(assignment && assignment.maxPoints);
      if (!assignment || submission.assignedGrade === undefined || !Number.isFinite(score) ||
          !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) continue;
      rows.push({
        subject: String(course.name || "Unnamed course").slice(0, 70),
        title: String(assignment.title || "Untitled work").slice(0, 100),
        score,
        maxScore,
        date: String(submission.updateTime || assignment.creationTime || "").slice(0, 10)
      });
    }
  }
  return { courses, rows };
}

syncButton.addEventListener("click", async () => {
  syncButton.disabled = true;
  exportButton.disabled = true;
  exportRows = [];
  setStatus("Waiting for Google authorization…");
  try {
    const token = await getToken();
    setStatus("Reading your active courses and graded work…");
    const result = await readClassroom(token);
    exportRows = result.rows;
    document.getElementById("courseCount").textContent = result.courses.length;
    document.getElementById("gradeCount").textContent = exportRows.length;
    exportButton.disabled = exportRows.length === 0;
    setStatus(exportRows.length
      ? "Found " + exportRows.length + " graded item(s). Download the backup, then import it into your VOID STUDY website."
      : "Connected, but no graded items with a maximum score were returned. Check whether your school account permits this access.");
  } catch (error) {
    setStatus(error.message || "Could not read Google Classroom.");
  } finally {
    syncButton.disabled = false;
  }
});

exportButton.addEventListener("click", () => {
  if (!exportRows.length) return;
  const blob = new Blob([JSON.stringify(exportRows, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "void-study-classroom-grades.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});


document.getElementById("disconnectButton").addEventListener("click", async () => {
  try {
    await chrome.identity.clearAllCachedAuthTokens();
    exportRows = [];
    exportButton.disabled = true;
    document.getElementById("courseCount").textContent = "—";
    document.getElementById("gradeCount").textContent = "—";
    setStatus("Google access disconnected from this extension. You can connect again whenever you choose.");
  } catch {
    setStatus("Could not clear the Google authorization cache. Try again in Chrome.");
  }
});
