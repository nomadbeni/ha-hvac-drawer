import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const E = "sensor.szivattyu_uzemmod";
const norm = (extra) => {
  const r = U.normalizeConfig({ symbols: [Object.assign({ id: "m", type: "mode_tile", x: 1, y: 1, entity: E }, extra)] });
  return { sym: r.config.symbols[0], errors: r.errors };
};
const view = (sym, state, attributes) => U.computeSymbolView(sym, { [sym.entity]: { entity_id: sym.entity, state, attributes: attributes || {} } }, null);

test("mode_tile: without modes every mode matches its own key; other types get no modes", () => {
  const { sym, errors } = norm({});
  assert.equal(errors.length, 0);
  for (const m of U.SYMBOL_MODES) assert.equal(view(sym, m).mode, m);
  const pump = U.normalizeConfig({ symbols: [{ type: "pump", x: 1, y: 1, modes: { auto: "a" } }] }).config.symbols[0];
  assert.equal("modes" in pump, false);
  assert.equal("mode" in U.computeSymbolView(pump, {}, null), false);
});

test("mode_tile: left-out modes are never shown, unmatched values are unknown", () => {
  const { sym, errors } = norm({ modes: { manual_off: "0", manual_on: 1, auto: ["2", "3"], delayed: null, extra: "9" } });
  assert.equal(errors.length, 0);
  assert.deepEqual(sym.modes, { manual_off: "0", manual_on: "1", auto: ["2", "3"] });
  assert.equal(view(sym, "0").mode, "manual_off");
  assert.equal(view(sym, "1").mode, "manual_on");
  assert.equal(view(sym, "3").mode, "auto");
  assert.equal(view(sym, "delayed").mode, "unknown");
  assert.equal(view(sym, "9").mode, "unknown");
  assert.equal(view(sym, "constructor").mode, "unknown");
});

test("mode_tile: YAML booleans, attribute source, no value", () => {
  const { sym } = norm({ attribute: "mode", modes: { manual_off: false, manual_on: true } });
  assert.deepEqual(sym.modes, { manual_off: "off", manual_on: "on" });
  assert.equal(view(sym, "x", { mode: "on" }).mode, "manual_on");
  assert.equal(view(sym, "x", { mode: false }).mode, "manual_off");
  assert.equal(view(sym, "on", {}).mode, "unknown");
  assert.equal(view(sym, "unavailable", { mode: "on" }).mode, null);
  assert.equal(U.computeSymbolView(sym, {}, null).mode, null);
});

test("mode_tile: bad modes are reported with the field", () => {
  const a = norm({ modes: "auto" });
  assert.deepEqual(a.errors, [{ path: "symbols[0].modes", code: "bad_value", params: { field: "modes" } }]);
  assert.equal(view(a.sym, "auto").mode, "auto");
  const b = norm({ modes: { auto: { x: 1 }, delayed: "d" } });
  assert.equal(b.errors[0].path, "symbols[0].modes.auto");
  assert.deepEqual(b.sym.modes, { delayed: "d" });
});

test("mode_tile: no default on/off look, but rules and alarms still colour it", () => {
  const on = norm({ entity: "input_boolean.szivattyu_auto", modes: { auto: "on" } }).sym;
  assert.equal(view(on, "on").look, null);
  assert.equal(U.dspHasLook(on), false);
  const ruled = norm({ state_rules: [{ when: { state: "protected" }, look: "warning" }] }).sym;
  assert.equal(view(ruled, "protected").look, "warning");
  assert.equal(U.dspHasLook(ruled), true);
});
