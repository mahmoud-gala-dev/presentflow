const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  screen,
  shell,
} = require("electron");
const path = require("node:path"),
  net = require("node:net"),
  os = require("node:os");
const { webUrl } = require("../shared/core.js");
let manager,
  overlay,
  markers,
  rehearsing = false,
  server,
  activeUrl = "",
  urlAt = 0,
  view = null,
  clickThrough = false,
  ready = false;
const unavailable = [];
const windows = process.platform === "win32",
  pipe = "\\\\.\\pipe\\presentflow-v1";
const supported = windows && Number(os.release().split(".")[2]) >= 19041;
function protectedWindow(opts, file) {
  const w = new BrowserWindow({
    ...opts,
    show: false,
    backgroundColor: "#121824",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });
  if (windows) w.setContentProtection(true);
  w.setMenu(null);
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (e) => e.preventDefault());
  w.loadFile(path.join(__dirname, file));
  return w;
}
function send(w, channel, data) {
  if (w && !w.isDestroyed()) w.webContents.send(channel, data);
}
function tellUrl() {
  send(manager, "route", { url: activeUrl, at: urlAt });
}
function status() {
  return {
    supported,
    unavailable,
    rehearsing,
    platform: process.platform,
    protected: !!overlay?.isContentProtected(),
    clickThrough,
  };
}
function showOverlay() {
  if (!overlay || overlay.isDestroyed()) return;
  if (windows) overlay.setContentProtection(true);
  overlay.showInactive();
  markers.draw(rehearsing ? sample : view);
  send(overlay, "status", status());
}
const sample = {
  projectId: "",
  page: "بروفة الخصوصية",
  slide: {
    id: "test",
    title: "PRIVATE • 4826",
    markdown:
      "إذا ظهر هذا النص أو الرقم للمشاهد فأوقف المشاركة. اختبر فتح النقطة الأولى أيضًا.",
    points: [{ x: 30, y: 40, text: "PRIVATE POINT • 4826" }],
  },
  index: 0,
  total: 1,
};
function panic() {
  manager.hide();
  overlay.hide();
  markers.clear();
  setClick(false);
}
function openManager() {
  setClick(false);
  manager.show();
  manager.focus();
}
function toggleOverlay() {
  if (overlay?.isVisible()) overlay.hide();
  else showOverlay();
}
function setClick(v) {
  clickThrough = !!v;
  markers?.ignore(clickThrough);
  overlay?.setIgnoreMouseEvents(clickThrough, { forward: true });
  send(overlay, "status", status());
  send(manager, "status", status());
}
function make() {
  manager = protectedWindow(
    {
      width: 1180,
      height: 800,
      minWidth: 780,
      minHeight: 570,
      title: "PresentFlow — Workspace",
    },
    "index.html",
  );
  overlay = protectedWindow(
    {
      width: 440,
      height: 615,
      minWidth: 340,
      minHeight: 370,
      frame: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: true,
      title: "PresentFlow — Private Presenter",
    },
    "overlay.html",
  );
  overlay.setAlwaysOnTop(true, "floating");
  const d = screen.getPrimaryDisplay().workArea;
  overlay.setPosition(d.x + d.width - 465, d.y + 45);
  markers = require("./markers.cjs")(protectedWindow, overlay);
  overlay.on("hide", () => markers.clear());
  overlay.on("move", markers.refresh);
  screen.on("display-metrics-changed", markers.refresh);
  screen.on("display-removed", markers.refresh);
  manager.once("ready-to-show", () => manager.show());
  manager.webContents.on("did-finish-load", () => {
    tellUrl();
    send(manager, "status", status());
  });
  overlay.webContents.on("did-finish-load", () => {
    ready = true;
    send(overlay, "view", rehearsing ? sample : view);
    send(overlay, "status", status());
  });
  overlay.on("close", (e) => {
    if (!manager.isDestroyed()) {
      e.preventDefault();
      panic();
    }
  });
  let closing = false;
  manager.on("close", (event) => {
    if (
      closing ||
      manager.webContents.isDestroyed() ||
      manager.webContents.isCrashed()
    )
      return;
    event.preventDefault();
    manager.webContents
      .executeJavaScript(
        "window.flushWorkspace ? window.flushWorkspace() : true",
      )
      .then((ok) => {
        if (ok) {
          closing = true;
          manager.destroy();
        } else {
          app.quitting = false;
          openManager();
        }
      })
      .catch(() => {
        app.quitting = false;
        openManager();
      });
  });
  manager.on("closed", () => {
    app.quitting = true;
    app.quit();
  });
}
function bridge() {
  if (!windows) return;
  server = net.createServer((socket) => {
    let input = "",
      finished = false;
    socket.setEncoding("utf8");
    socket.setTimeout(3000, () => socket.destroy());
    socket.on("data", (chunk) => {
      if (finished) return;
      input += chunk.toString("utf8");
      if (input.length > 16384) {
        socket.destroy();
        return;
      }
      if (!input.includes("\n")) return;
      finished = true;
      try {
        const m = JSON.parse(input.split("\n")[0]);
        if (m.type === "ping") {
          socket.end('{"ok":true,"type":"pong"}\n');
          return;
        }
        if (
          m.type !== "route" ||
          typeof m.url !== "string" ||
          m.url.length > 8192
        )
          throw Error("bad message");
        activeUrl = m.url ? webUrl(m.url).href : "";
        urlAt = Date.now();
        tellUrl();
        socket.end('{"ok":true}\n');
      } catch {
        socket.end('{"ok":false}\n');
      }
    });
    socket.on("error", () => {});
  });
  server.on("error", () =>
    send(manager, "bridge-error", "Native bridge could not start"),
  );
  server.listen(pipe);
}
function only(w, fn) {
  return (event, ...args) => {
    if (event.sender !== w?.webContents) throw Error("Forbidden");
    return fn(...args);
  };
}
function launch(testing = false) {
  return app.whenReady().then(() => {
    make();
    if (!testing) bridge();
    ipcMain.handle("initial", (e) => {
      if (![manager.webContents, overlay.webContents].includes(e.sender))
        throw Error("Forbidden");
      return {
        url: activeUrl,
        at: urlAt,
        view: rehearsing ? sample : view,
        status: status(),
      };
    });
    ipcMain.handle(
      "publish",
      only(manager, (v) => {
        view = v;
        if (!rehearsing) {
          send(overlay, "view", v);
          markers.draw(v);
        }
        return true;
      }),
    );
    ipcMain.handle(
      "present",
      only(manager, (practice = false) => {
        rehearsing = practice === true;
        setClick(false);
        manager.hide();
        send(overlay, "view", rehearsing ? sample : view);
        send(overlay, "start-session", true);
        showOverlay();
        return true;
      }),
    );
    ipcMain.handle("toggle-marker", (e) => markers.toggle(e.sender));
    ipcMain.handle("panic", (e) => {
      if (![manager.webContents, overlay.webContents].includes(e.sender))
        throw Error("Forbidden");
      panic();
    });
    ipcMain.handle(
      "open-manager",
      only(overlay, () => {
        overlay.hide();
        openManager();
        return true;
      }),
    );
    ipcMain.handle(
      "hide-overlay",
      only(overlay, () => {
        panic();
        return true;
      }),
    );
    ipcMain.handle("toggle-click", (e) => {
      if (![manager.webContents, overlay.webContents].includes(e.sender))
        throw Error("Forbidden");
      setClick(!clickThrough);
      return clickThrough;
    });
    ipcMain.handle(
      "appearance",
      only(overlay, ({ opacity }) => {
        if (typeof opacity === "number" && Number.isFinite(opacity))
          overlay.setOpacity(Math.min(1, Math.max(0.35, opacity)));
        return true;
      }),
    );
    ipcMain.handle(
      "action",
      only(overlay, (a) => {
        if (!rehearsing) send(manager, "presentation-action", a);
        return true;
      }),
    );
    ipcMain.handle(
      "extension-folder",
      only(manager, () =>
        shell.openPath(
          app.isPackaged
            ? path.join(process.resourcesPath, "extension")
            : path.join(__dirname, "../extension"),
        ),
      ),
    );
    ipcMain.handle(
      "native-folder",
      only(manager, () =>
        shell.openPath(
          app.isPackaged
            ? path.join(process.resourcesPath, "native")
            : path.join(__dirname, "../scripts/native"),
        ),
      ),
    );
    const shortcuts = {
      "CommandOrControl+Shift+F8": panic,
      "CommandOrControl+Shift+P": toggleOverlay,
      "CommandOrControl+Shift+M": openManager,
      "CommandOrControl+Shift+X": () => setClick(!clickThrough),
      "CommandOrControl+Shift+Right": () =>
        !rehearsing && send(manager, "presentation-action", { type: "next" }),
      "CommandOrControl+Shift+Left": () =>
        !rehearsing && send(manager, "presentation-action", { type: "prev" }),
    };
    if (!testing)
      for (const [key, fn] of Object.entries(shortcuts))
        if (!globalShortcut.register(key, fn)) unavailable.push(key);
    return {
      manager,
      overlay,
      panic,
      openManager,
      route(url) {
        activeUrl = url;
        urlAt = Date.now();
        tellUrl();
      },
    };
  });
}
module.exports = launch;
app.on("second-instance", () => {
  manager?.show();
  manager?.focus();
});
app.on("before-quit", () => {
  app.quitting = true;
});
app.on("will-quit", () => {
  markers?.clear();
  server?.close();
  globalShortcut.unregisterAll();
});
app.on("window-all-closed", () => app.quit());
