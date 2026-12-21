import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const codes = (r) => r.errors.map((e) => e.code);
const sym = (o) => U.normalizeConfig({ symbols: [Object.assign({ type: "pump", x: 10, y: 20 }, o)] });

test("empty and default config", () => {
  const r = U.normalizeConfig({});
  assert.deepEqual(r.errors, []);
  assert.equal(r.fatal, undefined);
  const { customDefs, ...rest } = r.config;
  assert.deepEqual(Object.keys(customDefs), []);
  assert.deepEqual(rest, {
    schema: 1,
    title: null,
    canvas: { width: 800, height: 450, background: "none", grid: 10 },
    options: { animations: true, show_unavailable: true, action_handler: "auto", alarm_blink: true, alarm_summary: false, symbol_style: "flat" },
    pipes: [], symbols: [], labels: [], texts: [], bells: []
  });
});

test("never throws on hostile input", () => {
  const inputs = [
    null, undefined, 0, NaN, "str", true, [], [1, 2], () => 1, Symbol("x"), new Date(), new Map(),
    JSON.parse('{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":2}},"symbols":[{"__proto__":{"x":1},"type":"pump","x":1,"y":1,"params":{"__proto__":{"p":1},"constructor":1}}]}'),
    { symbols: "x", labels: 5, texts: null, pipes: {} },
    { symbols: [null, 1, "a", [], undefined, { type: 5 }, { type: "pump" }, { type: "pump", x: NaN, y: Infinity }] },
    { canvas: "x", options: [], title: {}, schema: "abc" },
    { canvas: { width: NaN, height: "x", background: 5 }, options: { animations: "yes", action_handler: 4 } },
    { symbols: new Array(100000).fill({ type: "pump", x: 1, y: 1 }) },
    { labels: new Array(1e5).fill(null), texts: new Array(1e5).fill(1), pipes: new Array(1e5).fill([]) },
    { pipes: [{ points: new Array(1e6).fill([1, 1]) }] },
    { symbols: [{ type: "pump", x: 1, y: 1, state_rules: new Array(1e5).fill({ when: { state: new Array(1e5).fill("a") }, look: "running" }) }] },
    { symbols: [{ type: "pump", x: 1, y: 1, tap_action: { action: "toggle", data: (() => { const o = {}; let c = o; for (let i = 0; i < 1e4; i++) c = c.a = {}; return o; })() } }] }
  ];
  const circ = { type: "pump", x: 1, y: 1 };
  circ.params = circ;
  inputs.push({ symbols: [circ] });
  const getter = { get symbols() { throw new Error("boom"); } };
  inputs.push(getter);
  for (const i of inputs) {
    const r = U.normalizeConfig(i);
    assert.equal(typeof r.config, "object");
    assert.ok(Array.isArray(r.errors));
    assert.ok(r.errors.length <= 200);
  }
  assert.equal(({}).polluted, undefined);
});

test("fatal only for non-objects", () => {
  for (const v of [null, undefined, 5, "x", [], [{}]]) {
    const r = U.normalizeConfig(v);
    assert.equal(r.fatal, true);
    assert.equal(r.errors[0].code, "not_object");
    assert.equal(r.config.schema, 1);
  }
  assert.equal(U.normalizeConfig({}).fatal, undefined);
  const g = U.normalizeConfig({ get symbols() { throw new Error("x"); } });
  assert.equal(g.errors[0].code, "internal");
});

test("size caps", () => {
  const r = U.normalizeConfig({
    symbols: new Array(600).fill(0).map((_, i) => ({ type: "pump", x: i, y: 0 })),
    pipes: [{ points: new Array(800).fill(0).map((_, i) => [i, i]) }]
  });
  assert.equal(r.config.symbols.length, 500);
  assert.equal(r.config.pipes[0].points.length, 500);
  assert.equal(r.errors.filter((e) => e.code === "too_many").length, 2);
  assert.equal(r.errors.map((e) => e.path).sort().join(), "pipes[0].points,symbols");
});

test("forbidden keys are not copied", () => {
  const raw = JSON.parse('{"__proto__":{"a":1},"symbols":[{"type":"pump","x":1,"y":1,"params":{"__proto__":{"z":1},"constructor":{"c":1},"prototype":1,"ok":{"__proto__":1,"fine":2}},"tap_action":{"action":"perform-action","perform_action":"light.turn_on","data":{"__proto__":{"q":1},"brightness":5},"target":{"constructor":1,"entity_id":"light.a"}}}]}');
  const s = U.normalizeConfig(raw).config.symbols[0];
  assert.deepEqual(s.params, { ok: { fine: 2 } });
  assert.deepEqual(s.tap_action.data, { brightness: 5 });
  assert.deepEqual(s.tap_action.target, { entity_id: "light.a" });
  assert.equal(Object.prototype.hasOwnProperty.call(s.params, "__proto__"), false);
  assert.equal(({}).z, undefined);
});

test("schema versions", () => {
  assert.deepEqual(codes(U.normalizeConfig({ schema: 1 })), []);
  const r = U.normalizeConfig({ schema: 2, symbols: [{ type: "pump", x: 1, y: 1 }] });
  assert.deepEqual(codes(r), ["unsupported_schema"]);
  assert.equal(r.errors[0].params.schema, 2);
  assert.equal(r.config.symbols.length, 1);
  assert.equal(r.config.schema, 1);
  assert.deepEqual(codes(U.normalizeConfig({ schema: "x" })), ["bad_value"]);
  assert.equal(U.migrateConfig(5), 5);
});

test("unknown keys are ignored silently", () => {
  const r = U.normalizeConfig({ foo: 1, type: "custom:hvac-drawer-card" });
  assert.deepEqual(r.errors, []);
  assert.equal("foo" in r.config, false);
});

test("options.symbol_style validates flat, modern and illustrated", () => {
  assert.equal(U.normalizeConfig({}).config.options.symbol_style, "flat");
  const m = U.normalizeConfig({ options: { symbol_style: "modern" } });
  assert.deepEqual(m.errors, []);
  assert.equal(m.config.options.symbol_style, "modern");
  const i = U.normalizeConfig({ options: { symbol_style: "illustrated" } });
  assert.deepEqual(i.errors, []);
  assert.equal(i.config.options.symbol_style, "illustrated");
  const bad = U.normalizeConfig({ options: { symbol_style: "neon" } });
  assert.deepEqual(codes(bad), ["bad_value"]);
  assert.equal(bad.config.options.symbol_style, "flat");
});

test("canvas, options, title", () => {
  const r = U.normalizeConfig({ title: "Kazánkör", canvas: { width: 1200, height: 5, background: "card" }, options: { animations: false, show_unavailable: false, action_handler: "hass" } });
  assert.equal(r.config.title, "Kazánkör");
  assert.deepEqual(r.config.canvas, { width: 1200, height: 10, background: "card", grid: 10 });
  assert.deepEqual(r.config.options, { animations: false, show_unavailable: false, action_handler: "hass", alarm_blink: true, alarm_summary: false, symbol_style: "flat" });
  assert.deepEqual(r.errors, []);
  assert.equal(U.normalizeConfig({ canvas: { width: 99999 } }).config.canvas.width, 10000);
  assert.equal(U.normalizeConfig({ canvas: { grid: 5 } }).config.canvas.grid, 5);
  assert.equal(U.normalizeConfig({ canvas: { grid: 0 } }).config.canvas.grid, 1);
  assert.deepEqual(U.normalizeConfig({ canvas: { grid: "x" } }).errors.map((e) => e.code), ["bad_value"]);
  const bad = U.normalizeConfig({ canvas: { width: "abc", background: "red" }, options: { animations: "yes", action_handler: "x" } });
  assert.equal(bad.config.canvas.width, 800);
  assert.equal(bad.config.canvas.background, "none");
  assert.equal(bad.config.options.animations, true);
  assert.equal(bad.config.options.action_handler, "auto");
  assert.equal(bad.errors.length, 4);
  assert.equal(U.normalizeConfig({ canvas: { width: "640" } }).config.canvas.width, 640);
});

test("auto ids and duplicate ids", () => {
  const r = U.normalizeConfig({
    symbols: [{ type: "pump", x: 1, y: 1 }, { id: "s2", type: "pump", x: 1, y: 1 }, { type: "pump", x: 1, y: 1 }, { id: "s2", type: "pump", x: 1, y: 1 }, { id: "bad id!", type: "pump", x: 1, y: 1 }],
    pipes: [{ points: [[0, 0], [1, 1]] }],
    labels: [{ x: 1, y: 1 }],
    texts: [{ x: 1, y: 1, text: "a" }]
  });
  const ids = r.config.symbols.map((s) => s.id);
  assert.equal(new Set(ids).size, 5);
  assert.equal(ids[0], "s1");
  assert.equal(ids[1], "s2");
  assert.equal(ids[3] === "s2", false);
  assert.deepEqual(codes(r).filter((c) => c === "dup_id").length, 1);
  assert.equal(r.config.pipes[0].id, "p1");
  assert.equal(r.config.labels[0].id, "l1");
  assert.equal(r.config.texts[0].id, "t1");
});

test("auto ids skip later explicit ids without false dup_id", () => {
  const r = U.normalizeConfig({
    symbols: [
      { type: "pump", x: 1, y: 1 },
      { id: "s1", type: "pump", x: 2, y: 2 }
    ],
    pipes: [
      { points: [[0, 0], [1, 1]] },
      { id: "p1", points: [[2, 2], [3, 3]] }
    ]
  });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.config.symbols.map((s) => s.id), ["s2", "s1"]);
  assert.deepEqual(r.config.pipes.map((p) => p.id), ["p2", "p1"]);
});

test("multiple auto ids interleaved with explicit ids", () => {
  const r = U.normalizeConfig({
    symbols: [
      { type: "pump", x: 1, y: 1 },
      { id: "s1", type: "pump", x: 2, y: 2 },
      { type: "pump", x: 3, y: 3 },
      { id: "s3", type: "pump", x: 4, y: 4 },
      { type: "pump", x: 5, y: 5 }
    ]
  });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.config.symbols.map((s) => s.id), ["s2", "s1", "s4", "s3", "s5"]);
});

test("real duplicate explicit ids report dup_id and avoid colliding with later explicit ids", () => {
  const r = U.normalizeConfig({
    symbols: [
      { id: "s1", type: "pump", x: 1, y: 1 },
      { id: "s1", type: "pump", x: 2, y: 2 },
      { id: "s2", type: "pump", x: 3, y: 3 }
    ]
  });
  assert.deepEqual(r.errors, [{ path: "symbols[1].id", code: "dup_id", params: { id: "s1" } }]);
  assert.deepEqual(r.config.symbols.map((s) => s.id), ["s1", "s3", "s2"]);
});

test("auto ids still avoid explicit id of a dropped element", () => {
  const r = U.normalizeConfig({
    symbols: [
      { type: "pump", x: 1, y: 1 },
      { id: "s1", type: "pump" }
    ]
  });
  assert.deepEqual(codes(r), ["bad_coord"]);
  assert.deepEqual(r.config.symbols.map((s) => s.id), ["s2"]);
});

test("symbol: required fields drop the element, others are kept", () => {
  const r = U.normalizeConfig({
    symbols: [
      { x: 1, y: 1 },
      { type: "Bad Type", x: 1, y: 1 },
      { type: "pump", x: "a", y: 1 },
      { type: "pump", y: 1 },
      { type: "pump", x: 1, y: 2, id: "ok" }
    ]
  });
  assert.deepEqual(r.config.symbols.map((s) => s.id), ["ok"]);
  assert.deepEqual(codes(r), ["bad_type", "bad_type", "bad_coord", "bad_coord"]);
  assert.equal(r.errors[2].path, "symbols[2]");
  assert.equal(r.errors[0].path, "symbols[0].type");
});

test("symbol defaults", () => {
  const s = sym({}).config.symbols[0];
  assert.deepEqual(
    { ...s, tap_action: s.tap_action, hold_action: s.hold_action, double_tap_action: s.double_tap_action },
    {
      id: "s1", type: "pump", x: 10, y: 20, rotation: 0, scale: 1, mirror: false, entity: null, name: null,
      attribute: null, state_rules: [], manual: null, position: null, alarm: null, probe: null, params: {},
      tap_action: { action: "none" }, hold_action: { action: "none" }, double_tap_action: { action: "none" }
    }
  );
});

test("symbol: action defaults depend on entity", () => {
  const s = sym({ entity: "switch.kazan_kor1_szivattyu" }).config.symbols[0];
  assert.deepEqual(s.tap_action, { action: "more-info" });
  assert.deepEqual(s.hold_action, { action: "more-info" });
  assert.deepEqual(s.double_tap_action, { action: "none" });
  const l = U.normalizeConfig({ labels: [{ x: 1, y: 1, entity: "sensor.a" }, { x: 1, y: 1 }] }).config.labels;
  assert.equal(l[0].tap_action.action, "more-info");
  assert.equal(l[1].tap_action.action, "none");
  const t = U.normalizeConfig({ texts: [{ x: 1, y: 1, text: "a", tap_action: { action: "toggle" } }] }).config.texts[0];
  assert.equal(t.tap_action.action, "toggle");
  assert.equal(t.hold_action.action, "none");
});

test("symbol: rotation, scale, mirror, entity, attribute, name", () => {
  const f = (o) => sym(o).config.symbols[0];
  assert.equal(f({ rotation: 90 }).rotation, 90);
  assert.equal(f({ rotation: -90 }).rotation, 270);
  assert.equal(f({ rotation: 360 }).rotation, 0);
  assert.equal(f({ rotation: "180" }).rotation, 180);
  assert.equal(f({ rotation: 45 }).rotation, 45);
  assert.equal(f({ rotation: -45 }).rotation, 315);
  assert.equal(f({ rotation: 22.5 }).rotation, 22.5);
  assert.equal(f({ rotation: 405 }).rotation, 45);
  assert.equal(f({ rotation: "abc" }).rotation, 0);
  assert.deepEqual(codes(sym({ rotation: "abc" })), ["bad_value"]);
  assert.equal(f({ scale: 100 }).scale, 10);
  assert.equal(f({ scale: 0 }).scale, 0.1);
  assert.equal(f({ scale: "x" }).scale, 1);
  assert.deepEqual(codes(sym({ scale: "x" })), ["bad_value"]);
  assert.equal(f({ mirror: true }).mirror, true);
  assert.equal(f({ mirror: "yes" }).mirror, false);
  assert.equal(f({ entity: "Not An Entity" }).entity, null);
  assert.deepEqual(codes(sym({ entity: "Not An Entity" })), ["bad_entity"]);
  assert.equal(f({ attribute: "current_temperature" }).attribute, "current_temperature");
  assert.equal(f({ attribute: "a b" }).attribute, null);
  assert.equal(f({ name: "K1 szivattyú" }).name, "K1 szivattyú");
  assert.equal(f({ name: 5 }).name, null);
  assert.equal(f({ name: "x".repeat(500) }).name.length, 100);
  assert.deepEqual(f({ probe: [120, 240] }).probe, [120, 240]);
  assert.equal(f({ probe: "bad" }).probe, null);
  assert.deepEqual(codes(sym({ probe: "bad" })), ["bad_value"]);
  assert.equal(f({ probe: [10] }).probe, null);
  assert.deepEqual(codes(sym({ probe: [10] })), ["bad_value"]);
});

test("symbol: manual and position scaling", () => {
  const f = (o) => sym(o).config.symbols[0];
  assert.deepEqual(f({ manual: { entity: "binary_sensor.kezi" } }).manual, { entity: "binary_sensor.kezi" });
  assert.equal(f({ manual: { entity: "bad" } }).manual, null);
  assert.equal(f({ manual: "binary_sensor.kezi" }).manual, null);
  assert.deepEqual(f({ position: {} }).position, { attribute: null, min: 0, max: 100 });
  assert.deepEqual(f({ position: { attribute: "current_position", min: "10", max: 50 } }).position, { attribute: "current_position", min: 10, max: 50 });
  assert.deepEqual(f({ position: { min: 5, max: 5 } }).position, { attribute: null, min: 0, max: 100 });
  assert.deepEqual(codes(sym({ position: { min: 5, max: 5 } })), ["bad_value"]);
  assert.equal(f({ position: "x" }).position, null);
  assert.equal(f({ position: null }).position, null);
});

test("symbol: params cloned", () => {
  const raw = { circuits: 4, nested: { a: [1, 2] } };
  const s = sym({ params: raw }).config.symbols[0];
  assert.deepEqual(s.params, raw);
  assert.notEqual(s.params, raw);
  assert.deepEqual(sym({ params: "x" }).config.symbols[0].params, {});
});

test("state_rules: every when key survives, bad ones reported", () => {
  const rules = [
    { when: { state: "on" }, look: "running" },
    { when: { state: ["heat", "auto"], state_not: "off" }, look: "heating" },
    { when: { above: "80", below: 100 }, look: "warning" },
    { when: { attribute: "hvac_action", state: "cooling" }, look: "cooling" },
    { when: { entity: "binary_sensor.x", state: true }, look: "fault" },
    { when: { unavailable: true }, look: "unavailable" },
    { look: "idle" },
    { when: { state: "on" }, look: "nonsense" },
    { when: "str", look: "off" },
    { when: { above: "abc" }, look: "off" },
    { when: { entity: "bad", unavailable: "x", attribute: "a b" }, look: "off" },
    null
  ];
  const r = sym({ state_rules: rules });
  const out = r.config.symbols[0].state_rules;
  assert.deepEqual(out.slice(0, 7), [
    { when: { state: "on" }, look: "running" },
    { when: { state: ["heat", "auto"], state_not: "off" }, look: "heating" },
    { when: { above: 80, below: 100 }, look: "warning" },
    { when: { attribute: "hvac_action", state: "cooling" }, look: "cooling" },
    { when: { entity: "binary_sensor.x", state: "on" }, look: "fault" },
    { when: { unavailable: true }, look: "unavailable" },
    { when: {}, look: "idle" }
  ]);
  assert.equal(out.length, 7);
  assert.deepEqual(codes(r).sort(), ["bad_element", "bad_look", "bad_when", "bad_when", "bad_when", "bad_when", "bad_when"].sort());
  assert.deepEqual(codes(sym({ state_rules: "x" })), ["bad_list"]);
  assert.equal(sym({ state_rules: [{ when: { state: false }, look: "off" }] }).config.symbols[0].state_rules[0].when.state, "off");
  assert.equal(sym({ state_rules: new Array(500).fill({ look: "off" }) }).config.symbols[0].state_rules.length, 50);
});

test("state_rules: selector-only when conditions are rejected, empty and full conditions allowed", () => {
  const bad = sym({
    state_rules: [
      { when: { attribute: "x" }, look: "fault" },
      { when: { entity: "sensor.a" }, look: "fault" },
      { when: { entity: "sensor.a", attribute: "x" }, look: "fault" }
    ]
  });
  assert.deepEqual(bad.config.symbols[0].state_rules, []);
  assert.deepEqual(
    bad.errors.map((e) => [e.path, e.code]),
    [
      ["symbols[0].state_rules[0].when", "bad_when"],
      ["symbols[0].state_rules[1].when", "bad_when"],
      ["symbols[0].state_rules[2].when", "bad_when"]
    ]
  );

  const ok = sym({
    state_rules: [
      { when: {}, look: "running" },
      { when: { attribute: "hvac_action", state: "heating" }, look: "heating" },
      { when: { entity: "sensor.a", above: 80 }, look: "warning" },
      { when: { entity: "sensor.a", attribute: "temp", below: 10 }, look: "cooling" },
      { when: { entity: "sensor.a", unavailable: true }, look: "unavailable" }
    ]
  });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.config.symbols[0].state_rules.length, 5);
  assert.deepEqual(ok.config.symbols[0].state_rules[0], { when: {}, look: "running" });
  assert.deepEqual(ok.config.symbols[0].state_rules[1], { when: { attribute: "hvac_action", state: "heating" }, look: "heating" });
});

test("pipe: defaults, points, colors", () => {
  const f = (o) => U.normalizeConfig({ pipes: [Object.assign({ points: [[0, 0], [10, 0]] }, o)] });
  const p = f({}).config.pipes[0];
  assert.deepEqual(p, { id: "p1", medium: "generic", points: [[0, 0], [10, 0]], width: 6, color: null, flow: null, dashed: false });
  assert.equal(f({ medium: "supply" }).config.pipes[0].medium, "supply");
  assert.equal(f({ width: 100 }).config.pipes[0].width, 40);
  assert.equal(f({ width: 0 }).config.pipes[0].width, 1);
  assert.equal(f({ flow: "binary_sensor.kazan_kor1_aramlas" }).config.pipes[0].flow, "binary_sensor.kazan_kor1_aramlas");
  assert.equal(f({ dashed: true }).config.pipes[0].dashed, true);
  for (const c of ["#fff", "#ff00aa", "#ff00aa80", "red", "rgb(1, 2, 3)", "rgba(1,2,3,0.5)", "hsl(120deg 50% 50%)", "var(--error-color)"]) {
    assert.equal(f({ color: c }).config.pipes[0].color, c, c);
  }
  for (const c of ["url(javascript:1)", "red; background:url(x)", "var(--a);x", "expression(1)", "rgb(1,2,3);x", "#12", "<b>", 5, "var(--a, url(x))"]) {
    const r = f({ color: c });
    assert.equal(r.config.pipes[0].color, null, String(c));
    assert.deepEqual(codes(r), ["bad_color"]);
  }
});

test("pipe: bad points drop the pipe", () => {
  for (const pts of [undefined, "x", [], [[1, 1]], [[1, 1], [2]], [[1, 1], ["a", 2]], [[1, 1], null]]) {
    const r = U.normalizeConfig({ pipes: [{ points: pts }, { points: [[0, 0], [1, 1]], id: "good" }] });
    assert.deepEqual(r.config.pipes.map((p) => p.id), ["good"], JSON.stringify(pts));
    assert.deepEqual(codes(r), ["bad_points"]);
  }
});

test("label defaults and options", () => {
  const l = U.normalizeConfig({ labels: [{ x: 5, y: 6, entity: "sensor.a", precision: 2.7, prefix: "T=", suffix: "°C", size: 1000, anchor: "end" }] }).config.labels[0];
  assert.equal(l.precision, 3);
  assert.equal(l.prefix, "T=");
  assert.equal(l.suffix, "°C");
  assert.equal(l.size, 200);
  assert.equal(l.anchor, "end");
  const d = U.normalizeConfig({ labels: [{ x: 5, y: 6 }] }).config.labels[0];
  assert.deepEqual({ ...d, tap_action: null, hold_action: null, double_tap_action: null }, {
    id: "l1", x: 5, y: 6, entity: null, attribute: null, precision: null, prefix: "", suffix: null, size: 14, anchor: "middle", state_rules: [], sparkline: null,
    tap_action: null, hold_action: null, double_tap_action: null
  });
  assert.equal(U.normalizeConfig({ labels: [{ x: 1, y: 1, precision: 99 }] }).config.labels[0].precision, 6);
  assert.equal(U.normalizeConfig({ labels: [{ x: 1, y: 1, precision: -3 }] }).config.labels[0].precision, 0);
  const bad = U.normalizeConfig({ labels: [{ x: 1, y: 1, precision: "x", anchor: "left" }, { y: 1 }] });
  assert.equal(bad.config.labels.length, 1);
  assert.equal(bad.config.labels[0].precision, null);
  assert.equal(bad.config.labels[0].anchor, "middle");
  assert.deepEqual(codes(bad), ["bad_value", "bad_value", "bad_coord"]);
});

test("text defaults", () => {
  const t = U.normalizeConfig({ texts: [{ x: 1, y: 2, text: "Kazánkör" }, { x: 1, y: 2, text: 42, weight: "bold", anchor: "end", size: 18 }, { x: 1, y: 2 }, { x: 1, y: 2, text: {} }] });
  assert.equal(t.config.texts.length, 2);
  assert.equal(t.config.texts[0].size, 16);
  assert.equal(t.config.texts[0].anchor, "start");
  assert.equal(t.config.texts[0].weight, "normal");
  assert.equal(t.config.texts[1].text, "42");
  assert.equal(t.config.texts[1].weight, "bold");
  assert.equal(t.config.texts[1].anchor, "end");
  assert.deepEqual(codes(t), ["bad_value", "bad_value"]);
  assert.equal(U.normalizeConfig({ texts: [{ x: 1, y: 1, text: "x".repeat(900) }] }).config.texts[0].text.length, 500);
});

test("normalizeAction: accepted forms", () => {
  const n = (a, d) => U.normalizeAction(a, d || { action: "none" });
  assert.deepEqual(n({ action: "none" }, { action: "toggle" }), { action: "none" });
  assert.deepEqual(n(undefined, { action: "more-info" }), { action: "more-info" });
  assert.deepEqual(n(null, { action: "more-info" }), { action: "more-info" });
  assert.deepEqual(n({ action: "toggle", entity: "switch.a", confirmation: true }), { action: "toggle", entity: "switch.a", confirmation: true });
  assert.deepEqual(n({ action: "more-info", entity: "bad" }), { action: "more-info" });
  assert.deepEqual(
    n({ action: "toggle", confirmation: { text: "Biztos?", exemptions: [{ user: "abc" }, { user: 5 }, null] } }),
    { action: "toggle", confirmation: { text: "Biztos?", exemptions: [{ user: "abc" }] } }
  );
  assert.deepEqual(n({ action: "toggle", confirmation: "yes" }), { action: "toggle" });
  assert.deepEqual(n({ action: "navigate", navigation_path: "/lovelace/fűtés" }), { action: "navigate", navigation_path: "/lovelace/fűtés" });
  assert.deepEqual(n({ action: "url", url_path: "https://example.com/a?b=1" }), { action: "url", url_path: "https://example.com/a?b=1" });
  assert.deepEqual(n({ action: "url", url_path: "http://example.com" }), { action: "url", url_path: "http://example.com" });
  assert.deepEqual(n({ action: "url", url_path: "/local/manual.pdf" }), { action: "url", url_path: "/local/manual.pdf" });
  assert.deepEqual(
    n({ action: "perform-action", perform_action: "light.turn_on", data: { brightness: 5 }, target: { entity_id: "light.a" } }),
    { action: "perform-action", perform_action: "light.turn_on", data: { brightness: 5 }, target: { entity_id: "light.a" } }
  );
  assert.deepEqual(n({ action: "fire-dom-event", browser_mod: { command: "x" } }), { action: "fire-dom-event", browser_mod: { command: "x" } });
});

test("normalizeAction: call-service becomes perform-action", () => {
  assert.deepEqual(
    U.normalizeAction({ action: "call-service", service: "climate.set_temperature", service_data: { temperature: 21 }, target: { entity_id: "climate.a" } }, { action: "none" }),
    { action: "perform-action", perform_action: "climate.set_temperature", data: { temperature: 21 }, target: { entity_id: "climate.a" } }
  );
  assert.equal(U.normalizeAction({ action: "call-service", service: "bad service" }, { action: "none" }).action, "none");
});

test("normalizeAction: dangerous or invalid actions rejected", () => {
  const seen = [];
  const cb = (code, params) => seen.push([code, params.action]);
  const def = { action: "more-info" };
  for (const a of [
    { action: "url", url_path: "javascript:alert(1)" },
    { action: "url", url_path: " javascript:alert(1)" },
    { action: "url", url_path: "JAVASCRIPT:alert(1)" },
    { action: "url", url_path: "data:text/html,x" },
    { action: "url", url_path: "https://a b" },
    { action: "url", url_path: "//evil.example/x" },
    { action: "url", url_path: "/foo\\bar" },
    { action: "url", url_path: "/foo bar" },
    { action: "url" },
    { action: "navigate", navigation_path: "javascript:alert(1)" },
    { action: "navigate", navigation_path: "//evil.example" },
    { action: "navigate", navigation_path: "lovelace/x" },
    { action: "navigate" },
    { action: "eval" },
    { action: 5 },
    {},
    "toggle",
    42,
    ["toggle"]
  ]) {
    assert.deepEqual(U.normalizeAction(a, def, cb), def, JSON.stringify(a));
  }
  assert.equal(seen.length, 19);
  assert.ok(seen.every((s) => s[0] === "bad_action"));
  const r = U.normalizeConfig({ symbols: [{ type: "pump", x: 1, y: 1, entity: "switch.a", tap_action: { action: "url", url_path: "javascript:alert(1)" }, hold_action: { action: "nope" } }] });
  assert.equal(r.config.symbols[0].tap_action.action, "more-info");
  assert.deepEqual(r.errors.map((e) => [e.path, e.code]), [["symbols[0].tap_action", "bad_action"], ["symbols[0].hold_action", "bad_action"]]);
  assert.ok(!JSON.stringify(r.config).includes("javascript"));
});

test("CFG_SOURCE_PATH keeps the raw index of kept elements", () => {
  const r = U.normalizeConfig({ symbols: [{ type: "pump", x: 1, y: 1 }, { type: "pump" }, { type: "pump", x: 2, y: 2 }] });
  assert.equal(r.config.symbols.length, 2);
  assert.equal(U.CFG_SOURCE_PATH.get(r.config.symbols[0]), "symbols[0]");
  assert.equal(U.CFG_SOURCE_PATH.get(r.config.symbols[1]), "symbols[2]");
  assert.deepEqual(Object.keys(r.config.symbols[1]).includes("_src"), false);
});
