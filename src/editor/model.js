// Editor model (pure, no DOM). The editor works on a copy of the user's raw
// configuration (not the normalized one), so keys the editor does not know
// survive a round trip. Elements are addressed by { kind, id }; ids are unique
// per list, so a key is "kind:id".

const ED_LISTS = { pipe: "pipes", symbol: "symbols", label: "labels", text: "texts", bell: "bells" };
const ED_PREFIX = { pipe: "p", symbol: "s", label: "l", text: "t", bell: "b" };
const ED_KIND_ORDER = ["pipe", "symbol", "label", "text", "bell"];
const ED_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ED_HISTORY_MAX = 100;
const ED_PORT_EPS = 0.5;
const ED_PROBE_TYPES = new Set([
  "temp_sensor", "pressure_sensor", "flow_switch", "thermometer", "dp_sensor", "thermostat",
  "duct_temp_sensor", "duct_humidity_sensor", "duct_pressure_sensor",
  "co2_sensor", "humidity_sensor", "level_sensor", "frost_thermostat"
]);

// Equipment that can be driven, so it can be in manual operation: only these get
// the "manual" field in the property panel (custom symbols too, see edShowsField).
const ED_MANUAL_TYPES = new Set([
  "boiler_gas", "boiler_solid", "heat_pump_monoblock", "heat_pump_indoor", "electric_heater", "district_heating_station",
  "pump", "pump_double", "valve_2way_motor", "valve_3way", "valve_3way_mix", "valve_4way", "valve_butterfly", "valve_solenoid",
  "fan", "fan_axial", "fan_coil", "damper", "damper_motor", "fire_damper", "mixing_box", "vav_box", "electric_duct_heater",
  "heat_recovery_wheel", "runaround_system", "humidifier", "dehumidifier",
  "chiller", "ac_outdoor", "ac_indoor", "cooling_tower", "dry_cooler", "compressor", "vrf_indoor", "controller", "motor"
]);

// Whether the property panel offers the "manual" or "alarm" field of a symbol.
// A field that is already in use is always shown, whatever the type.
function edShowsField(el, key) {
  if (el[key] !== undefined && el[key] !== null) return true;
  if (key === "manual") return ED_MANUAL_TYPES.has(el.type) || CUSTOM_TYPES().indexOf(el.type) >= 0;
  return el.type !== "mode_tile";
}

// Palette categories. Types missing here fall into "other" (see edPaletteGroups).
const ED_CATEGORIES = [
  ["heat_source", ["boiler_gas", "boiler_solid", "fireplace_water", "heat_pump_monoblock", "heat_pump_indoor", "electric_heater", "solar_collector", "pv_panel", "district_heating_station"]],
  ["storage", ["buffer_tank", "dhw_tank", "chilled_water_tank", "expansion_vessel", "hydraulic_separator", "plate_heat_exchanger", "shell_tube_hx", "water_softener"]],
  ["pump_valve", [
    "pump", "pump_double", "valve_2way", "valve_2way_motor", "valve_3way_mix", "valve_3way", "valve_4way",
    "valve_ball", "valve_butterfly", "valve_solenoid", "valve_pressure_reducing", "valve_check", "valve_bypass",
    "valve_balancing", "valve_thermostatic", "valve_safety", "strainer", "dirt_separator", "air_separator", "air_vent", "water_tap"
  ]],
  ["emitter", ["radiator", "floor_heating", "manifold", "fan_coil"]],
  ["air", [
    "fan", "fan_axial", "damper", "damper_motor", "fire_damper", "filter", "heating_coil", "cooling_coil",
    "electric_duct_heater", "heat_recovery_plate", "heat_recovery_wheel", "runaround_coil", "runaround_system",
    "humidifier", "dehumidifier", "droplet_eliminator", "mixing_box", "silencer", "vav_box", "air_diffuser", "ahu_frame",
    "duct_temp_sensor", "duct_humidity_sensor", "duct_pressure_sensor"
  ]],
  ["cooling", ["chiller", "ac_outdoor", "ac_indoor", "cooling_tower", "dry_cooler", "compressor", "vrf_indoor"]],
  ["measure", [
    "thermostat", "frost_thermostat", "temp_sensor", "thermometer", "pressure_sensor", "dp_sensor", "flow_switch",
    "flow_meter", "co2_sensor", "humidity_sensor", "level_sensor", "heat_meter", "water_meter", "gas_meter",
    "electricity_meter", "controller", "motor", "service_switch", "mode_tile"
  ]]
];

function edRound(v) {
  return Math.round(v * 100) / 100;
}

function edSnap(v, grid) {
  const g = toNumber(grid);
  if (g === null || g <= 0) return edRound(v);
  return edRound(Math.round(v / g) * g);
}

function edKey(ref) {
  return ref.kind + ":" + ref.id;
}

function edParseKey(key) {
  const i = typeof key === "string" ? key.indexOf(":") : -1;
  if (i < 0) return null;
  const kind = key.slice(0, i);
  return ED_LISTS[kind] ? { kind, id: key.slice(i + 1) } : null;
}

function edList(doc, kind) {
  const name = ED_LISTS[kind];
  if (!name) return [];
  if (!Array.isArray(doc[name])) doc[name] = [];
  return doc[name];
}

function edFind(doc, ref) {
  if (!ref || !ED_LISTS[ref.kind] || !Array.isArray(doc[ED_LISTS[ref.kind]])) return null;
  return doc[ED_LISTS[ref.kind]].find((el) => isPlainObject(el) && el.id === ref.id) || null;
}

function edNewId(doc, kind, preferred) {
  const list = edList(doc, kind);
  const used = new Set(list.map((el) => (isPlainObject(el) ? el.id : null)));
  if (typeof preferred === "string" && ED_ID_RE.test(preferred) && !used.has(preferred)) return preferred;
  let n = list.length;
  let id;
  do id = ED_PREFIX[kind] + ++n; while (used.has(id));
  return id;
}

// A safe working copy of the raw config: plain data only, every list an array,
// every element an object with a unique valid id. Non-object list entries are
// dropped (the card drops them too). Returns a new object.
function edPrepare(raw) {
  const doc = isPlainObject(raw) ? safeCopy(raw, 16) : {};
  if (doc.schema === undefined) doc.schema = SCHEMA_VERSION;
  for (const kind of ED_KIND_ORDER) {
    const name = ED_LISTS[kind];
    if (doc[name] === undefined) continue;
    const src = Array.isArray(doc[name]) ? doc[name].filter(isPlainObject) : [];
    // Same ids as the card gives (cfgList): all given ids are reserved first.
    const given = (el) => (typeof el.id === "string" && ED_ID_RE.test(el.id) ? el.id : null);
    const reserved = new Set(src.map(given));
    const used = new Set();
    let counter = 0;
    for (const el of src) {
      let id = given(el);
      if (id === null || used.has(id)) {
        do id = ED_PREFIX[kind] + ++counter; while (used.has(id) || reserved.has(id));
        el.id = id;
      }
      used.add(id);
    }
    doc[name] = src;
  }
  return doc;
}

// Removes empty element lists so the YAML stays short; returns a copy.
function edOutput(doc) {
  const out = safeCopy(doc, 16) || {};
  for (const kind of ED_KIND_ORDER) {
    const name = ED_LISTS[kind];
    if (Array.isArray(out[name]) && !out[name].length) delete out[name];
  }
  return out;
}

function edAllRefs(doc) {
  const out = [];
  for (const kind of ED_KIND_ORDER) {
    const list = doc[ED_LISTS[kind]];
    if (!Array.isArray(list)) continue;
    for (const el of list) if (isPlainObject(el)) out.push({ kind, id: el.id });
  }
  return out;
}

// ---- symbol geometry ----

function edSymRotation(el) {
  if (el.type === "mode_tile") return 0; // always upright, see cfgSymbol
  const r = toNumber(el.rotation);
  if (r === null) return 0;
  const m = edRound(((r % 360) + 360) % 360);
  return m >= 360 ? 0 : m;
}

function edSymScale(el) {
  const s = toNumber(el.scale);
  return s === null ? 1 : clamp(s, 0.1, 10);
}

// Local point -> world point, the same transform as the card's symbol art:
// rotate(r) scale(mirror ? -s : s, s), then translate(x, y).
function edLocalToWorld(el, px, py) {
  const s = edSymScale(el);
  const lx = px * (el.mirror === true ? -s : s);
  const ly = py * s;
  const r = edSymRotation(el);
  const rad = (r * Math.PI) / 180;
  const c = Math.cos(rad);
  const sn = Math.sin(rad);
  const wx = lx * c - ly * sn;
  const wy = lx * sn + ly * c;
  return [edRound((toNumber(el.x) || 0) + wx), edRound((toNumber(el.y) || 0) + wy)];
}

function edPortsWorld(el) {
  return symbolPorts(el && el.type, el && el.params).map((p) => {
    const w = edLocalToWorld(el, p.x, p.y);
    return { name: p.name, x: w[0], y: w[1] };
  });
}

// Whether a symbol exposes the draggable measurement probe handle at its bottom.
function edHasProbeHandle(el) {
  if (!isPlainObject(el)) return false;
  if (Array.isArray(el.probe) && el.probe.length >= 2) return true;
  if (ED_PROBE_TYPES.has(el.type)) return true;
  const def = symbolDef(el.type);
  return !!(def && Array.isArray(def.ports) && def.ports.some((p) => p && p.name === "tap"));
}

// World [x, y] of a symbol's probe origin (its "tap" port, or bottom centre).
function edSymbolProbeOrigin(el) {
  const def = symbolDef(el && el.type);
  if (!def) return [edRound(toNumber(el && el.x) || 0), edRound(toNumber(el && el.y) || 0)];
  const tap = Array.isArray(def.ports) ? def.ports.find((p) => p && p.name === "tap") : null;
  return tap ? edLocalToWorld(el, tap.x, tap.y) : edLocalToWorld(el, 0, symbolSize(el.type, el.params)[1] / 2);
}

// Axis-aligned bounds { x1, y1, x2, y2 } of an element (labels and texts:
// an estimate from the font size; the studio uses the real DOM box instead).
function edBounds(kind, el) {
  const x = toNumber(el.x) || 0;
  const y = toNumber(el.y) || 0;
  if (kind === "symbol") {
    const size = symbolSize(el.type, el.params);
    const r = edSymRotation(el);
    const s = edSymScale(el);
    const rad = (r * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const sn = Math.abs(Math.sin(rad));
    const w = ((size[0] * c + size[1] * sn) / 2) * s;
    const h = ((size[0] * sn + size[1] * c) / 2) * s;
    return { x1: edRound(x - w), y1: edRound(y - h), x2: edRound(x + w), y2: edRound(y + h) };
  }
  if (kind === "pipe") {
    const pts = Array.isArray(el.points) ? el.points.filter(Array.isArray) : [];
    if (!pts.length) return { x1: 0, y1: 0, x2: 0, y2: 0 };
    // A loop: spreading a very large array as arguments throws RangeError.
    const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    for (const p of pts) {
      const x = toNumber(p[0]) || 0;
      const y = toNumber(p[1]) || 0;
      box.x1 = Math.min(box.x1, x);
      box.y1 = Math.min(box.y1, y);
      box.x2 = Math.max(box.x2, x);
      box.y2 = Math.max(box.y2, y);
    }
    return box;
  }
  if (kind === "bell") {
    const s = (toNumber(el.scale) || 1) * 15;
    return { x1: x - s, y1: y - s, x2: x + s, y2: y + s };
  }
  const size = toNumber(el.size) || (kind === "text" ? 16 : 14);
  const len = kind === "text" ? String(el.text || "").length : 6;
  const w = Math.max(size, len * size * 0.55);
  const anchor = el.anchor || (kind === "text" ? "start" : "middle");
  const x1 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  const y1 = kind === "text" ? y - size : y - size / 2;
  return { x1, y1, x2: x1 + w, y2: y1 + size };
}

function edUnion(boxes) {
  if (!boxes.length) return null;
  return boxes.reduce((a, b) => ({
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
    x2: Math.max(a.x2, b.x2),
    y2: Math.max(a.y2, b.y2)
  }));
}

// ---- snapping and pipe routing ----

// Every port of every symbol (except the excluded keys), in world coordinates.
function edAllPorts(doc, excludeKeys) {
  const out = [];
  for (const el of Array.isArray(doc.symbols) ? doc.symbols : []) {
    if (!isPlainObject(el) || (excludeKeys && excludeKeys.has("symbol:" + el.id))) continue;
    for (const p of edPortsWorld(el)) out.push({ id: el.id, name: p.name, x: p.x, y: p.y });
  }
  return out;
}

// Nearest port within `radius`, else the grid point. Returns { x, y, port }.
function edSnapPoint(doc, x, y, grid, radius, excludeKeys) {
  let best = null;
  let bestD = radius > 0 ? radius * radius : -1;
  for (const p of edAllPorts(doc, excludeKeys)) {
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d <= bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) return { x: best.x, y: best.y, port: best };
  return { x: edSnap(x, grid), y: edSnap(y, grid), port: null };
}

// Snaps a sensor probe tip to the nearest pipe segment, symbol port, or symbol
// edge/centre within `radius`, else to the grid. Returns { x, y, target }.
function edSnapProbe(doc, x, y, grid, radius, excludeKeys) {
  let best = null;
  let bestD = radius > 0 ? radius * radius : -1;
  const consider = (px, py, target) => {
    const d = (px - x) * (px - x) + (py - y) * (py - y);
    if (d <= bestD) {
      bestD = d;
      best = { x: edRound(px), y: edRound(py), target };
    }
  };
  if (bestD >= 0) {
    // 1. Pipe segments (project onto each segment).
    for (const pipe of Array.isArray(doc.pipes) ? doc.pipes : []) {
      if (!isPlainObject(pipe) || !Array.isArray(pipe.points)) continue;
      for (let i = 0; i + 1 < pipe.points.length; i++) {
        const a = pipe.points[i];
        const b = pipe.points[i + 1];
        if (!Array.isArray(a) || !Array.isArray(b)) continue;
        const ax = toNumber(a[0]) || 0, ay = toNumber(a[1]) || 0;
        const bx = toNumber(b[0]) || 0, by = toNumber(b[1]) || 0;
        const dx = bx - ax, dy = by - ay;
        const len2 = dx * dx + dy * dy;
        const u = len2 > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / len2, 0, 1) : 0;
        consider(ax + u * dx, ay + u * dy, "pipe");
      }
    }
    // 2. Other symbols' ports.
    for (const p of edAllPorts(doc, excludeKeys)) consider(p.x, p.y, "port");
    // 3. Other symbols' oriented bounding box (OBB) perimeter / centre.
    for (const sym of Array.isArray(doc.symbols) ? doc.symbols : []) {
      if (!isPlainObject(sym) || (excludeKeys && excludeKeys.has("symbol:" + sym.id))) continue;
      const size = symbolSize(sym.type, sym.params);
      const cx = toNumber(sym.x) || 0;
      const cy = toNumber(sym.y) || 0;
      const s = edSymScale(sym);
      const hw = (size[0] / 2) * s;
      const hh = (size[1] / 2) * s;
      const rad = (edSymRotation(sym) * Math.PI) / 180;
      const c = Math.cos(rad);
      const sn = Math.sin(rad);
      const dx = x - cx;
      const dy = y - cy;
      const lx = dx * c + dy * sn;
      const ly = -dx * sn + dy * c;
      const toWorld = (px, py) => consider(cx + px * c - py * sn, cy + px * sn + py * c, "symbol");
      if (lx >= -hw && lx <= hw && ly >= -hh && ly <= hh) {
        // Inside the device: snap to nearest oriented edge or centre.
        toWorld(0, 0);
        toWorld(lx, -hh);
        toWorld(lx, hh);
        toWorld(-hw, ly);
        toWorld(hw, ly);
      } else {
        toWorld(clamp(lx, -hw, hw), clamp(ly, -hh, hh));
      }
    }
  }
  if (best) return best;
  return { x: edSnap(x, grid), y: edSnap(y, grid), target: null };
}

// Constrains p to a horizontal or vertical line from prev (the larger delta wins).
function edOrtho(prev, p) {
  return Math.abs(p[0] - prev[0]) >= Math.abs(p[1] - prev[1]) ? [p[0], prev[1]] : [prev[0], p[1]];
}

// Points to append after `prev` to reach `target` with right angles only.
// horizontalFirst: the elbow goes horizontally first.
function edRoute(prev, target, horizontalFirst) {
  if (prev[0] === target[0] || prev[1] === target[1]) return [target.slice()];
  const elbow = horizontalFirst ? [target[0], prev[1]] : [prev[0], target[1]];
  return [elbow, target.slice()];
}

// Removes repeated points and middle points of straight runs.
function edSimplify(points) {
  const out = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && last[0] === p[0] && last[1] === p[1]) continue;
    out.push([p[0], p[1]]);
    while (out.length >= 3) {
      const a = out[out.length - 3];
      const b = out[out.length - 2];
      const c = out[out.length - 1];
      if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) out.splice(out.length - 2, 1);
      else break;
    }
  }
  return out;
}

// ---- editing operations (mutate doc, return the affected refs) ----

function edAdd(doc, kind, props) {
  const el = Object.assign({}, safeCopy(props) || {});
  el.id = edNewId(doc, kind, el.id);
  edList(doc, kind).push(el);
  return { kind, id: el.id };
}

function edDefaults(kind, x, y, extra) {
  if (kind === "symbol") return Object.assign({ type: "pump", x, y }, extra);
  if (kind === "label") return Object.assign({ x, y }, extra);
  if (kind === "text") return Object.assign({ x, y, text: "Text", size: 16 }, extra);
  if (kind === "bell") return Object.assign({ x, y, entities: [] }, extra);
  return Object.assign({ medium: "supply", points: [[x, y], [x + 100, y]] }, extra);
}

function edDelete(doc, refs) {
  const keys = new Set(refs.map(edKey));
  for (const kind of ED_KIND_ORDER) {
    const name = ED_LISTS[kind];
    if (Array.isArray(doc[name])) doc[name] = doc[name].filter((el) => !(isPlainObject(el) && keys.has(kind + ":" + el.id)));
  }
}

function edMovePoint(p, dx, dy) {
  return [edRound((toNumber(p[0]) || 0) + dx), edRound((toNumber(p[1]) || 0) + dy)];
}

// Moves the elements by (dx, dy). With follow, pipe ends sitting on a port of
// a moved symbol move along (the pipe itself not selected), keeping right angles.
function edMove(doc, refs, dx, dy, follow) {
  const keys = new Set(refs.map(edKey));
  let before = [];
  if (follow) {
    for (const r of refs) {
      if (r.kind !== "symbol") continue;
      const el = edFind(doc, r);
      if (el) before = before.concat(edPortsWorld(el));
    }
  }
  for (const r of refs) {
    const el = edFind(doc, r);
    if (!el) continue;
    if (r.kind === "pipe") {
      if (Array.isArray(el.points)) el.points = el.points.map((p) => (Array.isArray(p) ? edMovePoint(p, dx, dy) : p));
    } else {
      el.x = edRound((toNumber(el.x) || 0) + dx);
      el.y = edRound((toNumber(el.y) || 0) + dy);
      if (r.kind === "symbol" && Array.isArray(el.probe) && el.probe.length >= 2) {
        el.probe = edMovePoint(el.probe, dx, dy);
      }
    }
  }
  if (!before.length || (!dx && !dy)) return;
  const onPort = (p) => before.some((q) => Math.abs(q.x - p[0]) <= ED_PORT_EPS && Math.abs(q.y - p[1]) <= ED_PORT_EPS);
  for (const pipe of Array.isArray(doc.pipes) ? doc.pipes : []) {
    if (!isPlainObject(pipe) || keys.has("pipe:" + pipe.id) || !Array.isArray(pipe.points)) continue;
    let pts = pipe.points.filter(Array.isArray).map((p) => [toNumber(p[0]) || 0, toNumber(p[1]) || 0]);
    if (pts.length < 2) continue;
    const moveStart = onPort(pts[0]);
    const moveEnd = onPort(pts[pts.length - 1]);
    if (!moveStart && !moveEnd) continue;
    if (moveStart && moveEnd) {
      // Both ends ride along: the whole pipe moves.
      pipe.points = pts.map((p) => edMovePoint(p, dx, dy));
      continue;
    }
    if (moveEnd) pts.reverse();
    pts = edFollowStart(pts, dx, dy);
    if (moveEnd) pts.reverse();
    pipe.points = pts;
  }
}

// Changes manifold parameters (circuits, layout, side; null removes one). Ports move, so
// pipe ends on a port that still exists follow it; an end on a removed branch stays. A
// same-side manifold grows and shrinks at its last circuit: the other branches stay put.
function edSetManifold(doc, ref, patch) {
  const el = edFind(doc, ref);
  if (!el) return;
  const before = edPortsWorld(el);
  const wasRow = manifoldSameSide(el.params);
  const params = Object.assign({}, isPlainObject(el.params) ? el.params : {}, patch);
  for (const key of Object.keys(patch)) if (params[key] === null) delete params[key];
  el.params = params;
  if (wasRow && manifoldSameSide(params)) {
    const first = (list) => list.find((p) => p.name === "flow1");
    const a = first(before);
    const b = first(edPortsWorld(el));
    el.x = edRound((toNumber(el.x) || 0) + a.x - b.x);
    el.y = edRound((toNumber(el.y) || 0) + a.y - b.y);
  }
  const after = new Map(edPortsWorld(el).map((p) => [p.name, p]));
  const follow = (pts) => {
    const from = before.find((q) => Math.abs(q.x - pts[0][0]) <= ED_PORT_EPS && Math.abs(q.y - pts[0][1]) <= ED_PORT_EPS);
    const to = from && after.get(from.name);
    if (!to || (to.x === from.x && to.y === from.y)) return pts;
    return edFollowStart(pts, to.x - from.x, to.y - from.y);
  };
  for (const pipe of Array.isArray(doc.pipes) ? doc.pipes : []) {
    if (!isPlainObject(pipe) || !Array.isArray(pipe.points)) continue;
    const pts = pipe.points.filter(Array.isArray).map((p) => [toNumber(p[0]) || 0, toNumber(p[1]) || 0]);
    if (pts.length < 2) continue;
    const start = follow(pts);
    const end = follow(start.slice().reverse());
    if (start !== pts || end[0][0] !== pts[pts.length - 1][0] || end[0][1] !== pts[pts.length - 1][1]) pipe.points = end.reverse();
  }
}

// Moves the first point of a polyline, keeping the first segment straight.
function edFollowStart(pts, dx, dy) {
  const a = pts[0];
  const b = pts[1];
  const horiz = a[1] === b[1];
  const vert = a[0] === b[0];
  const na = edMovePoint(a, dx, dy);
  if (pts.length >= 3 && (horiz || vert)) {
    const nb = horiz ? [b[0], na[1]] : [na[0], b[1]];
    return edSimplifyKeepEnds([na, nb].concat(pts.slice(2)));
  }
  if ((horiz && dy === 0) || (vert && dx === 0) || (!horiz && !vert)) return [na].concat(pts.slice(1));
  // Two-point pipe moved off its line: add a dog-leg in the middle.
  let mid;
  if (horiz) {
    const mx = edRound((na[0] + b[0]) / 2);
    mid = [[mx, na[1]], [mx, b[1]]];
  } else {
    const my = edRound((na[1] + b[1]) / 2);
    mid = [[na[0], my], [b[0], my]];
  }
  return edSimplifyKeepEnds([na].concat(mid, pts.slice(1)));
}

function edSimplifyKeepEnds(pts) {
  const s = edSimplify(pts);
  return s.length >= 2 ? s : pts;
}

// Centre of the selection, snapped to the grid (rotation and mirroring pivot).
function edPivot(doc, refs, grid) {
  const box = edUnion(refs.map((r) => {
    const el = edFind(doc, r);
    return el ? edBounds(r.kind, el) : null;
  }).filter(Boolean));
  if (!box) return [0, 0];
  return [edSnap((box.x1 + box.x2) / 2, grid), edSnap((box.y1 + box.y2) / 2, grid)];
}

// Rotates the selection by 90 degrees clockwise around its centre; a single
// symbol rotates in place.
function edRotate(doc, refs, grid) {
  const pivot = refs.length === 1 && refs[0].kind === "symbol" ? null : edPivot(doc, refs, grid);
  const rot = (p) => [edRound(pivot[0] - (p[1] - pivot[1])), edRound(pivot[1] + (p[0] - pivot[0]))];
  for (const r of refs) {
    const el = edFind(doc, r);
    if (!el) continue;
    if (r.kind === "symbol" && el.type !== "mode_tile") el.rotation = edRound((edSymRotation(el) + 90) % 360);
    if (!pivot) continue;
    if (r.kind === "pipe") {
      if (Array.isArray(el.points)) el.points = el.points.filter(Array.isArray).map((p) => rot([toNumber(p[0]) || 0, toNumber(p[1]) || 0]));
    } else {
      const np = rot([toNumber(el.x) || 0, toNumber(el.y) || 0]);
      el.x = np[0];
      el.y = np[1];
      if (r.kind === "symbol" && Array.isArray(el.probe) && el.probe.length >= 2) {
        el.probe = rot([toNumber(el.probe[0]) || 0, toNumber(el.probe[1]) || 0]);
      }
    }
  }
  edTidy(doc, refs);
}

// Mirrors the selection horizontally (on screen). A rotated symbol keeps the
// on-screen meaning: horizontal flip = mirror flag toggled and rotation negated.
function edMirror(doc, refs, grid) {
  const pivot = refs.length === 1 && refs[0].kind === "symbol" ? null : edPivot(doc, refs, grid);
  for (const r of refs) {
    const el = edFind(doc, r);
    if (!el) continue;
    if (r.kind === "symbol" && el.type !== "mode_tile") {
      el.mirror = el.mirror !== true;
      el.rotation = edRound((360 - edSymRotation(el)) % 360);
    }
    if (!pivot) continue;
    if (r.kind === "pipe") {
      if (Array.isArray(el.points)) el.points = el.points.filter(Array.isArray).map((p) => [edRound(2 * pivot[0] - (toNumber(p[0]) || 0)), toNumber(p[1]) || 0]);
    } else {
      el.x = edRound(2 * pivot[0] - (toNumber(el.x) || 0));
      if (r.kind === "symbol" && Array.isArray(el.probe) && el.probe.length >= 2) {
        el.probe = [edRound(2 * pivot[0] - (toNumber(el.probe[0]) || 0)), edRound(toNumber(el.probe[1]) || 0)];
      }
      if (r.kind === "label" || r.kind === "text") {
        const a = el.anchor || (r.kind === "text" ? "start" : "middle");
        if (a === "start") el.anchor = "end";
        else if (a === "end") el.anchor = "start";
      }
    }
  }
  edTidy(doc, refs);
}

// Drops default values the editor itself produced (rotation 0, mirror false).
function edTidy(doc, refs) {
  for (const r of refs) {
    if (r.kind !== "symbol") continue;
    const el = edFind(doc, r);
    if (!el) continue;
    if (el.rotation === 0) delete el.rotation;
    if (el.mirror === false) delete el.mirror;
  }
}

// Multiplies the size: symbols and bells by `scale`, labels and texts by `size`.
function edResize(doc, refs, factor) {
  for (const r of refs) {
    const el = edFind(doc, r);
    if (!el) continue;
    if (r.kind === "symbol") el.scale = edRound(clamp(edSymScale(el) * factor, 0.1, 10));
    else if (r.kind === "bell") el.scale = edRound(clamp((toNumber(el.scale) || 1) * factor, 0.3, 5));
    else if (r.kind === "label" || r.kind === "text") {
      el.size = edRound(clamp((toNumber(el.size) || (r.kind === "text" ? 16 : 14)) * factor, 4, 200));
    } else if (r.kind === "pipe") el.width = edRound(clamp((toNumber(el.width) || 6) * factor, 1, 40));
    if (el.scale === 1 && (r.kind === "symbol" || r.kind === "bell")) delete el.scale;
  }
}

// Sets one field; undefined, null or "" removes it.
function edSetField(doc, ref, key, value) {
  const el = edFind(doc, ref);
  if (!el || typeof key !== "string" || FORBIDDEN_KEYS.has(key) || key === "id") return false;
  if (value === undefined || value === null || value === "") delete el[key];
  else el[key] = safeCopy(value, 12);
  return true;
}

// Renames an element; false if the id is invalid or taken.
function edRename(doc, ref, id) {
  const el = edFind(doc, ref);
  if (!el || typeof id !== "string" || !ED_ID_RE.test(id)) return false;
  if (id === el.id) return true;
  if (edFind(doc, { kind: ref.kind, id })) return false;
  el.id = id;
  return true;
}

// ---- clipboard ----

function edCopy(doc, refs) {
  const items = [];
  for (const r of refs) {
    const el = edFind(doc, r);
    if (el) items.push({ kind: r.kind, data: safeCopy(el, 16) });
  }
  return items.length ? { items } : null;
}

// Pastes a clipboard with an offset; returns the new refs. Ids are kept when
// free, else renamed. Symbol ids named in bells are not rewritten.
function edPaste(doc, clip, dx, dy) {
  if (!clip || !Array.isArray(clip.items)) return [];
  const refs = [];
  for (const it of clip.items) {
    if (!ED_LISTS[it.kind] || !isPlainObject(it.data)) continue;
    const el = safeCopy(it.data, 16);
    el.id = edNewId(doc, it.kind, el.id);
    edList(doc, it.kind).push(el);
    refs.push({ kind: it.kind, id: el.id });
  }
  edMove(doc, refs, dx, dy, false);
  return refs;
}

// ---- history ----

function edHistory() {
  return { past: [], future: [] };
}

function edSnapshot(doc) {
  return JSON.stringify(doc);
}

// Records the state before a change.
function edRecord(h, doc) {
  const snap = edSnapshot(doc);
  if (h.past.length && h.past[h.past.length - 1] === snap) return;
  h.past.push(snap);
  if (h.past.length > ED_HISTORY_MAX) h.past.shift();
  h.future.length = 0;
}

// Returns the previous document (or null); `doc` is the current one.
function edUndo(h, doc) {
  if (!h.past.length) return null;
  h.future.push(edSnapshot(doc));
  return JSON.parse(h.past.pop());
}

function edRedo(h, doc) {
  if (!h.future.length) return null;
  h.past.push(edSnapshot(doc));
  return JSON.parse(h.future.pop());
}

// ---- palette ----

function edFold(s) {
  return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Localized display name of a symbol type (custom symbols carry their own label).
function edSymbolLabel(lang, type) {
  const def = symbolDef(type);
  return def && def.custom ? def.label : t(lang, "sym." + type);
}

// [{ cat, types: [type...] }] filtered by the query (type name or localized name).
function edPaletteGroups(lang, query) {
  const all = SYMBOL_TYPES();
  const seen = new Set();
  const groups = [];
  const q = edFold(query || "").trim();
  const match = (type) => !q || edFold(type).indexOf(q) >= 0 || edFold(edSymbolLabel(lang, type)).indexOf(q) >= 0;
  const custom = CUSTOM_TYPES();
  const customShown = custom.filter(match);
  if (customShown.length) groups.push({ cat: "custom", types: customShown });
  for (const [cat, types] of ED_CATEGORIES) {
    const list = types.filter((ty) => all.indexOf(ty) >= 0);
    list.forEach((ty) => seen.add(ty));
    const shown = list.filter(match);
    if (shown.length) groups.push({ cat, types: shown });
  }
  const rest = all.filter((ty) => !seen.has(ty) && match(ty));
  if (rest.length) groups.push({ cat: "other", types: rest });
  return groups;
}

// Elements whose bounds intersect the rectangle (rubber-band selection).
function edHitRect(doc, rect, boundsOf) {
  const x1 = Math.min(rect.x1, rect.x2);
  const x2 = Math.max(rect.x1, rect.x2);
  const y1 = Math.min(rect.y1, rect.y2);
  const y2 = Math.max(rect.y1, rect.y2);
  return edAllRefs(doc).filter((r) => {
    const el = edFind(doc, r);
    const b = boundsOf ? boundsOf(r, el) : edBounds(r.kind, el);
    return b && b.x1 <= x2 && b.x2 >= x1 && b.y1 <= y2 && b.y2 >= y1;
  });
}

// ---- templates ----

const EDITOR_TEMPLATES = [
  {
    id: "boiler_loop",
    labelKey: "ed.tpl.boiler_loop",
    config: {
      title: "Kazánkör",
      canvas: { width: 760, height: 340, grid: 10 },
      symbols: [
        { id: "boiler", type: "boiler_gas", x: 100, y: 180, entity: "binary_sensor.kazan_ego", name: "Gázkazán" },
        { id: "exp", type: "expansion_vessel", x: 200, y: 200, name: "Tágulási tartály" },
        { id: "mix", type: "valve_3way_mix", x: 280, y: 160, entity: "valve.kazan_keverszelep", name: "Keverőszelep", position: { show: true } },
        { id: "pump", type: "pump", x: 410, y: 160, entity: "switch.kazan_szivattyu", name: "Szivattyú", tap_action: { action: "toggle" } },
        { id: "t_sup", type: "temp_sensor", x: 500, y: 110, probe: [500, 160], entity: "sensor.kazan_eloremeno_homerseklet", name: "Előremenő" },
        { id: "rad", type: "radiator", x: 610, y: 160, entity: "climate.nappali_radiator", name: "Radiátor" }
      ],
      pipes: [
        { id: "p_sup1", medium: "supply", points: [[140, 160], [260, 160]] },
        { id: "p_sup2", medium: "supply", points: [[300, 160], [390, 160]], flow: "switch.kazan_szivattyu" },
        { id: "p_sup3", medium: "supply", points: [[430, 160], [570, 160]], flow: "switch.kazan_szivattyu" },
        { id: "p_ret", medium: "return", points: [[650, 160], [690, 160], [690, 240], [160, 240], [160, 200], [140, 200]] },
        { id: "p_bypass", medium: "return", points: [[280, 240], [280, 180]] },
        { id: "p_exp", medium: "return", points: [[200, 220], [200, 240]] },
        { id: "p_gas", medium: "gas", points: [[86, 220], [86, 290]] }
      ],
      labels: [
        { id: "l_sup", x: 500, y: 74, entity: "sensor.kazan_eloremeno_homerseklet", precision: 1, suffix: "°C" },
        { id: "l_ret", x: 410, y: 270, entity: "sensor.kazan_visszatero_homerseklet", precision: 1, suffix: "°C" }
      ],
      texts: [
        { id: "t_title", x: 30, y: 38, text: "Kazánkör", size: 18, weight: "bold" },
        { id: "t_boiler", x: 100, y: 125, text: "Gázkazán", size: 12, anchor: "middle" },
        { id: "t_rad", x: 610, y: 125, text: "Radiátor", size: 12, anchor: "middle" }
      ]
    }
  },
  {
    id: "heat_pump_loop",
    labelKey: "ed.tpl.heat_pump_loop",
    config: {
      title: "Hőszivattyús kör",
      canvas: { width: 860, height: 420, grid: 10 },
      symbols: [
        { id: "hp", type: "heat_pump_monoblock", x: 100, y: 200, entity: "climate.hoszivattyu", name: "Hőszivattyú" },
        { id: "buf", type: "buffer_tank", x: 300, y: 150, entity: "sensor.puffer_felso_homerseklet", name: "Puffertároló" },
        { id: "dhw", type: "dhw_tank", x: 300, y: 320, entity: "sensor.hmv_tarolo_homerseklet", name: "HMV-tároló" },
        { id: "mix", type: "valve_3way_mix", x: 450, y: 120, entity: "valve.padlofutes_keverszelep", name: "Keverőszelep", position: { show: true } },
        { id: "pump", type: "pump", x: 560, y: 120, entity: "switch.padlofutes_szivattyu", name: "Szivattyú", tap_action: { action: "toggle" } },
        { id: "t_ufh", type: "temp_sensor", x: 640, y: 75, probe: [640, 120], entity: "sensor.padlofutes_eloremeno_homerseklet", name: "Előremenő" },
        { id: "ufh", type: "floor_heating", x: 750, y: 150, entity: "climate.padlofutes", name: "Padlófűtés" }
      ],
      pipes: [
        { id: "p_hp_sup", medium: "supply", points: [[160, 188], [200, 188], [200, 120], [260, 120]] },
        { id: "p_hp_dhw_sup", medium: "supply", points: [[200, 188], [200, 316], [260, 316]] },
        { id: "p_hp_ret", medium: "return", points: [[260, 180], [220, 180], [220, 212], [160, 212]] },
        { id: "p_hp_dhw_ret", medium: "return", points: [[260, 340], [220, 340], [220, 212]] },
        { id: "p_dhw_hot", medium: "dhw", points: [[300, 260], [300, 240], [420, 240]] },
        { id: "p_dhw_cold", medium: "cold", points: [[288, 400], [288, 380]] },
        { id: "p_ufh_sup1", medium: "supply", points: [[340, 120], [430, 120]] },
        { id: "p_ufh_sup2", medium: "supply", points: [[470, 120], [540, 120]], flow: "switch.padlofutes_szivattyu" },
        { id: "p_ufh_sup3", medium: "supply", points: [[580, 120], [670, 120], [670, 140], [710, 140]], flow: "switch.padlofutes_szivattyu" },
        { id: "p_ufh_ret", medium: "return", points: [[710, 160], [670, 160], [670, 180], [340, 180]] },
        { id: "p_mix_byp", medium: "return", points: [[450, 180], [450, 140]] }
      ],
      labels: [
        { id: "l_buf", x: 300, y: 74, entity: "sensor.puffer_felso_homerseklet", precision: 1, suffix: "°C" },
        { id: "l_dhw", x: 360, y: 320, entity: "sensor.hmv_tarolo_homerseklet", precision: 1, suffix: "°C", anchor: "start" },
        { id: "l_ufh", x: 640, y: 42, entity: "sensor.padlofutes_eloremeno_homerseklet", precision: 1, suffix: "°C" }
      ],
      texts: [
        { id: "t_title", x: 30, y: 36, text: "Hőszivattyús kör", size: 18, weight: "bold" },
        { id: "t_hp", x: 100, y: 145, text: "Hőszivattyú", size: 12, anchor: "middle" },
        { id: "t_ufh", x: 750, y: 115, text: "Padlófűtés", size: 12, anchor: "middle" },
        { id: "t_dhw", x: 428, y: 244, text: "HMV", size: 12, anchor: "start" }
      ]
    }
  },
  {
    id: "ahu_basic",
    labelKey: "ed.tpl.ahu_basic",
    config: {
      title: "Légkezelő",
      canvas: { width: 900, height: 410, grid: 10 },
      symbols: [
        { id: "frame", type: "ahu_frame", x: 450, y: 215, scale: 3.4, name: "Légkezelő egység" },
        { id: "dmp_sup", type: "damper", x: 150, y: 210, entity: "cover.legkezelo_friss_zsalu", name: "Friss levegő zsalu" },
        { id: "flt_sup", type: "filter", x: 230, y: 210, entity: "binary_sensor.legkezelo_befuvo_szuro", name: "Befúvó szűrő" },
        { id: "hrv", type: "heat_recovery_plate", x: 340, y: 210, name: "Hővisszanyerő" },
        { id: "hc", type: "heating_coil", x: 460, y: 210, entity: "valve.legkezelo_futo_szelep", name: "Fűtő kalorifer" },
        { id: "cc", type: "cooling_coil", x: 550, y: 210, entity: "valve.legkezelo_huto_szelep", name: "Hűtő kalorifer" },
        { id: "fan_sup", type: "fan", x: 650, y: 210, entity: "fan.legkezelo_befuvo", name: "Befúvó ventilátor", tap_action: { action: "toggle" } },
        { id: "t_sup", type: "duct_temp_sensor", x: 750, y: 175, probe: [750, 210], entity: "sensor.legkezelo_befuvo_homerseklet", name: "Befújt hőmérséklet" },
        { id: "flt_ext", type: "filter", x: 650, y: 120, entity: "binary_sensor.legkezelo_elszivo_szuro", name: "Elszívó szűrő" },
        { id: "fan_ext", type: "fan", x: 500, y: 120, mirror: true, entity: "fan.legkezelo_elszivo", name: "Elszívó ventilátor", tap_action: { action: "toggle" } },
        { id: "t_ext", type: "duct_temp_sensor", x: 810, y: 85, probe: [810, 120], entity: "sensor.legkezelo_elszivo_homerseklet", name: "Elszívott hőmérséklet" },
        { id: "dmp_exh", type: "damper", x: 200, y: 310, entity: "cover.legkezelo_kidobo_zsalu", name: "Kidobó zsalu" }
      ],
      pipes: [
        { id: "d_out_in", medium: "air_supply", width: 8, points: [[50, 210], [135, 210]] },
        { id: "d_sup1", medium: "air_supply", width: 8, points: [[165, 210], [215, 210]] },
        { id: "d_sup2", medium: "air_supply", width: 8, points: [[245, 210], [300, 210]] },
        { id: "d_sup3", medium: "air_supply", width: 8, points: [[380, 210], [440, 210]] },
        { id: "d_sup4", medium: "air_supply", width: 8, points: [[480, 210], [530, 210]] },
        { id: "d_sup5", medium: "air_supply", width: 8, points: [[570, 210], [620, 210]] },
        { id: "d_sup_out", medium: "air_supply", width: 8, points: [[680, 210], [850, 210]], flow: "fan.legkezelo_befuvo" },
        { id: "d_ext_in", medium: "air_extract", width: 8, points: [[850, 120], [665, 120]], flow: "fan.legkezelo_elszivo" },
        { id: "d_ext1", medium: "air_extract", width: 8, points: [[635, 120], [530, 120]] },
        { id: "d_ext2", medium: "air_extract", width: 8, points: [[470, 120], [340, 120], [340, 170]] },
        { id: "d_exh1", medium: "air_extract", width: 8, points: [[340, 250], [340, 310], [215, 310]] },
        { id: "d_exh_out", medium: "air_extract", width: 8, points: [[185, 310], [50, 310]] }
      ],
      labels: [
        { id: "l_sup", x: 850, y: 190, entity: "sensor.legkezelo_befuvo_homerseklet", precision: 1, suffix: "°C", anchor: "end" },
        { id: "l_ext", x: 885, y: 100, entity: "sensor.legkezelo_elszivo_homerseklet", precision: 1, suffix: "°C", anchor: "end" }
      ],
      texts: [
        { id: "t_title", x: 30, y: 36, text: "Légkezelő", size: 18, weight: "bold" },
        { id: "t_fresh", x: 102, y: 192, text: "Friss", size: 12, anchor: "end" },
        { id: "t_exhaust", x: 102, y: 292, text: "Kidobott", size: 12, anchor: "end" },
        { id: "t_supply", x: 860, y: 235, text: "Befújt", size: 12, anchor: "end" },
        { id: "t_extract", x: 860, y: 145, text: "Elszívott", size: 12, anchor: "end" }
      ]
    }
  }
];

// Applies a template onto a copy of `cfg`, preserving card metadata, options,
// custom_symbols and unknown Lovelace root keys (e.g. grid_options, visibility),
// and replacing the drawing fields with a deep clone of the template. Returns null for unknown ids.
function edApplyTemplate(cfg, templateId) {
  const tpl = EDITOR_TEMPLATES.find((x) => x.id === templateId);
  if (!tpl) return null;
  const out = isPlainObject(cfg) ? (safeCopy(cfg, 16) || {}) : {};
  if (out.schema === undefined) out.schema = SCHEMA_VERSION;
  const body = safeCopy(tpl.config, 16) || {};
  for (const key of ["title", "canvas", "symbols", "pipes", "labels", "texts", "bells"]) {
    if (body[key] !== undefined) out[key] = body[key];
    else delete out[key];
  }
  return out;
}
