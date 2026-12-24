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
    ...U.SYMBOL_TYPES().map((s) => "sym." + s),
    "err.title", "err.invalid_config", "err.more", "state.missing", "state.unavailable", "confirm.default",
    "spark.minmax", "spark.unavailable"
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
  assert.ok(codes.has("alarm_always_available"));
  assert.match(U.t("hu", "err.alarm_always_available"), /Figyelmeztetés:/);
  assert.match(U.t("en", "err.alarm_always_available"), /Warning:/);
});

// Owner's decision (2026-12-24): the AI notice lives in the repository, not in the card.
test("no AI notice in the texts of the card", () => {
  for (const lang of ["hu", "en"]) assert.equal(U.t(lang, "ai_notice"), "ai_notice");
  for (const f of ["i18n.js", "main.js"]) assert.doesNotMatch(readSource(f), /\bMI (készít|végez)|by (another )?AI\b/);
});

test("editor help and field-level help keys exist in hu and en", () => {
  const keys = [
    "ed.help.btn", "ed.help.title", "ed.help.close",
    "ed.help.tips_title", "ed.help.tip_palette", "ed.help.tip_pipe",
    "ed.help.tip_props", "ed.help.tip_touch", "ed.help.tip_save",
    "ed.help.keys_title", "ed.help.k_tools", "ed.help.k_rotate",
    "ed.help.k_mirror", "ed.help.k_resize", "ed.help.k_nudge",
    "ed.help.k_undo", "ed.help.k_clip", "ed.help.k_del",
    "ed.help.k_enter", "ed.help.k_alt", "ed.help.k_zoom",
    "ed.help.k_esc", "ed.help.k_help",
    "ed.help.guide_title", "ed.help.guide_link", "ed.help.guide_note",
    "ed.fhelp.sym_entity", "ed.fhelp.lbl_entity", "ed.fhelp.attribute",
    "ed.fhelp.alarm", "ed.fhelp.manual", "ed.fhelp.position", "ed.fhelp.rotation", "ed.fhelp.probe",
    "ed.fhelp.tap_action", "ed.fhelp.state_rules",
    "ed.fhelp.medium", "ed.fhelp.flow",
    "ed.fhelp.precision", "ed.fhelp.suffix",
    "ed.fhelp.bell_entities", "ed.fhelp.alarm_unavailable",
    "ed.fhelp.grid", "ed.fhelp.animations", "ed.fhelp.alarm_summary"
  ];
  for (const k of keys) {
    for (const lang of ["hu", "en"]) {
      const val = U.t(lang, k);
      assert.notEqual(val, k, lang + " missing " + k);
      assert.ok(val.trim().length > 0, lang + " empty " + k);
    }
  }
});

test("ed.send.w_old_integration exists in hu and en without unresolved placeholders (#72)", () => {
  for (const [lang, needle] of [["hu", "fmt 2"], ["en", "fmt 2"]]) {
    const val = U.t(lang, "ed.send.w_old_integration");
    assert.notEqual(val, "ed.send.w_old_integration", lang + " missing w_old_integration");
    assert.ok(val.includes(needle), lang + " mentions fmt 2");
    assert.doesNotMatch(val, /\{\w+\}/, lang + " has no unresolved placeholders");
  }
});
