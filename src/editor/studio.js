// Full-screen drawing studio (M3). Opened by the card editor; works on a copy
// of the raw configuration and hands it back on "Done". It never calls a
// service: the drawing shows live states only (hass.states).

let ED_CLIPBOARD = null; // survives closing the studio (same page)

const ED_ICONS = {
  select: "M5 3l13 8-6 1.5L9.5 19z",
  pipe: "M3 18h8V7h10",
  label: "M4 7h16M4 12h11M4 17h7",
  text: "M5 5h14M12 5v14",
  bell: "M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 20.5h4",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
  redo: "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3",
  rotate: "M20 12a8 8 0 11-2.4-5.7M20 4v6h-6",
  mirror: "M12 3v18M9 7L3 17h6zM15 7l6 10h-6z",
  bigger: "M12 5v14M5 12h14",
  smaller: "M5 12h14",
  del: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  copy: "M8 8h11v11H8zM5 16V5h11",
  paste: "M8 3h8v4H8zM6 5H4v16h16V5h-2",
  dup: "M4 4h11v11H4zM9 9h11v11H9z",
  multi: "M3 3h7v7H3zM14 14h7v7h-7zM14 3h7v7h-7z",
  snap: "M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01",
  zin: "M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM20 20l-4.8-4.8M10.5 7.5v6M7.5 10.5h6",
  zout: "M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM20 20l-4.8-4.8M7.5 10.5h6",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  pal: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  props: "M4 6h16M4 12h16M4 18h10",
  help: "M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 110-20 10 10 0 010 20z",
  io: "M12 3v12M7 10l5 5 5-5M4 21h16",
  send: "M3 4h18v12H3zM9 20h6M12 16v4M12 13V7M9 10l3-3 3 3"
};

function edIcon(name) {
  const svg = svgEl("svg", "", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" });
  svg.appendChild(svgEl("path", "", { d: ED_ICONS[name] || "" }));
  return svg;
}

class EdStudio {
  // host: the editor element (events, focus return); root: its shadow root.
  constructor(host, root, raw, hass, onDone) {
    this.host = host;
    this.root = root;
    this.hass = hass;
    this.onDone = onDone;
    this.lang = pickLang(hass);
    this.doc = edPrepare(raw);
    this.startSnap = edSnapshot(this.doc);
    this.hist = edHistory();
    this.sel = [];
    this.tool = "select";
    this.zoom = 1;
    this.snapOn = true;
    this.multi = false;
    this.draft = null;
    this.drag = null;
    this.hover = null;
    this.lastMedium = "supply";
    this.pasteN = 0;
    this.problems = [];
    this.items = new Map();
    this.cursor = [0, 0];
    this.io = null;
    this.help = null;
    this._raf = 0;
    this._native = true;
    this._opener = null;
    this._onWinMove = (ev) => this._palMove(ev);
    this._onWinUp = (ev) => this._palUp(ev);
    this._onDocFocus = () => this._guardFocus();
  }

  // ---- lifecycle ----

  _activeEl() {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el;
  }

  _focusables() {
    if (!this.shell) return [];
    const sel = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(this.shell.querySelectorAll(sel)).filter((el) => {
      if (el.getClientRects().length === 0) return false;
      const cs = getComputedStyle(el);
      return cs.display !== "none" && cs.visibility !== "hidden";
    });
  }

  _guardFocus() {
    if (this._native || !this.shell) return;
    const active = this._activeEl();
    if (active && this.shell.contains(active)) return;
    const list = this._focusables();
    const target = list[0] || this.view;
    if (target && typeof target.focus === "function") target.focus();
  }

  _trapFocus(ev) {
    const list = this._focusables();
    if (!list.length) {
      ev.preventDefault();
      return;
    }
    const cur = this.root.activeElement || this._activeEl();
    const first = list[0];
    const last = list[list.length - 1];
    if (ev.shiftKey) {
      if (!cur || !this.shell.contains(cur) || cur === first) {
        ev.preventDefault();
        last.focus();
      }
    } else if (!cur || !this.shell.contains(cur) || cur === last) {
      ev.preventDefault();
      first.focus();
    }
  }

  open() {
    const L = this.lang;
    this._opener = this._activeEl();
    const dlg = document.createElement("dialog");
    const native = typeof dlg.showModal === "function";
    this._native = native;
    const shell = native ? dlg : document.createElement("div");
    shell.className = native ? "studio" : "studio studio-fallback";
    shell.setAttribute("aria-label", t(L, "ed.title"));
    if (!native) {
      shell.setAttribute("role", "dialog");
      shell.setAttribute("aria-modal", "true");
    }
    this.shell = shell;
    const st = edNode("div", "st");
    shell.appendChild(st);
    st.appendChild(this._buildBar());
    const main = edNode("div", "st-main");
    this.main = main;
    this.pal = edNode("aside", "st-side st-pal");
    this.pal.setAttribute("data-open", "0");
    this.pal.setAttribute("aria-label", t(L, "ed.palette"));
    this._prevScope = useCustomSymbols(normalizeConfig(this.doc).config.customDefs);
    this._buildPalette();
    this.view = edNode("div", "st-view");
    this.view.tabIndex = 0;
    this.view.setAttribute("role", "region");
    this.view.setAttribute("aria-label", t(L, "ed.title"));
    this._buildCanvas();
    this.propsEl = edNode("aside", "st-side st-props");
    this.propsEl.setAttribute("data-open", "0");
    this.propsEl.setAttribute("aria-label", t(L, "ed.props"));
    main.appendChild(this.pal);
    main.appendChild(this.view);
    main.appendChild(this.propsEl);
    st.appendChild(main);
    const foot = edNode("div", "st-foot");
    this.hintEl = edNode("span", "hint");
    this.statusEl = edNode("span", "status");
    this.statusEl.setAttribute("aria-live", "polite");
    foot.appendChild(this.hintEl);
    foot.appendChild(this.statusEl);
    st.appendChild(foot);
    this.datalist = edNode("datalist");
    this.datalist.id = "ed-entities";
    this._fillEntities();
    shell.appendChild(this.datalist);
    shell.addEventListener("keydown", (ev) => this._key(ev));
    if (native) {
      dlg.addEventListener("cancel", (ev) => {
        ev.preventDefault();
        this._escape();
      });
    }
    this.root.appendChild(shell);
    if (native) dlg.showModal();
    else document.addEventListener("focusin", this._onDocFocus);
    this._render(true);
    this._fit();
    this._setTool("select");
    this._probeDisplayIntegration();
    this.view.focus();
  }

  // Show "Send to display" only when the hvac_drawer integration is installed (#54).
  async _probeDisplayIntegration() {
    if (this._sendProbed || !this.b || !this.b.send) return;
    if (!this.hass || typeof this.hass.callWS !== "function") {
      this.b.send.hidden = true;
      return;
    }
    this._sendProbed = true;
    const res = await edSendCheck(this.hass);
    if (!this.b || !this.b.send) return;
    this.b.send.hidden = res.code === "missing";
  }

  setHass(hass) {
    const old = this.hass;
    this.hass = hass;
    if (!this._sendProbed && hass && typeof hass.callWS === "function") this._probeDisplayIntegration();
    if (!this.shell || !old || !hass) return;
    // Home Assistant starts with stand-in formatters and replaces them later.
    const formatters = old.formatEntityState !== hass.formatEntityState || old.formatEntityAttributeValue !== hass.formatEntityAttributeValue;
    if (old.states === hass.states && !formatters) return;
    if (this.sendPanel && old.states !== hass.states) this.sendPanel.statesChanged();
    // Live looks only: redraw the scene when an entity the drawing uses changed
    // (the card's own list: entities, manual, rule and alarm_when entities, ...).
    if (!this.cfg) return;
    if (formatters) return this._renderSoon();
    for (const e of trackedEntities(this.cfg).keys()) {
      if (old.states[e] !== hass.states[e]) {
        this._renderSoon();
        return;
      }
    }
  }

  close() {
    window.removeEventListener("pointermove", this._onWinMove);
    window.removeEventListener("pointerup", this._onWinUp);
    window.removeEventListener("pointercancel", this._onWinUp);
    document.removeEventListener("focusin", this._onDocFocus);
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.shell) {
      if (typeof this.shell.close === "function" && this.shell.open) this.shell.close();
      if (this.shell.parentNode) this.shell.parentNode.removeChild(this.shell);
    }
    const wasNative = this._native;
    const opener = this._opener;
    if (this.sendPanel) this.sendPanel.stop();
    this.sendPanel = null;
    this.io = null;
    this.help = null;
    this.shell = null;
    this._opener = null;
    useCustomSymbols(this._prevScope || null);
    this.host.studioClosed();
    if (!wasNative && opener && opener.isConnected && typeof opener.focus === "function") opener.focus();
  }

  _dirty() {
    return edSnapshot(this.doc) !== this.startSnap;
  }

  _done() {
    const out = edOutput(this.doc);
    this.close();
    this.onDone(out);
  }

  _cancel() {
    if (this._dirty() && !window.confirm(t(this.lang, "ed.discard"))) return;
    this.close();
  }

  // ---- toolbar ----

  _btn(icon, label, fn, opts) {
    const b = edNode("button", "ed-ico");
    b.type = "button";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.appendChild(edIcon(icon));
    if (opts && opts.text) b.appendChild(edNode("span", "", opts.text));
    if (opts && opts.toggle) b.setAttribute("aria-pressed", "false");
    if (opts && opts.cls) b.classList.add(opts.cls);
    b.addEventListener("click", fn);
    return b;
  }

  _buildBar() {
    const L = this.lang;
    const bar = edNode("div", "st-bar");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", t(L, "ed.tools"));
    bar.appendChild(edNode("span", "st-title", t(L, "ed.title")));
    const grp = () => {
      const g = edNode("div", "grp");
      bar.appendChild(g);
      return g;
    };
    const g0 = grp();
    g0.appendChild(this._btn("pal", t(L, "ed.palette"), () => this._togglePanel(this.pal), { cls: "st-toggle", toggle: true }));
    this.b = {};
    const g1 = grp();
    for (const tool of ["select", "pipe", "label", "text", "bell"]) {
      this.b[tool] = this._btn(tool, t(L, "ed.tool." + tool), () => this._setTool(tool), { toggle: true });
      g1.appendChild(this.b[tool]);
    }
    const g2 = grp();
    this.b.undo = this._btn("undo", t(L, "ed.undo"), () => this._undo());
    this.b.redo = this._btn("redo", t(L, "ed.redo"), () => this._redo());
    g2.appendChild(this.b.undo);
    g2.appendChild(this.b.redo);
    const g3 = grp();
    const selOps = [
      ["rotate", "ed.rotate", () => this._op((r) => edRotate(this.doc, r, this._grid()))],
      ["mirror", "ed.mirror", () => this._op((r) => edMirror(this.doc, r, this._grid()))],
      ["bigger", "ed.bigger", () => this._op((r) => edResize(this.doc, r, 1.25))],
      ["smaller", "ed.smaller", () => this._op((r) => edResize(this.doc, r, 0.8))],
      ["copy", "ed.copy", () => this._copy()],
      ["dup", "ed.duplicate", () => this._duplicate()],
      ["del", "ed.delete", () => this._delete()]
    ];
    for (const [icon, key, fn] of selOps) {
      this.b[icon] = this._btn(icon, t(L, key), fn);
      g3.appendChild(this.b[icon]);
    }
    this.b.paste = this._btn("paste", t(L, "ed.paste"), () => this._paste());
    g3.appendChild(this.b.paste);
    const g4 = grp();
    this.b.multi = this._btn("multi", t(L, "ed.multi"), () => {
      this.multi = !this.multi;
      this._syncBar();
    }, { toggle: true });
    this.b.snap = this._btn("snap", t(L, "ed.snap"), () => {
      this.snapOn = !this.snapOn;
      this._render(false);
      this._syncBar();
    }, { toggle: true });
    g4.appendChild(this.b.multi);
    g4.appendChild(this.b.snap);
    g4.appendChild(this._btn("zout", t(L, "ed.zoom_out"), () => this._zoomBy(0.8)));
    g4.appendChild(this._btn("fit", t(L, "ed.zoom_fit"), () => this._fit()));
    g4.appendChild(this._btn("zin", t(L, "ed.zoom_in"), () => this._zoomBy(1.25)));
    g4.appendChild(this._btn("props", t(L, "ed.props"), () => this._togglePanel(this.propsEl), { cls: "st-toggle", toggle: true }));
    bar.appendChild(edNode("span", "spacer"));
    const g5 = edNode("div", "grp");
    this.b.help = this._btn("help", t(L, "ed.help.btn"), () => this._toggleHelp());
    this.b.help.setAttribute("data-act", "help");
    this.b.help.setAttribute("aria-expanded", "false");
    this.b.help.setAttribute("aria-controls", "ed-help-panel");
    g5.appendChild(this.b.help);
    this.b.io = this._btn("io", t(L, "ed.io"), () => this._openIo());
    this.b.io.setAttribute("aria-expanded", "false");
    this.b.io.setAttribute("aria-controls", "ed-io-panel");
    g5.appendChild(this.b.io);
    this.b.send = this._btn("send", t(L, "ed.send.title"), () => this._openSend());
    this.b.send.setAttribute("data-act", "send");
    this.b.send.setAttribute("aria-expanded", "false");
    this.b.send.setAttribute("aria-controls", "ed-send-panel");
    this.b.send.hidden = true;
    g5.appendChild(this.b.send);
    const tplSel = edNode("select", "ed-tpl-sel");
    tplSel.title = t(L, "ed.templates");
    tplSel.setAttribute("aria-label", t(L, "ed.templates"));
    tplSel.setAttribute("data-act", "templates");
    const tplPh = edNode("option", "", t(L, "ed.templates"));
    tplPh.value = "";
    tplSel.appendChild(tplPh);
    for (const tpl of EDITOR_TEMPLATES) {
      const opt = edNode("option", "", t(L, tpl.labelKey));
      opt.value = tpl.id;
      tplSel.appendChild(opt);
    }
    tplSel.addEventListener("change", () => {
      const id = tplSel.value;
      tplSel.value = "";
      if (id) this._applyTemplate(id);
    });
    this.b.tpl = tplSel;
    g5.appendChild(tplSel);
    const cancel = edNode("button", "ed-btn", t(L, "ed.cancel"));
    cancel.type = "button";
    cancel.addEventListener("click", () => this._cancel());
    const done = edNode("button", "ed-btn primary", t(L, "ed.done"));
    done.type = "button";
    done.addEventListener("click", () => this._done());
    g5.appendChild(cancel);
    g5.appendChild(done);
    bar.appendChild(g5);
    return bar;
  }

  _togglePanel(panel) {
    const open = panel.getAttribute("data-open") !== "1";
    for (const p of [this.pal, this.propsEl]) p.setAttribute("data-open", p === panel && open ? "1" : "0");
    this._syncBar();
  }

  _narrow() {
    return typeof window.matchMedia === "function" && window.matchMedia("(max-width: 900px)").matches;
  }

  _syncBar() {
    if (!this.b) return;
    for (const tool of ["select", "pipe", "label", "text", "bell"]) this.b[tool].setAttribute("aria-pressed", String(this.tool === tool));
    const has = this._selRefs().length > 0;
    for (const k of ["rotate", "mirror", "bigger", "smaller", "copy", "dup", "del"]) this.b[k].disabled = !has;
    this.b.paste.disabled = !ED_CLIPBOARD;
    this.b.undo.disabled = !this.hist.past.length;
    this.b.redo.disabled = !this.hist.future.length;
    this.b.multi.setAttribute("aria-pressed", String(this.multi));
    this.b.snap.setAttribute("aria-pressed", String(this.snapOn));
    const toggles = this.shell ? this.shell.querySelectorAll(".st-toggle") : [];
    if (toggles.length === 2) {
      toggles[0].setAttribute("aria-pressed", String(this.pal.getAttribute("data-open") === "1"));
      toggles[1].setAttribute("aria-pressed", String(this.propsEl.getAttribute("data-open") === "1"));
    }
  }

  _setTool(tool) {
    this.tool = tool;
    this.draft = null;
    const L = this.lang;
    this.hintEl.textContent = t(L, tool === "select" ? "ed.hint.select" : tool === "pipe" ? "ed.hint.pipe" : "ed.hint.place");
    this.svg.setAttribute("class", "st-canvas" + (tool === "pipe" ? " tool-pipe" : tool !== "select" ? " tool-place" : ""));
    this._overlay();
    this._syncBar();
  }

  // ---- palette ----

  _buildPalette() {
    const L = this.lang;
    const pal = this.pal;
    pal.appendChild(edNode("h3", "", t(L, "ed.palette")));
    const search = edNode("input", "pal-search");
    search.type = "search";
    search.placeholder = t(L, "ed.search");
    search.setAttribute("aria-label", t(L, "ed.search"));
    pal.appendChild(search);
    const hint = edNode("div", "ed-muted", t(L, "ed.add_hint"));
    pal.appendChild(hint);
    pal.appendChild(this._buildImport());
    const list = edNode("div");
    pal.appendChild(list);
    const fill = () => {
      while (list.firstChild) list.removeChild(list.firstChild);
      for (const g of edPaletteGroups(L, search.value)) {
        list.appendChild(edNode("h3", "", t(L, "ed.cat." + g.cat)));
        const grid = edNode("div", "pal-grid");
        for (const type of g.types) grid.appendChild(this._palItem(type));
        list.appendChild(grid);
      }
    };
    this._palFill = fill;
    search.addEventListener("input", fill);
    fill();
  }

  // Import of an own SVG symbol (M4): the text is sanitised (sanitizeSvg) and stored in `custom_symbols`.
  _buildImport() {
    const L = this.lang;
    const box = edNode("div", "pal-import");
    const file = edNode("input");
    file.type = "file";
    file.accept = ".svg,image/svg+xml";
    file.hidden = true;
    const msg = edNode("div", "ed-muted");
    msg.setAttribute("aria-live", "polite");
    const say = (text) => {
      msg.textContent = text;
    };
    file.addEventListener("change", () => {
      const f = file.files && file.files[0];
      file.value = "";
      if (!f) return;
      if (f.size > CUSTOM_MAX_BYTES) return say(t(L, "ed.custom.err", { reason: t(L, "ed.custom.r.too_big") }));
      const reader = new FileReader();
      reader.onload = () => say(this._importSvg(typeof reader.result === "string" ? reader.result : "", f.name));
      reader.onerror = () => say(t(L, "ed.err.file"));
      reader.readAsText(f);
    });
    const btn = edNode("button", "", t(L, "ed.custom.import"));
    btn.type = "button";
    btn.addEventListener("click", () => file.click());
    box.appendChild(btn);
    box.appendChild(file);
    box.appendChild(msg);
    box.appendChild(edNode("div", "ed-muted", t(L, "ed.custom.note")));
    return box;
  }

  // Returns the message to show. Pure apart from the document change.
  _importSvg(text, fileName) {
    const L = this.lang;
    const r = sanitizeSvg(text);
    if (!r.ok) return t(L, "ed.custom.err", { reason: t(L, "ed.custom.r." + r.code) });
    const list = Array.isArray(this.doc.custom_symbols) ? this.doc.custom_symbols : [];
    if (list.length >= CUSTOM_MAX_SYMBOLS) return t(L, "ed.custom.err", { reason: t(L, "ed.custom.r.limit") });
    const base = String(fileName || "symbol").replace(/\.svg$/i, "");
    const stem = (base.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30)) || "symbol";
    let id = stem;
    for (let n = 2; list.some((c) => c && c.id === id); n++) id = stem + "_" + n;
    this._apply(() => {
      if (!Array.isArray(this.doc.custom_symbols)) this.doc.custom_symbols = [];
      this.doc.custom_symbols.push({ id, name: base.slice(0, 60), svg: r.cleanSvg });
    });
    this._render(true);
    return t(L, "ed.custom.imported", { name: base }) + (r.removed.length ? " " + t(L, "ed.custom.removed", { items: r.removed.join(", ") }) : "");
  }

  _removeCustom(type) {
    const L = this.lang;
    const id = type.slice(CUSTOM_PREFIX.length);
    if (edAllRefs(this.doc).some((r) => r.kind === "symbol" && (edFind(this.doc, r) || {}).type === type)) {
      return window.alert(t(L, "ed.custom.in_use"));
    }
    this._apply(() => {
      this.doc.custom_symbols = (this.doc.custom_symbols || []).filter((c) => !(c && c.id === id));
      if (!this.doc.custom_symbols.length) delete this.doc.custom_symbols;
    });
    this._render(true);
    // The palette was rebuilt, the removed button's focus is gone: keep shortcuts (undo) working.
    this.view.focus({ preventScroll: true });
  }

  _palItem(type) {
    const name = edSymbolLabel(this.lang, type);
    const b = edNode("button", "pal-item");
    b.type = "button";
    b.title = name;
    b.setAttribute("aria-label", name);
    b.setAttribute("data-type", type);
    const symStyle = (this.cfg && this.cfg.options && this.cfg.options.symbol_style) || (isPlainObject(this.doc.options) && this.doc.options.symbol_style) || "flat";
    const pv = svgSymbolPreview(type, symStyle);
    if (pv) b.appendChild(pv);
    b.appendChild(edNode("span", "", name));
    b.addEventListener("click", () => {
      if (this._palDragged) {
        this._palDragged = false;
        return;
      }
      const c = this._viewCenter();
      this._addSymbol(type, c[0], c[1]);
    });
    b.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      this._palDragged = false;
      this.palDrag = { type, x: ev.clientX, y: ev.clientY, ghost: null };
      window.addEventListener("pointermove", this._onWinMove);
      window.addEventListener("pointerup", this._onWinUp);
      window.addEventListener("pointercancel", this._onWinUp);
    });
    const def = symbolDef(type);
    if (def && def.custom) {
      const wrap = edNode("div", "pal-wrap");
      const rm = edNode("button", "pal-rm", "×");
      rm.type = "button";
      rm.title = t(this.lang, "ed.custom.remove");
      rm.setAttribute("aria-label", t(this.lang, "ed.custom.remove") + ": " + name);
      rm.addEventListener("click", () => this._removeCustom(type));
      wrap.appendChild(b);
      wrap.appendChild(rm);
      return wrap;
    }
    return b;
  }

  _palMove(ev) {
    const d = this.palDrag;
    if (!d) return;
    if (!d.ghost) {
      if (Math.abs(ev.clientX - d.x) + Math.abs(ev.clientY - d.y) < 6) return;
      const symStyle = (this.cfg && this.cfg.options && this.cfg.options.symbol_style) || (isPlainObject(this.doc.options) && this.doc.options.symbol_style) || "flat";
      d.ghost = svgSymbolPreview(d.type, symStyle);
      d.ghost.setAttribute("class", "pal-ghost");
      this.shell.appendChild(d.ghost);
      if (this._narrow()) {
        this.pal.setAttribute("data-open", "0");
        this._syncBar();
      }
    }
    d.ghost.style.left = ev.clientX + "px";
    d.ghost.style.top = ev.clientY + "px";
  }

  _palUp(ev) {
    window.removeEventListener("pointermove", this._onWinMove);
    window.removeEventListener("pointerup", this._onWinUp);
    window.removeEventListener("pointercancel", this._onWinUp);
    const d = this.palDrag;
    this.palDrag = null;
    if (!d || !d.ghost) return;
    if (d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    this._palDragged = true;
    if (ev.type === "pointercancel") return;
    const vr = this.view.getBoundingClientRect();
    if (ev.clientX < vr.left || ev.clientX > vr.right || ev.clientY < vr.top || ev.clientY > vr.bottom) return;
    const p = this._pt(ev);
    this._addSymbol(d.type, p[0], p[1]);
  }

  _addSymbol(type, x, y) {
    const g = this._grid();
    let ref;
    this._apply(() => {
      const init = (symbolDef(type) || {}).initParams;
      ref = edAdd(this.doc, "symbol", Object.assign({ type, x: edSnap(x, g), y: edSnap(y, g) }, init ? { params: init } : {}));
    });
    this.select([ref], false);
    if (this._narrow() && this.pal.getAttribute("data-open") === "1") {
      // The palette covers the canvas on narrow screens: fold it, keep the focus in the studio.
      this.pal.setAttribute("data-open", "0");
      this.view.focus({ preventScroll: true });
    }
    this._syncBar();
  }

  _viewCenter() {
    const cx = (this.view.scrollLeft + this.view.clientWidth / 2 - 16) / this.zoom;
    const cy = (this.view.scrollTop + this.view.clientHeight / 2 - 16) / this.zoom;
    const cv = this.cfg ? this.cfg.canvas : { width: 800, height: 450 };
    const m = Math.min(40, cv.width / 4, cv.height / 4);
    return [clamp(cx, m, cv.width - m), clamp(cy, m, cv.height - m)];
  }

  _fillEntities() {
    const dl = this.datalist;
    while (dl.firstChild) dl.removeChild(dl.firstChild);
    const states = this.hass && this.hass.states ? this.hass.states : {};
    const ids = Object.keys(states).filter(isEntityId).sort().slice(0, 5000);
    for (const id of ids) {
      const o = document.createElement("option");
      o.value = id;
      const fn = states[id] && states[id].attributes ? states[id].attributes.friendly_name : null;
      if (typeof fn === "string") o.label = fn;
      dl.appendChild(o);
    }
  }

  // ---- canvas ----

  _buildCanvas() {
    const svg = svgEl("svg", "st-canvas");
    svg.setAttribute("role", "application");
    svg.setAttribute("aria-label", t(this.lang, "ed.title"));
    const defs = svgEl("defs");
    this.pattern = svgEl("pattern", "", { id: "ed-grid", patternUnits: "userSpaceOnUse", width: 10, height: 10 });
    this.patternDot = svgEl("circle", "ed-grid-dot", { cx: 0, cy: 0, r: 1 });
    this.pattern.appendChild(this.patternDot);
    defs.appendChild(this.pattern);
    svg.appendChild(defs);
    this.gridRect = svgEl("rect", "", { x: 0, y: 0, width: 0, height: 0, fill: "url(#ed-grid)" });
    svg.appendChild(this.gridRect);
    this.sceneG = svgEl("g", "ed-scene");
    svg.appendChild(this.sceneG);
    this.overG = svgEl("g", "ed-over");
    svg.appendChild(this.overG);
    this.svg = svg;
    this.view.appendChild(svg);
    svg.addEventListener("pointerdown", (ev) => this._down(ev));
    svg.addEventListener("pointermove", (ev) => this._move(ev));
    svg.addEventListener("pointerup", (ev) => this._up(ev));
    svg.addEventListener("pointercancel", () => this._cancelDrag());
    svg.addEventListener("dblclick", (ev) => this._dbl(ev));
    svg.addEventListener("contextmenu", (ev) => ev.preventDefault());
    this.view.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      this._zoomBy(ev.deltaY < 0 ? 1.1 : 1 / 1.1);
    }, { passive: false });
  }

  _grid() {
    const g = this.cfg ? this.cfg.canvas.grid : 10;
    return this.snapOn ? g : 0;
  }

  // Display copy: bells without entities get a placeholder so they stay
  // visible (and selectable) while being edited.
  _displayDoc() {
    const d = JSON.parse(edSnapshot(this.doc));
    for (const b of Array.isArray(d.bells) ? d.bells : []) {
      if (!isPlainObject(b)) continue;
      const list = Array.isArray(b.entities) ? b.entities.filter(isEntityId) : isEntityId(b.entity) ? [b.entity] : [];
      if (!list.length) {
        delete b.entity;
        b.entities = ["binary_sensor.hvac_drawer_editor_placeholder"];
      }
    }
    return d;
  }

  _render(full) {
    this._raf = 0;
    const res = normalizeConfig(this._displayDoc());
    const cfg = res.config;
    useCustomSymbols(cfg.customDefs);
    cfg.symbols = cfg.symbols.filter((s) => symbolDef(s.type));
    this.cfg = cfg;
    const symStyle = (cfg.options && cfg.options.symbol_style) || "flat";
    const sig = symStyle + "|" + CUSTOM_TYPES().join(",");
    if (sig !== this._customSig) {
      this._customSig = sig;
      if (this._palFill) this._palFill();
    }
    if (full !== false) this.problems = this._collectProblems();
    const W = cfg.canvas.width;
    const H = cfg.canvas.height;
    this.svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    this.svg.setAttribute("width", String(Math.round(W * this.zoom)));
    this.svg.setAttribute("height", String(Math.round(H * this.zoom)));
    this.gridRect.setAttribute("width", String(W));
    this.gridRect.setAttribute("height", String(H));
    let g = cfg.canvas.grid;
    while (g * this.zoom < 8) g *= 2;
    this.pattern.setAttribute("width", String(g));
    this.pattern.setAttribute("height", String(g));
    this.patternDot.setAttribute("r", String(svgNum(1.2 / this.zoom)));
    this.gridRect.style.display = this.snapOn ? "" : "none";
    const scene = svgBuildScene(cfg);
    while (this.sceneG.firstChild) this.sceneG.removeChild(this.sceneG.firstChild);
    while (scene.svg.firstChild) this.sceneG.appendChild(scene.svg.firstChild);
    const acks = ackMap();
    this.items = new Map();
    for (const it of scene.items) {
      try {
        svgUpdateItem(it, this.hass, this.lang, cfg.options, acks);
      } catch (e) {
        // A broken state object must not stop the editor.
      }
      it.node.removeAttribute("aria-label");
      if (it.kind === "label" && !it.span.textContent) {
        it.span.textContent = "[" + t(this.lang, "ed.placeholder") + "]";
        it.node.classList.add("ed-ph");
      }
      if (it.kind === "pipe") {
        const hit = svgEl("path", "ed-hit", { d: it.path.getAttribute("d"), "stroke-width": svgNum(Math.max(14 / this.zoom, it.cfg.width + 6)) });
        it.node.appendChild(hit);
      }
      this.items.set(it.kind + ":" + it.cfg.id, it);
    }
    this._overlay();
    this._status();
    this._syncBar();
    if (full !== false) this._props();
  }

  // Configuration errors of the real document, incl. unknown symbol types (as the card reports them).
  _collectProblems() {
    const real = normalizeConfig(this.doc);
    const errs = real.errors.slice();
    for (const s of real.config.symbols) {
      if (!symbolDef(s.type)) errs.push({ path: CFG_SOURCE_PATH.get(s) || "symbols", code: "unknown_type", params: { type: s.type } });
    }
    return errs;
  }

  _renderSoon() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => this._render(false));
  }

  _status() {
    const n = edAllRefs(this.doc).length;
    this.statusEl.textContent = t(this.lang, "ed.status", { n, z: Math.round(this.zoom * 100), x: Math.round(this.cursor[0]), y: Math.round(this.cursor[1]) });
  }

  _props() {
    const panel = this.propsEl;
    const active = this.root.activeElement;
    const key = active && panel.contains(active) ? active.getAttribute("data-f") : null;
    edBuildProps(this, panel);
    if (key) {
      const again = Array.from(panel.querySelectorAll("[data-f]")).find((e) => e.getAttribute("data-f") === key);
      if (again) again.focus();
    }
  }

  fitSoon() {
    setTimeout(() => this._fit(), 0);
  }

  _fit() {
    if (!this.cfg) return;
    const w = Math.max(100, this.view.clientWidth - 32);
    const h = Math.max(100, this.view.clientHeight - 32);
    this.zoom = clamp(Math.min(w / this.cfg.canvas.width, h / this.cfg.canvas.height), 0.1, 8);
    this._render(false);
  }

  _zoomBy(f) {
    this.zoom = clamp(this.zoom * f, 0.1, 8);
    this._render(false);
  }

  _pt(ev) {
    const r = this.svg.getBoundingClientRect();
    return [(ev.clientX - r.left) / this.zoom, (ev.clientY - r.top) / this.zoom];
  }

  // Element bounds: the DOM box for texts and labels, the model otherwise.
  _bounds(ref, el) {
    if (ref.kind === "label" || ref.kind === "text") {
      const it = this.items.get(edKey(ref));
      if (it && typeof it.node.getBBox === "function") {
        try {
          const b = it.node.getBBox();
          if (b.width || b.height) return { x1: b.x, y1: b.y, x2: b.x + b.width, y2: b.y + b.height };
        } catch (e) {
          // not rendered
        }
      }
    }
    if (!el) return null;
    const b = edBounds(ref.kind, el);
    if (ref.kind === "pipe") {
      const pad = (toNumber(el.width) || 6) / 2 + 3;
      return { x1: b.x1 - pad, y1: b.y1 - pad, x2: b.x2 + pad, y2: b.y2 + pad };
    }
    return b;
  }

  _overlay() {
    const o = this.overG;
    while (o.firstChild) o.removeChild(o.firstChild);
    const z = this.zoom;
    for (const r of this._selRefs()) {
      const b = this._bounds(r, edFind(this.doc, r));
      if (!b) continue;
      o.appendChild(svgEl("rect", "ed-sel", { x: svgNum(b.x1 - 3 / z), y: svgNum(b.y1 - 3 / z), width: svgNum(b.x2 - b.x1 + 6 / z), height: svgNum(b.y2 - b.y1 + 6 / z), "stroke-width": svgNum(1.5 / z) }));
    }
    const sel = this._selRefs();
    if (sel.length === 1 && sel[0].kind === "pipe" && this.tool === "select") {
      const el = edFind(this.doc, sel[0]);
      (Array.isArray(el.points) ? el.points : []).forEach((p, i) => {
        if (!Array.isArray(p)) return;
        const c = svgEl("circle", "ed-vtx", { cx: svgNum(p[0]), cy: svgNum(p[1]), r: svgNum(6 / z), "stroke-width": svgNum(2 / z), "data-vtx": i });
        o.appendChild(c);
      });
    }
    if (sel.length === 1 && sel[0].kind === "symbol" && this.tool === "select") {
      const el = edFind(this.doc, sel[0]);
      if (edHasProbeHandle(el)) {
        const pt = Array.isArray(el.probe) && el.probe.length >= 2 ? el.probe : edSymbolProbeOrigin(el);
        const hot = this.drag && this.drag.mode === "probe" && this.hover && this.hover.target;
        const c = svgEl("circle", "ed-probe" + (hot ? " hot" : ""), { cx: svgNum(pt[0]), cy: svgNum(pt[1]), r: svgNum(6 / z), "stroke-width": svgNum(2 / z), "data-probe": "1" });
        o.appendChild(c);
      }
    }
    const showPorts = this.tool === "pipe" || (this.drag && this.drag.mode === "vertex");
    if (showPorts) {
      for (const p of edAllPorts(this.doc)) {
        const hot = this.hover && this.hover.port && this.hover.port.x === p.x && this.hover.port.y === p.y;
        o.appendChild(svgEl("circle", "ed-port" + (hot ? " hot" : ""), { cx: p.x, cy: p.y, r: svgNum((hot ? 5 : 3.5) / z), "stroke-width": svgNum(1.5 / z) }));
      }
    }
    if (this.draft) {
      const pts = this.draft.points.concat(this.draft.preview || []);
      o.appendChild(svgEl("path", "ed-draft", { d: pts.map((p, i) => (i ? "L" : "M") + svgNum(p[0]) + " " + svgNum(p[1])).join(" "), "stroke-width": svgNum(2 / z) }));
    }
    if (this.drag && this.drag.mode === "band" && this.drag.rect) {
      const r = this.drag.rect;
      o.appendChild(svgEl("rect", "ed-band", { x: Math.min(r.x1, r.x2), y: Math.min(r.y1, r.y2), width: Math.abs(r.x2 - r.x1), height: Math.abs(r.y2 - r.y1), "stroke-width": svgNum(1 / z) }));
    }
  }

  // ---- selection ----

  _selRefs() {
    return this.sel.filter((r) => edFind(this.doc, r));
  }

  select(refs, scrollTo) {
    this.sel = refs.slice();
    this._overlay();
    this._props();
    this._syncBar();
    if (scrollTo && refs.length === 1) {
      const b = this._bounds(refs[0], edFind(this.doc, refs[0]));
      if (b) {
        const cx = ((b.x1 + b.x2) / 2) * this.zoom + 16;
        const cy = ((b.y1 + b.y2) / 2) * this.zoom + 16;
        this.view.scrollLeft = cx - this.view.clientWidth / 2;
        this.view.scrollTop = cy - this.view.clientHeight / 2;
      }
    }
  }

  _isSel(ref) {
    return this.sel.some((r) => r.kind === ref.kind && r.id === ref.id);
  }

  _refOf(target) {
    if (!target || !this.sceneG.contains(target)) return null;
    const node = target.closest("[data-id]");
    const layer = target.closest("g.pipes, g.symbols, g.labels, g.texts, g.bells");
    if (!node || !layer) return null;
    const kind = { pipes: "pipe", symbols: "symbol", labels: "label", texts: "text", bells: "bell" }[layer.getAttribute("class")];
    return kind ? { kind, id: node.getAttribute("data-id") } : null;
  }

  // ---- changes and history ----

  // Runs fn on the document, records the previous state for undo, re-renders.
  _apply(fn, rebuildProps) {
    const before = edSnapshot(this.doc);
    fn();
    this._commit(before, rebuildProps);
  }

  _commit(before, rebuildProps) {
    if (before !== edSnapshot(this.doc)) {
      this.hist.past.push(before);
      if (this.hist.past.length > ED_HISTORY_MAX) this.hist.past.shift();
      this.hist.future.length = 0;
    }
    this._render(false);
    this.problems = this._collectProblems();
    if (rebuildProps !== false) this._props();
  }

  // For the property panel (S interface, see props.js).
  apply(fn, rebuild) {
    this._apply(fn, !!rebuild);
  }

  setField(ref, key, value, rebuild) {
    this._apply(() => edSetField(this.doc, ref, key, value), !!rebuild);
  }

  rename(ref, id) {
    let ok = false;
    this._apply(() => {
      ok = edRename(this.doc, ref, id);
    }, false);
    if (ok) {
      this.sel = [{ kind: ref.kind, id }];
      this._props();
    }
    return ok;
  }

  _op(fn) {
    const refs = this._selRefs();
    if (!refs.length) return;
    this._apply(() => fn(refs));
  }

  _undo() {
    const prev = edUndo(this.hist, this.doc);
    if (!prev) return;
    this.doc = prev;
    this._render(true);
  }

  _redo() {
    const next = edRedo(this.hist, this.doc);
    if (!next) return;
    this.doc = next;
    this._render(true);
  }

  _applyTemplate(id) {
    const next = edApplyTemplate(this.doc, id);
    if (!next) return;
    if (this.io) this._closeIo();
    if (this.help) this._closeHelp(false);
    this.draft = null;
    this.sel = [];
    this._apply(() => {
      this.doc = edPrepare(next);
    }, false);
    this._render(true);
    this._fit();
    const tpl = EDITOR_TEMPLATES.find((x) => x.id === id);
    if (tpl && this.hintEl) {
      this.hintEl.textContent = t(this.lang, "ed.tpl.applied", { name: t(this.lang, tpl.labelKey) });
    }
    this.view.focus();
  }

  _delete() {
    const refs = this._selRefs();
    if (!refs.length) return;
    this._apply(() => edDelete(this.doc, refs));
    this.select([], false);
  }

  _copy() {
    const clip = edCopy(this.doc, this._selRefs());
    if (clip) {
      ED_CLIPBOARD = clip;
      this.pasteN = 0;
    }
    this._syncBar();
  }

  _paste() {
    if (!ED_CLIPBOARD) return;
    this.pasteN++;
    const off = (this._grid() || 10) * 2 * this.pasteN;
    let refs = [];
    this._apply(() => {
      refs = edPaste(this.doc, ED_CLIPBOARD, off, off);
    });
    this.select(refs, false);
  }

  _duplicate() {
    const clip = edCopy(this.doc, this._selRefs());
    if (!clip) return;
    const off = (this._grid() || 10) * 2;
    let refs = [];
    this._apply(() => {
      refs = edPaste(this.doc, clip, off, off);
    });
    this.select(refs, false);
  }

  // ---- pointer ----

  _snapPt(raw, exclude) {
    const radius = 12 / this.zoom;
    if (!this.snapOn) {
      const s = edSnapPoint(this.doc, raw[0], raw[1], 0, radius, exclude);
      return s;
    }
    return edSnapPoint(this.doc, raw[0], raw[1], this._grid(), radius, exclude);
  }

  _down(ev) {
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    this.view.focus({ preventScroll: true });
    const raw = this._pt(ev);
    if (this.tool === "pipe") return this._pipeClick(raw);
    if (this.tool !== "select") {
      const s = this._snapPt(raw);
      const kind = this.tool;
      const extra = kind === "text" ? { text: t(this.lang, "ed.kind.text") } : {};
      let ref;
      this._apply(() => {
        ref = edAdd(this.doc, kind, edDefaults(kind, s.x, s.y, extra));
      });
      this._setTool("select");
      this.select([ref], false);
      return;
    }
    const vtx = ev.target && ev.target.getAttribute ? ev.target.getAttribute("data-vtx") : null;
    if (vtx !== null) {
      const ref = this._selRefs()[0];
      this.drag = { mode: "vertex", ref, index: Number(vtx), before: edSnapshot(this.doc), moved: false, start: raw };
      this._capture(ev);
      return;
    }
    const probe = ev.target && ev.target.getAttribute ? ev.target.getAttribute("data-probe") : null;
    if (probe !== null) {
      const ref = this._selRefs()[0];
      this.drag = { mode: "probe", ref, before: edSnapshot(this.doc), moved: false, start: raw };
      this._capture(ev);
      return;
    }
    const ref = this._refOf(ev.target);
    const additive = ev.shiftKey || ev.ctrlKey || ev.metaKey || this.multi;
    if (ref) {
      if (additive) {
        this.sel = this._isSel(ref) ? this.sel.filter((r) => !(r.kind === ref.kind && r.id === ref.id)) : this.sel.concat([ref]);
        this.select(this.sel, false);
        if (!this._isSel(ref)) return;
      } else if (!this._isSel(ref)) {
        this.select([ref], false);
      }
      this.drag = { mode: "move", refs: this._selRefs(), before: edSnapshot(this.doc), start: raw, moved: false, anchor: this._anchor(ref) };
      this._capture(ev);
      return;
    }
    if (ev.pointerType === "touch" && !this.multi) {
      this.drag = { mode: "pan", x: ev.clientX, y: ev.clientY, sl: this.view.scrollLeft, st: this.view.scrollTop, moved: false };
    } else {
      this.drag = { mode: "band", start: raw, rect: null, additive, base: additive ? this.sel.slice() : [] };
    }
    this._capture(ev);
  }

  _capture(ev) {
    try {
      this.svg.setPointerCapture(ev.pointerId);
    } catch (e) {
      // no active pointer (synthetic event): dragging still works inside the canvas
    }
  }

  _anchor(ref) {
    const el = edFind(this.doc, ref);
    if (!el) return [0, 0];
    if (ref.kind === "pipe") {
      const p = Array.isArray(el.points) && Array.isArray(el.points[0]) ? el.points[0] : [0, 0];
      return [toNumber(p[0]) || 0, toNumber(p[1]) || 0];
    }
    return [toNumber(el.x) || 0, toNumber(el.y) || 0];
  }

  _move(ev) {
    const raw = this._pt(ev);
    this.cursor = raw;
    const d = this.drag;
    if (this.tool === "pipe") {
      this._pipePreview(raw);
      this._status();
      return;
    }
    if (!d) {
      this._status();
      return;
    }
    if (d.mode === "pan") {
      this.view.scrollLeft = d.sl - (ev.clientX - d.x);
      this.view.scrollTop = d.st - (ev.clientY - d.y);
      d.moved = true;
      return;
    }
    if (d.mode === "band") {
      d.rect = { x1: d.start[0], y1: d.start[1], x2: raw[0], y2: raw[1] };
      this._overlay();
      return;
    }
    const dist = Math.abs(raw[0] - d.start[0]) + Math.abs(raw[1] - d.start[1]);
    if (!d.moved && dist * this.zoom < 4) return;
    d.moved = true;
    const free = ev.altKey || !this.snapOn;
    if (d.mode === "move") {
      const g = free ? 0 : this._grid();
      const dx = edSnap(d.anchor[0] + raw[0] - d.start[0], g) - d.anchor[0];
      const dy = edSnap(d.anchor[1] + raw[1] - d.start[1], g) - d.anchor[1];
      this.doc = JSON.parse(d.before);
      edMove(this.doc, d.refs, edRound(dx), edRound(dy), true);
      this._renderSoon();
    } else if (d.mode === "vertex") {
      this.doc = JSON.parse(d.before);
      const el = edFind(this.doc, d.ref);
      const s = free ? { x: edRound(raw[0]), y: edRound(raw[1]), port: null } : this._snapPt(raw);
      this.hover = s;
      if (el && Array.isArray(el.points) && el.points[d.index]) el.points[d.index] = [s.x, s.y];
      this._renderSoon();
    } else if (d.mode === "probe") {
      this.doc = JSON.parse(d.before);
      const el = edFind(this.doc, d.ref);
      const cv = this.cfg ? this.cfg.canvas : { width: 800, height: 450 };
      const cx = clamp(raw[0], 0, cv.width);
      const cy = clamp(raw[1], 0, cv.height);
      const s = free ? { x: edRound(cx), y: edRound(cy), target: null } : edSnapProbe(this.doc, cx, cy, this._grid(), 12 / this.zoom, new Set([edKey(d.ref)]));
      this.hover = s;
      if (el) el.probe = [clamp(s.x, 0, cv.width), clamp(s.y, 0, cv.height)];
      this._renderSoon();
    }
    this._status();
  }

  _up(ev) {
    const d = this.drag;
    this.drag = null;
    this.hover = null;
    if (!d) return;
    if (this.svg.hasPointerCapture && this.svg.hasPointerCapture(ev.pointerId)) this.svg.releasePointerCapture(ev.pointerId);
    if (d.mode === "band") {
      if (d.rect) {
        const hits = edHitRect(this.doc, d.rect, (r, el) => this._bounds(r, el));
        const keys = new Set(d.base.map(edKey));
        this.select(d.base.concat(hits.filter((r) => !keys.has(edKey(r)))), false);
      } else if (!d.additive) {
        this.select([], false);
      }
      this._overlay();
      return;
    }
    if (d.mode === "pan") {
      if (!d.moved) this.select([], false);
      return;
    }
    if ((d.mode === "move" || d.mode === "vertex" || d.mode === "probe") && d.moved) {
      if (d.mode === "vertex") {
        const el = edFind(this.doc, d.ref);
        if (el && Array.isArray(el.points)) {
          const simple = edSimplify(el.points.filter(Array.isArray));
          if (simple.length >= 2) el.points = simple;
        }
      }
      this._commit(d.before, true);
    } else if (d.mode !== "probe" && d.mode !== "vertex") {
      this._overlay();
    }
  }

  _cancelDrag() {
    const d = this.drag;
    this.drag = null;
    if (d && d.before && d.moved) {
      this.doc = JSON.parse(d.before);
      this._render(false);
    } else this._overlay();
  }

  // Double click: on a pipe vertex removes it, on a selected pipe adds one.
  _dbl(ev) {
    if (this.tool === "pipe") {
      this._finishPipe();
      return;
    }
    const sel = this._selRefs();
    if (sel.length === 1 && sel[0].kind === "symbol") {
      const el = edFind(this.doc, sel[0]);
      if (el && Array.isArray(el.probe) && el.probe.length >= 2) {
        const probeAttr = ev.target && ev.target.getAttribute ? ev.target.getAttribute("data-probe") : null;
        const p = this._pt(ev);
        const r = 10 / this.zoom;
        const nearProbe = (p[0] - el.probe[0]) * (p[0] - el.probe[0]) + (p[1] - el.probe[1]) * (p[1] - el.probe[1]) <= r * r;
        if (probeAttr !== null || nearProbe) {
          this._apply(() => {
            delete el.probe;
          }, true);
          return;
        }
      }
    }
    if (sel.length !== 1 || sel[0].kind !== "pipe") return;
    const ref = sel[0];
    const vtx = ev.target && ev.target.getAttribute ? ev.target.getAttribute("data-vtx") : null;
    const el = edFind(this.doc, ref);
    if (!el || !Array.isArray(el.points)) return;
    if (vtx !== null) {
      if (el.points.length <= 2) return;
      this._apply(() => {
        el.points.splice(Number(vtx), 1);
      });
      return;
    }
    const hit = this._refOf(ev.target);
    if (!hit || hit.kind !== "pipe" || hit.id !== ref.id) return;
    const p = this._pt(ev);
    // Insert on the nearest segment, projected onto it.
    let best = -1;
    let bestD = Infinity;
    let proj = null;
    for (let i = 0; i + 1 < el.points.length; i++) {
      const a = el.points[i];
      const b = el.points[i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = dx * dx + dy * dy || 1;
      const u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len, 0, 1);
      const q = [a[0] + u * dx, a[1] + u * dy];
      const dd = (q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]);
      if (dd < bestD) {
        bestD = dd;
        best = i;
        proj = q;
      }
    }
    if (best < 0) return;
    const g = this._grid();
    const a = el.points[best];
    const b = el.points[best + 1];
    const q = a[1] === b[1] ? [edSnap(proj[0], g), a[1]] : a[0] === b[0] ? [a[0], edSnap(proj[1], g)] : [edSnap(proj[0], g), edSnap(proj[1], g)];
    this._apply(() => {
      el.points.splice(best + 1, 0, q);
    });
  }

  // ---- pipe tool ----

  _pipeNext(raw) {
    const d = this.draft;
    const s = this._snapPt(raw);
    const prev = d.points[d.points.length - 1];
    if (s.port) {
      let hf = true;
      if (d.points.length >= 2) {
        const pp = d.points[d.points.length - 2];
        hf = pp[1] !== prev[1];
      }
      return { pts: edRoute(prev, [s.x, s.y], hf), port: s.port, snap: s };
    }
    return { pts: [edOrtho(prev, [s.x, s.y])], port: null, snap: s };
  }

  _pipeClick(raw) {
    if (!this.draft) {
      const s = this._snapPt(raw);
      this.draft = { points: [[s.x, s.y]], preview: null };
      this._overlay();
      return;
    }
    const n = this._pipeNext(raw);
    const last = this.draft.points[this.draft.points.length - 1];
    const end = n.pts[n.pts.length - 1];
    if (end[0] === last[0] && end[1] === last[1]) {
      this._finishPipe();
      return;
    }
    for (const p of n.pts) this.draft.points.push(p);
    this.draft.preview = null;
    if (n.port) this._finishPipe();
    else this._overlay();
  }

  _pipePreview(raw) {
    this.hover = this._snapPt(raw);
    if (this.draft) this.draft.preview = this._pipeNext(raw).pts;
    this._overlay();
  }

  _finishPipe() {
    const d = this.draft;
    this.draft = null;
    if (!d) return;
    const pts = edSimplify(d.points);
    if (pts.length < 2) {
      this._overlay();
      return;
    }
    let ref;
    this._apply(() => {
      ref = edAdd(this.doc, "pipe", { medium: this.lastMedium, points: pts });
    });
    this._setTool("select");
    this.select([ref], false);
  }

  // ---- keyboard ----

  _escape() {
    if (this.help) return this._closeHelp();
    if (this.io) return this._closeIo();
    if (this.draft) {
      this.draft = null;
      this._overlay();
      return;
    }
    if (this.tool !== "select") return this._setTool("select");
    if (this.sel.length) return this.select([], false);
  }

  _key(ev) {
    const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
    const typing = tag === "input" || tag === "textarea" || tag === "select";
    const mod = ev.ctrlKey || ev.metaKey;
    const k = ev.key;
    if (!this._native && k === "Tab") {
      this._trapFocus(ev);
      return;
    }
    if (k === "Escape") {
      ev.preventDefault();
      if (typing && ev.target.blur) ev.target.blur();
      else this._escape();
      return;
    }
    if (typing || this.io) return;
    if (k === "F1" || (k === "?" && !mod)) {
      ev.preventDefault();
      ev.stopPropagation();
      this._toggleHelp();
      return;
    }
    if (this.help) return;
    const lower = typeof k === "string" ? k.toLowerCase() : "";
    let handled = true;
    if (mod && lower === "z" && !ev.shiftKey) this._undo();
    else if (mod && (lower === "y" || (lower === "z" && ev.shiftKey))) this._redo();
    else if (mod && lower === "c") this._copy();
    else if (mod && lower === "x") {
      this._copy();
      this._delete();
    } else if (mod && lower === "v") this._paste();
    else if (mod && lower === "d") this._duplicate();
    else if (mod && lower === "a") this.select(edAllRefs(this.doc), false);
    else if (mod) handled = false;
    else if (k === "Delete" || k === "Backspace") this._delete();
    else if (k === "Enter" && this.draft) this._finishPipe();
    else if (lower === "r") this._op((r) => edRotate(this.doc, r, this._grid()));
    else if (lower === "m") this._op((r) => edMirror(this.doc, r, this._grid()));
    else if (k === "+" || k === "=") this._op((r) => edResize(this.doc, r, 1.25));
    else if (k === "-") this._op((r) => edResize(this.doc, r, 0.8));
    else if (lower === "v") this._setTool("select");
    else if (lower === "p") this._setTool("pipe");
    else if (lower === "l") this._setTool("label");
    else if (lower === "t") this._setTool("text");
    else if (lower === "b") this._setTool("bell");
    else if (k.startsWith("Arrow") && this._selRefs().length) {
      const step = ev.shiftKey ? 1 : this._grid() || 1;
      const dx = k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0;
      const dy = k === "ArrowUp" ? -step : k === "ArrowDown" ? step : 0;
      this._op((r) => edMove(this.doc, r, dx, dy, true));
    } else handled = false;
    if (handled) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  }

  // ---- help ----

  _toggleHelp() {
    if (this.help) this._closeHelp();
    else this._openHelp();
  }

  _openHelp() {
    if (this.help) return;
    if (this.io) this._closeIo();
    const L = this.lang;
    const help = edNode("div", "help");
    help.id = "ed-help-panel";
    help.setAttribute("role", "region");
    help.setAttribute("aria-labelledby", "ed-help-title");
    const inner = edNode("div", "help-inner");
    const head = edNode("div", "help-head");
    const title = edNode("h3", "", t(L, "ed.help.title"));
    title.id = "ed-help-title";
    head.appendChild(title);
    const closeBtn = edNode("button", "ed-ico help-close", "×");
    closeBtn.type = "button";
    closeBtn.title = t(L, "ed.help.close");
    closeBtn.setAttribute("aria-label", t(L, "ed.help.close"));
    closeBtn.setAttribute("data-act", "help_close");
    closeBtn.addEventListener("click", () => this._closeHelp());
    head.appendChild(closeBtn);
    inner.appendChild(head);

    const tipsBox = edNode("div", "box");
    tipsBox.appendChild(edNode("div", "cap", t(L, "ed.help.tips_title")));
    const ul = edNode("ul", "help-tips");
    for (const k of ["tip_palette", "tip_pipe", "tip_props", "tip_touch", "tip_save"]) {
      ul.appendChild(edNode("li", "", t(L, "ed.help." + k)));
    }
    tipsBox.appendChild(ul);
    inner.appendChild(tipsBox);

    const keysBox = edNode("div", "box");
    keysBox.appendChild(edNode("div", "cap", t(L, "ed.help.keys_title")));
    const dl = edNode("dl", "help-keys");
    const addKey = (parts, descKey) => {
      const dt = edNode("dt");
      for (const p of parts) {
        if (p.kbd) dt.appendChild(edNode("kbd", "", p.kbd));
        else dt.appendChild(document.createTextNode(p.txt));
      }
      dl.appendChild(dt);
      dl.appendChild(edNode("dd", "", t(L, "ed.help." + descKey)));
    };
    addKey([{ kbd: "V" }, { txt: " / " }, { kbd: "P" }, { txt: " / " }, { kbd: "L" }, { txt: " / " }, { kbd: "T" }, { txt: " / " }, { kbd: "B" }], "k_tools");
    addKey([{ kbd: "R" }], "k_rotate");
    addKey([{ kbd: "M" }], "k_mirror");
    addKey([{ kbd: "+" }, { txt: " / " }, { kbd: "-" }], "k_resize");
    addKey([{ kbd: "↑↓←→" }, { txt: " / " }, { kbd: "Shift" }, { txt: "+" }, { kbd: "↑↓←→" }], "k_nudge");
    addKey([{ kbd: "Ctrl+Z" }, { txt: " / " }, { kbd: "Ctrl+Y" }], "k_undo");
    addKey([{ kbd: "Ctrl+C" }, { txt: " / " }, { kbd: "X" }, { txt: " / " }, { kbd: "V" }, { txt: " / " }, { kbd: "D" }, { txt: " / " }, { kbd: "A" }], "k_clip");
    addKey([{ kbd: "Delete" }], "k_del");
    addKey([{ kbd: "Enter" }], "k_enter");
    addKey([{ kbd: "Alt" }], "k_alt");
    addKey([{ kbd: "Ctrl" }, { txt: " + wheel" }], "k_zoom");
    addKey([{ kbd: "Escape" }], "k_esc");
    addKey([{ kbd: "?" }, { txt: " / " }, { kbd: "F1" }], "k_help");
    keysBox.appendChild(dl);
    inner.appendChild(keysBox);

    const guideBox = edNode("div", "box");
    guideBox.appendChild(edNode("div", "cap", t(L, "ed.help.guide_title")));
    const link = edNode("a", "help-link", t(L, "ed.help.guide_link"));
    link.href = "https://github.com/nomadbeni/ha-hvac-drawer/blob/main/docs/GUIDE.md";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    guideBox.appendChild(link);
    guideBox.appendChild(edNode("div", "ed-muted", t(L, "ed.help.guide_note")));
    inner.appendChild(guideBox);

    help.appendChild(inner);
    this.main.appendChild(help);
    this.help = help;
    if (this.b && this.b.help) this.b.help.setAttribute("aria-expanded", "true");
    closeBtn.focus();
  }

  _closeHelp(restoreFocus) {
    if (!this.help) return;
    if (this.help.parentNode) this.help.parentNode.removeChild(this.help);
    this.help = null;
    if (this.b && this.b.help) {
      this.b.help.setAttribute("aria-expanded", "false");
      if (restoreFocus !== false) this.b.help.focus();
    }
  }

  // ---- import / export ----

  _openIo() {
    if (this.sendPanel) this._closeIo();
    if (this.io) return;
    if (this.help) this._closeHelp(false);
    const L = this.lang;
    const io = edNode("div", "io");
    io.id = "ed-io-panel";
    io.setAttribute("role", "region");
    io.setAttribute("aria-label", t(L, "ed.io"));
    io.appendChild(edNode("h3", "", t(L, "ed.io")));
    const row = edNode("div", "row");
    const fmt = edSelectField(t(L, "ed.io.format"), "yaml", [["yaml", "YAML"], ["json", "JSON"], ["tessera", t(L, "ed.io.tessera")]], () => {}, "io.format");
    const fmtSel = fmt.querySelector("select");
    row.appendChild(fmt);
    io.appendChild(row);
    const ta = edNode("textarea");
    ta.setAttribute("aria-label", t(L, "ed.io.text"));
    ta.spellcheck = false;
    io.appendChild(ta);
    const tsBox = edNode("div", "io-tessera");
    tsBox.hidden = true;
    io.appendChild(tsBox);
    const msg = edNode("div", "msg");
    msg.setAttribute("role", "status");
    const say = (text, err) => {
      msg.textContent = text;
      msg.className = "msg" + (err ? " err" : "");
    };
    const btns = edNode("div", "row");
    const mk = (label, fn, primary) => {
      const b = edNode("button", "ed-btn" + (primary ? " primary" : ""), label);
      b.type = "button";
      b.addEventListener("click", fn);
      btns.appendChild(b);
      return b;
    };
    let lastTessera = null;
    let previewSize = "2x2";
    let showOmitted = true;
    const SVGNS = "http://www.w3.org/2000/svg";
    const svgEl = (name, attrs, text) => {
      const el = document.createElementNS(SVGNS, name);
      for (const k of Object.keys(attrs || {})) el.setAttribute(k, String(attrs[k]));
      if (text != null) el.textContent = text;
      return el;
    };
    // Live preview of the compact schema (pure model: tesseraPreviewModel); SVG built with DOM calls only.
    const renderTesseraPreview = (res) => {
      const box = edNode("div", "box io-ts-prev");
      box.appendChild(edNode("div", "cap", t(L, "ed.tessera.preview_title")));
      const sizes = [["2x2", "2 × 2"], ["3x2", "3 × 2"], ["4x3", "4 × 3"], ["full", t(L, "ed.tessera.preview_full")]];
      box.appendChild(edSelectField(t(L, "ed.tessera.preview_size"), previewSize, sizes, (v) => {
        previewSize = v;
        renderTesseraPanel(res);
      }, "io.tessera_preview_size"));
      box.appendChild(edCheckField(t(L, "ed.tessera.preview_show_omitted"), showOmitted, (v) => {
        showOmitted = !!v;
        renderTesseraPanel(res);
      }, "io.tessera_preview_omitted"));
      const parsed = edParseTessera(res.chunks);
      const cfgNorm = normalizeConfig(this.doc || {}).config;
      const model = tesseraPreviewModel(parsed, previewSize, res.entities, cfgNorm, res.kept);
      if (!model.ok) {
        box.appendChild(edNode("div", "ed-muted", t(L, "ed.tessera.preview_error")));
        return box;
      }
      const svg = svgEl("svg", { viewBox: "0 0 " + model.width + " " + model.height, width: model.width, height: model.height, role: "img", "aria-label": t(L, "ed.tessera.preview_title") });
      svg.appendChild(svgEl("rect", { class: "pv-frame", x: model.frame.x, y: model.frame.y, width: model.frame.w, height: model.frame.h }));
      if (showOmitted) {
        // Ghost layer: omitted source elements (dashed, faint, with a cross mark: not colour-only).
        const gl = svgEl("g", { class: "pv-ghosts" });
        const cross = (cx, cy, r) => {
          const c = svgEl("path", { class: "pv-gx", d: "M" + (cx - r) + " " + (cy - r) + "L" + (cx + r) + " " + (cy + r) + "M" + (cx + r) + " " + (cy - r) + "L" + (cx - r) + " " + (cy + r) });
          return c;
        };
        for (const g of model.ghosts) {
          if (g.type === "pipe") {
            gl.appendChild(svgEl("polyline", { class: "pv-ghost pv-gpipe", points: g.points.map((q) => q.join(",")).join(" ") }));
            const mid = g.points[Math.floor(g.points.length / 2)];
            gl.appendChild(cross(mid[0], mid[1], 3));
          } else if (g.type === "symbol") {
            gl.appendChild(svgEl("rect", { class: "pv-ghost pv-gsym", x: g.x - g.w / 2, y: g.y - g.h / 2, width: g.w, height: g.h, rx: 2, transform: "rotate(" + g.rot + " " + g.x + " " + g.y + ")" }));
            gl.appendChild(cross(g.x, g.y, g.w / 4));
          } else if (g.type === "bell") {
            gl.appendChild(svgEl("circle", { class: "pv-ghost pv-gsym", cx: g.x, cy: g.y, r: g.r }));
            gl.appendChild(cross(g.x, g.y, g.r / 2));
          } else {
            gl.appendChild(svgEl("text", { class: "pv-gtxt", x: g.x, y: g.y }, "\u00d7 " + g.text));
            gl.appendChild(svgEl("line", { class: "pv-ghost", x1: g.x, y1: g.y + 2, x2: g.x + (g.text.length + 2) * 5.4, y2: g.y + 2 }));
          }
        }
        svg.appendChild(gl);
      }
      for (const it of model.items) {
        if (it.type === "pipe") {
          svg.appendChild(svgEl("polyline", { class: "pv-pipe", "data-med": it.med, points: it.points.map((q) => q.join(",")).join(" ") }));
        }
      }
      for (const it of model.items) {
        if (it.type === "symbol") {
          const g = svgEl("g", { class: "pv-symbol" + (it.tappable ? " tappable" : ""), transform: "translate(" + it.x + " " + it.y + ")" });
          g.appendChild(svgEl("rect", { class: "pv-sym" + (it.tappable ? " pv-tap" : ""), x: -it.w / 2, y: -it.h / 2, width: it.w, height: it.h, rx: 2, transform: "rotate(" + it.rot + ")" }));
          g.appendChild(svgEl("text", { class: "pv-txt" }, it.kind));
          svg.appendChild(g);
        } else if (it.type === "label") {
          svg.appendChild(svgEl("text", { class: "pv-lbl", x: it.x, y: it.y }, it.text));
        } else if (it.type === "bell") {
          const g = svgEl("g", { class: "pv-bellg", transform: "translate(" + it.x + " " + it.y + ")" });
          g.appendChild(svgEl("circle", { class: "pv-bell", r: it.r }));
          g.appendChild(svgEl("text", { class: "pv-txt" }, "!"));
          svg.appendChild(g);
        }
      }
      box.appendChild(svg);
      box.appendChild(edNode("div", "ed-muted", t(L, "ed.tessera.preview_tappable", { count: model.tappable })));
      const om = tesseraPreviewOmitted(cfgNorm, parsed, res.kept);
      const omTotal = om.pipes + om.symbols + om.labels + om.bells + om.texts;
      const omEl = edNode("div", omTotal ? "io-ts-omitted" : "ed-muted", omTotal ? t(L, "ed.tessera.preview_omitted", om) : t(L, "ed.tessera.preview_none_omitted"));
      box.appendChild(omEl);
      if (showOmitted) box.appendChild(edNode("div", "ed-muted io-ts-legend", t(L, "ed.tessera.preview_legend")));
      box.appendChild(edNode("div", "ed-muted", t(L, "ed.tessera.preview_note")));
      return box;
    };
    let fileBtn = null;
    let importBtn = null;
    const noteEl = edNode("div", "ed-muted", t(L, "ed.io.note"));
    const renderTesseraPanel = (res) => {
      while (tsBox.firstChild) tsBox.removeChild(tsBox.firstChild);
      const oldEl = edNode("div", "io-ts-old", t(L, "ed.tessera.old_method"));
      const toSend = edNode("button", "ed-btn", t(L, "ed.send.title"));
      toSend.type = "button";
      toSend.addEventListener("click", () => this._openSend());
      oldEl.appendChild(toSend);
      tsBox.appendChild(oldEl);
      const bEl = edNode(
        "div",
        "io-ts-budget" + (res.bytes.fits ? "" : " over"),
        t(L, res.bytes.fits ? "ed.tessera.budget_ok" : "ed.tessera.budget_over", {
          chars: res.bytes.schemaChars,
          chunks: res.bytes.chunks,
          maxChunks: res.bytes.maxChunks,
          chunkChars: res.bytes.chunkChars,
          total: res.bytes.totalOptionBytes,
          max: res.bytes.maxOptionBytes,
        }),
      );
      tsBox.appendChild(bEl);
      if (res.warnings.length) {
        const wUl = edNode("ul", "io-ts-warns");
        for (const w of res.warnings) {
          wUl.appendChild(edNode("li", "", t(L, "ed.tessera.w_" + w.code, w)));
        }
        tsBox.appendChild(wUl);
      }
      const entBox = edNode("div", "box");
      entBox.appendChild(edNode("div", "cap", t(L, "ed.tessera.entities_title")));
      if (!res.entities.length) {
        entBox.appendChild(edNode("div", "ed-muted", t(L, "ed.tessera.no_entities")));
      } else {
        const ul = edNode("ul", "io-ts-list");
        for (const e of res.entities) {
          const li = edNode("li");
          li.appendChild(edNode("span", "io-ts-slot", e.slot));
          li.appendChild(edNode("span", "", e.entity));
          ul.appendChild(li);
        }
        entBox.appendChild(ul);
      }
      tsBox.appendChild(entBox);
      tsBox.appendChild(renderTesseraPreview(res));
    };
    const exportNow = () => {
      const isTs = fmtSel.value === "tessera";
      ta.readOnly = isTs;
      tsBox.hidden = !isTs;
      if (fileBtn) fileBtn.disabled = isTs;
      if (importBtn) importBtn.disabled = isTs;
      noteEl.textContent = t(L, isTs ? "ed.tessera.note" : "ed.io.note");
      copyBtn.textContent = t(L, isTs ? "ed.tessera.copy_all" : "ed.io.copy");
      if (isTs) {
        lastTessera = edExportTessera(this.doc);
        // One chunk per line: each line is one item of the Tessera "schema" text list.
        ta.value = lastTessera.chunks.join("\n");
        renderTesseraPanel(lastTessera);
      } else {
        lastTessera = null;
        ta.value = edExportText(this.doc, fmtSel.value);
      }
      say("", false);
    };
    fmtSel.addEventListener("change", exportNow);
    mk(t(L, "ed.io.export"), exportNow);
    const copyBtn = mk(t(L, "ed.io.copy"), () => {
      if (!ta.value) exportNow();
      // The whole text in one piece, also without the clipboard API (plain http).
      edCopyText(ta.value, io).then((ok) => {
        if (ok) say(t(L, "ed.io.copied"), false);
        else {
          ta.select();
          say(t(L, "ed.io.copy_manual"), true);
        }
      });
    });
    mk(t(L, "ed.io.download"), () => {
      if (!ta.value) exportNow();
      const isTs = fmtSel.value === "tessera";
      const json = fmtSel.value === "json" || isTs;
      // `kept` is editor-internal (preview ghosts), not part of the exported package.
      const tsOut = isTs ? Object.assign({}, lastTessera || edExportTessera(this.doc)) : null;
      if (tsOut) delete tsOut.kept;
      const content = isTs ? JSON.stringify(tsOut, null, 2) + "\n" : ta.value;
      const blob = new Blob([content], { type: json ? "application/json" : "text/yaml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = isTs ? "hvac-drawer-tessera.json" : "hvac-drawer." + (json ? "json" : "yaml");
      io.appendChild(a);
      a.click();
      io.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    const file = edNode("input");
    file.type = "file";
    file.accept = ".yaml,.yml,.json,text/yaml,application/json,text/plain";
    file.hidden = true;
    file.addEventListener("change", () => {
      const f = file.files && file.files[0];
      file.value = "";
      if (!f) return;
      if (f.size > YAML_MAX_BYTES) return say(t(L, "ed.err.import_too_big", { kb: YAML_MAX_BYTES / 1024 }), true);
      const reader = new FileReader();
      reader.onload = () => {
        ta.value = typeof reader.result === "string" ? reader.result : "";
        say("", false);
      };
      reader.onerror = () => say(t(L, "ed.err.file"), true);
      reader.readAsText(f);
    });
    io.appendChild(file);
    fileBtn = mk(t(L, "ed.io.file"), () => file.click());
    importBtn = mk(t(L, "ed.io.import"), () => {
      if (fmtSel.value === "tessera") return;
      const r = edImportText(ta.value);
      if (!r.ok) return say(t(L, "ed.err." + r.code, Object.assign({ line: r.line }, r.params || {})), true);
      if (!window.confirm(t(L, "ed.io.replace"))) return;
      const type = this.doc.type;
      this._apply(() => {
        const next = edPrepare(r.config);
        if (type !== undefined) next.type = type;
        this.doc = next;
      });
      this.sel = [];
      this._render(true);
      this._fit();
      say(t(L, "ed.io.imported", { n: r.errors.length }), r.errors.length > 0);
    }, true);
    mk(t(L, "ed.io.close"), () => this._closeIo());
    io.appendChild(btns);
    io.appendChild(msg);
    io.appendChild(noteEl);
    this.main.appendChild(io);
    this.io = io;
    if (this.b && this.b.io) this.b.io.setAttribute("aria-expanded", "true");
    exportNow();
    ta.focus();
  }

  // ---- send to display ----

  _openSend() {
    if (this.sendPanel) return;
    if (this.help) this._closeHelp(false);
    if (this.io) this._closeIo();
    this.sendPanel = new EdSendPanel(this);
    this.io = this.sendPanel.el;
    this.main.appendChild(this.io);
    if (this.b && this.b.send) this.b.send.setAttribute("aria-expanded", "true");
    this.sendPanel.start();
  }

  _closeIo() {
    if (!this.io) return;
    this.io.parentNode.removeChild(this.io);
    this.io = null;
    if (this.sendPanel) this.sendPanel.stop();
    this.sendPanel = null;
    for (const k of ["io", "send"]) if (this.b && this.b[k]) this.b[k].setAttribute("aria-expanded", "false");
    this.view.focus();
  }
}
