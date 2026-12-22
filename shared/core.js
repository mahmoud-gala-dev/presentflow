(function (root, factory) {
  const api = factory();
  if (typeof module === "object") module.exports = api;
  else root.PF = api;
})(globalThis, function () {
  "use strict";
  const { points } =
    typeof module === "object" ? require("./points.js") : globalThis.PFPoints;
  const MAX = 2000,
    IMG = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  function webUrl(raw) {
    const u = new URL(raw);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
      throw Error("HTTP(S) URL required");
    return u;
  }
  function baseUrl(raw) {
    const u = webUrl(raw);
    if (u.search || u.hash) throw Error("Base URL must not have query or hash");
    return u.href.replace(/\/$/, "");
  }
  function str(v, name, max = 100000) {
    if (typeof v !== "string" || v.length > max) throw Error("Invalid " + name);
    return v;
  }
  function required(v, name, max = 200) {
    str(v, name, max);
    if (!v.trim()) throw Error("Missing " + name);
    return v;
  }
  function array(v, name, max = MAX) {
    if (!Array.isArray(v) || v.length > max) throw Error("Invalid " + name);
    return v;
  }
  function minutes(v) {
    if (v == null) return 0;
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 1440)
      throw Error("Invalid minutes");
    return v;
  }
  function routePattern(v) {
    required(v, "route pattern", 2048);
    if (
      !v.startsWith("/") ||
      v.startsWith("//") ||
      v.includes("\\") ||
      /[\s]/.test(v)
    )
      throw Error("Invalid relative route");
    const path = v.split("?")[0].split("#")[0];
    if (
      path.split("/").filter((x) => x === "*").length > 1 ||
      path.includes("//") ||
      path.split("/").some((x) => [".", ".."].includes(x)) ||
      v.split("#").length > 2
    )
      throw Error("Invalid pattern: " + v);
    for (const part of path.split("/"))
      if (
        (part.includes("*") && part !== "*") ||
        (part === "*" && path.split("/").at(-1) !== "*") ||
        (part.startsWith(":") && !/^:[A-Za-z_][A-Za-z0-9_]*$/.test(part))
      )
        throw Error("Invalid pattern: " + v);
    return v;
  }
  function validate(raw) {
    if (
      !raw ||
      raw.schemaVersion !== "1.0" ||
      !raw.project ||
      typeof raw.project !== "object"
    )
      throw Error("Unsupported schemaVersion (required 1.0)");
    const project = {
      id:
        typeof raw.project.id === "string" && raw.project.id.trim()
          ? str(raw.project.id, "project ID", 200)
          : "project-" + Math.random().toString(36).slice(2),
      name: required(raw.project.name, "project name"),
      baseUrl: baseUrl(raw.project.baseUrl),
      language: raw.project.language === "en" ? "en" : "ar",
      direction: raw.project.direction === "ltr" ? "ltr" : "rtl",
    };
    const ids = new Set();
    function unique(id) {
      required(id, "ID");
      if (ids.has(id)) throw Error("Duplicate ID: " + id);
      ids.add(id);
      return id;
    }
    const patterns = new Set();
    const pages = array(raw.pages, "pages", 500).map((p) => {
      const route = routePattern(p.routePattern || p.urlPattern);
      const signature = route
        .replace(/\/(?=[?#]|$)/, "")
        .replace(/\/:\w+(?=\/|\?|#|$)/g, "/:");
      if (patterns.has(signature)) throw Error("Duplicate route " + route);
      patterns.add(signature);
      const slides = array(p.slides, "slides", 200).map((s) => ({
        id: unique(s.id),
        points: points(s.points),
        title: required(s.title, "slide title"),
        markdown: str(s.markdown ?? "", "markdown"),
        presenterNotes: str(s.presenterNotes ?? "", "notes"),
        checklist: array(s.checklist ?? [], "checklist", 100).map((x) =>
          str(x, "checklist item", 2000),
        ),
        estimatedMinutes: minutes(s.estimatedMinutes),
        images: array(s.images ?? [], "images", 20).map((x) => {
          if (typeof x !== "string" || x.length > 4000000 || !IMG.test(x))
            throw Error("Only local image data URLs accepted");
          return x;
        }),
      }));
      if (!slides.length) throw Error("A page must have a slide");
      return {
        id: unique(p.id),
        title: required(p.title, "page title"),
        routePattern: route,
        estimatedMinutes: minutes(p.estimatedMinutes),
        nextRoute: p.nextRoute ? routePattern(p.nextRoute) : "",
        slides,
      };
    });
    if (!pages.length) throw Error("No pages");
    for (const p of pages)
      if (p.nextRoute && !pages.some((x) => x.routePattern === p.nextRoute))
        throw Error("Unknown next route " + p.nextRoute);
    const result = { schemaVersion: "1.0", project, pages };
    if (new TextEncoder().encode(JSON.stringify(result)).length > 20000000)
      throw Error("Project exceeds 20 MB");
    return result;
  }
  function match(project, url) {
    let u, b;
    try {
      u = webUrl(url);
      b = webUrl(project.project.baseUrl);
    } catch {
      return null;
    }
    if (u.origin !== b.origin) return null;
    const prefix = b.pathname.replace(/\/$/, "");
    if (prefix && u.pathname !== prefix && !u.pathname.startsWith(prefix + "/"))
      return null;
    const path =
      (u.pathname.slice(prefix.length) || "/").replace(/\/$/, "") || "/";
    let best = null;
    for (const p of project.pages) {
      const [pattern, hash] = p.routePattern.split("#");
      const pos = pattern.indexOf("?"),
        pPath = pos < 0 ? pattern : pattern.slice(0, pos),
        q = pos < 0 ? "" : pattern.slice(pos + 1);
      if (
        hash !== undefined &&
        u.hash.slice(1) !== new URL("#" + hash, b).hash.slice(1)
      )
        continue;
      if (
        q &&
        ![...new URLSearchParams(q)].every(([k, v]) =>
          u.searchParams.getAll(k).includes(v),
        )
      )
        continue;
      const a = (pPath.replace(/\/$/, "") || "/").split("/").filter(Boolean),
        c = path.split("/").filter(Boolean);
      let score = 0,
        ok = true;
      if (a.at(-1) !== "*" && a.length !== c.length) continue;
      for (let i = 0; i < a.length; i++) {
        if (a[i] === "*") {
          score += 1;
          break;
        }
        if (c[i] === undefined) {
          ok = false;
          break;
        }
        if (a[i].startsWith(":")) score += 10;
        else if (new URL("/" + a[i], b).pathname.slice(1) === c[i])
          score += 100;
        else {
          ok = false;
          break;
        }
      }
      if (ok) {
        score =
          score * 10000 +
          (a.at(-1) === "*" ? 0 : 20000) +
          (q ? new URLSearchParams(q).size : 0) +
          (hash !== undefined ? 1 : 0);
        if (!best || score > best.score) best = { page: p, score };
      }
    }
    return best?.page ?? null;
  }
  function prompt(base, lang = "ar", duration = 30) {
    return `# PresentFlow — Website Presenter Guide Generator
Base URL: ${baseUrl(base)}
Target duration: ${Number(duration) || 30} minutes.
Write ALL titles, explanations, checklists and presenter notes in ${lang === "en" ? "English" : "clear professional Arabic"}. Keep JSON keys in English.

Inspect the running website and available source code. Discover verified accessible routes, nested pages, dynamic parameters, query-based views, roles, features, forms, business rules and end-to-end user journeys. Use browser automation where authorized; do not modify code or data, submit destructive actions, bypass authorization, or expose secrets. Clearly mark unverified functionality in the notes. Do not invent routes or features. Do not generate images, screenshots, PDFs, videos or PowerPoint.

Create a single presentflow.json file with schemaVersion "1.0", project and pages. Use the exact structure below. Each page must have a unique id, title, relative routePattern and nonempty slides array; each slide has a globally unique id, title, Markdown explanation, private presenterNotes, checklist of demonstration steps, estimatedMinutes and empty images array. Use Markdown headings, bullets, tables, code and emphasis where useful. Include purpose, value, actions, business rules, client Q&A and transitions. Order pages by presentation journey. Keep notes concise enough to read in a live demo. Use literal paths, :parameter segments or a terminal * wildcard; optional exact query constraints and hash are supported. Routes are relative to the provided base path. nextRoute must be empty or equal an existing routePattern. Prefer exact routes over broad patterns. Do not include credentials or customer personal data.

Example structure (replace every example value with verified content):
${JSON.stringify({ schemaVersion: "1.0", project: { id: "project-1", name: "Application", baseUrl: baseUrl(base), language: lang, direction: lang === "en" ? "ltr" : "rtl" }, pages: [{ id: "page-1", title: "عنوان الصفحة", routePattern: "/", estimatedMinutes: 3, nextRoute: "", slides: [{ id: "slide-1", title: "عنوان الشرح", markdown: "## الهدف\nشرح الوظيفة", presenterNotes: "ملاحظة خاصة", checklist: ["خطوة العرض"], estimatedMinutes: 3, images: [] }] }] }, null, 2)}
Validate JSON syntax, required fields, unique IDs, valid route patterns and cross-references before delivery. Return the JSON file itself, not a fenced snippet.`;
  }
  return { validate, match, prompt, baseUrl, routePattern, webUrl };
});
