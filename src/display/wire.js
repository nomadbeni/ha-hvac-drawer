// Display export, part 1 (pure): what the `hvac_drawer` integration computes from
// a published description. The card uses it for the preview; tools/display_vectors.mjs
// turns it into the shared test vectors. Contract: docs/DISPLAY.md.

const DISPLAY_FMT = 3;
const DISPLAY_FMT_TINTED = 2;
const DISPLAY_CHUNK = 48;
const DISPLAY_TEXT_BYTES = 12;
const DISPLAY_NAME_BYTES = 24;
const DISPLAY_MAX_ALARM_NAMES = 12;
const DISPLAY_MAX_BYTES = 2400;
const DISPLAY_LOOK_CHARS = {
  running: "r", stopped: "x", fault: "f", warning: "w", manual: "m", unavailable: "u", heating: "h",
  cooling: "c", defrost: "d", idle: "i", off: "0", open: "o", closed: "z",
};

const DISPLAY_TAP_KINDS = ["toggle", "select", "number"];

// Tap area kinds the integration accepts (docs/DISPLAY.md, hvac_drawer/info `tap_kinds`). An integration
// without the list predates it: fmt 3 ones know toggle and select (#52), older ones only toggle.
function displayTapKinds(info, fmt) {
  if (info && Array.isArray(info.tap_kinds)) return info.tap_kinds.filter((k) => typeof k === "string");
  return fmt >= DISPLAY_FMT ? ["toggle", "select"] : ["toggle"];
}

function displayLookChar(look) {
  return look && Object.prototype.hasOwnProperty.call(DISPLAY_LOOK_CHARS, look) ? DISPLAY_LOOK_CHARS[look] : "-";
}

// Plain decimal numbers get the chosen decimal sign; every other text is untouched.
function displayDecimal(text, decimal) {
  return decimal === "," && /^-?\d+\.\d+$/.test(text) ? text.replace(".", ",") : text;
}

// Same text rules as the card (formatLabelWith), without the frontend's own state
// formatter and without thousands separators.
function displayText(slot, stateObj, decimal) {
  const unitOf = () => {
    if (typeof slot.suffix === "string") return slot.suffix;
    const a = stateObj.attributes;
    return a && typeof a === "object" ? a.unit_of_measurement : "";
  };
  return formatLabelWith(
    slot,
    stateObj,
    (raw, precision) => formatNumber(raw, precision, decimal === "," ? "de-DE" : "en-US", false),
    () => {
      const unit = unitOf();
      return displayDecimal(String(stateObj.state), decimal) + (unit ? " " + unit : "");
    },
    (attr, raw) => (raw === undefined || raw === null ? null : displayDecimal(formatPlain(raw), decimal))
  );
}

// { text, state } of one slot: the full text and the state character.
function displayEval(slot, states, decimal) {
  const st = states || {};
  if (slot.k === "V") {
    const view = computeLabelView({ entity: slot.entity, attribute: slot.attribute, state_rules: slot.rules }, st);
    return { text: displayText(slot, view.stateObj, decimal), state: displayLookChar(view.look) };
  }
  if (slot.k === "M") {
    const sym = { entity: slot.entity, state_rules: slot.rules, manual: slot.manual, alarm: slot.alarm };
    const view = computeSymbolView(sym, st, null);
    // Precedence: alarm > unavailable > manual > rule > default look.
    const look = view.alarm === "none" && !view.unavailable && view.manual ? "manual" : view.look;
    return { text: "", state: displayLookChar(look) };
  }
  if (slot.k === "P") {
    const view = computeSymbolView({ entity: slot.entity, position: slot.position }, st, null);
    return { text: view.position === null ? "" : String(Math.round(view.position * 100)), state: view.unavailable ? "u" : "-" };
  }
  if (slot.k === "F") {
    const view = computePipeView({ flow: slot.entity }, st);
    return { text: "", state: view.unavailable ? "u" : view.flowing ? "r" : "x" };
  }
  if (slot.k === "A") {
    const view = computeBellView(slot, st, null);
    return { text: String(view.count), state: view.count ? "f" : "-" };
  }
  return { text: "", state: "-" };
}

// State character that colours the body of a symbol ("M" slot): like on the card, manual
// operation is only a sign and does not colour it.
function displayBody(slot, states) {
  return displayEval(Object.assign({}, slot, { manual: undefined }), states, ".").state;
}

// One colour channel of a tinted picture point: `dark` = the point with a black state
// colour, `level` = how much of the state colour shows there.
function displayTint(dark, level, color) {
  return Math.min(255, dark + Math.floor((level * color) / 255));
}

function displayUtf8Len(ch) {
  const c = ch.codePointAt(0);
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
}

function displayBytes(text) {
  let n = 0;
  for (const ch of String(text)) n += displayUtf8Len(ch);
  return n;
}

// Text as sent: "|" and control characters become spaces; above 12 bytes whole
// characters are kept up to 9 bytes and "…" (3 bytes) follows.
function displayWireText(text) {
  const clean = String(text).replace(/[|\u0000-\u001f\u007f-\u009f]/g, " ");
  if (displayBytes(clean) <= DISPLAY_TEXT_BYTES) return clean;
  let out = "";
  let n = 3;
  for (const ch of clean) {
    n += displayUtf8Len(ch);
    if (n > DISPLAY_TEXT_BYTES) break;
    out += ch;
  }
  return out + "…";
}

// Pieces of at most 48 bytes, never splitting a character. Empty text: no piece.
function displayChunks(text) {
  const out = [];
  let cur = "";
  let n = 0;
  for (const ch of text) {
    const b = displayUtf8Len(ch);
    if (n + b > DISPLAY_CHUNK) {
      out.push(cur);
      cur = "";
      n = 0;
    }
    cur += ch;
    n += b;
  }
  if (cur) out.push(cur);
  return out;
}

function displayNN(v) {
  const s = Math.round(v).toString(36);
  return s.length < 2 ? "0" + s : s;
}

function displayCleanName(text, maxBytes, isAlarm) {
  const limit = maxBytes || DISPLAY_NAME_BYTES;
  const re = isAlarm ? /[|;\u0000-\u001f\u007f-\u009f]/g : /[|\u0000-\u001f\u007f-\u009f]/g;
  const clean = String(text || "").replace(re, " ").trim();
  if (displayBytes(clean) <= limit) return clean;
  let out = "";
  let n = 0;
  for (const ch of clean) {
    const b = displayUtf8Len(ch);
    if (n + b > limit) break;
    out += ch;
    n += b;
  }
  return out.trimEnd();
}

function displayPackD(width, height, slots, taps, fmt) {
  const isV3 = fmt >= DISPLAY_FMT;
  let d = (isV3 ? "2" : "1") + displayNN(width) + displayNN(height);
  for (const s of slots) {
    d += s.k + displayNN(s.x) + displayNN(s.y);
    if (s.k === "V") d += displayNN(s.w) + s.size + s.align + (isV3 ? (s.trend ? "1" : "0") : "");
    else if (s.k === "P") d += displayNN(s.w);
    else if (s.k === "F") d += s.dir;
  }
  for (const t of taps || []) d += "T" + displayNN(t.x) + displayNN(t.y) + displayNN(t.w) + displayNN(t.h) + (t.kind === "number" ? "3" : t.kind === "select" ? "2" : t.confirm ? "1" : "0");
  return displayChunks(d);
}

function displayPackV(texts) {
  return displayChunks(texts.map(displayWireText).join("|"));
}

function displayPackS(states) {
  return displayChunks(states.join(""));
}

function displayPackT(trends) {
  return displayChunks(trends.join(""));
}

function displayPackTN(names) {
  return displayChunks(names.map((n) => displayCleanName(n, DISPLAY_NAME_BYTES, false)).join("|"));
}

function displayPackAN(groups) {
  return displayChunks(groups.map((g) => (g || []).slice(0, DISPLAY_MAX_ALARM_NAMES).map((n) => displayCleanName(n, DISPLAY_NAME_BYTES, true)).join("|")).join(";"));
}

function displayPackA(activeGroups) {
  return displayChunks(activeGroups.join("|"));
}

// Estimated size of the attributes in the worst case (every value 12 bytes).
// The integration has the final word; the card only warns with this number.
function displayWorstBytes(width, height, slots, taps, tinted, fmt) {
  const effFmt = fmt === undefined ? DISPLAY_FMT_TINTED : fmt;
  const worst = slots.map((s) => (s.k === "V" ? "x".repeat(DISPLAY_TEXT_BYTES) : s.k === "P" || s.k === "A" ? "100" : ""));
  const obj = Object.assign(tinted ? { p: "00000000" } : {}, {
    fmt: effFmt,
    rev: "00000000",
    n: slots.length,
    alt: "x".repeat(DISPLAY_CHUNK),
    d: displayPackD(width, height, slots, taps, effFmt),
    v: displayPackV(worst),
    s: displayPackS(slots.map(() => "x")),
  });
  if (effFmt >= DISPLAY_FMT) {
    if (slots.some((s) => s.k === "V" && s.trend)) obj.t = displayPackT(slots.map((s) => (s.k === "V" && s.trend ? "+" : ".")));
    if ((taps || []).some((t) => t.name)) obj.tn = displayPackTN((taps || []).map((t) => t.name || ""));
    const bells = slots.filter((s) => s.k === "A");
    if (bells.some((b) => Array.isArray(b.names) && b.names.length)) {
      const groups = bells.map((b) => (b.names || []).slice(0, DISPLAY_MAX_ALARM_NAMES));
      obj.an = displayPackAN(groups);
      obj.a = displayPackA(groups.map((g) => g.map((_, i) => i.toString(36)).join("")));
    }
  }
  return displayBytes(JSON.stringify(obj));
}
