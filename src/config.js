// Configuration normalisation (pure). normalizeConfig() never throws.

const CFG_MAX_ELEMENTS = 500;
const CFG_MAX_POINTS = 500;
const CFG_MAX_ERRORS = 200;
// "alarm-list" is the card's own action (opens the in-card alarm list); the rest are standard Lovelace actions.
const CFG_ACTIONS = ["none", "more-info", "toggle", "perform-action", "call-service", "navigate", "url", "fire-dom-event", "alarm-list"];

function cfgErr(errors, path, code, params) {
  if (errors.length >= CFG_MAX_ERRORS) return;
  const e = { path, code };
  if (params) e.params = params;
  errors.push(e);
}

function cfgStr(v, max) {
  return typeof v === "string" ? (v.length > max ? v.slice(0, max) : v) : null;
}

function cfgBool(v, def) {
  return typeof v === "boolean" ? v : def;
}

// Numeric field with range; reports bad_value if present but invalid.
function cfgNum(errors, path, field, v, def, min, max) {
  if (v === undefined || v === null) return def;
  const n = toNumber(v);
  if (n === null) {
    cfgErr(errors, path, "bad_value", { field });
    return def;
  }
  return clamp(n, min, max);
}

function cfgEnum(errors, path, field, v, allowed, def) {
  if (v === undefined || v === null) return def;
  if (typeof v === "string" && allowed.indexOf(v) >= 0) return v;
  cfgErr(errors, path, "bad_value", { field });
  return def;
}

function cfgEntity(errors, path, field, v) {
  if (v === undefined || v === null) return null;
  if (isEntityId(v)) return v;
  cfgErr(errors, path, "bad_entity", { field });
  return null;
}

function cfgAttr(errors, path, v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && /^[A-Za-z0-9_]{1,64}$/.test(v)) return v;
  cfgErr(errors, path, "bad_value", { field: "attribute" });
  return null;
}

function cfgColor(errors, path, v) {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && v.length <= 64) {
    const s = v.trim();
    if (
      /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s) ||
      /^(?:rgb|hsl)a?\(\s*[-0-9.,%\s/]*(?:deg)?[-0-9.,%\s/]*\)$/.test(s) ||
      /^var\(--[A-Za-z0-9_-]+\)$/.test(s) ||
      /^[a-zA-Z]{3,30}$/.test(s)
    ) {
      return s;
    }
  }
  cfgErr(errors, path, "bad_color");
  return null;
}

function cfgCoord(v) {
  const n = toNumber(v);
  return n === null ? null : clamp(n, -100000, 100000);
}

// ---- actions ----

function cfgConfirmation(v) {
  if (v === true) return true;
  if (!isPlainObject(v)) return undefined;
  const out = {};
  const text = cfgStr(v.text, 300);
  if (text) out.text = text;
  out.exemptions = [];
  if (Array.isArray(v.exemptions)) {
    for (const ex of v.exemptions.slice(0, 50)) {
      if (isPlainObject(ex) && typeof ex.user === "string" && ex.user.length <= 64) {
        out.exemptions.push({ user: ex.user });
      }
    }
  }
  return out;
}

// onError(code, params) is optional; it is called when the raw action is rejected.
function normalizeAction(raw, defaultAction, onError) {
  const def = isPlainObject(defaultAction) ? safeClone(defaultAction) : { action: "none" };
  if (raw === undefined || raw === null) return def;
  const reject = (action) => {
    if (typeof onError === "function") onError("bad_action", { action: String(action).slice(0, 40) });
    return def;
  };
  if (!isPlainObject(raw)) return reject(typeof raw);
  const name = raw.action;
  if (typeof name !== "string" || CFG_ACTIONS.indexOf(name) < 0) return reject(name);
  const out = { action: name };
  if (name === "none") return out;
  const conf = cfgConfirmation(raw.confirmation);
  if (conf !== undefined) out.confirmation = conf;
  if (isEntityId(raw.entity)) out.entity = raw.entity;
  if (name === "perform-action" || name === "call-service") {
    const svc = raw.perform_action !== undefined ? raw.perform_action : raw.service;
    if (typeof svc !== "string" || !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(svc)) return reject(name);
    out.action = "perform-action";
    out.perform_action = svc;
    const data = safeClone(raw.data !== undefined ? raw.data : raw.service_data);
    if (isPlainObject(data)) out.data = data;
    const target = safeClone(raw.target);
    if (isPlainObject(target)) out.target = target;
  } else if (name === "navigate") {
    const p = raw.navigation_path;
    if (typeof p !== "string" || p.length > 500 || p.charAt(0) !== "/" || p.charAt(1) === "/" || p.indexOf("\\") >= 0) {
      return reject(name);
    }
    out.navigation_path = p;
  } else if (name === "url") {
    const u = raw.url_path;
    if (typeof u !== "string" || u.length > 2000) return reject(name);
    const valid = /^https?:\/\/[^\s]+$/i.test(u) || (u.charAt(0) === "/" && u.charAt(1) !== "/" && !/[\s\\]/.test(u));
    if (!valid) return reject(name);
    out.url_path = u;
  } else if (name === "fire-dom-event") {
    const extra = safeClone(raw);
    if (isPlainObject(extra)) {
      for (const k of Object.keys(extra)) {
        if (k !== "action" && k !== "confirmation" && !(k in out)) out[k] = extra[k];
      }
    }
  }
  return out;
}

function cfgActions(errors, path, raw, hasEntity, kind) {
  const noneDef = { action: "none" };
  const moreInfo = hasEntity ? { action: "more-info" } : noneDef;
  const defs =
    kind === "bell"
      ? { tap_action: { action: "alarm-list" }, hold_action: noneDef, double_tap_action: noneDef }
      : { tap_action: moreInfo, hold_action: moreInfo, double_tap_action: noneDef };
  const out = {};
  for (const key of Object.keys(defs)) {
    const d = kind === "text" ? noneDef : defs[key];
    out[key] = normalizeAction(raw[key], d, (code, params) => cfgErr(errors, path + "." + key, code, params));
  }
  return out;
}

// ---- rules ----

function cfgStateList(v) {
  const one = (x) => {
    if (x === true) return "on";
    if (x === false) return "off";
    if (typeof x === "number" && Number.isFinite(x)) return String(x);
    if (typeof x === "string" && x.length <= 255) return x;
    return null;
  };
  if (Array.isArray(v)) {
    const list = v.slice(0, 50).map(one).filter((x) => x !== null);
    return list.length ? list : null;
  }
  return one(v);
}

function cfgWhen(errors, path, raw) {
  if (raw === undefined || raw === null) return {};
  if (!isPlainObject(raw)) {
    cfgErr(errors, path, "bad_when");
    return null;
  }
  const out = {};
  const before = errors.length;
  for (const key of ["state", "state_not"]) {
    if (raw[key] === undefined) continue;
    const s = cfgStateList(raw[key]);
    if (s === null) cfgErr(errors, path + "." + key, "bad_when");
    else out[key] = s;
  }
  for (const key of ["above", "below"]) {
    if (raw[key] === undefined) continue;
    const n = toNumber(raw[key]);
    if (n === null) cfgErr(errors, path + "." + key, "bad_when");
    else out[key] = n;
  }
  if (raw.attribute !== undefined && raw.attribute !== null) {
    if (typeof raw.attribute === "string" && /^[A-Za-z0-9_]{1,64}$/.test(raw.attribute)) out.attribute = raw.attribute;
    else cfgErr(errors, path + ".attribute", "bad_when");
  }
  if (raw.entity !== undefined && raw.entity !== null) {
    if (isEntityId(raw.entity)) out.entity = raw.entity;
    else cfgErr(errors, path + ".entity", "bad_when");
  }
  if (raw.unavailable !== undefined) {
    if (typeof raw.unavailable === "boolean") out.unavailable = raw.unavailable;
    else cfgErr(errors, path + ".unavailable", "bad_when");
  }
  // A rule with an invalid condition is dropped (it must not match everything).
  if (errors.length > before) return null;
  // A condition with only selector keys (attribute/entity) and no comparison
  // would match unconditionally; reject it as bad_when.
  const hasComparison =
    out.state !== undefined ||
    out.state_not !== undefined ||
    out.above !== undefined ||
    out.below !== undefined ||
    out.unavailable !== undefined;
  if (Object.keys(out).length && !hasComparison) {
    cfgErr(errors, path, "bad_when");
    return null;
  }
  return out;
}

function cfgRules(errors, path, raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    cfgErr(errors, path, "bad_list", { field: "state_rules" });
    return [];
  }
  const out = [];
  raw.slice(0, 50).forEach((r, i) => {
    const p = path + "[" + i + "]";
    if (!isPlainObject(r)) return cfgErr(errors, p, "bad_element");
    const when = cfgWhen(errors, p + ".when", r.when);
    if (when === null) return;
    if (typeof r.look !== "string" || LOOKS.indexOf(r.look) < 0) {
      return cfgErr(errors, p + ".look", "bad_look", { look: String(r.look).slice(0, 40) });
    }
    out.push({ when, look: r.look });
  });
  return out;
}

// ---- alarm conditions ----

// alarm_when: one condition or a list; any match = alarm. Empty conditions are
// rejected, they would put the entity in alarm permanently.
function cfgAlarmWhen(errors, path, raw) {
  if (raw === undefined || raw === null) return [];
  const isList = Array.isArray(raw);
  const list = isList ? raw : [raw];
  if (list.length > ALARM_MAX_CONDITIONS) cfgErr(errors, path, "too_many", { max: ALARM_MAX_CONDITIONS });
  const out = [];
  list.slice(0, ALARM_MAX_CONDITIONS).forEach((w, i) => {
    const p = isList ? path + "[" + i + "]" : path;
    if (!isPlainObject(w)) return cfgErr(errors, p, "bad_when");
    const c = cfgWhen(errors, p, w);
    if (c === null) return;
    if (!Object.keys(c).length) return cfgErr(errors, p, "bad_when");
    if (
      c.unavailable === false &&
      c.state === undefined &&
      c.state_not === undefined &&
      c.above === undefined &&
      c.below === undefined
    ) {
      cfgErr(errors, p, "alarm_always_available");
    }
    out.push(c);
  });
  return out;
}

function cfgAlarmCond(errors, path, raw) {
  if (raw.alarm_unavailable !== undefined && typeof raw.alarm_unavailable !== "boolean") {
    cfgErr(errors, path + ".alarm_unavailable", "bad_value", { field: "alarm_unavailable" });
  }
  return {
    alarm_when: cfgAlarmWhen(errors, path + ".alarm_when", raw.alarm_when),
    alarm_unavailable: cfgBool(raw.alarm_unavailable, false)
  };
}

// Symbol alarm: "binary_sensor.x" or { entity, alarm_when, alarm_unavailable }.
function cfgSymbolAlarm(errors, path, raw) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "string") raw = { entity: raw };
  if (!isPlainObject(raw)) {
    cfgErr(errors, path, "bad_value", { field: "alarm" });
    return null;
  }
  const entity = cfgEntity(errors, path + ".entity", "alarm.entity", raw.entity);
  if (!entity) {
    if (raw.entity === undefined || raw.entity === null) cfgErr(errors, path + ".entity", "bad_entity", { field: "alarm.entity" });
    return null;
  }
  return Object.assign({ entity }, cfgAlarmCond(errors, path, raw));
}

// ---- elements ----

// Runs `build(item, path, id)` over a list, handling caps, ids and dropping.
// Normalized element -> its path in the user's raw config ("symbols[3]").
// Kept outside the element so the normalized shape stays unchanged.
const CFG_SOURCE_PATH = new WeakMap();
const CFG_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function cfgList(errors, raw, key, prefix, build) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    cfgErr(errors, key, "bad_list", { field: key });
    return [];
  }
  if (raw.length > CFG_MAX_ELEMENTS) cfgErr(errors, key, "too_many", { max: CFG_MAX_ELEMENTS });
  const items = raw.slice(0, CFG_MAX_ELEMENTS);
  const reserved = new Set();
  for (const item of items) {
    if (isPlainObject(item) && typeof item.id === "string" && CFG_ID_RE.test(item.id)) {
      reserved.add(item.id);
    }
  }
  const used = new Set();
  const out = [];
  let counter = 0;
  const nextId = () => {
    let id;
    do id = prefix + ++counter; while (used.has(id) || reserved.has(id));
    return id;
  };
  items.forEach((item, i) => {
    const path = key + "[" + i + "]";
    if (!isPlainObject(item)) return cfgErr(errors, path, "bad_element");
    let id = typeof item.id === "string" && CFG_ID_RE.test(item.id) ? item.id : null;
    if (id !== null && used.has(id)) {
      cfgErr(errors, path + ".id", "dup_id", { id });
      id = null;
    }
    if (id === null) id = nextId();
    const el = build(item, path, id);
    if (el) {
      used.add(id);
      CFG_SOURCE_PATH.set(el, path);
      out.push(el);
    }
  });
  return out;
}

// Mode mapping of a mode_tile: { mode: state | [states] }. Modes left out do not
// exist on the device. Without a mapping each mode is matched by its own key.
// (The tile itself is never rotated or mirrored: its glyph must stay readable.)
function cfgModes(errors, path, raw) {
  const out = {};
  if (raw === undefined || raw === null) {
    for (const m of SYMBOL_MODES) out[m] = m;
    return out;
  }
  if (!isPlainObject(raw)) {
    cfgErr(errors, path, "bad_value", { field: "modes" });
    return cfgModes(errors, path, null);
  }
  for (const m of SYMBOL_MODES) {
    if (!Object.prototype.hasOwnProperty.call(raw, m) || raw[m] === null || raw[m] === undefined) continue;
    const isList = Array.isArray(raw[m]);
    const given = (isList ? raw[m].slice(0, 50) : [raw[m]]).map(cfgStateList);
    // cfgStateList gives an array for a nested list: not a state either.
    const good = given.filter((s) => typeof s === "string" && s !== "");
    if (!good.length || good.length < given.length) cfgErr(errors, path + "." + m, "bad_value", { field: "modes." + m });
    if (good.length) out[m] = isList ? good : good[0];
  }
  return out;
}

function cfgSymbol(errors, item, path, id) {
  if (typeof item.type !== "string" || !/^[a-z0-9_]{1,64}$/.test(item.type)) {
    cfgErr(errors, path + ".type", "bad_type");
    return null;
  }
  const x = cfgCoord(item.x);
  const y = cfgCoord(item.y);
  if (x === null || y === null) {
    cfgErr(errors, path, "bad_coord");
    return null;
  }
  let rotation = 0;
  if (item.rotation !== undefined && item.rotation !== null) {
    const r = toNumber(item.rotation);
    if (r === null) cfgErr(errors, path + ".rotation", "bad_value", { field: "rotation" });
    else {
      const m = Math.round((((r % 360) + 360) % 360) * 100) / 100;
      rotation = m >= 360 ? 0 : m;
    }
  }
  const entity = cfgEntity(errors, path + ".entity", "entity", item.entity);
  let manual = null;
  if (item.manual !== undefined && item.manual !== null) {
    const me = isPlainObject(item.manual) ? cfgEntity(errors, path + ".manual", "manual.entity", item.manual.entity) : null;
    if (me) manual = { entity: me };
    else if (!isPlainObject(item.manual)) cfgErr(errors, path + ".manual", "bad_value", { field: "manual" });
  }
  let position = null;
  if (item.position !== undefined && item.position !== null) {
    if (isPlainObject(item.position)) {
      const pp = path + ".position";
      let min = cfgNum(errors, pp, "position.min", item.position.min, 0, -1e9, 1e9);
      let max = cfgNum(errors, pp, "position.max", item.position.max, 100, -1e9, 1e9);
      if (min === max) {
        cfgErr(errors, pp, "bad_value", { field: "position" });
        min = 0;
        max = 100;
      }
      position = { attribute: cfgAttr(errors, pp + ".attribute", item.position.attribute), min, max };
    } else {
      cfgErr(errors, path + ".position", "bad_value", { field: "position" });
    }
  }
  const params = isPlainObject(item.params) ? safeClone(item.params) : {};
  let probe = null;
  if (item.probe !== undefined && item.probe !== null) {
    const px = Array.isArray(item.probe) ? cfgCoord(item.probe[0]) : null;
    const py = Array.isArray(item.probe) ? cfgCoord(item.probe[1]) : null;
    if (px !== null && py !== null) probe = [px, py];
    else cfgErr(errors, path + ".probe", "bad_value", { field: "probe" });
  }
  return Object.assign(
    {
      id,
      type: item.type,
      x,
      y,
      rotation,
      scale: cfgNum(errors, path + ".scale", "scale", item.scale, 1, 0.1, 10),
      mirror: cfgBool(item.mirror, false),
      entity,
      name: cfgStr(item.name, 100),
      attribute: cfgAttr(errors, path + ".attribute", item.attribute),
      state_rules: cfgRules(errors, path + ".state_rules", item.state_rules),
      manual,
      position,
      alarm: cfgSymbolAlarm(errors, path + ".alarm", item.alarm),
      probe,
      params
    },
    item.type === "mode_tile" ? { modes: cfgModes(errors, path + ".modes", item.modes), rotation: 0, mirror: false } : null,
    cfgActions(errors, path, item, !!entity, "symbol")
  );
}

function cfgPipe(errors, item, path, id) {
  const pts = [];
  let ok = Array.isArray(item.points);
  if (ok) {
    if (item.points.length > CFG_MAX_POINTS) cfgErr(errors, path + ".points", "too_many", { max: CFG_MAX_POINTS });
    for (const p of item.points.slice(0, CFG_MAX_POINTS)) {
      const px = Array.isArray(p) ? cfgCoord(p[0]) : null;
      const py = Array.isArray(p) ? cfgCoord(p[1]) : null;
      if (px === null || py === null) {
        ok = false;
        break;
      }
      pts.push([px, py]);
    }
  }
  if (!ok || pts.length < 2) {
    cfgErr(errors, path + ".points", "bad_points");
    return null;
  }
  const medium = typeof item.medium === "string" && /^[a-z_]{1,32}$/.test(item.medium) ? item.medium : "generic";
  if (item.medium !== undefined && item.medium !== null && medium === "generic" && item.medium !== "generic") {
    cfgErr(errors, path + ".medium", "bad_value", { field: "medium" });
  }
  return {
    id,
    medium,
    points: pts,
    width: cfgNum(errors, path + ".width", "width", item.width, 6, 1, 40),
    color: cfgColor(errors, path + ".color", item.color),
    flow: cfgEntity(errors, path + ".flow", "flow", item.flow),
    dashed: cfgBool(item.dashed, false)
  };
}

function cfgAnchor(errors, path, v, def) {
  return cfgEnum(errors, path + ".anchor", "anchor", v, ["start", "middle", "end"], def);
}

function cfgSparkline(errors, path, raw) {
  if (raw === undefined || raw === null || raw === false) return null;
  if (raw === true) {
    return { hours: 24, width: 56, height: 16, position: "right", color: null };
  }
  if (!isPlainObject(raw)) {
    cfgErr(errors, path, "bad_value", { field: "sparkline" });
    return null;
  }
  if (raw.enabled === false) return null;
  if (raw.enabled !== undefined && typeof raw.enabled !== "boolean") {
    cfgErr(errors, path + ".enabled", "bad_value", { field: "sparkline.enabled" });
  }
  const numInRange = (key, v, def, min, max) => {
    if (v === undefined || v === null) return def;
    const n = toNumber(v);
    if (n === null || n < min || n > max) {
      cfgErr(errors, path + "." + key, "bad_value", { field: "sparkline." + key });
      return def;
    }
    return n;
  };
  return {
    hours: numInRange("hours", raw.hours, 24, 1, 168),
    width: numInRange("width", raw.width, 56, 20, 300),
    height: numInRange("height", raw.height, 16, 8, 120),
    position: cfgEnum(errors, path + ".position", "sparkline.position", raw.position, ["right", "left", "below", "above"], "right"),
    color: cfgColor(errors, path + ".color", raw.color)
  };
}

function cfgLabel(errors, item, path, id) {
  const x = cfgCoord(item.x);
  const y = cfgCoord(item.y);
  if (x === null || y === null) {
    cfgErr(errors, path, "bad_coord");
    return null;
  }
  const entity = cfgEntity(errors, path + ".entity", "entity", item.entity);
  let precision = null;
  if (item.precision !== undefined && item.precision !== null) {
    const p = toNumber(item.precision);
    if (p === null) cfgErr(errors, path + ".precision", "bad_value", { field: "precision" });
    else precision = clamp(Math.round(p), 0, 6);
  }
  return Object.assign(
    {
      id,
      x,
      y,
      entity,
      attribute: cfgAttr(errors, path + ".attribute", item.attribute),
      precision,
      prefix: cfgStr(item.prefix, 50) || "",
      suffix: cfgStr(item.suffix, 30),
      size: cfgNum(errors, path + ".size", "size", item.size, 14, 4, 200),
      anchor: cfgAnchor(errors, path, item.anchor, "middle"),
      state_rules: cfgRules(errors, path + ".state_rules", item.state_rules),
      sparkline: cfgSparkline(errors, path + ".sparkline", item.sparkline)
    },
    cfgActions(errors, path, item, !!entity, "label")
  );
}

function cfgText(errors, item, path, id) {
  const x = cfgCoord(item.x);
  const y = cfgCoord(item.y);
  if (x === null || y === null) {
    cfgErr(errors, path, "bad_coord");
    return null;
  }
  let text = item.text;
  if (typeof text === "number" && Number.isFinite(text)) text = String(text);
  if (typeof text !== "string") {
    cfgErr(errors, path + ".text", "bad_value", { field: "text" });
    return null;
  }
  return Object.assign(
    {
      id,
      x,
      y,
      text: text.length > 500 ? text.slice(0, 500) : text,
      size: cfgNum(errors, path + ".size", "size", item.size, 16, 4, 200),
      anchor: cfgAnchor(errors, path, item.anchor, "start"),
      weight: cfgEnum(errors, path + ".weight", "weight", item.weight, ["normal", "bold"], "normal")
    },
    cfgActions(errors, path, item, false, "text")
  );
}

function cfgBell(errors, item, path, id) {
  const x = cfgCoord(item.x);
  const y = cfgCoord(item.y);
  if (x === null || y === null) {
    cfgErr(errors, path, "bad_coord");
    return null;
  }
  let raw = item.entities;
  if (raw === undefined && item.entity !== undefined) raw = [item.entity];
  if (!Array.isArray(raw)) {
    cfgErr(errors, path + ".entities", "no_entities");
    return null;
  }
  if (raw.length > ALARM_MAX_ENTITIES) cfgErr(errors, path + ".entities", "too_many", { max: ALARM_MAX_ENTITIES });
  const entities = [];
  raw.slice(0, ALARM_MAX_ENTITIES).forEach((e, i) => {
    const v = cfgEntity(errors, path + ".entities[" + i + "]", "entities", e === undefined ? null : e);
    if (v && entities.indexOf(v) < 0) entities.push(v);
  });
  if (!entities.length) {
    cfgErr(errors, path + ".entities", "no_entities");
    return null;
  }
  return Object.assign(
    {
      id,
      x,
      y,
      name: cfgStr(item.name, 100),
      entities,
      scale: cfgNum(errors, path + ".scale", "scale", item.scale, 1, 0.3, 5)
    },
    cfgAlarmCond(errors, path, item),
    cfgActions(errors, path, item, false, "bell")
  );
}

// Schema migration registry: maps version N -> function(doc) returning version N+1.
// Schema 1 is frozen for 1.x; future breaking schema versions register a step here.
const CFG_MIGRATIONS = Object.create(null);

function migrateConfig(raw, migrations) {
  if (!isPlainObject(raw)) return raw;
  const reg = migrations || CFG_MIGRATIONS;
  const rawVer = raw.schema === undefined || raw.schema === null ? 1 : toNumber(raw.schema);
  if (rawVer === null || rawVer < 0) return raw;
  let ver = Math.floor(rawVer);
  if (typeof reg[ver] !== "function") return raw;
  let cur = safeClone(raw, 16);
  let steps = 0;
  while (typeof reg[ver] === "function" && steps < 20) {
    const next = reg[ver](cur);
    if (!isPlainObject(next)) break;
    cur = safeClone(next, 16);
    const nextVer = toNumber(cur.schema);
    ver = nextVer !== null && nextVer > ver ? Math.floor(nextVer) : ver + 1;
    cur.schema = ver;
    steps++;
  }
  return cur;
}

function defaultConfig() {
  return {
    schema: SCHEMA_VERSION,
    title: null,
    canvas: { width: 800, height: 450, background: "none", grid: 10 },
    options: { animations: true, show_unavailable: true, action_handler: "auto", alarm_blink: true, alarm_summary: false, symbol_style: "flat" },
    pipes: [],
    symbols: [],
    labels: [],
    texts: [],
    bells: [],
    customDefs: Object.create(null)
  };
}

function normalizeConfig(raw) {
  const errors = [];
  try {
    if (!isPlainObject(raw)) {
      cfgErr(errors, "", "not_object");
      return { config: defaultConfig(), errors, fatal: true };
    }
    const src = migrateConfig(raw);
    const cfg = defaultConfig();
    if (src.schema !== undefined && src.schema !== null) {
      const s = toNumber(src.schema);
      if (s === null || s < 1) cfgErr(errors, "schema", "bad_value", { field: "schema" });
      else if (s > SCHEMA_VERSION) cfgErr(errors, "schema", "unsupported_schema", { schema: s });
    }
    cfg.title = cfgStr(src.title, 200);
    const cv = isPlainObject(src.canvas) ? src.canvas : {};
    if (src.canvas !== undefined && src.canvas !== null && !isPlainObject(src.canvas)) {
      cfgErr(errors, "canvas", "bad_value", { field: "canvas" });
    }
    cfg.canvas.width = cfgNum(errors, "canvas.width", "canvas.width", cv.width, 800, 10, 10000);
    cfg.canvas.height = cfgNum(errors, "canvas.height", "canvas.height", cv.height, 450, 10, 10000);
    cfg.canvas.background = cfgEnum(errors, "canvas.background", "canvas.background", cv.background, ["none", "card"], "none");
    // Editor grid step (M3); the card itself does not draw the grid.
    cfg.canvas.grid = cfgNum(errors, "canvas.grid", "canvas.grid", cv.grid, 10, 1, 200);
    const op = isPlainObject(src.options) ? src.options : {};
    if (src.options !== undefined && src.options !== null && !isPlainObject(src.options)) {
      cfgErr(errors, "options", "bad_value", { field: "options" });
    }
    for (const k of ["animations", "show_unavailable", "alarm_blink", "alarm_summary"]) {
      if (op[k] !== undefined && typeof op[k] !== "boolean") cfgErr(errors, "options." + k, "bad_value", { field: k });
      cfg.options[k] = cfgBool(op[k], cfg.options[k]);
    }
    cfg.options.action_handler = cfgEnum(errors, "options.action_handler", "action_handler", op.action_handler, ["auto", "hass", "internal"], "auto");
    cfg.options.symbol_style = cfgEnum(errors, "options.symbol_style", "symbol_style", op.symbol_style, ["flat", "modern", "illustrated"], "flat");

    cfg.pipes = cfgList(errors, src.pipes, "pipes", "p", (it, p, id) => cfgPipe(errors, it, p, id));
    cfg.symbols = cfgList(errors, src.symbols, "symbols", "s", (it, p, id) => cfgSymbol(errors, it, p, id));
    cfg.labels = cfgList(errors, src.labels, "labels", "l", (it, p, id) => cfgLabel(errors, it, p, id));
    cfg.texts = cfgList(errors, src.texts, "texts", "t", (it, p, id) => cfgText(errors, it, p, id));
    cfg.bells = cfgList(errors, src.bells, "bells", "b", (it, p, id) => cfgBell(errors, it, p, id));
    cfg.customDefs = normalizeCustomSymbols(errors, src.custom_symbols);
    return { config: cfg, errors };
  } catch (e) {
    return { config: defaultConfig(), errors: [{ path: "", code: "internal" }], fatal: true };
  }
}
