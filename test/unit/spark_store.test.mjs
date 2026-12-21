// Unit tests for SparkStore (src/spark_store.js).
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();

const H = 3600 * 1000;
const BASE = Date.UTC(2026, 11, 21, 12, 0, 0);

function lbl(id, entity, hours = 24, attribute = null) {
  return { id, entity, attribute, sparkline: { hours, width: 56, height: 16, position: "right", color: null } };
}

test("sparkKey: builds entity|attribute|hours key and handles missing fields", () => {
  assert.equal(U.sparkKey(lbl("l1", "sensor.puffer_felso_homerseklet", 24, null)), "sensor.puffer_felso_homerseklet||24");
  assert.equal(
    U.sparkKey(lbl("l2", "climate.nappali", 12, "current_temperature")),
    "climate.nappali|current_temperature|12"
  );
  assert.equal(U.sparkKey(null), "");
  assert.equal(U.sparkKey({ id: "l3", entity: "sensor.a", sparkline: null }), "");
});

test("planFetch: selects due labels, respects throttle window, builds WS payload", () => {
  const store = new U.SparkStore(60000);
  assert.equal(store.planFetch([], BASE), null);
  assert.equal(store.planFetch(null, BASE), null);

  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);
  const l2 = lbl("l2", "sensor.puffer_also_homerseklet", 6);
  const plan = store.planFetch([l1, l2], BASE);
  assert.ok(plan);
  assert.equal(plan.gen, 0);
  assert.equal(plan.now, BASE);
  assert.deepEqual(plan.due.map((l) => l.id), ["l1", "l2"]);
  assert.deepEqual(plan.request, {
    type: "history/history_during_period",
    start_time: new Date(BASE - 24 * H).toISOString(),
    end_time: new Date(BASE).toISOString(),
    entity_ids: ["sensor.puffer_felso_homerseklet", "sensor.puffer_also_homerseklet"],
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });

  // Placeholders were written so another call inside the throttle window is skipped.
  assert.ok(store.get(l1));
  assert.equal(store.get(l1).fetchedAt, BASE);
  assert.equal(store.planFetch([l1, l2], BASE + 30000), null);
  assert.equal(store.planFetch([l1, l2], BASE + 59999), null);

  // At or after the throttle boundary, both become due again.
  const plan2 = store.planFetch([l1, l2], BASE + 60000);
  assert.ok(plan2);
  assert.deepEqual(plan2.due.map((l) => l.id), ["l1", "l2"]);
});

test("planFetch: deduplicates identical keys and entities, sets attribute flags and maxHours", () => {
  const store = new U.SparkStore(60000);
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 12);
  const l2 = lbl("l2", "sensor.puffer_felso_homerseklet", 12); // identical key to l1
  const l3 = lbl("l3", "sensor.puffer_felso_homerseklet", 48); // same entity, longer window
  const l4 = lbl("l4", "climate.nappali", 6, "current_temperature"); // has attribute

  const plan = store.planFetch([l1, l2, l3, l4], BASE);
  assert.ok(plan);
  // Both l1 and l2 are included in due so both get repainted on response.
  assert.deepEqual(plan.due.map((l) => l.id), ["l1", "l2", "l3", "l4"]);
  // Entities are deduplicated in the WS request.
  assert.deepEqual(plan.request.entity_ids, ["sensor.puffer_felso_homerseklet", "climate.nappali"]);
  // maxHours is 48 and attribute presence disables minimal_response / no_attributes.
  assert.equal(plan.request.start_time, new Date(BASE - 48 * H).toISOString());
  assert.equal(plan.request.minimal_response, false);
  assert.equal(plan.request.no_attributes, false);
});

test("applyResponse: extracts and caches points once per key, returns pairs for all due labels", () => {
  const store = new U.SparkStore(60000);
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 12);
  const l2 = lbl("l2", "sensor.puffer_felso_homerseklet", 12);
  const l3 = lbl("l3", "climate.nappali", 6, "current_temperature");

  const plan = store.planFetch([l1, l2, l3], BASE);
  const res = {
    "sensor.puffer_felso_homerseklet": [
      { s: "50.0", lu: (BASE - 10 * H) / 1000 },
      { s: "55.0", lu: (BASE - 2 * H) / 1000 },
    ],
    "climate.nappali": [
      { state: "heating", last_updated: new Date(BASE - 3 * H).toISOString(), attributes: { current_temperature: 21.5 } },
    ],
  };

  const updates = store.applyResponse(plan, res, BASE);
  assert.ok(updates);
  assert.equal(updates.length, 3);
  assert.equal(updates[0].label.id, "l1");
  assert.equal(updates[1].label.id, "l2");
  // l1 and l2 share the exact same cached entry object.
  assert.strictEqual(updates[0].entry, updates[1].entry);
  assert.deepEqual(updates[0].entry.points, [
    { t: BASE - 10 * H, v: 50 },
    { t: BASE - 2 * H, v: 55 },
    { t: BASE, v: 55 },
  ]);
  assert.equal(updates[2].label.id, "l3");
  assert.deepEqual(updates[2].entry.points, [
    { t: BASE - 3 * H, v: 21.5 },
    { t: BASE, v: 21.5 },
  ]);
  assert.strictEqual(store.get(l1), updates[0].entry);
  assert.strictEqual(store.get(l3), updates[2].entry);
});

test("applyResponse: ignores stale generation after clear() or invalidate()", () => {
  const store = new U.SparkStore(60000);
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);
  const plan1 = store.planFetch([l1], BASE);
  const res = { "sensor.puffer_felso_homerseklet": [{ s: "52", lu: (BASE - H) / 1000 }] };

  store.invalidate();
  assert.equal(store.applyResponse(plan1, res, BASE), null);
  // Cached placeholder still exists after invalidate (not cleared), but was not populated with points.
  assert.deepEqual(store.get(l1).points, []);

  // After clear(), cache is empty and old plans are also ignored.
  const plan2 = store.planFetch([l1], BASE + 60000);
  assert.ok(plan2);
  store.clear();
  assert.equal(store.get(l1), undefined);
  assert.equal(store.applyResponse(plan2, res, BASE + 60000), null);
  assert.equal(store.get(l1), undefined);
});

test("appendLive: prunes old points, appends numeric readings, skips invalid states, dedups via seenKeys", () => {
  const store = new U.SparkStore(60000);
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 2);
  const l2 = lbl("l2", "sensor.puffer_felso_homerseklet", 2);
  const lAttr = lbl("l3", "climate.nappali", 2, "current_temperature");

  // Seed cache with an older point outside the 2h window at BASE + 1h and an in-window point.
  const plan = store.planFetch([l1], BASE);
  store.applyResponse(
    plan,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "40", lu: (BASE - 1.5 * H) / 1000 },
        { s: "45", lu: (BASE - 0.5 * H) / 1000 },
      ],
    },
    BASE
  );

  // Invalid / unavailable / boolean / non-numeric readings return null and do not touch cache.
  assert.equal(store.appendLive(l1, null, BASE + H), null);
  assert.equal(store.appendLive(l1, { state: "unavailable" }, BASE + H), null);
  assert.equal(store.appendLive(l1, { state: "unknown" }, BASE + H), null);
  assert.equal(store.appendLive(l1, { state: "on" }, BASE + H), null);
  assert.equal(store.appendLive(l1, { state: true }, BASE + H), null);
  assert.equal(store.appendLive(lAttr, { state: "heat", attributes: { current_temperature: false } }, BASE + H), null);
  assert.equal(store.appendLive(lAttr, { state: "heat", attributes: {} }, BASE + H), null);

  // Valid live update at BASE + 1h: cutoff is BASE - 1h, so BASE - 1.5h is pruned.
  const seen = new Set();
  const e1 = store.appendLive(l1, { state: "51.5" }, BASE + H, seen);
  assert.ok(e1);
  assert.equal(e1.startMs, BASE - H);
  assert.equal(e1.endMs, BASE + H);
  assert.deepEqual(e1.points, [
    { t: BASE - 0.5 * H, v: 45 },
    { t: BASE, v: 45 },
    { t: BASE + H, v: 51.5 },
  ]);

  // Second label sharing the same key with the same seenKeys does not append a duplicate point.
  const e2 = store.appendLive(l2, { state: "51.5" }, BASE + H, seen);
  assert.strictEqual(e2, e1);
  assert.equal(e2.points.length, 3);

  // Live update for an uncached attribute label creates an entry with fetchedAt = 0 (still due for WS fetch).
  const eAttr = store.appendLive(lAttr, { state: "heating", attributes: { current_temperature: 22.3 } }, BASE + H);
  assert.ok(eAttr);
  assert.equal(eAttr.fetchedAt, 0);
  assert.deepEqual(eAttr.points, [{ t: BASE + H, v: 22.3 }]);
  const fetchAfterLive = store.planFetch([lAttr], BASE + H);
  assert.ok(fetchAfterLive);
  assert.deepEqual(fetchAfterLive.due.map((l) => l.id), ["l3"]);
  // Placeholder preserves existing live points until WS response arrives.
  assert.deepEqual(store.get(lAttr).points, [{ t: BASE + H, v: 22.3 }]);
});
