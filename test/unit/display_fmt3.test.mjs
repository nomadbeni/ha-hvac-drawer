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

test("display tapKinds (#74): unsupported tap kinds are filtered before the 40-tap limit", () => {
  const symbols = [];
  // 15 number + 10 select symbols placed BEFORE 40 toggle symbols.
  for (let i = 0; i < 15; i++) {
    symbols.push({ id: "num" + i, type: "thermostat", x: 60 + (i % 10) * 110, y: 60 + Math.floor(i / 10) * 90, entity: "number.alapjel_" + i });
  }
  for (let i = 0; i < 10; i++) {
    symbols.push({ id: "sel" + i, type: "controller", x: 60 + i * 110, y: 240, entity: "select.mod_" + i });
  }
  for (let i = 0; i < 40; i++) {
    symbols.push({
      id: "sw" + i,
      type: "pump",
      x: 60 + (i % 10) * 110,
      y: 330 + Math.floor(i / 10) * 85,
      entity: "switch.kor_" + i,
      tap_action: { action: "toggle" },
    });
  }
  const cfg = U.normalizeConfig({ schema: 1, canvas: { width: 1200, height: 680 }, symbols }).config;

  // Integration accepting only toggle: all 40 toggle taps survive, no tap_limit.
  const onlyToggle = U.displayCompile(cfg, { width: 1200, height: 680, states: {}, tapKinds: ["toggle"] });
  assert.equal(onlyToggle.taps.length, 40);
  assert.ok(onlyToggle.taps.every((t) => !t.kind && t.entity.startsWith("switch.kor_")));
  const leftToggle = onlyToggle.warnings.find((w) => w.code === "tap_kind_left");
  assert.equal(leftToggle.count, 25);
  assert.equal(onlyToggle.warnings.find((w) => w.code === "tap_limit"), undefined);

  // Integration accepting toggle + select (pre-#57 fmt 3): 15 number dropped first,
  // leaving 10 select + 30 toggle (40 total) and only 10 toggle hit tap_limit.
  const noNumber = U.displayCompile(cfg, { width: 1200, height: 680, states: {}, tapKinds: ["toggle", "select"] });
  assert.equal(noNumber.taps.length, 40);
  assert.equal(noNumber.taps.filter((t) => t.kind === "select").length, 10);
  assert.equal(noNumber.taps.filter((t) => !t.kind).length, 30);
  assert.equal(noNumber.warnings.find((w) => w.code === "tap_kind_left").count, 15);
  assert.equal(noNumber.warnings.find((w) => w.code === "tap_limit").count, 10);

  // Integration accepting no tap kinds at all: every tap is reported as tap_kind_left.
  const none = U.displayCompile(cfg, { width: 1200, height: 680, states: {}, tapKinds: [] });
  assert.equal(none.taps.length, 0);
  assert.equal(none.warnings.find((w) => w.code === "tap_kind_left").count, 65);
  assert.equal(none.warnings.find((w) => w.code === "tap_limit"), undefined);

  // Omitted tapKinds keeps all kinds (backward compatible).
  const all = U.displayCompile(cfg, { width: 1200, height: 680, states: {} });
  assert.equal(all.taps.length, 40);
  assert.equal(all.taps.filter((t) => t.kind === "number").length, 15);
  assert.equal(all.taps.filter((t) => t.kind === "select").length, 10);
  assert.equal(all.taps.filter((t) => !t.kind).length, 15);
  assert.equal(all.warnings.find((w) => w.code === "tap_kind_left"), undefined);
  assert.equal(all.warnings.find((w) => w.code === "tap_limit").count, 25);
});

test("display tapKinds (#74): filtered taps do not trigger false tap_over warnings", () => {
  const cfg = U.normalizeConfig({
    schema: 1,
    canvas: { width: 400, height: 200 },
    symbols: [
      { id: "num1", type: "thermostat", x: 100, y: 100, entity: "number.hmv_alapjel" },
      { id: "sw1", type: "pump", x: 100, y: 100, entity: "switch.hmv_szivattyu", tap_action: { action: "toggle" } },
    ],
  }).config;
  const full = U.displayCompile(cfg, { width: 400, height: 200, states: {} });
  assert.ok(full.warnings.some((w) => w.code === "tap_over"));
  const filtered = U.displayCompile(cfg, { width: 400, height: 200, states: {}, tapKinds: ["toggle"] });
  assert.equal(filtered.taps.length, 1);
  assert.equal(filtered.warnings.find((w) => w.code === "tap_over"), undefined);
  assert.deepEqual(filtered.warnings.find((w) => w.code === "tap_kind_left").ids, ["num1"]);
});

// 87 values, 4 bent flow pipes and a pump: fits as fmt 2, but not as fmt 3 with every second arrow.
function nearLimit(n, opts) {
  const labels = Array.from({ length: n }, (_, i) => ({ id: "l" + i, x: 40 + (i % 10) * 125, y: 30 + Math.floor(i / 10) * 60, entity: "sensor.a" + i }));
  const pipes = [0, 1, 2, 3].map((i) => ({ id: "p" + i, points: [[20, 620 + i * 40], [640, 620 + i * 40], [640, 640 + i * 40], [1260, 640 + i * 40]], flow: "switch.f" + i }));
  const symbols = [{ id: "sz", type: "pump", x: 1200, y: 760, entity: "switch.sz" }];
  const cfg = U.normalizeConfig({ canvas: { width: 1280, height: 800 }, labels, pipes, symbols }).config;
  const measure = (text, px) => text.length * px * 0.55;
  return U.displayCompile(cfg, Object.assign({ width: 1280, height: 800, states: {}, measure }, opts));
}

test("display: the byte budget is decided with the fmt that will be sent (#82)", () => {
  const p = nearLimit(87);
  const codes = p.warnings.map((w) => w.code);
  assert.ok(codes.includes("flow_second"), codes.join());
  assert.ok(!codes.includes("too_many_bytes"), String(p.bytes));
  assert.ok(p.bytes > 2300 && p.bytes <= 2400, String(p.bytes));
  assert.equal(p.bytes, U.displayWorstBytes(1280, 800, p.slots, p.taps, p.tinted, U.DISPLAY_FMT));
  // Nothing that could still be left out stays in a description that is too long.
  for (let n = 70; n <= 93; n++) {
    const q = nearLimit(n);
    // A refused drawing (ok: false) has nothing left in it.
    if (!q.ok || !q.warnings.some((w) => w.code === "too_many_bytes")) continue;
    assert.ok(q.warnings.some((w) => w.code === "flow_second"), "second arrows at " + n);
    assert.equal(q.tinted, false, "tint at " + n);
  }
});

test("display: an fmt 2 integration keeps what fits its shorter description (#82)", () => {
  const p = nearLimit(87, { fmt: 2 });
  assert.deepEqual(p.warnings.filter((w) => w.code === "flow_second" || w.code === "too_many_bytes"), []);
  assert.ok(p.bytes <= 2400, String(p.bytes));
});

// n values, optionally `pumps` named pumps that can be tapped, on 1280 x 800.
function valuesOnly(n, pumps, opts) {
  const labels = Array.from({ length: n }, (_, i) => ({ id: "l" + i, x: 40 + (i % 10) * 125, y: 30 + Math.floor(i / 10) * 60, entity: "sensor.a" + i }));
  const symbols = Array.from({ length: pumps }, (_, i) => ({ id: "s" + i, type: "pump", x: 150 + i * 300, y: 720, entity: "switch.s" + i, name: "Szivattyú " + i, tap_action: { action: "toggle" } }));
  const cfg = U.normalizeConfig({ canvas: { width: 1280, height: 800 }, labels, symbols }).config;
  const measure = (text, px) => text.length * px * 0.55;
  return U.displayCompile(cfg, Object.assign({ width: 1280, height: 800, states: {}, measure }, opts));
}

test("display: the early refusal is decided with the fmt that will be sent (#82)", () => {
  for (let n = 90; n <= 93; n++) {
    const v3 = valuesOnly(n, 0);
    assert.equal(v3.ok, false, "fmt 3, " + n + " values");
    assert.ok(v3.warnings[0].code === "too_many_bytes" && v3.warnings[0].bytes > 2400, String(v3.warnings[0].bytes));
    const v2 = valuesOnly(n, 0, { fmt: 2 });
    assert.equal(v2.ok, true, "fmt 2, " + n + " values");
    assert.ok(v2.bytes <= 2400, String(v2.bytes));
  }
});

test("display: names that are left out anyway do not cost the state colours (#82)", () => {
  const p = valuesOnly(86, 4);
  const codes = p.warnings.map((w) => w.code);
  assert.ok(codes.includes("tap_names_dropped"), codes.join());
  assert.ok(!codes.includes("tint_left") && !codes.includes("too_many_bytes"), codes.join());
  assert.equal(p.tinted, true);
  assert.ok(p.bytes <= 2400, String(p.bytes));
});
