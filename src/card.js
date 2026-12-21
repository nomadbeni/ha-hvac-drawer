// The hvac-drawer-card custom element.

// The error panel lists at most this many entries, then a "+N more" line.
const CARD_MAX_SHOWN_ERRORS = 50;
const CARD_SPARK_THROTTLE_MS = 60000;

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
    this._alarmIds = new Set();
    this._summary = null;
    this._list = null; // { bell, opener } while the alarm list is open (bell: config object or null)
    this._panel = null;
    this._actionErr = null;
    this._actionErrTimer = null;
    this._sparkCache = new Map();
    this._sparkGen = 0;
    this._sparkLabelsCache = [];
    this._onAck = () => this._refreshAlarms();
  }

  static getConfigElement() {
    return document.createElement("hvac-drawer-card-editor");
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
      const prevScope = useCustomSymbols(config.customDefs);
      try {
        config.symbols = config.symbols.filter((s, i) => {
          if (symbolDef(s.type)) return true;
          const src = CFG_SOURCE_PATH.get(s) || "symbols[" + i + "]";
          errors.push({ path: src + ".type", code: "unknown_type", params: { type: s.type } });
          return false;
        });
      } finally {
        useCustomSymbols(prevScope);
      }
    }
    this._config = config;
    this._errors = errors;
    this._fatal = !!res.fatal;
    this._tracked = trackedEntities(config);
    this._alarmIds = alarmEntities(config);
    this._sparkGen++;
    this._sparkCache.clear();
    this._sparkLabelsCache = (config && config.labels ? config.labels : []).filter((l) => l.sparkline && l.entity);
    this._list = null;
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
    if (this._sparkLabelsCache.length && typeof (hass && hass.callWS) === "function") {
      this._maybeFetchSparklines();
    }
    const changed = new Set();
    const oldStates = old && old.states ? old.states : {};
    const newStates = hass && hass.states ? hass.states : {};
    for (const [entityId, ids] of this._tracked) {
      if (oldStates[entityId] !== newStates[entityId]) {
        for (const id of ids) changed.add(id);
      }
    }
    let alarmChanged = false;
    for (const entityId of this._alarmIds) {
      if (oldStates[entityId] !== newStates[entityId]) {
        alarmChanged = true;
        break;
      }
    }
    if (!changed.size && !alarmChanged) return;
    const options = this._config.options;
    const acks = ackMap();
    const updated = [];
    const seenSparkKeys = new Set();
    for (const id of changed) {
      for (const item of this._scene.byId.get(id) || []) {
        svgUpdateItem(item, hass, this._lang, options, acks);
        if (
          item.kind === "label" &&
          item.spark &&
          item.cfg.sparkline &&
          item.cfg.entity &&
          oldStates[item.cfg.entity] !== newStates[item.cfg.entity]
        ) {
          this._appendLiveSparkline(item, hass, seenSparkKeys);
        }
        updated.push(item.kind + ":" + id);
      }
    }
    if (alarmChanged) this._updateAlarmUi();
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
    window.addEventListener(ACK_EVENT, this._onAck);
    if (this._config && !this._rendered && (this._hass || this._errors.length)) this._renderFull();
    else this._maybeFetchSparklines();
  }

  disconnectedCallback() {
    window.removeEventListener(ACK_EVENT, this._onAck);
    this._clearActionErrTimer();
    this._sparkGen++;
  }

  _clearActionErrTimer() {
    if (this._actionErrTimer !== null) {
      clearTimeout(this._actionErrTimer);
      this._actionErrTimer = null;
    }
  }

  _showActionError(service, err) {
    this._clearActionErrTimer();
    const detailMsg = err && err.message ? String(err.message) : "";
    const msg = t(this._lang, "action.service_error", { service }) + (detailMsg ? ": " + detailMsg.slice(0, 120) : "");
    if (this._actionErr) {
      this._actionErr.textContent = msg;
      this._actionErr.hidden = false;
    }
    this.dispatchEvent(
      new CustomEvent("hvac-drawer-action-error", {
        bubbles: true,
        composed: true,
        detail: { service, message: detailMsg },
      })
    );
    this._actionErrTimer = setTimeout(() => {
      this._actionErrTimer = null;
      if (this._actionErr) this._actionErr.hidden = true;
    }, 6000);
  }

  _ctx() {
    return {
      host: this,
      getHass: () => this._hass,
      getLang: () => this._lang,
      getOptions: () => (this._config ? this._config.options : {}),
      openAlarmList: (cfg) => this._openAlarmList(cfg),
      onServiceError: (service, err) => this._showActionError(service, err),
    };
  }

  _renderFull() {
    const cfg = this._config;
    if (!cfg) return;
    this._clearActionErrTimer();
    this._actionErr = null;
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
    card.className = "card" + (cfg.options.animations ? "" : " no-anim") + (cfg.options.alarm_blink ? " blink" : "");
    this._root.appendChild(card);
    if (this._errors.length) card.appendChild(this._errorPanel(lang));
    this._scene = null;
    this._summary = null;
    if (this._fatal) return;
    if (cfg.title || cfg.options.alarm_summary) {
      const head = document.createElement("div");
      head.className = "head";
      const title = document.createElement("div");
      title.className = "title";
      if (cfg.title) {
        title.setAttribute("role", "heading");
        title.setAttribute("aria-level", "2");
        title.textContent = cfg.title;
      }
      head.appendChild(title);
      if (cfg.options.alarm_summary) {
        this._summary = alarmBuildSummary((btn) => this._openAlarmList(null, btn));
        head.appendChild(this._summary.node);
      }
      card.appendChild(head);
    }
    const scene = svgBuildScene(cfg);
    this._scene = scene;
    card.appendChild(scene.svg);
    const ctx = this._ctx();
    const acks = ackMap();
    for (const item of scene.items) {
      svgApplyRoles(item, lang);
      if (item.interactive) actAttach(item.node, item.cfg, ctx);
      svgUpdateItem(item, this._hass, lang, cfg.options, acks);
      if (item.kind === "label" && item.spark) this._paintCachedSparkline(item);
    }
    const panel = document.createElement("div");
    panel.id = "hd-alarm-list";
    panel.className = "alarm-list";
    panel.hidden = true;
    panel.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        this._closeAlarmList();
      }
    });
    card.appendChild(panel);
    this._panel = panel;
    const actionErr = document.createElement("div");
    actionErr.className = "action-err";
    actionErr.setAttribute("role", "alert");
    actionErr.hidden = true;
    card.appendChild(actionErr);
    this._actionErr = actionErr;
    if (this._list) {
      // Re-render (language change): keep the list open, the old opener node is gone.
      this._list.opener = null;
      panel.hidden = false;
    }
    this._updateAlarmUi();
    this._maybeFetchSparklines();
  }

  // ---- sparklines ----

  _sparkKey(cfg) {
    return cfg.entity + "|" + (cfg.attribute || "") + "|" + cfg.sparkline.hours;
  }

  _paintCachedSparkline(item) {
    if (!item || !item.spark || !item.cfg.sparkline || !item.cfg.entity) return;
    const entry = this._sparkCache.get(this._sparkKey(item.cfg));
    if (entry) svgUpdateSparkline(item, entry.points, entry.startMs, entry.endMs, this._lang);
  }

  _appendLiveSparkline(item, hass, seenKeys) {
    const cfg = item.cfg;
    if (!cfg.sparkline || !cfg.entity) return;
    const stateObj = hass && hass.states ? ruleState(hass.states, cfg.entity) : undefined;
    if (!stateObj || isUnavailable(stateObj)) return;
    const raw = cfg.attribute
      ? stateObj.attributes && typeof stateObj.attributes === "object"
        ? stateObj.attributes[cfg.attribute]
        : undefined
      : stateObj.state;
    if (raw === undefined || raw === null || typeof raw === "boolean") return;
    const num = toNumber(raw);
    if (num === null) return;
    const key = this._sparkKey(cfg);
    let entry = this._sparkCache.get(key);
    if (!seenKeys || !seenKeys.has(key)) {
      if (seenKeys) seenKeys.add(key);
      const now = Date.now();
      const windowMs = cfg.sparkline.hours * 3600000;
      if (!entry) {
        entry = { points: [], fetchedAt: 0, startMs: now - windowMs, endMs: now };
        this._sparkCache.set(key, entry);
      }
      const cutoff = now - windowMs;
      const pruned = entry.points.filter((p) => p && p.t >= cutoff);
      pruned.push({ t: now, v: num });
      entry.points = pruned;
      entry.startMs = cutoff;
      entry.endMs = now;
    }
    if (entry) svgUpdateSparkline(item, entry.points, entry.startMs, entry.endMs, this._lang);
  }

  _maybeFetchSparklines() {
    if (!this.isConnected || !this._scene || !this._config) return;
    const labels = this._sparkLabelsCache;
    if (!labels.length) return;
    const hass = this._hass;
    if (!hass || typeof hass.callWS !== "function") return;
    const now = Date.now();
    const due = [];
    const seenKeys = new Set();
    for (const l of labels) {
      const key = this._sparkKey(l);
      const cached = this._sparkCache.get(key);
      if (cached && cached.fetchedAt > 0 && now - cached.fetchedAt < CARD_SPARK_THROTTLE_MS) continue;
      due.push(l);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        this._sparkCache.set(key, {
          points: cached ? cached.points : [],
          fetchedAt: now,
          startMs: now - l.sparkline.hours * 3600000,
          endMs: now,
        });
      }
    }
    if (!due.length) return;
    let maxHours = 1;
    let anyHasAttribute = false;
    const uniqueEntities = [];
    for (const l of due) {
      if (l.sparkline.hours > maxHours) maxHours = l.sparkline.hours;
      if (l.attribute) anyHasAttribute = true;
      if (uniqueEntities.indexOf(l.entity) < 0) uniqueEntities.push(l.entity);
    }
    const gen = this._sparkGen;
    try {
      Promise.resolve(
        hass.callWS({
          type: "history/history_during_timestamp",
          start_time: new Date(now - maxHours * 3600000).toISOString(),
          end_time: new Date(now).toISOString(),
          entity_ids: uniqueEntities,
          minimal_response: !anyHasAttribute,
          no_attributes: !anyHasAttribute,
          significant_changes_only: false,
        })
      )
        .then((res) => {
          if (gen !== this._sparkGen) return;
          const updatedKeys = new Set();
          for (const l of due) {
            const key = this._sparkKey(l);
            if (!updatedKeys.has(key)) {
              updatedKeys.add(key);
              const list = res && typeof res === "object" && Array.isArray(res[l.entity]) ? res[l.entity] : [];
              const startMs = now - l.sparkline.hours * 3600000;
              const points = sparklineExtract(list, startMs, now, l.attribute);
              this._sparkCache.set(key, { points, fetchedAt: now, startMs, endMs: now });
            }
            if (this._scene) {
              const entry = this._sparkCache.get(key);
              for (const item of this._scene.byId.get(l.id) || []) {
                if (item.kind === "label" && item.spark && entry) {
                  svgUpdateSparkline(item, entry.points, entry.startMs, entry.endMs, this._lang);
                }
              }
            }
          }
        })
        .catch(() => {});
    } catch (e) {
      // Missing history component or WS failure must never break the card.
    }
  }

  // ---- alarms ----

  _alarmEntries(bellId) {
    const states = this._hass && this._hass.states ? this._hass.states : {};
    return collectAlarms(this._config, states, ackMap(), bellId || null);
  }

  // Opens the alarm list: of one bell (cfg is a bell) or of the whole card.
  _openAlarmList(cfg, opener) {
    if (!this._scene || !this._panel) return;
    // Object identity, not id: ids are unique per list only, a symbol may share a bell's id.
    const bell = cfg && this._config.bells.indexOf(cfg) >= 0 ? cfg : null;
    let node = opener || null;
    if (!node && cfg) {
      const items = this._scene.byId.get(cfg.id) || [];
      const it = items.find((i) => i.cfg === cfg);
      node = it ? it.node : null;
    }
    this._list = { bell, opener: node };
    this._renderAlarmList();
    this._panel.hidden = false;
    if (this._summary) this._summary.setExpanded(true);
    const first = this._panel.querySelector(".al-name") || this._panel.querySelector(".al-close");
    if (first) first.focus();
  }

  _closeAlarmList() {
    if (!this._list) return;
    const opener = this._list.opener;
    this._list = null;
    if (this._summary) this._summary.setExpanded(false);
    if (this._panel) {
      this._panel.hidden = true;
      while (this._panel.firstChild) this._panel.removeChild(this._panel.firstChild);
      delete this._panel._hdSig;
    }
    if (opener && typeof opener.focus === "function" && opener.isConnected) opener.focus();
  }

  _renderAlarmList() {
    if (!this._list || !this._panel) return;
    const list = this._list;
    const bell = list.bell;
    alarmRenderList(this._panel, {
      title: bell ? bell.name || t(this._lang, "alarm.bell") : t(this._lang, "alarm.list_title"),
      entries: this._alarmEntries(bell ? bell.id : null),
      hass: this._hass,
      lang: this._lang,
      onMoreInfo: (entity) => actFire(this, "hass-more-info", { entityId: entity }),
      onAck: (entities) => ackEntities(entities, this._hass && this._hass.states ? this._hass.states : {}),
      onClose: () => this._closeAlarmList(),
    });
  }

  _updateAlarmUi() {
    if (this._summary) {
      this._summary.update(this._alarmEntries(null), this._lang);
      this._summary.setExpanded(!!this._list);
    }
    if (this._list) this._renderAlarmList();
  }

  // Acknowledgements changed (this or another card): redraw every alarm-bearing element.
  _refreshAlarms() {
    if (!this._scene || !this._config) return;
    const acks = ackMap();
    for (const item of this._scene.items) {
      if (item.kind === "bell" || (item.kind === "symbol" && item.cfg.alarm)) {
        svgUpdateItem(item, this._hass, this._lang, this._config.options, acks);
      }
    }
    this._updateAlarmUi();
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
