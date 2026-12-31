import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "./load.mjs";

const M = load();

test("tessera: all 92 built-in symbol types map explicitly (not custom)", () => {
  const types = M.SYMBOL_TYPES();
  assert.ok(types.length >= 92);
  for (const tp of types) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(M.TESSERA_SYMBOL_KIND, tp),
      `missing TESSERA_SYMBOL_KIND entry for ${tp}`,
    );
    assert.notEqual(M.tesseraSymbolKind(tp), "cu");
  }
  assert.equal(M.tesseraSymbolKind("custom_my_box"), "cu");
  assert.equal(M.tesseraSymbolKind("unknown_xyz"), "cu");
});

test("tessera: basic schematic export and round-trip parse", () => {
  const cfg = {
    title: "Kazánkör",
    canvas: { width: 1000, height: 500 },
    pipes: [
      { id: "p1", medium: "supply", points: [[100, 250], [300, 250], [500, 250], [500, 100]], flow: "binary_sensor.aramlas" },
    ],
    symbols: [
      {
        id: "s1",
        type: "pump",
        x: 500,
        y: 250,
        rotation: 90,
        entity: "switch.kazan_szivattyu",
        name: "Szivattyú",
        tap_action: { action: "toggle" },
        alarm: { entity: "binary_sensor.szivattyu_hiba" },
      },
      { id: "s2", type: "boiler_gas", x: 100, y: 250, entity: "climate.kazan" },
    ],
    labels: [
      { id: "l1", x: 250, y: 100, entity: "sensor.kazan_homerseklet", precision: 1, suffix: "°C" },
    ],
    bells: [
      { id: "b1", x: 950, y: 50, entities: ["binary_sensor.szivattyu_hiba", "binary_sensor.kazan_hiba"] },
    ],
  };

  const out = M.edExportTessera(cfg);
  assert.equal(out.format, "hvac-tessera-v3");
  assert.equal(out.ratio, 200);
  assert.ok(out.schema.startsWith("v3;r=200;"));
  assert.equal(out.bytes.fits, true);
  assert.ok(out.bytes.schemaChars > 0 && out.bytes.schemaChars <= 1024);
  assert.ok(out.bytes.totalOptionBytes <= 1280);
  assert.equal(out.warnings.length, 0);

  // No title option in the Tessera package (the plugin descriptor has none).
  assert.equal(Object.prototype.hasOwnProperty.call(out.options, "title"), false);
  assert.equal(out.entities[0].slot, "e1");
  assert.equal(out.entities[0].entity, "switch.kazan_szivattyu");
  assert.equal(out.options.e1, "switch.kazan_szivattyu");
  assert.deepStrictEqual(out.options.schema, out.chunks);
  assert.equal(out.chunks.join(""), out.schema);
  assert.equal(out.bytes.totalOptionBytes, Buffer.byteLength(JSON.stringify(out.options), "utf8"));

  const parsed = M.edParseTessera(out.options.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.version, 3);
  assert.equal(parsed.ratio, 200);
  assert.deepStrictEqual(M.edParseTessera(out.schema), parsed);
  assert.equal(parsed.pipes.length, 1);
  assert.equal(parsed.pipes[0].med, "s");
  // 100/1000*1295 = 129.5 -> 130; 250/500 -> 648; 100/500 -> 259.
  assert.deepStrictEqual(parsed.pipes[0].pts, [[130, 648], [648, 648], [648, 259]]);
  assert.ok(parsed.pipes[0].flowIdx >= 0);

  assert.equal(parsed.symbols.length, 2);
  assert.equal(parsed.symbols[0].kind, "pu");
  assert.equal(parsed.symbols[0].x, 648);
  assert.equal(parsed.symbols[0].y, 648);
  assert.equal(parsed.symbols[0].rot, 1);
  // v3 size: the pump's 40 x 40 box (turned 90 degrees) on a 1000 x 500 canvas -> 52 x 104.
  assert.equal(parsed.symbols[0].w, 52);
  assert.equal(parsed.symbols[0].h, 104);
  assert.equal(parsed.symbols[0].eIdx, 0);
  assert.equal(parsed.symbols[0].act, "t");
  assert.ok(parsed.symbols[0].alarmIdx >= 0);

  assert.equal(parsed.labels.length, 1);
  assert.equal(parsed.labels[0].prec, 1);
  assert.equal(parsed.labels[0].unit, "°C");

  assert.equal(parsed.bells.length, 1);
  assert.equal(parsed.bells[0].eIdxs.length, 2);
});

test("tessera: pipe with 9+ non-collinear points splits into <=8-point segments (P1)", () => {
  // 10-point zigzag polyline (no collinear middle points).
  const pts = [];
  for (let i = 0; i < 10; i++) {
    pts.push([i * 100, (i % 2) * 200 + 100]);
  }
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    pipes: [{ id: "p_zig", medium: "supply", points: pts }],
  });
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.pipes.length, 2);
  assert.equal(parsed.pipes[0].pts.length, 8);
  assert.equal(parsed.pipes[1].pts.length, 3);
  // Overlapping join point matches seamlessly.
  assert.deepStrictEqual(parsed.pipes[0].pts[7], parsed.pipes[1].pts[0]);

  // Raw 9-point pipe record is rejected by edParseTessera (matches C++ MAX_PIPE_PTS = 8).
  assert.equal(
    M.edParseTessera("v1;P:s,0.10-10.20-20.10-30.20-40.10-50.20-60.10-70.20-80.10").ok,
    false,
  );
  assert.equal(M.edParseTessera("v2;r=100;Ps" + "0a0b".repeat(9)).error, "bad_pipe_pts");
});

test("tessera: record count caps enforced with pruned warning (P1)", () => {
  // Pipes: 24 ok, 26 pruned to 24.
  const mkPipes = (n) => Array.from({ length: n }, (_, i) => ({ id: "p" + i, medium: "supply", points: [[0, i * 10], [500, i * 10]] }));
  const pOk = M.edExportTessera({ canvas: { width: 1000, height: 1000 }, pipes: mkPipes(24) });
  assert.equal(M.edParseTessera(pOk.schema).pipes.length, 24);
  assert.equal(pOk.warnings.some((w) => w.code === "pruned"), false);
  const pOver = M.edExportTessera({ canvas: { width: 1000, height: 1000 }, pipes: mkPipes(26) });
  assert.equal(M.edParseTessera(pOver.schema).pipes.length, 24);
  assert.ok(pOver.warnings.some((w) => w.code === "pruned" && w.count === 2));

  // Symbols: 24 ok, 26 pruned to 24 (bound symbol at the end preserved over unbound ones).
  const mkSyms = (n) => Array.from({ length: n }, (_, i) => ({
    id: "s" + i,
    type: "pump",
    x: (i % 10) * 80,
    y: Math.floor(i / 10) * 100,
    entity: i === n - 1 ? "switch.important_pump" : undefined,
  }));
  const sOk = M.edExportTessera({ canvas: { width: 1000, height: 1000 }, symbols: mkSyms(24) });
  assert.equal(M.edParseTessera(sOk.schema).symbols.length, 24);
  assert.equal(sOk.warnings.some((w) => w.code === "pruned"), false);
  const sOver = M.edExportTessera({ canvas: { width: 1000, height: 1000 }, symbols: mkSyms(26) });
  const sParsed = M.edParseTessera(sOver.schema);
  assert.equal(sParsed.symbols.length, 24);
  assert.ok(sParsed.symbols.some((s) => s.eIdx === 0), "bound symbol kept when pruning unbound symbols");
  assert.ok(sOver.warnings.some((w) => w.code === "pruned" && w.count === 2));

  // Labels: 16 ok, 18 pruned to 16.
  const mkLabels = (n) => Array.from({ length: n }, (_, i) => ({ id: "l" + i, x: i * 40, y: 100, entity: "sensor.t1" }));
  const lOk = M.edExportTessera({ canvas: { width: 1000, height: 500 }, labels: mkLabels(16) });
  assert.equal(M.edParseTessera(lOk.schema).labels.length, 16);
  assert.equal(lOk.warnings.some((w) => w.code === "pruned"), false);
  const lOver = M.edExportTessera({ canvas: { width: 1000, height: 500 }, labels: mkLabels(18) });
  assert.equal(M.edParseTessera(lOver.schema).labels.length, 16);
  assert.ok(lOver.warnings.some((w) => w.code === "pruned" && w.count === 2));

  // Bells: 6 ok, 8 pruned to 6.
  const mkBells = (n) => Array.from({ length: n }, (_, i) => ({ id: "b" + i, x: i * 80, y: 50, entities: ["binary_sensor.err"] }));
  const bOk = M.edExportTessera({ canvas: { width: 1000, height: 500 }, bells: mkBells(6) });
  assert.equal(M.edParseTessera(bOk.schema).bells.length, 6);
  assert.equal(bOk.warnings.some((w) => w.code === "pruned"), false);
  const bOver = M.edExportTessera({ canvas: { width: 1000, height: 500 }, bells: mkBells(8) });
  assert.equal(M.edParseTessera(bOver.schema).bells.length, 6);
  assert.ok(bOver.warnings.some((w) => w.code === "pruned" && w.count === 2));
});

test("tessera: perform-action emits unsupported_action warning and never emits 'p' (P1)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      {
        id: "s1",
        type: "boiler_gas",
        x: 300,
        y: 250,
        entity: "climate.kazan",
        tap_action: { action: "perform-action", perform_action: "climate.set_hvac_mode", data: { hvac_mode: "heat" } },
      },
    ],
  });
  assert.ok(out.warnings.some((w) => w.code === "unsupported_action" && w.count === 1));
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols[0].act, "n");
  assert.equal(M.edParseTessera("v1;S:bo,30,50,0,0,p").ok, false);
  assert.equal(M.edParseTessera("v2;r=100;Sbo0a0b0,0,p").ok, false);
});

test("tessera: unsupported domains (e.g. light) are omitted with warning (P1)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      { id: "s1", type: "controller", x: 200, y: 200, entity: "light.kazanhaz", tap_action: { action: "toggle" } },
      { id: "s2", type: "pump", x: 500, y: 200, entity: "switch.kazan_szivattyu", tap_action: { action: "toggle" } },
    ],
  });
  const w = out.warnings.find((x) => x.code === "unsupported_domain");
  assert.ok(w);
  assert.equal(w.count, 1);
  assert.deepStrictEqual(w.entities, ["light.kazanhaz"]);
  assert.equal(out.entities.length, 1);
  assert.equal(out.entities[0].entity, "switch.kazan_szivattyu");
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols[0].eIdx, -1);
  assert.equal(parsed.symbols[0].act, "n");
  assert.equal(parsed.symbols[1].eIdx, 0);
  assert.equal(parsed.symbols[1].act, "t");
});

test("tessera: 18-entity limit omits extras with warning", () => {
  const symbols = [];
  for (let i = 0; i < 21; i++) {
    symbols.push({ id: "s" + i, type: "temp_sensor", x: i * 45, y: 100, entity: `sensor.t_${i}` });
  }
  const out = M.edExportTessera({ canvas: { width: 1000, height: 500 }, symbols });
  assert.equal(out.entities.length, 18);
  assert.equal(out.options.e18, "sensor.t_17");
  const w = out.warnings.find((x) => x.code === "entity_limit");
  assert.ok(w);
  assert.equal(w.max, 18);
  assert.equal(w.count, 3);
  assert.equal(w.entities.length, 3);
  const parsed = M.edParseTessera(out.options.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols[17].eIdx, 17);
});

test("tessera v3: past 12 entities, the budget drops the lowest-priority entities before any element", () => {
  // 18 long entity ids do not fit 1280 B together with the drawing: e13.. go first.
  const long = (i) => "sensor.egy_nagyon_hosszu_kitalalt_homerseklet_erzekelo_" + i;
  const symbols = [];
  for (let i = 0; i < 12; i++) symbols.push({ id: "s" + i, type: "temp_sensor", x: 40 + i * 70, y: 100, entity: long(i) });
  const labels = [];
  for (let i = 12; i < 18; i++) labels.push({ id: "l" + i, x: 40 + (i - 12) * 70, y: 300, entity: long(i), precision: 1 });
  const out = M.edExportTessera({ canvas: { width: 1000, height: 500 }, symbols, labels });
  assert.equal(out.bytes.fits, true);
  const w = out.warnings.find((x) => x.code === "entity_budget");
  assert.ok(w, "entity_budget warning");
  assert.ok(out.entities.length >= 12 && out.entities.length < 18);
  assert.equal(w.count, 18 - out.entities.length);
  assert.equal(out.warnings.some((x) => x.code === "pruned"), false, "no drawing element pruned");
  const parsed = M.edParseTessera(out.options.schema);
  assert.equal(parsed.symbols.length, 12);
  assert.equal(parsed.labels.length, out.entities.length - 12);
  assert.ok(parsed.labels.every((l) => l.eIdx < out.entities.length));
});

test("tessera v3: a short detached two-point pipe (legend line) is left out with a warning", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [{ id: "s1", type: "pump", x: 500, y: 250 }],
    pipes: [
      { id: "leg", medium: "supply", points: [[40, 480], [75, 480]] },
      { id: "stub", medium: "supply", points: [[500, 230], [500, 200]] },
      { id: "long", medium: "return", points: [[100, 50], [400, 50]] },
      { id: "flowing", medium: "return", flow: "binary_sensor.aramlas", points: [[40, 450], [75, 450]] },
    ],
  });
  const w = out.warnings.find((x) => x.code === "detached_pipe_omitted");
  assert.ok(w);
  assert.equal(w.count, 1);
  assert.deepStrictEqual(out.kept.pipes, [1, 2, 3]);
});

test("tessera: custom symbol simplified warning and delimiter sanitization", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    custom_symbols: [{ id: "box", svg: '<svg viewBox="0 0 20 20"><rect width="20" height="20"/></svg>' }],
    symbols: [{ id: "c1", type: "custom_box", x: 200, y: 200 }],
    labels: [{ id: "l1", x: 100, y: 100, entity: "sensor.p", suffix: ";P:s,0.0-1.1\nbar" }],
  });
  assert.ok(out.warnings.some((w) => w.code === "custom_simplified" && w.count === 1));
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols[0].kind, "cu");
  assert.equal(parsed.pipes.length, 0);
  assert.equal(parsed.labels.length, 1);
  assert.ok(parsed.labels[0].unit.length <= 6);
  assert.ok(!/[;,:.\-+\s]/.test(parsed.labels[0].unit));
});

test("tessera: enforces the 16-chunk and 1280 B options caps via pruning (#25)", () => {
  // 24 zigzag 8-point pipes (~35 characters each) plus 12 long entity ids exceed 1280 B.
  const pipes = [];
  for (let i = 0; i < 24; i++) {
    const pts = [];
    for (let k = 0; k < 8; k++) pts.push([110 + k * 110, 110 + ((k + i) % 2) * 300 + i * 10]);
    pipes.push({ id: "p" + i, medium: "supply", points: pts });
  }
  const symbols = Array.from({ length: 12 }, (_, i) => ({
    id: "s" + i, type: "temp_sensor", x: 50 + i * 70, y: 900, entity: "sensor.nagyon_hosszu_kitalalt_homerseklet_nev_" + i,
  }));
  const out = M.edExportTessera({ canvas: { width: 1000, height: 1000 }, pipes, symbols });
  assert.equal(out.bytes.fits, true);
  assert.ok(out.bytes.chunks <= 16, `chunks ${out.bytes.chunks} must be <= 16`);
  assert.ok(out.chunks.every((c) => c.length <= 64));
  assert.ok(out.bytes.totalOptionBytes <= 1280);
  assert.ok(out.warnings.some((w) => w.code === "pruned" && w.count > 0));
  const parsed = M.edParseTessera(out.options.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols.length, 12);
  assert.ok(parsed.pipes.length < 24);
});

test("tessera: edParseTessera rejects malformed wire strings and matches C++ bounds (P2)", () => {
  assert.equal(M.edParseTessera("").ok, false);
  assert.equal(M.edParseTessera("v2;S:pu,10,10,0").ok, false);
  // legacy v1 strings still parse (backward compatibility)
  const v1 = M.edParseTessera("v1;P:s,10.20-30.40,0;S:pu,50,50,1,0,t,1;L:10,10,2,1,C;B:90,5,1+2");
  assert.equal(v1.ok, true);
  assert.equal(v1.version, 1);
  assert.deepStrictEqual(v1.pipes[0].pts, [[10, 20], [30, 40]]);
  assert.deepStrictEqual(v1.bells[0].eIdxs, [1, 2]);
  assert.equal(M.edParseTessera("v1;X:1,2").ok, false);
  assert.equal(M.edParseTessera("v1;P:s,10.20").ok, false);
  assert.equal(M.edParseTessera("v1;P:ss,10.20-30.40").ok, false);
  assert.equal(M.edParseTessera("v1;P:s,101.20-30.40").ok, false);
  assert.equal(M.edParseTessera("v1;P:s,.20-30.40").ok, false);
  assert.equal(M.edParseTessera("v1;S:pu,101,10,0").ok, false);
  assert.equal(M.edParseTessera("v1;S:pu,-1,10,0").ok, false);
  assert.equal(M.edParseTessera("v1;S:pu,,10,0").ok, false);
  assert.equal(M.edParseTessera("v1;S:pu,10,10,4").ok, false);
  assert.equal(M.edParseTessera("v1;S:p,10,10,0").ok, false);
  assert.equal(M.edParseTessera("v1;S:pu,10,10,0,z").ok, false);
  assert.equal(M.edParseTessera("v1;L:10,10,0,5").ok, false);
  assert.equal(M.edParseTessera("v1;L:101,10,0,1").ok, false);
  assert.equal(M.edParseTessera("v1;B:10,10,z").ok, false);
  assert.equal(M.edParseTessera("v1;B:10,10,0+1+2+3+4+5+6+7+8+9+a+b+0").ok, false);
  assert.equal(M.edParseTessera("v1;" + "S:pu,10,10,0;".repeat(100)).ok, false);
});

test("tessera: emits texts_omitted, label_prefix_omitted, and pipe_style_omitted warnings accurately", () => {
  const withOmissions = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    pipes: [
      { id: "p_color", medium: "supply", points: [[0, 100], [200, 100]], color: "#ff0000" },
      { id: "p_dashed", medium: "return", points: [[0, 200], [200, 200]], dashed: true },
      { id: "p_width", medium: "cold", points: [[0, 300], [200, 300]], width: 10 },
      { id: "p_plain", medium: "supply", points: [[0, 400], [200, 400]], width: 6 },
    ],
    labels: [
      { id: "l1", x: 100, y: 100, entity: "sensor.temp_1", prefix: "Előre: ", suffix: "°C" },
      { id: "l2", x: 200, y: 100, entity: "sensor.temp_2", prefix: "Vissza: ", suffix: "°C" },
      { id: "l3", x: 300, y: 100, entity: "sensor.temp_3", suffix: "°C" },
    ],
    texts: [
      { id: "t1", x: 50, y: 50, text: "Kazánház" },
      { id: "t2", x: 50, y: 80, text: "1. kör" },
    ],
  });

  const wTexts = withOmissions.warnings.find((w) => w.code === "texts_omitted");
  assert.ok(wTexts);
  assert.equal(wTexts.count, 2);

  const wPrefix = withOmissions.warnings.find((w) => w.code === "label_prefix_omitted");
  assert.ok(wPrefix);
  assert.equal(wPrefix.count, 2);

  const wPipeStyle = withOmissions.warnings.find((w) => w.code === "pipe_style_omitted");
  assert.ok(wPipeStyle);
  assert.equal(wPipeStyle.count, 3);

  const clean = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    pipes: [
      { id: "p_plain", medium: "supply", points: [[0, 100], [200, 100]], width: 6, dashed: false },
    ],
    labels: [
      { id: "l1", x: 100, y: 100, entity: "sensor.temp_1", prefix: "", suffix: "°C" },
    ],
    texts: [],
  });

  assert.equal(clean.warnings.some((w) => w.code === "texts_omitted"), false);
  assert.equal(clean.warnings.some((w) => w.code === "label_prefix_omitted"), false);
  assert.equal(clean.warnings.some((w) => w.code === "pipe_style_omitted"), false);
});

test("tessera: non-90 degree rotations round to nearest quadrant with rotation_rounded warning (P2-01)", () => {
  const cases = [
    [22.5, 0, true],
    [45, 1, true],
    [90, 1, false],
    [135, 2, true],
    [270, 3, false],
    [315, 0, true],
  ];
  for (const [deg, expectedStep, shouldWarn] of cases) {
    const res = M.edExportTessera({
      canvas: { width: 1000, height: 500 },
      symbols: [{ id: "s1", type: "pump", x: 500, y: 250, rotation: deg }],
    });
    const parsed = M.edParseTessera(res.schema);
    assert.equal(parsed.ok, true, `parse ok for ${deg}`);
    assert.equal(parsed.symbols[0].rot, expectedStep, `rot step for ${deg}`);
    const w = res.warnings.find((x) => x.code === "rotation_rounded");
    assert.equal(Boolean(w), shouldWarn, `warning for ${deg}`);
    if (shouldWarn) assert.equal(w.count, 1);
  }
  for (const lang of ["hu", "en"]) {
    assert.notEqual(M.t(lang, "ed.tessera.w_rotation_rounded", { count: 2 }), "ed.tessera.w_rotation_rounded");
  }
});

test("tessera: valve_4way emits explicit valve_4way_simplified warning (P2-02)", () => {
  const res = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      { id: "v1", type: "valve_4way", x: 300, y: 200 },
      { id: "v2", type: "valve_4way", x: 600, y: 200 },
      { id: "v3", type: "valve_3way", x: 800, y: 200 },
    ],
  });
  const parsed = M.edParseTessera(res.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols[0].kind, "v3");
  const w = res.warnings.find((x) => x.code === "valve_4way_simplified");
  assert.ok(w);
  assert.equal(w.count, 2);
  for (const lang of ["hu", "en"]) {
    assert.notEqual(M.t(lang, "ed.tessera.w_valve_4way_simplified", { count: 2 }), "ed.tessera.w_valve_4way_simplified");
  }
});

const wcode = (out, code) => out.warnings.find((w) => w.code === code);
const acts = (out) => M.edParseTessera(out.schema).symbols.map((s) => s.act);

test("tessera: toggle only for explicit toggle on toggleable domains; more-info stays non-interactive (#22)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      { id: "a", type: "pump", x: 100, y: 100, entity: "switch.p1" },
      { id: "b", type: "pump", x: 200, y: 100, entity: "switch.p2", tap_action: { action: "more-info" } },
      { id: "c", type: "pump", x: 300, y: 100, entity: "switch.p3", tap_action: { action: "toggle", confirmation: true } },
      { id: "d", type: "temp_sensor", x: 400, y: 100, entity: "sensor.t", tap_action: { action: "toggle" } },
      { id: "e", type: "pump", x: 500, y: 100, entity: "fan.v", tap_action: { action: "toggle" } },
      { id: "f", type: "pump", x: 600, y: 100, entity: "switch.p4", tap_action: { action: "navigate", navigation_path: "/lovelace/x" } },
    ],
  });
  assert.deepStrictEqual(acts(out), ["n", "n", "t", "n", "t", "n"]);
  // default / explicit more-info do not warn; toggle on sensor and navigate do.
  assert.equal(wcode(out, "unsupported_action").count, 2);
  assert.equal(wcode(out, "confirmation_dropped").count, 1);
});

test("tessera: confirmation_dropped only for exported toggle with confirmation (#22)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      { id: "a", type: "pump", x: 100, y: 100, entity: "switch.p1", tap_action: { action: "toggle" } },
      { id: "b", type: "pump", x: 200, y: 100, entity: "switch.p2", tap_action: { action: "more-info", confirmation: true } },
    ],
  });
  assert.equal(wcode(out, "confirmation_dropped"), undefined);
  assert.equal(wcode(out, "unsupported_action"), undefined);
});

test("tessera: attribute labels are omitted with label_attribute_omitted (#23)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    labels: [
      { id: "l1", x: 100, y: 50, entity: "climate.hoszivattyu", attribute: "current_temperature", precision: 1 },
      { id: "l2", x: 200, y: 50, entity: "sensor.t" },
    ],
  });
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.labels.length, 1);
  assert.equal(wcode(out, "label_attribute_omitted").count, 1);
  // the omitted label must not take an entity slot
  assert.deepStrictEqual(out.entities.map((e) => e.entity), ["sensor.t"]);
});

test("tessera: omitted alarm/state/position/manual/secondary features warn (#24)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      {
        id: "s1", type: "pump", x: 100, y: 100, entity: "switch.p1",
        state_rules: [{ when: { state: "on" }, look: "running" }],
        manual: { entity: "input_boolean.kezi" },
        hold_action: { action: "toggle" },
        alarm: { entity: "sensor.nyomas", alarm_when: { below: 1 }, alarm_unavailable: true },
      },
      { id: "s2", type: "valve_3way", x: 200, y: 100, entity: "sensor.pos", position: { attribute: "current_position", min: 0, max: 100 } },
    ],
    labels: [{ id: "l1", x: 100, y: 50, entity: "sensor.t", state_rules: [{ when: { above: 50 }, look: "warning" }], double_tap_action: { action: "toggle" } }],
    bells: [
      { id: "b1", x: 10, y: 10, entities: ["sensor.nyomas2"], alarm_when: { below: 1 } },
      { id: "b2", x: 20, y: 10, entities: ["binary_sensor.err"], alarm_unavailable: true },
    ],
  });
  assert.equal(wcode(out, "alarm_when_omitted").count, 2);
  // alarm_unavailable is exported in v2 (symbol alarm flag and bell flag), no warning.
  assert.equal(wcode(out, "alarm_unavailable_omitted"), undefined);
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.symbols[0].alarmUnavail, true);
  assert.deepStrictEqual(parsed.bells.map((b) => b.unavail), [false, true]);
  assert.equal(wcode(out, "state_rules_omitted").count, 2);
  assert.equal(wcode(out, "position_omitted").count, 1);
  assert.equal(wcode(out, "manual_omitted").count, 1);
  assert.equal(wcode(out, "secondary_action_omitted").count, 2);
  for (const lang of ["hu", "en"]) {
    for (const code of ["alarm_when_omitted", "state_rules_omitted", "position_omitted", "manual_omitted", "secondary_action_omitted", "label_attribute_omitted", "confirmation_dropped", "unsupported_action"]) {
      const key = "ed.tessera.w_" + code;
      assert.notEqual(M.t(lang, key, { count: 1 }), key);
    }
  }
});

test("tessera: default config produces none of the omission warnings (#24)", () => {
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [{ id: "a", type: "pump", x: 100, y: 100, entity: "switch.p1" }],
    labels: [{ id: "l1", x: 100, y: 50, entity: "sensor.t" }],
    bells: [{ id: "b1", x: 10, y: 10, entities: ["binary_sensor.err"] }],
  });
  assert.deepStrictEqual(out.warnings, []);
});

// ---- hvac-tessera-v3 (v2 #25): shared vectors, chunking, ratio, acceptance ----

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const VECTORS_FILE = path.join(ROOT, "test", "fixtures", "tessera-v3-vectors.json");
const VECTORS = JSON.parse(fs.readFileSync(VECTORS_FILE, "utf8"));
// Legacy v2 vectors (frozen): the parser still reads a v2 schema exactly as before.
const V2_VECTORS = JSON.parse(fs.readFileSync(path.join(ROOT, "test", "fixtures", "tessera-v2-vectors.json"), "utf8"));

function vectorConfig(v) {
  if (v.config) return v.config;
  const r = M.edImportText(fs.readFileSync(path.join(ROOT, v.config_file), "utf8"));
  assert.equal(r.ok, true, "example config imports");
  return r.config;
}

function vectorExpect(cfg) {
  const out = M.edExportTessera(cfg);
  return {
    ratio: out.ratio,
    chunks: out.chunks,
    options: out.options,
    warnings: out.warnings.map((w) => w.code),
    parsed: M.edParseTessera(out.options.schema),
  };
}

// Deliberately repetitive drawing: 16 identical labels of 16 wire characters each, so
// plain 64-character chunking would emit identical chunks (docs/TESSERA.md 4.2).
const REPETITIVE_CONFIG = {
  canvas: { width: 1295, height: 1295 },
  labels: Array.from({ length: 16 }, (_, i) => ({ id: "l" + i, x: 10, y: 10, entity: "sensor.puffer_felso_homerseklet", precision: 1, suffix: "abcdef" })),
};

if (process.env.UPDATE_TESSERA_VECTORS === "1") {
  if (!VECTORS.export.some((v) => v.name === "repetitive_unique_chunks")) {
    VECTORS.export.push({ name: "repetitive_unique_chunks", note: "16 identical labels: naive 64-character chunking repeats a chunk; the exporter must shorten the colliding chunk so all chunks are distinct.", config: REPETITIVE_CONFIG });
  }
  if (!VECTORS.parse_errors.some((v) => v.error === "duplicate_chunk")) {
    VECTORS.parse_errors.push({ error: "duplicate_chunk", schema: ["v3;r=100;Ps0000zz00;", "Ps0000zz00;", "Ps0000zz00;"] });
  }
  if (!VECTORS.parse_errors.some((v) => v.error === "bad_chunk" && Array.isArray(v.schema) && v.schema.includes(""))) {
    VECTORS.parse_errors.push({ error: "bad_chunk", schema: ["v3;r=100;", ""] });
  }
  for (const v of VECTORS.export) v.expect = vectorExpect(vectorConfig(v));
  for (const v of VECTORS.parse_errors) assert.equal(M.edParseTessera(v.schema).error, v.error, v.schema.join(""));
  fs.writeFileSync(VECTORS_FILE, JSON.stringify(VECTORS, null, 2) + "\n");
}

test("tessera v3: shared export vectors match exactly (test/fixtures/tessera-v3-vectors.json)", () => {
  assert.equal(VECTORS.format, "hvac-tessera-v3");
  assert.ok(VECTORS.export.length >= 4);
  for (const v of VECTORS.export) {
    assert.ok(v.expect, v.name + ": expect present");
    assert.deepStrictEqual(vectorExpect(vectorConfig(v)), v.expect, v.name);
    assert.equal(v.expect.parsed.ok, true, v.name + ": parses");
  }
});

test("tessera v2 (legacy): frozen v2 schemas still parse exactly as before, and v2 errors still apply", () => {
  assert.equal(V2_VECTORS.format, "hvac-tessera-v2");
  for (const v of V2_VECTORS.export) {
    assert.deepStrictEqual(M.edParseTessera(v.expect.options.schema), v.expect.parsed, v.name);
  }
  for (const v of V2_VECTORS.parse_errors) {
    if (v.error === "bad_version") continue; // "v3;r=100" is a valid v3 header now
    const r = M.edParseTessera(v.schema);
    assert.equal(r.ok, false, JSON.stringify(v.schema));
    assert.equal(r.error, v.error, JSON.stringify(v.schema));
  }
});

test("tessera v3: shared parse-error vectors are rejected with the given code", () => {
  assert.ok(VECTORS.parse_errors.length >= 20);
  for (const v of VECTORS.parse_errors) {
    const r = M.edParseTessera(v.schema);
    assert.equal(r.ok, false, JSON.stringify(v.schema));
    assert.equal(r.error, v.error, JSON.stringify(v.schema));
  }
});

test("tessera v2: all chunks are distinct; a would-be collision is shortened, joined schema unchanged (docs 4.2)", () => {
  // Plain chunking of a repetitive string collides; tesseraChunk shortens instead.
  const rep = "abcdefghijklmnop".repeat(16);
  const naive = rep.match(/.{1,64}/g);
  assert.ok(new Set(naive).size < naive.length, "naive chunking collides");
  const chunks = M.tesseraChunk(rep, 64);
  assert.equal(new Set(chunks).size, chunks.length);
  assert.equal(chunks.join(""), rep);
  assert.ok(chunks.every((c) => c.length >= 1 && c.length <= 64));
  assert.ok(chunks.some((c) => c.length === 63), "colliding chunk shortened to 63");
  // Export of the repetitive drawing: distinct chunks, parses back, 16-chunk / 1280 B budget kept.
  const out = M.edExportTessera(REPETITIVE_CONFIG);
  assert.equal(new Set(out.chunks).size, out.chunks.length);
  assert.ok(out.chunks.length <= 16);
  assert.ok(Buffer.byteLength(JSON.stringify(out.options)) <= 1280);
  const parsed = M.edParseTessera(out.options.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.labels.length, 16);
  // Parser: duplicate chunks are rejected (array input only).
  assert.equal(M.edParseTessera(["v2;r=100;Ps0000zz00;", "Ps0000zz00;", "Ps0000zz00;"]).error, "duplicate_chunk");
  assert.equal(M.edParseTessera(["v2;r=100", "v2;r=100"]).error, "duplicate_chunk");
  assert.equal(M.edParseTessera("v2;r=100;Ps0000zz00;Ps0000zz00").ok, true);
});

test("tessera v2: empty chunk is rejected, entity-less alarm symbol uses an empty act field", () => {
  assert.equal(M.edParseTessera(["v2;r=100;", ""]).error, "bad_chunk");
  assert.equal(M.edParseTessera(["", "v2;r=100"]).error, "bad_chunk");
  assert.equal(M.edParseTessera(["v2;r=100"]).ok, true);
  // Single string = already joined schema (reference behaviour, docs/TESSERA.md 4.2).
  assert.equal(M.edParseTessera("v2;r=100;" + "Ps0000zz00;".repeat(8)).ok, true);
  assert.equal(M.edParseTessera("v2;r=100;Spu10201,,,0").ok, true);
});

test("tessera v3: hand-checked minimal vector (1:1 canvas)", () => {
  const v = VECTORS.export.find((x) => x.name === "minimal_1to1");
  // The pump's 40 x 40 box on a 1295 x 1295 canvas: size "14" "14" (base36 40).
  assert.deepStrictEqual(v.expect.chunks, ["v3;r=100;Ps0000zz00;Spu102011414,0,t;L2s5k2,1,°C;Bzzzz1,u"]);
  assert.deepStrictEqual(Object.keys(v.expect.options), ["schema", "e1", "e2", "e3"]);
  assert.equal(v.expect.options.e2, "binary_sensor.kazan_hiba");
});

test("tessera v2: examples/hybrid-heating.yaml export fits the Tessera budget (#25 acceptance)", () => {
  const r = M.edImportText(fs.readFileSync(path.join(ROOT, "examples", "hybrid-heating.yaml"), "utf8"));
  assert.equal(r.ok, true);
  const out = M.edExportTessera(r.config);
  assert.equal(out.bytes.fits, true);
  assert.ok(out.chunks.length >= 1 && out.chunks.length <= 16, "chunks: " + out.chunks.length);
  for (const c of out.chunks) assert.ok(Array.from(c).length <= 64, "chunk too long: " + c);
  const bytes = Buffer.byteLength(JSON.stringify(out.options), "utf8");
  assert.equal(out.bytes.totalOptionBytes, bytes);
  assert.ok(bytes <= 1280, "options JSON bytes: " + bytes);
  assert.equal(out.warnings.some((w) => w.code === "over_budget"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(out.options, "title"), false);
  const parsed = M.edParseTessera(out.options.schema);
  assert.equal(parsed.ok, true);
  assert.ok(parsed.symbols.length > 0 && parsed.pipes.length > 0);
});

test("tessera v2: aspect ratio header and base36 coordinates", () => {
  assert.equal(M.tesseraAspectRatio(800, 300), 267);
  assert.equal(M.tesseraAspectRatio(300, 800), 38);
  assert.equal(M.tesseraAspectRatio(10000, 10), 9999);
  assert.equal(M.tesseraAspectRatio(10, 10000), 1);
  assert.equal(M.tesseraCoord36(0), "00");
  assert.equal(M.tesseraCoord36(35), "0z");
  assert.equal(M.tesseraCoord36(36), "10");
  assert.equal(M.tesseraCoord36(1295), "zz");
  assert.equal(M.tesseraNormCoord(800, 800), 1295);
  assert.equal(M.tesseraNormCoord(-5, 800), 0);
  const out = M.edExportTessera({ canvas: { width: 300, height: 800 } });
  assert.deepStrictEqual(out.chunks, ["v3;r=38"]);
  assert.deepStrictEqual(M.edParseTessera(out.chunks), { ok: true, version: 3, ratio: 38, pipes: [], symbols: [], labels: [], bells: [] });
});

test("tessera v2: chunking never splits a code point and the 64-character limit counts characters", () => {
  const s = "a".repeat(63) + "°" + "😀" + "b";
  const chunks = M.tesseraChunk(s, 64);
  assert.deepStrictEqual(chunks, ["a".repeat(63) + "°", "😀b"]);
  assert.equal(M.edParseTessera(["v2;r=100;L0000", "0,,°C"]).labels[0].unit, "°C");
  // over 16 chunks is never produced: the exporter prunes instead
  const pipes = Array.from({ length: 24 }, (_, i) => ({ id: "p" + i, medium: "supply", points: Array.from({ length: 8 }, (_, k) => [k * 100, (k % 2) * 300 + i * 10]) }));
  const out = M.edExportTessera({ canvas: { width: 1000, height: 1000 }, pipes });
  assert.ok(out.chunks.length <= 16);
  assert.equal(out.bytes.fits, true);
});

test("tessera preview: uniform centred scale from r, base36 coordinates, tappable and omitted", () => {
  // 1295 x 1295 canvas -> r=100: square drawing centred in a wide 'full' screen (480 x 320).
  const parsed = M.edParseTessera(["v2;r=100;Ps0000zz00;Spu10201,0,t;L2s5k2,1,°C;Bzzzz1,u"]);
  assert.ok(parsed.ok);
  const m = M.tesseraPreviewModel(parsed, "full", [{ slot: "e1", entity: "switch.a" }, { slot: "e2", entity: "sensor.b" }, { slot: "e3", entity: "sensor.c" }]);
  assert.ok(m.ok);
  assert.deepEqual([m.width, m.height], [480, 320]);
  assert.deepEqual(m.frame, { x: 80, y: 0, w: 320, h: 320 });
  const pipe = m.items.find((i) => i.type === "pipe");
  assert.deepEqual(pipe.points, [[80, 0], [400, 0]]);
  const sym = m.items.find((i) => i.type === "symbol");
  assert.equal(sym.kind, "pu");
  assert.equal(sym.rot, 90);
  assert.equal(sym.tappable, true);
  assert.equal(m.tappable, 1);
  const bell = m.items.find((i) => i.type === "bell");
  assert.deepEqual([bell.x, bell.y], [400, 320]);
  const lbl = m.items.find((i) => i.type === "label");
  assert.equal(lbl.text, "sensor.c °C");
  // tile sizes
  assert.deepEqual(M.tesseraPreviewSizePx("2x2"), { w: 248, h: 248 });
  assert.deepEqual(M.tesseraPreviewSizePx("4x3"), { w: 504, h: 376 });
  // wide drawing (r=300) in a 2x2 tile: full width, letterboxed vertically
  const w = M.tesseraPreviewModel(M.edParseTessera(["v2;r=300;Ps0000zz00"]), "2x2");
  assert.ok(Math.abs(w.frame.h - 248 / 3) < 0.1 && Math.abs(w.frame.y - (248 - 248 / 3) / 2) < 0.1);
  assert.equal(M.tesseraPreviewModel({ ok: false, error: "x" }, "2x2").ok, false);
  const om = M.tesseraPreviewOmitted({ pipes: [1, 2], symbols: [1, 2, 3], labels: [], bells: [1], texts: [1] }, parsed);
  assert.deepEqual(om, { pipes: 1, symbols: 2, labels: 0, bells: 0, texts: 1 });
});

test("tessera preview: a v3 symbol keeps its on-canvas size after the preview's rotation (review P2-1)", () => {
  // Tank 40 x 80 on the canvas (1295 x 1295, so the wire size): rot 1 and rot 0.
  const parsed = M.edParseTessera(["v3;r=100;Stk102011428;Stk202001428"]);
  assert.ok(parsed.ok);
  const m = M.tesseraPreviewModel(parsed, "full");
  const [turned, plain] = m.items.filter((i) => i.type === "symbol");
  // Frame 320 px: 40 -> 10 px, 80 -> 20 px. The preview rotates the box by rot, so the
  // turned item holds the sides swapped back: drawn, it is again 10 wide and 20 tall.
  assert.deepEqual([turned.rot, turned.w, turned.h], [90, 20, 10]);
  assert.deepEqual([plain.rot, plain.w, plain.h], [0, 10, 20]);
});

test("tessera preview: omitted elements become ghosts with the same mapping, counted per config pipe (#27)", () => {
  const cfg = {
    canvas: { width: 1000, height: 1000 },
    pipes: [
      { id: "p1", points: [[0, 0], [1000, 0]] },
      { id: "p2", points: [[0, 500], [1000, 500]], medium: "water" },
    ],
    symbols: [{ id: "s1", type: "pump", x: 500, y: 500, rotation: 90 }],
    labels: [{ id: "l1", x: 100, y: 100, entity: "sensor.x", attribute: "temp" }],
    bells: [{ id: "b1", x: 900, y: 900, entities: ["foo.x"] }],
    texts: [{ id: "t1", x: 10, y: 20, text: "Hello" }],
  };
  const exp = M.edExportTessera(cfg);
  assert.ok(Array.isArray(exp.kept.pipes) && exp.kept.pipes.length === 2);
  // the label with an attribute and the unbound bell are dropped by the exporter
  assert.deepEqual(exp.kept.labels, []);
  assert.deepEqual(exp.kept.bells, []);
  const parsed = M.edParseTessera(exp.chunks);
  const norm = M.normalizeConfig(cfg).config;
  const m = M.tesseraPreviewModel(parsed, "full", exp.entities, norm, exp.kept);
  assert.ok(m.ok);
  const types = m.ghosts.map((g) => g.type).sort();
  assert.deepEqual(types, ["bell", "label", "text"]);
  const bell = m.ghosts.find((g) => g.type === "bell");
  // square drawing centred in 480 x 320: x = 80 + 0.9 * 320 = 368, y = 0.9 * 320 = 288
  assert.ok(Math.abs(bell.x - 368) < 0.2 && Math.abs(bell.y - 288) < 0.2, JSON.stringify(bell));
  assert.equal(m.ghosts.find((g) => g.type === "label").text, "sensor.x");
  assert.deepEqual(M.tesseraPreviewOmitted(norm, parsed, exp.kept), { pipes: 0, symbols: 0, labels: 1, bells: 1, texts: 1 });
  // a pipe missing from `kept` becomes a ghost polyline in the same mapping
  const m2 = M.tesseraPreviewModel(parsed, "full", exp.entities, norm, { pipes: [0], symbols: [0], labels: [], bells: [] });
  const gp = m2.ghosts.find((g) => g.type === "pipe");
  assert.deepEqual(gp.points, [[80, 160.1], [400, 160.1]]);
  assert.equal(M.tesseraPreviewOmitted(norm, parsed, { pipes: [0] }).pipes, 1);
  // no cfg/kept -> no ghosts
  assert.deepEqual(M.tesseraPreviewModel(parsed, "full", exp.entities).ghosts, []);
});

test("tessera: docs/TESSERA.md category table matches TESSERA_SYMBOL_KIND exactly (#26)", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
  const md = fs.readFileSync(path.join(root, "docs", "TESSERA.md"), "utf8");
  const start = md.indexOf("| Kód | Szimbólumtípusok");
  assert.ok(start >= 0, "category table not found");
  const docMap = {};
  for (const line of md.slice(start).split(/\r?\n/).slice(2)) {
    const m = /^\| `(\w\w)` \| (.+) \|$/.exec(line);
    if (!m) break;
    if (m[1] === "cu") continue;
    for (const tp of m[2].matchAll(/`([a-z0-9_]+)`/g)) {
      assert.equal(docMap[tp[1]], undefined, `duplicate in doc table: ${tp[1]}`);
      docMap[tp[1]] = m[1];
    }
  }
  assert.deepEqual(docMap, { ...M.TESSERA_SYMBOL_KIND });
  assert.ok(md.includes(`A ${Object.keys(M.TESSERA_SYMBOL_KIND).length} beépített szimbólum`), "symbol count in doc is stale");
});

test("tessera: toggle with another entity than the symbol's is not exported as a tap (#81)", () => {
  const toggle = (entity) => ({ action: "toggle", entity });
  const out = M.edExportTessera({
    canvas: { width: 1000, height: 500 },
    symbols: [
      { id: "a", type: "pump", x: 100, y: 100, entity: "switch.a", tap_action: toggle("switch.b") },
      { id: "b", type: "pump", x: 200, y: 100, tap_action: toggle("switch.b") },
      { id: "c", type: "pump", x: 300, y: 100, entity: "switch.c", tap_action: toggle("switch.c") },
    ],
  });
  // never a tap that would switch switch.a while the card switches switch.b
  assert.deepStrictEqual(acts(out), ["n", "n", "t"]);
  assert.equal(wcode(out, "unsupported_action").count, 2);
});
