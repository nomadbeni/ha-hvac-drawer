import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();

test("schema v1 frozen contract: version and default structure", () => {
  assert.equal(U.SCHEMA_VERSION, 1);
  const r = U.normalizeConfig({ type: "custom:hvac-drawer-card" });
  assert.deepEqual(r.errors, []);
  assert.equal(r.config.schema, 1);
  assert.deepEqual(
    Object.keys(r.config).sort(),
    ["bells", "canvas", "customDefs", "labels", "options", "pipes", "schema", "symbols", "texts", "title"]
  );
  assert.deepEqual(r.config.canvas, { width: 800, height: 450, background: "none", grid: 10 });
  assert.deepEqual(r.config.options, {
    animations: true,
    show_unavailable: true,
    action_handler: "auto",
    alarm_blink: true,
    alarm_summary: false,
    symbol_style: "flat",
  });
});

test("backwards compatibility: v0.1.0 config (no schema, no bells/grid/custom_symbols, legacy call-service)", () => {
  const v01 = {
    type: "custom:hvac-drawer-card",
    title: "Kazánkör",
    canvas: { width: 1000, height: 500 },
    options: { animations: true, show_unavailable: true },
    pipes: [
      { id: "p1", medium: "supply", points: [[50, 100], [450, 100]], width: 6, flow: "binary_sensor.kazan_kor1_aramlas" },
    ],
    symbols: [
      {
        id: "s1",
        type: "pump",
        x: 200,
        y: 100,
        entity: "switch.kazan_kor1_szivattyu",
        tap_action: {
          action: "call-service",
          service: "switch.toggle",
          service_data: { entity_id: "switch.kazan_kor1_szivattyu" },
          confirmation: true,
        },
      },
    ],
    labels: [
      { id: "l1", x: 200, y: 60, entity: "sensor.puffer_felso_homerseklet", precision: 1 },
    ],
    texts: [{ id: "t1", x: 20, y: 30, text: "Kazánkör", size: 16 }],
  };
  const r = U.normalizeConfig(v01);
  assert.deepEqual(r.errors, []);
  assert.equal(r.config.schema, 1);
  assert.equal(r.config.canvas.grid, 10);
  assert.equal(r.config.options.alarm_blink, true);
  assert.equal(r.config.options.alarm_summary, false);
  assert.equal(r.config.bells.length, 0);
  // Legacy call-service normalized to perform-action while preserving data & confirmation
  assert.equal(r.config.symbols[0].tap_action.action, "perform-action");
  assert.equal(r.config.symbols[0].tap_action.perform_action, "switch.toggle");
  assert.deepEqual(r.config.symbols[0].tap_action.data, { entity_id: "switch.kazan_kor1_szivattyu" });
  assert.equal(r.config.symbols[0].tap_action.confirmation, true);
});

test("backwards compatibility: v0.2.0 config (bells shorthand, symbol alarm shorthand & object)", () => {
  const v02 = {
    type: "custom:hvac-drawer-card",
    schema: 1,
    options: { alarm_blink: false, alarm_summary: true },
    symbols: [
      { id: "s1", type: "boiler_gas", x: 100, y: 100, alarm: "binary_sensor.kazan_hiba" },
      { id: "s2", type: "pump", x: 220, y: 100, alarm: { entity: "sensor.futes_nyomas", alarm_when: { below: 0.8 }, alarm_unavailable: true } },
    ],
    bells: [
      { id: "b1", x: 350, y: 40, entity: "binary_sensor.kazan_hiba" },
      { id: "b2", x: 400, y: 40, entities: ["binary_sensor.kazan_hiba", "binary_sensor.gaz_szivargas"] },
    ],
  };
  const r = U.normalizeConfig(v02);
  assert.deepEqual(r.errors, []);
  assert.equal(r.config.options.alarm_blink, false);
  assert.equal(r.config.options.alarm_summary, true);
  assert.equal(r.config.symbols[0].alarm.entity, "binary_sensor.kazan_hiba");
  assert.equal(r.config.symbols[1].alarm.alarm_unavailable, true);
  assert.deepEqual(r.config.symbols[1].alarm.alarm_when, [{ below: 0.8 }]);
  assert.deepEqual(r.config.bells[0].entities, ["binary_sensor.kazan_hiba"]);
  assert.deepEqual(r.config.bells[1].entities, ["binary_sensor.kazan_hiba", "binary_sensor.gaz_szivargas"]);
});

test("backwards compatibility: v0.3.0 & v0.4.0 config (canvas.grid, custom_symbols, editor round-trip)", () => {
  const v04 = {
    type: "custom:hvac-drawer-card",
    schema: 1,
    canvas: { width: 900, height: 500, grid: 20, background: "card" },
    custom_symbols: [
      {
        id: "my_box",
        name: "My box",
        width: 48,
        height: 48,
        svg: '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" fill="active" stroke="ink"/></svg>',
      },
    ],
    symbols: [{ id: "s1", type: "custom_my_box", x: 200, y: 200, entity: "switch.kazan_kor1_szivattyu" }],
    future_unknown_key: { keep: "ignored-by-card-kept-by-editor" },
  };
  const r = U.normalizeConfig(v04);
  assert.deepEqual(r.errors, []);
  assert.equal(r.config.canvas.grid, 20);
  assert.ok(r.config.customDefs.custom_my_box);
  // Editor round-trip preserves schema: 1, custom_symbols, and unknown keys
  const doc = U.edPrepare(v04);
  const out = U.edOutput(doc);
  assert.equal(out.schema, 1);
  assert.equal(out.canvas.grid, 20);
  assert.deepEqual(out.future_unknown_key, { keep: "ignored-by-card-kept-by-editor" });
  const r2 = U.normalizeConfig(out);
  assert.deepEqual(r2.errors, []);
  assert.ok(r2.config.customDefs.custom_my_box);
});

test("migrateConfig: multi-step migration chain, immutability, and prototype safety", () => {
  const migrations = {
    1: (doc) => {
      const next = Object.assign({}, doc, { schema: 2, title: (doc.title || "") + " [m2]" });
      return next;
    },
    2: (doc) => {
      const next = Object.assign({}, doc, { schema: 3, migrated: true });
      return next;
    },
  };
  const orig = { schema: 1, title: "Plant", symbols: [{ type: "pump", x: 10, y: 20 }] };
  const snapshot = JSON.stringify(orig);
  const out = U.migrateConfig(orig, migrations);
  assert.equal(out.schema, 3);
  assert.equal(out.title, "Plant [m2]");
  assert.equal(out.migrated, true);
  assert.equal(JSON.stringify(orig), snapshot, "input object must not be mutated");

  // Omitted schema starts at version 1
  const noSchema = U.migrateConfig({ title: "Legacy" }, migrations);
  assert.equal(noSchema.schema, 3);
  assert.equal(noSchema.title, "Legacy [m2]");

  // Prototype pollution keys are stripped during migration
  const hostile = JSON.parse('{"schema":1,"__proto__":{"polluted":1},"title":"X"}');
  const clean = U.migrateConfig(hostile, migrations);
  assert.equal(clean.schema, 3);
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, "__proto__"), false);
});

test("migrateConfig: future schema > SCHEMA_VERSION and invalid schema degrade gracefully", () => {
  const future = {
    schema: 99,
    title: "Future plant",
    symbols: [{ id: "s1", type: "pump", x: 50, y: 50 }],
  };
  const r = U.normalizeConfig(future);
  assert.equal(r.fatal, undefined);
  assert.deepEqual(r.errors.map((e) => e.code), ["unsupported_schema"]);
  assert.equal(r.errors[0].params.schema, 99);
  // Recognizable elements still render
  assert.equal(r.config.symbols.length, 1);
  assert.equal(r.config.title, "Future plant");

  // Invalid schema values (0, -1, string) report bad_value without crashing
  for (const bad of [0, -1, "v1"]) {
    const rb = U.normalizeConfig({ schema: bad, symbols: [{ id: "s1", type: "pump", x: 10, y: 10 }] });
    assert.equal(rb.fatal, undefined);
    assert.deepEqual(rb.errors.map((e) => e.code), ["bad_value"]);
    assert.equal(rb.config.symbols.length, 1);
  }
});
