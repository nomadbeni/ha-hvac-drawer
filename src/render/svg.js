// SVG scene construction and per-element updates.
// All user-controlled text goes through textContent; numbers are validated before use.
// The only innerHTML use is for built-in and allow-list-sanitized custom symbol markup.

const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_ACTIVE_LOOKS = ["running", "open", "heating", "cooling", "defrost"];
const SVG_MEDIA = ["supply", "return", "dhw", "dhw_circ", "cold", "gas", "refrigerant", "air_supply", "air_extract", "generic"];
const SVG_ANCHORS = { start: "start", middle: "middle", end: "end" };

function svgNum(v, def) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : def === undefined ? 0 : def;
}

function svgEl(tag, cls, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  if (cls) el.setAttribute("class", cls);
  if (attrs) {
    for (const k of Object.keys(attrs)) el.setAttribute(k, String(attrs[k]));
  }
  return el;
}

function svgText(tag, cls, text, attrs) {
  const el = svgEl(tag, cls, attrs);
  el.textContent = text;
  return el;
}

function svgIsInteractive(cfg) {
  return ["tap_action", "hold_action", "double_tap_action"].some((k) => cfg[k] && cfg[k].action && cfg[k].action !== "none");
}

// Half extents of a symbol frame after rotation and scale.
function svgExtents(def, cfg) {
  const size = def && Array.isArray(def.size) ? def.size : [40, 40];
  const rad = ((Number(cfg.rotation) || 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  const w = size[0] * c + size[1] * s;
  const h = size[0] * s + size[1] * c;
  return { ex: svgNum((w / 2) * cfg.scale), ey: svgNum((h / 2) * cfg.scale) };
}

function svgBadge(cls, label) {
  const g = svgEl("g", "ov-badge " + cls);
  g.appendChild(svgEl("circle", "", { r: 8, cx: 0, cy: 0 }));
  if (label) g.appendChild(svgText("text", "", label, { x: 0, y: 4.2 }));
  return g;
}

// Local origin of a symbol's measurement probe (relative to the symbol centre).
function svgProbeOrigin(def, cfg) {
  const ports = def && Array.isArray(def.ports) ? def.ports : [];
  const tap = ports.find((p) => p && p.name === "tap");
  const size = def && Array.isArray(def.size) ? def.size : [40, 40];
  const lx = (tap ? tap.x : 0) * (cfg.mirror ? -cfg.scale : cfg.scale);
  const ly = (tap ? tap.y : size[1] / 2) * cfg.scale;
  const rad = ((Number(cfg.rotation) || 0) * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [svgNum(lx * c - ly * s), svgNum(lx * s + ly * c)];
}

function svgBuildProbe(cfg, def) {
  const [ox, oy] = svgProbeOrigin(def, cfg);
  const pg = svgEl("g", "sym-probe", { "data-for": cfg.id, "aria-hidden": "true" });
  pg.appendChild(svgEl("line", "probe-line", { x1: svgNum(cfg.x + ox), y1: svgNum(cfg.y + oy), x2: svgNum(cfg.probe[0]), y2: svgNum(cfg.probe[1]) }));
  pg.appendChild(svgEl("circle", "probe-dot", { cx: svgNum(cfg.probe[0]), cy: svgNum(cfg.probe[1]), r: 3.5 }));
  return pg;
}

function svgBuildSymbol(cfg, def, symbolStyle) {
  const { ex, ey } = svgExtents(def, cfg);
  const g = svgEl("g", "sym", {
    "data-id": cfg.id,
    "data-type": cfg.type,
    "data-look": "none",
    transform: "translate(" + svgNum(cfg.x) + " " + svgNum(cfg.y) + ")",
  });
  const item = { kind: "symbol", cfg, def, node: g, ex, ey, interactive: svgIsInteractive(cfg) };
  item.title = svgEl("title");
  g.appendChild(item.title);
  g.appendChild(svgEl("rect", "hit", { x: -ex, y: -ey, width: ex * 2, height: ey * 2, rx: 4 }));
  const art = svgEl("g", "art", {
    "aria-hidden": "true",
    transform: "rotate(" + svgNum(cfg.rotation) + ") scale(" + svgNum(cfg.mirror ? -cfg.scale : cfg.scale, 1) + " " + svgNum(cfg.scale, 1) + ")",
  });
  art.innerHTML = symbolDraw(cfg.type, cfg.params || {}, symbolStyle); // static-markup: built-in or allow-list-sanitized custom symbol
  g.appendChild(art);
  const ovl = svgEl("g", "ovl", { "aria-hidden": "true" });
  ovl.appendChild(svgEl("rect", "ov-outline", { x: -ex, y: -ey, width: ex * 2, height: ey * 2, rx: 4 }));
  const fault = svgBadge("ov-badge-fault", "!");
  fault.setAttribute("transform", "translate(" + svgNum(ex - 2) + " " + svgNum(-ey + 2) + ")");
  const unavail = svgBadge("ov-badge-unavail", "?");
  unavail.setAttribute("transform", "translate(" + svgNum(ex - 2) + " " + svgNum(-ey + 2) + ")");
  const manual = svgBadge("ov-badge-manual", "");
  manual.setAttribute("transform", "translate(" + svgNum(-ex + 2) + " " + svgNum(-ey + 2) + ")");
  // Simple hand glyph: palm and four fingers plus thumb.
  manual.appendChild(svgEl("path", "", { d: "M-3.5 4 V0 M-1.2 4 V-4.5 M1.2 4 V-4.5 M3.5 4 V-2 M-3.5 1 L-5.5 -1" }));
  manual.appendChild(svgEl("path", "", { d: "M-3.5 4 H3.5" }));
  ovl.appendChild(fault);
  ovl.appendChild(unavail);
  ovl.appendChild(manual);
  const barW = Math.max(16, Math.min(32, ex * 2 - 8));
  const pos = svgEl("g", "ov-pos", { transform: "translate(4 " + svgNum(ey + 4) + ")" });
  pos.appendChild(svgEl("rect", "ov-pos-track", { x: 0, y: 0, width: barW, height: 5, rx: 2 }));
  item.posBar = svgEl("rect", "ov-pos-bar", { x: 0, y: 0, width: 0, height: 5, rx: 2 });
  item.posBarW = barW;
  pos.appendChild(item.posBar);
  item.posText = svgText("text", "", "", { x: svgNum(barW / 2), y: 16 });
  pos.appendChild(item.posText);
  ovl.appendChild(pos);
  g.appendChild(ovl);
  g.appendChild(svgEl("rect", "focus", { x: -ex - 3, y: -ey - 3, width: ex * 2 + 6, height: ey * 2 + 6, rx: 6 }));
  return item;
}

function svgBuildPipe(cfg) {
  const d = cfg.points.map((p, i) => (i ? "L" : "M") + svgNum(p[0]) + " " + svgNum(p[1])).join(" ");
  const medium = SVG_MEDIA.indexOf(cfg.medium) >= 0 ? cfg.medium : "generic";
  const dashed = cfg.dashed || medium === "dhw_circ";
  const g = svgEl("g", "pipe-grp", { "data-id": cfg.id });
  const path = svgEl("path", "pipe" + (dashed ? " dashed" : ""), {
    d,
    "data-medium": medium,
    "stroke-width": svgNum(cfg.width, 6),
  });
  if (cfg.color) path.style.setProperty("stroke", cfg.color);
  const flow = svgEl("path", "flow", { d, "stroke-width": svgNum(Math.max(1, cfg.width * 0.3), 2) });
  g.appendChild(path);
  g.appendChild(flow);
  return { kind: "pipe", cfg, node: g, path, flow, interactive: false };
}

function svgBuildLabel(cfg) {
  const node = svgEl("text", "lbl", {
    "data-id": cfg.id,
    "data-look": "none",
    x: svgNum(cfg.x),
    y: svgNum(cfg.y),
    "font-size": svgNum(cfg.size, 14),
    "text-anchor": SVG_ANCHORS[cfg.anchor] || "middle",
    "dominant-baseline": "central",
  });
  const item = { kind: "label", cfg, node, interactive: svgIsInteractive(cfg) };
  item.title = svgEl("title");
  node.appendChild(item.title);
  item.span = svgEl("tspan");
  node.appendChild(item.span);
  if (cfg.sparkline) {
    const spark = svgEl("g", "lbl-spark", {
      "data-for": cfg.id,
      "data-look": "none",
      "data-has": "0",
      "aria-hidden": "true",
    });
    if (cfg.sparkline.color) spark.style.setProperty("--hd-spark-custom", cfg.sparkline.color);
    item.sparkTitle = svgEl("title");
    item.sparkArea = svgEl("path", "spark-area", { d: "" });
    item.sparkLine = svgEl("path", "spark-line", { d: "" });
    item.sparkDot = svgEl("circle", "spark-dot", { r: 1.8, cx: 0, cy: 0 });
    spark.appendChild(item.sparkTitle);
    spark.appendChild(item.sparkArea);
    spark.appendChild(item.sparkLine);
    spark.appendChild(item.sparkDot);
    item.spark = spark;
  }
  return item;
}

function svgBuildTextItem(cfg) {
  const node = svgEl("text", "txt", {
    "data-id": cfg.id,
    x: svgNum(cfg.x),
    y: svgNum(cfg.y),
    "font-size": svgNum(cfg.size, 16),
    "text-anchor": SVG_ANCHORS[cfg.anchor] || "start",
    "font-weight": cfg.weight === "bold" ? "bold" : "normal",
  });
  node.appendChild(svgText("tspan", "", cfg.text));
  const interactive = svgIsInteractive(cfg);
  if (interactive) node.setAttribute("aria-label", cfg.text);
  return { kind: "text", cfg, node, interactive };
}

// Alarm bell: glyph drawn from constant path data, count badge (textContent)
// and a check mark for "acknowledged". Base size 28 x 28 units, centred.
function svgBuildBell(cfg) {
  const sc = svgNum(cfg.scale, 1);
  const g = svgEl("g", "bell", {
    "data-id": cfg.id,
    "data-status": "none",
    transform: "translate(" + svgNum(cfg.x) + " " + svgNum(cfg.y) + ")",
  });
  const item = { kind: "bell", cfg, node: g, interactive: svgIsInteractive(cfg) };
  item.title = svgEl("title");
  g.appendChild(item.title);
  const art = svgEl("g", "bell-art", { "aria-hidden": "true", transform: "scale(" + sc + ")" });
  art.appendChild(svgEl("rect", "hit", { x: -15, y: -15, width: 30, height: 30, rx: 6 }));
  art.appendChild(svgEl("path", "bell-glyph", {
    d: "M0 -11 C1.2 -11 2 -10.3 2 -9.3 C5.3 -8.4 7.2 -5.6 7.2 -1.8 V3 L9.6 6.2 V7.6 H-9.6 V6.2 L-7.2 3 V-1.8 C-7.2 -5.6 -5.3 -8.4 -2 -9.3 C-2 -10.3 -1.2 -11 0 -11 Z",
  }));
  art.appendChild(svgEl("path", "bell-clapper", { d: "M-2.8 9.4 A2.8 2.8 0 0 0 2.8 9.4 Z" }));
  const badge = svgEl("g", "bell-count", { transform: "translate(9 -9)" });
  badge.appendChild(svgEl("circle", "", { r: 7, cx: 0, cy: 0 }));
  item.countText = svgText("text", "", "", { x: 0, y: 3.6 });
  badge.appendChild(item.countText);
  art.appendChild(badge);
  const ack = svgEl("g", "bell-ack", { transform: "translate(-9 9)" });
  ack.appendChild(svgEl("circle", "", { r: 6, cx: 0, cy: 0 }));
  ack.appendChild(svgEl("path", "", { d: "M-3 0 L-1 2.2 L3 -2.2" }));
  art.appendChild(ack);
  art.appendChild(svgEl("rect", "focus", { x: -17, y: -17, width: 34, height: 34, rx: 7 }));
  g.appendChild(art);
  return item;
}

// Builds the whole scene. Returns { svg, items, byId } (byId: element id -> items).
function svgBuildScene(config) {
  const cv = config.canvas;
  const svg = svgEl("svg", "canvas", {
    viewBox: "0 0 " + svgNum(cv.width) + " " + svgNum(cv.height),
    preserveAspectRatio: "xMidYMid meet",
    role: "group",
  });
  svg.setAttribute("aria-label", config.title || "HVAC");
  const items = [];
  if (cv.background === "card") svg.appendChild(svgEl("rect", "bg", { x: 0, y: 0, width: svgNum(cv.width), height: svgNum(cv.height) }));
  const layers = {
    pipes: svgEl("g", "pipes", { "aria-hidden": "true" }),
    symbols: svgEl("g", "symbols"),
    probes: svgEl("g", "probes", { "aria-hidden": "true" }),
    labels: svgEl("g", "labels"),
    texts: svgEl("g", "texts"),
    bells: svgEl("g", "bells"),
  };
  for (const p of config.pipes) items.push(svgBuildPipe(p));
  const symbolStyle = (config.options && config.options.symbol_style) || "flat";
  const prevScope = useCustomSymbols(config.customDefs);
  try {
    for (const s of config.symbols) {
      const def = symbolDef(s.type);
      if (def) {
        items.push(svgBuildSymbol(s, def, symbolStyle));
        if (Array.isArray(s.probe) && s.probe.length >= 2) layers.probes.appendChild(svgBuildProbe(s, def));
      }
    }
  } finally {
    useCustomSymbols(prevScope);
  }
  for (const l of config.labels) items.push(svgBuildLabel(l));
  for (const x of config.texts) items.push(svgBuildTextItem(x));
  for (const b of config.bells || []) items.push(svgBuildBell(b));
  const layerOf = { pipe: "pipes", symbol: "symbols", label: "labels", text: "texts", bell: "bells" };
  const byId = new Map();
  for (const it of items) {
    layers[layerOf[it.kind]].appendChild(it.node);
    if (it.spark) layers[layerOf[it.kind]].appendChild(it.spark);
    let list = byId.get(it.cfg.id);
    if (!list) byId.set(it.cfg.id, (list = []));
    list.push(it);
  }
  for (const k of ["pipes", "symbols", "probes", "labels", "texts", "bells"]) svg.appendChild(layers[k]);
  return { svg, items, byId };
}

function svgStateText(stateObj, hass, lang) {
  if (!stateObj) return t(lang, "state.missing");
  if (stateObj.state === "unavailable" || stateObj.state === "unknown") return t(lang, "state.unavailable");
  let text = null;
  try {
    if (hass && typeof hass.formatEntityState === "function") text = hass.formatEntityState(stateObj);
  } catch (e) {
    text = null;
  }
  if (text === null || text === undefined) {
    const unit = stateObj.attributes && stateObj.attributes.unit_of_measurement;
    text = String(stateObj.state) + (unit ? " " + unit : "");
  }
  return String(text);
}

function svgFriendlyName(stateObj) {
  const n = stateObj && stateObj.attributes ? stateObj.attributes.friendly_name : null;
  return typeof n === "string" ? n : null;
}

function svgSetAttr(el, name, value) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function svgSetText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

function svgUpdateSymbol(item, hass, lang, options, acks) {
  const cfg = item.cfg;
  const states = hass && hass.states ? hass.states : {};
  const view = computeSymbolView(cfg, states, acks);
  const stateObj = cfg.entity ? states[cfg.entity] : null;
  const showUnavail = options.show_unavailable !== false;
  const look = view.unavailable && !showUnavail ? null : view.look;
  const node = item.node;
  svgSetAttr(node, "data-look", look || "none");
  const on = SVG_ACTIVE_LOOKS.indexOf(look) >= 0 || (view.position !== null && view.position > 0 && !look);
  svgSetAttr(node, "data-on", on ? "1" : "0");
  svgSetAttr(node, "data-fault", look === "fault" || look === "warning" ? "1" : "0");
  svgSetAttr(node, "data-alarm", view.alarm);
  svgSetAttr(node, "data-unavail", view.unavailable && showUnavail ? "1" : "0");
  svgSetAttr(node, "data-manual", view.manual ? "1" : "0");
  if (view.mode !== undefined) svgSetAttr(node, "data-mode", view.mode || "none");
  svgSetAttr(node, "data-pos", view.position !== null ? "1" : "0");
  let posText = "";
  if (view.position !== null) {
    svgSetAttr(item.posBar, "width", String(svgNum(item.posBarW * view.position)));
    posText = Math.round(view.position * 100) + "%";
    svgSetText(item.posText, posText);
  }
  const name = cfg.name || svgFriendlyName(stateObj) || t(lang, "sym." + cfg.type);
  const parts = [];
  if (view.mode && view.mode !== "unknown") parts.push(t(lang, "mode." + view.mode));
  else if (cfg.entity) parts.push(svgStateText(stateObj, hass, lang));
  if (view.mode === "unknown") parts.push(t(lang, "mode.unknown"));
  if (view.alarm !== "none") parts.push(t(lang, "alarm.symbol_" + view.alarm));
  else if (look) parts.push(t(lang, "look." + look));
  if (view.manual) parts.push(t(lang, "look.manual"));
  if (posText) parts.push(posText);
  const label = parts.length ? name + ": " + parts.join(", ") : name;
  svgSetAttr(node, "aria-label", label);
  svgSetText(item.title, label);
}

function svgPositionSparkline(item) {
  if (!item || !item.spark || !item.cfg || !item.cfg.sparkline) return;
  const cfg = item.cfg;
  const sp = cfg.sparkline;
  const size = Number(cfg.size) || 14;
  let tw = 0;
  try {
    if (typeof item.node.getComputedTextLength === "function") {
      const len = item.node.getComputedTextLength();
      if (Number.isFinite(len) && len > 0) tw = len;
    }
  } catch (e) {
    tw = 0;
  }
  if (!(tw > 0)) {
    tw = ((item.span && item.span.textContent) || "").length * size * 0.56;
  }
  const anchor = cfg.anchor || "middle";
  const txLeft = anchor === "start" ? cfg.x : anchor === "end" ? cfg.x - tw : cfg.x - tw / 2;
  const txRight = anchor === "start" ? cfg.x + tw : anchor === "end" ? cfg.x : cfg.x + tw / 2;
  const txMid = (txLeft + txRight) / 2;
  const gap = 6;
  let sx;
  let sy;
  if (sp.position === "left") {
    sx = txLeft - gap - sp.width;
    sy = cfg.y - sp.height / 2;
  } else if (sp.position === "below") {
    sx = anchor === "start" ? txLeft : anchor === "end" ? txRight - sp.width : txMid - sp.width / 2;
    sy = cfg.y + size * 0.55 + 3;
  } else if (sp.position === "above") {
    sx = anchor === "start" ? txLeft : anchor === "end" ? txRight - sp.width : txMid - sp.width / 2;
    sy = cfg.y - size * 0.55 - 3 - sp.height;
  } else {
    sx = txRight + gap;
    sy = cfg.y - sp.height / 2;
  }
  svgSetAttr(item.spark, "transform", "translate(" + svgNum(sx) + " " + svgNum(sy) + ")");
  svgSetAttr(item.spark, "data-look", item.node.getAttribute("data-look") || "none");
}

function svgUpdateSparkline(item, points, startMs, endMs, lang) {
  if (!item || !item.spark || !item.cfg || !item.cfg.sparkline) return;
  const sp = item.cfg.sparkline;
  const geom = sparklineBuildPaths(points, startMs, endMs, sp.width, sp.height);
  svgSetAttr(item.sparkArea, "d", geom.area);
  svgSetAttr(item.sparkLine, "d", geom.line);
  if (geom.last) {
    svgSetAttr(item.sparkDot, "cx", String(geom.last[0]));
    svgSetAttr(item.sparkDot, "cy", String(geom.last[1]));
    svgSetAttr(item.spark, "data-has", "1");
    if (item.sparkTitle) {
      const prec = item.cfg.precision !== null && item.cfg.precision !== undefined ? item.cfg.precision : 1;
      const fmt = (n) => String(Math.round(n * Math.pow(10, prec)) / Math.pow(10, prec));
      svgSetText(item.sparkTitle, t(lang || "en", "spark.minmax", { h: sp.hours, min: fmt(geom.min), max: fmt(geom.max) }));
    }
  } else {
    svgSetAttr(item.spark, "data-has", "0");
    if (item.sparkTitle) svgSetText(item.sparkTitle, "");
  }
}

function svgSetSparklineError(item, lang) {
  if (!item || !item.spark || !item.sparkTitle) return;
  if (item.spark.getAttribute("data-has") === "1") return;
  svgSetText(item.sparkTitle, t(lang || "en", "spark.unavailable"));
}

function svgUpdateLabel(item, hass, lang, options) {
  const cfg = item.cfg;
  const states = hass && hass.states ? hass.states : {};
  const view = computeLabelView(cfg, states);
  const look = view.unavailable && options.show_unavailable === false ? null : view.look;
  let text;
  if (!cfg.entity) text = (cfg.prefix || "") + (cfg.suffix || "");
  else text = formatLabel(cfg, view.stateObj, hass, lang);
  svgSetAttr(item.node, "data-look", look || "none");
  svgSetText(item.span, text);
  const name = svgFriendlyName(view.stateObj);
  const label = name ? name + ": " + text : text;
  svgSetAttr(item.node, "aria-label", label);
  svgSetText(item.title, label);
  if (item.spark) svgPositionSparkline(item);
}

function svgUpdatePipe(item, hass, options) {
  const view = computePipeView(item.cfg, hass && hass.states ? hass.states : {});
  const unavail = view.unavailable && options.show_unavailable !== false;
  svgSetAttr(item.flow, "class", "flow" + (view.flowing ? " on" : ""));
  svgSetAttr(item.path, "class", "pipe" + (item.cfg.dashed || item.path.getAttribute("data-medium") === "dhw_circ" ? " dashed" : "") + (unavail ? " unavail" : ""));
}

function svgUpdateBell(item, hass, lang, acks) {
  const view = computeBellView(item.cfg, hass && hass.states ? hass.states : {}, acks);
  svgSetAttr(item.node, "data-status", view.status);
  svgSetText(item.countText, view.count > 99 ? "99+" : String(view.count));
  const name = item.cfg.name || t(lang, "alarm.bell");
  let label;
  if (view.status === "none") label = name + ": " + t(lang, "alarm.none");
  else label = name + ": " + t(lang, "alarm.count", { n: view.count }) + (view.unacked ? ", " + t(lang, "alarm.unacked", { n: view.unacked }) : ", " + t(lang, "alarm.all_acked"));
  svgSetAttr(item.node, "aria-label", label);
  svgSetText(item.title, label);
  return view;
}

function svgUpdateItem(item, hass, lang, options, acks) {
  if (item.kind === "symbol") svgUpdateSymbol(item, hass, lang, options, acks);
  else if (item.kind === "bell") svgUpdateBell(item, hass, lang, acks);
  else if (item.kind === "label") svgUpdateLabel(item, hass, lang, options);
  else if (item.kind === "pipe") svgUpdatePipe(item, hass, options);
}

// Static a11y attributes (set once at build time).
function svgApplyRoles(item, lang) {
  const node = item.node;
  if (item.interactive) {
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.classList.add("act");
  } else if (item.kind === "symbol" || item.kind === "bell") {
    node.setAttribute("role", "img");
  }
}

// Palette thumbnail of a built-in symbol (editor). Returns an <svg> or null.
function svgSymbolPreview(type, symbolStyle) {
  const def = symbolDef(type);
  if (!def) return null;
  const w = def.size[0];
  const h = def.size[1];
  const m = 3;
  const svg = svgEl("svg", "", {
    viewBox: svgNum(-w / 2 - m) + " " + svgNum(-h / 2 - m) + " " + svgNum(w + 2 * m) + " " + svgNum(h + 2 * m),
    "aria-hidden": "true",
    focusable: "false",
  });
  const g = svgEl("g");
  g.innerHTML = symbolDraw(type, {}, symbolStyle); // static-markup: built-in symbol drawing, no user text
  svg.appendChild(g);
  return svg;
}
