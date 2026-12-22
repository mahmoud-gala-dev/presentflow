const pin = document.getElementById("pin"),
  card = document.getElementById("card");
let number;
window.desktop.on("marker", (m) => {
  number = m.number;
  pin.textContent = number;
  window.renderMarkdown(card, m.text);
});
pin.onclick = async () => {
  const open = await window.desktop.call("toggle-marker");
  pin.textContent = open ? "×" : number;
  card.hidden = !open;
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !card.hidden) pin.click();
});
