// State -> appearance rules (pure functions, no DOM).

const LOOKS = [
  "running", "stopped", "fault", "warning", "manual", "unavailable",
  "open", "closed", "heating", "cooling", "defrost", "idle", "off"
];

// Operating modes of the "mode_tile" symbol, in matching order. A mode the
// device does not have is simply left out of the symbol's "modes" mapping.
const SYMBOL_MODES = ["manual_off", "manual_on", "auto", "delayed", "protected"];

const RULE_PROBLEM_CLASSES = ["problem", "safety", "smoke", "gas", "moisture", "heat"];
const RULE_POSITION_TYPES = ["valve_2way_motor", "valve_3way_mix", "valve_4way", "valve_butterfly", "damper", "damper_motor", "vav_box"];

function ruleState(states, entityId) {
  if (!states || typeof entityId !== "string") return undefined;
  const s = states[entityId];
  return s && typeof s === "object" ? s : undefined;
}

function ruleDomain(entityId) {
  return typeof entityId === "string" ? entityId.split(".")[0] : "";
}

function isUnavailable(stateObj) {
  return !stateObj || typeof stateObj !== "object" || stateObj.state === "unavailable" || stateObj.state === "unknown";
}

function ruleList(v) {
  return Array.isArray(v) ? v : [v];
}

// The texts a value equals: a real boolean has two names ("true"/"on", "false"/"off").
function ruleTexts(value) {
  if (value === true) return ["true", "on"];
  if (value === false) return ["false", "off"];
  return [String(value)];
}

function matchWhen(when, entityId, states) {
  if (!when || typeof when !== "object") return true;
  const entity = typeof when.entity === "string" ? when.entity : entityId;
  const stateObj = ruleState(states, entity);
  if (when.unavailable !== undefined && isUnavailable(stateObj) !== !!when.unavailable) return false;
  const needsValue =
    when.state !== undefined || when.state_not !== undefined || when.above !== undefined || when.below !== undefined;
  if (!needsValue) return true;
  if (!stateObj) return false;
  const value = when.attribute
    ? stateObj.attributes && typeof stateObj.attributes === "object"
      ? stateObj.attributes[when.attribute]
      : undefined
    : stateObj.state;
  if (value === undefined || value === null) return false;
  const texts = ruleTexts(value);
  const listed = (list) => ruleList(list).some((s) => texts.indexOf(String(s)) >= 0);
  if (when.state !== undefined && !listed(when.state)) return false;
  if (when.state_not !== undefined && listed(when.state_not)) return false;
  if (when.above !== undefined || when.below !== undefined) {
    const n = toNumber(value);
    if (n === null) return false;
    if (when.above !== undefined && !(n > when.above)) return false;
    if (when.below !== undefined && !(n < when.below)) return false;
  }
  return true;
}

function resolveLook(rules, entityId, states) {
  if (!Array.isArray(rules)) return null;
  for (const r of rules) {
    if (r && matchWhen(r.when, entityId, states)) return r.look;
  }
  return null;
}

function defaultLook(stateObj, entityId) {
  if (isUnavailable(stateObj)) return "unavailable";
  const domain = ruleDomain(stateObj.entity_id || entityId);
  const attrs = stateObj.attributes && typeof stateObj.attributes === "object" ? stateObj.attributes : {};
  const st = stateObj.state;
  switch (domain) {
    case "switch":
    case "input_boolean":
    case "fan":
    case "light":
      return st === "on" ? "running" : st === "off" ? "stopped" : null;
    case "binary_sensor":
      if (RULE_PROBLEM_CLASSES.indexOf(attrs.device_class) >= 0) return st === "on" ? "fault" : null;
      return st === "on" ? "running" : st === "off" ? "stopped" : null;
    case "valve":
    case "cover":
      if (st === "open" || st === "opening") return "open";
      if (st === "closed" || st === "closing") return "closed";
      return null;
    case "climate": {
      const a = attrs.hvac_action;
      if (a === "heating" || a === "cooling" || a === "idle" || a === "off") return a;
      if (a === "defrosting") return "defrost";
      return st === "off" ? "off" : null;
    }
    case "water_heater":
      return st === "off" ? "off" : "idle";
    default:
      return null;
  }
}

// Mode of a mode_tile: a SYMBOL_MODES key, "unknown" (the entity has a value that
// no configured mode covers; never guessed) or null (no entity or no value).
function resolveMode(sym, stateObj) {
  if (isUnavailable(stateObj)) return null;
  const raw = sym.attribute ? (stateObj.attributes ? stateObj.attributes[sym.attribute] : undefined) : stateObj.state;
  if (raw === undefined || raw === null) return "unknown";
  const texts = ruleTexts(raw);
  const modes = sym.modes || {};
  for (const m of SYMBOL_MODES) {
    if (Object.prototype.hasOwnProperty.call(modes, m) && ruleList(modes[m]).some((s) => texts.indexOf(String(s)) >= 0)) return m;
  }
  return "unknown";
}

function computeSymbolView(sym, states, acks) {
  const entity = sym && sym.entity ? sym.entity : null;
  const stateObj = entity ? ruleState(states, entity) : undefined;
  const missing = !!entity && !stateObj;
  const unavailable = entity ? isUnavailable(stateObj) : false;
  // The symbol's own alarm wins over every other look (computeSymbolAlarm: src/alarms.js).
  const alarm = computeSymbolAlarm(sym, states, acks);
  const isMode = !!sym && sym.type === "mode_tile";
  let look = null;
  if (alarm !== "none") look = "fault";
  else if (unavailable) look = "unavailable";
  else look = resolveLook(sym && sym.state_rules, entity, states) || (stateObj && !isMode ? defaultLook(stateObj, entity) : null);
  const manualObj = sym && sym.manual && sym.manual.entity ? ruleState(states, sym.manual.entity) : undefined;
  const manual = !!manualObj && manualObj.state === "on";
  let position = null;
  const cfg = sym && sym.position ? sym.position : sym && RULE_POSITION_TYPES.indexOf(sym.type) >= 0 ? { attribute: null, min: 0, max: 100 } : null;
  if (cfg && stateObj && !unavailable) {
    const attr = cfg.attribute || (ruleDomain(entity) === "valve" || ruleDomain(entity) === "cover" ? "current_position" : null);
    const raw = attr ? (stateObj.attributes ? stateObj.attributes[attr] : undefined) : stateObj.state;
    const n = toNumber(raw);
    const min = toNumber(cfg.min) === null ? 0 : cfg.min;
    const max = toNumber(cfg.max) === null ? 100 : cfg.max;
    if (n !== null && max !== min) position = clamp((n - min) / (max - min), 0, 1);
  }
  const view = { look, unavailable, missing, manual, position, alarm, state: stateObj ? String(stateObj.state) : null };
  if (isMode) view.mode = resolveMode(sym, stateObj);
  return view;
}

function labelRawValue(label, stateObj) {
  if (!stateObj || isUnavailable(stateObj)) return null;
  const v = label && label.attribute
    ? stateObj.attributes && typeof stateObj.attributes === "object"
      ? stateObj.attributes[label.attribute]
      : undefined
    : stateObj.state;
  return v === undefined ? null : v;
}

function computeLabelView(label, states) {
  const entity = label && label.entity ? label.entity : null;
  const stateObj = entity ? ruleState(states, entity) : undefined;
  const missing = !!entity && !stateObj;
  const unavailable = entity ? isUnavailable(stateObj) : false;
  const look = unavailable ? "unavailable" : resolveLook(label && label.state_rules, entity, states);
  const raw = labelRawValue(label, stateObj);
  return { look, unavailable, missing, raw, stateObj: stateObj || null };
}

// States that mean "medium is flowing": switch/binary_sensor/fan "on", valve "open"/"opening".
const PIPE_FLOW_STATES = ["on", "open", "opening"];

function computePipeView(pipe, states) {
  const entity = pipe && pipe.flow ? pipe.flow : null;
  if (!entity) return { flowing: false, unavailable: false };
  const stateObj = ruleState(states, entity);
  if (isUnavailable(stateObj)) return { flowing: false, unavailable: true };
  const n = toNumber(stateObj.state);
  const st = stateObj.state;
  const flowing = PIPE_FLOW_STATES.indexOf(st) >= 0 || (n !== null && n > 0);
  return { flowing, unavailable: false };
}

function trackedEntities(config) {
  const map = new Map();
  const add = (entityId, elId) => {
    if (typeof entityId !== "string" || !entityId) return;
    let list = map.get(entityId);
    if (!list) map.set(entityId, (list = []));
    if (list.indexOf(elId) < 0) list.push(elId);
  };
  const addRules = (rules, elId) => {
    for (const r of Array.isArray(rules) ? rules : []) {
      if (r && r.when) add(r.when.entity, elId);
    }
  };
  if (!config || typeof config !== "object") return map;
  for (const s of config.symbols || []) {
    add(s.entity, s.id);
    if (s.manual) add(s.manual.entity, s.id);
    addRules(s.state_rules, s.id);
    if (s.alarm) {
      add(s.alarm.entity, s.id);
      addRules((s.alarm.alarm_when || []).map((w) => ({ when: w })), s.id);
    }
  }
  for (const b of config.bells || []) {
    for (const e of b.entities || []) add(e, b.id);
    addRules((b.alarm_when || []).map((w) => ({ when: w })), b.id);
  }
  for (const l of config.labels || []) {
    add(l.entity, l.id);
    addRules(l.state_rules, l.id);
  }
  for (const p of config.pipes || []) add(p.flow, p.id);
  return map;
}
