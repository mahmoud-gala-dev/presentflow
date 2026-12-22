const { screen } = require("electron");
const { bounds, points } = require("../shared/points.js");
module.exports = function markers(create, owner) {
  let entries = [],
    signature = "",
    passing = false;
  function clear() {
    signature = "";
    for (const e of entries) if (!e.win.isDestroyed()) e.win.destroy();
    entries = [];
  }
  function position(entry) {
    const area = screen.getDisplayMatching(owner.getBounds()).workArea;
    entry.win.setBounds(bounds(area, entry.point, entry.expanded));
  }
  function draw(view) {
    const data = points(view?.slide?.points);
    const key = JSON.stringify([view?.projectId, view?.slide?.id, data]);
    if (!owner.isVisible() || !data.length) {
      clear();
      return;
    }
    if (signature === key) return;
    clear();
    signature = key;
    data.forEach((point, i) => {
      const win = create(
        {
          width: 42,
          height: 42,
          frame: false,
          skipTaskbar: true,
          alwaysOnTop: true,
          resizable: false,
          hasShadow: false,
          title: "PresentFlow · " + (i + 1),
        },
        "marker.html",
      );
      const entry = { win, point, expanded: false };
      entries.push(entry);
      win.setAlwaysOnTop(true, "floating");
      win.setIgnoreMouseEvents(passing);
      win.webContents.once("did-finish-load", () => {
        if (win.isDestroyed() || !owner.isVisible()) return;
        position(entry);
        win.webContents.send("marker", { number: i + 1, text: point.text });
        win.showInactive();
      });
      win.on("close", (event) => {
        if (!win.isDestroyed()) {
          event.preventDefault();
          win.hide();
        }
      });
    });
  }
  function toggle(sender) {
    const item = entries.find((e) => e.win.webContents === sender);
    if (!item) throw Error("Only marker windows can toggle their own card");
    item.expanded = !item.expanded;
    position(item);
    return item.expanded;
  }
  function ignore(value) {
    passing = value;
    entries.forEach((e) => e.win.setIgnoreMouseEvents(value));
  }
  function refresh() {
    entries.forEach(position);
  }
  return { clear, draw, toggle, ignore, refresh };
};
