// <hvac-drawer-card-editor>: the card's visual editor in the Lovelace card
// dialog (getConfigElement). It shows a summary and opens the full-screen
// drawing studio; the result goes back to Home Assistant with the standard
// "config-changed" event. The YAML code editor of HA keeps working as before.

class HvacDrawerCardEditor extends HTMLElement {
  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._studio = null;
    this._lang = "en";
  }

  setConfig(config) {
    this._config = isPlainObject(config) ? safeClone(config, 16) : {};
    if (!this._studio) this._renderPanel();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    const lang = pickLang(hass);
    if (this._studio) this._studio.setHass(hass);
    else if (first || lang !== this._lang) this._renderPanel();
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    this._renderPanel();
  }

  disconnectedCallback() {
    if (this._studio) this._studio.close();
  }

  // Opens the drawing studio (also used by the browser tests).
  openStudio() {
    if (this._studio || !this._config) return;
    this._studio = new EdStudio(this, this._root, this._config, this._hass, (cfg) => this._changed(cfg));
    this._studio.open();
  }

  studioClosed() {
    this._studio = null;
    this._renderPanel();
    const b = this._root.querySelector(".open-studio");
    if (b) b.focus();
  }

  _changed(cfg) {
    const out = safeClone(cfg, 16) || {};
    out.type = (this._config && this._config.type) || "custom:hvac-drawer-card";
    this._config = out;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: out }, bubbles: true, composed: true }));
    this._renderPanel();
  }

  _renderPanel() {
    if (!this.isConnected && !this._root.firstChild) return;
    const L = (this._lang = pickLang(this._hass));
    const keep = Array.from(this._root.childNodes).filter((n) => this._studio && this._studio.shell === n);
    while (this._root.firstChild) this._root.removeChild(this._root.firstChild);
    const style = document.createElement("style");
    style.textContent = CARD_CSS + EDITOR_CSS;
    this._root.appendChild(style);
    const panel = edNode("div", "ed-panel");
    const cfg = isPlainObject(this._config) ? this._config : {};
    const n = (k) => (Array.isArray(cfg[k]) ? cfg[k].length : 0);
    panel.appendChild(edNode("div", "", t(L, "ed.summary", { symbols: n("symbols"), pipes: n("pipes"), labels: n("labels"), texts: n("texts"), bells: n("bells") })));
    const res = normalizeConfig(cfg);
    if (res.errors.length) panel.appendChild(edNode("div", "fld-err", t(L, "ed.problems", { n: res.errors.length })));
    const row = edNode("div", "row");
    const open = edNode("button", "ed-btn primary open-studio", t(L, "ed.open"));
    open.type = "button";
    open.addEventListener("click", () => this.openStudio());
    row.appendChild(open);
    panel.appendChild(row);
    const curStyle = isPlainObject(cfg.options) && SYMBOL_STYLES.indexOf(cfg.options.symbol_style) >= 0 ? cfg.options.symbol_style : "flat";
    panel.appendChild(edSelectField(t(L, "ed.opt.symbol_style"), curStyle, [["flat", t(L, "ed.style.flat")], ["modern", t(L, "ed.style.modern")], ["illustrated", t(L, "ed.style.illustrated")]], (v) => {
      const next = safeClone(cfg, 16) || {};
      if (!isPlainObject(next.options)) next.options = {};
      if (v === "flat") delete next.options.symbol_style;
      else next.options.symbol_style = v;
      if (!Object.keys(next.options).length) delete next.options;
      this._changed(next);
    }, "options.symbol_style", t(L, "ed.fhelp.symbol_style")));
    panel.appendChild(edNode("div", "ed-muted", t(L, "ed.yaml_hint")));
    panel.appendChild(edNode("div", "ed-ai", t(L, "ai_notice")));
    this._root.appendChild(panel);
    for (const k of keep) this._root.appendChild(k);
  }
}
