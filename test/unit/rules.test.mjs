import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const S = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const states = (...list) => Object.fromEntries(list.map((s) => [s.entity_id, s]));

test("LOOKS list", () => {
  assert.equal(U.LOOKS.length, 13);
  for (const l of ["running", "stopped", "fault", "warning", "manual", "unavailable", "open", "closed", "heating", "cooling", "defrost", "idle", "off"]) {
    assert.ok(U.LOOKS.includes(l), l);
  }
});

test("isUnavailable", () => {
  assert.equal(U.isUnavailable(undefined), true);
  assert.equal(U.isUnavailable(S("a.b", "unavailable")), true);
  assert.equal(U.isUnavailable(S("a.b", "unknown")), true);
  assert.equal(U.isUnavailable(S("a.b", "on")), false);
});

test("matchWhen: every key", () => {
  const st = states(
    S("sensor.t", "42.5", { hvac_action: "heating", level: "7" }),
    S("switch.a", "on"),
    S("sensor.gone", "unavailable"),
    S("binary_sensor.other", "off")
  );
  const m = (w, e = "sensor.t") => U.matchWhen(w, e, st);
  assert.equal(m({}), true);
  assert.equal(m(undefined), true);
  assert.equal(m({ state: "42.5" }), true);
  assert.equal(m({ state: "x" }), false);
  assert.equal(m({ state: ["x", "42.5"] }), true);
  assert.equal(m({ state: ["x", "y"] }), false);
  assert.equal(m({ state_not: "42.5" }), false);
  assert.equal(m({ state_not: ["a", "b"] }), true);
  assert.equal(m({ above: 40 }), true);
  assert.equal(m({ above: 42.5 }), false);
  assert.equal(m({ below: 43 }), true);
  assert.equal(m({ below: 42.5 }), false);
  assert.equal(m({ above: 40, below: 50 }), true);
  assert.equal(m({ above: 1 }, "switch.a"), false, "non numeric");
  assert.equal(m({ attribute: "hvac_action", state: "heating" }), true);
  assert.equal(m({ attribute: "hvac_action", state_not: "heating" }), false);
  assert.equal(m({ attribute: "level", above: 5 }), true);
  assert.equal(m({ attribute: "missing", state: "x" }), false);
  assert.equal(m({ entity: "switch.a", state: "on" }), true);
  assert.equal(m({ entity: "switch.nothere", state: "on" }), false);
  assert.equal(m({ unavailable: true }, "sensor.gone"), true);
  assert.equal(m({ unavailable: true }, "sensor.t"), false);
  assert.equal(m({ unavailable: false }, "sensor.t"), true);
  assert.equal(m({ unavailable: true }, "sensor.nothere"), true);
  assert.equal(m({ unavailable: true, entity: "sensor.gone" }, "switch.a"), true);
  assert.equal(m({ state: "on", unavailable: false }, "switch.a"), true);
});

test("matchWhen: states undefined / prototype keys do not throw", () => {
  assert.equal(U.matchWhen({ state: "on" }, "switch.a", undefined), false);
  assert.equal(U.matchWhen({ state: "on" }, "constructor", {}), false);
});

test("resolveLook: first match wins", () => {
  const st = states(S("switch.a", "on"));
  const rules = [
    { when: { state: "off" }, look: "stopped" },
    { when: { state: "on" }, look: "warning" },
    { when: {}, look: "fault" }
  ];
  assert.equal(U.resolveLook(rules, "switch.a", st), "warning");
  assert.equal(U.resolveLook([], "switch.a", st), null);
  assert.equal(U.resolveLook(undefined, "switch.a", st), null);
});

test("defaultLook by domain", () => {
  const d = (id, state, attrs) => U.defaultLook(S(id, state, attrs));
  assert.equal(d("switch.a", "on"), "running");
  assert.equal(d("input_boolean.a", "off"), "stopped");
  assert.equal(d("fan.a", "on"), "running");
  assert.equal(d("light.a", "off"), "stopped");
  assert.equal(d("binary_sensor.a", "on"), "running");
  assert.equal(d("binary_sensor.a", "off"), "stopped");
  for (const dc of ["problem", "safety", "smoke", "gas", "moisture", "heat"]) {
    assert.equal(d("binary_sensor.a", "on", { device_class: dc }), "fault");
    assert.equal(d("binary_sensor.a", "off", { device_class: dc }), null);
  }
  assert.equal(d("valve.a", "open"), "open");
  assert.equal(d("valve.a", "opening"), "open");
  assert.equal(d("cover.a", "closed"), "closed");
  assert.equal(d("cover.a", "closing"), "closed");
  assert.equal(d("climate.a", "heat", { hvac_action: "heating" }), "heating");
  assert.equal(d("climate.a", "cool", { hvac_action: "cooling" }), "cooling");
  assert.equal(d("climate.a", "heat", { hvac_action: "idle" }), "idle");
  assert.equal(d("climate.a", "off", { hvac_action: "off" }), "off");
  assert.equal(d("climate.a", "off"), "off");
  assert.equal(d("climate.a", "heat"), null);
  assert.equal(d("water_heater.a", "off"), "off");
  assert.equal(d("water_heater.a", "eco"), "idle");
  assert.equal(d("sensor.a", "5"), null);
  assert.equal(d("switch.a", "unavailable"), "unavailable");
  assert.equal(U.defaultLook(undefined), "unavailable");
});

test("computeSymbolView: look, unavailable, missing, manual, state", () => {
  const st = states(S("switch.p", "on"), S("binary_sensor.k", "on"), S("switch.u", "unavailable"));
  let v = U.computeSymbolView({ type: "pump", entity: "switch.p", state_rules: [] }, st);
  assert.deepEqual(v, { look: "running", unavailable: false, missing: false, manual: false, position: null, alarm: "none", state: "on" });
  v = U.computeSymbolView({ type: "pump", entity: "switch.p", state_rules: [{ when: { state: "on" }, look: "fault" }], manual: { entity: "binary_sensor.k" } }, st);
  assert.equal(v.look, "fault");
  assert.equal(v.manual, true);
  v = U.computeSymbolView({ type: "pump", entity: "switch.u" }, st);
  assert.equal(v.look, "unavailable");
  assert.equal(v.unavailable, true);
  v = U.computeSymbolView({ type: "pump", entity: "switch.nope" }, st);
  assert.equal(v.missing, true);
  assert.equal(v.unavailable, true);
  assert.equal(v.look, "unavailable");
  assert.equal(v.state, null);
  v = U.computeSymbolView({ type: "pump" }, st);
  assert.equal(v.look, null);
  assert.equal(v.missing, false);
  v = U.computeSymbolView({ type: "pump", state_rules: [{ when: { entity: "switch.p", state: "on" }, look: "warning" }] }, st);
  assert.equal(v.look, "warning");
});

test("computeSymbolView: position", () => {
  const st = states(
    S("sensor.v", "40"),
    S("valve.z", "open", { current_position: 75 }),
    S("climate.c", "heat", { setpoint: "30" }),
    S("sensor.over", "250"),
    S("sensor.txt", "abc")
  );
  const p = (sym) => U.computeSymbolView(sym, st).position;
  assert.equal(p({ type: "valve_3way_mix", entity: "sensor.v" }), 0.4);
  assert.equal(p({ type: "valve_2way_motor", entity: "valve.z" }), 0.75);
  assert.equal(p({ type: "pump", entity: "sensor.v" }), null, "no position for non-position types");
  assert.equal(p({ type: "pump", entity: "sensor.v", position: { attribute: null, min: 0, max: 200 } }), 0.2);
  assert.equal(p({ type: "pump", entity: "climate.c", position: { attribute: "setpoint", min: 10, max: 30 } }), 1);
  assert.equal(p({ type: "valve_3way_mix", entity: "sensor.over" }), 1);
  assert.equal(p({ type: "valve_3way_mix", entity: "sensor.txt" }), null);
  assert.equal(p({ type: "valve_3way_mix", entity: "sensor.nope" }), null);
  assert.equal(p({ type: "pump", entity: "sensor.v", position: { attribute: null, min: 50, max: 150 } }), 0);
});

test("labelRawValue", () => {
  const s = S("sensor.t", "21.5", { current_temperature: 22, flag_on: true, flag_off: false, zero: 0, empty_null: null });
  assert.equal(U.labelRawValue({ entity: "sensor.t" }, s), "21.5");
  assert.equal(U.labelRawValue(null, s), "21.5");
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "current_temperature" }, s), 22);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "zero" }, s), 0);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "empty_null" }, s), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "missing" }, s), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "missing" }, { entity_id: "sensor.t", state: "10", attributes: null }), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t" }, null), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t" }, undefined), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t" }, S("sensor.t", "unavailable", { current_temperature: 22 })), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "current_temperature" }, S("sensor.t", "unavailable", { current_temperature: 22 })), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t" }, S("sensor.t", "unknown", { current_temperature: 22 })), null);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "current_temperature" }, S("sensor.t", "unknown", { current_temperature: 22 })), null);
  // Boolean attribute values are preserved by labelRawValue, while SparkStore.appendLive rejects them.
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "flag_on" }, s), true);
  assert.equal(U.labelRawValue({ entity: "sensor.t", attribute: "flag_off" }, s), false);
  const store = new U.SparkStore(60000);
  const sparkCfg = (attr) => ({ id: "l1", entity: "sensor.t", attribute: attr, sparkline: { hours: 1 } });
  assert.equal(store.appendLive(sparkCfg("flag_on"), s, 1000000), null);
  assert.equal(store.appendLive(sparkCfg("flag_off"), s, 1000000), null);
});

test("computeLabelView", () => {
  const st = states(S("sensor.t", "21.5", { unit_of_measurement: "°C", x: 3 }), S("sensor.u", "unavailable"));
  let v = U.computeLabelView({ entity: "sensor.t", state_rules: [{ when: { above: 20 }, look: "warning" }] }, st);
  assert.equal(v.look, "warning");
  assert.equal(v.raw, "21.5");
  assert.equal(v.stateObj.state, "21.5");
  v = U.computeLabelView({ entity: "sensor.t", attribute: "x" }, st);
  assert.equal(v.raw, 3);
  assert.equal(v.look, null);
  v = U.computeLabelView({ entity: "sensor.u" }, st);
  assert.equal(v.unavailable, true);
  assert.equal(v.raw, null);
  v = U.computeLabelView({ entity: "sensor.nope" }, st);
  assert.equal(v.missing, true);
  assert.equal(v.stateObj, null);
  v = U.computeLabelView({}, st);
  assert.equal(v.missing, false);
});

test("computePipeView", () => {
  const st = states(S("binary_sensor.f", "on"), S("sensor.f", "0"), S("sensor.g", "1.2"), S("sensor.u", "unavailable"));
  assert.deepEqual(U.computePipeView({}, st), { flowing: false, unavailable: false });
  assert.deepEqual(U.computePipeView({ flow: "binary_sensor.f" }, st), { flowing: true, unavailable: false });
  assert.deepEqual(U.computePipeView({ flow: "sensor.f" }, st), { flowing: false, unavailable: false });
  assert.deepEqual(U.computePipeView({ flow: "sensor.g" }, st), { flowing: true, unavailable: false });
  assert.deepEqual(U.computePipeView({ flow: "sensor.u" }, st), { flowing: false, unavailable: true });
  assert.deepEqual(U.computePipeView({ flow: "sensor.nope" }, st), { flowing: false, unavailable: true });
  // valve entities report open / opening / closed / closing
  const vs = states(S("valve.a", "open"), S("valve.b", "opening"), S("valve.c", "closed"), S("valve.d", "closing"));
  assert.equal(U.computePipeView({ flow: "valve.a" }, vs).flowing, true);
  assert.equal(U.computePipeView({ flow: "valve.b" }, vs).flowing, true);
  assert.equal(U.computePipeView({ flow: "valve.c" }, vs).flowing, false);
  assert.equal(U.computePipeView({ flow: "valve.d" }, vs).flowing, false);
});

test("trackedEntities", () => {
  const cfg = {
    symbols: [{ id: "s1", entity: "switch.a", manual: { entity: "binary_sensor.m" }, state_rules: [{ when: { entity: "sensor.r" }, look: "fault" }] }, { id: "s2", entity: "switch.a" }],
    labels: [{ id: "l1", entity: "sensor.t", state_rules: [{ when: { entity: "sensor.r" }, look: "warning" }] }, { id: "l2" }],
    pipes: [{ id: "p1", flow: "binary_sensor.f" }, { id: "p2", flow: null }]
  };
  const m = U.trackedEntities(cfg);
  assert.deepEqual(m.get("switch.a"), ["s1", "s2"]);
  assert.deepEqual(m.get("binary_sensor.m"), ["s1"]);
  assert.deepEqual(m.get("sensor.r"), ["s1", "l1"]);
  assert.deepEqual(m.get("sensor.t"), ["l1"]);
  assert.deepEqual(m.get("binary_sensor.f"), ["p1"]);
  assert.equal(m.size, 5);
  assert.equal(U.trackedEntities(null).size, 0);
});

test("matchWhen: a boolean attribute equals true/on and false/off (#85)", () => {
  const m = (value, when) => U.matchWhen({ attribute: "away", ...when }, "climate.a", { "climate.a": { state: "heat", attributes: { away: value } } });
  for (const [value, own, other] of [[true, ["true", "on"], ["false", "off"]], [false, ["false", "off"], ["true", "on"]]]) {
    for (const s of own) {
      assert.equal(m(value, { state: s }), true, value + " is " + s);
      assert.equal(m(value, { state_not: s }), false, value + " state_not " + s);
      assert.equal(m(value, { state: ["eco", s] }), true);
      assert.equal(m(value, { state_not: ["eco", s] }), false);
    }
    for (const s of other) {
      assert.equal(m(value, { state: s }), false, value + " is not " + s);
      assert.equal(m(value, { state_not: s }), true);
    }
  }
  // only a real boolean: a text or a number equals itself only
  assert.equal(m("true", { state: "on" }), false);
  assert.equal(m("on", { state: "true" }), false);
  assert.equal(m(1, { state: ["on", "true"] }), false);
});
