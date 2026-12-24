# Szimbólumkönyvtár

A szimbólumok saját rajzú SVG-k, a szokásos gépészeti folyamatábra-jelképek mintájára (EN ISO 14617, DIN 2481 jelleg). Szabványábrát, gyártói szimbólumkönyvtárat, logót nem másolunk.

**Eredet (2026-12-05):** a rajzok a tároló tulajdonosának saját „Gépészeti séma” szerkesztőjéből származnak (a tulajdonos saját ikonjai, az ő kérésére és engedélyével kerültek ide, a tároló MIT licence alatt). Az ikonkódot MI ültette át a kártyába (`src/symbols/kit.js`); harmadik féltől származó rajz nincs benne.

## Rajzolási szabályok

- Egységes, lapos stílus: világos test, vékony sötét körvonal, az **aktív rész** (szivattyú háromszöge, szeleptest, láng, ventilátorlapát, tároló teste stb.) állapotszínnel. A rajzfüggvények a `src/symbols/kit.js`-ben vannak (helyi koordináta 0..w, 0..h, a vonalvastagság a mérettel arányos); a típusok a `heating.js` (1. készlet) és a `library.js` (2. készlet) fájlban, a (0, 0) középpont köré helyezve, így forgatás és tükrözés egyszerű. Az 1. készlet méretei és csatlakozási pontjai a konfiguráció része, nem változhatnak.
- Szín nincs beégetve a rajzba, csak CSS-változó (a `paint()` a `style` attribútumba teszi, mert a megjelenítési attribútum nem minden böngészőben fogad `var()`-t). Az aktív rész színe `var(--hd-act, <alapszín>)`: ha a szimbólumra szabály vagy alapértelmezett megjelenés (`look`) vonatkozik, az állapot színe (`currentColor`), különben a szimbólum saját alapszíne.
- Paletta (`src/render/styles.js`, `:host`): `--hd-ink` körvonal, `--hd-stub` csatlakozócsonk (középtónus, világos és sötét háttéren is látszik), `--hd-ink2` szöveg, `--hd-body` / `--hd-body2` test, `--hd-white`, és az alapszínek `--hd-k-*` (szürke, zöld, piros, kék, sárga, narancs, HMV, hűtöttvíz, tartály, türkiz, napkollektor, víz, kijelző). A test sötét témában is világos marad (a tulajdonos döntése, 2026-12-05); a HA témában átírható: `--hd-symbol-ink`, `--hd-symbol-stub`, `--hd-symbol-text`, `--hd-symbol-body`, `--hd-symbol-body2`, `--hd-symbol-white`.
- Forgó rész (ventilátorlapát): `class="hd-spin"` csoport, a (0, 0) körül rajzolva és a forgástengelybe tolva; jár/nyitva/fűt/hűt állapotban forog.
- Minden szimbólum megadja a **csatlakozási pontjait** (`ports`: név, x, y, irány), a szerkesztő ide illeszti a csöveket. Ha a pontok paramétertől függnek (`manifold`), a típus `portsFor(params)` függvényt is ad; elemhez mindig a `symbolPorts(type, params)` hívandó, nem a `def.ports`; ugyanígy `sizeFor(params)` és `symbolSize(type, params)` a mérethez.
- Állapotok: legalább `running`/`open`, `stopped`/`closed`, `fault`, `unavailable`; ahol értelmes, `manual`, `heating`, `cooling`, és folytonos érték (szelepállás 0–100 %).
- Az állapot ne csak színnel látszódjon: hiba = piros + felkiáltójel, nem elérhető = szaggatott körvonal + kérdőjel, kézi = kéz jel, jár = forgás/kitöltött jel.
- Animáció csak CSS-sel, `prefers-reduced-motion` és a kártya `options.animations` szerint kikapcsolható.
- Új szimbólum: rajz + nyilvántartás bejegyzés + HU/EN név a szótárban + teszt-fixture + sor ebben a táblázatban + kép a `docs/img/symbols/` mappában (M1-től).

## 1. készlet: hidraulikus fűtési rendszer (M1)

Ezek egy tipikus családi házas, hőszivattyú + gázkazán hibrid, radiátoros és padlófűtéses, zónaszelepes rendszer elemei.

| Típusnév | Magyar név | Állapotok / adat | Megjegyzés |
|---|---|---|---|
| `boiler_gas` | Gázkazán | running, stopped, heating, fault, unavailable | láng az állapot színében |
| `heat_pump_monoblock` | Hőszivattyú (monoblokk, kültéri) | running, stopped, heating, cooling, defrost, fault | ventilátor forog járáskor; fel/le nyíl (fűtés/hűtés) |
| `dhw_tank` | HMV-tároló | hőmérséklet felirat, fűtőpatron állapot | belső hőcserélő csatlakozással is |
| `electric_heater` | Elektromos fűtőpatron | running, stopped, fault | tárolóba helyezhető |
| `buffer_tank` | Puffertároló | felső/alsó hőmérséklet | 4 csatlakozás |
| `pump` | Keringtető szivattyú | running, stopped, fault, manual | háromszög az állapot színében |
| `valve_2way` | Kétutú szelep (kézi) | open, closed | |
| `valve_2way_motor` | Kétutú motoros (zóna)szelep | open, closed, 0–100 % | szelepmozgató „M”; állás sávval |
| `valve_3way_mix` | Háromutú keverőszelep | 0–100 % | A, B, AB a csatlakozási pontok neve |
| `valve_check` | Visszacsapó szelep | — | |
| `valve_bypass` | Túláramszelep / nyomáskülönbség-határoló | — | segédenergia nélküli |
| `expansion_vessel` | Tágulási tartály | — | |
| `radiator` | Radiátor | heating, idle | |
| `floor_heating` | Padlófűtési kör | heating, idle | kígyóvonal jel |
| `manifold` | Osztó-gyűjtő | — | 2–16 kör, elrendezés és főág-oldal a szerkesztőben állítható (`params`) |
| `thermostat` | Szobatermosztát | heating, idle, off; cél- és mért hőmérséklet | `climate` entitáshoz |
| `temp_sensor` | Hőmérséklet-érzékelő (merülő/csőre) | érték, fault | kis kör „T” jellel |
| `pressure_sensor` | Nyomásmérő | érték | |
| `flow_switch` | Áramláskapcsoló | on/off | |
| `pv_panel` | Napelem (jelzésszerű) | teljesítmény felirat | a napelemes előfűtés jelzésére |
| `controller` | Vezérlő doboz | online, fault, unavailable | bármely vezérlőhöz, felirattal |
| `bell` | Riasztás harang | nincs / aktív / nyugtázott | külön elemtípus (`bells`), nem a `symbols` listában |

Csővezeték-közegek (`pipes.medium`): `supply` (előremenő, piros), `return` (visszatérő, kék), `dhw` (HMV, narancs), `dhw_circ` (cirkuláció, szaggatott narancs), `cold` (hidegvíz, zöld), `gas` (sárga), `refrigerant` (hűtőközeg, lila), `air_supply`, `air_extract` (M4), `generic`. A színek felülírhatók.

## 2. készlet: légtechnika, hűtés, hőcserélők, szerelvények, mérők (a tulajdonos ikonjaiból)

A csatlakozási pontokat a [CONFIG.md](CONFIG.md) 12. pontja sorolja fel. Állapotszínes rész: ventilátor, zsalu, kalorifer, hővisszanyerő, VAV, anemosztát, klíma- és hűtőegységek, szelepek, motor, szervizkapcsoló. A `damper` és a `vav_box` alapból 0–100 % állást mutat.

| Típusnév | Magyar név | Méret |
|---|---|---|
| `fan` | Ventilátor | 60 × 60 |
| `fan_axial` | Axiálventilátor | 60 × 60 |
| `damper` | Zsalu | 30 × 80 |
| `filter` | Szűrő | 30 × 80 |
| `heating_coil` | Fűtő kalorifer | 40 × 80 |
| `cooling_coil` | Hűtő kalorifer | 40 × 80 |
| `heat_recovery_plate` | Keresztlemezes hővisszanyerő | 80 × 80 |
| `heat_recovery_wheel` | Forgódobos hővisszanyerő | 40 × 80 |
| `runaround_coil` | Vízkörös hővisszanyerő kalorifer | 40 × 80 |
| `runaround_system` | Vízkörös hővisszanyerő (2 kalorifer, szivattyú) | 40 × 140 |
| `humidifier` | Nedvesítő | 40 × 80 |
| `silencer` | Hangcsillapító | 40 × 80 |
| `vav_box` | VAV doboz | 60 × 40 |
| `air_diffuser` | Anemosztát | 40 × 30 |
| `ac_indoor` | Klíma beltéri egység (fali) | 80 × 30 |
| `ac_outdoor` | Klíma kültéri egység | 80 × 60 |
| `chiller` | Hűtőgép (folyadékhűtő) | 120 × 60 |
| `heat_pump_indoor` | Hőszivattyú beltéri egység | 50 × 80 |
| `plate_heat_exchanger` | Lemezes hőcserélő | 40 × 70 |
| `solar_collector` | Napkollektor | 80 × 50 |
| `cooling_tower` | Hűtőtorony | 60 × 80 |
| `dry_cooler` | Szárazhűtő / kondenzátor | 120 × 50 |
| `fan_coil` | Fan-coil | 80 × 40 |
| `chilled_water_tank` | Hűtöttvíz-tároló | 80 × 120 |
| `hydraulic_separator` | Hidraulikus váltó | 40 × 100 |
| `air_vent` | Automata légtelenítő | 20 × 30 |
| `valve_3way` | Háromutú szelep | 40 × 40 |
| `valve_balancing` | Beszabályozó szelep | 40 × 30 |
| `valve_thermostatic` | Termosztatikus szelep | 30 × 40 |
| `valve_safety` | Biztonsági szelep | 30 × 40 |
| `strainer` | Szennyfogó (Y-szűrő) | 40 × 40 |
| `heat_meter` | Hőmennyiségmérő | 50 × 36 |
| `water_meter` | Vízmérő / átfolyásmérő | 30 × 30 |
| `thermometer` | Hőmérő | 24 × 34 |
| `motor` | Motor | 24 × 24 |
| `dp_sensor` | Nyomáskülönbség-mérő (dP) | 50 × 40 |
| `service_switch` | Szervizkapcsoló | 24 × 24 |

A tulajdonos szerkesztőjének ezek az elemei nem lettek külön típusok: balra fújó ventilátor, balra és felfelé szállító szivattyú, vízszintes zsalu (`mirror` / `rotation`), függőleges kétjáratú szelep (`valve_2way` + `rotation`), szövegmezős érzékelő / kapcsoló, értékmező (a kártyán `labels`), AUTO / HAND jelzés (a kártyán a `manual` kéz jel).

## 3. készlet: légtechnika, hűtés, hőközpont, mérők (M4)

Saját rajz, a flat kit (`src/symbols/kit.js`) elemeivel, a `src/symbols/library3.js`-ben. Csatlakozási pontok: [CONFIG.md](CONFIG.md) 12. pont.

| Típusnév | Magyar név | Méret |
|---|---|---|
| `ahu_frame` | Légkezelő keret (szaggatott kontúr, a többi elem fölé rajzolva) | 200 × 90 |
| `fire_damper` | Tűzvédelmi csappantyú | 30 × 80 |
| `duct_temp_sensor` | Csatorna hőmérséklet-érzékelő | 24 × 34 |
| `duct_humidity_sensor` | Csatorna páratartalom-érzékelő | 24 × 34 |
| `duct_pressure_sensor` | Csatorna nyomásérzékelő | 24 × 34 |
| `compressor` | Kompresszor | 40 × 40 |
| `vrf_indoor` | VRF beltéri egység | 60 × 40 |
| `district_heating_station` | Távfűtési hőközpont | 100 × 80 |
| `water_softener` | Vízlágyító | 40 × 70 |
| `gas_meter` | Gázmérő | 40 × 36 |
| `electricity_meter` | Villanyóra | 34 × 34 |

A légkezelő keretet a rajzban előbb vegyük fel, mint a benne lévő elemeket (a későbbi elem van felül). A „szűrő szennyezettség-jelzéssel” a meglévő `filter` + `state_rules` (pl. dP-érzékelő `above`) kombinációjával oldható meg, külön típus nem készült.

## 4. készlet: DIN / EN ISO 14617 / DIN 1946 / VDI 3814 szabványos SCADA szimbólumok

Saját rajzú SVG szimbólumok a szabványos európai gépészeti folyamatábra-jelképek (DIN 2481, DIN EN ISO 14617, DIN 1946, VDI 3814 / DIN EN 62424) mintájára, a `src/symbols/library4.js` (`flat`) és a `src/symbols/modern.js` (`modern`) fájlokban. A `valve_4way`, `valve_butterfly` és `damper_motor` alapból 0–100 % állást mutat.

| Típusnév | Magyar név | Méret | Szabványi minta |
|---|---|---|---|
| `valve_4way` | Négyutú keverőszelep | 40 × 40 | EN ISO 14617-8 |
| `valve_ball` | Golyóscsap | 40 × 30 | EN ISO 14617-8 |
| `valve_butterfly` | Pillangószelep | 40 × 34 | EN ISO 14617-8 |
| `valve_solenoid` | Mágnesszelep | 40 × 50 | EN ISO 14617-8 |
| `valve_pressure_reducing` | Nyomáscsökkentő szelep | 40 × 44 | DIN 2481 / EN ISO 14617-8 |
| `dirt_separator` | Iszapleválasztó | 40 × 70 | DIN 2481 / EN ISO 14617-12 |
| `air_separator` | Mikrobuborék-leválasztó | 40 × 70 | DIN 2481 / EN ISO 14617-12 |
| `pump_double` | Ikerszivattyú | 60 × 40 | DIN 2481 / EN ISO 14617-9 |
| `shell_tube_hx` | Csőköteges hőcserélő | 90 × 44 | DIN 2481 / EN ISO 14617-11 |
| `boiler_solid` | Vegyes tüzelésű / pellet kazán | 80 × 80 | DIN 2481 / EN ISO 14617-11 |
| `damper_motor` | Motoros zsalu | 34 × 96 | DIN 1946 / EN ISO 14617-8 |
| `electric_duct_heater` | Elektromos légcsatorna-fűtő | 40 × 80 | DIN 1946 / EN ISO 14617-11 |
| `dehumidifier` | Párátlanító | 40 × 80 | DIN 1946 |
| `droplet_eliminator` | Cseppfogó | 36 × 80 | DIN 1946 |
| `mixing_box` | Keverőkamra | 70 × 70 | DIN 1946 |
| `co2_sensor` | CO₂ / levegőminőség-érzékelő | 24 × 34 | VDI 3814 / DIN EN 62424 |
| `humidity_sensor` | Páratartalom-érzékelő | 24 × 34 | VDI 3814 / DIN EN 62424 |
| `level_sensor` | Szintérzékelő | 24 × 38 | VDI 3814 / DIN EN 62424 |
| `flow_meter` | Térfogatáram-mérő | 40 × 34 | EN ISO 14617-5 / DIN EN 62424 |
| `frost_thermostat` | Fagyvédelmi termosztát | 30 × 36 | DIN 1946 / VDI 3814 |

## 5. készlet: családi házas kiegészítők (tulajdonosi kérés, 2026-12-09)

Saját rajz mindhárom stílusban (`flat`: `src/symbols/library4.js`, `modern`: `src/symbols/modern.js`, `illustrated`: `src/symbols/illustrated.js`). Csatlakozási pontok: [CONFIG.md](CONFIG.md) 12. pont.

| Típusnév | Magyar név | Méret | Állapotszínes rész |
|---|---|---|---|
| `fireplace_water` | Vízteres kandalló | 80 × 100 | láng (`heating`, `running`) |
| `water_tap` | Vízcsap (vételi hely) | 30 × 30 | szeleptest / fogantyú, csepp (`open`, `closed`) |

## 6. készlet: üzemmód-jelkocka (tulajdonosi kérés, 2026-12-23)

| Típusnév | Magyar név | Méret | Állapotszínes rész |
|---|---|---|---|
| `mode_tile` | Üzemmód-jelkocka | 40 × 40 | a kocka belseje az üzemmód színe; a jel (kéz + 0, kéz + I, A, óra, pajzs, ?) az üzemmódot szín nélkül is mutatja |

Az üzemmódok egyenként elhagyhatók: [CONFIG.md](CONFIG.md) 5.1. pont. Képek: `docs/img/mode-tile-{flat,modern,illustrated}-{light,dark}.png`.

## Szimbólumstílusok (`options.symbol_style`)

A kártya három beépített stílust támogat mind a 92 szimbólumra (a méretek, csatlakozási pontok és szabályok változatlanok maradnak):

- **`flat` (alapértelmezett):** klasszikus lapos műszaki séma (`src/symbols/kit.js`, `heating.js`, `library.js`, `library3.js`, `library4.js`).
- **`illustrated`:** illusztrált, finoman árnyalt rajz (`src/symbols/illustrated.js`) a tulajdonos által mintának adott gépészeti séma hangulatában (saját rajz, a mintából semmi nincs átmásolva): világos, lekerekített testek enyhe vetett árnyékkal és bal oldali fénnyel, kör alakú szivattyú „>” nyíllal, kerek „T”/„P”/„FS” érzékelőfej szárral, fém tárolóhenger tisztítónyílás-peremmel, pirosból lilán át kékbe váltó csőkígyó, falikazán és beltéri egység kijelzővel, kültéri egység forgó ventilátorlapáttal (`hd-spin`). Színátmenet helyett egymásra rakott áttetsző sávok (nincs `url()`, nincs `id`), minden szín CSS-változó (`--hd-i-*`, felülírható: `--hd-symbol-i-*`). Az állapotszín (`--hd-act`) az aktív részen (szivattyúnyíl, láng, lapát, szelepháromszög, zsalulap) és áttetsző tónusként a testen jelenik meg; állapot nélkül a tónus a testszínnel egyezik, ezért nem látszik. A testen kívüli vékony szárak a `--hd-stub` középtónusát kapják, hogy sötét témán is látsszanak. Galéria: `docs/img/symbols/gallery-illustrated-light.png`, `gallery-illustrated-dark.png`.
- **`modern`:** 2.5D rétegzett ipari HMI stílus (`src/symbols/modern.js`) — fémes hatású házak, karimás csőcsatlakozások, sötét süllyesztett kamrák, állapot-LED sávok, rétegzett tárolók és forgó szivattyú-járókerék (`hd-spin`). Kizárólag CSS-változókkal (`--hd-m-*`, felülírható: `--hd-symbol-m-*`) rajzol, `url()` és beégetett színek nélkül. Galéria: `docs/img/symbols/gallery-modern-light.png`, `gallery-modern-dark.png`.

A stílus a kártya `options.symbol_style` mezőjében vagy a szerkesztő (gyorspanel és rajzfelület Kártya beállításai) stílusváltójában állítható.

## Saját szimbólum import (M4)

Felhasználói SVG a `custom_symbols` konfigurációs kulccsal vagy a szerkesztő importálás gombjával kerül be (leírás és engedélylista: [CONFIG.md](CONFIG.md), „Saját SVG szimbólumok”). A megvalósítás (`src/symbols/custom.js`) nem használ DOM-ot: kis XML-olvasó fát épít, minden elemet és attribútumot az engedélylista szerint ellenőriz, és a jelölést csak az ellenőrzött értékekből írja újra, ezért a bemenet szövege sehol nem kerül változatlanul a DOM-ba. Tesztek: `test/unit/custom.test.mjs` (rosszindulatú minták, zajvizsgálat), `test_custom_symbols` a böngészős tesztben.
