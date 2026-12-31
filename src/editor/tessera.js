// Pure Tessera compact schematic exporter (M5, hvac-tessera-v3; v2 and v1 parse-only legacy).
// Converts a card configuration into a compact, deterministic wire string, split into
// <= 64-character chunks for Tessera's multiple text option, plus an entity slot map
// (e1..e18) that fits within Tessera's Plugin API 0.31 OPTIONS_BYTES (1280 B) limit and
// the companion C++ plugin's fixed capacities. Spec: docs/TESSERA.md.
// Zero DOM access; independently unit-tested under node.

const TESSERA_FORMAT = "hvac-tessera-v3";
// v3: e1..e18 (one base36 index character 0..h). v2 carried e1..e12 (0..b).
const TESSERA_MAX_ENTITIES = 18;
// Entities that always stay when the budget is short (v2's number); the ones past it are
// dropped first, lowest priority first, before any drawing element is pruned.
const TESSERA_BASE_ENTITIES = 12;
// A short straight two-point pipe without a flow entity whose ends touch no symbol and no
// other pipe (a legend line beside a free text, which the panel does not show) is left
// out: within TOUCH_TOL canvas units counts as touching, and at most SHORT_PIPE of the
// canvas width counts as short.
const TESSERA_TOUCH_TOL = 6;
const TESSERA_SHORT_PIPE = 0.06;
const TESSERA_MAX_OPTION_BYTES = 1280;
// Tessera text option values are limited to 64 characters; the schema option is a
// `multiple: 16` text list, so the joined v2 schema is at most 16 * 64 characters.
const TESSERA_CHUNK_CHARS = 64;
const TESSERA_MAX_CHUNKS = 16;
const TESSERA_MAX_SCHEMA_CHARS = TESSERA_CHUNK_CHARS * TESSERA_MAX_CHUNKS;
// v2/v3 coordinates (and v3 symbol sizes): two base36 digits, 0..1295 across each canvas axis.
const TESSERA_COORD_MAX = 1295;
// v2 aspect ratio header r=<round(width * 100 / height)>, clamped.
const TESSERA_RATIO_MIN = 1;
const TESSERA_RATIO_MAX = 9999;
// Legacy v1 (parse only): one schema string of at most 1023 bytes, coordinates 0..100.
const TESSERA_V1_MAX_SCHEMA_BYTES = 1023;
const TESSERA_V1_MAX_ENTITIES = 12;
const TESSERA_MAX_PIPE_PTS = 8;
const TESSERA_MAX_PIPES = 24;
const TESSERA_MAX_SYMBOLS = 24;
const TESSERA_MAX_LABELS = 16;
const TESSERA_MAX_BELLS = 6;

// Must stay in exact sync with tessera-hvac-drawer/tessera-plugin.yaml (max 8 domains).
const TESSERA_ALLOWED_DOMAINS = Object.freeze({
  switch: true,
  binary_sensor: true,
  sensor: true,
  climate: true,
  fan: true,
  valve: true,
  water_heater: true,
  input_boolean: true,
});

const TESSERA_MEDIUM_CODE = Object.freeze({
  supply: "s",
  return: "r",
  dhw: "d",
  dhw_circ: "c",
  cold: "w",
  gas: "g",
  refrigerant: "f",
  air_supply: "a",
  air_extract: "e",
  generic: "n",
});

// Maps every built-in symbol type to a compact 2-letter LVGL drawing category.
// Custom or unknown symbols map to "cu".
const TESSERA_SYMBOL_KIND = Object.freeze({
  boiler_gas: "bo",
  boiler_solid: "bo",
  fireplace_water: "bo",
  district_heating_station: "bo",
  heat_pump_monoblock: "hp",
  heat_pump_indoor: "hp",
  compressor: "hp",
  electric_heater: "eh",
  heating_coil: "eh",
  electric_duct_heater: "eh",
  pv_panel: "pv",
  solar_collector: "pv",
  dhw_tank: "tk",
  buffer_tank: "tk",
  chilled_water_tank: "tk",
  expansion_vessel: "tk",
  hydraulic_separator: "tk",
  water_softener: "tk",
  dirt_separator: "tk",
  air_separator: "tk",
  pump: "pu",
  pump_double: "pu",
  motor: "pu",
  valve_2way: "v2",
  water_tap: "v2",
  valve_2way_motor: "v2",
  valve_ball: "v2",
  valve_butterfly: "v2",
  valve_solenoid: "v2",
  valve_pressure_reducing: "v2",
  valve_balancing: "v2",
  valve_bypass: "v2",
  valve_check: "v2",
  valve_safety: "v2",
  valve_thermostatic: "v2",
  air_vent: "v2",
  strainer: "v2",
  valve_3way: "v3",
  valve_3way_mix: "v3",
  valve_4way: "v3",
  radiator: "ra",
  fan_coil: "ra",
  floor_heating: "fh",
  manifold: "mf",
  fan: "fn",
  fan_axial: "fn",
  ahu_frame: "fn",
  air_diffuser: "fn",
  silencer: "fn",
  droplet_eliminator: "fl",
  damper: "dm",
  damper_motor: "dm",
  fire_damper: "dm",
  mixing_box: "dm",
  vav_box: "dm",
  chiller: "ch",
  cooling_tower: "ch",
  dry_cooler: "ch",
  cooling_coil: "ch",
  ac_indoor: "ch",
  ac_outdoor: "ch",
  vrf_indoor: "ch",
  humidifier: "ch",
  dehumidifier: "ch",
  plate_heat_exchanger: "hx",
  shell_tube_hx: "hx",
  heat_recovery_plate: "hx",
  heat_recovery_wheel: "hx",
  runaround_coil: "hx",
  runaround_system: "hx",
  filter: "fl",
  temp_sensor: "sn",
  thermometer: "sn",
  pressure_sensor: "sn",
  dp_sensor: "sn",
  flow_switch: "sn",
  co2_sensor: "sn",
  humidity_sensor: "sn",
  level_sensor: "sn",
  duct_temp_sensor: "sn",
  duct_humidity_sensor: "sn",
  duct_pressure_sensor: "sn",
  controller: "ct",
  thermostat: "ct",
  frost_thermostat: "ct",
  service_switch: "ct",
  mode_tile: "ct",
  heat_meter: "mt",
  water_meter: "mt",
  flow_meter: "mt",
  gas_meter: "mt",
  electricity_meter: "mt",
});

function tesseraUtf8Bytes(s) {
  if (typeof s !== "string") return 0;
  if (typeof TextEncoder === "function") return new TextEncoder().encode(s).length;
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

function tesseraDomainAllowed(entityId) {
  if (typeof entityId !== "string") return false;
  const dot = entityId.indexOf(".");
  if (dot <= 0) return false;
  const dom = entityId.slice(0, dot);
  return Object.prototype.hasOwnProperty.call(TESSERA_ALLOWED_DOMAINS, dom);
}

function tesseraNormCoord(val, span) {
  const s = span > 0 ? span : 100;
  const n = Math.round(((toNumber(val) || 0) / s) * TESSERA_COORD_MAX);
  return clamp(n, 0, TESSERA_COORD_MAX);
}

// Two-character base36 coordinate (00..zz = 0..1295).
function tesseraCoord36(n) {
  const v = clamp(Math.round(n), 0, TESSERA_COORD_MAX);
  return (v < 36 ? "0" : "") + v.toString(36);
}

function tesseraAspectRatio(w, h) {
  const W = toNumber(w) || 0;
  const H = toNumber(h) || 0;
  if (!(W > 0) || !(H > 0)) return 100;
  return clamp(Math.round((W * 100) / H), TESSERA_RATIO_MIN, TESSERA_RATIO_MAX);
}

// Split a string into chunks of at most `size` Unicode code points (never splits a
// surrogate pair, so every chunk is valid UTF-8 and <= size characters for Tessera).
// All chunks are distinct: Tessera drops or rejects repeated values in a `multiple` text
// list, so a chunk equal to an earlier one is shortened (size - 1, then fewer) and the
// chunking continues from the shorter cut. The joined string is unchanged.
function tesseraChunk(str, size) {
  const cps = Array.from(str);
  const out = [];
  const seen = new Set();
  let i = 0;
  while (i < cps.length) {
    let n = Math.min(size, cps.length - i);
    let chunk = cps.slice(i, i + n).join("");
    while (n > 1 && seen.has(chunk)) {
      n--;
      chunk = cps.slice(i, i + n).join("");
    }
    seen.add(chunk);
    out.push(chunk);
    i += n;
  }
  return out;
}

function tesseraCharLen(s) {
  return typeof s === "string" ? Array.from(s).length : 0;
}

function tesseraRotStep(deg) {
  const r = Math.round((toNumber(deg) || 0) / 90);
  return ((r % 4) + 4) % 4;
}

function tesseraRotationRounded(deg) {
  const r = toNumber(deg) || 0;
  const rem = ((r % 90) + 90) % 90;
  return rem > 1e-6 && Math.abs(rem - 90) > 1e-6;
}

function tesseraSanitizeUnit(raw) {
  if (typeof raw !== "string") return "";
  // Strip wire delimiters, whitespace (a chunk edge must never be a space that an
  // editor could trim) and control characters; keep a short readable suffix.
  const cleaned = raw.replace(/[;,:.\-+\s\x00-\x1f\x7f]/g, "");
  return Array.from(cleaned).slice(0, 6).join("");
}

// Domains on which homeassistant.toggle has a clear on/off meaning for the panel.
// climate is deliberately excluded (toggle would switch the whole device on/off, which
// is not what a card tap on a climate symbol usually means); sensors never toggle.
const TESSERA_TOGGLE_DOMAINS = Object.freeze({
  switch: true,
  fan: true,
  input_boolean: true,
  valve: true,
});

function tesseraTapAction(sym) {
  return sym && sym.tap_action && typeof sym.tap_action === "object" ? sym.tap_action : null;
}

function tesseraToggleable(entityId) {
  if (typeof entityId !== "string") return false;
  const dot = entityId.indexOf(".");
  if (dot <= 0) return false;
  return Object.prototype.hasOwnProperty.call(TESSERA_TOGGLE_DOMAINS, entityId.slice(0, dot));
}

// The S record has one entity index for state and toggle, so a toggle of another entity
// cannot be expressed: the symbol is exported without a tap.
function tesseraToggleOverride(sym) {
  const tap = tesseraTapAction(sym);
  return !!(tap && tap.entity && tap.entity !== sym.entity);
}

// A tap action that the panel cannot reproduce: anything except none, the default
// more-info (silently non-interactive, no warning) and a toggle on a toggleable entity.
function tesseraIsUnsupportedAction(sym) {
  const tap = tesseraTapAction(sym);
  const name = tap ? tap.action : null;
  if (!name || name === "none" || name === "more-info") return false;
  if (name === "toggle") return tesseraActionCode(sym) !== "t";
  return true;
}

// Toggle (t) only for an explicit tap_action: toggle on a toggleable domain; everything
// else (including the default more-info and a toggle of another entity) is non-interactive (n).
function tesseraActionCode(sym) {
  const tap = tesseraTapAction(sym);
  if (!tap || tap.action !== "toggle" || tesseraToggleOverride(sym)) return "n";
  if (tesseraDomainAllowed(sym.entity) && tesseraToggleable(sym.entity)) return "t";
  return "n";
}

// The panel cannot show the operating mode, so the entity of a mode_tile takes no
// slot, unless it is needed for an explicit toggle.
function tesseraStaticTile(sym) {
  return sym.type === "mode_tile" && tesseraActionCode(sym) !== "t";
}

function tesseraHasConfirmation(sym) {
  const tap = tesseraTapAction(sym);
  return !!(tap && tap.confirmation);
}

// hold_action / double_tap_action are not exported. The defaults (hold: more-info,
// double_tap: none) do not warn.
function tesseraHasSecondaryAction(item) {
  const hold = item && item.hold_action && typeof item.hold_action === "object" ? item.hold_action.action : null;
  const dbl = item && item.double_tap_action && typeof item.double_tap_action === "object" ? item.double_tap_action.action : null;
  if (hold && hold !== "none" && hold !== "more-info") return true;
  return !!(dbl && dbl !== "none");
}

function tesseraHasAlarmWhen(item) {
  return !!(item && Array.isArray(item.alarm_when) && item.alarm_when.length > 0);
}

function tesseraSymbolKind(type) {
  if (typeof type !== "string") return "cu";
  return Object.prototype.hasOwnProperty.call(TESSERA_SYMBOL_KIND, type) ? TESSERA_SYMBOL_KIND[type] : "cu";
}

function tesseraIdxChar(idx) {
  return idx >= 0 && idx < 36 ? idx.toString(36) : "";
}

// A symbol's box on the canvas (its definition's size times scale, sides swapped when it
// stands at 90 or 270 degrees), in canvas units. Unknown types: a 40 x 40 box.
function tesseraSymbolBox(s, customDefs) {
  const type = s && s.type;
  let def = null;
  if (customDefs && typeof type === "string" && Object.prototype.hasOwnProperty.call(customDefs, type)) def = customDefs[type];
  else def = symbolDef(type);
  const size = def && typeof def.sizeFor === "function" ? def.sizeFor(s.params) : def && Array.isArray(def.size) ? def.size : [40, 40];
  const sc = edSymScale(s);
  let w = (toNumber(size[0]) || 40) * sc;
  let h = (toNumber(size[1]) || 40) * sc;
  if (tesseraRotStep(s.rotation) % 2 === 1) {
    const t = w;
    w = h;
    h = t;
  }
  return { x: toNumber(s.x) || 0, y: toNumber(s.y) || 0, w, h };
}

// Normalized v3 size of a canvas length along an axis: 1..1295.
function tesseraNormSize(len, span) {
  return clamp(tesseraNormCoord(len, span), 1, TESSERA_COORD_MAX);
}

function tesseraNearBox(pt, b, tol) {
  return Math.abs(pt[0] - b.x) <= b.w / 2 + tol && Math.abs(pt[1] - b.y) <= b.h / 2 + tol;
}

function tesseraNearSegment(pt, a, b, tol) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / len2 : 0;
  t = clamp(t, 0, 1);
  const qx = a[0] + t * dx - pt[0];
  const qy = a[1] + t * dy - pt[1];
  return qx * qx + qy * qy <= tol * tol;
}

// A detached short two-point pipe (see TESSERA_TOUCH_TOL): no flow entity, neither end
// near a symbol box or another pipe. Canvas coordinates.
function tesseraDetachedPipe(cfg, pi, boxes, W) {
  const p = cfg.pipes[pi];
  const pts = (p.points || []).map((q) => [toNumber(q[0]) || 0, toNumber(q[1]) || 0]);
  if (pts.length !== 2 || p.flow) return false;
  if (Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) > W * TESSERA_SHORT_PIPE) return false;
  const tol = TESSERA_TOUCH_TOL;
  for (const end of pts) {
    if (boxes.some((b) => tesseraNearBox(end, b, tol))) return false;
    for (let oi = 0; oi < cfg.pipes.length; oi++) {
      if (oi === pi) continue;
      const o = (cfg.pipes[oi].points || []).map((q) => [toNumber(q[0]) || 0, toNumber(q[1]) || 0]);
      for (let k = 0; k + 1 < o.length; k++) if (tesseraNearSegment(end, o[k], o[k + 1], tol)) return false;
    }
  }
  return true;
}

function tesseraSimplifyNormPoints(pts) {
  const out = [];
  for (const p of pts) {
    if (out.length && out[out.length - 1][0] === p[0] && out[out.length - 1][1] === p[1]) continue;
    out.push(p);
  }
  if (out.length < 3) return out;
  const reduced = [out[0]];
  for (let i = 1; i < out.length - 1; i++) {
    const a = reduced[reduced.length - 1];
    const b = out[i];
    const c = out[i + 1];
    const sameX = a[0] === b[0] && b[0] === c[0];
    const sameY = a[1] === b[1] && b[1] === c[1];
    if (!sameX && !sameY) reduced.push(b);
  }
  reduced.push(out[out.length - 1]);
  return reduced;
}

// Split a polyline with > TESSERA_MAX_PIPE_PTS points into consecutive overlapping
// segments of at most TESSERA_MAX_PIPE_PTS points each so the C++ parser never rejects it.
function tesseraSplitPipePoints(pts) {
  if (pts.length <= TESSERA_MAX_PIPE_PTS) return [pts];
  const segs = [];
  let start = 0;
  while (start < pts.length - 1) {
    const end = Math.min(start + TESSERA_MAX_PIPE_PTS, pts.length);
    segs.push(pts.slice(start, end));
    if (end >= pts.length) break;
    start = end - 1;
  }
  return segs;
}

// Tessera options object: { schema: [chunk, ...], e1: ..., e12: ... }. The plugin
// descriptor has no title option, so none is exported.
function tesseraBuildOptionsObj(chunks, entities) {
  const opts = { schema: chunks };
  for (const e of entities) opts[e.slot] = e.entity;
  return opts;
}

// Drop trailing optional fields that equal their default ("" or the given default).
function tesseraTrimFields(fields, defaults) {
  const f = fields.slice();
  while (f.length && f[f.length - 1] === defaults[f.length - 1]) f.pop();
  return f.length ? "," + f.join(",") : "";
}

// hvac-tessera-v3 serializer (grammar: docs/TESSERA.md section 4). `cap`: entity indices
// >= cap are left out (their references dropped), so the budget can shed entities first.
function tesseraSerializeV3(ratio, pipes, symbols, labels, bells, includeFlow, cap) {
  const xy = (x, y) => tesseraCoord36(x) + tesseraCoord36(y);
  const parts = ["v3", "r=" + ratio];
  for (const p of pipes) {
    let rec = "P" + p.med + p.pts.map((q) => xy(q[0], q[1])).join("");
    if (includeFlow && p.flowIdx >= 0 && p.flowIdx < cap) rec += "," + tesseraIdxChar(p.flowIdx);
    parts.push(rec);
  }
  for (const s of symbols) {
    const hasE = s.eIdx >= 0 && s.eIdx < cap;
    const hasA = s.alarmIdx >= 0 && s.alarmIdx < cap;
    const fields = [
      hasE ? tesseraIdxChar(s.eIdx) : "",
      hasE ? s.act : "",
      hasA ? tesseraIdxChar(s.alarmIdx) : "",
      hasA && s.alarmUnavail ? "u" : "",
    ];
    parts.push("S" + s.kind + xy(s.x, s.y) + s.rot + xy(s.w, s.h) + tesseraTrimFields(fields, ["", hasE ? "n" : "", "", ""]));
  }
  for (const l of labels) {
    if (l.eIdx >= cap) continue;
    const fields = [l.prec !== null ? String(l.prec) : "", l.unit];
    parts.push("L" + xy(l.x, l.y) + tesseraIdxChar(l.eIdx) + tesseraTrimFields(fields, ["", ""]));
  }
  for (const b of bells) {
    const idxs = b.eIdxs.filter((k) => k < cap);
    if (!idxs.length) continue;
    parts.push("B" + xy(b.x, b.y) + idxs.map(tesseraIdxChar).join("") + (b.unavail ? ",u" : ""));
  }
  return parts.join(";");
}

// Export a raw or normalized card config into the compact Tessera plugin payload.
function edExportTessera(rawConfig) {
  const norm = normalizeConfig(rawConfig || {});
  const cfg = norm.config;
  const W = cfg.canvas.width || 1200;
  const H = cfg.canvas.height || 700;
  const ratio = tesseraAspectRatio(W, H);

  const entities = [];
  const entityMap = Object.create(null);
  const omittedEntities = [];
  const omittedSet = Object.create(null);
  const unsupportedDomainEntities = [];
  const unsupportedDomainSet = Object.create(null);

  const registerEntity = (entityId, role, name) => {
    if (typeof entityId !== "string" || !entityId) return -1;
    if (!tesseraDomainAllowed(entityId)) {
      if (!unsupportedDomainSet[entityId]) {
        unsupportedDomainSet[entityId] = true;
        unsupportedDomainEntities.push(entityId);
      }
      return -1;
    }
    if (Object.prototype.hasOwnProperty.call(entityMap, entityId)) return entityMap[entityId];
    if (entities.length >= TESSERA_MAX_ENTITIES) {
      if (!omittedSet[entityId]) {
        omittedSet[entityId] = true;
        omittedEntities.push(entityId);
      }
      return -1;
    }
    const idx = entities.length;
    entityMap[entityId] = idx;
    entities.push({
      index: idx,
      slot: "e" + (idx + 1),
      entity: entityId,
      role,
      name: typeof name === "string" && name ? name : entityId,
    });
    return idx;
  };

  // Priority 1: interactive symbols (toggle on allowed domain).
  for (const s of cfg.symbols) {
    if (s.entity && tesseraActionCode(s) === "t") registerEntity(s.entity, "symbol", s.name || s.id);
  }
  // Priority 2: alarm entities (bells and symbol alarms).
  for (const b of cfg.bells) {
    for (const eid of b.entities) registerEntity(eid, "alarm", b.name || b.id);
  }
  for (const s of cfg.symbols) {
    if (s.alarm && s.alarm.entity) registerEntity(s.alarm.entity, "alarm", s.name || s.id);
  }
  // Priority 3: remaining symbols.
  for (const s of cfg.symbols) {
    if (s.entity && !tesseraStaticTile(s)) registerEntity(s.entity, "symbol", s.name || s.id);
  }
  // Priority 4: labels.
  for (const l of cfg.labels) {
    if (l.entity && !l.attribute) registerEntity(l.entity, "label", l.id);
  }
  // Priority 5: pipe flow sensors.
  for (const p of cfg.pipes) {
    if (p.flow) registerEntity(p.flow, "flow", p.id);
  }

  let customCount = 0;
  let unsupportedActionCount = 0;
  let pipeStyleOmittedCount = 0;
  let rotationRoundedCount = 0;
  let valve4WayCount = 0;
  let confirmationDroppedCount = 0;
  let secondaryActionCount = 0;
  let stateRulesCount = 0;
  let positionCount = 0;
  let manualCount = 0;
  let modeTileCount = 0;
  let alarmWhenCount = 0;
  let labelAttributeCount = 0;
  const boxes = cfg.symbols.map((s) => tesseraSymbolBox(s, cfg.customDefs));
  let detachedCount = 0;
  const pipes = [];
  for (let pi = 0; pi < cfg.pipes.length; pi++) {
    const p = cfg.pipes[pi];
    if (tesseraDetachedPipe(cfg, pi, boxes, W)) {
      detachedCount++;
      continue;
    }
    if (p.color || p.dashed === true || p.width !== 6) pipeStyleOmittedCount++;
    const rawPts = (p.points || []).map((pt) => [tesseraNormCoord(pt[0], W), tesseraNormCoord(pt[1], H)]);
    const pts = tesseraSimplifyNormPoints(rawPts);
    if (pts.length < 2) continue;
    const med = Object.prototype.hasOwnProperty.call(TESSERA_MEDIUM_CODE, p.medium) ? TESSERA_MEDIUM_CODE[p.medium] : "n";
    const flowIdx = p.flow && Object.prototype.hasOwnProperty.call(entityMap, p.flow) ? entityMap[p.flow] : -1;
    for (const seg of tesseraSplitPipePoints(pts)) {
      pipes.push({ med, pts: seg, flowIdx, src: pi });
    }
  }

  const symbols = [];
  for (let si = 0; si < cfg.symbols.length; si++) {
    const s = cfg.symbols[si];
    const kind = tesseraSymbolKind(s.type);
    if (kind === "cu") customCount++;
    if (s.type === "valve_4way") valve4WayCount++;
    if (tesseraRotationRounded(s.rotation)) rotationRoundedCount++;
    if (tesseraIsUnsupportedAction(s)) unsupportedActionCount++;
    if (tesseraHasSecondaryAction(s)) secondaryActionCount++;
    if (Array.isArray(s.state_rules) && s.state_rules.length) stateRulesCount++;
    if (s.position) positionCount++;
    if (s.manual) manualCount++;
    if (s.alarm && tesseraHasAlarmWhen(s.alarm)) alarmWhenCount++;
    const isStatic = tesseraStaticTile(s);
    if (s.type === "mode_tile" && s.entity) modeTileCount++;
    const eIdx = s.entity && !isStatic && Object.prototype.hasOwnProperty.call(entityMap, s.entity) ? entityMap[s.entity] : -1;
    const alarmIdx = s.alarm && s.alarm.entity && Object.prototype.hasOwnProperty.call(entityMap, s.alarm.entity) ? entityMap[s.alarm.entity] : -1;
    const act = eIdx >= 0 ? tesseraActionCode(s) : "n";
    if (act === "t" && tesseraHasConfirmation(s)) confirmationDroppedCount++;
    symbols.push({
      src: si,
      kind,
      x: tesseraNormCoord(s.x, W),
      y: tesseraNormCoord(s.y, H),
      w: tesseraNormSize(boxes[si].w, W),
      h: tesseraNormSize(boxes[si].h, H),
      rot: tesseraRotStep(s.rotation),
      eIdx,
      act,
      alarmIdx,
      alarmUnavail: !!(s.alarm && s.alarm.alarm_unavailable === true),
    });
  }

  const labels = [];
  let labelPrefixOmittedCount = 0;
  for (let li = 0; li < cfg.labels.length; li++) {
    const l = cfg.labels[li];
    if (tesseraHasSecondaryAction(l)) secondaryActionCount++;
    if (Array.isArray(l.state_rules) && l.state_rules.length) stateRulesCount++;
    if (l.entity && l.attribute) {
      // The panel would show the entity state instead of the attribute: omit the label.
      labelAttributeCount++;
      continue;
    }
    const eIdx = l.entity && Object.prototype.hasOwnProperty.call(entityMap, l.entity) ? entityMap[l.entity] : -1;
    if (eIdx < 0) continue;
    if (typeof l.prefix === "string" && l.prefix.length > 0) labelPrefixOmittedCount++;
    const prec = typeof l.precision === "number" && Number.isFinite(l.precision) ? clamp(Math.round(l.precision), 0, 4) : null;
    labels.push({
      src: li,
      x: tesseraNormCoord(l.x, W),
      y: tesseraNormCoord(l.y, H),
      eIdx,
      prec,
      unit: tesseraSanitizeUnit(l.suffix),
    });
  }

  const bells = [];
  for (let bi = 0; bi < cfg.bells.length; bi++) {
    const b = cfg.bells[bi];
    if (tesseraHasSecondaryAction(b)) secondaryActionCount++;
    if (tesseraHasAlarmWhen(b)) alarmWhenCount++;
    const idxs = [];
    for (const eid of b.entities) {
      if (Object.prototype.hasOwnProperty.call(entityMap, eid) && idxs.indexOf(entityMap[eid]) < 0) {
        idxs.push(entityMap[eid]);
      }
    }
    if (!idxs.length) continue;
    bells.push({
      src: bi,
      x: tesseraNormCoord(b.x, W),
      y: tesseraNormCoord(b.y, H),
      eIdxs: idxs,
      unavail: b.alarm_unavailable === true,
    });
  }

  const warnings = [];
  if (unsupportedDomainEntities.length) {
    warnings.push({ code: "unsupported_domain", count: unsupportedDomainEntities.length, entities: unsupportedDomainEntities });
  }
  if (omittedEntities.length) {
    warnings.push({ code: "entity_limit", max: TESSERA_MAX_ENTITIES, count: omittedEntities.length, entities: omittedEntities });
  }
  if (unsupportedActionCount > 0) {
    warnings.push({ code: "unsupported_action", count: unsupportedActionCount });
  }
  if (confirmationDroppedCount > 0) {
    warnings.push({ code: "confirmation_dropped", count: confirmationDroppedCount });
  }
  if (secondaryActionCount > 0) {
    warnings.push({ code: "secondary_action_omitted", count: secondaryActionCount });
  }
  if (alarmWhenCount > 0) {
    warnings.push({ code: "alarm_when_omitted", count: alarmWhenCount });
  }
  if (stateRulesCount > 0) {
    warnings.push({ code: "state_rules_omitted", count: stateRulesCount });
  }
  if (positionCount > 0) {
    warnings.push({ code: "position_omitted", count: positionCount });
  }
  if (manualCount > 0) {
    warnings.push({ code: "manual_omitted", count: manualCount });
  }
  if (modeTileCount > 0) {
    warnings.push({ code: "mode_tile_static", count: modeTileCount });
  }
  if (labelAttributeCount > 0) {
    warnings.push({ code: "label_attribute_omitted", count: labelAttributeCount });
  }
  if (customCount > 0) {
    warnings.push({ code: "custom_simplified", count: customCount });
  }
  if (cfg.texts && cfg.texts.length > 0) {
    warnings.push({ code: "texts_omitted", count: cfg.texts.length });
  }
  if (labelPrefixOmittedCount > 0) {
    warnings.push({ code: "label_prefix_omitted", count: labelPrefixOmittedCount });
  }
  if (pipeStyleOmittedCount > 0) {
    warnings.push({ code: "pipe_style_omitted", count: pipeStyleOmittedCount });
  }
  if (rotationRoundedCount > 0) {
    warnings.push({ code: "rotation_rounded", count: rotationRoundedCount });
  }
  if (valve4WayCount > 0) {
    warnings.push({ code: "valve_4way_simplified", count: valve4WayCount });
  }
  if (detachedCount > 0) {
    warnings.push({ code: "detached_pipe_omitted", count: detachedCount });
  }

  let pruned = 0;

  // Enforce companion C++ plugin fixed record capacities (MAX_PIPES, MAX_SYMBOLS, MAX_LABELS, MAX_BELLS).
  let curPipes = pipes;
  if (curPipes.length > TESSERA_MAX_PIPES) {
    pruned += curPipes.length - TESSERA_MAX_PIPES;
    curPipes = curPipes.slice(0, TESSERA_MAX_PIPES);
  }
  let curSymbols = symbols;
  if (curSymbols.length > TESSERA_MAX_SYMBOLS) {
    // Keep interactive/bound/alarm symbols first before unbound decorative symbols.
    const nextSymbols = curSymbols.slice();
    while (nextSymbols.length > TESSERA_MAX_SYMBOLS) {
      let dropAt = -1;
      for (let i = nextSymbols.length - 1; i >= 0; i--) {
        if (nextSymbols[i].eIdx < 0 && nextSymbols[i].alarmIdx < 0) {
          dropAt = i;
          break;
        }
      }
      if (dropAt < 0) dropAt = nextSymbols.length - 1;
      nextSymbols.splice(dropAt, 1);
      pruned++;
    }
    curSymbols = nextSymbols;
  }
  let curLabels = labels;
  if (curLabels.length > TESSERA_MAX_LABELS) {
    pruned += curLabels.length - TESSERA_MAX_LABELS;
    curLabels = curLabels.slice(0, TESSERA_MAX_LABELS);
  }
  let curBells = bells;
  if (curBells.length > TESSERA_MAX_BELLS) {
    pruned += curBells.length - TESSERA_MAX_BELLS;
    curBells = curBells.slice(0, TESSERA_MAX_BELLS);
  }

  let includeFlow = true;
  // Entities kept (slots e1..e<cap>); past TESSERA_BASE_ENTITIES they go first when over budget.
  let cap = entities.length;

  // The budget is measured on the full options JSON (chunk quotes and commas included).
  const measure = () => {
    const schema = tesseraSerializeV3(ratio, curPipes, curSymbols, curLabels, curBells, includeFlow, cap);
    const chunks = tesseraChunk(schema, TESSERA_CHUNK_CHARS);
    const options = tesseraBuildOptionsObj(chunks, entities.slice(0, cap));
    const schemaChars = tesseraCharLen(schema);
    const totalOptionBytes = tesseraUtf8Bytes(JSON.stringify(options));
    return { schema, chunks, options, schemaChars, totalOptionBytes };
  };
  const overBudget = (m) => m.totalOptionBytes > TESSERA_MAX_OPTION_BYTES || m.chunks.length > TESSERA_MAX_CHUNKS;

  let res = measure();
  while (overBudget(res) && cap > TESSERA_BASE_ENTITIES) {
    cap--;
    res = measure();
  }
  const budgetDropped = entities.slice(cap).map((e) => e.entity);
  if (budgetDropped.length) {
    // Labels of a dropped entity are not in the schema; a bell keeps its remaining entities.
    curLabels = curLabels.filter((l) => l.eIdx < cap);
    curBells = curBells.filter((b) => b.eIdxs.some((k) => k < cap));
  }
  if (overBudget(res) && includeFlow) {
    includeFlow = false;
    res = measure();
  }
  if (overBudget(res) && curPipes.length) {
    const nextPipes = curPipes.slice();
    while (nextPipes.length && overBudget(res)) {
      nextPipes.pop();
      pruned++;
      curPipes = nextPipes;
      res = measure();
    }
  }
  if (overBudget(res) && curLabels.length) {
    const nextLabels = curLabels.slice();
    while (nextLabels.length && overBudget(res)) {
      nextLabels.pop();
      pruned++;
      curLabels = nextLabels;
      res = measure();
    }
  }
  if (overBudget(res) && curSymbols.length) {
    const nextSymbols = curSymbols.slice();
    while (nextSymbols.length && overBudget(res)) {
      const dropAt = nextSymbols.findIndex((s) => s.eIdx < 0 && s.alarmIdx < 0);
      if (dropAt < 0) break;
      nextSymbols.splice(dropAt, 1);
      pruned++;
      curSymbols = nextSymbols;
      res = measure();
    }
  }

  if (budgetDropped.length) {
    warnings.push({ code: "entity_budget", count: budgetDropped.length, entities: budgetDropped });
  }
  if (pruned > 0) {
    warnings.push({ code: "pruned", count: pruned });
  }
  const fits = !overBudget(res);
  if (!fits) {
    warnings.push({
      code: "over_budget",
      bytes: res.totalOptionBytes,
      max: TESSERA_MAX_OPTION_BYTES,
      chunks: res.chunks.length,
      maxChunks: TESSERA_MAX_CHUNKS,
    });
  }

  return {
    format: TESSERA_FORMAT,
    ratio,
    schema: res.schema,
    chunks: res.chunks,
    entities: entities.slice(0, cap).map((e) => ({ slot: e.slot, entity: e.entity, role: e.role, name: e.name })),
    options: res.options,
    bytes: {
      schemaChars: res.schemaChars,
      maxSchemaChars: TESSERA_MAX_SCHEMA_CHARS,
      chunks: res.chunks.length,
      maxChunks: TESSERA_MAX_CHUNKS,
      chunkChars: TESSERA_CHUNK_CHARS,
      totalOptionBytes: res.totalOptionBytes,
      maxOptionBytes: TESSERA_MAX_OPTION_BYTES,
      fits,
    },
    warnings,
    // Source (config) indices of the elements that reached the schema; a pipe counts as kept
    // when at least one of its segments did. Used by the preview to find the omitted ones.
    kept: {
      pipes: tesseraUniqueSrc(curPipes),
      symbols: tesseraUniqueSrc(curSymbols),
      labels: tesseraUniqueSrc(curLabels),
      bells: tesseraUniqueSrc(curBells),
    },
  };
}

function tesseraUniqueSrc(list) {
  const out = [];
  for (const it of list) if (out.indexOf(it.src) < 0) out.push(it.src);
  return out;
}

// Legacy hvac-tessera-v1 parser (parse only; mirrors the v1 C++ parser limits).
function tesseraParseV1(schema) {
  if (tesseraUtf8Bytes(schema) > TESSERA_V1_MAX_SCHEMA_BYTES) return { ok: false, error: "too_big" };
  const recs = schema.split(";");
  if (recs[0] !== "v1") return { ok: false, error: "bad_version" };
  const pipes = [];
  const symbols = [];
  const labels = [];
  const bells = [];
  const parseIdx = (s) => {
    if (!s) return -1;
    if (!/^[0-9a-b]$/.test(s)) return -2;
    return parseInt(s, 36);
  };
  const parseUint = (s, max) => {
    if (typeof s !== "string" || !/^\d{1,3}$/.test(s)) return -1;
    const n = Number(s);
    return n >= 0 && n <= max ? n : -1;
  };
  for (let i = 1; i < recs.length; i++) {
    const r = recs[i];
    if (!r) continue;
    const tag = r.slice(0, 2);
    const body = r.slice(2);
    if (tag === "P:") {
      const f = body.split(",");
      if (f.length < 2 || f.length > 3 || f[0].length !== 1) return { ok: false, error: "bad_pipe" };
      const rawPts = f[1].split("-");
      if (rawPts.length < 2 || rawPts.length > TESSERA_MAX_PIPE_PTS) return { ok: false, error: "bad_pipe_pts" };
      const pts = [];
      for (const pair of rawPts) {
        const xy = pair.split(".");
        if (xy.length !== 2) return { ok: false, error: "bad_pipe_pts" };
        const x = parseUint(xy[0], 100);
        const y = parseUint(xy[1], 100);
        if (x < 0 || y < 0) return { ok: false, error: "bad_pipe_pts" };
        pts.push([x, y]);
      }
      const flowIdx = f.length === 3 ? parseIdx(f[2]) : -1;
      if (flowIdx === -2) return { ok: false, error: "bad_idx" };
      pipes.push({ med: f[0], pts, flowIdx });
      if (pipes.length > TESSERA_MAX_PIPES) return { ok: false, error: "too_many_pipes" };
    } else if (tag === "S:") {
      const f = body.split(",");
      if (f.length < 4 || f.length > 7 || f[0].length !== 2) return { ok: false, error: "bad_symbol" };
      const x = parseUint(f[1], 100);
      const y = parseUint(f[2], 100);
      const rot = parseUint(f[3], 3);
      if (x < 0 || y < 0 || rot < 0) return { ok: false, error: "bad_symbol_num" };
      const eIdx = f.length >= 5 ? parseIdx(f[4]) : -1;
      const act = f.length >= 6 && f[5] ? f[5] : "n";
      if (act !== "t" && act !== "n") return { ok: false, error: "bad_act" };
      const alarmIdx = f.length >= 7 ? parseIdx(f[6]) : -1;
      if (eIdx === -2 || alarmIdx === -2) return { ok: false, error: "bad_idx" };
      symbols.push({ kind: f[0], x, y, rot, eIdx, act, alarmIdx });
      if (symbols.length > TESSERA_MAX_SYMBOLS) return { ok: false, error: "too_many_symbols" };
    } else if (tag === "L:") {
      const f = body.split(",");
      if (f.length < 3 || f.length > 5) return { ok: false, error: "bad_label" };
      const x = parseUint(f[0], 100);
      const y = parseUint(f[1], 100);
      const eIdx = parseIdx(f[2]);
      if (x < 0 || y < 0 || eIdx < 0) return { ok: false, error: "bad_label_val" };
      let prec = null;
      if (f.length >= 4 && f[3] !== "") {
        prec = parseUint(f[3], 4);
        if (prec < 0) return { ok: false, error: "bad_label_prec" };
      }
      const unit = f.length >= 5 ? f[4] : "";
      labels.push({ x, y, eIdx, prec, unit });
      if (labels.length > TESSERA_MAX_LABELS) return { ok: false, error: "too_many_labels" };
    } else if (tag === "B:") {
      const f = body.split(",");
      if (f.length !== 3) return { ok: false, error: "bad_bell" };
      const x = parseUint(f[0], 100);
      const y = parseUint(f[1], 100);
      const eIdxs = f[2].split("+").map(parseIdx);
      if (x < 0 || y < 0 || !eIdxs.length || eIdxs.length > TESSERA_V1_MAX_ENTITIES || eIdxs.some((k) => k < 0)) {
        return { ok: false, error: "bad_bell_val" };
      }
      bells.push({ x, y, eIdxs });
      if (bells.length > TESSERA_MAX_BELLS) return { ok: false, error: "too_many_bells" };
    } else {
      return { ok: false, error: "unknown_record" };
    }
  }
  return { ok: true, version: 1, pipes, symbols, labels, bells };
}

const TESSERA_ERR = (error) => ({ ok: false, error });

// hvac-tessera-v3 (and legacy v2) parser for the joined schema string (reference for the
// C++ parser; grammar: docs/TESSERA.md section 4). Coordinates and sizes are returned raw
// (0..1295). v3: entity indices 0..h (e1..e18) and a symbol size after the rotation; v2:
// indices 0..b and no size (w = h = 0).
function tesseraParseCompact(schema) {
  if (tesseraCharLen(schema) > TESSERA_MAX_SCHEMA_CHARS) return TESSERA_ERR("too_big");
  const recs = schema.split(";");
  const version = recs[0] === "v3" ? 3 : recs[0] === "v2" ? 2 : 0;
  if (!version) return TESSERA_ERR("bad_version");
  const I = version === 3 ? "0-9a-h" : "0-9ab";
  const maxIdx = version === 3 ? 18 : 12;
  const reP = new RegExp("^P([a-z])((?:[0-9a-z]{4})+)(?:,([" + I + "]))?$");
  const reS = new RegExp(
    "^S([a-z0-9]{2})([0-9a-z]{2})([0-9a-z]{2})([0-3])" + (version === 3 ? "([0-9a-z]{2})([0-9a-z]{2})" : "()()") +
      "(?:,([" + I + "]?)(?:,([tn]?)(?:,([" + I + "]?)(?:,(u?))?)?)?)?$"
  );
  const reL = new RegExp("^L([0-9a-z]{2})([0-9a-z]{2})([" + I + "])(?:,([0-4]?)(?:,([^;,]{0,6}))?)?$", "u");
  const reB = new RegExp("^B([0-9a-z]{2})([0-9a-z]{2})([" + I + "]{1," + maxIdx + "})(?:,(u))?$");
  const rm = /^r=([1-9][0-9]{0,3})$/.exec(recs[1] || "");
  if (!rm) return TESSERA_ERR("bad_ratio");
  const ratio = Number(rm[1]);
  const c36 = (s) => parseInt(s, 36);
  const idx = (s) => (s ? parseInt(s, 36) : -1);
  const pipes = [];
  const symbols = [];
  const labels = [];
  const bells = [];
  let m;
  for (let i = 2; i < recs.length; i++) {
    const r = recs[i];
    if (!r) continue;
    const tag = r[0];
    if (tag === "P") {
      m = reP.exec(r);
      if (!m) return TESSERA_ERR("bad_pipe");
      const n = m[2].length / 4;
      if (n < 2 || n > TESSERA_MAX_PIPE_PTS) return TESSERA_ERR("bad_pipe_pts");
      const pts = [];
      for (let k = 0; k < n; k++) {
        const q = m[2].slice(k * 4, k * 4 + 4);
        pts.push([c36(q.slice(0, 2)), c36(q.slice(2))]);
      }
      pipes.push({ med: m[1], pts, flowIdx: idx(m[3]) });
      if (pipes.length > TESSERA_MAX_PIPES) return TESSERA_ERR("too_many_pipes");
    } else if (tag === "S") {
      m = reS.exec(r);
      if (!m) return TESSERA_ERR("bad_symbol");
      const w = m[5] ? c36(m[5]) : 0;
      const h = m[6] ? c36(m[6]) : 0;
      if (version === 3 && (w < 1 || h < 1)) return TESSERA_ERR("bad_symbol");
      const eIdx = idx(m[7]);
      const act = m[8] || "n";
      const alarmIdx = idx(m[9]);
      if (act === "t" && eIdx < 0) return TESSERA_ERR("bad_act");
      const alarmUnavail = m[10] === "u";
      if (alarmUnavail && alarmIdx < 0) return TESSERA_ERR("bad_flag");
      const sym = { kind: m[1], x: c36(m[2]), y: c36(m[3]), rot: Number(m[4]) };
      if (version === 3) {
        sym.w = w;
        sym.h = h;
      }
      symbols.push(Object.assign(sym, { eIdx, act, alarmIdx, alarmUnavail }));
      if (symbols.length > TESSERA_MAX_SYMBOLS) return TESSERA_ERR("too_many_symbols");
    } else if (tag === "L") {
      m = reL.exec(r);
      if (!m || tesseraCharLen(m[5] || "") > 6) return TESSERA_ERR("bad_label");
      labels.push({ x: c36(m[1]), y: c36(m[2]), eIdx: idx(m[3]), prec: m[4] ? Number(m[4]) : null, unit: m[5] || "" });
      if (labels.length > TESSERA_MAX_LABELS) return TESSERA_ERR("too_many_labels");
    } else if (tag === "B") {
      m = reB.exec(r);
      if (!m) return TESSERA_ERR("bad_bell");
      bells.push({ x: c36(m[1]), y: c36(m[2]), eIdxs: Array.from(m[3]).map(idx), unavail: m[4] === "u" });
      if (bells.length > TESSERA_MAX_BELLS) return TESSERA_ERR("too_many_bells");
    } else {
      return TESSERA_ERR("unknown_record");
    }
  }
  return { ok: true, version, ratio, pipes, symbols, labels, bells };
}

// Parse a Tessera schema: a v3 (or legacy v2) chunk list (as stored in the options JSON), a
// joined string (reference behaviour: parsed as the already joined schema), or a legacy v1 string.
// List chunks must be 1-64 characters (empty or non-string -> bad_chunk), at most 16,
// and pairwise distinct (duplicate_chunk).
function edParseTessera(schema) {
  let str = schema;
  if (Array.isArray(schema)) {
    if (schema.length > TESSERA_MAX_CHUNKS) return TESSERA_ERR("too_many_chunks");
    const seen = new Set();
    for (const c of schema) {
      if (typeof c !== "string" || c.length === 0) return TESSERA_ERR("bad_chunk");
      if (tesseraCharLen(c) > TESSERA_CHUNK_CHARS) return TESSERA_ERR("chunk_too_long");
      if (seen.has(c)) return TESSERA_ERR("duplicate_chunk");
      seen.add(c);
    }
    str = schema.join("");
  }
  if (typeof str !== "string" || !str) return TESSERA_ERR("empty");
  if (str === "v1" || str.startsWith("v1;")) return tesseraParseV1(str);
  if (str === "v2" || str.startsWith("v2;") || str === "v3" || str.startsWith("v3;")) return tesseraParseCompact(str);
  return TESSERA_ERR("bad_version");
}

// ---- Live preview (pure): parsed compact schema -> simple SVG description --------------
// Mirrors the plugin mapping of docs/TESSERA.md 4.4: one uniform scale, centred
// (letterbox), X = ox + x / 1295 * dw with dw / dh = r / 100. Assumed (not measured)
// tile geometry: one tile unit is 120 x 120 px with an 8 px gap between tiles, so an
// N x M tile is (N * 120 + (N - 1) * 8) x (M * 120 + (M - 1) * 8); "full" is a
// 480 x 320 px landscape screen. Symbol boxes use a nominal size of 9 % of the shorter
// drawing side (min 14 px); the real plugin glyph size may differ.
const TESSERA_PREVIEW_TILE_PX = 120;
const TESSERA_PREVIEW_GAP_PX = 8;
const TESSERA_PREVIEW_SIZES = Object.freeze({
  "2x2": { cols: 2, rows: 2 },
  "3x2": { cols: 3, rows: 2 },
  "4x3": { cols: 4, rows: 3 },
  full: { w: 480, h: 320 },
});

function tesseraPreviewSizePx(sizeKey) {
  const s = Object.prototype.hasOwnProperty.call(TESSERA_PREVIEW_SIZES, sizeKey) ? TESSERA_PREVIEW_SIZES[sizeKey] : TESSERA_PREVIEW_SIZES["2x2"];
  if (s.w) return { w: s.w, h: s.h };
  return {
    w: s.cols * TESSERA_PREVIEW_TILE_PX + (s.cols - 1) * TESSERA_PREVIEW_GAP_PX,
    h: s.rows * TESSERA_PREVIEW_TILE_PX + (s.rows - 1) * TESSERA_PREVIEW_GAP_PX,
  };
}

// parsed: result of edParseTessera() (v2, ok). entities: optional [{slot, entity}] for labels.
// kept: optional result.kept of edExportTessera + cfg: the normalized config (ghost layer of omitted elements).
function tesseraPreviewModel(parsed, sizeKey, entities, cfg, kept) {
  const size = tesseraPreviewSizePx(sizeKey);
  if (!parsed || !parsed.ok || (parsed.version !== 2 && parsed.version !== 3)) return { ok: false, error: parsed && parsed.error ? parsed.error : "bad_version", width: size.w, height: size.h };
  const aspect = parsed.ratio / 100;
  let dw = size.w;
  let dh = dw / aspect;
  if (dh > size.h) {
    dh = size.h;
    dw = dh * aspect;
  }
  const ox = (size.w - dw) / 2;
  const oy = (size.h - dh) / 2;
  const X = (v) => Math.round((ox + (v / TESSERA_COORD_MAX) * dw) * 10) / 10;
  const Y = (v) => Math.round((oy + (v / TESSERA_COORD_MAX) * dh) * 10) / 10;
  const box = Math.max(14, Math.round(Math.min(dw, dh) * 0.09));
  const slotName = (i) => {
    const e = (entities || []).find((x) => x.slot === "e" + (i + 1));
    return e ? e.entity : "e" + (i + 1);
  };
  const items = [];
  for (const p of parsed.pipes) {
    items.push({ type: "pipe", med: p.med, points: p.pts.map((q) => [X(q[0]), Y(q[1])]) });
  }
  for (const s of parsed.symbols) {
    // v3 carries the symbol's own size, already turned by rot (on-canvas w x h); a v2 symbol
    // has the nominal box. The preview draws the box unturned and then rotates it by rot, so
    // for 90/270 degrees the item holds the sides swapped back.
    let sw = s.w > 0 ? Math.max(4, Math.round((s.w / TESSERA_COORD_MAX) * dw)) : box;
    let sh = s.h > 0 ? Math.max(4, Math.round((s.h / TESSERA_COORD_MAX) * dh)) : box;
    if (s.w > 0 && s.rot % 2 === 1) [sw, sh] = [sh, sw];
    items.push({ type: "symbol", kind: s.kind, x: X(s.x), y: Y(s.y), w: sw, h: sh, rot: s.rot * 90, tappable: s.act === "t", alarm: s.alarmIdx >= 0 });
  }
  for (const l of parsed.labels) {
    items.push({ type: "label", x: X(l.x), y: Y(l.y), text: slotName(l.eIdx) + (l.unit ? " " + l.unit : "") });
  }
  for (const b of parsed.bells) {
    items.push({ type: "bell", x: X(b.x), y: Y(b.y), r: Math.round(box / 2) });
  }
  const ghosts = cfg && kept ? tesseraOmittedGhosts(cfg, kept, X, Y, box) : [];
  return {
    ok: true,
    ghosts,
    width: size.w,
    height: size.h,
    frame: { x: Math.round(ox * 10) / 10, y: Math.round(oy * 10) / 10, w: Math.round(dw * 10) / 10, h: Math.round(dh * 10) / 10 },
    box,
    items,
    tappable: items.filter((i) => i.type === "symbol" && i.tappable).length,
  };
}

// Ghost items for source elements that did not reach the compact schema, in the same
// coordinate mapping as the exported ones (X/Y from the model). Pure (no DOM).
// kept: { pipes, symbols, labels, bells } = source indices that were exported.
function tesseraOmittedGhosts(cfg, kept, X, Y, box) {
  const W = (cfg.canvas && cfg.canvas.width) || 1200;
  const H = (cfg.canvas && cfg.canvas.height) || 700;
  const has = (arr, i) => Array.isArray(arr) && arr.indexOf(i) >= 0;
  const px = (v) => X(tesseraNormCoord(v, W));
  const py = (v) => Y(tesseraNormCoord(v, H));
  const ghosts = [];
  (cfg.pipes || []).forEach((p, i) => {
    if (has(kept.pipes, i)) return;
    const pts = tesseraSimplifyNormPoints((p.points || []).map((pt) => [tesseraNormCoord(pt[0], W), tesseraNormCoord(pt[1], H)]));
    if (pts.length < 2) return;
    ghosts.push({ type: "pipe", points: pts.map((q) => [X(q[0]), Y(q[1])]) });
  });
  (cfg.symbols || []).forEach((s, i) => {
    if (has(kept.symbols, i)) return;
    ghosts.push({ type: "symbol", kind: tesseraSymbolKind(s.type), x: px(s.x), y: py(s.y), w: box, h: box, rot: tesseraRotStep(s.rotation) * 90 });
  });
  (cfg.labels || []).forEach((l, i) => {
    if (has(kept.labels, i)) return;
    ghosts.push({ type: "label", x: px(l.x), y: py(l.y), text: String(l.entity || l.id || "") });
  });
  (cfg.bells || []).forEach((b, i) => {
    if (has(kept.bells, i)) return;
    ghosts.push({ type: "bell", x: px(b.x), y: py(b.y), r: Math.round(box / 2) });
  });
  (cfg.texts || []).forEach((tx) => {
    ghosts.push({ type: "text", x: px(tx.x), y: py(tx.y), text: String(tx.text || "") });
  });
  return ghosts;
}

// Counts of source elements that did not reach the compact schema (pruning, capacity,
// omitted entity domain/attribute, free texts). With `kept` (edExportTessera().kept) the
// counts are exact per config element; without it pipes are compared by segment count
// (a lower bound, since a long pipe may be split into several segments).
function tesseraPreviewOmitted(cfg, parsed, kept) {
  const n = (a) => (Array.isArray(a) ? a.length : 0);
  const d = (src, got) => Math.max(0, src - got);
  const ok = parsed && parsed.ok;
  const got = (key, fallback) => (kept && Array.isArray(kept[key]) ? kept[key].length : fallback);
  return {
    pipes: d(n(cfg && cfg.pipes), ok ? got("pipes", parsed.pipes.length) : 0),
    symbols: d(n(cfg && cfg.symbols), ok ? got("symbols", parsed.symbols.length) : 0),
    labels: d(n(cfg && cfg.labels), ok ? got("labels", parsed.labels.length) : 0),
    bells: d(n(cfg && cfg.bells), ok ? got("bells", parsed.bells.length) : 0),
    texts: n(cfg && cfg.texts),
  };
}
