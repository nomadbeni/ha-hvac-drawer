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
  const c = norm({ modes: { auto: ["", 1, {}, ["y"], "x"], delayed: [""], protected: ["p"] } });
  assert.deepEqual(c.errors.map((e) => e.path), ["symbols[0].modes.auto", "symbols[0].modes.delayed"]);
  assert.deepEqual(c.sym.modes, { auto: ["1", "x"], protected: ["p"] });
});

test("mode_tile: no default on/off look, but rules and alarms still colour it", () => {
  const on = norm({ entity: "input_boolean.szivattyu_auto", modes: { auto: "on" } }).sym;
  assert.equal(view(on, "on").look, null);
  assert.equal(U.dspHasLook(on), false);
  const ruled = norm({ state_rules: [{ when: { state: "protected" }, look: "warning" }] }).sym;
  assert.equal(view(ruled, "protected").look, "warning");
  assert.equal(U.dspHasLook(ruled), true);
});

test("mode_tile: always upright, in the card and in the editor", () => {
  const { sym } = norm({ rotation: 90, mirror: true });
  assert.equal(sym.rotation, 0);
  assert.equal(sym.mirror, false);
  const doc = { symbols: [{ id: "m", type: "mode_tile", x: 1, y: 1, rotation: 90 }] };
  assert.equal(U.edSymRotation(doc.symbols[0]), 0);
});

test("mode_tile: Tessera export takes no entity slot and warns", () => {
  const out = U.edExportTessera({ symbols: [{ id: "m", type: "mode_tile", x: 100, y: 100, entity: E }] });
  assert.equal(out.schema.includes("Sct"), true);
  assert.equal(JSON.stringify(out.entities).includes(E), false);
  assert.equal(out.warnings.find((w) => w.code === "mode_tile_static").count, 1);
  for (const lang of ["hu", "en"]) assert.notEqual(U.t(lang, "ed.tessera.w_mode_tile_static"), "ed.tessera.w_mode_tile_static");
  const tap = U.edExportTessera({ symbols: [{ id: "m", type: "mode_tile", x: 100, y: 100, entity: "input_boolean.szivattyu_auto", tap_action: { action: "toggle" } }] });
  assert.equal(U.edParseTessera(tap.schema).symbols[0].eIdx, 0);
});

test("editor: manual and alarm fields only where they make sense, or when in use", () => {
  const types = U.SYMBOL_TYPES();
  for (const ty of U.ED_MANUAL_TYPES) assert.ok(types.includes(ty), "unknown type " + ty);
  const shows = (type, key, extra) => U.edShowsField(Object.assign({ type }, extra), key);
  assert.equal(shows("mode_tile", "manual"), false);
  assert.equal(shows("mode_tile", "alarm"), false);
  for (const ty of ["pump", "fan", "boiler_gas", "valve_2way_motor"]) assert.equal(shows(ty, "manual"), true, ty);
  for (const ty of ["thermometer", "filter", "buffer_tank", "valve_check"]) {
    assert.equal(shows(ty, "manual"), false, ty);
    assert.equal(shows(ty, "alarm"), true, ty);
  }
  assert.equal(shows("filter", "manual", { manual: { entity: "input_boolean.szuro_kezi" } }), true);
  assert.equal(shows("mode_tile", "alarm", { alarm: "binary_sensor.szivattyu_hiba" }), true);
  const prev = U.useCustomSymbols({ custom_gep: {} });
  try {
    assert.equal(shows("custom_gep", "manual"), true);
  } finally {
    U.useCustomSymbols(prev);
  }
});

test("mode_tile: a boolean value matches true/on and false/off, a text only itself (#85)", () => {
  const mode = (modes, raw) => view(norm({ modes, attribute: "x" }).sym, "s", { x: raw }).mode;
  assert.equal(mode({ manual_on: "true", manual_off: "false" }, true), "manual_on");
  assert.equal(mode({ manual_on: "true", manual_off: "false" }, false), "manual_off");
  assert.equal(mode({ manual_on: "on", manual_off: "off" }, true), "manual_on");
  assert.equal(mode({ manual_on: "on" }, "true"), "unknown");
  assert.equal(mode({ manual_on: "on" }, 1), "unknown");
});
