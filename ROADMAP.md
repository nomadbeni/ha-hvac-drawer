# Ütemterv (roadmap)

Jelölés: `[ ]` nyitott, `[~]` folyamatban (ág neve mellette), `[x]` kész és ellenőrzött, `[?]` döntésre vár.

Minden mérföldkő végén **független ellenőrzés** ([`docs/REVIEW.md`](docs/REVIEW.md)), csak utána beolvasztás és kiadás. A feladatok sorrendje kötelező, ha nincs más jelölve; a mérföldkövön belül a sorrendtől el lehet térni, ha indokolt (WORKLOG-ba írd).

---

## M0 – Alapok és szabályok ✅

Cél: a tároló úgy álljon, hogy bármely ügynök beszélgetés nélkül el tudjon indulni.

- [x] Ügynökszabályok (`AGENTS.md`, `CLAUDE.md`)
- [x] Architektúra és sématerv (`docs/ARCHITECTURE.md`)
- [x] Szimbólumkönyvtár terve (`docs/SYMBOLS.md`)
- [x] Ellenőrzési rend (`docs/REVIEW.md`), munkanapló (`docs/WORKLOG.md`)
- [x] README (HU/EN), CONTRIBUTING, CHANGELOG, LICENSE (MIT), `hacs.json`
- [x] HACS validáló munkafolyamat (egyelőre csak kézi indítással, lásd M1)
- [x] GitHub beállítások: leírás, témák (topics), issues bekapcsolva (2026-12-05, tulajdonosi jóváhagyással)

## M1 – Megjelenítő kártya (v0.1.0) — `[x]` kiadva: v0.1.0 (2026-12-05)

Cél: YAML-ban leírt séma élőben megjelenik, a szimbólumok az entitások szerint változnak, kattintásra a HA standard művelete fut. HACS-ból telepíthető.

**Eszközök**
- [x] `tools/build.py`: `src/` → `dist/ha-hvac-drawer.js` (sorrendhelyes összefűzés, verziófejléc, `--check` mód: a dist naprakész-e)
- [x] `tools/check.py`: szabályellenőrzés (AGENTS.md „Kötelező ellenőrzés” 2. pont), nem nulla kilépési kód hibánál
- [x] `tools/test.py`: egységtesztek (`node` alatt a tiszta függvényekre) + Playwright próba a `test/harness.html` oldalon álhass-objektummal
- [x] `test/harness.html`: kártya betöltése HA nélkül, állapotváltás gombokkal, eseménynapló (`hass-action`, `hass-more-info`, `callService`)

**Kártya**
- [x] Váz: `hvac-drawer-card` elem, `setConfig`, `hass` setter, `getCardSize`, `getGridOptions`, `getStubConfig`, `window.customCards`
- [x] Konfiguráció-ellenőrzés és alapértékek, `schema: 1`, hibalista elemenként (a hibás elem kimarad, a többi kirajzolódik)
- [x] Szabálymotor (`rules.js`): `when` feltételek, `look` kiválasztás, alapértelmezett szabályok domain/`device_class` szerint — egységtesztekkel
- [x] SVG megjelenítés arányos méretezéssel, diff alapú frissítés (csak a változott entitás elemei)
- [x] Csővezetékek közegszínekkel, áramlás-animáció (`flow` entitás), animáció kikapcsolható
- [x] Feliratok: érték, mértékegység, kerekítés, HA szerinti számformátum
- [x] Szöveg elemek (`texts`)
- [x] Kattintás: `tap_action`, `hold_action`, `double_tap_action`, `confirmation` — a HA `hass-action` eseményével; a támogatott HA verzió ellenőrzése, tartalék
- [x] Billentyűzet és képernyőolvasó (role, tabindex, aria-label, Enter/Space)
- [x] HA téma színek, világos/sötét, `prefers-reduced-motion`
- [x] Nem elérhető entitás jelölése (szaggatott körvonal + „?”)
- [x] Kézi üzem jelzés (`manual` entitás → kéz jel)
- [x] HU/EN szótár

**Szimbólumok – 1. készlet** (lista: `docs/SYMBOLS.md`)
- [x] Hőtermelők: `boiler_gas`, `heat_pump_monoblock`, `electric_heater`, `pv_panel`
- [x] Tárolók: `dhw_tank`, `buffer_tank`, `expansion_vessel`
- [x] Szivattyú, szelepek: `pump`, `valve_2way`, `valve_2way_motor`, `valve_3way_mix`, `valve_check`, `valve_bypass`
- [x] Hőleadók: `radiator`, `floor_heating`, `manifold`
- [x] Mérés, szabályozás: `thermostat`, `temp_sensor`, `pressure_sensor`, `flow_switch`, `controller`
- [x] Szimbólum-galéria oldal (`test/gallery.html`) minden állapottal, képek a `docs/img/symbols/` mappába
- [x] Lapos szimbólumstílus a tulajdonos ikonjaiból + 2. szimbólumkészlet (37 típus, az M4-ből előrehozva, tulajdonosi kérésre)

**Dokumentáció és kiadás**
- [x] README: telepítés HACS-ból lépésenként, első kártya YAML példa, képernyőképek (kitalált adatokkal)
- [x] `docs/CONFIG.md`: teljes konfigurációs leírás példákkal (HU, EN összefoglaló)
- [x] Példa: „Hibrid fűtés” mintaséma (`examples/hybrid-heating.yaml`), kitalált entitásokkal
- [x] HACS validáció: indítás push/PR-re is, zöld (PR #1)
- [x] Független ellenőrzés → `docs/reviews/0.1.0-2026-12-05.md` (GLM), `-2.md` (Gemini, teljes kód), `-3.md` (Gemini, utóellenőrzés: elfogadva)
- [x] Kiadás v0.1.0 (tulajdonosi jóváhagyás után; GitHub Release `v0.1.0`, 2026-12-05)

## M2 – Riasztáskezelés (v0.2.0) — `[x]` kiadva: v0.2.0 (2026-12-05)

- [x] `bells` elem: nincs / aktív / nyugtázott állapot, szám jelvény
- [x] Hibafeltétel: alapértelmezés (`device_class` problem, safety, smoke, gas, moisture `on`), `alarm_when`, opcionálisan `unavailable` (`alarm_unavailable`)
- [x] Szimbólum saját riasztás jelzése (`alarm` kulcs): piros + felkiáltójel
- [x] Villogás (kikapcsolható: `options.alarm_blink`, `prefers-reduced-motion`)
- [x] Aktív riasztások listája a kártyán belül (`action: alarm-list`), listaelem → `more-info`
- [x] Összesítő harang a kártya fejlécében (opcionális: `options.alarm_summary`)
- [x] Nyugtázás böngésző-munkamenetre (`sessionStorage`, előfordulásonként)
- [x] Tartós nyugtázás és riasztásnapló: tulajdonosi döntés (2026-12-05): a v0.2.0-ban marad a böngészőlapos nyugtázás, tartós nyugtázás és saját napló nincs (a HA logbook rögzíti az állapotváltásokat). Később újra felvehető (Ötletek).
- [x] Független ellenőrzés → `docs/reviews/0.2.0-2026-12-05.md` (Gemini: elfogadva megjegyzésekkel), `-2.md` (Gemini, utóellenőrzés: elfogadva)
- [x] Kiadás v0.2.0 (tulajdonosi jóváhagyás után; GitHub Release `v0.2.0`, 2026-12-05)

## M3 – Grafikus szerkesztő (v0.3.0) — `[x]` kiadva: v0.3.0 (2026-12-05)

- [x] Szerkesztő a kártya szerkesztőablakában (`getConfigElement`) + teljes képernyős rajzfelület (natív modális `<dialog>`)
- [x] Szimbólumpaletta kategóriákkal, keresővel, húzással (és kattintással)
- [x] Mozgatás, forgatás (90°), tükrözés, méretezés, törlés, többes kijelölés, másolás/beillesztés (+ kettőzés, kivágás, kijelölő keret)
- [x] Csőrajzolás derékszögű vonalakkal, rácsra illesztés, csatlakozási pontokra illesztés (+ töréspontok szerkesztése, a csővégek követik a mozgatott szimbólumot)
- [x] Tulajdonságpanel: entitás választó, műveletek, állapotszabályok szerkesztése — eltérés: `ha-entity-picker` helyett saját mező `datalist` javaslatokkal (ok: ARCHITECTURE döntési napló; tulajdonosi döntés 2026-12-05: így marad)
- [x] Visszavonás / újra (100 lépés)
- [x] Export / import JSON és YAML (ellenőrzéssel, 512 KiB méretkorláttal, horgony/alias/tag tiltva)
- [x] Érintéses használat (tablet), billentyűparancsok gépen — érintés csak böngésző-emulációval tesztelve, valós tableten még nem
- [ ] Valós Home Assistant példányban kipróbálni (kártyaablak, `config-changed`, mentés, Companion app) — tulajdonos
- [x] Független ellenőrzés → `docs/reviews/0.3.0-2026-12-05.md` (Gemini: elfogadva megjegyzésekkel), `-2.md` (Gemini, utóellenőrzés: elfogadva)
- [x] Kiadás v0.3.0 (tulajdonosi jóváhagyás után; GitHub Release `v0.3.0`, 2026-12-05)

## M4 – Ikonkészlet bővítés (v0.4.0) — `[x]` kiadva: v0.4.0 (2026-12-05)

- [x] Légtechnika készlet: légkezelő keret, tűzvédelmi csappantyú, csatorna hőmérséklet-, páratartalom- és nyomásérzékelő (3. készlet); a „szűrő szennyezettség-jelzéssel” a `filter` + `state_rules` kombinációja, külön típus nélkül
- [x] Hűtés készlet: kompresszor, VRF beltéri egység (a hűtőgép, hűtőtorony, szárazhűtő, fan-coil, klímaegységek korábban készültek)
- [x] Egyéb: távfűtési hőközpont, vízlágyító, gázmérő, villanyóra (a napkollektor, hő- és vízmérő, szennyfogó korábban készültek)
- [x] Saját SVG szimbólum import engedélylistás tisztítással (`custom_symbols`, szerkesztő gomb) + biztonsági tesztek (rosszindulatú SVG minták, zajvizsgálat)
- [x] Független ellenőrzés → `docs/reviews/0.4.0-2026-12-05.md` (GPT-6: elfogadva megjegyzésekkel), utóellenőrzés PR #12 (`9bbbfff`: H1–H3 javítva, blokkoló hiba nincs)
- [x] Kiadás v0.4.0 (tulajdonosi jóváhagyás után; GitHub Release `v0.4.0`, 2026-12-05)

## M5 – Tessera kijelzők (v0.5.0) — `[x]` kiadva: v0.5.0 (2026-12-05)

Háttér és lehetőségek: `docs/ARCHITECTURE.md` 7. pont, formátum: `docs/TESSERA.md`.

- [x] Út kiválasztása — tulajdonosi döntés (2026-12-05): **natív LVGL Tessera Plugin (kompakt séma, ≤ 1280 B, külön tárolóban) + export a `ha-hvac-drawer` szerkesztőből**
- [x] Tessera aktuális képességeinek újraellenőrzése (Plugin API `0.31`, `MaxGramser/tessera-plugins`, `kind: entity` opciók, `OPTIONS_BYTES = 1280`, natív LVGL rajzolás, `tessera::action`, teljes képernyős `Card`)
- [x] `ha-hvac-drawer` oldali megvalósítás: tiszta kompakt exportáló (`src/editor/tessera.js`, `hvac-tessera-v1`, 0–100 koordináták, `e1`–`e12` kiosztás, 1280 B bájtkorlát-mérés és automatikus ritkítás), szerkesztő Import/Export → Tessera nézet, `docs/TESSERA.md`, egység- és böngészős tesztek
- [x] Külön tárolóban a C++/LVGL Tessera plugin (`nomadbeni/tessera-hvac-drawer`, MIT, Plugin API `0.31`) elkészítése a `docs/TESSERA.md` specifikáció alapján, C++17 séma-egységtesztekkel és CI-vel
- [ ] Próba legalább egy valós Tessera kijelzőn (tulajdonos végzi, eredmény a WORKLOG-ba)
- [x] Független ellenőrzés (PR #14 review + utóellenőrzés, minden P1/P2 javítva), kiadás v0.5.0 (tulajdonosi jóváhagyással, GitHub Release `v0.5.0`, 2026-12-05)

## M6 – 1.0 (stabil) — `[x]` kiadva: v1.0.0 (2026-12-05)

- [x] Teljesítménymérés 100+ elemmel falitableten
- [x] Akadálymentességi átnézés
- [x] Séma rögzítése, migrációs tesztek
- [x] Teljes HU/EN dokumentáció, GYIK
- [x] Beküldés a HACS alapértelmezett tárolói közé — **tulajdonosi döntés (2026-12-05): nem kerül beküldésre**, marad HACS egyéni tárolóként (custom repository) telepíthető
- [x] Független ellenőrzés (`docs/reviews/1.0.0-2026-12-05-gpt6.md`, `1.0.0-2026-12-05-gpt6-modern.md` + Mistral áttekintés, minden találat javítva), kiadás v1.0.0 (tulajdonosi jóváhagyással, GitHub Release `v1.0.0`, 2026-12-05)

---

## Kiegészítések 1.x alatt

- [x] Illusztrált szimbólumstílus (`options.symbol_style: "illustrated"`) mind a 89 szimbólumra, a tulajdonos mintaképe alapján (tulajdonosi kérés, 2026-12-09; PR #31, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-09-pr31.md`, elfogadva)
- [x] Vízteres kandalló (`fireplace_water`) és vízcsap (`water_tap`) szimbólum mindhárom stílusban (tulajdonosi döntés, 2026-12-09; PR #32, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-09-pr32.md`, elfogadva)
- [x] Kiadás v1.4.0 (tulajdonosi jóváhagyással, GitHub Release `v1.4.0`, 2026-12-09)
- [x] Kiadás v1.4.1 (tulajdonosi jóváhagyással, GitHub Release `v1.4.1`, 2026-12-15 — nagyobb kis szimbólumok illusztrált stílusban, napelem állapotszín, `modern` galériaképek)
- [x] Sablon-sémák a szerkesztőben, nagy testű szimbólumok állapotjelzésének erősítése, galériaképek optimalizálása (PR #35, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-15-pr35.md`, elfogadva megjegyzésekkel, P3-1..P3-5 javítva)
- [x] Kiadás v1.5.0 (tulajdonosi jóváhagyással, GitHub Release `v1.5.0`, 2026-12-15)
- [x] Tessera: `hvac-tessera-v3` export (szimbólumonkénti méret, 18 entitás, jelmagyarázat-csövek kihagyása) a kísérő plugin 0.4.0-hoz (PR #37, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-18-pr37.md`, elfogadva megjegyzésekkel, P2-1 és P3-2 javítva)
- [x] Kiadás v1.6.0 (tulajdonosi jóváhagyással, GitHub Release `v1.6.0`, 2026-12-18)
- [x] Üzemmód-jelkocka (`mode_tile`) kihagyható üzemmódokkal, mindhárom stílusban (tulajdonosi kérés, 2026-12-23; PR #76, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-23-mode-tile-2.md`, elfogadva)
- [x] Kiadás v1.9.0 (tulajdonosi jóváhagyással, GitHub Release `v1.9.0`, 2026-12-23)
- [x] Osztó-gyűjtő leágazásszáma a szerkesztőben, a csatlakozási pontok javításával (tulajdonosi kérés, 2026-12-24; PR #78, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-24-pr78.md`, elfogadva megjegyzésekkel, M-1 javítva)
- [x] Kiadás v1.10.0 (tulajdonosi jóváhagyással, GitHub Release `v1.10.0`, 2026-12-24)
- [x] Osztó-gyűjtő új elrendezése: ágak egy irányba, 16 kör, választható főág-oldal (tulajdonosi kérés, 2026-12-24; PR #79, független ellenőrzés: `docs/reviews/kiadatlan-2026-12-24-pr79.md`, elfogadva)
- [x] Kiadás v1.11.0 (tulajdonosi jóváhagyással, GitHub Release `v1.11.0`, 2026-12-24)
- [ ] Kiadás v1.11.1: a 2026-12-31-i hibajavítások; előbb próbakiadás (`v1.11.1-beta.1`), a végleges a tulajdonos próbája után
- [ ] Küldés a kijelzőre: kész háttérkép (sötét és világos) + élő elemek a HVAC Drawer integráción át (`docs/DISPLAY.md`)
  - [x] Kártyaoldal megírva: közös tesztvektorok, elrendezés, képkészítés, szerkesztőpanel, HU/EN szövegek, tesztek
  - [x] Első független ellenőrzés: visszaküldve (`docs/reviews/kiadatlan-2026-12-20-kijelzo-kuldes.md`); a P2-1..P2-4 és a P3-1..P3-5 hiba javítva, tesztekkel
  - [ ] Próba a valódi integrációval és egy valódi kijelzővel (eddig csak utánzott `hass` objektummal futott)
  - [x] A javítások újbóli független ellenőrzése (PR #44, #45 utóellenőrzése: `docs/reviews/kiadatlan-2026-12-21-pr44-45.md`, elfogadva megjegyzésekkel; a megjegyzések javítva: PR #47)
  - [ ] Kiadás (tulajdonosi jóváhagyással)

## Tervezett (terv: `docs/plans/2026-12-21-trend-es-fmt3.md`)

- [x] Félbehagyott ágak rendezése mindhárom tárolóban (tulajdonosi jóváhagyással, 2026-12-21; részletek a WORKLOG-ban)
- [~] Trend mini-grafikon felirat mellett, HA előzményekből (`labels[].sparkline`, ág: `m7-trend`)
- [ ] Közös formátum 3 (#42): elemnév a megerősítésben, trendjel, riasztáslista — előbb szerződés-javaslat és tulajdonosi jóváhagyás

## Ötletek (nem ütemezett)

- Tartós, eszközök között közös riasztás-nyugtázás (pl. helper entitással)

## Elvetve

- Több oldal / navigáció sémák között egy kártyán belül (tulajdonosi döntés, 2026-12-21)
- Német nyelv (tulajdonosi döntés, 2026-12-21)
- Tessera kompakt séma v2 (#25): a kijelzőre küldés (`docs/DISPLAY.md`) váltja ki (tulajdonosi döntés, 2026-12-21)
