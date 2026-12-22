const fs = require("node:fs"),
  path = require("node:path"),
  cp = require("node:child_process");
let count = 0;
for (const dir of ["app", "shared", "extension", "scripts", "tests"])
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (/\.(cjs|js)$/.test(f)) {
      cp.execFileSync(process.execPath, ["--check", p], { stdio: "inherit" });
      count++;
    } else if (f.endsWith(".json")) {
      JSON.parse(fs.readFileSync(p));
      count++;
    }
  }
JSON.parse(fs.readFileSync("package.json"));
require("../shared/core.js").validate(require("../examples/demo.json"));
console.log("Syntax and JSON checks:", count + 2);
