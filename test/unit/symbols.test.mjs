import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const src = ["src/util.js", "src/symbols/index.js", "src/symbols/kit.js", "src/symbols/heating.js", "src/symbols/library.js", "src/symbols/library3.js", "src/symbols/library4.js", "src/symbols/modern.js", "src/symbols/illustrated.js"]
  .map((f) => fs.readFileSync(path.join(root, f), "utf8"))
  .join("\n");
const ctx = vm.createContext({});
vm.runInContext(src, ctx);
const run = (code) => vm.runInContext(code, ctx);

const SET1 = [
  "boiler_gas", "heat_pump_monoblock", "electric_heater", "pv_panel", "dhw_tank", "buffer_tank",
  "expansion_vessel", "pump", "valve_2way", "valve_2way_motor", "valve_3way_mix", "valve_check",
  "valve_bypass", "radiator", "floor_heating", "manifold", "thermostat", "temp_sensor",
  "pressure_sensor", "flow_switch", "controller",
];
const SET2 = [
  "fan", "fan_axial", "damper", "filter", "heating_coil", "cooling_coil", "heat_recovery_plate",
  "heat_recovery_wheel", "runaround_coil", "runaround_system", "humidifier", "silencer", "vav_box",
  "air_diffuser", "ac_indoor", "ac_outdoor", "chiller", "heat_pump_indoor", "plate_heat_exchanger",
  "solar_collector", "cooling_tower", "dry_cooler", "fan_coil", "chilled_water_tank",
  "hydraulic_separator", "air_vent", "valve_3way", "valve_balancing", "valve_thermostatic",
  "valve_safety", "strainer", "heat_meter", "water_meter", "thermometer", "motor", "dp_sensor",
  "service_switch",
];
const SET3 = [
  "ahu_frame", "fire_damper", "duct_temp_sensor", "duct_humidity_sensor", "duct_pressure_sensor",
  "compressor", "vrf_indoor", "district_heating_station", "water_softener", "gas_meter",
  "electricity_meter",
];
const SET4 = [
  "valve_4way", "valve_ball", "valve_butterfly", "valve_solenoid", "valve_pressure_reducing",
  "dirt_separator", "air_separator", "pump_double", "shell_tube_hx", "boiler_solid",
  "damper_motor", "electric_duct_heater", "dehumidifier", "droplet_eliminator", "mixing_box",
  "co2_sensor", "humidity_sensor", "level_sensor", "flow_meter", "frost_thermostat",
];
const SET5 = ["fireplace_water", "water_tap", "mode_tile"];
const ALL = [...SET1, ...SET2, ...SET3, ...SET4, ...SET5];
const def = (t) => run(`symbolDef(${JSON.stringify(t)})`);

test("all set-1 and set-2 types are registered", () => {
  const types = run("SYMBOL_TYPES()");
  assert.deepEqual([...types], [...ALL].sort());
  assert.equal(run("symbolDef('nope')"), null);
  assert.equal(run("symbolDef('constructor')"), null);
});

test("set-1 sizes are unchanged (configuration contract)", () => {
  for (const type of SET1) {
    const d = def(type);
    assert.ok([40, 80, 120].includes(d.size[0]) && [40, 80, 120].includes(d.size[1]), type);
  }
});

test("draw() markup is safe and colours come only from CSS variables", () => {
  for (const type of ALL) {
    const m = def(type).draw({});
    assert.equal(typeof m, "string");
    assert.ok(m.length > 20, type);
    assert.ok(!/<script/i.test(m), type);
    assert.ok(!/\son[a-z]+\s*=/i.test(m), type);
    assert.ok(!/href/i.test(m), type);
    assert.ok(!/foreignObject/i.test(m), type);
    assert.ok(!/url\(/i.test(m), type);
    assert.ok(!/#[0-9a-f]{3,6}\b/i.test(m), type + " hard-coded colour");
    assert.ok(!/\s(fill|stroke)="var\(/.test(m), type + " var() left in a presentation attribute");
    assert.ok(!/NaN|undefined/.test(m), type + " bad number");
  }
});

test("ports lie inside the frame", () => {
  for (const type of ALL) {
    const d = def(type);
    const lists = [d.ports];
    if (type === "manifold") for (let n = 2; n <= 8; n++) lists.push(d.portsFor({ circuits: n }));
    for (const ports of lists) {
      for (const p of ports) {
        assert.ok(Math.abs(p.x) <= d.size[0] / 2 + 1e-9 && Math.abs(p.y) <= d.size[1] / 2 + 1e-9, `${type}.${p.name}`);
        assert.ok(["n", "e", "s", "w"].includes(p.dir), `${type}.${p.name} dir`);
      }
    }
  }
});

test("state colour, animation and structure conventions", () => {
  const d = (t, p) => def(t).draw(p || {});
  for (const t of ["pump", "boiler_gas", "valve_2way_motor", "dhw_tank", "fan", "damper", "chiller"]) {
    assert.match(d(t), /var\(--hd-act, /, t + " has a state-coloured part");
  }
  for (const t of ["heat_pump_monoblock", "fan_axial", "ac_outdoor", "chiller", "dry_cooler"]) {
    assert.match(d(t), /class="hd-spin"/, t + " spins");
  }
  assert.ok(def("valve_2way_motor").position);
  assert.ok(def("valve_3way_mix").position);
  assert.ok(def("valve_4way").position);
  assert.ok(def("valve_butterfly").position);
  assert.ok(def("damper").position);
  assert.ok(def("damper_motor").position);
  assert.ok(def("vav_box").position);
  assert.ok(!def("pump").position);
  assert.equal(def("valve_3way_mix").ports.map((p) => p.name).join(","), "A,B,AB");
  assert.ok(def("dhw_tank").ports.some((p) => p.name.startsWith("coil")));
  assert.equal(def("buffer_tank").ports.length, 4);
});

test("paint() moves var() colours into style", () => {
  const out = run(`SYMBOL_KIT.paint('<rect fill="var(--a)" stroke="var(--b, var(--c))" x="1"/><path fill="none" d="M0 0"/>')`);
  assert.equal(out, '<rect x="1" style="fill:var(--a);stroke:var(--b, var(--c));"/><path fill="none" d="M0 0"/>');
});

test("same-side manifold: every style draws up to 16 circuits, both main sides", () => {
  for (const style of ["flat", "modern", "illustrated"]) {
    for (const n of [2, 16, 40]) for (const side of ["left", "right", "x"]) {
      const m = run(`symbolDraw("manifold", {layout: "same_side", circuits: ${n}, side: "${side}"}, "${style}")`);
      assert.equal((m.match(/<text /g) || []).length, Math.min(16, n), style);
      assert.ok(!/NaN|undefined|#[0-9a-f]{3}|url\(/i.test(m), style);
    }
  }
  assert.deepEqual([...run('symbolSize("manifold", {layout: "same_side", circuits: 16})')], [1920, 80]);
  assert.deepEqual([...run('symbolSize("manifold", {layout: "other", circuits: 16})')], [120, 80]);
});

test("manifold clamps circuits and exposes ports", () => {
  const d = def("manifold");
  const count = (m) => (m.match(/<text /g) || []).length;
  assert.equal(count(d.draw({ circuits: 3 })), 3);
  assert.equal(count(d.draw({ circuits: 1 })), 2);
  assert.equal(count(d.draw({ circuits: 99 })), 8);
  assert.equal(count(d.draw({ circuits: "x" })), 4);
  assert.equal(count(d.draw()), 4);
  // Not a number (e.g. an empty key in YAML): the default, not the minimum.
  for (const v of [null, "", "   ", true, false, [], {}, NaN]) assert.equal(count(d.draw({ circuits: v })), 4, JSON.stringify(v));
  assert.equal(count(d.draw({ circuits: "6" })), 6);
  assert.equal(d.portsFor({ circuits: 6 }).length, 2 + 12);
  assert.equal(d.portsFor({ circuits: 0 }).length, 2 + 4);
  assert.equal(d.ports.length, 2 + 16);
});

test("modern style covers all 92 types and obeys safety and colour rules", () => {
  const drawM = (t, p) => run(`symbolDraw(${JSON.stringify(t)}, ${JSON.stringify(p || {})}, "modern")`);
  for (const type of ALL) {
    const flat = def(type).draw({});
    const m = drawM(type);
    assert.equal(typeof m, "string");
    assert.ok(m.length > 20, type + " modern markup");
    assert.notEqual(m, flat, type + " modern differs from flat");
    assert.ok(!/<script/i.test(m), type);
    assert.ok(!/\son[a-z]+\s*=/i.test(m), type);
    assert.ok(!/href/i.test(m), type);
    assert.ok(!/foreignObject/i.test(m), type);
    assert.ok(!/url\(/i.test(m), type + " no url()");
    assert.ok(!/#[0-9a-f]{3,6}\b/i.test(m), type + " hard-coded colour");
    assert.ok(!/\s(fill|stroke)="var\(/.test(m), type + " var() left in presentation attribute");
    assert.ok(!/NaN|undefined/.test(m), type + " bad number");
  }
  assert.match(drawM("pump"), /class="hd-spin"/, "modern pump impeller spins");
  assert.match(drawM("heat_pump_monoblock"), /class="hd-spin"/, "modern heat pump spins");
  assert.equal((drawM("manifold", { circuits: 6 }).match(/<text /g) || []).length, 6);
  assert.equal(run(`symbolDraw("pump", {}, "flat")`), def("pump").draw({}));
  assert.equal(run(`symbolDraw("pump", {}, "unknown")`), def("pump").draw({}));
});

test("illustrated style covers all 92 types and obeys safety and colour rules", () => {
  const drawI = (t, p) => run(`symbolDraw(${JSON.stringify(t)}, ${JSON.stringify(p || {})}, "illustrated")`);
  assert.equal(ALL.length, 92);
  for (const type of ALL) {
    const flat = def(type).draw({});
    const modern = run(`symbolDraw(${JSON.stringify(type)}, {}, "modern")`);
    const m = drawI(type);
    assert.equal(typeof m, "string");
    assert.ok(m.length > 20, type + " illustrated markup");
    assert.notEqual(m, flat, type + " illustrated differs from flat");
    assert.notEqual(m, modern, type + " illustrated differs from modern");
    assert.ok(!/<script/i.test(m), type);
    assert.ok(!/\son[a-z]+\s*=/i.test(m), type);
    assert.ok(!/href/i.test(m), type);
    assert.ok(!/foreignObject/i.test(m), type);
    assert.ok(!/url\(/i.test(m), type + " no url()");
    assert.ok(!/#[0-9a-f]{3,6}\b/i.test(m), type + " hard-coded colour");
    assert.ok(!/\s(fill|stroke)="var\(/.test(m), type + " var() left in presentation attribute");
    assert.ok(!/NaN|undefined|Infinity/.test(m), type + " bad number");
    assert.ok(/var\(--hd-i-/.test(m), type + " uses the illustrated palette");
  }
  for (const type of ["pump", "valve_2way", "radiator", "boiler_gas", "buffer_tank", "temp_sensor"]) {
    assert.match(drawI(type), /--hd-act/, type + " has a state-coloured part");
  }
  assert.match(drawI("heat_pump_monoblock"), /class="hd-spin"/, "illustrated heat pump fans spin");
  assert.match(drawI("fan"), /class="hd-spin"/, "illustrated fan spins");
  for (const n of [2, 6, 8]) assert.equal((drawI("manifold", { circuits: n }).match(/<text /g) || []).length, n);
  assert.equal((drawI("manifold", { circuits: 99 }).match(/<text /g) || []).length, 8);
  assert.equal((drawI("manifold", { circuits: "x" }).match(/<text /g) || []).length, 4);
});

// Every connection port of every type must be the end of a stub (or stem)
// drawn in the stub colour, so pipes attached in one style meet the body in
// every style.
function stubEnds(markup) {
  const ends = [];
  const re = /<path d="([^"]*)"[^>]*style="[^"]*stroke:var\(--hd-stub\)/g;
  let m;
  while ((m = re.exec(markup))) {
    const toks = m[1].match(/[MLHVQTCA]|-?\d*\.?\d+/g) || [];
    let x = 0, y = 0, cmd = "", i = 0;
    const num = () => Number(toks[i++]);
    while (i < toks.length) {
      if (/[A-Z]/.test(toks[i])) cmd = toks[i++];
      if (cmd === "M" || cmd === "L" || cmd === "T") { x = num(); y = num(); }
      else if (cmd === "H") x = num();
      else if (cmd === "V") y = num();
      else if (cmd === "Q") { num(); num(); x = num(); y = num(); }
      else if (cmd === "C") { num(); num(); num(); num(); x = num(); y = num(); }
      else if (cmd === "A") { for (let k = 0; k < 5; k++) num(); x = num(); y = num(); }
      else break;
      ends.push([x, y]);
    }
  }
  return ends;
}

test("illustrated stubs end on every connection port", () => {
  const bad = [];
  for (const type of ALL) {
    const d = def(type);
    const ports = d.portsFor ? d.portsFor({ circuits: 8 }) : d.ports;
    const ends = stubEnds(run(`symbolDraw(${JSON.stringify(type)}, {circuits: 8}, "illustrated")`));
    for (const p of ports) {
      if (!ends.some((e) => Math.abs(e[0] - p.x) < 0.05 && Math.abs(e[1] - p.y) < 0.05)) bad.push(type + "." + p.name + "(" + p.x + "," + p.y + ")");
    }
  }
  assert.deepEqual(bad, []);
});
