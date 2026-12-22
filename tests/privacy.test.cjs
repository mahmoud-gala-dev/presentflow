const test = require("node:test"),
  assert = require("node:assert/strict");
const PF = require("../shared/core.js"),
  { points, bounds } = require("../shared/points.js"),
  clean = require("../extension/route.js");
const base = "https://site.example/app";
const fresh = () => structuredClone(require("../examples/demo.json"));
test("accept only a configured site and path boundary", () => {
  assert.equal(clean(base + "/page", base), base + "/page");
  for (const s of [
    "https://site.example/app2",
    "http://site.example/app",
    "https://site.example.fake/app",
    "chrome://settings",
    "https://user:pwd@site.example/app",
    null,
  ])
    assert.equal(clean(s, base), "");
});
test("strip token query and sensitive hash, preserve route filters", () => {
  assert.equal(
    clean(
      base + "?access_token=bad&mode=active&userPassword=a#id_token=b",
      base,
    ),
    base + "?mode=active",
  );
  assert.equal(clean(base + "#/orders", base), base + "#/orders");
});
test("reject urls over message limit", () =>
  assert.equal(clean(base + "/" + "a".repeat(8300), base), ""));
test("no website content scripts or website injection permissions", () => {
  const m = require("../extension/manifest.json");
  assert.equal(m.content_scripts, undefined);
  assert.ok(!m.permissions.includes("scripting"));
  assert.equal(m.host_permissions, undefined);
});
test("private markers round trip with Arabic Markdown", () => {
  const p = fresh();
  p.pages[0].slides[0].points = [{ x: 23.5, y: 100, text: "**نص**" }];
  assert.deepEqual(
    PF.validate(p).pages[0].slides[0].points,
    p.pages[0].slides[0].points,
  );
});
test("reject malformed and excessive marker data", () => {
  const p = { x: 0, y: 10, text: "hello" };
  for (const bad of [
    [null],
    [{ ...p, x: NaN }],
    [{ ...p, y: -1 }],
    [{ ...p, x: 101 }],
    [{ ...p, text: " " }],
    [{ ...p, text: "a".repeat(4001) }],
    Array(13).fill(p),
  ])
    assert.throws(() => points(bad));
});
test("expanded popup stays on screen including negative display positions", () => {
  const a = { x: -1920, y: 100, width: 1920, height: 1040 };
  for (const x of [0, 50, 100])
    for (const y of [0, 50, 100])
      for (const expanded of [true, false]) {
        const b = bounds(a, { x, y }, expanded);
        assert.ok(
          b.x >= a.x &&
            b.y >= a.y &&
            b.x + b.width <= 0 &&
            b.y + b.height <= 1140,
        );
      }
});
test("reject repeated wildcards and ambiguous route signatures", () => {
  for (const s of ["/*/*", "/a//b", "/x/../b", "/a#b#c"])
    assert.throws(() => PF.routePattern(s));
  for (const r of ["/assets/", "/assets/:record"]) {
    const p = fresh();
    p.pages.push({
      title: "Test",
      routePattern: r,
      id: "zz",
      slides: [{ id: "zzz", title: "ok" }],
    });
    assert.throws(() => PF.validate(p), /Duplicate route/);
  }
});
test("Arabic route literals and hashes match escaped browser URLs", () => {
  const p = fresh();
  p.pages[0].routePattern = "/شرح#عنوان";
  p.pages.forEach((x) => (x.nextRoute = ""));
  assert.equal(
    PF.match(PF.validate(p), encodeURI("http://localhost:3000/شرح#عنوان")).id,
    p.pages[0].id,
  );
});
test("most constrained query wins regardless of order", () => {
  const p = fresh();
  for (const [i, r] of ["/assets?a=1", "/assets?a=1&b=2"].entries())
    p.pages.push({
      title: "Test",
      routePattern: r,
      id: "p" + i,
      slides: [{ id: "z" + i, title: "ok" }],
    });
  assert.equal(
    PF.match(PF.validate(p), "http://localhost:3000/assets?b=2&a=1").id,
    "p1",
  );
});
test("extension service worker serializes native sync, clears off-site and stops while disabled", async () => {
  const fs = require("node:fs"),
    vm = require("node:vm"),
    path = require("node:path");
  const events = {},
    sent = [],
    settings = { base, enabled: true };
  let url = base + "/assets?token=hidden",
    inFlight = 0,
    peak = 0;
  const listen = (k) => ({
    addListener(fn) {
      events[k] = fn;
    },
  });
  const chrome = {
    tabs: {
      query: async () => [{ url }],
      onActivated: listen("activate"),
      onUpdated: listen("updated"),
      onRemoved: listen("removed"),
    },
    windows: { onFocusChanged: listen("focus") },
    alarms: { create() {}, onAlarm: listen("alarm") },
    storage: {
      local: {
        get: async () => ({ ...settings }),
        set: async (d) => Object.assign(settings, d),
      },
    },
    runtime: {
      onInstalled: listen("install"),
      onStartup: listen("startup"),
      onMessage: listen("message"),
      async sendNativeMessage(host, m) {
        assert.equal(host, "com.presentflow.route");
        peak = Math.max(peak, ++inFlight);
        await new Promise((r) => setTimeout(r, 5));
        inFlight--;
        sent.push(m.url);
        return { ok: true };
      },
    },
  };
  const context = {
    chrome,
    importScripts() {},
    cleanRoute: clean,
    clearTimeout,
    setTimeout,
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../extension/background.js"), "utf8"),
    context,
  );
  const sync = () =>
    new Promise((resolve) => events.message({ type: "sync" }, {}, resolve));
  await Promise.all([sync(), sync()]);
  assert.equal(peak, 1);
  assert.deepEqual(sent, [base + "/assets", base + "/assets"]);
  url = "https://other.test";
  await sync();
  assert.equal(sent.at(-1), "");
  settings.enabled = false;
  await sync();
  events.alarm({ name: "sync" });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(sent.length, 4);
  assert.equal(settings.state, "Disabled");
});
