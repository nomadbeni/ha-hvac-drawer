// User-visible strings (Hungarian and English). Fallback: English, then the key.

const I18N = {
  hu: {
    "look.running": "jár",
    "look.stopped": "áll",
    "look.fault": "hiba",
    "look.warning": "figyelmeztetés",
    "look.manual": "kézi üzem",
    "look.unavailable": "nem elérhető",
    "look.open": "nyitva",
    "look.closed": "zárva",
    "look.heating": "fűt",
    "look.cooling": "hűt",
    "look.defrost": "leolvasztás",
    "look.idle": "készenlét",
    "look.off": "kikapcsolva",

    "sym.boiler_gas": "Gázkazán",
    "sym.heat_pump_monoblock": "Hőszivattyú (monoblokk, kültéri)",
    "sym.dhw_tank": "HMV-tároló",
    "sym.electric_heater": "Elektromos fűtőpatron",
    "sym.buffer_tank": "Puffertároló",
    "sym.pump": "Keringtető szivattyú",
    "sym.valve_2way": "Kétutú szelep (kézi)",
    "sym.valve_2way_motor": "Kétutú motoros (zóna)szelep",
    "sym.valve_3way_mix": "Háromutú keverőszelep",
    "sym.valve_check": "Visszacsapó szelep",
    "sym.valve_bypass": "Túláramszelep",
    "sym.expansion_vessel": "Tágulási tartály",
    "sym.radiator": "Radiátor",
    "sym.floor_heating": "Padlófűtési kör",
    "sym.manifold": "Osztó-gyűjtő",
    "sym.thermostat": "Szobatermosztát",
    "sym.temp_sensor": "Hőmérséklet-érzékelő",
    "sym.pressure_sensor": "Nyomásmérő",
    "sym.flow_switch": "Áramláskapcsoló",
    "sym.pv_panel": "Napelem",
    "sym.controller": "Vezérlő",

    "err.title": "Konfigurációs hiba",
    "err.invalid_config": "A kártya konfigurációja hibás.",
    "err.not_object": "A konfiguráció nem objektum.",
    "err.internal": "Belső hiba a konfiguráció feldolgozásakor.",
    "err.unsupported_schema": "A konfiguráció sémaverziója ({schema}) újabb a támogatottnál, a kártya a tőle telhetőt jeleníti meg.",
    "err.bad_value": "Érvénytelen érték a(z) {field} mezőben, alapérték lett használva.",
    "err.bad_list": "A(z) {field} mezőnek listának kell lennie.",
    "err.bad_element": "Az elem nem objektum, kihagyva.",
    "err.too_many": "Legfeljebb {max} elem engedélyezett, a többi kimaradt.",
    "err.dup_id": "Ismétlődő azonosító: {id}, az elem át lett nevezve.",
    "err.bad_type": "Hiányzó vagy érvénytelen típus, az elem kimaradt.",
    "err.unknown_type": "Ismeretlen szimbólumtípus: {type}.",
    "err.bad_coord": "Hiányzó vagy érvénytelen koordináta (x, y), az elem kimaradt.",
    "err.bad_points": "A vezeték pontjai érvénytelenek (legalább két [x, y] pont kell), a vezeték kimaradt.",
    "err.bad_entity": "Érvénytelen entitásazonosító a(z) {field} mezőben.",
    "err.bad_when": "Érvénytelen feltétel a szabályban.",
    "err.bad_look": "Ismeretlen megjelenés a szabályban: {look}.",
    "err.bad_action": "Érvénytelen vagy nem engedélyezett művelet: {action}.",
    "err.bad_color": "Érvénytelen szín, az alapérték lett használva.",

    "ai_notice": "A kártya kódját és leírását teljes egészében MI készíti; minden kiadás előtt egy másik, független MI ellenőrzi.",
    "state.missing": "entitás nem található",
    "state.unavailable": "nem elérhető",
    "confirm.default": "Biztosan végrehajtod: {action}?"
  },
  en: {
    "look.running": "running",
    "look.stopped": "stopped",
    "look.fault": "fault",
    "look.warning": "warning",
    "look.manual": "manual mode",
    "look.unavailable": "unavailable",
    "look.open": "open",
    "look.closed": "closed",
    "look.heating": "heating",
    "look.cooling": "cooling",
    "look.defrost": "defrost",
    "look.idle": "idle",
    "look.off": "off",

    "sym.boiler_gas": "Gas boiler",
    "sym.heat_pump_monoblock": "Heat pump (monobloc, outdoor)",
    "sym.dhw_tank": "DHW tank",
    "sym.electric_heater": "Electric heating element",
    "sym.buffer_tank": "Buffer tank",
    "sym.pump": "Circulation pump",
    "sym.valve_2way": "2-way valve (manual)",
    "sym.valve_2way_motor": "2-way motorized (zone) valve",
    "sym.valve_3way_mix": "3-way mixing valve",
    "sym.valve_check": "Check valve",
    "sym.valve_bypass": "Bypass valve",
    "sym.expansion_vessel": "Expansion vessel",
    "sym.radiator": "Radiator",
    "sym.floor_heating": "Underfloor heating circuit",
    "sym.manifold": "Manifold",
    "sym.thermostat": "Room thermostat",
    "sym.temp_sensor": "Temperature sensor",
    "sym.pressure_sensor": "Pressure gauge",
    "sym.flow_switch": "Flow switch",
    "sym.pv_panel": "Solar panel",
    "sym.controller": "Controller",

    "err.title": "Configuration error",
    "err.invalid_config": "The card configuration is invalid.",
    "err.not_object": "The configuration is not an object.",
    "err.internal": "Internal error while processing the configuration.",
    "err.unsupported_schema": "The configuration schema version ({schema}) is newer than supported; the card shows what it can.",
    "err.bad_value": "Invalid value in field {field}, the default was used.",
    "err.bad_list": "Field {field} must be a list.",
    "err.bad_element": "The element is not an object, skipped.",
    "err.too_many": "At most {max} elements are allowed, the rest were skipped.",
    "err.dup_id": "Duplicate id: {id}, the element was renamed.",
    "err.bad_type": "Missing or invalid type, the element was skipped.",
    "err.unknown_type": "Unknown symbol type: {type}.",
    "err.bad_coord": "Missing or invalid coordinate (x, y), the element was skipped.",
    "err.bad_points": "The pipe points are invalid (at least two [x, y] points are required), the pipe was skipped.",
    "err.bad_entity": "Invalid entity id in field {field}.",
    "err.bad_when": "Invalid condition in a rule.",
    "err.bad_look": "Unknown look in a rule: {look}.",
    "err.bad_action": "Invalid or disallowed action: {action}.",
    "err.bad_color": "Invalid color, the default was used.",

    "ai_notice": "The code and documentation of this card are created entirely by AI; before every release another, independent AI reviews it.",
    "state.missing": "entity not found",
    "state.unavailable": "unavailable",
    "confirm.default": "Are you sure you want to run: {action}?"
  }
};

function pickLang(hass) {
  let lang = null;
  try {
    lang = (hass && hass.locale && hass.locale.language) || (hass && hass.language) || null;
  } catch (e) {
    lang = null;
  }
  return typeof lang === "string" && lang.toLowerCase().startsWith("hu") ? "hu" : "en";
}

function i18nLookup(lang, key) {
  const dict = Object.prototype.hasOwnProperty.call(I18N, lang) ? I18N[lang] : null;
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  return null;
}

function t(lang, key, params) {
  let s = i18nLookup(lang, key);
  if (s === null) s = i18nLookup("en", key);
  if (s === null) return String(key);
  if (!params || typeof params !== "object") return s;
  return s.replace(/\{(\w+)\}/g, (m, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : m
  );
}
