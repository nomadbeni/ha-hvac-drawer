// Writes test/fixtures/display-vectors.json from the card's own rules, alarm and
// format code (src/display/wire.js). Shared with the integration and the plugin.
//   node tools/display_vectors.mjs          write the file
//   node tools/display_vectors.mjs --check  exit 1 if the file is out of date
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "../test/unit/load.mjs";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "test", "fixtures", "display-vectors.json");
const m = load();
const evalCases = [];
const st = (state, attributes = {}) => ({ state, attributes });
const add = (name, slot, states, decimal = ",") => {
  const r = m.displayEval(slot, states, decimal);
  evalCases.push({ name, decimal, slot, states, text: r.text, wire: m.displayWireText(r.text), state: r.state, ...(slot.k === "M" ? { body: m.displayBody(slot, states) } : {}) });
};
const at = { x: 10, y: 20 };

// ---- V: value text
const V = (o) => ({ k: "V", ...at, w: 90, size: 1, align: "l", ...o });
const T = "sensor.puffer_felso_homerseklet";
const val = (name, state, slot = {}, attributes = {}, decimal) => add("V " + name, V({ entity: T, ...slot }), { [T]: st(state, attributes) }, decimal);
const C = { unit_of_measurement: "°C" };
for (const dec of [",", "."]) {
  val("no precision " + dec, "48.65", {}, C, dec);
  val("precision 1 " + dec, "48.65", { precision: 1 }, C, dec);
  val("precision 0 " + dec, "48.65", { precision: 0 }, C, dec);
  val("precision 3 pads " + dec, "48.6", { precision: 3 }, {}, dec);
  val("no thousands separator " + dec, "1234567.891", { precision: 1 }, {}, dec);
  val("attribute, no precision " + dec, "heat", { attribute: "temperature", suffix: "°C" }, { temperature: 21.5 }, dec);
}
val("integer state", "620", {}, { unit_of_measurement: "rpm" });
val("suffix replaces the unit", "48.6", { precision: 1, suffix: "fok" }, C);
val("suffix replaces the unit without precision", "48.6", { suffix: "fok" }, C);
val("empty suffix hides the unit", "48.6", { precision: 1, suffix: "" }, C);
val("empty suffix without precision", "48.6", { suffix: "" }, C);
val("prefix", "50", { prefix: "cél: ", precision: 0 }, C);
val("prefix with pipe character", "50", { prefix: "a|b " });
val("long text is shortened", "lassú felfűtés folyamatban");
val("shortening keeps whole characters", "űűűűűűűű");
val("exactly 12 bytes", "abcdefghijkl");
val("13 bytes", "abcdefghijklm");
val("text state", "Fűtés", { precision: 1 }, {});
val("on is not translated", "on");
val("empty state", "");
val("half rounds away from zero", "0.5", { precision: 0 });
val("negative half", "-0.5", { precision: 0 });
val("2.5 -> 3", "2.5", { precision: 0 });
val("decimal rounding 2.675", "2.675", { precision: 2 });
val("decimal rounding 1.005", "1.005", { precision: 2 });
val("decimal rounding -1.45", "-1.45", { precision: 1 });
val("negative zero", "-0.04", { precision: 1 });
val("negative zero, precision 0", "-0.04", { precision: 0 });
val("minus zero string", "-0", { precision: 1 });
val("exponent with precision", "1e3", { precision: 1 });
val("exponent without precision", "1e3");
val("small exponent", "1e-7", { precision: 2 });
val("leading plus", "+5.5", { precision: 1 });
val("leading plus without precision", "+5.5");
val("leading dot", ".5", { precision: 1 });
val("trailing dot", "5.", { precision: 1 });
val("spaces around", " 12.5 ", { precision: 1 });
val("hexadecimal is a number", "0x10", { precision: 1 });
val("underscore is not a number", "1_000", { precision: 1 });
val("comma is not a number", "12,5", { precision: 1 });
val("nan", "nan", { precision: 1 });
val("inf", "inf", { precision: 1 });
val("Infinity", "Infinity", { precision: 1 });
val("over 40 characters is not a number", "1." + "0".repeat(40), { precision: 1 });
val("non-ASCII digits are not a number", "٣", { precision: 1 });
val("number and unit in the state", "12 °C", { precision: 1 });
val("leading zeros", "007.50");
val("large value", "123456789012", { precision: 0 }, { unit_of_measurement: "Wh" });
val("numeric attribute with precision ignores the unit", "21", { attribute: "t", precision: 1 }, { t: 21.26, unit_of_measurement: "°C" });
val("attribute string number", "21", { attribute: "t", precision: 1, suffix: "°C" }, { t: "21.26" });
val("attribute missing", "21", { attribute: "nincs" }, {});
val("attribute missing with precision and suffix", "21", { attribute: "nincs", precision: 1, suffix: "°C" }, {});
val("attribute null", "21", { attribute: "t" }, { t: null });
val("attribute true", "21", { attribute: "t" }, { t: true });
val("attribute true with precision", "21", { attribute: "t", precision: 1 }, { t: true });
val("attribute list", "21", { attribute: "t" }, { t: [1, 2.5, "a"] });
val("attribute object", "21", { attribute: "t" }, { t: { a: 1 } });
val("attribute zero", "21", { attribute: "t" }, { t: 0 });
for (const bad of ["unavailable", "unknown"]) val(bad, bad, { prefix: "cél: ", precision: 1, suffix: "°C" }, C);
add("V missing entity", V({ entity: T, prefix: "cél: ", precision: 1 }), {});
val("control characters", "a\tb\nc\u0085d");
val("UNAVAILABLE in capitals is a normal state", "UNAVAILABLE");

// ---- conditions (V and M share them)
const R = (when, look = "warning") => [{ when, look }];
const cond = (name, when, state, attributes = {}, extra = {}) =>
  add("rule " + name, V({ entity: T, rules: R(when) }), { [T]: st(state, attributes), ...extra });
cond("empty when matches", {}, "5");
cond("state equal", { state: "5" }, "5");
cond("state is compared as text", { state: "5" }, "5.0");
cond("state list", { state: ["a", "b"] }, "b");
cond("state list, no match", { state: ["a", "b"] }, "c");
cond("state is case sensitive", { state: "On" }, "on");
cond("state_not", { state_not: "off" }, "on");
cond("state_not, no match", { state_not: ["off", "on"] }, "on");
cond("above", { above: 60 }, "60.1");
cond("above is strict", { above: 60 }, "60");
cond("below", { below: 5 }, "4.9");
cond("below is strict", { below: 5 }, "5.0");
cond("above and below", { above: 5, below: 10 }, "7");
cond("above and below, outside", { above: 5, below: 10 }, "11");
cond("above with text state", { above: 5 }, "on");
cond("above 0 with negative", { above: -5 }, "-4");
cond("state and above", { state: ["7", "8"], above: 7 }, "8");
cond("attribute", { attribute: "mode", state: "eco" }, "1", { mode: "eco" });
cond("attribute missing", { attribute: "mode", state_not: "eco" }, "1");
cond("attribute null", { attribute: "mode", state_not: "eco" }, "1", { mode: null });
cond("attribute number as text", { attribute: "lvl", state: "21" }, "1", { lvl: 21 });
cond("attribute boolean", { attribute: "hiba", state: "true" }, "1", { hiba: true });
// A boolean attribute equals both of its names, "true" and "on" or "false" and "off" (#85).
for (const [value, own, other] of [[true, ["true", "on"], ["false", "off"]], [false, ["false", "off"], ["true", "on"]]]) {
  for (const s of own) {
    cond("attribute " + value + " is " + s, { attribute: "tavollet", state: s }, "1", { tavollet: value });
    cond("attribute " + value + ", state_not " + s, { attribute: "tavollet", state_not: s }, "1", { tavollet: value });
  }
  for (const s of other) {
    cond("attribute " + value + " is not " + s, { attribute: "tavollet", state: s }, "1", { tavollet: value });
    cond("attribute " + value + ", state_not " + s + " matches", { attribute: "tavollet", state_not: s }, "1", { tavollet: value });
  }
  cond("attribute " + value + " in a list", { attribute: "tavollet", state: ["eco", own[1]] }, "1", { tavollet: value });
  cond("attribute " + value + ", state_not list", { attribute: "tavollet", state_not: ["eco", own[1]] }, "1", { tavollet: value });
  cond("attribute " + value + " is no number", { attribute: "tavollet", state: own[1], above: -1 }, "1", { tavollet: value });
  cond("attribute " + value + " is case sensitive", { attribute: "tavollet", state: own[1].toUpperCase() }, "1", { tavollet: value });
}
cond("attribute text true is not on", { attribute: "tavollet", state: "on" }, "1", { tavollet: "true" });
cond("attribute text on is not true", { attribute: "tavollet", state: "true" }, "1", { tavollet: "on" });
cond("attribute number 1 is not on", { attribute: "tavollet", state: ["on", "true"] }, "1", { tavollet: 1 });
cond("attribute list of a boolean is not on", { attribute: "tavollet", state: "on" }, "1", { tavollet: [true] });
cond("state text true is not on", { state: "on" }, "true");
cond("boolean attribute of another entity", { entity: "climate.nappali", attribute: "tavollet", state: "on" }, "5", {}, { "climate.nappali": st("heat", { tavollet: true }) });
cond("attribute list as text", { attribute: "l", state: "1,2" }, "1", { l: [1, 2] });
cond("attribute above", { attribute: "lvl", above: 20 }, "1", { lvl: 21.5 });
cond("attribute without a comparison matches", { attribute: "nincs" }, "1");
cond("other entity", { entity: "switch.nyari_uzem", state: "on" }, "5", {}, { "switch.nyari_uzem": st("on") });
cond("other entity missing", { entity: "switch.nyari_uzem", state_not: "on" }, "5");
cond("other entity unavailable: state_not matches", { entity: "switch.nyari_uzem", state_not: "on" }, "5", {}, { "switch.nyari_uzem": st("unavailable") });
cond("unavailable true on available", { unavailable: true }, "5");
cond("unavailable false on available", { unavailable: false }, "5");
cond("unavailable true on another missing entity", { entity: "switch.nyari_uzem", unavailable: true }, "5");
cond("unavailable and value together", { entity: "switch.nyari_uzem", unavailable: true, state: "unknown" }, "5", {}, { "switch.nyari_uzem": st("unknown") });
cond("unavailable entity stays unavailable", {}, "unavailable");
add("rule first match wins", V({ entity: T, rules: [{ when: { above: 90 }, look: "fault" }, { when: { above: 50 }, look: "warning" }, { when: {}, look: "running" }] }), { [T]: st("70") });
for (const look of m.LOOKS) add("rule look " + look, V({ entity: T, rules: R({}, look) }), { [T]: st("1") });

// ---- M: default look of every domain
const M = (o) => ({ k: "M", ...at, ...o });
const sym = (name, entity, state, attributes = {}, slot = {}, extra = {}) => add("M " + name, M({ entity, ...slot }), { [entity]: st(state, attributes), ...extra });
for (const dom of ["switch", "input_boolean", "fan", "light", "binary_sensor"]) {
  for (const s of ["on", "off", "standby"]) sym(dom + " " + s, dom + ".kazan_kor1", s);
}
for (const dc of [...m.RULE_PROBLEM_CLASSES, "running", "cold"]) {
  for (const s of ["on", "off"]) sym("binary_sensor " + dc + " " + s, "binary_sensor.kazan_jel", s, { device_class: dc });
}
for (const dom of ["valve", "cover"]) {
  for (const s of ["open", "opening", "closed", "closing", "stopped"]) sym(dom + " " + s, dom + ".kevero", s);
}
for (const a of ["heating", "cooling", "idle", "off", "defrosting", "drying", "fan", "preheating"]) sym("climate hvac_action " + a, "climate.nappali", "heat", { hvac_action: a });
sym("climate without action", "climate.nappali", "heat");
sym("climate off without action", "climate.nappali", "off");
sym("climate off, unknown action", "climate.nappali", "off", { hvac_action: "drying" });
for (const s of ["off", "eco", "performance"]) sym("water_heater " + s, "water_heater.hmv", s);
for (const e of ["sensor.hofok", "number.alapjel", "select.mod", "input_number.x", "person.valaki"]) sym(e.split(".")[0] + " has no default", e, "on");
for (const s of ["unavailable", "unknown"]) sym("switch " + s, "switch.kazan_kor1", s);
add("M missing entity", M({ entity: "switch.kazan_kor1" }), {});
add("M without entity and rules", M({}), {});
add("M without entity, rule on another entity", M({ rules: R({ entity: "switch.nyari_uzem", state: "on" }, "running") }), { "switch.nyari_uzem": st("on") });
const PU = "switch.kazan_kor1_szivattyu";
sym("rule beats default", PU, "on", {}, { rules: R({ state: "on" }, "heating") });
sym("no rule matches, default look", PU, "on", {}, { rules: R({ state: "off" }, "idle") });

// ---- M: manual and alarm precedence
const H = "input_boolean.kor1_kezi";
const AL = "binary_sensor.kazan_hiba";
const man = { manual: { entity: H } };
const alarm = { alarm: { entity: AL, alarm_when: [], alarm_unavailable: false } };
const prob = (s) => ({ [AL]: st(s, { device_class: "problem" }) });
sym("manual on", PU, "on", {}, man, { [H]: st("on") });
sym("manual off", PU, "on", {}, man, { [H]: st("off") });
sym("manual unavailable", PU, "on", {}, man, { [H]: st("unavailable") });
sym("manual missing", PU, "on", {}, man);
sym("manual beats rule", PU, "on", {}, { ...man, rules: R({}, "warning") }, { [H]: st("on") });
sym("manual beats a fault rule", PU, "on", {}, { ...man, rules: R({}, "fault") }, { [H]: st("on") });
sym("unavailable beats manual", PU, "unavailable", {}, man, { [H]: st("on") });
add("M manual without entity", M(man), { [H]: st("on") });
sym("alarm on", PU, "on", {}, alarm, prob("on"));
sym("alarm off", PU, "on", {}, alarm, prob("off"));
sym("alarm beats unavailable", PU, "unavailable", {}, alarm, prob("on"));
sym("alarm beats manual", PU, "on", {}, { ...man, ...alarm }, { [H]: st("on"), ...prob("on") });
sym("alarm entity unavailable", PU, "on", {}, alarm, prob("unavailable"));
sym("alarm entity missing", PU, "on", {}, alarm);
sym("alarm_unavailable, entity unavailable", PU, "on", {}, { alarm: { entity: AL, alarm_when: [], alarm_unavailable: true } }, prob("unavailable"));
sym("alarm_unavailable, entity missing", PU, "on", {}, { alarm: { entity: AL, alarm_when: [], alarm_unavailable: true } });
add("M alarm without entity", M(alarm), prob("on"));

// ---- A: bell
const A = (entities, o = {}) => ({ k: "A", ...at, entities, ...o });
const P1 = "sensor.rendszer_nyomas";
add("A none", A([AL]), prob("off"));
add("A one", A([AL]), prob("on"));
for (const dc of [...m.RULE_PROBLEM_CLASSES, "running"]) add("A device_class " + dc, A([AL]), { [AL]: st("on", { device_class: dc }) });
add("A without device_class", A([AL]), { [AL]: st("on") });
add("A switch on is no alarm", A([PU]), { [PU]: st("on", { device_class: "problem" }) });
add("A two of three", A([AL, "binary_sensor.b", "binary_sensor.c"]), { ...prob("on"), "binary_sensor.b": st("on", { device_class: "smoke" }), "binary_sensor.c": st("off", { device_class: "gas" }) });
add("A unavailable is no alarm", A([AL]), prob("unavailable"));
add("A missing is no alarm", A([AL]), {});
add("A alarm_unavailable", A([AL, "binary_sensor.b", "binary_sensor.c"], { alarm_unavailable: true }), { ...prob("unavailable"), "binary_sensor.b": st("unknown") });
add("A alarm_when replaces the default", A([AL], { alarm_when: [{ state: "ok" }] }), prob("on"));
add("A alarm_when above", A([P1], { alarm_when: [{ above: 3 }, { below: 1 }] }), { [P1]: st("0.8") });
add("A alarm_when inside the band", A([P1], { alarm_when: [{ above: 3 }, { below: 1 }] }), { [P1]: st("1.5") });
add("A alarm_when state_not, unavailable is no alarm", A([AL], { alarm_when: [{ state_not: "off" }] }), prob("unavailable"));
add("A alarm_when unavailable: true", A([AL], { alarm_when: [{ unavailable: true }] }), prob("unknown"));
add("A alarm_when unavailable: true, entity missing", A([AL], { alarm_when: [{ unavailable: true }] }), {});
add("A alarm_when other entity", A([AL], { alarm_when: [{ entity: PU, state: "off" }] }), { ...prob("off"), [PU]: st("off") });
add("A alarm_when attribute", A([P1], { alarm_when: [{ attribute: "hibakod", above: 0 }] }), { [P1]: st("1.5", { hibakod: 12 }) });
add("A alarm_when boolean attribute", A([P1], { alarm_when: [{ attribute: "hiba", state: "on" }] }), { [P1]: st("1.5", { hiba: true }) });
add("A alarm_when boolean attribute, no alarm", A([P1], { alarm_when: [{ attribute: "hiba", state: "on" }] }), { [P1]: st("1.5", { hiba: false }) });

// ---- P: valve position
const P = (entity, position = { min: 0, max: 100 }) => ({ k: "P", ...at, w: 48, entity, position });
const pos = (name, entity, state, attributes = {}, position) => add("P " + name, P(entity, position), { [entity]: st(state, attributes) });
const MX = "number.kevero_allas";
pos("40", MX, "40");
pos("half rounds up", MX, "12.5");
pos("0.5 rounds up", MX, "0.5");
pos("2.5 rounds up", MX, "2.5");
pos("below min is clamped", MX, "-5");
pos("above max is clamped", MX, "140");
pos("other range", MX, "15", {}, { min: 10, max: 20 });
pos("reversed range", MX, "25", {}, { min: 100, max: 0 });
pos("0-1 range", MX, "0.335", {}, { min: 0, max: 1 });
pos("attribute", "climate.nappali", "heat", { szelep: 62 }, { attribute: "szelep", min: 0, max: 100 });
pos("attribute as text", "climate.nappali", "heat", { szelep: "62" }, { attribute: "szelep", min: 0, max: 100 });
pos("attribute missing", "climate.nappali", "heat", {}, { attribute: "szelep", min: 0, max: 100 });
for (const d of ["valve", "cover"]) {
  pos(d + " uses current_position", d + ".kevero", "open", { current_position: 73 });
  pos(d + " without current_position", d + ".kevero", "open");
}
pos("valve with own attribute", "valve.kevero", "open", { current_position: 73, cel: 80 }, { attribute: "cel", min: 0, max: 100 });
pos("text state", MX, "auto");
pos("unavailable", MX, "unavailable");
pos("unknown", MX, "unknown");
add("P missing", P(MX), {});

// ---- F: flow
const F = (name, entity, state) => add("F " + name, { k: "F", ...at, dir: "e", entity }, state === undefined ? {} : { [entity]: st(state) });
for (const s of ["on", "off", "open", "opening", "closed", "closing", "12.5", "0", "0.0", "-3", "0.01", "heat", "unavailable", "unknown"]) F(s, "sensor.kor1_aramlas", s);
F("missing", "sensor.kor1_aramlas");

// ---- packing
const slotV = (i) => V({ x: (i * 97) % 1200, y: (i * 41) % 650, w: 80 + i, size: i % 3, align: "lcr"[i % 3], entity: T });
const packD = (name, width, height, slots, taps) => ({
  name, width, height, slots, taps, n: slots.length, d: m.displayPackD(width, height, slots, taps),
});
const oneOfEach = [
  V({ x: 0, y: 0, w: 35, size: 0, align: "l", entity: T }),
  M({ x: 36, y: 1280, entity: PU }),
  P(MX),
  ...["n", "e", "s", "w"].map((dir) => ({ k: "F", x: 1279, y: 71, dir, entity: PU })),
  A([AL]),
];
const taps = [
  { x: 100, y: 200, w: 48, h: 60, entity: PU, confirm: false },
  { x: 1232, y: 632, w: 48, h: 48, entity: PU, confirm: true },
];
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// The names of bells (an) and the numbers of the active ones (a), with the size of the whole in fmt 3. `groups` are the
// `names` of the A slots; the two "longest" ones just fit the 2400 byte frame, and every display has to take them (#36).
const alarmList = (name, groups, active) => {
  const slots = groups.map((names) => A([AL], { names }));
  return { name, width: 200, height: 200, slots, active, an: m.displayPackAN(groups), a: m.displayPackA(active), bytes: m.displayWorstBytes(200, 200, slots, [], false, m.DISPLAY_FMT) };
};
const ALL = "0123456789ab";
const sized = (sizes) => { let i = 0; return sizes.map((g) => g.map((n) => String(i++).padEnd(n, "x"))); };
const n24 = (n) => repeat(n, () => 24);
const doc = {
  fmt: m.DISPLAY_FMT,
  about: "Generated by tools/display_vectors.mjs from the card's own code (docs/DISPLAY.md). Do not edit. All entities are invented.",
  notes: [
    "eval: text is the full text of the slot, wire is the same text as it appears in v (12 bytes, '|' and control characters replaced), state is the character in s.",
    "Numbers: decimal rounding of the shortest decimal form, half away from zero; the sign of a rounded negative zero is kept; no thousands separator.",
    "Without precision a plain decimal state (-?digits.digits) only gets the decimal sign; every other text is left as it is and states are not translated.",
    "A string is a number if JavaScript Number() accepts it, it is not empty, at most 40 characters long after trimming and finite.",
    "body: the state character that colours the symbol (M only); tint: [point with a black state colour, mask, colour, result] of one colour channel.",
    "Acknowledgement does not exist on the display: an acknowledged alarm is still an alarm.",
    "An empty string packs to an empty list.",
    "A boolean attribute matches both of its names in state and state_not: true is \"true\" and \"on\", false is \"false\" and \"off\"; a text or a number does not.",
    "alarm_lists: slots are the bells with their names, active the numbers of the active ones, bytes the worst case of the whole in fmt 3.",
  ],
  look_chars: m.DISPLAY_LOOK_CHARS,
  eval: evalCases,
  tint: [0, 1, 26, 127, 200, 255].flatMap((dark) => [0, 1, 77, 128, 254, 255].flatMap((level) => [0, 3, 128, 255].map((color) => [dark, level, color, m.displayTint(dark, level, color)]))),
  pack_d: [
    packD("empty", 200, 1280, [], []),
    packD("one of each kind", 1228, 685, oneOfEach, taps),
    packD("taps only", 480, 320, [], taps),
    packD("exactly 48 characters", 800, 480, [...repeat(3, slotV), M({ x: 1, y: 2 }), { k: "F", x: 3, y: 4, dir: "n", entity: PU }, M({ x: 5, y: 6 })].slice(0, 6), []),
    packD("40 values", 1280, 800, repeat(40, slotV), taps),
  ],
  alarm_lists: [
    alarmList("one bell, none active", [["Kazán hiba", "Füstgáz"]], [""]),
    alarmList("a bell without names keeps its place", [["Kazán hiba"], [], ["Fagy", "Szűrő"]], ["0", "", "1"]),
    alarmList("separators in a name, 24 bytes", [["a|b;c", "Fűtési szivattyú hibája"]], ["01"]),
    alarmList("two bells of 12 long names", sized([n24(12), n24(12)]), [ALL, ALL]),
    alarmList("longest an in 2400 bytes", sized([...repeat(6, () => n24(12)), [...n24(7), 4]]), [...repeat(6, () => ALL), ALL.slice(0, 8)]),
    alarmList("longest a in 2400 bytes", [...repeat(60, () => repeat(12, () => "")), repeat(11, () => "")], [...repeat(60, () => ALL), ALL.slice(0, 11)]),
  ],
  pack_v: [
    ["nothing", []],
    ["one empty text", [""]],
    ["empty texts keep their place", ["", "", "48,6 °C", ""]],
    ["pipe and control characters", ["a|b", "c\td", "e\u007ff", "g\u0085h"]],
    ["48 byte border inside a character", ["x".repeat(12), "x".repeat(12), "x".repeat(12), "12345678°C", "9"]],
    ["exactly 48 bytes", ["x".repeat(12), "x".repeat(12), "x".repeat(12), "123456789"]],
    ["four byte characters", ["🔥🔥🔥", "🔥🔥🔥🔥"]],
    ["shortened", ["lassú felfűtés", "1234567890123"]],
    ["40 values", repeat(40, (i) => String(i) + ",5 °C")],
  ].map(([name, texts]) => ({ name, texts, v: m.displayPackV(texts) })),
  pack_s: [
    ["nothing", []],
    ["few", ["r", "x", "-", "u"]],
    ["48", repeat(48, () => "r")],
    ["49", repeat(49, (i) => "rxfwmuhcdi0oz-"[i % 14])],
  ].map(([name, states]) => ({ name, states, s: m.displayPackS(states) })),
};

export const text = JSON.stringify(doc, null, 1) + "\n";
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    console.log("display vectors: " + (cur === text ? "up to date" : "out of date, run: node tools/display_vectors.mjs"));
    process.exitCode = cur === text ? 0 : 1;
  } else {
    fs.writeFileSync(OUT, text);
    console.log("display vectors: " + evalCases.length + " evaluation cases written");
  }
}
