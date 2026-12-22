// VOID STUDY Classroom reader.
// Reads only assignment/coursework information rendered in the currently open Classroom page.
// It does not bypass sign-in, access hidden pages, or call private endpoints.
(() => {
  if (window.__voidStudyClassroomReaderInstalled) return;
  window.__voidStudyClassroomReaderInstalled = true;

  const STORE_KEY = "voidStudyMailItems";
  const MAX_ITEMS = 5000;
  let queued = false;
  const clean = value => String(value || "").replace(/[\\t\\r ]+/g, " ").replace(/\\n+/g, " ").trim();
  const isVisible = node => !!(node && (node.offsetWidth || node.offsetHeight || node.getClientRects().length));
  const isClassroom = location.hostname === "classroom.google.com";

  function likelyAssignmentLink(anchor) {
    const href = anchor.getAttribute("href") || "";
    return /\\/(?:a|coursework)\\//i.test(href) || /assignment|завдан|задани/i.test(anchor.innerText || "");
  }

  function findCard(anchor) {
    let node = anchor;
    for (let i = 0; i < 7 && node && node !== document.body; i++, node = node.parentElement) {
      const text = clean(node.innerText || "");
      if (text.length > 35 && text.length < 5000 &&
          (node.matches("article, li, [role='listitem']") ||
           node.querySelector("time,[aria-label*='Due'],[aria-label*='Термін'],[data-testid]"))) {
        return node;
      }
    }
    return anchor.closest("article,li,[role='listitem']") || anchor.parentElement;
  }

  function parseDue(text) {
    const source = String(text || "");
    const iso = source.match(/(?:due|термін|до|срок)[^\\d]{0,20}(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})/i);
    if (iso) return iso[1] + "-" + iso[2].padStart(2,"0") + "-" + iso[3].padStart(2,"0");
    const dmy = source.match(/(?:due|термін|до|срок)[^\\d]{0,20}(\\d{1,2})[.\\-/](\\d{1,2})(?:[.\\-/](\\d{4}))?/i);
    if (dmy) {
      const year = Number(dmy[3] || new Date().getFullYear());
      return year + "-" + dmy[2].padStart(2,"0") + "-" + dmy[1].padStart(2,"0");
    }
    return "";
  }

  function extractCard(anchor) {
    const card = findCard(anchor);
    if (!card || !isVisible(card)) return null;
    const text = clean(card.innerText || "").slice(0, 3000);
    if (text.length < 12) return null;
    const title = clean(anchor.innerText || anchor.getAttribute("aria-label") || "");
    const heading = clean(card.querySelector("h1,h2,h3,h4,[role='heading']")?.innerText || "");
    const assignmentTitle = (heading || title).slice(0, 220);
    if (!assignmentTitle || assignmentTitle.length < 3) return null;

    const courseAnchor = [...card.querySelectorAll("a")].find(a =>
      a !== anchor && /\\/c\\//.test(a.getAttribute("href") || ""));
    const lines = String(card.innerText || "").split(/\\n+/).map(clean).filter(Boolean);
    const course = clean(courseAnchor?.innerText || lines.find(line =>
      line !== assignmentTitle && line.length < 120 &&
      !/due|термін|до |turned in|здано|missing|пропущено|чернетка/i.test(line)
    ) || "Google Classroom").slice(0,150);
    const dueDate = parseDue(text);
    const statusMatch = text.match(/turned in|handed in|здано|відправлено|missing|пропущено|assigned|призначено|draft|чернетка/i);
    const href = new URL(anchor.getAttribute("href"), location.href).href;
    const id = "classroom-list|" + href.split("?")[0] + "|" + assignmentTitle;
    return {
      id, source:"google-classroom-list", sender:"Google Classroom",
      subject:assignmentTitle, course, assignmentTitle,
      assignmentDetails:text.slice(0,1200), dueDate, excerpt:text.slice(0,1800),
      assignmentDetected:true, classroomUrl:href,
      submissionStatus: statusMatch ? statusMatch[0] : "",
      score:null, maxScore:null, comment:"",
      receivedAt:new Date().toISOString(), firstSeen:new Date().toISOString(),
      previewOnly:true
    };
  }

  async function scan() {
    if (!isClassroom || !/todos|coursework|c\\//i.test(location.pathname)) return;
    const records = [];
    const seen = new Set();
    for (const anchor of document.querySelectorAll("a[href]")) {
      if (!isVisible(anchor) || !likelyAssignmentLink(anchor)) continue;
      const item = extractCard(anchor);
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      records.push(item);
    }
    if (!records.length) return;
    const stored = await chrome.storage.local.get(STORE_KEY);
    const existing = Array.isArray(stored[STORE_KEY]) ? stored[STORE_KEY] : [];
    const byId = new Map(existing.map(item => [item.id,item]));
    for (const item of records) {
      const previous = byId.get(item.id);
      byId.set(item.id, previous ? {...previous,...item,firstSeen:previous.firstSeen} : item);
    }
    await chrome.storage.local.set({
      [STORE_KEY]: [...byId.values()].slice(-MAX_ITEMS),
      voidStudyClassroomLastScan:new Date().toISOString()
    });
  }

  function queueScan() {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; scan().catch(() => {}); }, 900);
  }
  new MutationObserver(queueScan).observe(document.documentElement,{childList:true,subtree:true});
  queueScan();
  window.addEventListener("popstate",queueScan);
  document.addEventListener("click",event => {
    if (event.target.closest("a[href]")) setTimeout(queueScan,700);
  },true);
})();