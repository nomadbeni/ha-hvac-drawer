// Unit tests for sparkline pure functions (src/sparkline.js) and label sparkline config schema.
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();

const H = 3600 * 1000;
const BASE = Date.UTC(2026, 11, 21, 12, 0, 0);

test("sparklineExtract: unix seconds, anchor before start, hold to end, skip invalid", () => {
  const hist = [
    { s: "42.0", lu: (BASE - 25 * H) / 1000 }, // before window -> becomes anchor
    { s: "unavailable", lu: (BASE - 10 * H) / 1000 },
    { s: "unknown", lu: (BASE - 9 * H) / 1000 },
    { s: "not-a-number", lu: (BASE - 8 * H) / 1000 },
    { s: "45.5", lu: (BASE - 6 * H) / 1000 },
    { s: "48", lu: (BASE - 2 * H) / 1000 },
    { s: "99", lu: (BASE + 1 * H) / 1000 }, // after endMs -> ignored
  ];
  const pts = U.sparklineExtract(hist, BASE - 24 * H, BASE, null);
  assert.deepEqual(pts, [
    { t: BASE - 24 * H, v: 42 },
    { t: BASE - 6 * H, v: 45.5 },
    { t: BASE - 2 * H, v: 48 },
    { t: BASE, v: 48 },
  ]);
});

test("sparklineExtract: ISO timestamps, unsorted input, attribute extraction", () => {
  const t1 = new Date(BASE - 2 * H).toISOString();
  const t2 = new Date(BASE - 1 * H).toISOString();
  const hist = [
    { state: "heating", last_updated: t2, attributes: { current_temperature: 21.5 } },
    { state: "idle", last_updated: t1, attributes: { current_temperature: 20 } },
    { state: "heating", last_updated: t2, attributes: { current_temperature: null } },
  ];
  const pts = U.sparklineExtract(hist, BASE - 3 * H, BASE, "current_temperature");
  assert.deepEqual(pts, [
    { t: BASE - 2 * H, v: 20 },
    { t: BASE - 1 * H, v: 21.5 },
    { t: BASE, v: 21.5 },
  ]);
  assert.deepEqual(U.sparklineExtract(hist, BASE - 3 * H, BASE, "missing_attr"), []);
  assert.deepEqual(U.sparklineExtract(null, BASE - 3 * H, BASE, null), []);
  assert.deepEqual(U.sparklineExtract(hist, BASE, BASE - H, null), []);
});

test("sparklineBuildPaths: empty, single point, flat series, normal series", () => {
  assert.deepEqual(U.sparklineBuildPaths([], 0, 100, 56, 16), {
    line: "",
    area: "",
    last: null,
    min: null,
    max: null,
  });

  const single = U.sparklineBuildPaths([{ t: 50, v: 25 }], 0, 100, 56, 16);
  assert.equal(single.min, 25);
  assert.equal(single.max, 25);
  assert.match(single.line, /^M1\.5 8 L54\.5 8$/);
  assert.match(single.area, /Z$/);
  assert.deepEqual(single.last, [54.5, 8]);

  const flat = U.sparklineBuildPaths(
    [
      { t: 0, v: 30 },
      { t: 100, v: 30 },
    ],
    0,
    100,
    56,
    16
  );
  assert.equal(flat.min, 30);
  assert.equal(flat.max, 30);
  assert.equal(flat.line, "M1.5 8 L54.5 8");

  const norm = U.sparklineBuildPaths(
    [
      { t: 0, v: 10 },
      { t: 50, v: 20 },
      { t: 100, v: 15 },
    ],
    0,
    100,
    56,
    16
  );
  assert.equal(norm.min, 10);
  assert.equal(norm.max, 20);
  assert.ok(norm.line.startsWith("M1.5 14.5 L28 1.5 L54.5 "));
  assert.ok(norm.area.endsWith("L1.5 14.5 Z"));
});

test("sparklineBuildPaths: downsamples > 120 points preserving endpoints and extrema", () => {
  const pts = [];
  for (let i = 0; i < 400; i++) {
    let v = 20 + Math.sin(i / 10) * 2;
    if (i === 123) v = 100; // global max
    if (i === 277) v = -50; // global min
    pts.push({ t: i * 1000, v });
  }
  const geom = U.sparklineBuildPaths(pts, 0, 399 * 1000, 60, 20);
  const segCount = geom.line.split(" L").length;
  assert.ok(segCount <= 120, `expected <= 120 points, got ${segCount}`);
  assert.equal(geom.max, 100);
  assert.equal(geom.min, -50);
  assert.ok(geom.line.includes(" 1.5") || geom.line.includes(" 18.5"), "extrema should map to plot top/bottom");
});

test("config schema: labels[].sparkline defaults, object, validation errors", () => {
  const base = {
    schema: 1,
    labels: [
      { id: "l_none", x: 10, y: 10, entity: "sensor.puffer_felso_homerseklet" },
      { id: "l_false", x: 20, y: 10, entity: "sensor.puffer_felso_homerseklet", sparkline: false },
      { id: "l_true", x: 30, y: 10, entity: "sensor.puffer_felso_homerseklet", sparkline: true },
      {
        id: "l_obj",
        x: 40,
        y: 10,
        entity: "sensor.puffer_felso_homerseklet",
        sparkline: { hours: 48, width: 80, height: 24, position: "below", color: "#ff5500" },
      },
    ],
  };
  const ok = U.normalizeConfig(base);
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.config.labels[0].sparkline, null);
  assert.equal(ok.config.labels[1].sparkline, null);
  assert.deepEqual(ok.config.labels[2].sparkline, { hours: 24, width: 56, height: 16, position: "right", color: null });
  assert.deepEqual(ok.config.labels[3].sparkline, { hours: 48, width: 80, height: 24, position: "below", color: "#ff5500" });

  const bad = U.normalizeConfig({
    schema: 1,
    labels: [
      { id: "b1", x: 10, y: 10, entity: "sensor.a", sparkline: "yes" },
      { id: "b2", x: 20, y: 10, entity: "sensor.a", sparkline: { hours: 999, width: 5, height: 500, position: "diag", color: "javascript:1" } },
    ],
  });
  const paths = bad.errors.map((e) => e.path);
  assert.ok(paths.includes("labels[0].sparkline"));
  assert.ok(paths.includes("labels[1].sparkline.hours"));
  assert.ok(paths.includes("labels[1].sparkline.width"));
  assert.ok(paths.includes("labels[1].sparkline.height"));
  assert.ok(paths.includes("labels[1].sparkline.position"));
  assert.ok(paths.includes("labels[1].sparkline.color"));
});

test("display compile: warns sparkline_left without changing slots", () => {
  const res = U.normalizeConfig({
    schema: 1,
    canvas: { width: 400, height: 200 },
    labels: [{ id: "l1", x: 200, y: 100, entity: "sensor.puffer_felso_homerseklet", sparkline: true }],
  });
  const comp = U.displayCompile(res.config, 400, 200, { "sensor.puffer_felso_homerseklet": { state: "55.2", attributes: { unit_of_measurement: "°C" } } }, null, {});
  assert.ok(comp.warnings.some((w) => w.code === "sparkline_left"));
});
