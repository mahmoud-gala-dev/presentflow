importScripts("route.js");
const HOST = "com.presentflow.route";
let queue = Promise.resolve(),
  delay;
async function sync(force) {
  const settings = await chrome.storage.local.get(["enabled", "base"]);
  if (!settings.enabled && !force) return;
  let url = "";
  if (settings.enabled) {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    url = cleanRoute(tab?.url, settings.base);
  }
  try {
    const result = await chrome.runtime.sendNativeMessage(HOST, {
      type: "route",
      url,
    });
    await chrome.storage.local.set({
      state: !settings.enabled
        ? "Disabled"
        : result?.ok
          ? url
            ? "Connected"
            : "Connected · outside site"
          : "Check desktop and Windows bridge",
      lastSync: Date.now(),
    });
  } catch (e) {
    await chrome.storage.local.set({
      state: settings.enabled
        ? "Not connected: " + String(e.message).slice(0, 160)
        : "Disabled",
    });
  }
}
function enqueue(force = false) {
  queue = queue.catch(() => {}).then(() => sync(force));
  return queue;
}
function event() {
  clearTimeout(delay);
  delay = setTimeout(() => enqueue(), 90);
}
chrome.tabs.onActivated.addListener(event);
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (tab.active && (change.url || change.status === "complete")) event();
});
chrome.tabs.onRemoved.addListener(event);
chrome.windows.onFocusChanged.addListener((id) => {
  if (id !== chrome.windows.WINDOW_ID_NONE) event();
});
function init() {
  chrome.alarms.create("sync", { periodInMinutes: 0.5 });
  enqueue();
}
chrome.runtime.onInstalled.addListener(init);
chrome.runtime.onStartup.addListener(init);
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === "sync") enqueue();
});
chrome.runtime.onMessage.addListener((m, _, respond) => {
  if (m.type === "sync") {
    enqueue(true).then(
      () => respond({ ok: true }),
      () => respond({ ok: false }),
    );
    return true;
  }
});
