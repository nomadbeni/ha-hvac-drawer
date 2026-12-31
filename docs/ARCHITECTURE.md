# Architektúra és döntések

Ez a dokumentum a tervezési döntéseket és a konfigurációs séma tervét rögzíti. Ha egy döntés változik, ne töröld a régit: írd mellé, mikor és miért változott (döntési napló a fájl végén).

> Állapot: **rögzített (M6 / 1.0, `schema: 1`)**. A 1.x verziókban a `schema: 1` konfigurációs séma visszafelé kompatibilis; jövőbeli törő változás csak új sémaverzióval és `migrateConfig()` migrációs lépéssel vezethető be (`CFG_MIGRATIONS`).

## 1. Cél és határok

| Benne van | Nincs benne (legalábbis 1.0-ig) |
|---|---|
| Gépészeti folyamatábra rajzolása és élő megjelenítése egy Lovelace kártyában | Szabályozás, logika, ütemezés (ez a HA automatizmusainak és a vezérlőknek a dolga) |
| Entitás kötése szimbólumhoz, feliratokhoz, csővezetékhez | Saját adattárolás, trend, eseménynapló (erre ott a HA előzmények és logbook) |
| Állapotfüggő megjelenés szabályokkal | Jinja sablon kiértékelése a böngészőben |
| Kattintás: standard HA műveletek (toggle, more-info, call-service, navigate) | Saját felugró kezelőablakok |
| Riasztás harang, aktív riasztások listája | Riasztás nyugtázásának szerveroldali tárolása (M2-ben döntés) |
| Grafikus szerkesztő a kártyán belül | Több felhasználós egyidejű szerkesztés |
| Tessera kijelzős megjelenítés (M5, döntés után) | Natív mobilalkalmazás |

## 2. Csomag és HACS

- HACS kategória: **Dashboard (plugin)**. Egy tároló = egy HACS kategória, ezért ha a Tessera-támogatáshoz szerveroldali integráció kell, az **külön tárolóba** kerül (lásd 7. pont).
- A HACS a `dist/` mappából tölti le a tároló nevével egyező fájlt: `dist/ha-hvac-drawer.js`. Ha van GitHub Release, a legutóbbi kiadásból.
- `hacs.json`: `name`, `filename`, `render_readme`, `homeassistant` (legkisebb támogatott HA verzió).
- A HACS-hoz kell: nyilvános tároló, leírás, témák (topics), bekapcsolt issues, legalább egy valódi GitHub Release, OSI-licenc (MIT), zöld HACS validáció, képek a README-ben.
- Lovelace erőforrásként a HACS automatikusan regisztrálja (`/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js`, `type: module`).

## 3. Felépítés

```
src/
  main.js            belépési pont, customElements.define, window.customCards bejegyzés
  card.js            <hvac-drawer-card>: setConfig, hass setter, getCardSize, getGridOptions
  config.js          séma ellenőrzés, alapértékek, migráció (schema verzió)
  version.js         a verziószám
  util.js            tiszta segédfüggvények (biztonságos másolat, entitásazonosító, számok)
  rules.js           tiszta függvények: állapot → megjelenés (stílus, érték)
  format.js          tiszta függvények: szám- és feliratformázás (hass.formatEntityState, ha van)
  alarms.js          tiszta függvények: riasztási feltétel, harang állapot, nyugtázás-token (M2)
  sparkline.js       tiszta függvények: előzménylista → pontok, ritkítás, SVG vonal/kitöltés (trend mini-grafikon)
  spark_store.js     tiszta modul: trend gyorsítótár, lekéréstervezés, válaszfeldolgozás, élő pontok
  render/
    svg.js           SVG felépítés (csövek, szimbólumok, feliratok, harangok), elemek frissítése diff alapon
    styles.js        a kártya stíluslapja (téma-változók, animációk)
    alarm_ui.js      nyugtázás tárolása (sessionStorage), összesítő harang, riasztáslista (M2;
                     a harang SVG rajza az svg.js-ben van)
  display/           küldés a kijelzőre (docs/DISPLAY.md)
    wire.js          tiszta függvények: az élő elemek szövege és állapota, csomagolás (d, v, s)
    compile.js       tiszta függvények: rajz + célméret → élő elemek, érinthető területek, képleírás, figyelmeztetések
    forecast.js      tiszta függvények: küldés előtti értékdoboz-előrejelzés és eltérés az elküldött rajztól (#41)
    picture.js       a két háttérkép (SVG → canvas → PNG) és az előnézet élő rétege
  symbols/
    index.js         szimbólum-nyilvántartás (type → rajz, csatlakozási pontok, állapotok)
    kit.js           a lapos stílus rajzoló eszközei
    heating.js       1. készlet (lásd docs/SYMBOLS.md)
    library.js       2. készlet (légtechnika, hűtés, hőcserélők, szerelvények, mérők)
    library3.js      3. készlet
    library4.js      4. készlet
    modern.js        „modern” rajzstílus
    illustrated.js   „illusztrált” rajzstílus
    custom.js        saját SVG szimbólumok engedélylistás tisztítása (M4)
  actions.js         tap/hold/double_tap → hass-action esemény, tartalék: saját kezelés
  editor/            M3: grafikus szerkesztő
    model.js         tiszta függvények: munkapéldány, műveletek, illesztés, csőútvonal, előzmények, paletta
    yaml.js          tiszta függvények: korlátozott YAML-olvasó, YAML/JSON kiírás, import ellenőrzéssel
    tessera.js       tiszta függvények: Tessera kompakt séma export (`hvac-tessera-v3`: ≤ 64 karakteres darabok, 1280 B korlát, e1–e18, szimbólumonkénti méret; a `v2` és a `v1` csak értelmezés) (M5)
    send.js          „Küldés a kijelzőre” panel (`hass.callWS`, csak kattintásra küld)
    styles.js        a szerkesztő stíluslapja
    props.js         tulajdonságpanel (createElement / textContent)
    studio.js        teljes képernyős rajzfelület (<dialog>, mutató- és billentyűkezelés)
    editor.js        <hvac-drawer-card-editor> (getConfigElement, config-changed)
  i18n.js            HU/EN szótár
tools/
  build.py           src → dist/ha-hvac-drawer.js (összefűzés, verziófejléc)
  display_vectors.mjs  a kijelző közös tesztvektorai a kártya saját kódjából (`--check`: naprakész-e)
  check.py           szabályellenőrzés
  test.py            tesztfuttató (egység + Playwright)
test/
  harness.html       álhass-objektummal futó próbaoldal
  fixtures/          kitalált példa-konfigurációk
dist/
  ha-hvac-drawer.js  a kiadott fájl (generált)
```

Miért nincs npm és Lit: a kártya így egyetlen, függőség nélküli fájl, amit bárki átnézhet; a build egy rövid Python szkript. Ha a szerkesztő (M3) bonyolultsága miatt mégis kellene keretrendszer, az tulajdonosi döntés.

## 4. Konfigurációs séma (`schema: 1` — rögzített)

A rajz a kártya konfigurációjában él. Koordináták a kártya saját rajzlapján (`canvas.width` × `canvas.height` egység), a kártya arányosan méretez.

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Kazánkör                     # opcionális
canvas:
  width: 1200
  height: 700
  grid: 10                          # szerkesztői rács (M3)
  background: none                  # none | card | <téma szín>
options:
  animations: true                  # forgó szivattyú, áramló közeg
  show_unavailable: true            # nem elérhető entitás jelölése
  alarm_blink: true

pipes:
  - id: p1
    medium: supply                  # supply | return | dhw | dhw_circ | cold | gas | refrigerant | air_supply | air_extract | generic
    points: [[100, 200], [400, 200], [400, 350]]
    width: 6
    flow: binary_sensor.kazan_kor1_aramlas   # opcionális: áramlás animáció, ha "on"

symbols:
  - id: s1
    type: pump                      # a SYMBOLS.md szerinti típusnév
    x: 400
    y: 200
    rotation: 0                     # 0 | 90 | 180 | 270 (M3-tól tetszőleges)
    scale: 1
    mirror: false
    entity: switch.kazan_kor1_szivattyu
    name: K1 szivattyú              # aria-label és lista felirat; alap: friendly_name
    tap_action: { action: toggle, confirmation: true }
    hold_action: { action: more-info }
    state_rules:                    # sorrendben az első egyező szabály nyer
      - when: { state: "on" }
        look: running
      - when: { state: "off" }
        look: stopped
    alarm:                          # opcionális: a szimbólum maga is jelzi a hibát
      entity: binary_sensor.kazan_kor1_szivattyu_hiba
    manual:                         # opcionális: kézi üzem jelzés (kéz jel)
      entity: binary_sensor.kazan_kor1_kezi

  - id: s2
    type: valve_2way_motor
    x: 520
    y: 200
    entity: sensor.kor1_szelep_allas
    position: { attribute: null, min: 0, max: 100 }   # szelepállás kitöltés %-ban
  - id: s3
    type: mode_tile                 # üzemmód-jelkocka
    x: 600
    y: 200
    entity: sensor.szivattyu_uzemmod
    modes: { manual_off: "0", manual_on: "1", auto: "2" }   # a hiányzó üzemmód az eszközön nincs

labels:
  - id: l1
    x: 430
    y: 170
    entity: sensor.kazan_elore_homerseklet
    attribute: null
    precision: 1
    prefix: ""
    suffix: null                    # null: az entitás mértékegysége
    state_rules:
      - when: { above: 80 }
        look: warning
    sparkline: true                 # opcionális: trend mini-grafikon (vagy { hours, width, height, position, color })

bells:
  - id: b1
    x: 1150
    y: 30
    name: Kazánkör riasztás
    entities:
      - binary_sensor.kazan_hiba
      - binary_sensor.kazan_kor1_szivattyu_hiba
    # alapértelmezett hibafeltétel lásd 5. pont; elemenként felülírható:
    alarm_when: [{ state: "on" }]
    tap_action: { action: alarm-list }   # saját: aktív riasztások listája

texts:
  - id: t1
    x: 100
    y: 40
    text: Kazánkör
    size: 18
```

### Feltételek (`when`)

Tiszta, sablon nélküli feltételek, kódfuttatás nincs:

| Kulcs | Jelentés |
|---|---|
| `state: "on"` / `state: ["heat", "auto"]` | állapot egyezés (lista: bármelyik) |
| `state_not: …` | nem egyezik |
| `above: 80`, `below: 5` | numerikus összehasonlítás (nem szám → nem egyezik) |
| `attribute: hvac_action` | a feltétel az attribútumra vonatkozik; logikai érték a `true`/`on`, illetve a `false`/`off` néven is egyezik |
| `entity: …` | a feltétel másik entitásra vonatkozik |
| `unavailable: true` | `unavailable` vagy `unknown` |

### Megjelenések (`look`)

Közös, szimbólumtól független nevek, a szimbólum dönti el, hogyan jeleníti meg:

`running` (jár), `stopped` (áll), `fault` (hiba), `warning` (figyelmeztetés), `manual` (kézi), `unavailable` (nem elérhető), `open`, `closed`, `heating`, `cooling`, `idle`, `off`.

Ha nincs `state_rules`, a kártya **alapértelmezett szabályokat** ad a domain és a `device_class` szerint (pl. `switch`/`binary_sensor` `on` → `running`, `climate.hvac_action: heating` → `heating`, `unavailable` → `unavailable`).

## 5. Riasztáskezelés (M2)

- Egy entitás **hibában van**, ha (alapértelmezés, felülírható):
  - `binary_sensor` `device_class: problem | safety | smoke | gas | moisture | heat` és állapota `on`, vagy
  - a megadott `alarm_when` feltétel teljesül, vagy
  - (beállítható) `unavailable`.
- Harang állapotok: nincs riasztás (halvány, áthúzás nélkül), aktív (piros, szám jelvény, villog, ha engedélyezett), nyugtázott (piros, nem villog).
- Kattintás alapértelmezés szerint az aktív riasztások listáját nyitja (a kártyán belüli egyszerű lista, nem külön ablakrendszer); a listaelemre kattintva a standard `more-info`.
- Nyugtázás: első körben csak böngészőben, munkamenetre. Tartós nyugtázás (pl. `input_boolean` vagy saját helper) M2 döntési pont volt; döntés (2026-12-05): a v0.2.0-ban nincs, marad a böngészőlapos nyugtázás.
- Megvalósítás (M2, 2026-12-05): az `alarm_when` **helyettesíti** az alapfeltételt (nem „vagy” kapcsolat), mert így egy `binary_sensor` riasztási iránya (pl. `connectivity` `off`) egyértelműen megadható. A nyugtázás `sessionStorage`-ban, előfordulásonként (állapot + `last_changed`), az egy lapon lévő kártyák közös ablakeseménnyel (`hvac-drawer-ack-changed`) szinkronizálnak. A villogást az `options.alarm_blink` és a `prefers-reduced-motion` szabályozza, az `options.animations` nem. Részletek: `docs/CONFIG.md` 15. pont.
- Összesítő: a kártya fejlécében opcionálisan egy közös harang az összes riasztással.

## 6. Kattintás és HA-integráció

- A kártya a standard Lovelace műveletformátumot használja (`tap_action`, `hold_action`, `double_tap_action`, `action: toggle | more-info | call-service / perform-action | navigate | url | none`, `confirmation`).
- Végrehajtás: a HA frontend `hass-action` eseményével (a beépített kártyák is ezt használják), hogy a viselkedés megegyezzen egy natív entitás-kártyáéval. Az M1 során ellenőrizni kell a támogatott HA verziót; tartalék: `hass-more-info` esemény és `hass.callService`.
- `getConfigElement` → grafikus szerkesztő (M3, v0.3.0): `<hvac-drawer-card-editor>`, a teljes képernyős rajzfelület natív modális `<dialog>`-ban; a YAML kódszerkesztő mellette megmarad.
- `getStubConfig` → kis példa-rajz kitalált entitásokkal.
- `window.customCards` bejegyzés, hogy a kártyaválasztóban megjelenjen.
- Szekciós (grid) nézet: `getGridOptions` támogatás.

## 7. Tessera kijelzők (M5) — nyitott kérdés

Kutatás eredménye (2026-12, a megvalósítás előtt újra ellenőrizni kell):

- A Tessera egy HA alkalmazás (Screen Manager) + ESPHome/LVGL firmware ESP32 érintőkijelzőkre. A kijelzőn **natív LVGL csempék** futnak, nem böngésző, ezért a Lovelace kártya ott közvetlenül nem jeleníthető meg.
- Az elrendezés **rács alapú** (táblamérettől függően pl. 2×3 … 5×5 cella), szabad x/y elhelyezés nincs.
- Van **kamera csempe**, amely HA kamera-entitás képét mutatja (a kisebb, PSRAM nélküli táblák ezt nem támogatják).
- A Tessera licence AGPL-3.0: kódot nem veszünk át belőle.

Lehetséges utak, a tulajdonos dönt:

| Út | Lényeg | Előny | Hátrány |
|---|---|---|---|
| A. Kép-entitás | Külön HA integráció (külön tároló) a rajzot élő képként (`camera`/`image` entitás) adja ki; Tessera kamera csempe teljes oldalon | A teljes séma látszik | Szerveroldali SVG→PNG renderelés kell; kattintás a képen nem entitásonkénti; csak PSRAM-os táblákon |
| B. Tessera oldal export | A rajz kötött entitásaiból Tessera-oldal (csempék) készül, + riasztás csempe | Natív, gyors, érinthető | A séma képe elvész, csak az elemek listája marad |
| C. A + B | Felső kép csempe a sémával, alatta kezelőcsempék | Látszik és kezelhető | Két rész karbantartása |
| D. Tessera-fejlesztés | Javaslat a Tessera projektnek egy „kép + kattintható pontok” csempére | Legjobb élmény | Nem rajtunk múlik |

Javasolt sorrend: B (gyors, natív), utána A, ha a kép-renderelés megoldható. Döntésig M5 nem indul.

**Frissítés és tulajdonosi döntés (2026-12-05):** a Tessera újraellenőrzése során kiderült, hogy a Tessera már teljes **Plugin rendszerrel** rendelkezik (`MaxGramser/tessera-plugins`, Plugin API `0.31`, a `0.4.87` óta minden alkalmazásban aktív), amely saját GitHub tárolóból telepíthető natív C++/LVGL csempéket és teljes képernyős kártyákat tesz lehetővé több `kind: entity` opcióval és `tessera::action(...)` vezérléssel, **1280 bájt** `OPTIONS_BYTES` korláttal. A tulajdonos a **natív LVGL Tessera Plugin (külön tárolóban) + kompakt séma export a `ha-hvac-drawer` szerkesztőből** megoldást választotta (`docs/TESSERA.md`, `hvac-tessera-v1`).

**Második út (2026-12-20): Küldés a kijelzőre.** Az egyszerűsített jelekkel rajzolt séma a valódi kijelzőn kevésbé olvasható, mint a kártya. A kártya ezért kész háttérképet ad (a saját szimbólumaival, a böngészőben rajzolva), a külön tárolóban lévő HVAC Drawer integráció tárolja és az élő elemek szövegét és állapotát számolja, a Tessera plugin pedig csak kiteszi őket. A közös szerződés a `docs/DISPLAY.md`, a közös tesztvektor a `test/fixtures/display-vectors.json`. A kompakt séma régebbi módszerként megmarad.

## 8. Biztonsági modell

- A kártya a bejelentkezett felhasználó jogaival fut; nem kér több jogot, nem hív szolgáltatást magától.
- Hálózat: csak a `hass` objektumon át. Külső kérés nincs (betűtípus, ikon, kép sem).
- Konfigurációs szöveg mindig `textContent`; SVG attribútumba csak ellenőrzött szám vagy engedélylistás érték kerül.
- `url` művelet csak `http(s):` sémával; `javascript:` tiltva.

## 9. Böngészők, eszközök

- Amit a HA frontend támogat (aktuális Chrome/Edge/Firefox/Safari, HA Companion app).
- Falitablet (régebbi Android WebView, Fully Kiosk): új JS/CSS funkció (`:has()`, CSS nesting, `structuredClone`, `Array.prototype.at`) csak tartalékkal.
- Célméretek a tesztben: 390 px (telefon), 768 px (falitablet), 1366 px (laptop).
- Teljesítménymérés (M6, 142 elem: 40 cső, 50 szimbólum, 36 felirat, 10 szöveg, 6 harang; 768×1024 px, 4× CPU lassítás Chromiumban): kezdeti felépítés ~116 ms, nem érintett entitások frissítése ~0,57 ms (0 újrarajzolás), 60 db 1 mp-es frissítés (5 entitás/tick + periodikus riasztás) átlag ~0,48 ms, p95 ~1,5 ms, max ~3,2 ms (60 fps kereten belül).

## Döntési napló

| Dátum | Döntés | Ok |
|---|---|---|
| 2026-12-05 | HACS Dashboard (plugin) kategória, egy JS fájl | Egyszerű telepítés, a kérés kártyát ír le |
| 2026-12-05 | Vanília Web Components, npm futásidejű függőség nélkül, Python build | Átnézhető, függőség- és licenckockázat nélkül |
| 2026-12-05 | Kattintás a standard Lovelace műveletekkel | A kérés szerint ugyanúgy viselkedjen, mint egy HA entitás |
| 2026-12-05 | A rajz a kártya konfigurációjában tárolódik | Mentés, mentésvisszaállítás és másolás a dashboarddal együtt |
| 2026-12-05 | Tessera: döntésre vár (7. pont) | A Tessera nem böngészőt futtat |
| 2026-12-05 | M2 az M3 előtt (tulajdonosi döntés) | A ROADMAP sorrendje marad |
| 2026-12-05 | `alarm_when` helyettesíti az alapértelmezett riasztási feltételt | Egyértelmű, előre látható viselkedés; a „vagy” kapcsolatot nem lehetne kikapcsolni |
| 2026-12-05 | Nyugtázás: `sessionStorage`, előfordulásonként; `alarm-list` a kártya saját művelete | Nincs szerveroldali tárolás és szolgáltatáshívás; a tartós nyugtázás tulajdonosi döntés |
| 2026-12-05 | Tartós nyugtázás és riasztásnapló nincs a v0.2.0-ban (tulajdonosi döntés) | Nem kell helper entitás és szolgáltatáshívás; a HA logbook rögzíti az állapotváltásokat |
| 2026-12-05 | M3: a szerkesztő a felhasználó nyers konfigurációjának másolatán dolgozik, nem a normalizált változaton | A nem ismert és a panelen nem kezelt kulcsok (pl. `alarm_when`, `params`) megmaradnak; a megjelenítéshez a kártya saját `normalizeConfig` / `svgBuildScene` útja fut |
| 2026-12-05 | M3: teljes képernyő natív modális `<dialog>`-gal (`showModal`), tartalék: rögzített réteg | A HA kártyaablaka fölé kerül (top layer), ős-transzformáció nem korlátozza |
| 2026-12-05 | M3: entitásválasztó saját mezővel (`<input list>` + `<datalist>` a `hass.states`-ből), nem `ha-entity-picker` | A `ha-entity-picker` legördülője a `body`-ba kerül, a top layerben nyitott dialógus alatt nem látszana / inert lenne; a HA elem betöltése sem garantált. A tulajdonos jóváhagyta (2026-12-05): így marad |
| 2026-12-05 | M3: saját, korlátozott YAML-olvasó (horgony, alias, tag, több dokumentum tiltva), YAML 1.2 core skalárok | Futásidejű függőség nélkül; alias-kifejtés hiányában nincs „billion laughs”; az `on`/`off` szöveg marad, mint a HA felületén |
| 2026-12-05 | M3: `canvas.grid` (szerkesztői rács) a sémába, sémaváltás nélkül | Az ARCHITECTURE 4. pontja már tervezte; új, opcionális kulcs, régi konfiguráció változatlanul érvényes |
| 2026-12-05 | M3: a szerkesztő csak a **Kész** gombra küld `config-changed` eseményt | Nem rajzolja újra a HA előnézetét minden húzásnál; a Mégse tisztán elvet |
| 2026-12-05 | M5: natív LVGL Tessera Plugin (külön tároló) + kompakt séma export (`hvac-tessera-v1`) a szerkesztőben | A Tessera Plugin API 0.31 támogatja a natív LVGL rajzolást, több `kind: entity` opciót és érintéses HA műveletet minden ESP32 táblán; a 1280 B `OPTIONS_BYTES` korlát miatt kompakt 0–100 koordinátás formátum + `e1`–`e12` kiosztás készül (tulajdonosi döntés) |
| 2026-12-09 | M5: kompakt séma `hvac-tessera-v2` (a `v1` helyett): ≤ 64 karakteres darabok szöveglistában (≤ 16), kétkarakteres base36 koordináták, képarány a fejlécben (`r=`), `u` jelző a riasztás-elérhetetlenségre | A Tessera szöveges opciója legfeljebb 64 karakter, így a `v1` (egyetlen ≤ 1023 B szöveg) nem jutott el a kijelzőre, és a tengelyenkénti skálázás torzított; a `v1` csak értelmezhető marad (tulajdonosi jóváhagyás a végleges formára még kell) |
| 2026-12-18 | M5: kompakt séma `hvac-tessera-v3` (a `v2` helyett): a szimbólumrekord a forgatás után a rajz szerinti méretet is hordozza (`S<kind><xy><rot><w><h>…`), az entitásindex `0`–`h` (e1–e18), a 12. utáni entitások a bájtkeretből elsőként esnek ki (`entity_budget`), a semmihez nem csatlakozó rövid csövek (jelmagyarázat) kimaradnak | Az első valós kijelzős próbán a v2 egyforma szimbólummérete miatt a csövek nem értek a szimbólumokhoz, a 12 entitás kevés volt, és a jelmagyarázat-vonalak szöveg nélkül álltak; a tulajdonos 2026-12-18-án jóváhagyta. A `v2` csak értelmezhető marad, a plugin 0.4.0 mindkettőt olvassa |
| 2026-12-20 | Küldés a kijelzőre: kész háttérkép + élő elemek a HVAC Drawer integráción át (`docs/DISPLAY.md`); a kompakt séma a régebbi módszer | A kártya saját szimbólumai a kijelzőn is ugyanúgy látszanak, nincs 18 entitásos korlát; a szerveroldalon nem kell SVG-t rajzolni, mert a képet a böngésző készíti. A kártya csak a `hass.callWS` hívást használja, kattintásra |
| 2026-12-05 | M6: nem kerül beküldésre a HACS alapértelmezett tárolói közé (tulajdonosi döntés) | A kártya továbbra is HACS egyéni tárolóként (custom repository, kategória: Dashboard) telepíthető; nincs szükség a HACS default listára való felvételre |
