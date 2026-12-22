const { contextBridge, ipcRenderer } = require("electron");
const events = [
  "marker",
  "start-session",
  "route",
  "view",
  "status",
  "bridge-error",
  "presentation-action",
];
contextBridge.exposeInMainWorld("desktop", {
  call: (name, ...args) => {
    if (
      ![
        "panic",
        "toggle-marker",
        "initial",
        "publish",
        "present",
        "open-manager",
        "hide-overlay",
        "toggle-click",
        "appearance",
        "action",
        "extension-folder",
        "native-folder",
      ].includes(name)
    )
      return Promise.reject(Error("Unknown action"));
    return ipcRenderer.invoke(name, ...args);
  },
  on: (name, fn) => {
    if (!events.includes(name)) return;
    ipcRenderer.on(name, (_, value) => fn(value));
  },
});
