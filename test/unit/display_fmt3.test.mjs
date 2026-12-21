// Unit tests for hvac-display 3 helpers on the card side (src/display/wire.js).
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();

test("display fmt 3: displayCleanName strips delimiters and trims UTF-8 safely", () => {
  assert.equal(U.displayCleanName("Kazán|sziv\n1", 24, false), "Kazán sziv 1");
  assert.equal(U.displayCleanName("Hiba;1|2", 24, true), "Hiba 1 2");
  const trimmed = U.displayCleanName("ÁÉÍÓÖŐÚÜŰ".repeat(5), 24, false);
  assert.ok(U.displayBytes(trimmed) <= 24);
});

test("display fmt 3: displayPackD emits version 2 with trend flag, keeps version 1 for fmt 2", () => {
  const slots = [
    { k: "V", x: 10, y: 20, w: 60, size: 1, align: "l", trend: true },
    { k: "V", x: 10, y: 50, w: 60, size: 0, align: "r", trend: false },
  ];
  const taps = [{ x: 10, y: 10, w: 60, h: 60, confirm: true, name: "Kazán szivattyú" }];
  const d2 = U.displayPackD(400, 300, slots, taps, 2).join("");
  const d3 = U.displayPackD(400, 300, slots, taps, 3).join("");
  assert.ok(d2.startsWith("1"));
  assert.ok(d3.startsWith("2"));
  assert.ok(d3.includes("V0a0k1o1l1"));
  assert.ok(d3.includes("V0a1e1o0r0"));
});

test("display fmt 3: pack t/tn/an/a and worst-case byte estimate", () => {
  assert.deepEqual(U.displayPackT(["+", "-", "=", "."]), ["+-=."]);
  assert.deepEqual(U.displayPackTN(["Kazán szivattyú", "Szelep"]), ["Kazán szivattyú|Szelep"]);
  assert.deepEqual(U.displayPackAN([["Kazán hiba", "Sziv hiba"], ["Puffer"]]), ["Kazán hiba|Sziv hiba;Puffer"]);
  assert.deepEqual(U.displayPackA(["01", ""]), ["01|"]);

  const slots = [
    { k: "V", x: 10, y: 20, w: 60, size: 1, align: "l", trend: true },
    { k: "A", x: 100, y: 20, entities: ["binary_sensor.kazan_hiba"], names: ["Kazán hiba"] },
  ];
  const taps = [{ x: 10, y: 10, w: 60, h: 60, confirm: true, name: "Kazán szivattyú" }];
  const b2 = U.displayWorstBytes(400, 300, slots, taps, false, 2);
  const b3 = U.displayWorstBytes(400, 300, slots, taps, false, 3);
  assert.ok(b3 > b2, `expected fmt 3 budget (${b3}) > fmt 2 budget (${b2})`);
});
