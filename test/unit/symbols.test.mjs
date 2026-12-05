import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const src = ["src/symbols/index.js", "src/symbols/heating.js"]
  .map((f) => fs.readFileSync(path.join(root, f), "utf8"))
  .join("\n");
const ctx = vm.createContext({});
vm.runInContext(src, ctx);
const run = (code) => vm.runInContext(code, ctx);

const EXPECTED = [
  "boiler_gas", "heat_pump_monoblock", "electric_heater", "pv_panel", "dhw_tank", "buffer_tank",
  "expansion_vessel", "pump", "valve_2way", "valve_2way_motor", "valve_3way_mix", "valve_check",
  "valve_bypass", "radiator", "floor_heating", "manifold", "thermostat", "temp_sensor",
  "pressure_sensor", "flow_switch", "controller",
];

test("all 21 set-1 types are registered", () => {
  const types = run("SYMBOL_TYPES()");
  assert.deepEqual([...types], [...EXPECTED].sort());
  assert.equal(run("symbolDef('nope')"), null);
  assert.equal(run("symbolDef('constructor')"), null);
});

test("draw() markup is safe", () => {
  for (const type of EXPECTED) {
    const def = run(`symbolDef(${JSON.stringify(type)})`);
    const m = def.draw({});
    assert.equal(typeof m, "string");
    assert.ok(m.length > 20, type);
    assert.ok(!/<script/i.test(m), type);
    assert.ok(!/\son[a-z]+\s*=/i.test(m), type);
    assert.ok(!/href/i.test(m), type);
    assert.ok(!/foreignObject/i.test(m), type);
    assert.ok(!/url\(/i.test(m), type);
    assert.ok(!/#[0-9a-f]{3,6}\b/i.test(m), type + " hard-coded colour");
  }
});

test("ports lie inside the frame", () => {
  for (const type of EXPECTED) {
    const def = run(`symbolDef(${JSON.stringify(type)})`);
    assert.ok([40, 80, 120].includes(def.size[0]) && [40, 80, 120].includes(def.size[1]), type);
    const lists = [def.ports];
    if (type === "manifold") for (let n = 2; n <= 8; n++) lists.push(def.portsFor({ circuits: n }));
    for (const ports of lists) {
      for (const p of ports) {
        assert.ok(Math.abs(p.x) <= def.size[0] / 2 && Math.abs(p.y) <= def.size[1] / 2, `${type}.${p.name}`);
        assert.ok(["n", "e", "s", "w"].includes(p.dir), `${type}.${p.name} dir`);
      }
    }
  }
});

test("required class and structure conventions", () => {
  const d = (t, p) => run(`symbolDef('${t}')`).draw(p || {});
  assert.match(d("pump"), /hd-rotor/);
  assert.match(d("boiler_gas"), /hd-flame/);
  const hp = d("heat_pump_monoblock");
  for (const c of ["hd-fan", "hd-flame", "hd-snow"]) assert.ok(hp.includes(c), c);
  assert.ok(run("symbolDef('valve_2way_motor')").position);
  assert.ok(run("symbolDef('valve_3way_mix')").position);
  assert.ok(!run("symbolDef('pump')").position);
  const names = run("symbolDef('valve_3way_mix')").ports.map((p) => p.name);
  assert.equal(names.join(","), "A,B,AB");
  assert.ok(run("symbolDef('dhw_tank')").ports.some((p) => p.name.startsWith("coil")));
  assert.equal(run("symbolDef('buffer_tank')").ports.length, 4);
});

test("manifold clamps circuits and exposes ports", () => {
  const def = run("symbolDef('manifold')");
  const count = (m) => (m.match(/<text /g) || []).length;
  assert.equal(count(def.draw({ circuits: 3 })), 3);
  assert.equal(count(def.draw({ circuits: 1 })), 2);
  assert.equal(count(def.draw({ circuits: 99 })), 8);
  assert.equal(count(def.draw({ circuits: "x" })), 4);
  assert.equal(count(def.draw()), 4);
  assert.equal(def.portsFor({ circuits: 6 }).length, 2 + 12);
  assert.equal(def.portsFor({ circuits: 0 }).length, 2 + 4);
  assert.equal(def.ports.length, 2 + 8);
});
