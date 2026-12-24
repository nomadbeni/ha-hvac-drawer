# Ellenőrzés: kiadatlan (PR #77 – szerkesztő mezőszűrés)

- Dátum: 2026-12-24
- Ellenőrző: Gemini (Google), független munkamenet
- Vizsgált ág / commit: `editor-field-filter` @ `979da09` (`git diff origin/main...979da09`, alap: `0e4c5c2`)
- Eredmény: **elfogadva**

## Lefuttatott ellenőrzések

- `python3 tools/build.py`: rendben (`dist/ha-hvac-drawer.js`, v1.9.0, 740 996 B, munkakönyvtárban nincs eltérés)
- `python3 tools/build.py --check`: rendben (`dist is up to date (v1.9.0)`)
- `python3 tools/check.py`: rendben (`check: all rules pass` – e-mail/link/cím, JS biztonság, `hacs.json`, verzióegyezés, `dist` naprakészség, `node --check`, MI-jelölés, commit higiénia)
- `python3 tools/test.py`: rendben (**233/233** egységteszt, **1137/1137** böngészős ellenőrzés, 0 hiba)
- Commit tisztaság (`git log origin/main..979da09 ...`): üres kimenet (rendben)
- Saját célzott `node` ellenőrzés: mind a **92** beépített szimbólum, ismeretlen típus és saját szimbólum (`custom_symbols`) vizsgálata `edShowsField`-del (`manual` és `alarm` kitöltve / `null` / `undefined` / üres érték / string és objektum alak).

## Kiemelt szempontok vizsgálata

### 1. `ED_MANUAL_TYPES` teljessége (mind a 92 beépített szimbólum)

A `src/editor/model.js`-ben definiált `ED_MANUAL_TYPES` **36** beépített szimbólumot tartalmaz; mindegyik létező típus (`SYMBOL_TYPES()`), és mind a **8** `position`-t támogató szimbólum (`valve_2way_motor`, `valve_3way_mix`, `valve_4way`, `valve_butterfly`, `damper`, `damper_motor`, `fire_damper`, `vav_box`) szerepel benne.

Kategóriánkénti áttekintés a kimaradó **56** szimbólumról:
- **Hőtermelők (3 kimaradó):** `fireplace_water`, `solar_collector`, `pv_panel` — nem villamosan/automatikusan vezérelhető hajtások, helyesen maradtak ki.
- **Tárolók, hőcserélők (8 kimaradó):** `buffer_tank`, `dhw_tank`, `chilled_water_tank`, `expansion_vessel`, `hydraulic_separator`, `plate_heat_exchanger`, `shell_tube_hx`, `water_softener` — passzív edények/hőcserélők, helyesen maradtak ki.
- **Szivattyúk, szelepek, szerelvények (13 kimaradó):** `valve_2way` (kézi), `valve_ball`, `valve_pressure_reducing`, `valve_check`, `valve_bypass`, `valve_balancing`, `valve_thermostatic`, `valve_safety`, `strainer`, `dirt_separator`, `air_separator`, `air_vent`, `water_tap` — kézi vagy önműködő mechanikus elemek/szűrők, helyesen maradtak ki.
- **Hőleadók (3 kimaradó):** `radiator`, `floor_heating`, `manifold` — passzív hőleadók/elosztók (`fan_coil` benne van), helyesen maradtak ki.
- **Légtechnika (12 kimaradó):** `filter`, `heating_coil`, `cooling_coil`, `heat_recovery_plate`, `runaround_coil`, `droplet_eliminator`, `silencer`, `air_diffuser`, `ahu_frame`, `duct_temp_sensor`, `duct_humidity_sensor`, `duct_pressure_sensor` — passzív elemek, keret és érzékelők (`fan`, `fan_axial`, `damper`, `damper_motor`, `fire_damper`, `mixing_box`, `vav_box`, `electric_duct_heater`, `heat_recovery_wheel`, `runaround_system`, `humidifier`, `dehumidifier` mind benne van), helyesen maradtak ki.
- **Hűtés (0 kimaradó):** mind a 7 típus (`chiller`, `ac_outdoor`, `ac_indoor`, `cooling_tower`, `dry_cooler`, `compressor`, `vrf_indoor`) benne van.
- **Mérés, szabályozás (17 kimaradó):** mérők, érzékelők, `service_switch`, `mode_tile`, `frost_thermostat`, `thermostat` (`controller` és `motor` benne van).
- **Saját szimbólumok (`custom_symbols`):** a `CUSTOM_TYPES().indexOf(el.type) >= 0` ág miatt mindig megkapják a `manual` mezőt.

**Következtetés:** nem hiányzik vezérelhető gépészeti szimbólum az `ED_MANUAL_TYPES` listából. (Tájékoztató megjegyzés: ha a tulajdonos később okos szobatermosztáton (`thermostat`) vagy automata vízlágyítón (`water_softener`) is szeretné a kézi üzem mezőt, YAML-ban most is megadható, és utána a szerkesztőben is megjelenik.)

### 2. Már kitöltött `manual` és `alarm` mező megjelenése minden típusnál

- `edShowsField(el, key)` (`src/editor/model.js`):
  ```js
  if (el[key] !== undefined && el[key] !== null) return true;
  if (key === "manual") return ED_MANUAL_TYPES.has(el.type) || CUSTOM_TYPES().indexOf(el.type) >= 0;
  return el.type !== "mode_tile";
  ```
- Ha `el.manual` vagy `el.alarm` ki van töltve (akár string, akár objektum `{ entity, ... }`, akár üres string/objektum), az első sor feltétel nélkül `true`-t ad vissza — minden beépített típuson (beleértve `mode_tile`, `filter`, érzékelők stb.), saját szimbólumon és ismeretlen típuson is.
- Ha `el.manual` vagy `el.alarm` `undefined` vagy `null`, a típus alapú szűrés lép életbe.
- A `src/editor/props.js` közvetlenül `if (edShowsField(el, "alarm"))` és `if (edShowsField(el, "manual"))` feltétellel jeleníti meg a két mezőt. Típusváltáskor (`edSymbolProps` 330. sor) `S.setField(ref, "type", v, true)` újrarajzolja a tulajdonságpanelt, így üres mező eltűnik/megjelenik, a már kitöltött pedig megmarad. Mező törlésekor `delete e.alarm` / `S.setField(ref, "manual", null, false)` törli a kulcsot, szerkesztés közben nem ugrik el a mező, újrakijelöléskor pedig elrejtődik.
- A `src/config.js` normalizálása és a kártya megjelenítése változatlan maradt; YAML-ban mindkét mező továbbra is bármely típusnál megadható.

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A3 | ✅ | `check.py` és `git log` tiszta; commit üzenet magyar, `AI-generated: Claude (Anthropic)`, noreply szerző. |
| A4–A6 | ✅ | MI-jelölés, MIT licenc és nem-hivatalos nyilatkozat érintetlen (`check.py` OK). |
| B1–B7 | ✅ | Nincs új hálózati hívás, `eval`, `innerHTML` vagy jogosulatlan művelet; a diff csak `edShowsField` és két `if` feltétel. |
| C1–C6 | ✅ | Működés helyes; a meglévő rajzok és a YAML séma változatlan; 233 egység- és 1137 böngészős ellenőrzés zöld. |
| D1–D3 | ✅ | Az `ED_MANUAL_TYPES` 36 típusa gépészeti szempontból következetes (minden vezérelhető hajtás/berendezés benne van, passzív elemek/szenzorok nem). |
| E1–E6 | ✅ | A böngészős tesztek (390/768/1366 px, világos/sötét, akadálymentesség, szerkesztő) mind zöldek. |
| F1–F5 | ✅ | `hacs.json`, verzió (`1.9.0`), `CHANGELOG.md` `[Kiadatlan]` és `dist/ha-hvac-drawer.js` naprakész. |
| G1–G4 | ✅ | `docs/WORKLOG.md`, `docs/CONFIG.md` (Típusfüggő mezők), `docs/FEATURES.md` (`manual` sor) és `CHANGELOG.md` frissítve és összhangban a kóddal. |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| — | — | — | Blokkoló vagy javítandó hiba nem található. | — |

### Tájékoztató megjegyzések (nem hibák)

1. A `test/browser_test.py` (`test_mode_tile`) az üres mezők elrejtését/megjelenését ellenőrzi (`mode_tile`, `pump`, `filter`), a már kitöltött `manual`/`alarm` mezők megmaradását az egységteszt (`test/unit/mode_tile.test.mjs`) fedi le. Mivel a `props.js` közvetlenül az `edShowsField`-et hívja, ez megfelelő.
2. A `docs/FEATURES.md` 4. fejezetében a `manual` sor kiegészült, az `alarm` sorban a `mode_tile` kivétel nem szerepel külön (a `docs/CONFIG.md` és a `CHANGELOG.md` pontosan leírja).

## Az ellenőrző saját javításai

- Nincs.

## Ami nem volt ellenőrizhető

- Valós Home Assistant példányban történő kipróbálás (csak álhass-objektumos Playwright tesztek futottak).
