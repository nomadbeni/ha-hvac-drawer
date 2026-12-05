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
