// The hvac-drawer-card custom element.

// The error panel lists at most this many entries, then a "+N more" line.
const CARD_MAX_SHOWN_ERRORS = 50;

class HvacDrawerCard extends HTMLElement {
  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._config = null;
    this._errors = [];
    this._fatal = false;
    this._hass = null;
    this._lang = "en";
    this._scene = null;
    this._tracked = new Map();
    this._rendered = false;
    this._stats = { full: 0, partial: 0, lastUpdated: [] };
  }

  static getStubConfig() {
    return {
      type: "custom:hvac-drawer-card",
      schema: 1,
      title: "Boiler circuit",
      canvas: { width: 400, height: 160 },
      pipes: [
        { id: "p1", medium: "supply", points: [[40, 80], [360, 80]], width: 6 },
      ],
      symbols: [
        { id: "s1", type: "pump", x: 200, y: 80, entity: "switch.kazan_kor1_szivattyu", name: "Pump 1", tap_action: { action: "toggle" } },
      ],
      labels: [
        { id: "l1", x: 200, y: 40, entity: "sensor.puffer_felso_homerseklet", precision: 1 },
      ],
      texts: [{ id: "t1", x: 20, y: 130, text: "HVAC Drawer", size: 14 }],
    };
  }

  setConfig(raw) {
    const res = normalizeConfig(raw);
    const errors = res.errors.slice();
    const config = res.config;
    if (!res.fatal) {
      config.symbols = config.symbols.filter((s, i) => {
        if (symbolDef(s.type)) return true;
        const src = CFG_SOURCE_PATH.get(s) || "symbols[" + i + "]";
        errors.push({ path: src + ".type", code: "unknown_type", params: { type: s.type } });
        return false;
      });
    }
    this._config = config;
    this._errors = errors;
    this._fatal = !!res.fatal;
    this._tracked = trackedEntities(config);
    this._rendered = false;
    if (this._hass || this._fatal || errors.length) this._renderFull();
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    const lang = pickLang(hass);
    const loc = (h) => (h && h.locale ? h.locale.language + "|" + h.locale.number_format : "");
    if (!this._rendered || lang !== this._lang || loc(old) !== loc(hass)) {
      this._renderFull();
      return;
    }
    if (!this._scene) return;
    const changed = new Set();
    const oldStates = old && old.states ? old.states : {};
    const newStates = hass && hass.states ? hass.states : {};
    for (const [entityId, ids] of this._tracked) {
      if (oldStates[entityId] !== newStates[entityId]) {
        for (const id of ids) changed.add(id);
      }
    }
    if (!changed.size) return;
    const options = this._config.options;
    const updated = [];
    for (const id of changed) {
      for (const item of this._scene.byId.get(id) || []) {
        svgUpdateItem(item, hass, this._lang, options);
        updated.push(item.kind + ":" + id);
      }
    }
    this._stats.partial++;
    this._stats.lastUpdated = Array.from(changed);
    this._stats.lastUpdatedItems = updated;
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    if (!this._config) return 3;
    return Math.max(2, Math.min(20, Math.round(this._config.canvas.height / 50) + (this._config.title ? 1 : 0)));
  }

  getGridOptions() {
    return { columns: 12, min_columns: 4 };
  }

  connectedCallback() {
    if (this._config && !this._rendered && (this._hass || this._errors.length)) this._renderFull();
  }

  _ctx() {
    return {
      host: this,
      getHass: () => this._hass,
      getLang: () => this._lang,
      getOptions: () => (this._config ? this._config.options : {}),
    };
  }

  _renderFull() {
    const cfg = this._config;
    if (!cfg) return;
    this._lang = pickLang(this._hass);
    const lang = this._lang;
    this._rendered = true;
    this._stats.full++;
    this._stats.lastUpdated = [];
    while (this._root.firstChild) this._root.removeChild(this._root.firstChild);
    const style = document.createElement("style");
    style.textContent = CARD_CSS;
    this._root.appendChild(style);
    const haCard = typeof customElements !== "undefined" && customElements.get("ha-card");
    const card = document.createElement(haCard ? "ha-card" : "div");
    card.className = "card" + (cfg.options.animations ? "" : " no-anim");
    this._root.appendChild(card);
    if (this._errors.length) card.appendChild(this._errorPanel(lang));
    this._scene = null;
    if (this._fatal) return;
    if (cfg.title) {
      const title = document.createElement("div");
      title.className = "title";
      title.textContent = cfg.title;
      card.appendChild(title);
    }
    const scene = svgBuildScene(cfg);
    this._scene = scene;
    card.appendChild(scene.svg);
    const ctx = this._ctx();
    for (const item of scene.items) {
      svgApplyRoles(item, lang);
      if (item.interactive) actAttach(item.node, item.cfg, ctx);
      svgUpdateItem(item, this._hass, lang, cfg.options);
    }
  }

  _errorPanel(lang) {
    const panel = document.createElement("div");
    panel.className = "errors";
    panel.setAttribute("role", "alert");
    const title = document.createElement("div");
    title.className = "err-title";
    title.textContent = t(lang, "err.title") + (this._fatal ? ": " + t(lang, "err.invalid_config") : "");
    panel.appendChild(title);
    const ul = document.createElement("ul");
    for (const e of this._errors.slice(0, CARD_MAX_SHOWN_ERRORS)) {
      const li = document.createElement("li");
      const code = document.createElement("code");
      code.textContent = e.path || "(root)";
      li.appendChild(code);
      li.appendChild(document.createTextNode(": " + t(lang, "err." + e.code, e.params)));
      ul.appendChild(li);
    }
    const hidden = this._errors.length - CARD_MAX_SHOWN_ERRORS;
    if (hidden > 0) {
      const li = document.createElement("li");
      li.className = "err-more";
      li.textContent = t(lang, "err.more", { n: hidden });
      ul.appendChild(li);
    }
    panel.appendChild(ul);
    const ai = document.createElement("div");
    ai.className = "ai";
    ai.textContent = t(lang, "ai_notice");
    panel.appendChild(ai);
    return panel;
  }
}
