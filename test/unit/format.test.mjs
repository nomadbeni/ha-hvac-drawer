import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const norm = (s) => s.replace(/[   ]/g, " ");
const st = (state, attributes = {}) => ({ entity_id: "sensor.x", state, attributes });

test("numberLocale maps number_format", () => {
  assert.equal(U.numberLocale({ locale: { number_format: "language", language: "hu" } }), "hu");
  assert.equal(U.numberLocale({ locale: { number_format: "comma_decimal" } }), "en-US");
  assert.equal(U.numberLocale({ locale: { number_format: "decimal_comma" } }), "de-DE");
  assert.equal(U.numberLocale({ locale: { number_format: "space_comma" } }), "fr-FR");
  assert.equal(U.numberLocale({ locale: { number_format: "system" } }), undefined);
  assert.equal(U.numberLocale({ locale: { number_format: "none", language: "hu" } }), "en-US");
  assert.equal(U.numberLocale({ locale: { number_format: "quote_decimal", language: "hu" } }), "de-CH");
  assert.equal(U.numberLocale({}), undefined);
  assert.equal(U.numberLocale(null), undefined);
});

test("formatNumber per locale, precision, grouping", () => {
  assert.equal(U.formatNumber(1234.5, 1, "en-US"), "1,234.5");
  assert.equal(U.formatNumber(1234.5, 1, "de-DE"), "1.234,5");
  assert.equal(norm(U.formatNumber(1234.5, 1, "fr-FR")), "1 234,5");
  assert.equal(U.formatNumber(1234.5, 2, "en-US", false), "1234.50");
  assert.equal(U.formatNumber(21.456, 0, "en-US"), "21");
  assert.equal(U.formatNumber("7.25", 1, "en-US"), "7.3");
  assert.equal(U.formatNumber("abc", 1, "en-US"), "abc");
  assert.equal(U.formatNumber(5, 1, "not a locale!!"), U.formatNumber(5, 1, undefined));
  assert.equal(U.formatNumber(1.23456789, 99, "en-US"), "1.234568");
});

test("formatLabel: precision, unit, suffix, prefix", () => {
  const hass = { locale: { number_format: "decimal_comma" } };
  const s = st("45.678", { unit_of_measurement: "°C" });
  assert.equal(U.formatLabel({ precision: 1, prefix: "", suffix: null }, s, hass, "hu"), "45,7 °C");
  assert.equal(U.formatLabel({ precision: 1, prefix: "T: ", suffix: "fok" }, s, hass, "hu"), "T: 45,7 fok");
  assert.equal(U.formatLabel({ precision: 0, prefix: "", suffix: "" }, s, hass, "hu"), "46");
});

test("formatLabel: none number_format disables grouping", () => {
  const hass = { locale: { number_format: "none" } };
  assert.equal(U.formatLabel({ precision: 0, prefix: "", suffix: null }, st("12345"), hass, "en"), "12345");
});

test("formatLabel: attribute and hass formatters", () => {
  const s = st("heat", { current_temperature: 21.5, hvac_action: "heating" });
  assert.equal(U.formatLabel({ attribute: "hvac_action", prefix: "", suffix: null, precision: null }, s, {}, "en"), "heating");
  const hass = { formatEntityAttributeValue: (o, a) => "A:" + a, formatEntityState: () => "S" };
  assert.equal(U.formatLabel({ attribute: "hvac_action", prefix: "", precision: null }, s, hass, "en"), "A:hvac_action");
  assert.equal(U.formatLabel({ prefix: ">", precision: null }, s, hass, "en"), ">S");
  assert.equal(U.formatLabel({ attribute: "current_temperature", precision: 2, prefix: "", suffix: "C" }, s, { locale: { number_format: "comma_decimal" } }, "en"), "21.50 C");
});

test("formatLabel: fallback state+unit, throwing formatter", () => {
  const s = st("3.5", { unit_of_measurement: "bar" });
  assert.equal(U.formatLabel({ prefix: "", precision: null }, s, {}, "en"), "3.5 bar");
  const bad = { formatEntityState: () => { throw new Error("x"); } };
  assert.equal(U.formatLabel({ prefix: "", precision: null }, s, bad, "en"), "3.5 bar");
});

test("formatLabel: missing and unavailable", () => {
  assert.equal(U.formatLabel({ prefix: "x" }, undefined, {}, "en"), "?");
  assert.equal(U.formatLabel({ prefix: "x" }, null, {}, "en"), "?");
  assert.equal(U.formatLabel({ prefix: "x" }, st("unavailable"), {}, "en"), "—");
  assert.equal(U.formatLabel({ prefix: "x" }, st("unknown"), {}, "en"), "—");
});

test("formatLabel: none and quote_decimal use the decimal mark of Home Assistant (#88)", () => {
  const label = { precision: 1 };
  const text = (number_format) => U.formatLabel(label, st("1234.56"), { locale: { number_format, language: "hu" } }, "hu");
  assert.equal(text("none"), "1234.6");
  assert.equal(text("quote_decimal"), new Intl.NumberFormat("de-CH", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(1234.56));
});
