// Checks before sending (issue #41): value width forecast and the difference to the
// drawing sent earlier. Fictional entities only.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { load } from "./load.mjs";

const U = load();
const ROOT = new URL("../../", import.meta.url);
const fixtures = {};
vm.runInNewContext(fs.readFileSync(new URL("test/fixtures/display-workshop.js", ROOT), "utf8"), { window: fixtures });
const FX = JSON.parse(JSON.stringify(fixtures.HD_FIXTURES));

const temp = (state) => ({ state, attributes: { unit_of_measurement: "°C" } });
const V = (o) => ({ k: "V", x: 10, y: 10, w: 90, size: 2, align: "l", entity: "sensor.puffer_felso_homerseklet", ...o });

test("text width: per character classes, sizes, wider in the large size", () => {
  assert.equal(U.displayTextWidth("88", 0), Math.ceil(2 * 0.58 * 14));
  assert.equal(U.displayTextWidth("", 2), 0);
  // Accented letters count as their base letter (never as the narrower "other" class).
  assert.equal(U.displayTextWidth("ÁÖŐÜŰ", 0), U.displayTextWidth("AOOUU", 0));
  assert.equal(U.displayTextWidth("áéíóöőúüű", 1), U.displayTextWidth("aeiooouuu", 1));
  assert.equal(U.displayTextWidth("Ω", 0), U.displayTextWidth("A", 0));
  assert.ok(U.displayTextWidth("…", 0) >= U.displayTextWidth("M", 0));
  assert.ok(U.displayTextWidth("-12,5 °C", 0) < U.displayTextWidth("-12,5 °C", 1));
  assert.ok(U.displayTextWidth("-12,5 °C", 1) < U.displayTextWidth("-12,5 °C", 2));
  assert.ok(U.displayTextWidth("MW", 0) > U.displayTextWidth("88", 0));
  assert.ok(U.displayTextWidth("1,1", 0) < U.displayTextWidth("888", 0));
  // Unknown size counts as the small one.
  assert.equal(U.displayTextWidth("12", 7), U.displayTextWidth("12", 0));
  // Not smaller than Roboto's own advances (digits 0.5615 em, minus 0.27 em, degree 0.377 em).
  assert.ok(U.displayTextWidth("-12.5 °C", 2) >= (0.27 + 3 * 0.5615 + 0.257 + 0.248 + 0.377 + 0.652) * 24);
});

test("value fit: ok, smaller text, over the box", () => {
  const st = { "sensor.puffer_felso_homerseklet": temp("-12.5") };
  const fit = (w, o) => U.displayValueFit(V({ w, ...o }), st, ",");
  assert.deepEqual(fit(120), { fit: "ok", text: "-12,5 °C", need: U.displayTextWidth("-12,5 °C", 2), room: 120, size: 2 });
  assert.equal(fit(75).fit, "shrink");
  assert.equal(fit(75).size, 1);
  assert.equal(fit(60).size, 0);
  const over = fit(40);
  assert.equal(over.fit, "over");
  assert.equal(over.size, 0);
  assert.ok(over.need > over.room);
  // The state mark of a value with rules takes room in front of the text.
  assert.equal(fit(120, { rules: [{ state: "on", look: "running" }] }).room, 120 - 18);
  // The small size never shrinks, it only runs over.
  assert.equal(fit(10, { size: 0 }).fit, "over");
});

test("value fit: the worst case of today's value counts", () => {
  // 5.0 °C fits, but the room the layout keeps is for "-88,8 °C".
  const st = { "sensor.puffer_felso_homerseklet": temp("5.0") };
  const w = U.displayTextWidth("5,0 °C", 2) + 1;
  const r = U.displayValueFit(V({ w }), st, ",");
  assert.equal(r.text, "-88,8 °C");
  assert.notEqual(r.fit, "ok");
  // Percentages get no sign.
  const hum = { "sensor.para": { state: "45", attributes: { unit_of_measurement: "%" } } };
  assert.equal(U.displayValueFit(V({ entity: "sensor.para", w: 200 }), hum, ".").text, "45 %");
  // Not available: a typical temperature instead of the dash.
  assert.equal(U.displayValueFit(V({ w: 200, precision: 2 }), { "sensor.puffer_felso_homerseklet": temp("unavailable") }, ".").text, "-88.88 °C");
  // Texts: every option the entity lists.
  const mode = { "select.uzemmod": { state: "eco", attributes: { options: ["eco", "komfort", "fagyvédelem"] } } };
  assert.equal(U.displayValueFit(V({ entity: "select.uzemmod", w: 30, size: 0 }), mode, ".").text, "fagyvédelem");
  // As sent: at most 12 bytes.
  const long = { "sensor.allapot": { state: "nagyon hosszú állapotszöveg", attributes: {} } };
  assert.equal(U.displayValueFit(V({ entity: "sensor.allapot", w: 400 }), long, ".").text, U.displayWireText("nagyon hosszú állapotszöveg"));
});

test("value warnings: grouped, with ids and an example", () => {
  const st = { "sensor.a": temp("-12.5"), "sensor.b": temp("21.5"), "sensor.c": temp("3") };
  const plan = {
    decimal: ".",
    slots: [V({ entity: "sensor.a", w: 40 }), { k: "M", x: 1, y: 1 }, V({ entity: "sensor.b", w: 75 }), V({ entity: "sensor.c", w: 300 })],
    slotIds: ["a", "m", "b", "c"],
  };
  const w = U.displayValueWarnings(plan, st);
  assert.deepEqual(w.map((x) => [x.code, x.count, x.ids]), [["value_over", 1, ["a"]], ["value_shrink", 1, ["b"]]]);
  assert.equal(w[0].text, "-12.5 °C");
  assert.equal(w[0].room, 40);
  assert.equal(w[1].px, 18);
  assert.deepEqual(U.displayValueWarnings({ decimal: ".", slots: [], slotIds: [] }, st), []);
});

test("value warnings: the sample drawing has none at the usual sizes", () => {
  const cfg = U.normalizeConfig(FX.workshop.config).config;
  for (const [width, height] of [[1228, 685], [800, 480], [480, 480], [1280, 800]]) {
    const plan = U.displayCompile(cfg, { width, height, decimal: ",", states: FX.workshop.states });
    assert.ok(plan.slots.some((s) => s.k === "V"));
    assert.deepEqual(U.displayValueWarnings(plan, FX.workshop.states), [], width + "x" + height);
  }
});

test("reading d: counts, size, broken input", () => {
  const slots = [V({}), V({ x: 300 }), { k: "M", x: 5, y: 6 }, { k: "P", x: 1, y: 2, w: 40 }, { k: "F", x: 3, y: 4, dir: "e" }, { k: "A", x: 9, y: 9 }];
  const taps = [{ x: 0, y: 0, w: 48, h: 48, confirm: true }];
  const d = U.displayPackD(1228, 685, slots, taps);
  assert.ok(d.length > 1);
  const r = U.displayReadD(d);
  assert.deepEqual([r.width, r.height, r.counts], [1228, 685, { V: 2, M: 1, P: 1, F: 1, A: 1, T: 1 }]);
  assert.equal(r.d, d.join(""));
  assert.equal(U.displayReadD(d.join("")).counts.V, 2);
  assert.equal(U.displayReadD(null), null);
  assert.equal(U.displayReadD([]), null);
  assert.equal(U.displayReadD([1, 2]), null);
  assert.equal(U.displayReadD("2" + d.join("").slice(1)), null);
  assert.equal(U.displayReadD(d.join("") + "X"), null);
  assert.equal(U.displayReadD(d.join("").slice(0, -1)), null);
  assert.deepEqual(U.displayReadD("1yg" + "j1").counts, { V: 0, M: 0, P: 0, F: 0, A: 0, T: 0 });
});

test("difference to the drawing sent earlier", () => {
  const old = { slots: [V({}), { k: "M", x: 5, y: 6 }], taps: [{ x: 0, y: 0, w: 48, h: 48, confirm: false }, { x: 60, y: 0, w: 48, h: 48, confirm: false }] };
  const info = { slug: "kazan", name: "Kazán", entity_id: "image.kazan", width: 1228, height: 685, rev: "00000000" };
  const attrs = { d: U.displayPackD(1228, 685, old.slots, old.taps) };
  const plan = (o) => ({ width: 1228, height: 685, slots: old.slots, taps: old.taps, ...o });

  assert.deepEqual(U.displayDiff(info, attrs, plan(), "Kazán"), { name: null, size: null, counts: [], layout: "same" });
  const moved = U.displayDiff(info, attrs, plan({ slots: [V({ x: 11 }), old.slots[1]] }), "Kazán");
  assert.deepEqual([moved.counts, moved.layout], [[], "moved"]);
  const more = U.displayDiff(info, attrs, plan({ slots: old.slots.concat([V({ x: 200 }), V({ x: 300 })]), taps: old.taps.slice(1) }), "Kazán kör");
  assert.deepEqual(more.counts, [{ k: "V", n: 2 }, { k: "T", n: -1 }]);
  assert.deepEqual(more.name, ["Kazán", "Kazán kör"]);
  const smaller = U.displayDiff(info, attrs, plan({ width: 800, height: 480 }), "Kazán");
  assert.deepEqual(smaller.size, [[1228, 685], [800, 480]]);
  // Without the attributes only the entry of hvac_drawer/info can be compared.
  assert.deepEqual(U.displayDiff(info, undefined, plan({ width: 800, height: 480 }), "Kazán"), { name: null, size: [[1228, 685], [800, 480]], counts: null, layout: null });
  assert.deepEqual(U.displayDiff(info, { d: "garbage" }, plan(), "Kazán"), { name: null, size: null, counts: null, layout: null });
  assert.deepEqual(U.displayDiff({}, null, plan(), "Kazán"), { name: null, size: null, counts: null, layout: null });
});

test("reading d (fmt 3, #74): version 2 with V trend flags and select/number taps", () => {
  const slots = [
    V({ trend: true }),
    V({ x: 300, trend: false }),
    { k: "M", x: 5, y: 6 },
    { k: "P", x: 1, y: 2, w: 40 },
    { k: "F", x: 3, y: 4, dir: "e" },
    { k: "A", x: 9, y: 9 },
  ];
  const taps = [
    { x: 0, y: 0, w: 48, h: 48, confirm: true },
    { x: 60, y: 0, w: 48, h: 48, confirm: false, kind: "select" },
    { x: 120, y: 0, w: 48, h: 48, confirm: false, kind: "number" },
  ];
  const d3 = U.displayPackD(1228, 685, slots, taps, 3);
  const r = U.displayReadD(d3);
  assert.deepEqual([r.ver, r.width, r.height, r.counts], [2, 1228, 685, { V: 2, M: 1, P: 1, F: 1, A: 1, T: 3 }]);
  assert.equal(r.d, d3.join(""));
  // Invalid trend flag in version 2 or unknown version returns null.
  assert.equal(U.displayReadD("2y4j1V0a0a2i2l9"), null);
  assert.equal(U.displayReadD("3" + d3.join("").slice(1)), null);
});

test("difference (#74): filtered tapKinds and fmt 2 / fmt 3 re-send show no spurious diff", () => {
  const cfg = U.normalizeConfig(FX.workshop.config).config;
  const info = { slug: "tanmuhely_futes", name: "Tanműhely fűtés", entity_id: "image.tanmuhely_futes", width: 1228, height: 685, rev: "00000000" };

  // Pre-#57 fmt 3 integration (missing `number` in tapKinds): workshop has 2 toggle + 1 select + 3 number taps.
  const planNoNum = U.displayCompile(cfg, { width: 1228, height: 685, decimal: ",", states: FX.workshop.states, tapKinds: ["toggle", "select"] });
  assert.equal(planNoNum.taps.length, 3);
  assert.equal(planNoNum.warnings.find((w) => w.code === "tap_kind_left").count, 3);
  const attrsFmt3 = { d: U.displayPackD(1228, 685, planNoNum.slots, planNoNum.taps, 3) };
  assert.deepEqual(U.displayDiff(info, attrsFmt3, planNoNum, "Tanműhely fűtés"), { name: null, size: null, counts: [], layout: "same" });

  // Changing trend on a V slot in fmt 3 is detected as moved.
  const withTrend = Object.assign({}, planNoNum, {
    slots: planNoNum.slots.map((s, i) => (i === planNoNum.slots.findIndex((q) => q.k === "V") ? Object.assign({}, s, { trend: true }) : s)),
  });
  assert.deepEqual(U.displayDiff(info, attrsFmt3, withTrend, "Tanműhely fűtés"), { name: null, size: null, counts: [], layout: "moved" });

  // Older fmt 2 integration (only `toggle` in tapKinds, d version "1"): no spurious T +4 or moved.
  const planFmt2 = U.displayCompile(cfg, { width: 1228, height: 685, decimal: ",", states: FX.workshop.states, tapKinds: ["toggle"] });
  assert.equal(planFmt2.taps.length, 2);
  assert.equal(planFmt2.warnings.find((w) => w.code === "tap_kind_left").count, 4);
  const attrsFmt2 = { d: U.displayPackD(1228, 685, planFmt2.slots, planFmt2.taps, 2) };
  assert.deepEqual(U.displayDiff(info, attrsFmt2, planFmt2, "Tanműhely fűtés"), { name: null, size: null, counts: [], layout: "same" });
});
