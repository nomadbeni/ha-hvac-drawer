// Registration (guarded against double loading) and card picker entry.

if (!customElements.get("hvac-drawer-card")) {
  customElements.define("hvac-drawer-card", HvacDrawerCard);
}

if (!customElements.get("hvac-drawer-card-editor")) {
  customElements.define("hvac-drawer-card-editor", HvacDrawerCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c && c.type === "hvac-drawer-card")) {
  window.customCards.push({
    type: "hvac-drawer-card",
    name: "HVAC Drawer",
    description:
      "HVAC flow diagrams with live entity states. / " +
      "Gépészeti folyamatábra élő állapotokkal.",
    preview: false,
  });
}

console.info("%c HVAC Drawer %c v" + VERSION, "color:#fff;background:#0288d1;font-weight:700", "color:inherit");
