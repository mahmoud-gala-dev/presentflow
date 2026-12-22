// No raw HTML, network images, or active links. Render all input with DOM text nodes.
(function () {
  function el(tag, text) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    return e;
  }
  function inline(parent, s) {
    const re = /(\*\*[^*]+\*\*|\x60[^\x60]+\x60|\*[^*]+\*|~~[^~]+~~)/g;
    let pos = 0;
    for (const m of s.matchAll(re)) {
      parent.append(document.createTextNode(s.slice(pos, m.index)));
      const t = m[0],
        tag = t.startsWith("**")
          ? "strong"
          : t.startsWith("\x60")
            ? "code"
            : t.startsWith("~~")
              ? "s"
              : "em",
        n = tag === "strong" || tag === "s" ? 2 : 1;
      parent.append(el(tag, t.slice(n, -n)));
      pos = m.index + t.length;
    }
    parent.append(document.createTextNode(s.slice(pos)));
  }
  function render(target, text) {
    target.replaceChildren();
    const lines = String(text || "")
      .replace(/\r/g, "")
      .split("\n");
    let i = 0;
    while (i < lines.length) {
      let l = lines[i];
      if (!l.trim()) {
        i++;
        continue;
      }
      if (l.startsWith("\x60\x60\x60")) {
        let b = [];
        i++;
        while (i < lines.length && !lines[i].startsWith("\x60\x60\x60"))
          b.push(lines[i++]);
        if (i < lines.length) i++;
        const p = el("pre");
        p.append(el("code", b.join("\n")));
        target.append(p);
        continue;
      }
      if (/^#{1,6}\s/.test(l)) {
        const m = l.match(/^(#{1,6})\s+(.*)$/);
        if (m) {
          const h = el("h" + Math.min(3, m[1].length));
          inline(h, m[2]);
          target.append(h);
          i++;
          continue;
        }
      }
      if (
        l.includes("|") &&
        i + 1 < lines.length &&
        /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])
      ) {
        const table = el("table");
        let row = l;
        i += 2;
        const add = (r, t) => {
          const tr = el("tr");
          r.trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .forEach((c) => {
              const cell = el(t);
              inline(cell, c.trim());
              tr.append(cell);
            });
          table.append(tr);
        };
        add(row, "th");
        while (i < lines.length && lines[i].includes("|"))
          add(lines[i++], "td");
        target.append(table);
        continue;
      }
      if (/^\s*([-*+] |\d+\. )/.test(l)) {
        const ordered = /^\s*\d+\. /.test(l),
          list = el(ordered ? "ol" : "ul");
        while (
          i < lines.length &&
          (ordered ? /^\s*\d+\. / : /^\s*[-*+] /).test(lines[i])
        ) {
          const li = el("li");
          inline(li, lines[i++].replace(/^\s*([-*+] |\d+\. )/, ""));
          list.append(li);
        }
        target.append(list);
        continue;
      }
      if (/^\s*>/.test(l)) {
        const q = el("blockquote");
        inline(q, l.replace(/^\s*>\s?/, ""));
        target.append(q);
        i++;
        continue;
      }
      if (/^\s*([-*_])\1\1+\s*$/.test(l)) {
        target.append(el("hr"));
        i++;
        continue;
      }
      const p = el("p");
      inline(p, l);
      target.append(p);
      i++;
    }
  }
  window.renderMarkdown = render;
})();
