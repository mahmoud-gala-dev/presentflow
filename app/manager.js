"use strict";
const $ = (id) => document.getElementById(id),
  api = window.desktop,
  uid = () => crypto.randomUUID();
let state = { projects: [], selected: "", theme: "dark", ui: "ar", checks: {} },
  pageId = "",
  slideId = "",
  activeUrl = "",
  auto = true,
  editTimer,
  dirty = false,
  db,
  status = {},
  routeAt = 0,
  writeQueue = Promise.resolve();
function message(s, error = false) {
  $("message").textContent = s;
  $("message").className = error ? "error" : "success";
}
function openDB() {
  return new Promise((res, rej) => {
    const q = indexedDB.open("presentflow", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("workspace");
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
function readDB() {
  return new Promise((res, rej) => {
    const q = db.transaction("workspace").objectStore("workspace").get("state");
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
function persist() {
  if (!db) return;
  const snapshot = structuredClone(state);
  writeQueue = writeQueue
    .catch(() => {})
    .then(
      () =>
        new Promise((res, rej) => {
          const tx = db.transaction("workspace", "readwrite");
          tx.objectStore("workspace").put(snapshot, "state");
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
          tx.onabort = () => rej(tx.error);
        }),
    );
  writeQueue.catch((e) => message("Storage error: " + e.message, true));
}
function current() {
  return state.projects.find((p) => p.project.id === state.selected);
}
function page() {
  return current()?.pages.find((p) => p.id === pageId);
}
function slide() {
  return page()?.slides.find((s) => s.id === slideId);
}
function option(v, t) {
  const o = document.createElement("option");
  o.value = v;
  o.textContent = t;
  return o;
}
function newSlide() {
  return {
    points: [],
    id: uid(),
    title: "شرح جديد",
    markdown: "",
    presenterNotes: "",
    checklist: [],
    estimatedMinutes: 0,
    images: [],
  };
}
function newPage() {
  return {
    id: uid(),
    title: "صفحة جديدة",
    routePattern: "/",
    nextRoute: "",
    estimatedMinutes: 0,
    slides: [newSlide()],
  };
}
function makeProject(name, base) {
  const language = $("contentLang").value;
  const p = PF.validate({
    schemaVersion: "1.0",
    project: {
      id: uid(),
      name,
      baseUrl: PF.baseUrl(base),
      language,
      direction: language === "ar" ? "rtl" : "ltr",
    },
    pages: [newPage()],
  });
  state.projects.push(p);
  state.selected = p.project.id;
  pageId = p.pages[0].id;
  slideId = p.pages[0].slides[0].id;
  auto = false;
  persist();
  render();
}
function saveForm(quiet = false) {
  clearTimeout(editTimer);
  if (!dirty) return true;
  const p = page(),
    s = slide(),
    pr = current();
  if (!p || !s) return true;
  try {
    const temp = structuredClone(pr),
      tp = temp.pages.find((x) => x.id === p.id),
      ts = tp.slides.find((x) => x.id === s.id);
    const old = tp.routePattern;
    tp.title = $("pageTitle").value;
    tp.routePattern = $("pattern").value;
    for (const x of temp.pages)
      if (x.nextRoute === old) x.nextRoute = tp.routePattern;
    ts.title = $("title").value;
    ts.points = readPoints();
    ts.estimatedMinutes = $("minutes").valueAsNumber;
    ts.markdown = $("markdown").value;
    ts.presenterNotes = $("notes").value;
    ts.checklist = $("check")
      .value.split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    const valid = PF.validate(temp);
    if (JSON.stringify(s.checklist) !== JSON.stringify(ts.checklist))
      delete state.checks[pr.project.id + ":" + s.id];
    state.projects[state.projects.indexOf(pr)] = valid;
    dirty = false;
    persist();
    renderPages();
    publish();
    if (!quiet || $("message").className === "error")
      message("تم الحفظ / Saved");
    return true;
  } catch (e) {
    message(e.message, true);
    return false;
  }
}
function selectPage(id) {
  if (!saveForm(true)) return;
  pageId = id;
  slideId = page()?.slides[0]?.id || "";
  renderPages();
  renderEditor();
  publish();
}
function selectProject(id) {
  if (!saveForm(true)) {
    $("projects").value = state.selected;
    return;
  }
  state.selected = id;
  pageId = current()?.pages[0]?.id || "";
  slideId = page()?.slides[0]?.id || "";
  persist();
  render();
  if (auto) route(activeUrl);
}
function renderPages() {
  const box = $("pages");
  box.replaceChildren();
  for (const p of current()?.pages || []) {
    const b = document.createElement("button");
    b.className = "nav" + (pageId === p.id ? " active" : "");
    b.textContent = p.title + " · ";
    const rt = document.createElement("span");
    rt.dir = "ltr";
    rt.textContent = p.routePattern;
    b.append(rt);
    b.onclick = () => {
      auto = false;
      selectPage(p.id);
      updateMode();
    };
    box.append(b);
  }
}
function renderEditor() {
  const p = page(),
    s = slide();
  $("editor").hidden = !s || !p;
  if (!s || !p) return;
  renderPoints(s.points);
  $("minutes").value = s.estimatedMinutes;
  $("pageTitle").value = p.title;
  $("pattern").value = p.routePattern;
  $("slides").replaceChildren(...p.slides.map((x) => option(x.id, x.title)));
  $("slides").value = s.id;
  $("title").value = s.title;
  $("markdown").value = s.markdown;
  $("notes").value = s.presenterNotes;
  $("check").value = s.checklist.join("\n");
  window.renderMarkdown($("preview"), s.markdown);
  renderImages();
  dirty = false;
}
function renderImages() {
  const box = $("images");
  box.replaceChildren();
  for (const [i, src] of (slide()?.images || []).entries()) {
    const row = document.createElement("div"),
      img = document.createElement("img"),
      b = document.createElement("button");
    img.src = src;
    img.className = "notes-img";
    img.style.maxHeight = "100px";
    b.textContent = "Remove image";
    b.onclick = () => {
      if (!saveForm(true)) return;
      slide().images.splice(i, 1);
      persist();
      renderImages();
      publish();
    };
    row.append(img, b);
    box.append(row);
  }
}
window.flushWorkspace = async () => {
  if (
    !saveForm(true) &&
    !confirm("تجاهل تعديلات غير صالحة؟ Discard invalid edits?")
  )
    return false;
  try {
    await writeQueue;
    return true;
  } catch {
    return confirm(
      "تعذّر حفظ البيانات. هل تريد الخروج دون حفظ؟ Quit without saving?",
    );
  }
};
function updateMode() {
  $("resume").classList.toggle("primary", auto);
  $("routeState").textContent = auto
    ? "Auto · " + (activeUrl || "—")
    : "Manual · " + (page()?.routePattern || "—");
}
function render() {
  updateMode();
  document.body.classList.toggle("light", state.theme === "light");
  document.documentElement.lang = state.ui;
  document.documentElement.dir = state.ui === "en" ? "ltr" : "rtl";
  $("language").textContent = state.ui === "en" ? "AR" : "EN";
  const en = state.ui === "en";
  const labels = {
    projectsLabel: ["المشروعات", "Projects"],
    pagesLabel: ["الصفحات", "Pages"],
    generatorLabel: ["مولد البرومبت الإنجليزي", "English prompt generator"],
    routeLabel: ["الرابط الحالي", "Current route"],
    editLabel: ["محرر الشرح", "Presentation editor"],
    present: ["ابدأ العرض", "Present"],
    newProject: ["+ جديد", "+ New"],
    export: ["تصدير JSON", "Export JSON"],
    import: ["استيراد JSON", "Import JSON"],
    rehearse: ["بروفة الخصوصية", "Privacy rehearsal"],
    erase: ["حذف المشروع", "Delete project"],
    addPoint: ["+ نقطة", "+ Point"],
    pointTitle: ["نقاط الشرح الخاصة", "Private points"],
    pointHelp: [
      "الموقع كنسبة من اليسار X ومن الأعلى Y في مساحة الشاشة. النقاط ثابتة عند التمرير.",
      "Work area percentages from left X and top Y. Points stay fixed while scrolling.",
    ],
    newPage: ["+ صفحة", "+ Page"],
    extension: ["مجلد إضافة Chrome", "Chrome extension folder"],
    native: ["ربط Windows", "Windows bridge"],
    generate: ["توليد البرومبت", "Generate prompt"],
    copy: ["نسخ", "Copy"],
    saveProject: ["حفظ إعدادات المشروع", "Save project settings"],
    manualMatch: ["مطابقة", "Match"],
    resume: ["تلقائي", "Auto sync"],
    newSlide: ["+ شريحة", "+ Slide"],
    deleteSlide: ["حذف الشريحة", "Delete slide"],
    deletePage: ["حذف الصفحة", "Delete page"],
    saveSlide: ["حفظ الشرح", "Save notes"],
  };
  for (const [id, l] of Object.entries(labels))
    $(id).textContent = l[en ? 1 : 0];
  $("projects").replaceChildren(
    ...state.projects.map((p) => option(p.project.id, p.project.name)),
  );
  $("projects").value = state.selected;
  $("name").value = current()?.project.name || "";
  $("base").value = current()?.project.baseUrl || "";
  $("contentLang").value = current()?.project.language || "ar";
  renderPages();
  renderEditor();
  publish();
  localize(en);
  setStatus(status);
}
function localize(en) {
  const pairs = {
    name: ["اسم المشروع", "Project name"],
    base: ["رابط الموقع الأساسي", "Base URL"],
    contentLang: ["لغة الشرح", "Language"],
    duration: ["مدة العرض بالدقائق", "Duration (minutes)"],
    pageTitle: ["عنوان الصفحة", "Page title"],
    pattern: ["مسار الصفحة", "Route pattern"],
    slides: ["الشريحة", "Slide"],
    title: ["عنوان الشريحة", "Slide title"],
    minutes: ["المدة بالدقائق", "Minutes"],
    notes: ["ملاحظات خاصة للمقدّم", "Private presenter notes"],
    check: ["خطوات العرض، خطوة في كل سطر", "Checklist (one per line)"],
    image: ["صورة محلية اختيارية", "Optional local image"],
    preview: ["المعاينة المباشرة", "Live preview"],
  };
  for (const [id, pair] of Object.entries(pairs)) {
    const label = $(id).previousElementSibling;
    if (label?.tagName === "LABEL") {
      label.textContent = pair[en ? 1 : 0];
      label.htmlFor = id;
    }
  }
  $("saveSlide").nextElementSibling.textContent = en
    ? "Auto-save after editing"
    : "حفظ تلقائي بعد التعديل";
  $("prompt").previousElementSibling.textContent = en
    ? "English prompt"
    : "عرض البرومبت الإنجليزي";
}
function publish() {
  const p = page(),
    s = slide(),
    pr = current();
  const key = pr && s ? pr.project.id + ":" + s.id : "";
  const view =
    p && s
      ? {
          projectId: pr.project.id,
          project: pr.project.name,
          page: p.title,
          slide: s,
          index: p.slides.indexOf(s),
          total: p.slides.length,
          route: p.routePattern,
          url: auto ? activeUrl : "",
          checks: state.checks[key] || [],
          theme: state.theme,
          direction: pr.project.direction,
          ui: state.ui,
        }
      : null;
  api?.call("publish", view).catch((e) => message(e.message, true));
}
function route(url) {
  $("resume").classList.toggle("primary", auto);
  activeUrl = url || "";
  if (auto && !saveForm(true)) {
    api?.call("publish", null);
    return;
  }
  const p = auto && current() ? PF.match(current(), activeUrl) : null;
  $("routeState").textContent =
    (auto ? "Auto sync · " : "Manual · ") +
    (activeUrl || "No active URL") +
    (auto ? (p ? " · " + p.title : " · No match") : "");
  if (!auto) {
    updateMode();
    return;
  }
  if (p) {
    if (pageId !== p.id) selectPage(p.id);
    else publish();
  } else {
    pageId = "";
    slideId = "";
    renderPages();
    renderEditor();
    publish();
  }
}
function advance(dir) {
  if (!saveForm(true)) return;
  const p = page(),
    s = slide();
  if (!p || !s) return;
  const i = p.slides.indexOf(s) + dir;
  if (i >= 0 && i < p.slides.length) {
    slideId = p.slides[i].id;
    renderEditor();
    publish();
  }
}
function setStatus(v) {
  status = v;
  $("privacy").textContent = v.supported
    ? "Windows capture exclusion enabled when available. Test with an actual Meet participant before presenting; prefer sharing a Chrome tab."
    : "Capture exclusion is not verified on this platform. Share a browser tab, not the entire display.";
  if (state.ui === "ar")
    $("privacy").textContent = v.supported
      ? "طُلب استبعاد نوافذ البرنامج من الالتقاط. شارك تبويب الموقع واختبر البروفة من جهاز آخر."
      : "حماية الالتقاط غير مؤكدة في هذا النظام. شارك تبويب الموقع فقط.";
  if (v.unavailable?.length)
    $("privacy").textContent += " · Unavailable: " + v.unavailable.join(", ");
}
function insertProject(raw) {
  const p = PF.validate(raw);
  const existing = state.projects.find((x) => x.project.id === p.project.id);
  if (existing) {
    if (
      !confirm(
        "Replace this project with imported content? Export a backup first.",
      )
    )
      return;
    state.projects[state.projects.indexOf(existing)] = p;
    clearChecks(p.project.id);
  } else state.projects.push(p);
  state.selected = p.project.id;
  pageId = p.pages[0].id;
  slideId = p.pages[0].slides[0].id;
  auto = false;
  persist();
  render();
  message("Imported " + p.pages.length + " pages");
}
async function init() {
  try {
    db = await openDB();
    const saved = await readDB();
    if (saved && Array.isArray(saved.projects)) {
      state = { ...state, ...saved, projects: saved.projects.map(PF.validate) };
      if (!current()) state.selected = state.projects[0]?.project.id || "";
    }
    pageId = current()?.pages[0]?.id || "";
    slideId = page()?.slides[0]?.id || "";
    render();
    if (api) {
      const data = await api.call("initial");
      setStatus(data.status);
      if (data.at) {
        routeAt = data.at;
        route(data.url);
      } else {
        auto = false;
        updateMode();
      }
    } else setStatus({ supported: false });
  } catch (e) {
    message("Local storage: " + e.message, true);
  }
}
$("projects").onchange = () => selectProject($("projects").value);
$("newProject").onclick = () => {
  if (!saveForm(true)) return;
  try {
    makeProject(
      $("name").value.trim() || "New project",
      $("base").value || "http://localhost:3000",
    );
  } catch (e) {
    message(e.message, true);
  }
};
$("saveProject").onclick = () => {
  if (!saveForm(true)) return;
  try {
    if (!current()) {
      makeProject($("name").value || "New project", $("base").value);
      return;
    }
    const p = structuredClone(current());
    p.project.name = $("name").value;
    p.project.baseUrl = $("base").value;
    p.project.language = $("contentLang").value;
    p.project.direction = p.project.language === "ar" ? "rtl" : "ltr";
    state.projects[state.projects.indexOf(current())] = PF.validate(p);
    persist();
    render();
    message("Saved");
  } catch (e) {
    message(e.message, true);
  }
};
$("generate").onclick = () => {
  try {
    const d = Number($("duration").value);
    if (d < 1 || d > 1440 || !Number.isFinite(d))
      throw Error("Invalid duration");
    $("prompt").value = PF.prompt($("base").value, $("contentLang").value, d);
    $("prompt").parentElement.open = true;
    message("Prompt ready");
  } catch (e) {
    message(e.message, true);
  }
};
$("copy").onclick = async () => {
  try {
    if (!$("prompt").value) throw Error("Generate prompt first");
    await navigator.clipboard.writeText($("prompt").value);
    message("Copied");
  } catch (e) {
    $("prompt").focus();
    $("prompt").select();
    message("Select and copy with Ctrl+C: " + e.message, true);
  }
};
$("import").onclick = () => {
  $("file").click();
};
$("file").onchange = async () => {
  try {
    if (!saveForm(true)) return;
    const f = $("file").files[0];
    if (!f || f.size > 20000000) throw Error("Max file size 20 MB");
    insertProject(JSON.parse(await f.text()));
  } catch (e) {
    message(e.message, true);
  } finally {
    $("file").value = "";
  }
};
$("export").onclick = () => {
  if (!saveForm(true) || !current()) return;
  const a = document.createElement("a"),
    u = URL.createObjectURL(
      new Blob([JSON.stringify(current())], { type: "application/json" }),
    );
  a.href = u;
  a.download = "presentflow.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};
$("newPage").onclick = () => {
  if (!saveForm(true) || !current()) return;
  if (current().pages.length >= 500) return message("Max 500 pages", true);
  const p = newPage();
  p.routePattern = "/page-" + uid().slice(0, 8);
  current().pages.push(p);
  auto = false;
  pageId = p.id;
  slideId = p.slides[0].id;
  persist();
  render();
};
$("newSlide").onclick = () => {
  if (!saveForm(true) || !page()) return;
  if (page().slides.length >= 200) return message("Max 200 slides", true);
  const s = newSlide();
  page().slides.push(s);
  slideId = s.id;
  persist();
  renderEditor();
  publish();
};
$("deleteSlide").onclick = () => {
  if (
    !saveForm(true) ||
    !page() ||
    page().slides.length < 2 ||
    !confirm("Delete slide?")
  )
    return;
  page().slides = page().slides.filter((s) => s.id !== slideId);
  slideId = page().slides[0].id;
  persist();
  renderEditor();
  publish();
};
$("deletePage").onclick = () => {
  if (
    !saveForm(true) ||
    !page() ||
    !current() ||
    current().pages.length < 2 ||
    !confirm("Delete page?")
  )
    return;
  const r = page().routePattern;
  current().pages = current().pages.filter((p) => p.id !== pageId);
  for (const p of current().pages) if (p.nextRoute === r) p.nextRoute = "";
  pageId = current().pages[0].id;
  slideId = page().slides[0].id;
  persist();
  render();
};
$("slides").onchange = () => {
  const requested = $("slides").value;
  if (!saveForm(true)) {
    $("slides").value = slideId;
    return;
  }
  slideId = requested;
  renderEditor();
  publish();
};
for (const id of [
  "pageTitle",
  "pattern",
  "title",
  "markdown",
  "notes",
  "check",
  "minutes",
  "points",
])
  $(id).addEventListener("input", () => {
    dirty = true;
    clearTimeout(editTimer);
    editTimer = setTimeout(() => saveForm(true), 600);
    if (id === "markdown")
      window.renderMarkdown($("preview"), $("markdown").value);
  });
document.querySelectorAll("[data-format]").forEach(
  (b) =>
    (b.onclick = () => {
      const t = $("markdown");
      t.setRangeText(b.dataset.format, t.selectionStart, t.selectionEnd, "end");
      t.dispatchEvent(new Event("input"));
      t.focus();
    }),
);
$("saveSlide").onclick = () => saveForm();
$("image").onchange = () => {
  const f = $("image").files[0];
  if (
    !f ||
    f.size > 2700000 ||
    !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(f.type)
  ) {
    message("Image must be PNG/JPEG/WebP/GIF under 2.7 MB", true);
    return;
  }
  if (!saveForm(true) || !slide()) return;
  const projectId = state.selected,
    id = slideId,
    fr = new FileReader();
  fr.onload = () => {
    if (slideId !== id || state.selected !== projectId) return;
    try {
      if (slide().images.length >= 20) throw Error("Max 20 images");
      const temp = structuredClone(current());
      temp.pages
        .find((x) => x.id === pageId)
        .slides.find((x) => x.id === id)
        .images.push(fr.result);
      state.projects[state.projects.indexOf(current())] = PF.validate(temp);
      persist();
      renderImages();
      publish();
    } catch (e) {
      message(e.message, true);
    }
  };
  fr.readAsDataURL(f);
  $("image").value = "";
};
$("manualMatch").onclick = () => {
  if (!saveForm(true)) return;
  const last = activeUrl;
  auto = true;
  route($("manualUrl").value);
  auto = false;
  activeUrl = last;
  updateMode();
  publish();
};
$("resume").onclick = () => {
  if (!saveForm(true)) return;
  auto = true;
  route(activeUrl);
};
$("present").onclick = () => {
  if (!saveForm(true)) return;
  if (!slide()) {
    message("Select or import a page first", true);
    return;
  }
  if (!api) {
    message("Desktop app required", true);
    return;
  }
  if (
    !confirm(
      "شارك تبويب الموقع فقط. تأكد من البروفة بجهاز آخر قبل العرض. متابعة؟\nShare only the site tab. Confirm receiver-side rehearsal. Continue?",
    )
  )
    return;
  publish();
  api.call("present");
};
$("extension").onclick = () => api?.call("extension-folder");
$("native").onclick = () => api?.call("native-folder");
$("theme").onclick = () => {
  if (!saveForm(true)) return;
  state.theme = state.theme === "dark" ? "light" : "dark";
  persist();
  render();
};
$("language").onclick = () => {
  if (!saveForm(true)) return;
  state.ui = state.ui === "ar" ? "en" : "ar";
  persist();
  render();
};
api?.on("route", (v) => {
  routeAt = v.at;
  $("connection").textContent = v.url
    ? "URL connected"
    : "No matching active tab";
  route(v.url);
});
api?.on("status", setStatus);
api?.on("bridge-error", (e) => message(e, true));
api?.on("presentation-action", (a) => {
  if (a.type === "next") advance(1);
  else if (a.type === "prev") advance(-1);
  else if (
    a.type === "check" &&
    slide() &&
    Number.isInteger(a.index) &&
    a.index >= 0 &&
    a.index < slide().checklist.length
  ) {
    const key = current().project.id + ":" + slideId;
    const s = new Set(state.checks[key] || []);
    a.value ? s.add(a.index) : s.delete(a.index);
    state.checks[key] = [...s];
    persist();
    publish();
  }
});
setInterval(() => {
  if (routeAt && Date.now() - routeAt > 90000) {
    routeAt = 0;
    $("connection").textContent = "Sync stale";
    route("");
  }
}, 10000);
window.addEventListener("beforeunload", (e) => {
  if (!saveForm(true) && !confirm("Discard invalid edits?")) {
    e.preventDefault();
    e.returnValue = false;
  }
});
function clearChecks(id) {
  for (const k of Object.keys(state.checks))
    if (k.startsWith(id + ":")) delete state.checks[k];
}
$("erase").onclick = () => {
  if (
    !current() ||
    !confirm("حذف المشروع وملاحظات الاجتماع؟ Delete project and meeting notes?")
  )
    return;
  clearChecks(state.selected);
  localStorage.removeItem("meeting:" + state.selected);
  state.projects = state.projects.filter(
    (x) => x.project.id !== state.selected,
  );
  dirty = false;
  auto = false;
  selectProject(state.projects[0]?.project.id || "");
};
function readPoints() {
  return [...$("points").children].map((row) => ({
    x: row.querySelector(".x").valueAsNumber,
    y: row.querySelector(".y").valueAsNumber,
    text: row.querySelector("textarea").value,
  }));
}
function changedPoints() {
  $("points").dispatchEvent(new Event("input"));
}
function renderPoints(items = []) {
  $("points").replaceChildren();
  for (const [index, point] of items.entries()) {
    const row = document.createElement("div");
    row.className = "row";
    const num = document.createElement("strong");
    num.textContent = index + 1;
    row.append(num);
    for (const axis of ["x", "y"]) {
      const label = document.createElement("label");
      label.textContent = axis.toUpperCase() + " %";
      const field = document.createElement("input");
      field.type = "number";
      field.className = axis;
      field.min = 0;
      field.max = 100;
      field.step = "any";
      field.value = point[axis];
      label.append(field);
      row.append(label);
    }
    const text = document.createElement("textarea");
    text.value = point.text;
    text.maxLength = 4000;
    text.className = "point-copy";
    text.dir = "auto";
    text.placeholder = "Markdown";
    row.append(text);
    const remove = document.createElement("button");
    remove.textContent = "×";
    remove.title = "Remove point";
    remove.onclick = () => {
      const all = readPoints();
      all.splice(index, 1);
      renderPoints(all);
      changedPoints();
    };
    row.append(remove);
    $("points").append(row);
  }
}
$("addPoint").onclick = () => {
  const items = readPoints();
  if (items.length >= 12) return message("Max 12 points", true);
  items.push({
    x: 12 + Math.floor(items.length / 4) * 20,
    y: 16 + (items.length % 4) * 20,
    text: state.ui === "ar" ? "نقطة شرح" : "Talking point",
  });
  renderPoints(items);
  changedPoints();
  $("points").lastElementChild.querySelector("textarea").select();
};
$("rehearse").onclick = () => {
  if (api) api.call("present", true);
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") api?.call("panic");
});
init();
