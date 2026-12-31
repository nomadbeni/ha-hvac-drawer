// Small shared helpers (pure, no DOM).

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(v) {
  if (v === null || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

// Deep copy of JSON-like data. Drops forbidden keys, functions, symbols and
// non-finite numbers; caps depth, array length, key count and string length
// (lossless: only the depth, see safeCopy).
function safeClone(v, depth = 8, lossless = false) {
  if (v === null) return null;
  const type = typeof v;
  if (type === "string") return !lossless && v.length > 5000 ? v.slice(0, 5000) : v;
  if (type === "boolean") return v;
  if (type === "number") return Number.isFinite(v) ? v : undefined;
  if (type !== "object" || depth <= 0) return undefined;
  if (Array.isArray(v)) {
    const out = [];
    const n = lossless ? v.length : Math.min(v.length, 1000);
    for (let i = 0; i < n; i++) {
      const c = safeClone(v[i], depth - 1, lossless);
      if (c !== undefined) out.push(c);
    }
    return out;
  }
  if (!isPlainObject(v)) return undefined;
  const out = {};
  let count = 0;
  for (const key of Object.keys(v)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (++count > 200 && !lossless) break;
    const c = safeClone(v[key], depth - 1, lossless);
    if (c !== undefined) out[key] = c;
  }
  return out;
}

// For the editor, export and import: the user's own configuration must never be
// cut silently (a custom SVG may be 32 KB); the validator reports what is too big.
function safeCopy(v, depth) {
  return safeClone(v, depth, true);
}

function isEntityId(s) {
  return typeof s === "string" && s.length <= 255 && /^[a-z_]+\.[a-z0-9_]+$/.test(s);
}

// Finite number or null. Accepts numeric strings, rejects "", NaN, Infinity.
function toNumber(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const s = v.trim();
    if (s === "" || s.length > 40) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

// Domain-aware toggle service resolution for the internal action handler,
// mirroring Home Assistant's frontend toggleEntity (STATES_OFF: off/closed/locked).
// Returns null when stateObj is missing (matching HA frontend: no service call).
function resolveToggleService(entityId, stateObj) {
  const id = typeof entityId === "string" ? entityId : "";
  const dot = id.indexOf(".");
  const domain = dot > 0 ? id.slice(0, dot) : "";
  if (!domain || !stateObj || typeof stateObj.state !== "string") return null;
  const state = stateObj.state;
  const turnOn = state === "off" || state === "closed" || state === "locked";
  switch (domain) {
    case "lock":
      return { domain: "lock", service: turnOn ? "unlock" : "lock" };
    case "cover":
      return { domain: "cover", service: turnOn ? "open_cover" : "close_cover" };
    case "valve":
      return { domain: "valve", service: turnOn ? "open_valve" : "close_valve" };
    case "climate":
      return { domain: "climate", service: turnOn ? "turn_on" : "turn_off" };
    case "water_heater":
      return { domain: "water_heater", service: turnOn ? "turn_on" : "turn_off" };
    case "humidifier":
      return { domain: "humidifier", service: turnOn ? "turn_on" : "turn_off" };
    case "media_player":
      return { domain: "media_player", service: turnOn ? "turn_on" : "turn_off" };
    default:
      return { domain: "homeassistant", service: "toggle" };
  }
}
