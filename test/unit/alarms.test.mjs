import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const S = (entity_id, state, attributes = {}, last_changed = "2026-01-01T00:00:00Z") => ({ entity_id, state, attributes, last_changed });
const states = (...list) => Object.fromEntries(list.map((s) => [s.entity_id, s]));
const norm = (raw) => U.normalizeConfig(raw);
const codes = (r) => r.errors.map((e) => e.path + ":" + e.code);

test("alarmActive: default condition (problem-like binary_sensor on)", () => {
  for (const dc of ["problem", "safety", "smoke", "gas", "moisture", "heat"]) {
    const st = states(S("binary_sensor.x", "on", { device_class: dc }));
    assert.equal(U.alarmActive("binary_sensor.x", st, null), true, dc);
  }
  const st = states(
    S("binary_sensor.off", "off", { device_class: "problem" }),
    S("binary_sensor.door", "on", { device_class: "door" }),
    S("binary_sensor.none", "on"),
    S("switch.p", "on", { device_class: "problem" }),
    S("sensor.gone", "unavailable", { device_class: "problem" })
  );
  assert.equal(U.alarmActive("binary_sensor.off", st, null), false);
  assert.equal(U.alarmActive("binary_sensor.door", st, null), false);
  assert.equal(U.alarmActive("binary_sensor.none", st, null), false);
  assert.equal(U.alarmActive("switch.p", st, null), false, "only binary_sensor by default");
  assert.equal(U.alarmActive("sensor.gone", st, null), false, "unavailable is no alarm by default");
  assert.equal(U.alarmActive("sensor.gone", st, { alarm_unavailable: true }), true);
  assert.equal(U.alarmActive("sensor.missing", st, { alarm_unavailable: true }), true, "missing entity counts as unavailable");
  assert.equal(U.alarmActive("sensor.missing", st, {}), false);
  assert.equal(U.alarmActive(null, st, {}), false);
  assert.equal(U.alarmActive("binary_sensor.x", undefined, null), false);
});

test("alarmActive: alarm_when replaces the default, any match wins", () => {
  const st = states(
    S("sensor.p", "0.6", { unit_of_measurement: "bar" }),
    S("binary_sensor.f", "on", { device_class: "problem" }),
    S("climate.hp", "heat", { hvac_action: "defrosting" })
  );
  const low = { alarm_when: [{ below: 0.8 }, { above: 2.5 }] };
  assert.equal(U.alarmActive("sensor.p", st, low), true);
  assert.equal(U.alarmActive("sensor.p", st, { alarm_when: [{ above: 2.5 }] }), false);
  assert.equal(U.alarmActive("binary_sensor.f", st, { alarm_when: [{ state: "off" }] }), false, "default replaced");
  assert.equal(U.alarmActive("climate.hp", st, { alarm_when: [{ attribute: "hvac_action", state: "defrosting" }] }), true);
});

test("alarmActive: alarm_when with unavailable: true works without alarm_unavailable", () => {
  const st = states(S("sensor.gone", "unavailable"), S("sensor.ok", "1"));
  const c = { alarm_when: [{ unavailable: true }], alarm_unavailable: false };
  assert.equal(U.alarmActive("sensor.gone", st, c), true);
  assert.equal(U.alarmActive("sensor.missing", st, c), true);
  assert.equal(U.alarmActive("sensor.ok", st, c), false);
  // other conditions do not fire on an outage (state_not would match "unavailable")
  assert.equal(U.alarmActive("sensor.gone", st, { alarm_when: [{ state_not: "on" }], alarm_unavailable: false }), false);
  assert.equal(U.alarmActive("sensor.gone", st, { alarm_when: [{ state_not: "on" }], alarm_unavailable: true }), true);
});

test("ack tokens: same occurrence acked, new occurrence not", () => {
  const so = S("binary_sensor.f", "on", { device_class: "problem" }, "2026-02-01T10:00:00Z");
  const acks = new Map([["binary_sensor.f", U.alarmToken(so)]]);
  assert.equal(U.alarmIsAcked(acks, "binary_sensor.f", so), true);
  const again = S("binary_sensor.f", "on", { device_class: "problem" }, "2026-02-01T11:00:00Z");
  assert.equal(U.alarmIsAcked(acks, "binary_sensor.f", again), false);
  assert.equal(U.alarmIsAcked(new Map(), "binary_sensor.f", so), false);
  assert.equal(U.alarmIsAcked(null, "binary_sensor.f", so), false);
  assert.equal(U.alarmToken(undefined), "missing");
});

test("computeBellView: none / active / acked", () => {
  const bell = { entities: ["binary_sensor.a", "binary_sensor.b"], alarm_when: [], alarm_unavailable: false };
  const ok = states(S("binary_sensor.a", "off", { device_class: "problem" }), S("binary_sensor.b", "off", { device_class: "gas" }));
  assert.deepEqual(U.computeBellView(bell, ok, new Map()), { alarms: [], count: 0, unacked: 0, status: "none" });
  const bad = states(S("binary_sensor.a", "on", { device_class: "problem" }), S("binary_sensor.b", "on", { device_class: "gas" }));
  const v = U.computeBellView(bell, bad, new Map());
  assert.equal(v.status, "active");
  assert.equal(v.count, 2);
  assert.equal(v.unacked, 2);
  const one = new Map([["binary_sensor.a", U.alarmToken(bad["binary_sensor.a"])]]);
  assert.equal(U.computeBellView(bell, bad, one).status, "active");
  assert.equal(U.computeBellView(bell, bad, one).unacked, 1);
  const both = new Map([...one, ["binary_sensor.b", U.alarmToken(bad["binary_sensor.b"])]]);
  assert.equal(U.computeBellView(bell, bad, both).status, "acked");
});

test("symbol alarm overrides the look", () => {
  const sym = { type: "pump", entity: "switch.p", state_rules: [], alarm: { entity: "binary_sensor.f", alarm_when: [], alarm_unavailable: false } };
  const st = states(S("switch.p", "on"), S("binary_sensor.f", "on", { device_class: "problem" }));
  const v = U.computeSymbolView(sym, st, new Map());
  assert.equal(v.alarm, "active");
  assert.equal(v.look, "fault");
  const acked = new Map([["binary_sensor.f", U.alarmToken(st["binary_sensor.f"])]]);
  assert.equal(U.computeSymbolView(sym, st, acked).alarm, "acked");
  assert.equal(U.computeSymbolView(sym, st, acked).look, "fault");
  const calm = states(S("switch.p", "on"), S("binary_sensor.f", "off", { device_class: "problem" }));
  assert.equal(U.computeSymbolView(sym, calm, new Map()).alarm, "none");
  assert.equal(U.computeSymbolView(sym, calm, new Map()).look, "running");
  assert.equal(U.computeSymbolView({ type: "pump" }, calm).alarm, "none", "acks optional");
});

test("collectAlarms: dedupe by entity, bell filter, sources", () => {
  const cfg = norm({
    bells: [
      { id: "b1", x: 1, y: 1, entities: ["binary_sensor.a", "binary_sensor.b"] },
      { id: "b2", x: 1, y: 1, entities: ["binary_sensor.b"] }
    ],
    symbols: [{ id: "s1", type: "pump", x: 1, y: 1, alarm: "binary_sensor.a" }]
  }).config;
  const st = states(S("binary_sensor.a", "on", { device_class: "problem" }), S("binary_sensor.b", "on", { device_class: "smoke" }));
  const all = U.collectAlarms(cfg, st, new Map());
  assert.deepEqual(all.map((e) => e.entity), ["binary_sensor.a", "binary_sensor.b"]);
  assert.deepEqual(all[0].sources, ["b1", "s1"]);
  assert.deepEqual(all[1].sources, ["b1", "b2"]);
  assert.deepEqual(U.collectAlarms(cfg, st, new Map(), "b2").map((e) => e.entity), ["binary_sensor.b"]);
  assert.deepEqual(U.collectAlarms(null, st, new Map()), []);
  assert.deepEqual([...U.alarmEntities(cfg)].sort(), ["binary_sensor.a", "binary_sensor.b"]);
});

test("config: bells normalisation and defaults", () => {
  const r = norm({
    bells: [{ id: "b1", x: 10, y: 20, name: "Boiler", entities: ["binary_sensor.kazan_hiba", "binary_sensor.kazan_hiba"] }]
  });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.config.bells[0], {
    id: "b1", x: 10, y: 20, name: "Boiler", entities: ["binary_sensor.kazan_hiba"], scale: 1,
    alarm_when: [], alarm_unavailable: false,
    tap_action: { action: "alarm-list" }, hold_action: { action: "none" }, double_tap_action: { action: "none" }
  });
  const one = norm({ bells: [{ x: 1, y: 1, entity: "binary_sensor.x", alarm_when: { state: "on" }, alarm_unavailable: true }] });
  assert.deepEqual(one.errors, []);
  assert.equal(one.config.bells[0].id, "b1");
  assert.deepEqual(one.config.bells[0].entities, ["binary_sensor.x"]);
  assert.deepEqual(one.config.bells[0].alarm_when, [{ state: "on" }]);
  assert.equal(one.config.bells[0].alarm_unavailable, true);
});

test("config: invalid bells are reported, the rest survives", () => {
  const r = norm({
    bells: [
      { id: "nopos", entities: ["binary_sensor.a"] },
      { id: "noent", x: 1, y: 1 },
      { id: "badent", x: 1, y: 1, entities: ["Bad ID", 5] },
      { id: "mixed", x: 1, y: 1, entities: ["binary_sensor.a", "x"], alarm_when: [{}, { state: "on" }, "x", { above: "abc" }], alarm_unavailable: "yes", tap_action: { action: "nope" } },
      { id: "ok", x: 1, y: 1, entities: ["binary_sensor.a"] }
    ]
  });
  assert.deepEqual(r.config.bells.map((b) => b.id), ["mixed", "ok"]);
  const c = codes(r);
  for (const want of [
    "bells[0]:bad_coord",
    "bells[1].entities:no_entities",
    "bells[2].entities[0]:bad_entity",
    "bells[2].entities:no_entities",
    "bells[3].entities[1]:bad_entity",
    "bells[3].alarm_when[0]:bad_when",
    "bells[3].alarm_when[2]:bad_when",
    "bells[3].alarm_when[3].above:bad_when",
    "bells[3].alarm_unavailable:bad_value",
    "bells[3].tap_action:bad_action"
  ]) assert.ok(c.includes(want), want + " in " + c.join(", "));
  const mixed = r.config.bells[0];
  assert.deepEqual(mixed.alarm_when, [{ state: "on" }]);
  assert.equal(mixed.alarm_unavailable, false);
  assert.deepEqual(mixed.tap_action, { action: "alarm-list" });
  const many = norm({ bells: [{ x: 1, y: 1, entities: Array.from({ length: 150 }, (_, i) => "binary_sensor.e" + i) }] });
  assert.equal(many.config.bells[0].entities.length, 100);
  assert.ok(codes(many).includes("bells[0].entities:too_many"));
});

test("config: selector-only alarm_when conditions are rejected and do not permanently alarm", () => {
  const single = norm({
    bells: [{ x: 1, y: 1, entities: ["sensor.puffer_felso_homerseklet"], alarm_when: { attribute: "x" } }]
  });
  assert.deepEqual(codes(single), ["bells[0].alarm_when:bad_when"]);
  assert.deepEqual(single.config.bells[0].alarm_when, []);
  const st = states(S("sensor.puffer_felso_homerseklet", "52.4"), S("sensor.a", "25"));
  assert.equal(U.alarmActive("sensor.puffer_felso_homerseklet", st, single.config.bells[0]), false);
  assert.equal(U.computeBellView(single.config.bells[0], st, new Map()).status, "none");

  const multi = norm({
    bells: [{
      x: 1, y: 1,
      entities: ["sensor.puffer_felso_homerseklet"],
      alarm_when: [
        { attribute: "x" },
        { entity: "sensor.a" },
        { entity: "sensor.a", attribute: "x" }
      ]
    }]
  });
  assert.deepEqual(codes(multi), [
    "bells[0].alarm_when[0]:bad_when",
    "bells[0].alarm_when[1]:bad_when",
    "bells[0].alarm_when[2]:bad_when"
  ]);
  assert.deepEqual(multi.config.bells[0].alarm_when, []);
  assert.equal(U.alarmActive("sensor.puffer_felso_homerseklet", st, multi.config.bells[0]), false);

  const symAlarm = norm({
    symbols: [{
      type: "pump", x: 1, y: 1,
      alarm: { entity: "sensor.puffer_felso_homerseklet", alarm_when: { entity: "sensor.a", attribute: "x" } }
    }]
  });
  assert.deepEqual(codes(symAlarm), ["symbols[0].alarm.alarm_when:bad_when"]);
  assert.deepEqual(symAlarm.config.symbols[0].alarm.alarm_when, []);
  assert.equal(U.alarmActive("sensor.puffer_felso_homerseklet", st, symAlarm.config.symbols[0].alarm), false);

  const valid = norm({
    bells: [{
      x: 1, y: 1,
      entities: ["climate.hp"],
      alarm_when: [
        { attribute: "hvac_action", state: "heating" },
        { entity: "sensor.a", above: 80 }
      ]
    }]
  });
  assert.deepEqual(valid.errors, []);
  assert.deepEqual(valid.config.bells[0].alarm_when, [
    { attribute: "hvac_action", state: "heating" },
    { entity: "sensor.a", above: 80 }
  ]);
});

test("config: symbol alarm shorthand, object and errors", () => {
  const r = norm({
    symbols: [
      { id: "a", type: "pump", x: 1, y: 1, alarm: "binary_sensor.f" },
      { id: "b", type: "pump", x: 1, y: 1, alarm: { entity: "sensor.p", alarm_when: [{ below: 0.8 }], alarm_unavailable: true } },
      { id: "c", type: "pump", x: 1, y: 1, alarm: { entity: "BAD" } },
      { id: "d", type: "pump", x: 1, y: 1, alarm: {} },
      { id: "e", type: "pump", x: 1, y: 1, alarm: 5 }
    ]
  });
  const al = r.config.symbols.map((s) => s.alarm);
  assert.deepEqual(al[0], { entity: "binary_sensor.f", alarm_when: [], alarm_unavailable: false });
  assert.deepEqual(al[1], { entity: "sensor.p", alarm_when: [{ below: 0.8 }], alarm_unavailable: true });
  assert.equal(al[2], null);
  assert.equal(al[3], null);
  assert.equal(al[4], null);
  assert.deepEqual(codes(r), ["symbols[2].alarm.entity:bad_entity", "symbols[3].alarm.entity:bad_entity", "symbols[4].alarm:bad_value"]);
});

test("config: alarm options", () => {
  assert.deepEqual(norm({ options: { alarm_blink: false, alarm_summary: true } }).config.options,
    { animations: true, show_unavailable: true, action_handler: "auto", alarm_blink: false, alarm_summary: true, symbol_style: "flat" });
  assert.deepEqual(codes(norm({ options: { alarm_blink: 1 } })), ["options.alarm_blink:bad_value"]);
  assert.equal(U.normalizeAction({ action: "alarm-list" }).action, "alarm-list");
});

test("trackedEntities includes bells, symbol alarms and their conditions", () => {
  const cfg = norm({
    bells: [{ id: "b1", x: 1, y: 1, entities: ["binary_sensor.a"], alarm_when: [{ entity: "sensor.mode", state: "fault" }] }],
    symbols: [{ id: "s1", type: "pump", x: 1, y: 1, alarm: { entity: "binary_sensor.f", alarm_when: [{ entity: "sensor.q", above: 1 }] } }]
  }).config;
  const m = U.trackedEntities(cfg);
  assert.deepEqual(m.get("binary_sensor.a"), ["b1"]);
  assert.deepEqual(m.get("sensor.mode"), ["b1"]);
  assert.deepEqual(m.get("binary_sensor.f"), ["s1"]);
  assert.deepEqual(m.get("sensor.q"), ["s1"]);
});

test("config: alarm_when with unavailable: false alone warns but keeps the condition", () => {
  const st = states(
    S("sensor.puffer_felso_homerseklet", "52.4"),
    S("sensor.a", "25"),
    S("sensor.gone", "unavailable")
  );

  // Bell: single object { unavailable: false }
  const bellSingle = norm({
    bells: [{ x: 1, y: 1, entities: ["sensor.puffer_felso_homerseklet"], alarm_when: { unavailable: false } }]
  });
  assert.deepEqual(codes(bellSingle), ["bells[0].alarm_when:alarm_always_available"]);
  assert.deepEqual(bellSingle.config.bells[0].alarm_when, [{ unavailable: false }]);
  assert.equal(U.alarmActive("sensor.puffer_felso_homerseklet", st, bellSingle.config.bells[0]), true);
  assert.equal(U.alarmActive("sensor.gone", st, bellSingle.config.bells[0]), false);

  // Bell: list with { entity, unavailable: false } and { attribute, unavailable: false }
  const bellList = norm({
    bells: [{
      x: 1, y: 1,
      entities: ["sensor.puffer_felso_homerseklet"],
      alarm_when: [
        { entity: "sensor.a", unavailable: false },
        { attribute: "x", unavailable: false }
      ]
    }]
  });
  assert.deepEqual(codes(bellList), [
    "bells[0].alarm_when[0]:alarm_always_available",
    "bells[0].alarm_when[1]:alarm_always_available"
  ]);
  assert.deepEqual(bellList.config.bells[0].alarm_when, [
    { entity: "sensor.a", unavailable: false },
    { attribute: "x", unavailable: false }
  ]);

  // Symbol alarm: { unavailable: false } and { entity, unavailable: false }
  const symAlarm = norm({
    symbols: [{
      type: "pump", x: 1, y: 1,
      alarm: {
        entity: "sensor.puffer_felso_homerseklet",
        alarm_when: [
          { unavailable: false },
          { entity: "sensor.a", unavailable: false }
        ]
      }
    }]
  });
  assert.deepEqual(codes(symAlarm), [
    "symbols[0].alarm.alarm_when[0]:alarm_always_available",
    "symbols[0].alarm.alarm_when[1]:alarm_always_available"
  ]);
  assert.deepEqual(symAlarm.config.symbols[0].alarm.alarm_when, [
    { unavailable: false },
    { entity: "sensor.a", unavailable: false }
  ]);
  assert.equal(U.alarmActive("sensor.puffer_felso_homerseklet", st, symAlarm.config.symbols[0].alarm), true);

  // Non-warning cases: unavailable: true, unavailable: false paired with a comparison, and state_rules
  const ok = norm({
    bells: [{
      x: 1, y: 1,
      entities: ["sensor.a"],
      alarm_when: [
        { unavailable: true },
        { unavailable: false, state: "on" },
        { unavailable: false, state_not: "off" },
        { unavailable: false, above: 80 },
        { unavailable: false, below: 10 }
      ]
    }],
    symbols: [{
      type: "pump", x: 1, y: 1,
      entity: "sensor.a",
      state_rules: [{ when: { unavailable: false }, look: "running" }],
      alarm: { entity: "sensor.a", alarm_when: { unavailable: false, state: "fault" } }
    }]
  });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.config.bells[0].alarm_when.length, 5);
  assert.deepEqual(ok.config.symbols[0].alarm.alarm_when, [{ unavailable: false, state: "fault" }]);
});

test("i18n: every alarm key exists in hu and en", () => {
  const keys = Object.keys(U.I18N.en).filter((k) => k.startsWith("alarm.") || k === "err.no_entities" || k === "err.alarm_always_available");
  assert.ok(keys.length >= 17);
  for (const k of keys) assert.ok(Object.prototype.hasOwnProperty.call(U.I18N.hu, k), k);
});
