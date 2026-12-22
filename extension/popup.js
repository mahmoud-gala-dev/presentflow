const $ = (id) => document.getElementById(id);
async function load() {
  const s = await chrome.storage.local.get(["base", "enabled", "state"]);
  $("base").value = s.base || "";
  $("enabled").checked = !!s.enabled;
  $("state").textContent = s.state || "Not connected";
}
$("save").onclick = async () => {
  try {
    const u = new URL($("base").value);
    if (
      !["http:", "https:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.search ||
      u.hash
    )
      throw Error("Enter an HTTP(S) base URL");
    await chrome.storage.local.set({
      base: u.href,
      enabled: $("enabled").checked,
    });
    await chrome.runtime.sendMessage({ type: "sync" });
    await load();
  } catch (e) {
    $("state").textContent = e.message;
  }
};
load();
