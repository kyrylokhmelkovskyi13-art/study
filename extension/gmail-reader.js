// VOID STUDY Gmail reader.
// Reads only Classroom messages rendered in the currently open Gmail page.
// No Gmail API, OAuth, passwords, cookies, remote server, or background polling.
(() => {
  if (window.__voidStudyReaderInstalled) return;
  window.__voidStudyReaderInstalled = true;

  const STORE_KEY = "voidStudyMailItems";
  const MAX_ITEMS = 5000;
  let scanQueued = false;

  const clean = value => String(value || "").replace(/\s+/g, " ").trim();
  const classroomSender = email => /(^|[.@])classroom\.google\.com$/i.test(email || "") ||
    /(^|[.@])google\.com$/i.test(email || "") && /classroom/i.test(email || "");

  function extractGrade(text) {
    const patterns = [
      /(?:grade|оцінка|оценка)\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*(?:\/|із|из|out of)\s*(\d+(?:[.,]\d+)?)/i,
      /(?:you received|ви отримали|вы получили)\s*(\d+(?:[.,]\d+)?)\s*(?:out of|із|из|\/)\s*(\d+(?:[.,]\d+)?)/i,
      /(?:graded|оцінено|оценено)[\s\S]{0,100}?(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/i
    ];
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const score = Number(match[1].replace(",", "."));
        const maxScore = Number(match[2].replace(",", "."));
        if (Number.isFinite(score) && Number.isFinite(maxScore) && maxScore > 0 && score >= 0 && score <= maxScore) {
          return { score, maxScore };
        }
      }
    }
    return null;
  }

  function extractSubject() {
    return clean(document.querySelector("h2.hP")?.textContent || document.title.replace(/ - Gmail$/, ""));
  }

  function extractAssignment(body, subject) {
    const lines = String(body || "").split(/\n+/).map(clean).filter(Boolean);
    const courseLine = lines.find(line => /вчитель:|teacher:/i.test(line)) || "";
    const titleLine = lines.find(line => /урок\s*№|домашн|захист навчаль|проєкт|практичн|контрольн|виконати/i.test(line) && line.length > 8) || "";
    const detailsLine = lines.filter(line => /надіслати|зіграти|виконати|зробити|прочитати|підготувати/i.test(line) && line !== titleLine).join(" · ");
    const dueMatch = body.match(/(?:до\s*)?(\d{1,2}\s*(?:січ|лют|бер|квіт|трав|черв|лип|серп|вер|жовт|лист|груд)\.?)/i);
    const course = courseLine.split(/(?:вчитель|teacher)\s*[:：]/i)[0].trim().slice(0,150);
    return {
      course,
      assignmentTitle: (titleLine || "").slice(0,220),
      assignmentDetails: (detailsLine || "").slice(0,700),
      dueDateText: dueMatch?.[1] || "",
      assignmentDetected: Boolean(titleLine || detailsLine)
    };
  }

  function messageIdentity(sender, subject, body, date) {
    // Stable local deduplication key; message content never leaves this browser.
    return [sender, subject, date, body.slice(0, 500)].join("|").toLowerCase();
  }

  async function saveMessages(records) {
    if (!records.length) return;
    const stored = await chrome.storage.local.get(STORE_KEY);
    const existing = Array.isArray(stored[STORE_KEY]) ? stored[STORE_KEY] : [];
    const byId = new Map(existing.map(item => [item.id, item]));
    for (const record of records) {
      const previous = byId.get(record.id);
      byId.set(record.id, previous ? { ...previous, ...record, firstSeen: previous.firstSeen } : record);
    }
    const values = [...byId.values()].slice(-MAX_ITEMS);
    await chrome.storage.local.set({
      [STORE_KEY]: values,
      voidStudyMailLastScan: new Date().toISOString()
    });
    window.dispatchEvent(new CustomEvent("void-study-mail-saved", { detail: { count: records.length } }));
  }

  // Fast inbox pass: capture only the sender, subject, date and preview that
  // Gmail already renders in the message list. This does not open messages.
  function scanInboxRows() {
    const records = [];
    const rows = [...document.querySelectorAll("tr.zA")].slice(0, 100);
    for (const row of rows) {
      const senderNode = row.querySelector("[email], .yW span");
      const senderEmail = clean(senderNode?.getAttribute("email") || "");
      const senderName = clean(senderNode?.getAttribute("name") || senderNode?.textContent || "");
      const isClassroom = classroomSender(senderEmail) ||
        /google classroom|classroom/i.test(senderName);
      if (!isClassroom) continue;

      const subjectNode = row.querySelector(".bog");
      const snippetNode = row.querySelector(".y2");
      const dateNode = row.querySelector(".xW [title], .xW");
      const subjectText = clean(subjectNode?.textContent || "");
      const snippet = clean(snippetNode?.textContent || "").slice(0, 500);
      const date = clean(dateNode?.getAttribute("title") || dateNode?.textContent || "");
      if (!subjectText && !snippet) continue;

      const sender = senderEmail || senderName || "Google Classroom";
      const id = ["inbox-preview", sender, subjectText, date, snippet].join("|").toLowerCase();
      records.push({
        id,
        source: "gmail-classroom-preview",
        sender,
        subject: subjectText.slice(0, 250),
        course: "",
        teacher: "",
        score: null,
        maxScore: null,
        comment: "",
        excerpt: snippet,
        receivedAt: date,
        firstSeen: new Date().toISOString(),
        previewOnly: true
      });
    }
    return records;
  }

  async function scan() {
    const subject = extractSubject();
    const records = scanInboxRows();
    // Gmail renders the full body of opened messages in .a3s elements.
    for (const bodyNode of document.querySelectorAll(".a3s")) {
      const wrapper = bodyNode.closest(".adn") || bodyNode.parentElement;
      const senderNode = wrapper?.querySelector("[email]");
      const sender = clean(senderNode?.getAttribute("email") || "");
      if (!classroomSender(sender)) continue;

      const bodyRaw = String(bodyNode.innerText || bodyNode.textContent || "").slice(0, 5000);
      const body = clean(bodyRaw).slice(0, 5000);
      if (!body) continue;
      const localSubject = subject || clean(wrapper?.querySelector(".bog")?.textContent || "Google Classroom notification");
      const dateNode = wrapper?.querySelector("[title]");
      const date = clean(dateNode?.getAttribute("title") || "");
      const grade = extractGrade(body);
      const assignment = extractAssignment(bodyRaw, localSubject);
      const courseMatch = body.match(/(?:class|course|клас|курс)\s*[:：]?\s*([^\n]{2,100})/i);
      const teacherMatch = body.match(/(?:teacher|вчитель|учитель)\s*[:：]?\s*([^\n]{2,100})/i);
      const commentMatch = body.match(/(?:private comment|коментар|комментар)[\s:：-]*([\s\S]{1,1000})/i);
      const id = messageIdentity(sender, localSubject, body, date);
      records.push({
        id,
        source: "gmail-classroom",
        sender,
        subject: localSubject.slice(0, 250),
        course: clean(assignment.course || courseMatch?.[1] || "").slice(0, 150),
        assignmentTitle: assignment.assignmentTitle,
        assignmentDetails: assignment.assignmentDetails,
        dueDateText: assignment.dueDateText,
        assignmentDetected: assignment.assignmentDetected,
        teacher: clean(teacherMatch?.[1] || "").slice(0, 120),
        score: grade?.score ?? null,
        maxScore: grade?.maxScore ?? null,
        comment: clean(commentMatch?.[1] || "").slice(0, 1000),
        excerpt: body.slice(0, 2000),
        receivedAt: date,
        firstSeen: new Date().toISOString()
      });
    }
    await saveMessages(records);
  }

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    setTimeout(() => {
      scanQueued = false;
      scan().catch(() => {});
    }, 800);
  }

  const observer = new MutationObserver(queueScan);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  queueScan();
})();