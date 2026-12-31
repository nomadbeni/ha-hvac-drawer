import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { load, readSource } from "./load.mjs";
import { text as vectorText } from "../../tools/display_vectors.mjs";

const U = load();
const ROOT = new URL("../../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8");
const fixtures = {};
vm.runInNewContext(read("test/fixtures/hybrid.js") + read("test/fixtures/display-workshop.js") + read("test/fixtures/display-big.js"), { window: fixtures });
const big = (n, valued) => JSON.parse(JSON.stringify(fixtures.HD_FIXTURES.big(n, valued)));
const FX = JSON.parse(JSON.stringify(fixtures.HD_FIXTURES));
const compile = (raw, o = {}) => U.displayCompile(U.normalizeConfig(raw).config, { width: 1228, height: 685, decimal: ",", states: {}, ...o });
const drawing = (o) => ({ canvas: { width: 400, height: 200 }, ...o });
const codes = (p) => p.warnings.map((w) => w.code);

test("shared vectors are generated from the current code", () => {
  assert.equal(read("test/fixtures/display-vectors.json"), vectorText);
});

test("vectors cover every kind, look character and packed text", () => {
  const v = JSON.parse(vectorText);
  assert.deepEqual(new Set(v.eval.map((c) => c.slot.k)), new Set(["V", "M", "P", "F", "A"]));
  const chars = new Set(v.eval.map((c) => c.state));
  for (const c of "-rxfwmuhcdi0oz") assert.ok(chars.has(c), "state " + c);
  assert.deepEqual(Object.keys(U.DISPLAY_LOOK_CHARS).sort(), U.LOOKS.slice().sort());
  for (const c of v.eval) assert.ok(Buffer.byteLength(c.wire) <= 12, c.name);
  for (const p of v.pack_v) {
    for (const piece of p.v) assert.ok(Buffer.byteLength(piece) <= 48, p.name);
    assert.equal(p.v.join("").split("|").length, Math.max(1, p.texts.length), p.name);
  }
  for (const p of v.pack_d) assert.ok(p.d.every((x) => /^[\x20-\x7e]{1,48}$/.test(x)), p.name);
});

test("manifold pipe ends use the ports of the set circuit count", () => {
  const end = (circuits, x) => compile(drawing({
    symbols: [{ id: "m", type: "manifold", x: 200, y: 100, scale: 2, params: { circuits } }],
    pipes: [{ id: "p", points: [[x, 20], [x, 0]], medium: "supply" }]
  })).art.pipes[0].ends[0];
  assert.ok(end(3, 200).n, "middle branch of 3 is a port");
  assert.equal(end(4, 200).n, null, "no branch in the middle of 4");
});

test("same-side manifold: branch ends are ports, the box follows the size", () => {
  const p = compile(drawing({
    canvas: { width: 800, height: 300 },
    symbols: [{ id: "m", type: "manifold", x: 400, y: 200, params: { layout: "same_side", circuits: 5, side: "right" } }],
    pipes: [[120, 160, 120, 60], [680, 160, 680, 60], [700, 190, 760, 190]].map((q, i) => ({ id: "p" + i, points: [[q[0], q[1]], [q[2], q[3]]] }))
  }));
  for (const q of p.art.pipes) assert.ok(q.ends[0] && q.ends[0].sym === "m" && q.ends[0].n, q.id);
  const m = p.art.symbols[0];
  assert.ok(Math.abs(m.box.x1 - m.box.x0 - 600 * p.scale) < 0.01);
});

test("slug", () => {
  assert.equal(U.displaySlug("Tanműhely fűtés"), "tanmuhely_futes");
  assert.equal(U.displaySlug("  --  "), "hvac");
  assert.equal(U.displaySlug("a".repeat(23) + " b"), "a".repeat(23));
  assert.equal(U.displaySlug("ŐŰ/1.2"), "ou_1_2");
});

// The contract's field rules, checked on a compiled payload.
function checkPayload(p, W, H) {
  assert.ok(p.slots.length <= 120 && p.taps.length <= 40);
  const int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const allowed = {
    V: ["k", "x", "y", "w", "size", "align", "entity", "attribute", "precision", "prefix", "suffix", "rules", "trend"],
    M: ["k", "x", "y", "entity", "rules", "manual", "alarm"], P: ["k", "x", "y", "w", "entity", "position"],
    F: ["k", "x", "y", "dir", "entity"], A: ["k", "x", "y", "entities", "alarm_when", "alarm_unavailable", "names"],
  };
  for (const s of p.slots) {
    assert.ok(int(s.x, W) && int(s.y, H), JSON.stringify(s));
    for (const key of Object.keys(s)) assert.ok(allowed[s.k].includes(key), s.k + "." + key);
    if (s.k === "V") assert.ok([0, 1, 2].includes(s.size) && "lcr".includes(s.align) && int(s.w, W - s.x) && s.entity);
    if (s.k === "P") assert.ok(int(s.w, W - s.x) && s.position.min !== s.position.max);
    if (s.k === "F") assert.ok("nesw".includes(s.dir) && s.entity);
  }
  for (const q of p.taps) assert.ok(q.w >= 48 && q.h >= 48 && int(q.x, W - q.w) && int(q.y, H - q.h) && typeof q.confirm === "boolean");
  // d can be packed and unpacked: every number keeps its two characters.
  const d = U.displayPackD(W, H, p.slots, p.taps).join("");
  const len = { V: 9, M: 5, P: 7, F: 6, A: 5 };
  assert.equal(d.length, 5 + p.slots.reduce((n, s) => n + len[s.k], 0) + 10 * p.taps.length);
}

test("workshop: everything is placed, nothing overlaps", () => {
  const raw = FX.workshop.config;
  const p = compile(raw, { states: FX.workshop.states });
  checkPayload(p, 1228, 685);
  assert.deepEqual(codes(p), []);
  const n = (k) => p.slots.filter((s) => s.k === k).length;
  assert.equal(n("V"), raw.labels.length);
  assert.equal(n("A"), 1);
  assert.equal(n("M"), raw.symbols.filter((s) => s.entity && s.type !== "temp_sensor").length);
  assert.equal(n("P"), 2);
  assert.ok(n("F") >= raw.pipes.filter((x) => x.flow).length);
  // values: free of symbols, pipes and each other
  const line = [18, 22, 30];
  const boxes = p.slots.filter((s) => s.k === "V").map((s) => ({ x0: s.x, y0: s.y, x1: s.x + s.w, y1: s.y + line[s.size] - 2, id: s.entity }));
  const solid = p.art.symbols.map((s) => ({ ...s.box, id: s.id }));
  for (const q of p.art.pipes) for (let i = 1; i < q.pts.length; i++) solid.push(...U.dspSegBoxes(q.pts[i - 1], q.pts[i], q.width).map((b) => ({ ...b, id: q.id })));
  boxes.forEach((b, i) => {
    for (const o of solid) assert.ok(!U.dspOverlap(b, o), b.id + " over " + o.id);
    for (const o of boxes.slice(i + 1)) assert.ok(!U.dspOverlap(b, o), b.id + " over " + o.id);
  });
  assert.deepEqual(p.art.arcs.map((a) => [a.over, a.under, a.bridge]), [["gerinc_elore", "muhely_vissza", true], ["gerinc_vissza", "tarolo_elore", true], ["gerinc_vissza", "gerinc_elore", true]]);
  const boiler = p.slots.find((s) => s.k === "M" && s.entity === "climate.kazan_szabalyzo");
  assert.equal(boiler.alarm.entity, "binary_sensor.kazan_zavar");
  assert.equal(boiler.rules.length, 1);
});

test("other sizes: every value stays in the picture, every problem is reported", () => {
  for (const [w, h] of [[480, 320], [800, 480], [200, 1280], [1280, 200], [600, 1000]]) {
    for (const f of ["workshop", "hybrid"]) {
      const p = compile(FX[f].config, { width: w, height: h, states: FX[f].states });
      checkPayload(p, w, h);
      const labels = FX[f].config.labels.filter((l) => l.entity).length;
      const left = (p.warnings.find((x) => x.code === "slot_limit") || { count: 0 }).count;
      assert.equal(p.slots.filter((s) => s.k === "V").length + left, labels, f + " " + w);
      if (p.scale < 0.6) assert.ok(codes(p).includes("small_scale"));
    }
  }
});

test("a value stays in its own circuit when room is short", () => {
  const raw = JSON.parse(JSON.stringify(FX.workshop.config));
  raw.labels.find((l) => l.id === "e_terem_cel").tap_action = { action: "toggle", entity: "switch.tanterem_szivattyu" };
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
  let p = null;
  // With the cautious built-in text widths and with widths close to a browser's font.
  for (const measure of [undefined, (text, px) => text.length * px * 0.53]) {
    p = compile(raw, { width: 800, height: 480, states: FX.workshop.states, measure });
    checkPayload(p, 800, 480);
    for (const [entity, circuit] of [["sensor.muhely_eloremeno", /muhely/], ["number.muhely_alapjel", /muhely/], ["sensor.tanterem_eloremeno", /terem/], ["number.tanterem_alapjel", /terem/], ["sensor.tarolo_homerseklet", /tarolo|cirk/]]) {
      const v = p.slots.find((s) => s.k === "V" && s.entity === entity);
      const box = { x0: v.x, x1: v.x + v.w, y0: v.y, y1: v.y + [16, 20, 28][v.size] };
      const near = p.art.symbols.slice().sort((a, b) => gap(box, a.box) - gap(box, b.box))[0];
      assert.match(near.id, circuit, entity + " " + JSON.stringify(v));
    }
  }
  // The prefix stands above its value; the label is still one label with one tap area.
  assert.equal(p.art.texts.filter((x) => x.id === "e_terem_cel").length, 1);
  assert.equal(p.taps.filter((q) => q.entity === "switch.tanterem_szivattyu").length, 1);
});

test("values: prefix goes into the picture, precision hint, sizes", () => {
  const raw = drawing({ labels: [{ x: 100, y: 100, entity: "sensor.a", prefix: "cél: ", suffix: "fok" }, { x: 300, y: 100, entity: "sensor.b", precision: 2, attribute: "t" }] });
  const p = compile(raw, { states: { "sensor.a": { state: "21.456", attributes: {} }, "sensor.b": { state: "x", attributes: { t: 5 } } }, precisions: { "sensor.a": 1, "sensor.b": 0 } });
  assert.deepEqual([p.slots[0].precision, p.slots[0].prefix, p.slots[0].suffix], [1, undefined, "fok"]);
  assert.deepEqual([p.slots[1].precision, p.slots[1].attribute], [2, "t"]);
  assert.ok(p.art.texts.some((x) => x.text === "cél:"));
});

test("flow arrows follow the order of the points", () => {
  const dirs = [[[0, 0], [200, 0], "e"], [[200, 0], [0, 0], "w"], [[0, 0], [0, 200], "s"], [[0, 200], [0, 0], "n"]];
  for (const [a, b, dir] of dirs) {
    const p = compile(drawing({ pipes: [{ points: [a, b], flow: "switch.p" }] }));
    assert.ok(p.slots.length && p.slots.every((s) => s.k === "F" && s.dir === dir), dir);
  }
  const slant = compile(drawing({ pipes: [{ points: [[0, 0], [200, 150]], flow: "switch.p" }] }));
  assert.ok(codes(slant).includes("flow_slant"));
});

test("taps: only an explicit toggle on a switchable entity", () => {
  const s = (id, x, o) => ({ id, type: "pump", x, y: 100, ...o });
  const p = compile(drawing({ symbols: [
    s("a", 40, { entity: "switch.a" }), s("b", 110, { entity: "switch.b", tap_action: { action: "toggle" } }),
    s("c", 180, { entity: "switch.c", tap_action: { action: "toggle", confirmation: true } }),
    s("d", 250, { entity: "sensor.d", tap_action: { action: "toggle" } }),
    s("e", 320, { entity: "switch.e", tap_action: { action: "navigate", navigation_path: "/x" } }),
    s("f", 390, { entity: "switch.f", tap_action: { action: "toggle", entity: "switch.masik" } }),
  ] }));
  assert.deepEqual(p.taps.map((q) => [q.entity, q.confirm]), [["switch.b", false], ["switch.c", true], ["switch.masik", false]]);
  const q = compile(drawing({ symbols: [s("a", 40, { entity: "switch.a", tap_action: { action: "toggle", confirmation: { text: "Biztos?" } } })] }));
  assert.equal(q.taps[0].confirm, true);
  assert.deepEqual(q.warnings.find((w) => w.code === "confirm_text").ids, ["a"]);
  assert.deepEqual(p.warnings.filter((w) => /tap|action/.test(w.code)).map((w) => [w.code, w.ids]), [["tap_domain", ["d"]], ["actions_omitted", ["e"]]]);
});

test("taps: exactly the domains of the contract", () => {
  const line = read("docs/DISPLAY.md").split("\n").find((l) => l.includes("Megengedett entitástípusok"));
  const allowed = [...line.split("Megengedett entitástípusok")[1].split(";")[0].matchAll(/`([a-z_]+)`/g)].map((m) => m[1]);
  assert.ok(allowed.length >= 9);
  for (const dom of [...allowed, "lock", "alarm_control_panel", "script", "scene", "button", "automation", "media_player", "vacuum", "siren", "sensor", "group"]) {
    const p = compile(drawing({ symbols: [{ id: "a", type: "pump", x: 100, y: 100, entity: dom + ".x", tap_action: { action: "toggle" } }] }));
    assert.equal(p.taps.length, allowed.includes(dom) ? 1 : 0, dom);
    assert.equal(codes(p).includes("tap_domain"), !allowed.includes(dom), dom);
  }
});

test("positions: explicit, by valve type, or none", () => {
  const p = compile(drawing({ symbols: [
    { type: "valve_2way_motor", x: 50, y: 100, entity: "valve.a" },
    { type: "valve_2way_motor", x: 150, y: 100, entity: "switch.b" },
    { type: "pump", x: 250, y: 100, entity: "sensor.c", position: { min: 0, max: 10 } },
  ] }));
  assert.deepEqual(p.slots.filter((s) => s.k === "P").map((s) => [s.entity, s.position]), [["valve.a", { min: 0, max: 100 }], ["sensor.c", { min: 0, max: 10 }]]);
});

test("limits: nothing disappears without a warning", () => {
  const labels = Array.from({ length: 150 }, (_, i) => ({ x: 40 + (i % 15) * 70, y: 20 + Math.floor(i / 15) * 40, entity: "sensor.t" + i }));
  // 150 values never fit into the description: refused at once, with the reason.
  const p = compile({ canvas: { width: 1100, height: 420 }, labels });
  assert.deepEqual([p.ok, codes(p)], [false, ["too_many_bytes"]]);
  assert.ok(p.warnings[0].bytes > 2400 && p.warnings[0].max === 2400);
  const few = compile({ canvas: { width: 1100, height: 420 }, labels: labels.slice(0, 40) }, { maxSlots: 30 });
  assert.equal(few.slots.length, 30);
  assert.equal(few.warnings.find((w) => w.code === "slot_limit").count, 10);
  // A long pipe gets a second arrow; when it does not fit, that is reported too.
  const loop = { canvas: { width: 1200, height: 400 }, pipes: [{ id: "hosszu", points: [[20, 50], [1180, 50], [1180, 380], [20, 380]], flow: "switch.p" }] };
  assert.deepEqual([compile(loop).slots.length, codes(compile(loop))], [2, []]);
  const cut = compile(loop, { maxSlots: 1 });
  assert.equal(cut.slots.length, 1);
  assert.deepEqual(cut.warnings.map((w) => [w.code, w.count, w.ids]), [["flow_second", 1, ["hosszu"]]]);
  // Even a text wider than the picture is described within it.
  const wide = compile({ labels: [{ x: 10, y: 100, entity: "sensor.t" }] }, { width: 480, height: 320, measure: () => 3000 });
  checkPayload(wide, 480, 320);
  assert.equal(wide.slots[0].x + wide.slots[0].w, 480);
  const taps = Array.from({ length: 45 }, (_, i) => ({ type: "pump", x: 40 + (i % 15) * 70, y: 40 + Math.floor(i / 15) * 100, entity: "switch.s" + i, tap_action: { action: "toggle" } }));
  const q = compile({ symbols: taps });
  assert.equal(q.taps.length, 40);
  assert.equal(q.warnings.find((w) => w.code === "tap_limit").count, 5);
  assert.deepEqual(codes(compile({ symbols: [{ type: "nincs_ilyen", x: 1, y: 1 }, { type: "pump", x: 50, y: 50 }] })), ["unknown_symbol"]);
  const none = compile({});
  assert.deepEqual([none.ok, none.warnings[0].code], [false, "empty"]);
});

test("crossing without room has no bridge, a tee has no crossing", () => {
  const cross = (x) => compile(drawing({ pipes: [{ id: "h", points: [[0, 100], [300, 100]] }, { id: "v", points: [[x, 0], [x, 200]] }] })).art.arcs;
  assert.deepEqual(cross(150).map((a) => a.bridge), [true]);
  assert.deepEqual(cross(4).map((a) => a.bridge), [false]);
  const tee = compile(drawing({ pipes: [{ points: [[0, 100], [300, 100]] }, { points: [[150, 100], [150, 200]] }] }));
  assert.equal(tee.art.arcs.length, 0);
});

test("every display text exists in hu and en", () => {
  const src = readSource("display/compile.js") + readSource("editor/send.js");
  const keys = new Set([...src.matchAll(/warn\("([a-z_]+)"/g)].map((m) => "ed.send.w_" + m[1]));
  for (const m of readSource("editor/send.js").matchAll(/this\.t\("([a-z_]+)"[,)]/g)) keys.add("ed.send." + m[1]);
  for (const c of ["missing", "not_admin", "too_old", "card_old", "info_failed", "full", "png_big", "bad_size", "no_name", "ready", "err_invalid_format", "err_too_big", "err_bad_picture", "err_unauthorized", "err_unknown_command", "err_other", "w_pipe_open", "w_empty"]) keys.add("ed.send." + c);
  assert.ok(keys.size > 50);
  for (const k of keys) for (const lang of ["hu", "en"]) assert.notEqual(U.t(lang, k), k, lang + " " + k);
});

test("500 elements: fast, in short slices, the same picture every time", async () => {
  const cfg = U.normalizeConfig(big(500, 50)).config;
  const opts = { width: 1228, height: 685, decimal: ",", states: {} };
  let longest = 0;
  let last = performance.now();
  const start = last;
  const pause = async () => {
    longest = Math.max(longest, performance.now() - last);
    await new Promise((res) => setImmediate(res));
    last = performance.now();
    return true;
  };
  const p = await U.displayCompileSliced(cfg, opts, pause);
  const total = performance.now() - start;
  console.log("500 elements: " + Math.round(total) + " ms, longest slice " + Math.round(longest) + " ms");
  // Wide limits for slow machines; the old search took tens of seconds in one block.
  assert.ok(total < 5000, "total " + total);
  assert.ok(longest < 250, "slice " + longest);
  checkPayload(p, 1228, 685);
  assert.ok(codes(p).includes("search_limited"));
  assert.deepEqual(JSON.parse(JSON.stringify(U.displayCompile(cfg, opts))), JSON.parse(JSON.stringify(p)));
  assert.equal(await U.displayCompileSliced(cfg, opts, async () => false), null);
});

test("too many live elements: refused before the search", () => {
  const start = performance.now();
  const p = compile(big(500, 125));
  assert.deepEqual([p.ok, codes(p)], [false, ["too_many_bytes"]]);
  assert.ok(performance.now() - start < 1000);
});

test("the search limit does not touch ordinary drawings", () => {
  for (const f of ["workshop", "hybrid"]) {
    for (const [width, height] of [[1228, 685], [800, 480], [480, 320]]) assert.ok(!codes(compile(FX[f].config, { width, height, states: FX[f].states })).includes("search_limited"), f + width);
  }
});

test("a free pipe end beside a turned symbol does not belong to it", () => {
  const ends = (rotation, x, y) => compile(drawing({ symbols: [{ id: "a", type: "boiler_gas", x: 200, y: 100, rotation }], pipes: [{ id: "p", points: [[x + 100, y], [x, y]] }] })).art.pipes[0].ends[1];
  // Corner of the surrounding box at 45 degrees: 25 units away from the casing.
  assert.equal(ends(45, 252, 48), null);
  assert.equal(ends(0, 246, 70).sym, "a");
  // On the side of the turned casing it still belongs to the symbol.
  assert.equal(ends(45, 232, 68).sym, "a");
});

test("a corner made of two pipes is not pulled to a symbol nearby", () => {
  const two = (points) => compile(drawing({
    symbols: [{ id: "k", type: "fireplace_water", x: 80, y: 120 }, { id: "far", type: "pump", x: 340, y: 160 }],
    pipes: [{ id: "a", medium: "return", points: [[120, 130], [120, 160]] }, { id: "b", medium: "return", points }],
  })).art.pipes;
  for (const points of [[[320, 160], [120, 160]], [[320, 145], [120, 145]]]) {
    const [a, b] = two(points);
    assert.equal(a.ends[0].sym, "k");
    assert.equal(b.ends[1], null);
  }
  assert.equal(two([[320, 160], [120, 160]])[0].ends[1], null);
  // Without the other pipe the end still belongs to the symbol.
  assert.equal(two([[320, 180], [118, 168]])[1].ends[1].sym, "k");
});

test("pipes keep the width of the card, values have no box, fixed symbols keep their colours", () => {
  const p = compile(drawing({
    symbols: [{ id: "hx", type: "plate_heat_exchanger", x: 200, y: 100 }, { id: "t", type: "temp_sensor", x: 100, y: 60, entity: "sensor.t" }, { id: "sz", type: "pump", x: 300, y: 75, entity: "switch.sz" },
      { id: "r", type: "boiler_gas", x: 40, y: 150, entity: "sensor.t", state_rules: [{ when: { above: 40 }, look: "heating" }] }],
    pipes: [{ id: "a", points: [[220, 75], [280, 75]], width: 5 }],
    labels: [{ id: "l", x: 100, y: 20, entity: "sensor.t", size: 14 }],
  }), { states: { "sensor.t": { state: "46", attributes: { unit_of_measurement: "°C" } }, "switch.sz": { state: "on", attributes: {} } } });
  assert.equal(p.art.pipes[0].width, Math.round(5 * p.scale));
  assert.equal(p.art.plates.length, 0);
  assert.deepEqual(p.art.symbols.map((s) => [s.id, s.live]), [["hx", false], ["t", false], ["sz", true], ["r", true]]);
  assert.deepEqual(p.slots.filter((s) => s.k === "M").length, 2);
});

test("state colours: manual operation does not colour, the room for them is counted", () => {
  const slot = { k: "M", x: 1, y: 2, entity: "switch.sz", manual: { entity: "input_boolean.kezi" } };
  const states = { "switch.sz": { state: "on", attributes: {} }, "input_boolean.kezi": { state: "on", attributes: {} } };
  assert.equal(U.displayEval(slot, states, ",").state, "m");
  assert.equal(U.displayBody(slot, states), "r");
  assert.equal(U.displayWorstBytes(800, 480, [slot], [], true) - U.displayWorstBytes(800, 480, [slot], []), 15);
  const one = compile(drawing({ symbols: [{ id: "sz", type: "pump", x: 100, y: 100, entity: "switch.sz" }] }));
  assert.equal(one.tinted, true);
  assert.equal(one.slots[one.art.symbols[0].slot].entity, "switch.sz");
  assert.equal(compile(drawing({ symbols: [{ id: "hx", type: "plate_heat_exchanger", x: 100, y: 100 }] })).tinted, false);
  // Close to the byte limit the colours go first, with a warning.
  let seen = false;
  for (let n = 60; n <= 120 && !seen; n++) {
    const p = compile({ canvas: { width: 2000, height: 2000 }, symbols: [{ id: "sz", type: "pump", x: 1900, y: 1900, entity: "switch.sz" }], labels: Array.from({ length: n }, (_, i) => ({ id: "l" + i, x: 60 + (i % 10) * 190, y: 40 + Math.floor(i / 10) * 140, entity: "sensor.a" + i })) });
    if (!p.ok) break;
    assert.equal(p.tinted, !codes(p).includes("tint_left"));
    assert.ok(p.bytes <= 2400 || codes(p).includes("too_many_bytes"));
    seen = !p.tinted && !codes(p).includes("too_many_bytes");
  }
});

test("alarm list vectors: pieces fit a text field, the longest ones fill the 2400 byte frame", () => {
  const v = JSON.parse(vectorText);
  assert.ok(v.alarm_lists.length >= 6);
  for (const c of v.alarm_lists) {
    for (const piece of [...c.an, ...c.a]) assert.ok(Buffer.byteLength(piece) <= 48, c.name);
    assert.ok(c.bytes <= 2400, c.name);
    if (c.name.startsWith("longest")) assert.equal(c.bytes, 2400, c.name);
  }
});
