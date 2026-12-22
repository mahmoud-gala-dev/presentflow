"use strict";
const $ = (id) => document.getElementById(id),
  api = window.desktop;
let view = null,
  status = {},
  scrolling = false,
  mode = 0,
  start = Date.now(),
  slideKey = "";
function draw(v) {
  loadMeeting(v);
  view = v;
  document.body.classList.toggle("light", v?.theme === "light");
  document.documentElement.dir = v?.direction || "rtl";
  const nextKey = JSON.stringify([v?.projectId, v?.slide?.id]);
  if (slideKey !== nextKey) {
    $("scroll").scrollTop = 0;
    slideKey = nextKey;
  }
  $("route").textContent = v?.url || v?.route || "";
  $("page").textContent = v?.page || "";
  $("title").textContent = v?.slide?.title || "لا يوجد شرح لهذا الرابط";
  $("meta").textContent = v?.slide?.estimatedMinutes
    ? v.slide.estimatedMinutes + " min"
    : "";
  window.renderMarkdown($("content"), v?.slide?.markdown || "");
  $("images").replaceChildren();
  for (const src of v?.slide?.images || []) {
    if (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(src)) continue;
    const img = document.createElement("img");
    img.className = "notes-img";
    img.src = src;
    $("images").append(img);
  }
  $("note").textContent = v?.slide?.presenterNotes || "";
  $("note").hidden = !v?.slide?.presenterNotes;
  $("checklist").replaceChildren();
  const list = v?.slide?.checklist || [],
    checks = v?.checks || [];
  for (const [i, t] of list.entries()) {
    const l = document.createElement("label"),
      c = document.createElement("input"),
      span = document.createElement("span");
    l.className = "check";
    c.type = "checkbox";
    c.checked = checks.includes(i);
    span.textContent = t;
    c.onchange = () =>
      api.call("action", { type: "check", index: i, value: c.checked });
    l.append(c, span);
    $("checklist").append(l);
  }
  const n = list.filter((_, i) => checks.includes(i)).length;
  $("bar").style.width = (list.length ? (n / list.length) * 100 : 0) + "%";
  $("progress").textContent = n + " / " + list.length;
  $("counter").textContent = v ? v.index + 1 + " / " + v.total : "—";
  $("prev").disabled = !v || v.index === 0;
  $("next").disabled = !v || v.index >= v.total - 1;
}
function protection(s) {
  status = s;
  $("protection").textContent =
    s.supported && s.protected ? "Exclusion requested" : "Not verified";
  $("warning").textContent = s.clickThrough
    ? "Click-through enabled. Ctrl+Shift+X restores controls."
    : "Use Chrome tab sharing. Full-display exclusion must be tested with a second participant.";
  $("click").textContent = s.clickThrough ? "Clicks off" : "Pass clicks";
}
$("workspace").onclick = () => api.call("open-manager");
$("hide").onclick = () => api.call("hide-overlay");
$("prev").onclick = () => api.call("action", { type: "prev" });
$("next").onclick = () => api.call("action", { type: "next" });
$("click").onclick = () => api.call("toggle-click");
$("opacity").oninput = () =>
  api.call("appearance", { opacity: Number($("opacity").value) / 100 });
$("font").oninput = () => {
  $("scroll").style.fontSize = $("font").value + "px";
};
$("auto").onclick = () => {
  scrolling = !scrolling;
  $("auto").textContent = scrolling ? "Pause" : "Scroll";
};
$("mode").onclick = () => {
  mode = (mode + 1) % 3;
  document.body.classList.toggle("compact", mode === 1);
  document.body.classList.toggle("teleprompter", mode === 2);
  $("mode").textContent = ["Mode", "Focus", "Teleprompter"][mode];
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    scrolling = false;
    $("auto").textContent = "Scroll";
  }
});
setInterval(() => {
  if (scrolling) $("scroll").scrollBy(0, Number($("speed").value));
}, 70);
setInterval(() => {
  const n = Math.floor((Date.now() - start) / 1000);
  $("clock").textContent =
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0");
}, 500);

let meetingId = "";
function loadMeeting(v) {
  const key = v?.projectId ? "meeting:" + v.projectId : "";
  if (meetingId !== key) {
    $("quick").open = false;
    $("meeting").value = key ? localStorage.getItem(key) || "" : "";
    $("saved").textContent = "";
    meetingId = key;
  }
  $("quick").hidden = !key;
}
$("meeting").oninput = () => {
  try {
    if (meetingId) {
      localStorage.setItem(meetingId, $("meeting").value);
      $("saved").textContent = "محفوظ محليًا · Saved locally";
    }
  } catch {
    $("saved").textContent = "تعذر الحفظ · Save failed";
  }
};
api.on("start-session", () => {
  start = Date.now();
  $("scroll").scrollTop = 0;
  $("quick").open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") api.call("panic");
});

api.on("view", draw);
api.on("status", protection);
api.call("initial").then((d) => {
  draw(d.view);
  protection(d.status);
});
