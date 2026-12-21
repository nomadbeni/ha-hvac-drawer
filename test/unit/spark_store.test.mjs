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

  // Valid live update at BASE + 1h: cutoff is BASE - 1h, so BASE - 1.5h (40) is retained as left-edge anchor at BASE - 1h.
  const seen = new Set();
  const e1 = store.appendLive(l1, { state: "51.5" }, BASE + H, seen);
  assert.ok(e1);
  assert.equal(e1.startMs, BASE - H);
  assert.equal(e1.endMs, BASE + H);
  assert.deepEqual(e1.points, [
    { t: BASE - H, v: 40 },
    { t: BASE - 0.5 * H, v: 45 },
    { t: BASE, v: 45 },
    { t: BASE + H, v: 51.5 },
  ]);

  // Second label sharing the same key with the same seenKeys does not append a duplicate point.
  const e2 = store.appendLive(l2, { state: "51.5" }, BASE + H, seen);
  assert.strictEqual(e2, e1);
  assert.equal(e2.points.length, 4);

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
  assert.equal(store.get(lAttr).loaded, false);
});

test("incremental refresh: skips per-minute refetch once loaded, fetches incrementally after SPARK_REFRESH_MS", () => {
  const MIN = 60 * 1000;
  const store = new U.SparkStore();
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);
  const l2 = lbl("l2", "sensor.puffer_also_homerseklet", 6);

  // Initial fetch requests full 24h window.
  const plan1 = store.planFetch([l1, l2], BASE);
  assert.ok(plan1);
  assert.equal(plan1.request.start_time, new Date(BASE - 24 * H).toISOString());
  assert.equal(plan1.incrementalKeys.size, 0);
  assert.equal(store.get(l1).loaded, false);
  assert.equal(store.get(l1).fullFetchedAt, 0);

  store.applyResponse(
    plan1,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "50.0", lu: (BASE - 20 * H) / 1000 },
        { s: "55.0", lu: (BASE - 2 * H) / 1000 },
      ],
      "sensor.puffer_also_homerseklet": [
        { s: "38.0", lu: (BASE - 4 * H) / 1000 },
        { s: "40.0", lu: (BASE - 1 * H) / 1000 },
      ],
    },
    BASE
  );

  const e1 = store.get(l1);
  assert.equal(e1.loaded, true);
  assert.equal(e1.fullFetchedAt, BASE);
  assert.equal(e1.lastSyncMs, BASE);

  // Inside SPARK_REFRESH_MS (15m), no redundant WS fetch is planned (even past 60s throttle).
  assert.equal(store.planFetch([l1, l2], BASE + 1 * MIN), null);
  assert.equal(store.planFetch([l1, l2], BASE + 5 * MIN), null);
  assert.equal(store.planFetch([l1, l2], BASE + 15 * MIN - 1), null);

  // Live update inside the refresh interval still appends without triggering WS fetch.
  const liveEntry = store.appendLive(l1, { state: "56.5" }, BASE + 5 * MIN);
  assert.ok(liveEntry);
  assert.equal(liveEntry.loaded, true);
  assert.equal(liveEntry.lastSyncMs, BASE);
  assert.equal(store.planFetch([l1, l2], BASE + 10 * MIN), null);

  // At SPARK_REFRESH_MS (15m), incremental fetch starts from lastSyncMs (BASE), NOT BASE + 15m - 24h.
  const t2 = BASE + 15 * MIN;
  const plan2 = store.planFetch([l1, l2], t2);
  assert.ok(plan2);
  assert.equal(plan2.request.start_time, new Date(BASE).toISOString());
  assert.equal(plan2.request.end_time, new Date(t2).toISOString());
  assert.equal(plan2.incrementalKeys.size, 2);

  // Apply incremental response: authoritative history in [BASE, t2] replaces live reading and merges with prior points.
  const updates = store.applyResponse(
    plan2,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "55.0", lu: BASE / 1000 },
        { s: "56.5", lu: (BASE + 5 * MIN) / 1000 },
        { s: "58.0", lu: (BASE + 12 * MIN) / 1000 },
      ],
      "sensor.puffer_also_homerseklet": [
        { s: "41.0", lu: (BASE + 10 * MIN) / 1000 },
      ],
    },
    t2
  );
  assert.ok(updates);
  const merged1 = store.get(l1);
  assert.equal(merged1.loaded, true);
  assert.equal(merged1.fullFetchedAt, BASE);
  assert.equal(merged1.lastSyncMs, t2);
  assert.equal(merged1.startMs, t2 - 24 * H);
  assert.equal(merged1.endMs, t2);
  assert.deepEqual(merged1.points, [
    { t: BASE - 20 * H, v: 50 },
    { t: BASE - 2 * H, v: 55 },
    { t: BASE, v: 55 },
    { t: BASE + 5 * MIN, v: 56.5 },
    { t: BASE + 12 * MIN, v: 58 },
    { t: t2, v: 58 },
  ]);

  const merged2 = store.get(l2);
  assert.deepEqual(merged2.points, [
    { t: BASE - 4 * H, v: 38 },
    { t: BASE - 1 * H, v: 40 },
    { t: BASE, v: 40 },
    { t: BASE + 10 * MIN, v: 41 },
    { t: t2, v: 41 },
  ]);
});

test("incremental merge: preserves left anchor on prune and handles empty incremental history", () => {
  const MIN = 60 * 1000;
  const store = new U.SparkStore();
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 1);

  const plan1 = store.planFetch([l1], BASE);
  store.applyResponse(
    plan1,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "40.0", lu: (BASE - 50 * MIN) / 1000 },
        { s: "45.0", lu: (BASE - 20 * MIN) / 1000 },
      ],
    },
    BASE
  );

  // At BASE + 15m, windowStart is BASE - 45m: point at BASE - 50m becomes anchor at BASE - 45m.
  // Incremental history returns empty [] (no state change during interval): existing points must stay and extend to t2.
  const t2 = BASE + 15 * MIN;
  const plan2 = store.planFetch([l1], t2);
  assert.ok(plan2);
  assert.equal(plan2.request.start_time, new Date(BASE).toISOString());

  store.applyResponse(plan2, { "sensor.puffer_felso_homerseklet": [] }, t2);
  const e = store.get(l1);
  assert.equal(e.startMs, BASE - 45 * MIN);
  assert.equal(e.endMs, t2);
  assert.deepEqual(e.points, [
    { t: BASE - 45 * MIN, v: 40 },
    { t: BASE - 20 * MIN, v: 45 },
    { t: BASE, v: 45 },
    { t: t2, v: 45 },
  ]);
});

test("incremental fallback: long gap >= windowMs triggers full-window fetch and replaces old points", () => {
  const store = new U.SparkStore();
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 1);

  const plan1 = store.planFetch([l1], BASE);
  store.applyResponse(
    plan1,
    { "sensor.puffer_felso_homerseklet": [{ s: "40.0", lu: (BASE - 0.5 * H) / 1000 }] },
    BASE
  );

  // Tab asleep for 2 hours (> 1h window): must request full window [t2 - 1h, t2].
  const t2 = BASE + 2 * H;
  const plan2 = store.planFetch([l1], t2);
  assert.ok(plan2);
  assert.equal(plan2.incrementalKeys.size, 0);
  assert.equal(plan2.request.start_time, new Date(t2 - H).toISOString());

  store.applyResponse(
    plan2,
    { "sensor.puffer_felso_homerseklet": [{ s: "62.0", lu: (t2 - 0.25 * H) / 1000 }] },
    t2
  );
  const e = store.get(l1);
  assert.equal(e.fullFetchedAt, t2);
  assert.equal(e.lastSyncMs, t2);
  assert.deepEqual(e.points, [
    { t: t2 - 0.25 * H, v: 62 },
    { t: t2, v: 62 },
  ]);
});

test("mixed batch: unloaded label and loaded incremental label share one WS call and apply per-key", () => {
  const MIN = 60 * 1000;
  const store = new U.SparkStore();
  const lLoaded = lbl("l1", "sensor.puffer_felso_homerseklet", 24);
  const lNew = lbl("l2", "sensor.puffer_also_homerseklet", 2);

  const plan1 = store.planFetch([lLoaded], BASE);
  store.applyResponse(
    plan1,
    { "sensor.puffer_felso_homerseklet": [{ s: "50", lu: (BASE - 10 * H) / 1000 }] },
    BASE
  );

  const t2 = BASE + 15 * MIN;
  const plan2 = store.planFetch([lLoaded, lNew], t2);
  assert.ok(plan2);
  // Request start_time is min(BASE, t2 - 2h) = t2 - 2h (much smaller than 24h).
  assert.equal(plan2.request.start_time, new Date(t2 - 2 * H).toISOString());
  assert.ok(plan2.incrementalKeys.has(U.sparkKey(lLoaded)));
  assert.ok(!plan2.incrementalKeys.has(U.sparkKey(lNew)));

  store.applyResponse(
    plan2,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "50", lu: (BASE - 10 * H) / 1000 },
        { s: "54", lu: (BASE + 10 * MIN) / 1000 },
      ],
      "sensor.puffer_also_homerseklet": [{ s: "30", lu: (t2 - H) / 1000 }],
    },
    t2
  );

  // lLoaded preserved its 10h-old point and merged the new incremental point.
  assert.deepEqual(store.get(lLoaded).points, [
    { t: BASE - 10 * H, v: 50 },
    { t: BASE, v: 50 },
    { t: BASE + 10 * MIN, v: 54 },
    { t: t2, v: 54 },
  ]);
  // lNew received its full 2h window.
  assert.deepEqual(store.get(lNew).points, [
    { t: t2 - H, v: 30 },
    { t: t2, v: 30 },
  ]);
});

test("invalidate: resets fetchedAt for unloaded entries so reconnect refetches immediately within throttle window", () => {
  const store = new U.SparkStore(60000);
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);
  const res = {
    "sensor.puffer_felso_homerseklet": [
      { s: "50.0", lu: (BASE - 10 * H) / 1000 },
      { s: "55.0", lu: (BASE - H) / 1000 },
    ],
  };

  const plan1 = store.planFetch([l1], BASE);
  assert.ok(plan1);
  assert.equal(plan1.gen, 0);
  assert.equal(store.get(l1).fetchedAt, BASE);
  assert.equal(store.get(l1).loaded, false);

  // Disconnect before WS response arrives.
  store.invalidate();
  assert.equal(store.gen, 1);
  assert.equal(store.get(l1).fetchedAt, 0);
  assert.equal(store.get(l1).loaded, false);

  // Stale WS response is discarded.
  assert.equal(store.applyResponse(plan1, res, BASE), null);
  assert.deepEqual(store.get(l1).points, []);
  assert.equal(store.get(l1).loaded, false);

  // Immediate reconnect (100ms later, well inside 60s throttle) plans a fresh fetch.
  const plan2 = store.planFetch([l1], BASE + 100);
  assert.ok(plan2);
  assert.equal(plan2.gen, 1);
  assert.deepEqual(plan2.due.map((l) => l.id), ["l1"]);

  const updates = store.applyResponse(plan2, res, BASE + 100);
  assert.ok(updates);
  assert.equal(updates.length, 1);
  assert.equal(store.get(l1).loaded, true);
  assert.equal(store.get(l1).fetchedAt, BASE + 100);
  assert.deepEqual(store.get(l1).points, [
    { t: BASE - 10 * H, v: 50 },
    { t: BASE - H, v: 55 },
    { t: BASE + 100, v: 55 },
  ]);
});

test("invalidate: keeps settled loaded entries throttled, but retries interrupted incremental refresh", () => {
  const MIN = 60 * 1000;
  const store = new U.SparkStore();
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);
  const initRes = {
    "sensor.puffer_felso_homerseklet": [
      { s: "50.0", lu: (BASE - 10 * H) / 1000 },
      { s: "55.0", lu: (BASE - H) / 1000 },
    ],
  };

  const plan1 = store.planFetch([l1], BASE);
  store.applyResponse(plan1, initRes, BASE);
  const pointsBefore = store.get(l1).points.slice();

  // Disconnect & reconnect while settled (2m < 15m): does not reset fetchedAt, drop points, or refetch.
  store.invalidate();
  assert.equal(store.get(l1).fetchedAt, BASE);
  assert.equal(store.get(l1).loaded, true);
  assert.deepEqual(store.get(l1).points, pointsBefore);
  assert.equal(store.planFetch([l1], BASE + 2 * MIN), null);

  // At 15m, an incremental refresh starts and is interrupted by disconnect.
  const t2 = BASE + 15 * MIN;
  const incPlan = store.planFetch([l1], t2);
  assert.ok(incPlan);
  assert.equal(store.get(l1).fetchedAt, t2);
  assert.equal(store.get(l1).lastSyncMs, BASE);

  store.invalidate();
  // fetchedAt reverts to lastSyncMs so reconnect retries the interrupted incremental fetch.
  assert.equal(store.get(l1).fetchedAt, BASE);
  assert.equal(store.applyResponse(incPlan, { "sensor.puffer_felso_homerseklet": [] }, t2), null);
  const retryPlan = store.planFetch([l1], t2 + 100);
  assert.ok(retryPlan);
  assert.equal(retryPlan.gen, store.gen);
  assert.equal(retryPlan.request.start_time, new Date(BASE).toISOString());
});

test("invalidate: resets fetchedAt even if a live point arrived before initial WS fetch completed", () => {
  const store = new U.SparkStore(60000);
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);

  const live = store.appendLive(l1, { state: "48.0" }, BASE);
  assert.ok(live);
  assert.equal(live.loaded, false);
  assert.equal(live.points.length, 1);

  const plan1 = store.planFetch([l1], BASE);
  assert.ok(plan1);
  assert.equal(store.get(l1).fetchedAt, BASE);
  assert.equal(store.get(l1).points.length, 1);

  store.invalidate();
  assert.equal(store.get(l1).fetchedAt, 0);
  assert.equal(store.get(l1).loaded, false);
  assert.deepEqual(store.get(l1).points, [{ t: BASE, v: 48 }]);

  const plan2 = store.planFetch([l1], BASE + 250);
  assert.ok(plan2);
  assert.equal(plan2.gen, 1);
  const updates = store.applyResponse(
    plan2,
    { "sensor.puffer_felso_homerseklet": [{ s: "46.0", lu: (BASE - 4 * H) / 1000 }] },
    BASE + 250
  );
  assert.ok(updates);
  assert.equal(store.get(l1).loaded, true);
  assert.deepEqual(store.get(l1).points, [
    { t: BASE - 4 * H, v: 46 },
    { t: BASE + 250, v: 46 },
  ]);
});

test("appendLive + incremental refresh: preserves left-edge anchor across live update and incremental merge (review #1)", () => {
  const MIN = 60 * 1000;
  const store = new U.SparkStore();
  const l1 = lbl("l1", "sensor.puffer_felso_homerseklet", 24);

  // Initial full fetch with a single value established 30h ago (before the 24h window).
  const plan1 = store.planFetch([l1], BASE);
  store.applyResponse(
    plan1,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "50.0", lu: (BASE - 30 * H) / 1000 },
      ],
    },
    BASE
  );
  assert.deepEqual(store.get(l1).points, [
    { t: BASE - 24 * H, v: 50 },
    { t: BASE, v: 50 },
  ]);

  // Live update 5 minutes later: cutoff advances past BASE - 24h, left anchor must slide to cutoff.
  const tLive = BASE + 5 * MIN;
  const afterLive = store.appendLive(l1, { state: "51.0" }, tLive);
  assert.ok(afterLive);
  assert.equal(afterLive.startMs, tLive - 24 * H);
  assert.deepEqual(afterLive.points, [
    { t: tLive - 24 * H, v: 50 },
    { t: BASE, v: 50 },
    { t: tLive, v: 51 },
  ]);
  const livePaths = U.sparklineBuildPaths(afterLive.points, afterLive.startMs, afterLive.endMs, 56, 16);
  assert.ok(livePaths.line.startsWith("M1.5 "), "live path must start at left edge, got: " + livePaths.line);

  // Incremental refresh at +15m: left anchor must still be preserved at tInc - 24h.
  const tInc = BASE + 15 * MIN;
  const plan2 = store.planFetch([l1], tInc);
  assert.ok(plan2);
  assert.equal(plan2.request.start_time, new Date(BASE).toISOString());
  store.applyResponse(
    plan2,
    {
      "sensor.puffer_felso_homerseklet": [
        { s: "51.0", lu: tLive / 1000 },
      ],
    },
    tInc
  );
  const afterInc = store.get(l1);
  assert.equal(afterInc.startMs, tInc - 24 * H);
  assert.equal(afterInc.points[0].t, tInc - 24 * H);
  assert.equal(afterInc.points[0].v, 50);
  const incPaths = U.sparklineBuildPaths(afterInc.points, afterInc.startMs, afterInc.endMs, 56, 16);
  assert.ok(incPaths.line.startsWith("M1.5 "), "incremental path must start at left edge, got: " + incPaths.line);
});
