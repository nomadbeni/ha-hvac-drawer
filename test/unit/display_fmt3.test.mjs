// Unit tests for hvac-display 3 helpers on the card side (src/display/wire.js).
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();

test("display fmt 3: displayCleanName strips delimiters and trims UTF-8 safely", () => {
  assert.equal(U.displayCleanName("Kazán|sziv\n1", 24, false), "Kazán sziv 1");
  assert.equal(U.displayCleanName("Hiba;1|2", 24, true), "Hiba 1 2");
  const trimmed = U.displayCleanName("ÁÉÍÓÖŐÚÜŰ".repeat(5), 24, false);
  assert.ok(U.displayBytes(trimmed) <= 24);
});

test("display fmt 3: displayPackD emits version 2 with trend flag, keeps version 1 for fmt 2", () => {
  const slots = [
    { k: "V", x: 10, y: 20, w: 60, size: 1, align: "l", trend: true },
    { k: "V", x: 10, y: 50, w: 60, size: 0, align: "r", trend: false },
  ];
  const taps = [{ x: 10, y: 10, w: 60, h: 60, confirm: true, name: "Kazán szivattyú" }];
  const d2 = U.displayPackD(400, 300, slots, taps, 2).join("");
  const d3 = U.displayPackD(400, 300, slots, taps, 3).join("");
  assert.ok(d2.startsWith("1"));
  assert.ok(d3.startsWith("2"));
  assert.ok(d3.includes("V0a0k1o1l1"));
  assert.ok(d3.includes("V0a1e1o0r0"));
});

test("display fmt 3: pack t/tn/an/a and worst-case byte estimate", () => {
  assert.deepEqual(U.displayPackT(["+", "-", "=", "."]), ["+-=."]);
  assert.deepEqual(U.displayPackTN(["Kazán szivattyú", "Szelep"]), ["Kazán szivattyú|Szelep"]);
  assert.deepEqual(U.displayPackAN([["Kazán hiba", "Sziv hiba"], ["Puffer"]]), ["Kazán hiba|Sziv hiba;Puffer"]);
  assert.deepEqual(U.displayPackA(["01", ""]), ["01|"]);

  const slots = [
    { k: "V", x: 10, y: 20, w: 60, size: 1, align: "l", trend: true },
    { k: "A", x: 100, y: 20, entities: ["binary_sensor.kazan_hiba"], names: ["Kazán hiba"] },
  ];
  const taps = [{ x: 10, y: 10, w: 60, h: 60, confirm: true, name: "Kazán szivattyú" }];
  const b2 = U.displayWorstBytes(400, 300, slots, taps, false, 2);
  const b3 = U.displayWorstBytes(400, 300, slots, taps, false, 3);
  assert.ok(b3 > b2, `expected fmt 3 budget (${b3}) > fmt 2 budget (${b2})`);
});

test("display fmt 3: displayWorstBytes measures UTF-8 bytes (Hungarian, CJK, emoji)", () => {
  const mkTaps = (name) => [{ x: 10, y: 10, w: 60, h: 60, confirm: true, name }];
  const ascii = U.displayWorstBytes(400, 300, [], mkTaps("AAAAAAAA"), false, 3);
  const hu = U.displayWorstBytes(400, 300, [], mkTaps("áááááááá"), false, 3);
  const cjk = U.displayWorstBytes(400, 300, [], mkTaps("温度温度温度温度"), false, 3);
  const emoji = U.displayWorstBytes(400, 300, [], mkTaps("🔥🔥"), false, 3);
  assert.equal(hu - ascii, 8, "8 two-byte Hungarian letters add 8 bytes");
  assert.equal(cjk - ascii, 16, "8 three-byte CJK chars add 16 bytes");
  assert.equal(emoji, ascii, "2 four-byte emoji equal 8 ASCII bytes in UTF-8");
});

test("display fmt 3: drop order (an/a -> t -> tn) triggers near 2400 UTF-8 bytes", () => {
  const labels = [];
  const states = {};
  for (let i = 0; i < 40; i++) {
    const eid = "sensor.puffer_zona_" + i + "_homerseklet";
    labels.push({ id: "l" + i, x: 60 + (i % 8) * 140, y: 40 + Math.floor(i / 8) * 90, entity: eid, precision: 1, sparkline: true });
    states[eid] = { state: "55.2", attributes: { unit_of_measurement: "°C" } };
  }
  const bells = [];
  for (let b = 0; b < 4; b++) {
    const ents = [];
    for (let k = 0; k < 6; k++) {
      const eid = "binary_sensor.kazan_hiba_" + b + "_" + k;
      ents.push(eid);
      states[eid] = { state: "off", attributes: { friendly_name: "ÁÉÍÓÖŐÚÜŰ" + b + k } };
    }
    bells.push({ id: "b" + b, x: 1180, y: 40 + b * 60, entities: ents });
  }
  const syms = [];
  for (let s = 0; s < 10; s++) {
    const eid = "switch.kazan_kor" + s + "_szivattyu";
    syms.push({ id: "s" + s, type: "pump", x: 100 + s * 100, y: 600, entity: eid, name: "ÁÉÍÓÖŐÚÜŰ" + s, tap_action: { action: "toggle" } });
    states[eid] = { state: "off", attributes: { friendly_name: "ÁÉÍÓÖŐÚÜŰ" + s } };
  }
  const res = U.normalizeConfig({ schema: 1, canvas: { width: 1200, height: 680 }, labels, bells, symbols: syms });
  const comp = U.displayCompile(res.config, { width: 1200, height: 680, states });
  const codes = comp.warnings.map((w) => w.code);
  assert.ok(codes.includes("alarm_names_dropped") || comp.bytes <= 2400, "budget respected or an/a dropped");
  // When alarm names are dropped, no A slot keeps `names`.
  if (codes.includes("alarm_names_dropped")) {
    assert.ok(comp.slots.filter((s) => s.k === "A").every((s) => s.names === undefined));
  }
});

test("display select picker (#52): select / input_select compiles as kind=select with flag 2", () => {
  const res = U.normalizeConfig({
    schema: 1,
    canvas: { width: 400, height: 200 },
    labels: [{ id: "sel1", x: 200, y: 100, entity: "select.keringteto_uzemmod" }],
  });
  const states = {
    "select.keringteto_uzemmod": { state: "Auto", attributes: { friendly_name: "Üzemmód", options: ["Ki", "Kézi", "Auto"] } },
  };
  const comp = U.displayCompile(res.config, { width: 400, height: 200, states });
  assert.equal(comp.taps.length, 1);
  assert.equal(comp.taps[0].kind, "select");
  assert.equal(comp.taps[0].confirm, false);
  assert.equal(comp.taps[0].name, "Üzemmód");
  const d = U.displayPackD(400, 200, comp.slots, comp.taps, 3).join("");
  assert.ok(d.endsWith("2"));
});

test("display number setpoint (#57): number / input_number compiles as kind=number with flag 3", () => {
  const res = U.normalizeConfig({
    schema: 1,
    canvas: { width: 400, height: 200 },
    symbols: [
      { id: "sym_num", type: "thermostat", x: 300, y: 100, entity: "input_number.futes_alapjel", name: "Fűtés alapjel" },
    ],
    labels: [
      { id: "num1", x: 100, y: 100, entity: "number.hmv_alapjel" },
      { id: "num_off", x: 200, y: 40, entity: "number.csak_olvasas", tap_action: { action: "none" } },
    ],
  });
  const states = {
    "number.hmv_alapjel": { state: "48.0", attributes: { friendly_name: "HMV alapjel", min: 30, max: 65, step: 0.5, unit_of_measurement: "°C" } },
    "input_number.futes_alapjel": { state: "21.5", attributes: { friendly_name: "Nappali", min: 15, max: 28, step: 0.5, unit_of_measurement: "°C" } },
    "number.csak_olvasas": { state: "10", attributes: { min: 0, max: 20, step: 1 } },
  };
  const comp = U.displayCompile(res.config, { width: 400, height: 200, states });
  assert.equal(comp.taps.length, 2);
  const byEnt = Object.fromEntries(comp.taps.map((t) => [t.entity, t]));
  assert.equal(byEnt["number.hmv_alapjel"].kind, "number");
  assert.equal(byEnt["number.hmv_alapjel"].confirm, false);
  assert.equal(byEnt["number.hmv_alapjel"].name, "HMV alapjel");
  assert.equal(byEnt["input_number.futes_alapjel"].kind, "number");
  assert.equal(byEnt["input_number.futes_alapjel"].name, "Fűtés alapjel");
  const d = U.displayPackD(400, 200, comp.slots, comp.taps, 3).join("");
  assert.ok(d.endsWith("3"));
});

test("display tap kinds (#57): the integration's tap_kinds, or what an older one knows", () => {
  assert.deepEqual(U.displayTapKinds({ tap_kinds: ["toggle", "select", "number", 7] }, 3), ["toggle", "select", "number"]);
  assert.deepEqual(U.displayTapKinds({ fmt: 3 }, 3), ["toggle", "select"]);
  assert.deepEqual(U.displayTapKinds({ fmt: 2 }, 2), ["toggle"]);
  assert.deepEqual(U.displayTapKinds(null, 3), ["toggle", "select"]);
});

test("display auto taps (#57, K-2): select / number only with the default or more-info tap_action", () => {
  const lab = (id, x, entity, tap_action) => Object.assign({ id, x, y: 100, entity }, tap_action ? { tap_action } : {});
  const res = U.normalizeConfig({
    schema: 1,
    canvas: { width: 600, height: 200 },
    labels: [
      lab("s_def", 40, "select.kazan_uzemmod"),
      lab("s_more", 110, "input_select.hmv_program", { action: "more-info" }),
      lab("s_toggle", 180, "select.kor1_mod", { action: "toggle" }),
      lab("s_nav", 250, "select.kor2_mod", { action: "navigate", navigation_path: "/futes" }),
      lab("n_toggle", 320, "number.puffer_alapjel", { action: "toggle" }),
      lab("n_call", 390, "input_number.kor1_alapjel", { action: "call-service", service: "input_number.increment" }),
      lab("n_none", 460, "number.hmv_alapjel", { action: "none" }),
    ],
  });
  const comp = U.displayCompile(res.config, { width: 600, height: 200, states: {} });
  assert.deepEqual(comp.taps.map((t) => [t.entity, t.kind]), [["select.kazan_uzemmod", "select"], ["input_select.hmv_program", "select"]]);
  const ids = (code) => (comp.warnings.find((w) => w.code === code) || { ids: [] }).ids.slice().sort();
  assert.deepEqual(ids("tap_domain"), ["n_toggle", "s_toggle"]);
  assert.deepEqual(ids("actions_omitted"), ["n_call", "s_nav"]);
});

test("display auto taps (#57, K-6): hold/double_tap non-default actions warn actions_omitted on select/number", () => {
  const res = U.normalizeConfig({
    schema: 1,
    canvas: { width: 400, height: 200 },
    labels: [
      { id: "n_hold", x: 100, y: 100, entity: "number.hmv_alapjel", hold_action: { action: "navigate", navigation_path: "/x" } },
      { id: "s_dbl", x: 260, y: 100, entity: "select.kazan_uzemmod", double_tap_action: { action: "toggle" } },
    ],
  });
  const comp = U.displayCompile(res.config, { width: 400, height: 200, states: {} });
  assert.deepEqual(comp.taps.map((t) => [t.entity, t.kind]), [
    ["number.hmv_alapjel", "number"],
    ["select.kazan_uzemmod", "select"],
  ]);
  const omitted = (comp.warnings.find((w) => w.code === "actions_omitted") || { ids: [] }).ids.slice().sort();
  assert.deepEqual(omitted, ["n_hold", "s_dbl"]);
});
