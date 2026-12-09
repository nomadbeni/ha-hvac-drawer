# Tessera kijelzők – kompakt séma specifikáció (`hvac-tessera-v1`)

Ez a dokumentum a **HVAC Drawer** (`ha-hvac-drawer`) és a külön tárolóba kerülő **Tessera HVAC Plugin** (`tessera-hvac-drawer`, natív C++/LVGL) közötti kompakt átviteli formátumot (`hvac-tessera-v1`) rögzíti.

> Nem hivatalos bővítmény. Nem áll kapcsolatban a Home Assistant / Open Home Foundation, sem a Tessera projekt készítőivel. A Tessera licence AGPL-3.0: kódot nem másolunk belőle, kizárólag a nyilvános Plugin API (`0.31`) szerződésére építünk.

---

## 1. Háttér és korlátok (Tessera Plugin API 0.31)

- A Tessera ESP32 érintőkijelzőkön natív LVGL felületet futtat; böngésző nincs rajta.
- A Tessera Plugin rendszerében (`MaxGramser/tessera-plugins`, Plugin API `0.31`, a `0.4.87` óta minden alkalmazásban aktív) egy plugin-csempe:
  - legfeljebb **1280 bájt** (`OPTIONS_BYTES`) összméretű beállítás-csomagot (`options`, JSON-ként szerializálva) kaphat a képernyőtől,
  - több Home Assistant entitást köthet `kind: entity` opciókon keresztül (`e1`…`e12`),
  - saját LVGL rajzot jelenít meg csempén és teljes képernyős kártyán (`tessera::Card`),
  - érintésre `tessera::action(...)` vagy `tessera::wish(...)` hívással közvetlenül vezérelheti a HA entitásokat.

## 2. Exportálás a grafikus szerkesztőből

1. Nyisd meg a kártya grafikus szerkesztőjét, majd az **Import / Export** panelt.
2. A **Formátum** legördülőben válaszd a **Tessera (kompakt séma)** opciót.
3. A szövegmezőben megjelenik a `v1;…` tömörített sémaleírás; alatta látszik:
   - a pontos **UTF-8 bájtkorlát** (`Séma: X B · Összesen: Y / 1280 B`),
   - az **`e1`–`e12` entitás-kiosztás** táblázata (melyik csempe-opcióba melyik HA entitást válaszd ki a Tessera szerkesztőjében),
   - az esetleges figyelmeztetések (12 entitás feletti kimaradás, saját SVG egyszerűsítése, korlát miatti ritkítás, kihagyott szövegek, előtagok és egyedi csőstílusok).
4. A **Másolás vágólapra** a `schema` szöveget másolja, a **Letöltés fájlba** a teljes `hvac-drawer-tessera.json` csomagot menti.

## 3. Entitás-kiosztás (`e1`–`e12`) és támogatott domainek

Egy csempéhez legfeljebb **12 egyedi HA entitás** tartozik (`0`–`11` index, a sémában egyetlen 36-os számrendszerű karakter: `0`–`9`, `a`, `b`; a Tessera opciónevei: `e1`–`e12`).

A Tessera Plugin API `kind: entity` opciói legfeljebb 8 domaint engedélyeznek. A kísérő plugin (`tessera-hvac-drawer`) pontosan ezt a 8 gépészeti domaint fogadja el:
`switch`, `binary_sensor`, `sensor`, `climate`, `fan`, `valve`, `water_heater`, `input_boolean`.
Más domainű entitás (pl. `light`, `automation`) nem kerül kiosztásra, és az exportáló `unsupported_domain` figyelmeztetést ad.

Prioritási sorrend deduplikálással:
1. Interaktív szimbólumok (`toggle` művelettel, illetve alapból kapcsolható domainnel: `switch`, `fan`, `input_boolean`).
2. Riasztó entitások (`bells[].entities` és `symbols[].alarm.entity`).
3. Egyéb entitáshoz kötött szimbólumok.
4. Feliratok (`labels[].entity`).
5. Csövek áramlás-entitásai (`pipes[].flow`).

A 12 feletti entitások kimaradnak, és az exportáló `entity_limit` figyelmeztetést ad.

## 4. Kompakt séma formátum (`hvac-tessera-v1`)

A rekordokat pontosvessző (`;`), a mezőket vessző (`,`) választja el. Minden koordináta **0–100 egész szám** a rajzlap (`canvas.width` × `canvas.height`) arányában, így a Tessera C++ plugin tetszőleges ESP32 kijelzőméretre (2,8″–10,1″) arányosan skálázza.

| Rekord | Alak | Mezők és kapacitás |
|---|---|---|
| Fejléc | `v1` | Formátumverzió (mindig első rekord) |
| Cső | `P:<med>,<x1>.<y1>-<x2>.<y2>[-…][,<flowIdx>]` | Legfeljebb **24 cső**, csövenként legfeljebb **8 pont** (a hosszabb töröttvonalakat az exportáló automatikusan átfedő, ≤ 8 pontos szakaszokra bontja); opcionális áramlás entitásindex |
| Szimbólum | `S:<kind>,<x>,<y>,<rot>[,<eIdx>[,<act>[,<alarmIdx>]]]` | Legfeljebb **24 szimbólum**; `<kind>`: 2 betűs kategória; `<rot>`: `0`–`3` (90°-os lépés); `<act>`: `t` (`homeassistant.toggle`) vagy `n` (nincs). `t` csak **kifejezett** `tap_action: toggle` esetén és kapcsolható domainű entitásnál (`switch`, `fan`, `input_boolean`, `valve`; a `climate` szándékosan nem). Az alapértelmezett és a kifejezett `more-info`, a `none`, valamint minden más szimbólum `n`. Egyedi (`perform-action`/`call-service`), `navigate`, `url` stb. művelet, illetve nem kapcsolható entitáson (pl. `sensor`) kért `toggle` is `n`-ként kerül ki `unsupported_action` figyelmeztetéssel (a `more-info` alapértelmezés nem figyelmeztet). Ha a kapcsoláson `confirmation` van, `confirmation_dropped` figyelmeztetés jelzi, hogy a panel megerősítés nélkül kapcsol |
| Felirat | `L:<x>,<y>,<eIdx>[,<prec>[,<unit>]]` | Legfeljebb **16 felirat**; entitásindex (kötelező), opcionális tizedesjegy (`0`–`4`) és szűrt mértékegység (legfeljebb 6 elválasztómentes karakter) |
| Harang | `B:<x>,<y>,<eIdx1>[+<eIdx2>…]` | Legfeljebb **6 harang** egy vagy több entitásindexszel |

A kompakt sémába nem kerülnek át a szabad szövegelemek (`texts_omitted`), a feliratok `prefix` előtagjai (`label_prefix_omitted`), valamint a csövek egyedi színe, szaggatottsága és alapértelmezettől eltérő vastagsága (`pipe_style_omitted`) — ezekről az exportáló kompatibilitási figyelmeztetést ad.

További, a formátumban (v1) nem szereplő funkciókról az exportáló szintén csak figyelmeztet, az adat nem kerül át: a `label_attribute_omitted` (attribútumot mutató felirat; a felirat kimarad, hogy a kijelző ne az entitás állapotát írja ki; entitásrekeszt sem foglal), `alarm_when_omitted` (harang / szimbólum riasztási feltétele; a Tessera csak probléma jellegű `binary_sensor`-ra riaszt), `alarm_unavailable_omitted`, `state_rules_omitted` (szimbólum vagy felirat), `position_omitted` (szelepállás), `manual_omitted` (kézi üzem) és `secondary_action_omitted` (`hold_action`, ha nem `more-info`/`none`; `double_tap_action`, ha nem `none`). Formátumbővítés ezekre a későbbi `v2` formátum feladata.

### Közegkódok (`<med>`)

`s` (`supply`), `r` (`return`), `d` (`dhw`), `c` (`dhw_circ`), `w` (`cold`), `g` (`gas`), `f` (`refrigerant`), `a` (`air_supply`), `e` (`air_extract`), `n` (`generic`).

### Szimbólum-kategóriák (`<kind>`)

A 69 beépített szimbólum 19 kompakt LVGL rajzkategóriába képeződik le, a saját (`custom_*`) vagy ismeretlen típusok `cu` kódot kapnak:

| Kód | Szimbólumtípusok |
|---|---|
| `bo` | `boiler_gas`, `district_heating_station` |
| `hp` | `heat_pump_monoblock`, `heat_pump_indoor`, `compressor` |
| `eh` | `electric_heater`, `heating_coil` |
| `pv` | `pv_panel`, `solar_collector` |
| `tk` | `dhw_tank`, `buffer_tank`, `chilled_water_tank`, `expansion_vessel`, `hydraulic_separator`, `water_softener` |
| `pu` | `pump`, `motor` |
| `v2` | `valve_2way`, `valve_2way_motor`, `valve_balancing`, `valve_bypass`, `valve_check`, `valve_safety`, `valve_thermostatic`, `air_vent`, `strainer` |
| `v3` | `valve_3way`, `valve_3way_mix` |
| `ra` | `radiator`, `fan_coil` |
| `fh` | `floor_heating` |
| `mf` | `manifold` |
| `fn` | `fan`, `fan_axial`, `ahu_frame`, `air_diffuser`, `silencer` |
| `dm` | `damper`, `fire_damper`, `vav_box` |
| `ch` | `chiller`, `cooling_tower`, `dry_cooler`, `cooling_coil`, `ac_indoor`, `ac_outdoor`, `vrf_indoor`, `humidifier` |
| `hx` | `plate_heat_exchanger`, `heat_recovery_plate`, `heat_recovery_wheel`, `runaround_coil`, `runaround_system` |
| `fl` | `filter` |
| `sn` | `temp_sensor`, `thermometer`, `pressure_sensor`, `dp_sensor`, `flow_switch`, `duct_temp_sensor`, `duct_humidity_sensor`, `duct_pressure_sensor` |
| `ct` | `controller`, `thermostat`, `service_switch` |
| `mt` | `heat_meter`, `water_meter`, `gas_meter`, `electricity_meter` |
| `cu` | Saját SVG (`custom_*`) vagy ismeretlen típus |

## 5. 1280 B korlát, 1023 B sémakorlát és automatikus ritkítás

Az exportáló egyszerre ellenőrzi a teljes Tessera `options` JSON (`{ title, schema, e1, … }`) UTF-8 bájthosszát (**≤ 1280 B**), a `schema` szöveg saját UTF-8 hosszát (**≤ 1023 B**), valamint a kísérő C++ plugin fix elemkapacitásait (`24` cső, `24` szimbólum, `16` felirat, `6` harang). Túllépéskor fokozatosan elhagyja az alacsonyabb prioritású részeket:
1. elemkapacitás feletti rekordok (szimbólumoknál előbb a nem kötött elemek),
2. csövek áramlás-hivatkozásai,
3. csövek (hátulról),
4. feliratok (hátulról),
5. entitás és riasztás nélküli szimbólumok.

Ha ritkítás történt, a `pruned` figyelmeztetés, ha még ezután is túllépi a korlátot, az `over_budget` figyelmeztetés jelzi. A nem 90°-os többszörös szimbólumforgatásokra a `rotation_rounded`, a háromutúként (`v3`) exportált négyutú szelepekre pedig a `valve_4way_simplified` figyelmeztetés hívja fel a figyelmet.

---

## English summary

**HVAC Drawer** exports any schematic as a compact, versioned wire string (`hvac-tessera-v1`) designed for a companion **Tessera** ESP32 native LVGL plugin (separate repository, Plugin API 0.31, no AGPL code copied). Open the editor's **Import / Export** dialog and select **Tessera (compact schematic)** to copy the `v1;…` schema string, inspect the UTF-8 byte budget (against Tessera's 1280 B `OPTIONS_BYTES` cap), and view the `e1`–`e12` Home Assistant entity slot assignments.
