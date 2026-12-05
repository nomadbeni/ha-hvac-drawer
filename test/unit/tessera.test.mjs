import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const M = load();

test("tessera: all 69 built-in symbol types map explicitly (not custom)", () => {
  const types = M.SYMBOL_TYPES();
  assert.ok(types.length >= 69);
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
  assert.equal(out.format, "hvac-tessera-v1");
  assert.equal(out.title, "Kazánkör");
  assert.equal(out.bytes.fits, true);
  assert.ok(out.bytes.schemaBytes > 0);
  assert.ok(out.bytes.totalOptionBytes <= 1280);
  assert.equal(out.warnings.length, 0);

  // Entity priority: interactive symbol first, then alarms, then other symbols, labels, flow.
  assert.equal(out.entities[0].slot, "e1");
  assert.equal(out.entities[0].entity, "switch.kazan_szivattyu");
  assert.equal(out.options.e1, "switch.kazan_szivattyu");
  assert.equal(out.options.schema, out.schema);

  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.version, 1);
  // Collinear middle point (300,250) simplified out -> 3 points: 10.50, 50.50, 50.20.
  assert.equal(parsed.pipes.length, 1);
  assert.equal(parsed.pipes[0].med, "s");
  assert.deepStrictEqual(parsed.pipes[0].pts, [[10, 50], [50, 50], [50, 20]]);
  assert.ok(parsed.pipes[0].flowIdx >= 0);

  assert.equal(parsed.symbols.length, 2);
  assert.equal(parsed.symbols[0].kind, "pu");
  assert.equal(parsed.symbols[0].x, 50);
  assert.equal(parsed.symbols[0].y, 50);
  assert.equal(parsed.symbols[0].rot, 1);
  assert.equal(parsed.symbols[0].eIdx, 0);
  assert.equal(parsed.symbols[0].act, "t");
  assert.ok(parsed.symbols[0].alarmIdx >= 0);

  assert.equal(parsed.labels.length, 1);
  assert.equal(parsed.labels[0].prec, 1);
  assert.equal(parsed.labels[0].unit, "°C");

  assert.equal(parsed.bells.length, 1);
  assert.equal(parsed.bells[0].eIdxs.length, 2);
});

test("tessera: 12-entity limit omits extras with warning", () => {
  const symbols = [];
  for (let i = 0; i < 15; i++) {
    symbols.push({ id: "s" + i, type: "temp_sensor", x: i * 50, y: 100, entity: `sensor.temp_${i}` });
  }
  const out = M.edExportTessera({ canvas: { width: 1000, height: 500 }, symbols });
  assert.equal(out.entities.length, 12);
  const w = out.warnings.find((x) => x.code === "entity_limit");
  assert.ok(w);
  assert.equal(w.max, 12);
  assert.equal(w.count, 3);
  assert.equal(w.entities.length, 3);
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
  // Delimiters stripped and truncated to 6 chars, cannot inject a new P: record.
  assert.equal(parsed.pipes.length, 0);
  assert.equal(parsed.labels.length, 1);
  assert.ok(parsed.labels[0].unit.length <= 6);
  assert.ok(!/[;,:.\-+\r\n]/.test(parsed.labels[0].unit));
});

test("tessera: prunes lower-priority items to stay within 1280 B budget", () => {
  const pipes = [];
  for (let i = 0; i < 60; i++) {
    pipes.push({
      id: "p" + i,
      medium: "supply",
      points: [[10, i * 10], [200, i * 10], [200, i * 10 + 5], [500, i * 10 + 5]],
    });
  }
  const out = M.edExportTessera({
    title: "Nagy gépészeti séma",
    canvas: { width: 1000, height: 1000 },
    pipes,
    symbols: [{ id: "s1", type: "pump", x: 500, y: 500, entity: "switch.fo_szivattyu" }],
  });
  assert.equal(out.bytes.fits, true);
  assert.ok(out.bytes.totalOptionBytes <= 1280);
  assert.ok(out.warnings.some((w) => w.code === "pruned" && w.count > 0));
  const parsed = M.edParseTessera(out.schema);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.symbols.length, 1);
});

test("tessera: edParseTessera rejects malformed wire strings", () => {
  assert.equal(M.edParseTessera("").ok, false);
  assert.equal(M.edParseTessera("v2;S:pu,10,10,0").ok, false);
  assert.equal(M.edParseTessera("v1;X:1,2").ok, false);
  assert.equal(M.edParseTessera("v1;P:s,10.20").ok, false);
  assert.equal(M.edParseTessera("v1;S:pu,10,10,0,z").ok, false);
  assert.equal(M.edParseTessera("v1;B:10,10,z").ok, false);
});
