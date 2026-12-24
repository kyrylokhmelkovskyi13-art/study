// VOID STUDY Classroom reader for global To-do and Done/Turned-in pages.
// Reads only assignment cards rendered in the currently open, signed-in page.
(() => {
  if (window.__voidStudyClassroomReaderInstalled) return;
  window.__voidStudyClassroomReaderInstalled = true;
  const STORE_KEY = "voidStudyMailItems";
  const MAX_ITEMS = 5000;
  let queued = false;
  const clean = value => String(value || "").replace(/[\t\r ]+/g," ").replace(/\n+/g," ").trim();
  const visible = node => !!(node && (node.offsetWidth || node.offsetHeight || node.getClientRects().length));
  const isAllTasksPage = () => /\/u\/\d+\/(?:w\/[^/]+\/)?t\/all\/?$/.test(location.pathname) || /\/u\/\d+\/a\/turned-in\/all\/?$/.test(location.pathname);

  function findCard(anchor) {
    let node = anchor;
    for (let i=0; i<9 && node && node!==document.body; i++,node=node.parentElement) {
      const text = clean(node.innerText || "");
      if (text.length>=20 && text.length<=6000 &&
          (node.matches('[role="listitem"],article,li') ||
           node.querySelector('time,[data-testid],[aria-label*="Due"],[aria-label*="Термін"]'))) return node;
    }
    return anchor.closest('[role="listitem"],article,li') || anchor.parentElement;
  }

  function dateFromText(text) {
    const s=String(text||"");
    let m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if(m) return m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0");
    m=s.match(/(?:due|термін|до|срок|заплановано)[^\d]{0,30}(\d{1,2})[./-](\d{1,2})(?:[./-](\d{4}))?/i);
    if(m) return (m[3]||new Date().getFullYear())+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");
    return "";
  }

  function gradeFromText(text) {
    // Accept only an explicit earned/maximum score shown in the visible card.
    // Never infer a grade from a status, percentage, or missing assignment.
    const patterns = [
      /(?:оцінка|оценка|grade|бал(?:и|ів)?)[^\d]{0,24}(\d+(?:[.,]\d+)?)\s*(?:\/|із|из|з|out of)\s*(\d+(?:[.,]\d+)?)/i,
      /(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)(?:\s*(?:бал(?:ів|и)?|points?))?/i,
      /(\d+(?:[.,]\d+)?)\s*(?:із|из|out of)\s*(\d+(?:[.,]\d+)?)/i
    ];
    for (const pattern of patterns) {
      const match = String(text || "").match(pattern);
      if (!match) continue;
      const score = Number(match[1].replace(",", "."));
      const maxScore = Number(match[2].replace(",", "."));
      if (Number.isFinite(score) && Number.isFinite(maxScore) &&
          maxScore > 0 && score >= 0 && score <= maxScore && maxScore <= 10000) {
        return { score, maxScore };
      }
    }
    return null;
  }

  function extract(anchor) {
    const card=findCard(anchor);
    if(!card || !visible(card)) return null;
    const raw=String(card.innerText||"");
    const text=clean(raw);
    if(text.length<12 || text.length>6000) return null;
    const href=new URL(anchor.getAttribute("href"),location.href).href;
    if(!/classroom\.google\.com/.test(new URL(href).hostname)) return null;

    const heading=clean(card.querySelector('h1,h2,h3,h4,[role="heading"]')?.innerText||"");
    const anchorText=clean(anchor.innerText||anchor.getAttribute("aria-label")||"");
    const title=(heading && heading.length>2 ? heading : anchorText).slice(0,220);
    if(title.length<3) return null;

    // In the global To-do list, course/class name is usually a separate short
    // line in the assignment card. Prefer explicit class/course links and labels.
    const courseLink=[...card.querySelectorAll("a[href]")].find(a =>
      a!==anchor && /\/c\/[^/]+/.test(a.getAttribute("href")||""));
    const labelledCourse=card.querySelector('[aria-label*="class"],[aria-label*="Class"],[aria-label*="клас"],[data-course-name]');
    const lines=raw.split(/\n+/).map(clean).filter(Boolean);
    const course=clean(courseLink?.innerText ||
      labelledCourse?.getAttribute("data-course-name") ||
      labelledCourse?.getAttribute("aria-label") ||
      lines.find(line=>line!==title && line.length>=2 && line.length<=120 &&
        !/^(due|термін|до |запізн|missing|пропущено|turned in|здано|assigned|призначено)/i.test(line)) ||
      "Предмет не визначено").slice(0,150);

    const status=text.match(/turned in|handed in|здано|відправлено|missing|пропущено|assigned|призначено|draft|чернетка|late|прострочено/i);
    const grade=gradeFromText(text);
    const id="classroom-todo:"+href.split("?")[0];
    return {
      id, source:"google-classroom-todo", sender:"Google Classroom",
      subject:title, assignmentTitle:title, course,
      assignmentDetails:text.slice(0,1500), excerpt:text.slice(0,2000),
      dueDate:dateFromText(text), submissionStatus:status?status[0]:"",
      classroomUrl:href, assignmentDetected:true,
      score:grade?.score ?? null,maxScore:grade?.maxScore ?? null,comment:"",
      receivedAt:new Date().toISOString(),firstSeen:new Date().toISOString(),
      previewOnly:true
    };
  }


  function isAssignmentDetailPage() {
    return /\/c\/[^/]+\/a\/[^/]+(?:\/|$)/.test(location.pathname) &&
      !isAllTasksPage();
  }

  async function scanAssignmentDetail() {
    if (!isAssignmentDetailPage()) return;
    const body = document.body;
    if (!body || !visible(body)) return;
    const raw = String(body.innerText || "");
    const text = clean(raw);
    if (text.length < 20) return;

    // Add a manual "missed" control to the currently opened assignment.
    if (!document.getElementById("void-study-missed-button")) {
      const button = document.createElement("button");
      button.id = "void-study-missed-button";
      button.type = "button";
      button.textContent = "Позначити як пропущене";
      button.style.cssText = "position:fixed;right:24px;bottom:24px;z-index:2147483647;padding:12px 18px;border:0;border-radius:12px;background:#252a38;color:#fff;font:600 14px Arial;box-shadow:0 4px 18px #0005;cursor:pointer";
      button.addEventListener("click", async () => {
        const headingText = clean(document.querySelector('h1,[role="heading"][aria-level="1"],h2')?.innerText || document.title.replace(/\\s*-\\s*Google Classroom.*$/i, ""));
        const url = location.href.split("#")[0].split("?")[0];
        const record = {
          id: "classroom-missed:" + url,
          source: "google-classroom-missed",
          sender: "Google Classroom",
          subject: headingText || "Завдання Classroom",
          assignmentTitle: headingText || "Завдання Classroom",
          course: "Google Classroom",
          assignmentDetails: "Позначено вручну як пропущене",
          excerpt: "Позначено вручну як пропущене",
          classroomUrl: url,
          assignmentDetected: true,
          missed: true,
          score: null,
          maxScore: null,
          receivedAt: new Date().toISOString(),
          firstSeen: new Date().toISOString(),
          previewOnly: false
        };
        const saved = await chrome.storage.local.get(STORE_KEY);
        const list = Array.isArray(saved[STORE_KEY]) ? saved[STORE_KEY] : [];
        const map = new Map(list.map(item => [item.id, item]));
        map.set(record.id, { ...(map.get(record.id) || {}), ...record });
        await chrome.storage.local.set({ [STORE_KEY]: [...map.values()].slice(-MAX_ITEMS) });
        button.textContent = "Додано до VOID STUDY ✓";
        button.disabled = true;
      });
      document.body.appendChild(button);
    }

    // Only accept an explicit earned/maximum score displayed on the open
    // assignment page. A bare number is never treated as a grade.
    const grade = gradeFromText(raw);
    if (!grade) return;

    const heading = clean(
      document.querySelector('h1,[role="heading"][aria-level="1"],h2')?.innerText || ""
    );
    const title = (heading || clean(document.title).replace(/\s*-\s*Google Classroom.*$/i, "")).slice(0, 220);
    if (title.length < 2) return;

    const courseLink = [...document.querySelectorAll('a[href]')].find(a =>
      /\/c\/[^/]+/.test(a.getAttribute("href") || "") &&
      clean(a.innerText).length > 1
    );
    // Resolve the subject from the teacher name visible on the assignment page.
    // Keep this lookup separate from grade extraction to avoid changing the reader.
    const teacherSubjects = [
      { names: ["Тетяна Бачурська", "Тетяна Бачурська"], subject: "ІБЖД" },
      { names: ["Аліна Біла", "Біла Аліна"], subject: "Географія" },
      { names: ["Полянських Алла Павлівна", "Алла Павлівна Полянських"], subject: "Хімія" },
      { names: ["Смішко Ольга Іванівна", "Ольга Іванівна Смішко"], subject: "Алгебра і геометрія" },
      { names: ["Білокриницька Дар'я Сергіївна", "Дар'я Сергіївна Білокриницька"], subject: "Німецька мова" },
      { names: ["Тетяна Курпиш", "Курпиш Тетяна"], subject: "Історія" },
      { names: ["Ольга Міц", "Міц Ольга"], subject: "Біологія" },
      { names: ["Лобас Віталій Володимирович", "Віталій Володимирович Лобас"], subjects: ["Фізика", "Інформатика"] },
      { names: ["Ольга Кашуба", "Кашуба Ольга"], subject: "Українська мова" },
      { names: ["Ганна Шевченко", "Шевченко Ганна"], subject: "Англійська мова" }
    ];
    const normalizedRaw = raw.toLocaleLowerCase("uk-UA").replace(/і/g, "і");
    const matchedTeacher = teacherSubjects.find(entry =>
      entry.names.some(name => normalizedRaw.includes(name.toLocaleLowerCase("uk-UA")))
    );
    const teacherSubject = matchedTeacher?.subjects
      ? matchedTeacher.subjects.find(subject => normalizedRaw.includes(subject.toLocaleLowerCase("uk-UA")))
      : matchedTeacher?.subject;
    const courseLinkText = clean(courseLink?.innerText || "");
    const genericCourse = /^(assignment|завдання|задание|classroom|google classroom)$/i.test(courseLinkText);
    const course = (teacherSubject ||
      (!genericCourse && courseLinkText) ||
      "Google Classroom").slice(0, 150);
    
    const assignmentUrl = location.href.split("#")[0].split("?")[0];
    const id = "classroom-todo:" + assignmentUrl;
    const now = new Date().toISOString();
    const item = {
      id, source: "google-classroom-detail", sender: "Google Classroom",
      subject: title, assignmentTitle: title, course,
      assignmentDetails: text.slice(0, 1500), excerpt: text.slice(0, 2000),
      classroomUrl: assignmentUrl, assignmentDetected: true,
      score: grade.score, maxScore: grade.maxScore, comment: "",
      receivedAt: now, firstSeen: now, previewOnly: false
    };

    const stored = await chrome.storage.local.get(STORE_KEY);
    const existing = Array.isArray(stored[STORE_KEY]) ? stored[STORE_KEY] : [];
    const map = new Map(existing.map(x => [x.id, x]));
    const previous = map.get(id);
    map.set(id, previous ? {
      ...previous, ...item,
      firstSeen: previous.firstSeen || item.firstSeen
    } : item);
    await chrome.storage.local.set({
      [STORE_KEY]: [...map.values()].slice(-MAX_ITEMS),
      voidStudyClassroomLastScan: now,
      voidStudyClassroomLastCount: 1
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== "VOID_STUDY_MARK_MISSED") return;
    (async () => {
      if (!isAssignmentDetailPage()) {
        sendResponse({ ok: false, error: "Відкрий конкретне завдання Classroom, а не список курсів." });
        return;
      }
      const heading = clean(document.querySelector('h1,[role="heading"][aria-level="1"],h2')?.innerText || "");
      const url = location.href.split("#")[0].split("?")[0];
      const record = {
        id: "classroom-missed:" + url,
        source: "google-classroom-missed",
        sender: "Google Classroom",
        subject: heading || "Завдання Classroom",
        assignmentTitle: heading || "Завдання Classroom",
        course: clean(document.querySelector('a[href*="/c/"]')?.innerText || "Google Classroom"),
        assignmentDetails: "Позначено вручну як пропущене",
        excerpt: "Позначено вручну як пропущене",
        classroomUrl: url,
        assignmentDetected: true,
        missed: true,
        score: null,
        maxScore: null,
        receivedAt: new Date().toISOString(),
        firstSeen: new Date().toISOString(),
        previewOnly: false
      };
      const saved = await chrome.storage.local.get(STORE_KEY);
      const list = Array.isArray(saved[STORE_KEY]) ? saved[STORE_KEY] : [];
      const map = new Map(list.map(item => [item.id, item]));
      map.set(record.id, { ...(map.get(record.id) || {}), ...record });
      await chrome.storage.local.set({ [STORE_KEY]: [...map.values()].slice(-MAX_ITEMS) });
      sendResponse({ ok: true });
    })().catch(() => sendResponse({ ok: false, error: "Не вдалося зберегти завдання локально." }));
    return true;
  });

  async function scan() {
    if (isAssignmentDetailPage()) { await scanAssignmentDetail(); return; }
    if(!isAllTasksPage()) return;
    const records=[], seen=new Set();
    // Scan links with their own URLs. Exclude navigation links and only keep
    // links whose surrounding card looks like a task.
    for(const a of document.querySelectorAll('a[href]')) {
      if(!visible(a)) continue;
      const href=a.getAttribute("href")||"";
      if(!/\/(?:a|coursework)\//i.test(href) && !/assignment|завдан|задани/i.test(a.innerText||"")) continue;
      const item=extract(a);
      if(!item || seen.has(item.id)) continue;
      seen.add(item.id);
      records.push(item);
    }
    if(!records.length) return;
    const stored=await chrome.storage.local.get(STORE_KEY);
    const existing=Array.isArray(stored[STORE_KEY])?stored[STORE_KEY]:[];
    const map=new Map(existing.map(x=>[x.id,x]));
    for(const item of records) {
      const prev=map.get(item.id);
      map.set(item.id,prev?{...prev,...item,firstSeen:prev.firstSeen}:item);
    }
    await chrome.storage.local.set({
      [STORE_KEY]:[...map.values()].slice(-MAX_ITEMS),
      voidStudyClassroomLastScan:new Date().toISOString(),
      voidStudyClassroomLastCount:records.length
    });
  }

  function queue() {
    if(queued) return;
    queued=true;
    setTimeout(()=>{queued=false;scan().catch(()=>{});},1000);
  }
  new MutationObserver(queue).observe(document.documentElement,{childList:true,subtree:true});
  queue();
  window.addEventListener("popstate",queue);
  document.addEventListener("click",e=>{if(e.target.closest("a"))setTimeout(queue,900);},true);
  // Virtualized lists may append cards while scrolling; mutations trigger rescans.
})();