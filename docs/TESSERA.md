# Tessera kijelzők – kompakt séma specifikáció (`hvac-tessera-v3`)

Ez a dokumentum a **HVAC Drawer** (`ha-hvac-drawer`) és a külön tárolóba kerülő **Tessera HVAC Plugin** (`tessera-hvac-drawer`, natív C++/LVGL) közötti kompakt átviteli formátumot rögzíti. Az aktuális formátum a **`hvac-tessera-v3`** (4. pont; a kísérő plugin 0.4.0-s változatától). A `hvac-tessera-v2` és a `hvac-tessera-v1` örökölt (legacy) formátum: a szerkesztő már nem exportálja őket (7. pont).

> Nem hivatalos bővítmény. Nem áll kapcsolatban a Home Assistant / Open Home Foundation, sem a Tessera projekt készítőivel. A Tessera licence AGPL-3.0: kódot nem másolunk belőle, kizárólag a nyilvános Plugin API (`0.31`) szerződésére építünk.

> **Régebbi módszer.** Ajánlott helyette a *Küldés a kijelzőre* ([DISPLAY.md](DISPLAY.md)); ez az export változatlanul elérhető marad.

---

## 1. Háttér és korlátok (Tessera Plugin API 0.31)

- A Tessera ESP32 érintőkijelzőkön natív LVGL felületet futtat; böngésző nincs rajta.
- A Tessera Plugin rendszerében (`MaxGramser/tessera-plugins`, Plugin API `0.31`, a `0.4.87` óta minden alkalmazásban aktív) egy plugin-csempe:
  - legfeljebb **1280 bájt** (`OPTIONS_BYTES`) összméretű beállítás-csomagot (`options`, JSON-ként szerializálva) kaphat a képernyőtől,
  - egy szöveges (`kind: text`) opció értéke legfeljebb **64 karakter**; `multiple` szöveglistával egy opció több ilyen elemet kaphat (a séma: legfeljebb **16** elem),
  - több Home Assistant entitást köthet `kind: entity` opciókon keresztül (`e1`…`e18`); egy opció domainlistája (`domains`) legfeljebb 8 elemű (opciónként, nem csempénként), és a Plugin API `0.26` óta egy csempén legfeljebb 24 opció lehet,
  - saját LVGL rajzot jelenít meg csempén és teljes képernyős kártyán (`tessera::Card`),
  - érintésre `tessera::action(...)` vagy `tessera::wish(...)` hívással közvetlenül vezérelheti a HA entitásokat.

## 2. Exportálás a grafikus szerkesztőből

1. Nyisd meg a kártya grafikus szerkesztőjét, majd az **Import / Export** panelt.
2. A **Formátum** legördülőben válaszd a **Tessera (kompakt séma, v3)** opciót.
3. A szövegmezőben megjelenik a `v3;r=…` kezdetű tömörített séma, **soronként egy legfeljebb 64 karakteres darab**; alatta látszik:
   - a méretkeret (`Séma: N karakter, K / 16 darab · Összesen: Y / 1280 B`),
   - az **`e1`–`e18` entitás-kiosztás** táblázata (melyik csempe-opcióba melyik HA entitást válaszd ki a Tessera szerkesztőjében),
   - az esetleges figyelmeztetések (18 entitás feletti vagy a bájtkeret miatti kimaradás, semmihez nem csatlakozó jelmagyarázat-csövek, saját SVG egyszerűsítése, korlát miatti ritkítás, kihagyott szövegek, előtagok, egyedi csőstílusok stb.).
4. A Tessera szerkesztőjében a `schema` lista elemeibe a sorokat **sorrendben**, soronként egy elemként kell bemásolni. A **Másolás vágólapra** az összes sort másolja, a **Letöltés fájlba** a teljes `hvac-drawer-tessera.json` csomagot menti (benne az `options` objektum pontosan úgy, ahogy a Tessera kapja).

A csomagban **nincs `title`** opció: a plugin leírójában (`tessera-plugin.yaml`) ilyen opció nincs, így a Tessera eldobná.

## 3. Entitás-kiosztás (`e1`–`e18`) és támogatott domainek

Egy csempéhez legfeljebb **18 egyedi HA entitás** tartozik (`0`–`17` index, a sémában egyetlen 36-os számrendszerű karakter: `0`–`9`, `a`–`h`; a Tessera opciónevei: `e1`–`e18`). A `v2` legfeljebb 12 entitást (`0`–`b`) hordozott.

A Tessera Plugin API `kind: entity` opcióinál a domainlista **opciónként** legfeljebb 8 domaint (`domains`, 1–8 elem) tartalmazhat; ez nem a csempére vonatkozó korlát. Egy csempén a Plugin API `0.26` óta legfeljebb **24** opció lehet (a kísérő plugin 18 entitásrekeszt és 3 egyéb opciót használ: `schema`, `animate`, `confirm`, összesen 21). A kísérő plugin (`tessera-hvac-drawer`) mindegyik entitás-opcióján ugyanazt a 8 gépészeti domaint fogadja el:
`switch`, `binary_sensor`, `sensor`, `climate`, `fan`, `valve`, `water_heater`, `input_boolean`.
Más domainű entitás (pl. `light`, `automation`) nem kerül kiosztásra, és az exportáló `unsupported_domain` figyelmeztetést ad. Egy `kind: text` opció értéke legfeljebb 64 karakter (ezért darabolt a séma, lásd 4.2).

Prioritási sorrend deduplikálással:
1. Interaktív szimbólumok (kifejezett `tap_action: toggle` kapcsolható domainű entitáson: `switch`, `fan`, `input_boolean`, `valve`; a művelet `entity` felülírása csak akkor, ha a szimbólum saját entitásával egyezik).
2. Riasztó entitások (`bells[].entities` és `symbols[].alarm.entity`).
3. Egyéb entitáshoz kötött szimbólumok.
4. Feliratok (`labels[].entity`, attribútum nélkül).
5. Csövek áramlás-entitásai (`pipes[].flow`).

A 18 feletti entitások kimaradnak, és az exportáló `entity_limit` figyelmeztetést ad. A 12. utáni entitások az 1280 B-os keretből is kieshetnek (5. pont, `entity_budget`): ilyenkor a legkisebb prioritásúak mennek el először, még mielőtt a rajz bármely eleme kimaradna.

## 4. Kompakt séma formátum (`hvac-tessera-v3`)

### 4.1 Csomag (`options`)

A Tessera ezt az `options` objektumot kapja (JSON, UTF-8):

```json
{ "schema": ["v3;r=171;Ps607m9l7m9leebeee,0;Pr608u6w8u,0;Pr838u908u90hhbehh,0;", "Ps5emm…"], "e1": "switch.kazan_kor1_szivattyu", "e2": "binary_sensor.kazan_hiba" }
```

- `schema`: szövegek listája (a plugin leírójában `kind: text`, `multiple: 16`). Minden elem **1–64 karakter** (Unicode kódpont, nem bájt; **a Tessera forrásából ellenőrizve**: a szöveges opció hosszát kódpontban méri, Python `len`), a darabok **páronként különbözők** (lásd 4.2), legfeljebb **16** elem.
- `e1`…`e18`: csak a ténylegesen kiosztott rekeszek szerepelnek, sorrendben.
- **Méretkorlát:** a teljes `options` objektum `JSON.stringify` alakjának UTF-8 hossza ≤ **1280 B** — a darabok idézőjelei és elválasztó vesszői is beleszámítanak. Külön sémabájt-korlát nincs (a v1 1023 B korlátja megszűnt); a darabszám-korlát miatt a séma legfeljebb 16 × 64 = **1024 karakter**.

### 4.2 Darabolás és összefűzés

- **Exportáló:** a teljes sémaszöveget kódpontonként 64 karakteres darabokra vágja (az utolsó rövidebb lehet). A határ rekord közepére is eshet; kódpontot (pl. `°`) soha nem vág ketté.
- **Egyedi darabok (kötelező):** a Tessera a `multiple` szöveglistában az ismétlődő értékeket elutasítja vagy csendben eldobja, ezért két azonos darab az egész sémát elveszítené. Az exportáló ezért garantálja, hogy minden darab különbözik az összes korábbitól: ha a soron következő darab megegyezne egy korábbival, rövidebbre vágja (63 kódpont, szükség esetén még rövidebb), és a darabolást onnan folytatja. Az összefűzött séma így változatlan, de eggyel több darab keletkezhet; ha ez a 16 darabos vagy 1280 B keretet túllépi, a szokásos ritkítás következik. Az értelmező a lista két azonos elemét `duplicate_chunk` hibával utasítja el (csak lista bemenetnél).
- **Értelmező (plugin):** a lista elemeit **sorrendben, elválasztó nélkül** összefűzi, majd az így kapott szöveget értelmezi. Ha a `schema` nem lista, hanem egyetlen szöveg, a referencia-értelmező (`edParseTessera()`) azt már összefűzött sémaként értelmezi (darabhossz-ellenőrzés nélkül, legfeljebb 1024 karakter); a Tessera szöveglistája a kijelzőn mindig lista, a plugin tehát listát vár, és a darabokat külön ellenőrzi. Nem szöveges vagy üres (`""`) elem → `bad_chunk`; 64 karakternél hosszabb elem → `chunk_too_long`; két azonos elem → `duplicate_chunk`; 16-nál több elem → `too_many_chunks`; üres eredmény → `empty`.
- A séma ábécéje nem tartalmaz szóközt (a mértékegységből is törlődik), így egy szerkesztő által levágott szóköz sem ronthatja el a darabhatárt.

### 4.3 Nyelvtan

Rekordelválasztó: `;`. Az első két rekord a fejléc, ezután tetszőleges sorrendben jönnek az elemrekordok (az exportáló sorrendje: csövek, szimbólumok, feliratok, harangok). Üres rekord (pl. `;;` vagy záró `;`) figyelmen kívül marad.

```
schema   = "v3" ";" ratio *( ";" [ record ] )
ratio    = "r=" 1*4DIGIT                 ; 1–9999, vezető nulla nélkül
record   = pipe / symbol / label / bell
pipe     = "P" med 2*8point [ "," idx ]
symbol   = "S" kind xy rot size [ "," [idx] [ "," [act] [ "," [idx] [ "," ["u"] ] ] ] ]
size     = c36 c36                       ; szélesség, majd magasság a rajzlapon (forgatás után), 1–1295
label    = "L" xy idx [ "," [prec] [ "," unit ] ]
bell     = "B" xy 1*18idx [ ",u" ]
point    = xy
xy       = c36 c36                       ; x, majd y
c36      = 2( DIGIT / %x61-7A )          ; két kisbetűs 36-os jegy: "00"–"zz" = 0–1295
med      = %x61-7A                       ; egy kisbetű (lásd közegkódok)
kind     = 2( DIGIT / %x61-7A )          ; kétjegyű kategória (lásd szimbólum-kategóriák)
rot      = "0" / "1" / "2" / "3"         ; 90°-os lépés az óramutató irányában
idx      = DIGIT / %x61-68               ; entitásindex 0–17 ("0"–"9", "a"–"h") → e1–e18
act      = "t" / "n"
prec     = "0" / "1" / "2" / "3" / "4"
unit     = 0*6( bármely kódpont, kivéve ";" és "," )
```

Mezők és szabályok:

| Rekord | Mezők | Megjegyzés |
|---|---|---|
| Fejléc | `v3` | Formátumverzió, mindig az első rekord. Ismeretlen verzió → `bad_version`. A `v2` fejlécű séma a régi nyelvtan szerint értelmeződik (7. pont). |
| Képarány | `r=<n>` | `n = round(canvas.width × 100 / canvas.height)`, 1–9999 közé vágva (pl. 800 × 300 → `r=267`). Mindig a második rekord; hiányzó vagy hibás → `bad_ratio`. |
| Cső | `P<med><pont>…[,<flowIdx>]` | 2–8 pont, pontonként 4 karakter (`xxyy`). A hosszabb töröttvonalakat az exportáló átfedő, ≤ 8 pontos szakaszokra bontja. Opcionális áramlás-entitásindex. Legfeljebb **24 cső**. |
| Szimbólum | `S<kind><xy><rot><size>[,<eIdx>[,<act>[,<alarmIdx>[,u]]]]` | `size`: a szimbólum doboza a rajzlapon (a definíció mérete × `scale`, 90°/270°-nál a két oldal felcserélve), a koordinátákkal azonos normálással: `w' = round(w / canvas.width × 1295)`, `h' = round(h / canvas.height × 1295)`, 1–1295; `0` méret → `bad_symbol`. A plugin ekkora dobozban rajzol, így a csövek végei a szimbólum széléhez érnek. Az opcionális mezők pozicionálisak, üresen is állhatnak; a záró alapértékű mezők elmaradnak. `eIdx`: állapot-entitás. `act`: `t` = érintésre `homeassistant.toggle` az `eIdx` entitáson, `n` vagy üres = nem kattintható; `t` csak `eIdx`-szel érvényes (különben `bad_act`). `alarmIdx`: riasztó entitás. `u`: az `alarmIdx` entitás elérhetetlensége (`unavailable`/`unknown`) is riasztás (`alarm.alarm_unavailable`); csak `alarmIdx`-szel érvényes (különben `bad_flag`). Legfeljebb **24 szimbólum**. |
| Felirat | `L<xy><eIdx>[,<prec>[,<unit>]]` | Az entitás állapotát írja ki; `prec`: tizedesjegyek (üres = ahogy jön), `unit`: legfeljebb 6 karakteres utótag. Legfeljebb **16 felirat**. |
| Harang | `B<xy><eIdx>…[,u]` | 1–18 entitásindex elválasztó nélkül (pl. `B0a1b012` → indexek 0, 1, 2). `,u`: bármely entitás elérhetetlensége is riasztás (`alarm_unavailable`). Legfeljebb **6 harang**. |

Ismeretlen rekordbetű → `unknown_record`; formailag hibás rekord → `bad_pipe`, `bad_pipe_pts`, `bad_symbol`, `bad_label`, `bad_bell`; kapacitás-túllépés → `too_many_pipes`, `too_many_symbols`, `too_many_labels`, `too_many_bells`; 1024 karakternél hosszabb séma → `too_big`. Hibás sémánál a plugin semmit nem rajzol, hanem hibaüzenetet mutat.

Példa (kézzel ellenőrizhető, 1295 × 1295-ös rajzlap, így a koordináták egyeznek):

```
v3;r=100;Ps0000zz00;Spu102011414,0,t;L2s5k2,1,°C;Bzzzz1,u
```

= előremenő cső (0,0)→(1295,0); szivattyú (36,72)-ben 90°-kal, 40 × 40-es dobozban (`14` = 40), `e1`-hez kötve, érintésre kapcsol; `e3` felirat (100,200)-ban 1 tizedessel, `°C` utótaggal; harang a jobb alsó sarokban `e2`-re, kiesés is riaszt.

### 4.4 Koordináták és képarány

- Minden koordináta a saját tengelyének arányában normált egész: `x' = round(x / canvas.width × 1295)`, `y' = round(y / canvas.height × 1295)`, 0–1295 közé vágva, két kisbetűs 36-os jeggyel (`00`–`zz`).
- A szimbólum mérete (`size`) ugyanígy normált; a plugin a dobozt `w' / 1295 × dw` × `h' / 1295 × dh` méretben rajzolja. Ha a doboz rövidebb oldala ennél kisebb, a plugin arányosan nagyobbra rajzolja: az érinthető (`t`) szimbólumot legalább 7 mm-esre (kártyán 8 mm, érintési minimum), a többit legalább 4 mm-esre (kártyán 5 mm); a nagyobb doboz a cső végét eltakarja, így rés nem marad. A csak vonalakból és téglalapokból álló rajzok a dobozt tengelyenként kitöltik, a kört vagy ívet tartalmazók arányosak maradnak. A doboz semleges kitöltésű; az állapotot a rajz és a keret tónusa, aktív és hibás állapotban egy keret is jelzi.
- A plugin **egységes léptékkel** rajzol: a rajzterület szélesség/magasság aránya `r / 100`; ezt a csempe (vagy kártya) belső területébe középre igazítva illeszti (letterbox), és `X = ox + x' / 1295 × dw`, `Y = oy + y' / 1295 × dh`, ahol `dw / dh = r / 100`. Az érintés-vizsgálat (hit-test) ugyanezt a leképezést használja.

### 4.5 Riasztás

Riasztó entitás: harang entitásai és a szimbólum `alarmIdx` entitása. Riaszt, ha az entitás hibát jelez (a plugin jelenlegi szabálya: probléma jellegű `device_class`-ú `binary_sensor` `on` állapotban), és — ha az `u` jelző be van állítva — akkor is, ha az állapota `unavailable` vagy `unknown`. Az `alarm_when` feltételek nem kerülnek át (`alarm_when_omitted`).

### Közegkódok (`<med>`)

`s` (`supply`), `r` (`return`), `d` (`dhw`), `c` (`dhw_circ`), `w` (`cold`), `g` (`gas`), `f` (`refrigerant`), `a` (`air_supply`), `e` (`air_extract`), `n` (`generic`).

### Szimbólum-kategóriák (`<kind>`)

A 92 beépített szimbólum (a `TESSERA_SYMBOL_KIND` tábla a mérvadó, `src/editor/tessera.js`; az alábbi táblázatot egységteszt veti össze vele) 19 kompakt LVGL rajzkategóriába képeződik le, a saját (`custom_*`) vagy ismeretlen típusok `cu` kódot kapnak:

| Kód | Szimbólumtípusok |
|---|---|
| `bo` | `boiler_gas`, `boiler_solid`, `fireplace_water`, `district_heating_station` |
| `hp` | `heat_pump_monoblock`, `heat_pump_indoor`, `compressor` |
| `eh` | `electric_heater`, `heating_coil`, `electric_duct_heater` |
| `pv` | `pv_panel`, `solar_collector` |
| `tk` | `dhw_tank`, `buffer_tank`, `chilled_water_tank`, `expansion_vessel`, `hydraulic_separator`, `water_softener`, `dirt_separator`, `air_separator` |
| `pu` | `pump`, `pump_double`, `motor` |
| `v2` | `valve_2way`, `valve_2way_motor`, `valve_ball`, `valve_butterfly`, `valve_solenoid`, `valve_pressure_reducing`, `valve_balancing`, `valve_bypass`, `valve_check`, `valve_safety`, `valve_thermostatic`, `air_vent`, `strainer`, `water_tap` |
| `v3` | `valve_3way`, `valve_3way_mix`, `valve_4way` |
| `ra` | `radiator`, `fan_coil` |
| `fh` | `floor_heating` |
| `mf` | `manifold` |
| `fn` | `fan`, `fan_axial`, `ahu_frame`, `air_diffuser`, `silencer` |
| `dm` | `damper`, `damper_motor`, `fire_damper`, `mixing_box`, `vav_box` |
| `ch` | `chiller`, `cooling_tower`, `dry_cooler`, `cooling_coil`, `ac_indoor`, `ac_outdoor`, `vrf_indoor`, `humidifier`, `dehumidifier` |
| `hx` | `plate_heat_exchanger`, `shell_tube_hx`, `heat_recovery_plate`, `heat_recovery_wheel`, `runaround_coil`, `runaround_system` |
| `fl` | `droplet_eliminator`, `filter` |
| `sn` | `temp_sensor`, `thermometer`, `pressure_sensor`, `dp_sensor`, `flow_switch`, `co2_sensor`, `humidity_sensor`, `level_sensor`, `duct_temp_sensor`, `duct_humidity_sensor`, `duct_pressure_sensor` |
| `ct` | `controller`, `thermostat`, `frost_thermostat`, `service_switch`, `mode_tile` |
| `mt` | `heat_meter`, `water_meter`, `flow_meter`, `gas_meter`, `electricity_meter` |
| `cu` | Saját SVG (`custom_*`) vagy ismeretlen típus |

### Elhagyott funkciók (figyelmeztetéssel)

A kompakt sémába nem kerülnek át a szabad szövegelemek (`texts_omitted`), a feliratok `prefix` előtagjai (`label_prefix_omitted`), a csövek egyedi színe, szaggatottsága és alapértelmezettől eltérő vastagsága (`pipe_style_omitted`), az attribútumot mutató feliratok (`label_attribute_omitted`; entitásrekeszt sem foglalnak), a riasztási feltételek (`alarm_when_omitted`), az állapotszabályok (`state_rules_omitted`), a külön szelepállás-entitás (`position_omitted`; a kísérő plugin a 0.3.0 óta a szimbólum saját állapot-entitásának `current_position` attribútumából vagy `%` mértékegységű állapotából mutatja a nyitást, külön állásentitást a séma nem hordoz), a kézi üzem (`manual_omitted`), a `mode_tile` élő üzemmódja (`mode_tile_static`; az entitása csak akkor foglal rekeszt, ha a kockának `toggle` érintése van) és a másodlagos műveletek (`secondary_action_omitted`). A nem támogatott érintési műveletek (köztük a szimbólum entitásától eltérő `entity`-t kapcsoló `toggle`, mert egy rekordnak egy állapot-entitása van) `unsupported_action`, az elveszett megerősítés `confirmation_dropped` figyelmeztetést kap. A `v2` óta az `alarm_unavailable` átkerül (`u` jelző), ezért az `alarm_unavailable_omitted` figyelmeztetés megszűnt.

## 5. Méretkorlát és automatikus ritkítás

Az exportáló egyszerre ellenőrzi a teljes Tessera `options` JSON (`{ schema: [...], e1, … }`) UTF-8 bájthosszát (**≤ 1280 B**), a darabszámot (**≤ 16**, darabonként ≤ 64 karakter), valamint a kísérő C++ plugin fix elemkapacitásait (`24` cső, `24` szimbólum, `16` felirat, `6` harang). Exportálás előtt kimaradnak a rövid, semmihez nem csatlakozó egyenes csövek (`detached_pipe_omitted`): két pontú, áramlás-entitás nélküli cső, amely legfeljebb a rajzlap szélességének 6 %-a, és egyik vége sincs 6 egységen belül egy szimbólum dobozához vagy másik csőhöz. Ezek jellemzően jelmagyarázat-vonalak, amelyek mellől a szöveg (`texts_omitted`) úgysem kerül át.

Túllépéskor fokozatosan elhagyja az alacsonyabb prioritású részeket:
1. elemkapacitás feletti rekordok (szimbólumoknál előbb a nem kötött elemek),
2. a 12. utáni entitások a legkisebb prioritásútól kezdve (`entity_budget`; a rájuk hivatkozó feliratok és áramlás-hivatkozások velük együtt maradnak ki, a szimbólum kötés nélkül marad),
3. csövek áramlás-hivatkozásai,
4. csövek (hátulról),
5. feliratok (hátulról),
6. entitás és riasztás nélküli szimbólumok.

Ha ritkítás történt, a `pruned` figyelmeztetés, ha még ezután is túllépi a korlátot, az `over_budget` figyelmeztetés jelzi. A nem 90°-os többszörös szimbólumforgatásokra a `rotation_rounded`, a háromutúként (`v3`) exportált négyutú szelepekre pedig a `valve_4way_simplified` figyelmeztetés hívja fel a figyelmet.

Elfogadási mérce: az `examples/hybrid-heating.yaml` exportja 11 darab (703 karakter), 1273 B `options` JSON, 15 entitással — befér (egységteszt őrzi).

## 6. Közös tesztvektorok

`test/fixtures/tessera-v3-vectors.json` — a kártya egységtesztjei (`test/unit/tessera.test.mjs`) és a C++ plugin értelmezője ugyanazokat használja:

- `export[]`: bemenet (`config`, vagy `config_file` a tárolóbeli példára) → elvárt `expect.ratio`, `expect.chunks`, `expect.options` (pontosan a Tessera csomag), `expect.warnings` (kódok) és `expect.parsed` (az `options.schema` értelmezése, nyers 0–1295 koordinátákkal).
- `parse_errors[]`: darablista (`schema`) → az elvárt hibakód (`error`).

A C++ oldalnak elég a `expect.options.schema` → `expect.parsed`, illetve a `parse_errors` vektorokat futtatnia. A régi `test/fixtures/tessera-v2-vectors.json` befagyasztott: azt ellenőrzi, hogy a `v2` séma továbbra is ugyanúgy értelmeződik (a `bad_version` vektora kivételével, mert a `v3;r=100` ma érvényes fejléc). Szándékos formátumváltozás után az elvárt értékek újragenerálhatók: `UPDATE_TESSERA_VECTORS=1 node --test test/unit/tessera.test.mjs`.

## 7. Örökölt formátumok: `hvac-tessera-v2` és `hvac-tessera-v1` (legacy)

A `v2` nyelvtana a 4.3 ponttól két helyen tér el: a szimbólumrekordban nincs `size` (`S<kind><xy><rot>[,…]`), és az entitásindex csak `0`–`9`, `a`, `b` (e1–e12, harangonként legfeljebb 12). Az értelmező (`edParseTessera()` és a plugin) a `v2` sémát változatlanul beolvassa; a plugin ilyenkor egyforma, névleges méretű szimbólumdobozokat rajzol. A szerkesztő már csak `v3`-at exportál.

A `v1` egyetlen, legfeljebb 1023 bájtos szöveg volt (`v1;P:<med>,<x>.<y>-…[,<flowIdx>];S:<kind>,<x>,<y>,<rot>[,<eIdx>[,<act>[,<alarmIdx>]]];L:<x>,<y>,<eIdx>[,<prec>[,<unit>]];B:<x>,<y>,<eIdx>[+<eIdx>…]`, koordináták 0–100 egészek, tengelyenként külön skálázva, képarány nélkül). A Tessera 64 karakteres szövegopció-korlátja miatt a gyakorlatban nem jut el a kijelzőre (tessera-hvac-drawer#2), és a rajz torzul (tessera-hvac-drawer#4). A szerkesztő már nem exportálja; az `edParseTessera()` visszafelé kompatibilitásból még értelmezi.

---

## English summary

**HVAC Drawer** exports any schematic as a compact, versioned wire string (`hvac-tessera-v3`, companion plugin 0.4.0 or newer) for a companion **Tessera** ESP32 native LVGL plugin (separate repository, Plugin API 0.31, no AGPL code copied). The schema is split into ≤ 64-character chunks for the plugin's `schema` text list (`multiple: 16`); the full `options` JSON (`{ "schema": [chunks…], "e1": …, … }`, no `title`) must stay ≤ 1280 bytes. Header `v3;r=<round(width*100/height)>` carries the aspect ratio; coordinates are two lowercase base36 digits (0–1295) per axis; records: `P` pipe, `S` symbol (with its on-canvas size `w h`, normalized like the coordinates, so pipes meet its edge; optional `u` = unavailable also alarms), `L` label, `B` bell (optional `,u`). Up to 18 entities (`e1`–`e18`, index `0`–`h`); past the 12th, the lowest-priority entities are dropped first when the 1280 B budget is short (`entity_budget`). Short two-point pipes connected to nothing (legend lines) are left out (`detached_pipe_omitted`). Grammar, error codes and the scaling rule are in section 4; shared test vectors in `test/fixtures/tessera-v3-vectors.json`. The legacy `hvac-tessera-v2` (no symbol size, e1–e12) and `hvac-tessera-v1` are parse-only.
