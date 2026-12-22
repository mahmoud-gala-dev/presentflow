(function (root, build) {
  const api = build();
  if (typeof module === "object") module.exports = api;
  else root.PFPoints = api;
})(globalThis, () => {
  function points(raw = []) {
    if (!Array.isArray(raw) || raw.length > 12)
      throw Error("Up to 12 markers per slide");
    return raw.map((p) => {
      if (
        !p ||
        ![p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100) ||
        typeof p.text !== "string" ||
        !p.text.trim() ||
        p.text.length > 4000
      )
        throw Error(
          "Marker needs x/y between 0 and 100, and text up to 4000 characters",
        );
      return { x: p.x, y: p.y, text: p.text };
    });
  }
  function bounds(area, point, expanded = false) {
    const width = Math.min(area.width, expanded ? 315 : 42),
      height = Math.min(area.height, expanded ? 212 : 42);
    const x = area.x + Math.round(((area.width - 42) * point.x) / 100);
    const y = area.y + Math.round(((area.height - 42) * point.y) / 100);
    return {
      x: Math.min(x, area.x + area.width - width),
      y: Math.min(y, area.y + area.height - height),
      width,
      height,
    };
  }
  return { points, bounds };
});
