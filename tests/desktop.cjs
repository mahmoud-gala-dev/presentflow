// A private, disposable Electron profile. No global shortcuts or native registration.
const { app, BrowserWindow } = require("electron");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "presentflow-test-"));
app.setPath("userData", dir);
const errors = [];
app.on("web-contents-created", (_, wc) =>
  wc.on("console-message", (d) => {
    if (d.level === "error" || d.level === 3) errors.push(d.message);
  }),
);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (w, js) => w.webContents.executeJavaScript(js, true);
async function until(fn, label) {
  for (let i = 0; i < 100; i++) {
    if (await fn()) return;
    await delay(70);
  }
  throw Error("Timeout — " + label);
}
async function main() {
  const {
    manager: m,
    overlay: o,
    route,
    openManager,
    panic,
  } = await require("../app/main.cjs")(true);
  const M = (s) => run(m, s),
    O = (s) => run(o, s);
  await until(
    () =>
      m.isVisible() && !m.webContents.isLoading() && !o.webContents.isLoading(),
    "windows",
  );
  await until(() => M("typeof db!=='undefined'&&!!db"), "IndexedDB");
  await M(
    "$('name').value='Client';$('base').value='https://example.org/app';$('saveProject').click();$('generate').click()",
  );
  assert.ok(await M("$('prompt').value.includes('https://example.org/app')"));
  const edit = async (form) =>
    M(
      "for(const [id,value] of Object.entries(" +
        JSON.stringify(form) +
        ')){$(id).value=value;$(id).dispatchEvent(new Event("input"))};saveForm()',
    );
  assert.ok(
    await edit({
      pageTitle: "الأصول",
      pattern: "/assets",
      title: "الأولى",
      markdown: "## عنوان\n**قيمة**\n- خطوة\n<img src=x onerror=alert(1)>",
      notes: "خاص",
      check: "شرح\nنهاية",
      minutes: "2",
    }),
  );
  assert.equal(
    await M("$('preview').querySelector('strong').textContent"),
    "قيمة",
  );
  assert.equal(await M("$('preview').querySelectorAll('img').length"), 0);
  await M(
    "$('addPoint').click();$('points').querySelector('textarea').value='**بطاقة**';saveForm();$('newSlide').click()",
  );
  assert.ok(await edit({ title: "الثانية", markdown: "عرض آخر" }));
  await M("$('newPage').click()");
  assert.ok(await edit({ title: "تفاصيل", pattern: "/assets/:id" }));
  await M("writeQueue.then(()=>true)");
  console.log(
    "PASS editor, Markdown safety, slides, markers and IndexedDB writes",
  );
  m.reload();
  await delay(300);
  await until(
    () =>
      !m.webContents.isLoading() &&
      M(
        "typeof state!=='undefined'&&state.projects.length===1&&$('points').children.length===1",
      ),
    "reload",
  );
  await M("$('resume').click()");
  route("https://example.org/app/assets");
  await until(() => O("$('title').textContent==='الأولى'"), "sync");
  await M("window.confirm=()=>true;$('present').click()");
  const marker = () =>
    BrowserWindow.getAllWindows().find((w) => w !== m && w !== o);
  await until(
    async () =>
      o.isVisible() &&
      !m.isVisible() &&
      marker()?.isVisible() &&
      (await run(marker(), "document.getElementById('pin').textContent==='1'")),
    "visible marker",
  );
  await run(marker(), "document.getElementById('pin').click()");
  await until(
    () =>
      run(
        marker(),
        "!document.getElementById('card').hidden&&document.querySelector('strong').textContent==='بطاقة'",
      ),
    "popup",
  );
  assert.ok(marker().getBounds().width >= 300);
  await run(marker(), "document.getElementById('pin').click()");
  await until(() => marker().getBounds().width === 42, "collapse");
  console.log(
    "PASS reload, synced route, presenter window and separate interactive point",
  );
  await O(
    "$('meeting').value='meeting 501';$('meeting').dispatchEvent(new Event('input'));$('checklist').querySelector('input').click()",
  );
  await until(() => O("$('progress').textContent==='1 / 2'"), "checks");
  await O("$('next').click()");
  await until(
    () => !marker() && O("$('title').textContent==='الثانية'"),
    "next",
  );
  await O("$('prev').click()");
  await until(
    () =>
      O(
        "$('title').textContent==='الأولى'&&$('progress').textContent==='1 / 2'",
      ),
    "previous",
  );
  await O(
    "$('mode').click();$('auto').click();$('font').value=22;$('font').oninput();$('opacity').oninput();$('click').click()",
  );
  await until(
    () =>
      O(
        "status.clickThrough&&scrolling&&document.body.classList.contains('compact')&&$('scroll').style.fontSize==='22px'",
      ),
    "controls",
  );
  await O("$('click').click();$('auto').click();$('mode').click()");
  await until(
    () =>
      O(
        "!status.clickThrough&&!scrolling&&document.body.classList.contains('teleprompter')",
      ),
    "restore",
  );
  route("https://example.org/app/assets/742");
  await until(() => O("$('title').textContent==='تفاصيل'"), "dynamic");
  route("");
  await until(
    () =>
      O("view===null&&$('meeting').value===''&&$('content').innerText===''"),
    "clear",
  );
  route("https://example.org/app/assets");
  await until(() => O("$('meeting').value==='meeting 501'"), "restore meeting");
  console.log(
    "PASS checklist, next/previous, modes, scrolling, font, click-through state, dynamic route, clearing and meeting notes",
  );
  await O("$('hide').click()");
  await until(() => !m.isVisible() && !o.isVisible() && !marker(), "hide all");
  openManager();
  await M("$('rehearse').click()");
  await until(
    () =>
      o.isVisible() &&
      marker()?.isVisible() &&
      O("$('title').textContent.includes('4826')&&$('quick').hidden"),
    "rehearse",
  );
  route("https://example.org/app/assets/15");
  await delay(200);
  assert.ok(await O("$('title').textContent.includes('4826')"));
  panic();
  assert.ok(!marker() && !o.isVisible() && !m.isVisible());
  console.log("PASS hide, rehearsal isolation and panic");
  openManager();
  await M("$('language').click();$('theme').click()");
  assert.equal(await M("document.documentElement.dir"), "ltr");
  assert.ok(await M("document.body.classList.contains('light')"));
  await M(
    "$('manualUrl').value='https://example.org/app/assets';$('manualMatch').click()",
  );
  assert.ok(await M("!auto&&slide().title==='الأولى'"));
  await M(
    "$('pattern').value='/assets/:other';$('pattern').dispatchEvent(new Event('input'))",
  );
  assert.equal(await M("saveForm()"), false);
  assert.ok(await M("$('message').textContent.includes('Duplicate route')"));
  assert.ok(await edit({ pattern: "/inventory" }));
  await M(
    "$('title').value='حفظ فوري';$('title').dispatchEvent(new Event('input'))",
  );
  assert.ok(await M("window.flushWorkspace()"));
  assert.equal(
    await M("readDB().then(d=>d.projects[0].pages[0].slides[0].title)"),
    "حفظ فوري",
  );
  await M("$('deleteSlide').click();$('deletePage').click()");
  assert.equal(await M("current().pages.length"), 1);
  await M("$('erase').click()");
  assert.equal(await M("state.projects.length"), 0);
  console.log(
    "PASS language, theme, manual URL, invalid route handling, immediate flush, deletes",
  );
  assert.deepEqual(errors, []);
}
const timeout = setTimeout(() => {
  console.error("FAIL test timeout");
  app.exit(1);
}, 50000);
main()
  .then(() => {
    clearTimeout(timeout);
    console.log("PASS Electron UI suite");
    app.exit(0);
  })
  .catch((e) => {
    console.error("FAIL", e, errors);
    app.exit(1);
  });
app.on("quit", () => {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
});
