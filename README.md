# HVAC Drawer – gépészeti folyamatábra kártya Home Assistanthoz

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
![Állapot: v1.11.1 (próbakiadás)](https://img.shields.io/badge/%C3%A1llapot-v1.11.1%20(pr%C3%B3bakiad%C3%A1s)-orange)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

> **Állapot: v1.11.1 (próbakiadás: `v1.11.1-beta.1`, a legutóbbi stabil: v1.11.0; élő Home Assistanton és valódi kijelzőn még nincs kipróbálva).** A megjelenítő kártya (rögzített `schema: 1`, szabálymotor, 92 beépített szimbólum lapos, modern 2.5D HMI és illusztrált stílusban + saját importált SVG, kattintás, 100+ elemes diff-frissítés, trend mini-grafikon), a riasztáskezelés (harang, riasztáslista, nyugtázás), a grafikus szerkesztő (teljes képernyős rajzfelület, beépített súgó, élő stílusváltó, egykattintásos sablon-sémák) elkészült és független MI-ellenőrzéseken átment; a Tessera kompakt séma export (`hvac-tessera-v3`, külön C++/LVGL plugin: [`tessera-hvac-drawer`](https://github.com/nomadbeni/tessera-hvac-drawer), legalább 0.4.0) **kísérleti**: egy valódi Tessera kijelzőn a rajz már megjelenik, a megjelenés finomítása folyik. Hol tart: [ROADMAP.md](ROADMAP.md).

Egyedi Lovelace kártya, amellyel gépészeti folyamatábrát (fűtés, hűtés, légtechnika) lehet rajzolni és élőben megjeleníteni a Home Assistantban, az épületfelügyeleti SCADA/HMI rendszerek mintájára, kisebb léptékben.

## Mit tud / mit fog tudni

- **Séma rajzolása:** 92 szimbólum (kazán, vízteres kandalló, hőszivattyú, szivattyú, szelepek, tárolók, radiátor, padlófűtés, érzékelők, ventilátor, zsalu, kalorifer, hővisszanyerő, hűtőgép, mérők, vízcsap…) három választható stílusban (lapos, modern, illusztrált), csővezetékek közegszínekkel, feliratok.
- **Entitás a szimbólum mögött:** a szivattyú, szelep, kazán az állapot színét kapja, a ventilátor forog, ha jár; a szelep mutatja az állását; a hibás elem piros felkiáltójelet kap; a nem elérhető szaggatott körvonalat.
- **Állapotszabályok:** beállítható, hogy melyik entitásértékre hogyan nézzen ki az elem (állapot, határérték, attribútum).
- **Kezelés úgy, mint bármely HA entitásnál:** kattintásra kapcsolás (toggle), a megszokott részletes ablak (more-info), szolgáltatáshívás vagy navigálás. Megerősítés kérhető.
- **Riasztáskezelés (M2, v0.2.0):** kis harang tehető a sémára; jelez (piros, darabszám, villogás), ha a hozzá kötött entitások valamelyike hibában van; a szimbólum maga is jelezheti a saját hibáját; kattintásra az aktív riasztások listája, nyugtázással (böngészőlapra). Leírás: [docs/CONFIG.md 15.](docs/CONFIG.md#15-riasztások).

![Riasztás harang és riasztáslista (kitalált adatok)](docs/img/example-alarms-light.png)
- **Grafikus szerkesztő (M3, v0.3.0):** teljes képernyős rajzfelület a kártya szerkesztőablakából: szimbólumpaletta, húzd-és-ejtsd, derékszögű csőrajzolás rács- és csatlakozásipont-illesztéssel, tulajdonságpanel entitásválasztóval, visszavonás, YAML/JSON import–export, érintéssel és billentyűzettel is. Leírás: [docs/CONFIG.md 16.](docs/CONFIG.md#16-grafikus-szerkesztő).

![A rajzszerkesztő (kitalált adatok)](docs/img/editor-light.png)
- **Küldés a kijelzőre (béta, csak a v1.7.0 próbakiadásban; stabil kiadásban még nincs, valódi kijelzőn még nem próbáltuk ki):** a szerkesztő kész sötét és világos háttérképet készít a rajzból egy Tessera ESP32 kijelzőhöz, és a külön tárolóban lévő HVAC Drawer integrációnak adja át, amely az élő értékeket frissíti rajta. Leírás: [docs/GUIDE.md](docs/GUIDE.md), adatformátum: [docs/DISPLAY.md](docs/DISPLAY.md).
- **Tessera kijelzők, régebbi módszer (M5, v0.5.0, kísérleti):** kompakt séma export (`hvac-tessera-v3`: ≤ 64 karakteres darabok, 1280 B korlát, `e1`–`e18` kiosztás) a szerkesztőből a külön tárolóban elérhető natív LVGL Tessera pluginhez ([`tessera-hvac-drawer`](https://github.com/nomadbeni/tessera-hvac-drawer), leírás: [docs/TESSERA.md](docs/TESSERA.md)).
- Világos és sötét HA téma, magyar és angol felület, billentyűzettel és képernyőolvasóval is kezelhető. Nincs külső hálózati kérés.

## Telepítés

A HACS a legutóbbi GitHub Release-t (első: v0.1.0) tölti le. Kézi telepítéshez ugyanez a `dist/ha-hvac-drawer.js` fájl kell.

### HACS (egyéni tárolóként)

1. HACS → jobb felső ⋮ menü → **Egyéni tárolók** (Custom repositories).
2. Tároló: `https://github.com/nomadbeni/ha-hvac-drawer`, típus (kategória): **Dashboard**.
3. Keresd meg a „HVAC Drawer” elemet, **Letöltés**, majd frissítsd a böngészőt (szükség esetén a gyorsítótárat is).
4. Dashboard szerkesztése → **Kártya hozzáadása** → „HVAC Drawer”, vagy kézzel: `type: custom:hvac-drawer-card`.

A HACS az erőforrást (`/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js`) magától felveszi.

### Kézi telepítés

1. Másold a `dist/ha-hvac-drawer.js` fájlt a Home Assistant `config/www/` mappájába.
2. Beállítások → Dashboardok → ⋮ → **Erőforrások** → új erőforrás: URL `/local/ha-hvac-drawer.js`, típus: **JavaScript modul**.
3. Frissítsd a böngészőt.

## Első kártya

Kezdőként a lépésről lépésre haladó, képes leírást a [Használati útmutatóban](docs/GUIDE.md) találod (telepítés, első rajz a grafikus szerkesztővel, receptek, hibaelhárítás).

A rajz a kártya YAML-jában van. Ez a minta egy szivattyút, egy hőmérséklet-feliratot és egy csövet rajzol; az entitások kitaláltak, cseréld a sajátjaidra.

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Kazánkör
canvas: { width: 800, height: 300, background: card }
pipes:
  - { id: p1, medium: supply, points: [[60, 150], [330, 150]], flow: switch.kazan_kor1_szivattyu }
  - { id: p2, medium: supply, points: [[370, 150], [740, 150]], flow: switch.kazan_kor1_szivattyu }
symbols:
  - id: s1
    type: pump
    x: 350
    y: 150
    entity: switch.kazan_kor1_szivattyu
    name: Kazánkör szivattyú
    tap_action: { action: toggle, confirmation: true }
    hold_action: { action: more-info }
labels:
  - { id: l1, x: 200, y: 130, entity: sensor.kazan_elore_homerseklet, precision: 1 }
texts:
  - { id: t1, x: 30, y: 40, text: Kazánkör, size: 20, weight: bold }
```

A szivattyú szimbólum csatlakozási pontjai a középpont ±20 egységre vannak, ezért végződnek a csövek a 330 és a 370 koordinátán. Minden kulcs és a csatlakozási pontok: [docs/CONFIG.md](docs/CONFIG.md).

![Hibrid fűtési séma példa, világos téma](docs/img/example-hybrid-light.png)

![Hibrid fűtési séma példa, sötét téma](docs/img/example-hybrid-dark.png)

A képek kitalált adatokkal készültek. A hozzájuk tartozó teljes konfiguráció: [examples/hybrid-heating.yaml](examples/hybrid-heating.yaml) (hőszivattyú + gázkazán + puffer + HMV + keverős padlófűtés + radiátoros kör).

## Dokumentáció

| Fájl | Tartalom |
|---|---|
| [docs/GUIDE.md](docs/GUIDE.md) | Használati útmutató (lépésről lépésre, GYIK, hibaelhárítás) |
| [docs/FEATURES.md](docs/FEATURES.md) | Teljes, képes funkció- és beállítási útmutató (minden opció, szimbólumstílus, trend, kijelzőre küldés) |
| [docs/CONFIG.md](docs/CONFIG.md) | Konfigurációs referencia (minden kulcs, hibakód, szimbólumtípus) |
| [examples/](examples/) | Kipróbálható példák (`hybrid-heating.yaml`) |
| [ROADMAP.md](ROADMAP.md) | Ütemterv, mérföldkövek, állapot |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Felépítés, konfigurációs séma, döntések |
| [docs/SYMBOLS.md](docs/SYMBOLS.md) | Szimbólumkönyvtár |
| [docs/DISPLAY.md](docs/DISPLAY.md) | Küldés a kijelzőre – a kártya, az integráció és a Tessera plugin közös adatformátuma |
| [docs/TESSERA.md](docs/TESSERA.md) | Tessera ESP32 kijelzők, régebbi módszer – kompakt séma specifikáció (`hvac-tessera-v3`, örökölt `v2`, `v1`) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Hibajelentés, ötlet, közreműködés |
| [AGENTS.md](AGENTS.md) | Szabályok a fejlesztő MI-ügynököknek |
| [docs/REVIEW.md](docs/REVIEW.md) | A független ellenőrzés rendje |
| [CHANGELOG.md](CHANGELOG.md) | Változásnapló |

## Hogyan készül

A projektet MI-ügynökök fejlesztik egymás után, mérföldkövenként. Minden kiadás előtt egy másik, a munkában részt nem vett MI független ellenőrzést végez; a jelentések a [docs/reviews/](docs/reviews/) mappába kerülnek.

## Felelősség, védjegyek

A kártya megjelenítő és kezelő felület. Nem helyettesíti a gépészeti rendszer saját védelmeit és szabályozását; a beavatkozások felelőssége a felhasználóé. Gépészeti rendszer tervezése és kivitelezése szakember feladata.

Nem hivatalos termék. Nem áll kapcsolatban a Home Assistant / Open Home Foundation, a Tessera projekt, sem épületautomatizálási gyártók egyikével sem. A szimbólumok saját rajzok: a tároló tulajdonosának saját ikonjai alapján készültek.

## MI-jelölés

A tárolóban minden kódot és leírást teljes egészében mesterséges intelligencia (Claude, Anthropic; Gemini, Google) készítette, az ellenőrzést független MI végezte (GLM, Z.ai; Gemini, Google; GPT, OpenAI; Mistral; jelentések: [docs/reviews/](docs/reviews/)). Minden további kiadás előtt is független MI-ellenőrzés lesz.

## Licenc

[MIT](LICENSE)

---

## English summary

**HVAC Drawer** is a custom Home Assistant Lovelace card (installable through HACS as a custom repository, category *Dashboard*) for drawing and displaying live mechanical schematics (heating, cooling, ventilation), similar to a small SCADA/HMI. Symbols are bound to entities and change appearance according to configurable state rules; tapping a symbol behaves like any HA entity (toggle, more-info, perform action, navigate). An alarm bell shows when bound entities are in a fault state, with an in-card list of active alarms and per-tab acknowledgement (v0.2.0). A full-screen graphical editor (palette, drag and drop, right-angled pipes snapping to ports, property panel, undo, YAML/JSON import/export) came with v0.3.0; 69 built-in symbols and sanitised custom SVG symbol import came with v0.4.0; compact schematic export (`hvac-tessera-v1`, now `v2`) for the companion native LVGL Tessera ESP32 plugin ([`tessera-hvac-drawer`](https://github.com/nomadbeni/tessera-hvac-drawer)) came with v0.5.0; frozen `schema: 1` with migrations, 100+ element performance optimizations, accessibility audit, and selectable **Modern (2.5D HMI)** symbol style (`options.symbol_style`) arrived with **v1.0.0**; the **Illustrated** symbol style and the fireplace with water jacket and water tap symbols came with v1.4.0.

**Status:** v1.11.1 (pre-release `v1.11.1-beta.1`, latest stable: v1.11.0; not yet tried on a live Home Assistant or a real display): the display card, alarm handling, graphical editor (with one-click schematic templates), 92 built-in symbols (flat, modern 2.5D HMI and illustrated styles), custom SVG import, performance/accessibility audit, and frozen `schema: 1` are done and passed independent AI reviews. The Tessera compact schematic export (`hvac-tessera-v3`, companion plugin 0.4.0 or newer) is **experimental**: the drawing now shows on one real Tessera display, and its look is still being refined. See [ROADMAP.md](ROADMAP.md).

**Install:** HACS → Custom repositories → `https://github.com/nomadbeni/ha-hvac-drawer`, category *Dashboard* (HACS downloads the latest GitHub release, first: v0.1.0); or manually copy `dist/ha-hvac-drawer.js` to `config/www/` and add `/local/ha-hvac-drawer.js` as a JavaScript module resource. Then use `type: custom:hvac-drawer-card`.

**User guide & configuration:** see the step-by-step [User guide](docs/GUIDE.md#english-guide) (installation, editor shortcuts, entity binding, alarms, troubleshooting), the full reference [docs/CONFIG.md](docs/CONFIG.md) (Hungarian, with an English summary at the end), and the example [examples/hybrid-heating.yaml](examples/hybrid-heating.yaml) (fictional heat pump + gas boiler hybrid heating schematic).

**Send to display (beta, only in the v1.7.0 pre-release; not in a stable release yet, not yet tried on a real display):** the editor can turn a drawing into a finished dark and light background picture for a Tessera ESP32 display and hand it to the HVAC Drawer integration (separate repository), which keeps the live values up to date. See [docs/GUIDE.md](docs/GUIDE.md#8-custom-svg-symbols--tessera-esp32-export).

**Not affiliated** with Home Assistant / Open Home Foundation, the Tessera project or any building-automation vendor. All symbols are original drawings, based on the repository owner's own icon set.

**AI notice:** All code and documentation in this repository were created entirely by AI (Claude, Anthropic; Gemini, Google); independent reviews were done by other AIs (GLM, Z.ai; Gemini, Google; GPT, OpenAI; Mistral; reports in [docs/reviews/](docs/reviews/)). Every further release will also be reviewed by an independent AI.

License: MIT.
