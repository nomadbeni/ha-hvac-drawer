import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();

test("isPlainObject", () => {
  assert.equal(U.isPlainObject({}), true);
  assert.equal(U.isPlainObject(Object.create(null)), true);
  assert.equal(U.isPlainObject([]), false);
  assert.equal(U.isPlainObject(null), false);
  assert.equal(U.isPlainObject(new Date()), false);
  assert.equal(U.isPlainObject("x"), false);
});

test("safeClone drops forbidden keys, functions, non-finite numbers", () => {
  const raw = JSON.parse('{"a":1,"__proto__":{"x":1},"constructor":{"y":1},"prototype":2,"n":{"__proto__":3,"b":[1,{"constructor":1,"c":2}]}}');
  raw.f = () => 1;
  raw.nan = NaN;
  raw.inf = Infinity;
  const c = U.safeClone(raw);
  assert.deepEqual(c, { a: 1, n: { b: [1, { c: 2 }] } });
  assert.equal(Object.getPrototypeOf(c), Object.prototype);
  assert.equal(({}).x, undefined);
});

test("safeClone caps depth and array length", () => {
  let deep = { v: 1 };
  for (let i = 0; i < 30; i++) deep = { d: deep };
  assert.ok(JSON.stringify(U.safeClone(deep)).length < JSON.stringify(deep).length);
  assert.equal(U.safeClone(new Array(5000).fill(1)).length, 1000);
  assert.equal(U.safeClone("x".repeat(9000)).length, 5000);
});

test("isEntityId", () => {
  assert.equal(U.isEntityId("switch.kazan_kor1_szivattyu"), true);
  assert.equal(U.isEntityId("Switch.x"), false);
  assert.equal(U.isEntityId("switch."), false);
  assert.equal(U.isEntityId("switch.a b"), false);
  assert.equal(U.isEntityId(5), false);
  assert.equal(U.isEntityId(null), false);
});

test("toNumber and clamp", () => {
  assert.equal(U.toNumber("12.5"), 12.5);
  assert.equal(U.toNumber(" 3 "), 3);
  assert.equal(U.toNumber(""), null);
  assert.equal(U.toNumber("abc"), null);
  assert.equal(U.toNumber(NaN), null);
  assert.equal(U.toNumber(Infinity), null);
  assert.equal(U.toNumber(null), null);
  assert.equal(U.toNumber([]), null);
  assert.equal(U.toNumber(true), null);
  assert.equal(U.clamp(5, 0, 3), 3);
  assert.equal(U.clamp(-5, 0, 3), 0);
  assert.equal(U.clamp(2, 0, 3), 2);
});

test("resolveToggleService handles domain-specific toggle services", () => {
  assert.deepEqual(U.resolveToggleService("lock.gephaz_ajto", { state: "locked" }), { domain: "lock", service: "unlock" });
  assert.deepEqual(U.resolveToggleService("lock.gephaz_ajto", { state: "unlocked" }), { domain: "lock", service: "lock" });
  assert.deepEqual(U.resolveToggleService("lock.gephaz_ajto", null), { domain: "lock", service: "lock" });

  assert.deepEqual(U.resolveToggleService("cover.nappali_redony", { state: "open" }), { domain: "cover", service: "close_cover" });
  assert.deepEqual(U.resolveToggleService("cover.nappali_redony", { state: "opening" }), { domain: "cover", service: "close_cover" });
  assert.deepEqual(U.resolveToggleService("cover.nappali_redony", { state: "closed" }), { domain: "cover", service: "open_cover" });
  assert.deepEqual(U.resolveToggleService("cover.nappali_redony", { state: "closing" }), { domain: "cover", service: "close_cover" });
  assert.deepEqual(U.resolveToggleService("cover.nappali_redony", { state: "unknown" }), { domain: "cover", service: "close_cover" });
  assert.deepEqual(U.resolveToggleService("cover.nappali_redony", null), { domain: "cover", service: "close_cover" });

  assert.deepEqual(U.resolveToggleService("valve.kor1_keverszelep", { state: "open" }), { domain: "valve", service: "close_valve" });
  assert.deepEqual(U.resolveToggleService("valve.kor1_keverszelep", { state: "opening" }), { domain: "valve", service: "close_valve" });
  assert.deepEqual(U.resolveToggleService("valve.kor1_keverszelep", { state: "closed" }), { domain: "valve", service: "open_valve" });
  assert.deepEqual(U.resolveToggleService("valve.kor1_keverszelep", { state: "closing" }), { domain: "valve", service: "close_valve" });
  assert.deepEqual(U.resolveToggleService("valve.kor1_keverszelep", { state: "unavailable" }), { domain: "valve", service: "close_valve" });

  assert.deepEqual(U.resolveToggleService("climate.nappali_termosztat", { state: "off" }), { domain: "climate", service: "turn_on" });
  assert.deepEqual(U.resolveToggleService("climate.nappali_termosztat", { state: "heat" }), { domain: "climate", service: "turn_off" });
  assert.deepEqual(U.resolveToggleService("climate.nappali_termosztat", { state: "cool" }), { domain: "climate", service: "turn_off" });

  assert.deepEqual(U.resolveToggleService("water_heater.hmv_bojler", { state: "off" }), { domain: "water_heater", service: "turn_on" });
  assert.deepEqual(U.resolveToggleService("water_heater.hmv_bojler", { state: "eco" }), { domain: "water_heater", service: "turn_off" });

  assert.deepEqual(U.resolveToggleService("humidifier.szellozo_nedvesito", { state: "off" }), { domain: "humidifier", service: "turn_on" });
  assert.deepEqual(U.resolveToggleService("humidifier.szellozo_nedvesito", { state: "on" }), { domain: "humidifier", service: "turn_off" });

  assert.deepEqual(U.resolveToggleService("media_player.nappali_lejatszo", { state: "off" }), { domain: "media_player", service: "turn_on" });
  assert.deepEqual(U.resolveToggleService("media_player.nappali_lejatszo", { state: "standby" }), { domain: "media_player", service: "turn_off" });
  assert.deepEqual(U.resolveToggleService("media_player.nappali_lejatszo", { state: "playing" }), { domain: "media_player", service: "turn_off" });
  assert.deepEqual(U.resolveToggleService("media_player.nappali_lejatszo", { state: "paused" }), { domain: "media_player", service: "turn_off" });
});

test("resolveToggleService falls back to homeassistant.toggle for other domains and edge cases", () => {
  for (const id of ["group.szivattyuk", "switch.kazan_kor1_szivattyu", "light.gephaz", "fan.szellozo", "input_boolean.teszt"]) {
    assert.deepEqual(U.resolveToggleService(id, { state: "on" }), { domain: "homeassistant", service: "toggle" });
    assert.deepEqual(U.resolveToggleService(id, { state: "off" }), { domain: "homeassistant", service: "toggle" });
  }
  assert.deepEqual(U.resolveToggleService("", null), { domain: "homeassistant", service: "toggle" });
  assert.deepEqual(U.resolveToggleService(null, undefined), { domain: "homeassistant", service: "toggle" });
  assert.deepEqual(U.resolveToggleService("nodot", { state: "off" }), { domain: "homeassistant", service: "toggle" });
});
