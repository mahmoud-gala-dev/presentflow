(function (root) {
  function cleanRoute(url, base) {
    try {
      const u = new URL(url),
        b = new URL(base),
        p = b.pathname.replace(/\/$/, "");
      if (
        !["http:", "https:"].includes(u.protocol) ||
        u.origin !== b.origin ||
        b.username ||
        b.password ||
        b.search ||
        b.hash ||
        u.username ||
        u.password ||
        (p && u.pathname !== p && !u.pathname.startsWith(p + "/"))
      )
        return "";
      const sensitive =
        /token|secret|password|passwd|auth|session|key|code|credential|signature|ticket|jwt|email/i;
      for (const k of [...u.searchParams.keys()])
        if (sensitive.test(k)) u.searchParams.delete(k);
      if (sensitive.test(decodeURIComponent(u.hash))) u.hash = "";
      return u.href.length <= 8192 ? u.href : "";
    } catch {
      return "";
    }
  }
  if (typeof module === "object") module.exports = cleanRoute;
  else root.cleanRoute = cleanRoute;
})(globalThis);
