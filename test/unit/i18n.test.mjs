import test from "node:test";
import assert from "node:assert/strict";
import { load, readSource } from "./load.mjs";

const U = load();
const SYMBOLS = ["boiler_gas", "heat_pump_monoblock", "electric_heater", "pv_panel", "dhw_tank", "buffer_tank", "expansion_vessel", "pump", "valve_2way", "valve_2way_motor", "valve_3way_mix", "valve_check", "valve_bypass", "radiator", "floor_heating", "manifold", "thermostat", "temp_sensor", "pressure_sensor", "flow_switch", "controller", "fan", "fan_axial", "damper", "filter", "heating_coil", "cooling_coil", "heat_recovery_plate", "heat_recovery_wheel", "runaround_coil", "runaround_system", "humidifier", "silencer", "vav_box", "air_diffuser", "ac_indoor", "ac_outdoor", "chiller", "heat_pump_indoor", "plate_heat_exchanger", "solar_collector", "cooling_tower", "dry_cooler", "fan_coil", "chilled_water_tank", "hydraulic_separator", "air_vent", "valve_3way", "valve_balancing", "valve_thermostatic", "valve_safety", "strainer", "heat_meter", "water_meter", "thermometer", "motor", "dp_sensor", "service_switch"];

test("pickLang", () => {
  assert.equal(U.pickLang({ locale: { language: "hu" } }), "hu");
  assert.equal(U.pickLang({ locale: { language: "hu-HU" } }), "hu");
  assert.equal(U.pickLang({ language: "HU" }), "hu");
  assert.equal(U.pickLang({ locale: { language: "de" } }), "en");
  assert.equal(U.pickLang(undefined), "en");
  assert.equal(U.pickLang(null), "en");
  assert.equal(U.pickLang({ locale: { language: 5 } }), "en");
});

test("t: params, fallback, unknown key, prototype keys", () => {
  assert.equal(U.t("hu", "confirm.default", { action: "kikapcsolás" }), "Biztosan végrehajtod: kikapcsolás?");
  assert.equal(U.t("en", "confirm.default", { action: "x" }), "Are you sure you want to run: x?");
  assert.equal(U.t("fr", "look.running"), "running");
  assert.equal(U.t("hu", "nope.key"), "nope.key");
  assert.equal(U.t("hu", "constructor"), "constructor");
  assert.equal(U.t("hu", "__proto__"), "__proto__");
  assert.equal(U.t("constructor", "look.off"), "off");
  assert.equal(U.t("en", "confirm.default"), "Are you sure you want to run: {action}?");
});

test("all required keys exist in hu and en", () => {
  const keys = [
    ...U.LOOKS.map((l) => "look." + l),
    ...SYMBOLS.map((s) => "sym." + s),
    "err.title", "err.invalid_config", "err.more", "ai_notice", "state.missing", "state.unavailable", "confirm.default"
  ];
  for (const k of keys) {
    for (const lang of ["hu", "en"]) {
      assert.notEqual(U.t(lang, k), k, lang + " missing " + k);
    }
    assert.notEqual(U.t("hu", k), U.t("en", k) + "\0");
  }
});

test("every error code emitted by config.js has a translation", () => {
  const src = readSource("config.js");
  const codes = new Set([...src.matchAll(/(?:cfgErr\(errors,\s*[^,]+,\s*|onError\(|code: )"([a-z_]+)"/g)].map((m) => m[1]));
  codes.add("unknown_type");
  assert.ok(codes.size >= 10);
  for (const c of codes) {
    for (const lang of ["hu", "en"]) assert.notEqual(U.t(lang, "err." + c), "err." + c, c + " " + lang);
  }
});

test("AI notice is present", () => {
  assert.match(U.t("hu", "ai_notice"), /MI/);
  assert.match(U.t("en", "ai_notice"), /AI/);
});
