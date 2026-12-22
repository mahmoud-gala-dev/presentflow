const fs = require("node:fs"),
  path = require("node:path");
const { downloadArtifact } = require("@electron/get");
const { extract } = require("@electron-internal/extract-zip");
const version = require("electron/package.json").version;
const root = path.resolve(__dirname, "..");
async function pack() {
  const target = path.join(root, "dist", "PresentFlow-Windows-x64");
  const zip = await downloadArtifact({
    version,
    artifactName: "electron",
    platform: "win32",
    arch: "x64",
    checksums: require("electron/checksums.json"),
  });
  if (fs.existsSync(target))
    throw Error(
      "Move the previous dist/PresentFlow-Windows-x64 folder before building again.",
    );
  await extract(zip, { dir: target });
  const res = path.join(target, "resources");
  fs.rmSync(path.join(res, "default_app.asar"), { force: true });
  fs.renameSync(
    path.join(target, "electron.exe"),
    path.join(target, "PresentFlow.exe"),
  );
  function copy(from, to) {
    fs.cpSync(path.join(root, from), path.join(target, to), {
      recursive: true,
    });
  }
  for (const name of ["app", "shared", "package.json"])
    copy(name, "resources/app/" + name);
  copy("extension", "resources/extension");
  copy("scripts/native", "resources/native");
  for (const name of [
    "RUN-PRESENTFLOW.cmd",
    "README.md",
    "PresentFlow-Report-AR.md",
    "PresentFlow-Audit-Fix.md",
  ])
    copy(name, name);
  console.log("Built Windows x64 folder", target);
}
pack().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
