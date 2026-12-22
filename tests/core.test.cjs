const test = require("node:test"),
  assert = require("node:assert/strict"),
  PF = require("../shared/core.js"),
  demo = require("../examples/demo.json");
const fresh = () => structuredClone(demo);
test("valid demo and normalized base", () => {
  const x = PF.validate(fresh());
  assert.equal(x.pages.length, 3);
  assert.equal(x.project.baseUrl, "http://localhost:3000");
});
test("static route", () =>
  assert.equal(
    PF.match(PF.validate(fresh()), "http://localhost:3000/assets").id,
    "assets",
  ));
test("dynamic route", () =>
  assert.equal(
    PF.match(PF.validate(fresh()), "http://localhost:3000/assets/123").id,
    "assetdetails",
  ));
test("trailing slash", () =>
  assert.equal(
    PF.match(PF.validate(fresh()), "http://localhost:3000/assets/").id,
    "assets",
  ));
test("wrong origin", () =>
  assert.equal(
    PF.match(PF.validate(fresh()), "https://localhost:3000/assets"),
    null,
  ));
test("no match does not show stale notes", () =>
  assert.equal(
    PF.match(PF.validate(fresh()), "http://localhost:3000/private"),
    null,
  ));
test("base path boundary", () => {
  const d = fresh();
  d.project.baseUrl = "https://example.com/app";
  const p = PF.validate(d);
  assert.equal(PF.match(p, "https://example.com/app/assets").id, "assets");
  assert.equal(PF.match(p, "https://example.com/app2/assets"), null);
});
test("specific route wins over wildcard", () => {
  const d = fresh();
  d.pages.unshift({
    id: "wild",
    title: "Wild",
    routePattern: "/assets/*",
    slides: [{ id: "wild1", title: "Test", markdown: "" }],
  });
  assert.equal(
    PF.match(PF.validate(d), "http://localhost:3000/assets/12").id,
    "assetdetails",
  );
});
test("query-specific route wins", () => {
  const d = fresh();
  d.pages.push({
    id: "q",
    title: "Q",
    routePattern: "/assets?filter=active",
    slides: [{ id: "q1", title: "Test", markdown: "" }],
  });
  const p = PF.validate(d);
  assert.equal(
    PF.match(p, "http://localhost:3000/assets?filter=active&sort=desc").id,
    "q",
  );
  assert.equal(
    PF.match(p, "http://localhost:3000/assets?filter=all").id,
    "assets",
  );
});
test("hash route", () => {
  const d = fresh();
  d.pages.push({
    id: "h",
    title: "Hash",
    routePattern: "/#/settings",
    slides: [{ id: "h1", title: "Test", markdown: "" }],
  });
  assert.equal(
    PF.match(PF.validate(d), "http://localhost:3000/#/settings").id,
    "h",
  );
});
test("duplicate ids rejected", () => {
  const d = fresh();
  d.pages[1].id = d.pages[0].id;
  assert.throws(() => PF.validate(d), /Duplicate ID/);
});
test("broken next route rejected", () => {
  const d = fresh();
  d.pages[0].nextRoute = "/bad";
  assert.throws(() => PF.validate(d), /Unknown next route/);
});
test("duplicate route rejected", () => {
  const d = fresh();
  d.pages[1].routePattern = d.pages[0].routePattern;
  assert.throws(() => PF.validate(d), /Duplicate route/);
});
test("unsupported scheme rejected", () => {
  const d = fresh();
  d.project.baseUrl = "file:///secret";
  assert.throws(() => PF.validate(d), /HTTP/);
});
test("credentials rejected", () =>
  assert.throws(() => PF.baseUrl("https://someone:secret@example.com")));
test("bad wildcard and malformed parameter rejected", () => {
  for (const p of ["/a/*/b", "/a/:", "//bad", "/a/foo*"])
    assert.throws(() => PF.routePattern(p));
});
test("external image rejected", () => {
  const d = fresh();
  d.pages[0].slides[0].images = ["https://example.com/pixel.png"];
  assert.throws(() => PF.validate(d), /data URLs/);
});
test("SVG image rejected", () => {
  const d = fresh();
  d.pages[0].slides[0].images = ["data:image/svg+xml;base64,AAAA"];
  assert.throws(() => PF.validate(d));
});
test("empty pages or slides rejected", () => {
  const d = fresh();
  d.pages = [];
  assert.throws(() => PF.validate(d));
  const e = fresh();
  e.pages[0].slides = [];
  assert.throws(() => PF.validate(e));
});
test("embedded prompt includes supplied base, language, route patterns, no screenshots and schema", () => {
  const t = PF.prompt("http://localhost:8080/app", "ar", 45);
  for (const v of [
    "http://localhost:8080/app",
    "Arabic",
    "45 minutes",
    "Do not generate images",
    "routePattern",
    "schemaVersion",
    "presentflow.json",
  ])
    assert.ok(t.includes(v));
});
test("round trip import/export", () => {
  const a = PF.validate(fresh());
  assert.deepEqual(PF.validate(JSON.parse(JSON.stringify(a))), a);
});
