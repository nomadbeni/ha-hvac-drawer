// Display export, part 3 (pure): checks shown in the "Send to display" panel before
// sending. (1) Will a value fit its box on the display? (2) What changes against the
// drawing sent earlier under the same slug? Nothing here talks to Home Assistant.
// Contract: docs/DISPLAY.md (it is only read, never changed here).

// ---- value width on the display ----

// Estimated advance widths in em of the display's text font, by character class.
// Assumption: Tessera draws the values with Roboto (regular for the small and the
// medium size, medium weight for the large one), in the contract's sizes (14, 18,
// 24 px, DISPLAY_FONT). The table rounds Roboto's advances up by roughly 3-10 %, so the
// estimate errs on the wide side; kerning is ignored. The real font, its size on a
// given screen and the final measurement are the plugin's: it steps a value that is
// too wide down to a smaller size, and one that fits in none runs over its box.
const DISPLAY_EM = { digit: 0.58, narrow: 0.27, space: 0.26, slim: 0.36, minus: 0.3, degree: 0.39, wide: 0.92, upper: 0.7, lower: 0.56, other: 0.62 };
// The large size uses the medium weight, which is a little wider.
const DISPLAY_EM_BOLD = [1, 1, 1.02];

function displayCharEm(ch) {
  // An accented Latin letter (Á, ő, Ű) is as wide as its base letter in Roboto.
  if (ch > "\u007f") {
    const base = ch.normalize("NFD")[0];
    if (base !== ch && /[A-Za-z]/.test(base)) return displayCharEm(base);
  }
  if (ch === "\u2026") return DISPLAY_EM.wide;
  if (/[0-9]/.test(ch)) return DISPLAY_EM.digit;
  if (ch === " " || ch === "\u00a0" || ch === "\u202f") return DISPLAY_EM.space;
  if (/[.,:;'|!iIjl]/.test(ch)) return DISPLAY_EM.narrow;
  if (ch === "-" || ch === "\u2212") return DISPLAY_EM.minus;
  if (/[()\[\]/frt]/.test(ch)) return DISPLAY_EM.slim;
  if (ch === "°") return DISPLAY_EM.degree;
  if (/[mwMW%@]/.test(ch)) return DISPLAY_EM.wide;
  if (/[A-Z]/.test(ch)) return DISPLAY_EM.upper;
  if (/[a-z]/.test(ch)) return DISPLAY_EM.lower;
  // Any other capital (Greek, Cyrillic) is counted as wide as a Latin one.
  if (/\p{Lu}/u.test(ch)) return DISPLAY_EM.upper;
  return DISPLAY_EM.other;
}

// Estimated width in pixels of a text in one of the three display sizes (0, 1, 2).
function displayTextWidth(text, size) {
  const s = size === 1 || size === 2 ? size : 0;
  let em = 0;
  for (const ch of String(text)) em += displayCharEm(ch);
  return Math.ceil(em * DISPLAY_FONT[s] * DISPLAY_EM_BOLD[s]);
}

// Texts a value slot may show: today's one and a reasonable worst case of the same
// kind (sign and at least two digits for numbers, every listed option for texts).
// The same cases as the room the layout keeps free (dspReserve), as sent (12 bytes).
function displayValueSamples(slot, states, decimal) {
  const obj = ruleState(states, slot.entity);
  const out = [];
  if (isUnavailable(obj)) {
    const p = slot.precision === undefined ? 1 : slot.precision;
    const unit = typeof slot.suffix === "string" ? slot.suffix : (obj && obj.attributes && obj.attributes.unit_of_measurement) || "°C";
    out.push("-88" + (p ? decimal + "8".repeat(p) : "") + (unit ? " " + unit : ""));
  } else {
    const text = displayText(slot, obj, decimal);
    out.push(text);
    const num = /^(-?)(\d+)(.*)$/.exec(text);
    if (num) out.push((num[1] || (/°/.test(num[3]) ? "-" : "")) + "8".repeat(Math.max(2, num[2].length)) + num[3].replace(/\d/g, "8"));
    else {
      const options = !slot.attribute && obj.attributes && Array.isArray(obj.attributes.options) ? obj.attributes.options : [];
      for (const o of options.slice(0, 50)) out.push(String(o));
    }
  }
  return out.map(displayWireText);
}

// How a value slot fits on the display: { fit: "ok" | "shrink" | "over", text, need,
// room, size }. "shrink": the plugin will show it in the smaller `size`; "over": it does
// not fit even in the smallest one and runs over its box by `need - room` pixels.
// The worst of the samples counts; a slot with state rules keeps room for its mark.
function displayValueFit(slot, states, decimal) {
  const room = (toNumber(slot.w) || 0) - (slot.rules ? DISPLAY_LEAD : 0);
  const top = slot.size === 1 || slot.size === 2 ? slot.size : 0;
  let worst = null;
  for (const text of displayValueSamples(slot, states, decimal === "," ? "," : ".")) {
    let size = top;
    while (size > 0 && displayTextWidth(text, size) > room) size--;
    const need = displayTextWidth(text, size);
    const fit = need > room ? "over" : size < top ? "shrink" : "ok";
    const rank = (r) => (r.fit === "over" ? 2e6 + r.need - r.room : r.fit === "shrink" ? 1e6 - r.size * 1e3 + r.need : r.need);
    const r = { fit, text, need, room, size };
    if (!worst || rank(r) > rank(worst)) worst = r;
  }
  return worst || { fit: "ok", text: "", need: 0, room, size: top };
}

// Warnings for the panel, in the shape of the compile warnings: `value_over` and
// `value_shrink`, each with the ids of the elements and the first case as an example.
function displayValueWarnings(plan, states) {
  const groups = { over: [], shrink: [] };
  plan.slots.forEach((slot, i) => {
    if (slot.k !== "V") return;
    const r = displayValueFit(slot, states, plan.decimal);
    if (r.fit !== "ok") groups[r.fit].push(Object.assign({ id: plan.slotIds ? plan.slotIds[i] : "-" }, r));
  });
  const out = [];
  for (const fit of ["over", "shrink"]) {
    const list = groups[fit];
    if (!list.length) continue;
    const ex = list[0];
    out.push({ code: "value_" + fit, count: list.length, ids: list.map((x) => x.id).slice(0, 20), text: ex.text, need: ex.need, room: Math.max(0, ex.room), px: DISPLAY_FONT[ex.size] });
  }
  return out;
}

// ---- difference to the drawing sent earlier ----

const DISPLAY_KINDS = ["V", "M", "P", "F", "A", "T"];
// Length of each record of `d`: the letter and its fields (v1: fmt 1/2, v2: fmt 3 with V trend flag).
const DISPLAY_RECORD = { V: 9, M: 5, P: 7, F: 6, A: 5, T: 10 };
const DISPLAY_RECORD_V2 = { V: 10, M: 5, P: 7, F: 6, A: 5, T: 10 };

function displayBase36(s) {
  return /^[0-9a-z]{2}$/.test(s) ? parseInt(s, 36) : NaN;
}

// Reads the `d` attribute of a published drawing (a list of pieces, docs/DISPLAY.md 5):
// { ver, width, height, counts: {V, M, P, F, A, T}, d } or null when it is not readable.
function displayReadD(d) {
  const text = Array.isArray(d) && d.every((x) => typeof x === "string") ? d.join("") : typeof d === "string" ? d : null;
  if (!text || text.length > 20000 || (text[0] !== "1" && text[0] !== "2")) return null;
  const ver = text[0] === "2" ? 2 : 1;
  const rec = ver === 2 ? DISPLAY_RECORD_V2 : DISPLAY_RECORD;
  const width = displayBase36(text.slice(1, 3));
  const height = displayBase36(text.slice(3, 5));
  if (!(width > 0) || !(height > 0)) return null;
  const counts = { V: 0, M: 0, P: 0, F: 0, A: 0, T: 0 };
  let i = 5;
  while (i < text.length) {
    const k = text[i];
    if (!Object.prototype.hasOwnProperty.call(rec, k) || i + rec[k] > text.length) return null;
    if (ver === 2 && k === "V" && text[i + 9] !== "0" && text[i + 9] !== "1") return null;
    counts[k]++;
    i += rec[k];
  }
  return { ver, width, height, counts, d: text };
}

// Counts of a compiled plan, in the same shape.
function displayPlanCounts(plan) {
  const counts = { V: 0, M: 0, P: 0, F: 0, A: 0, T: plan.taps.length };
  for (const s of plan.slots) if (Object.prototype.hasOwnProperty.call(counts, s.k)) counts[s.k]++;
  return counts;
}

// What changes when `plan` replaces the drawing `old` (an entry of hvac_drawer/info) whose
// main image entity has the attributes `attrs`. Only what the integration shows can be
// compared: the size, the name, the number of elements per kind and their places. Which
// entity, rule or picture changed is not visible from outside.
// { name: [from, to] | null, size: [[w, h], [w, h]] | null, counts: [{k, n}] | null,
//   layout: "same" | "moved" | null }; null fields: no change or nothing to compare.
function displayDiff(old, attrs, plan, name) {
  const o = old && typeof old === "object" ? old : {};
  const read = displayReadD(attrs && typeof attrs === "object" ? attrs.d : null);
  const ow = read ? read.width : toNumber(o.width);
  const oh = read ? read.height : toNumber(o.height);
  const out = { name: null, size: null, counts: null, layout: null };
  const oldName = typeof o.name === "string" ? o.name : "";
  if (oldName && name && oldName !== name) out.name = [oldName.slice(0, 60), String(name).slice(0, 60)];
  if (ow !== null && oh !== null && (ow !== plan.width || oh !== plan.height)) out.size = [[ow, oh], [plan.width, plan.height]];
  if (!read) return out;
  const now = displayPlanCounts(plan);
  out.counts = DISPLAY_KINDS.map((k) => ({ k, n: now[k] - read.counts[k] })).filter((c) => c.n);
  out.layout = displayPackD(plan.width, plan.height, plan.slots, plan.taps, read.ver >= 2 ? DISPLAY_FMT : DISPLAY_FMT_TINTED).join("") === read.d ? "same" : "moved";
  return out;
}
