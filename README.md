# HVAC Drawer – gépészeti folyamatábra kártya Home Assistanthoz

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
![Állapot: tervezés](https://img.shields.io/badge/%C3%A1llapot-tervez%C3%A9s-orange)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

> **Állapot: tervezési fázis.** A szabályok, a terv és az ütemterv kész, a kártya kódja még nem. Telepíteni az első kiadás (v0.1.0) után lehet. Hol tart: [ROADMAP.md](ROADMAP.md).

Egyedi Lovelace kártya, amellyel gépészeti folyamatábrát (fűtés, hűtés, légtechnika) lehet rajzolni és élőben megjeleníteni a Home Assistantban, az épületfelügyeleti SCADA/HMI rendszerek mintájára, kisebb léptékben.

## Mit fog tudni

- **Séma rajzolása:** szimbólumok (kazán, hőszivattyú, szivattyú, szelepek, tárolók, radiátor, padlófűtés, érzékelők…), csővezetékek közegszínekkel, feliratok.
- **Entitás a szimbólum mögött:** a szivattyú forog, ha jár; a szelep mutatja az állását; a hibás elem piros felkiáltójelet kap; a nem elérhető szaggatott körvonalat.
- **Állapotszabályok:** beállítható, hogy melyik entitásértékre hogyan nézzen ki az elem (állapot, határérték, attribútum).
- **Kezelés úgy, mint bármely HA entitásnál:** kattintásra kapcsolás (toggle), a megszokott részletes ablak (more-info), szolgáltatáshívás vagy navigálás. Megerősítés kérhető.
- **Riasztáskezelés:** kis harang tehető a sémára; jelez, ha a hozzá kötött entitások valamelyike hibában van; kattintásra az aktív riasztások listája.
- **Grafikus szerkesztő:** húzd-és-ejtsd rajzolás, rácsra és csatlakozási pontokra illesztés, entitásválasztó.
- **Tessera kijelzők:** megjelenítés olcsó ESP32 érintőkijelzőkön (tervezett, lásd [ARCHITECTURE.md 7.](docs/ARCHITECTURE.md#7-tessera-kijelzők-m5--nyitott-kérdés)).
- Világos és sötét HA téma, magyar és angol felület, billentyűzettel és képernyőolvasóval is kezelhető. Nincs külső hálózati kérés.

## Telepítés (az első kiadás után)

1. HACS → jobb felső ⋮ menü → **Egyéni tárolók** (Custom repositories).
2. Tároló: `https://github.com/nomadbeni/ha-hvac-drawer`, típus: **Dashboard**.
3. Keresd meg a „HVAC Drawer” elemet, **Letöltés**, majd frissítsd a böngészőt.
4. Dashboard szerkesztése → **Kártya hozzáadása** → „HVAC Drawer”.

Kézi telepítés: másold a `dist/ha-hvac-drawer.js` fájlt a `config/www/` mappába, és vedd fel erőforrásként (`/local/ha-hvac-drawer.js`, típus: JavaScript modul).

## Példa (tervezet)

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Kazánkör
canvas: { width: 800, height: 400 }
pipes:
  - { id: p1, medium: supply, points: [[60, 200], [740, 200]] }
symbols:
  - id: s1
    type: boiler_gas
    x: 100
    y: 200
    entity: climate.kazan
  - id: s2
    type: pump
    x: 350
    y: 200
    entity: switch.kazan_kor1_szivattyu
    tap_action: { action: toggle, confirmation: true }
    hold_action: { action: more-info }
labels:
  - { id: l1, x: 350, y: 160, entity: sensor.kazan_elore_homerseklet, precision: 1 }
bells:
  - { id: b1, x: 760, y: 30, entities: [binary_sensor.kazan_hiba] }
```

A teljes séma a [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) 4. pontjában (tervezet; végleges leírás M1-ben a `docs/CONFIG.md`-be kerül). A példában szereplő entitások kitaláltak.

## Dokumentáció

| Fájl | Tartalom |
|---|---|
| [ROADMAP.md](ROADMAP.md) | Ütemterv, mérföldkövek, állapot |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Felépítés, konfigurációs séma, döntések |
| [docs/SYMBOLS.md](docs/SYMBOLS.md) | Szimbólumkönyvtár |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Hibajelentés, ötlet, közreműködés |
| [AGENTS.md](AGENTS.md) | Szabályok a fejlesztő MI-ügynököknek |
| [docs/REVIEW.md](docs/REVIEW.md) | A független ellenőrzés rendje |
| [CHANGELOG.md](CHANGELOG.md) | Változásnapló |

## Hogyan készül

A projektet MI-ügynökök fejlesztik egymás után, mérföldkövenként. Minden kiadás előtt egy másik, a munkában részt nem vett MI független ellenőrzést végez; a jelentések a [docs/reviews/](docs/reviews/) mappába kerülnek.

## Felelősség, védjegyek

A kártya megjelenítő és kezelő felület. Nem helyettesíti a gépészeti rendszer saját védelmeit és szabályozását; a beavatkozások felelőssége a felhasználóé. Gépészeti rendszer tervezése és kivitelezése szakember feladata.

Nem hivatalos termék. Nem áll kapcsolatban a Home Assistant / Open Home Foundation, a Tessera projekt, sem épületautomatizálási gyártók egyikével sem. A szimbólumok saját rajzok.

## MI-jelölés

A tárolóban minden kódot és leírást teljes egészében mesterséges intelligencia (Claude, Anthropic) készít; minden kiadás előtt egy másik, független MI ellenőrzi.

## Licenc

[MIT](LICENSE)

---

## English summary

**HVAC Drawer** is a custom Home Assistant Lovelace card (installable through HACS as a custom repository, category *Dashboard*) for drawing and displaying live mechanical schematics (heating, cooling, ventilation), similar to a small SCADA/HMI. Symbols are bound to entities and change appearance according to configurable state rules; tapping a symbol behaves like any HA entity (toggle, more-info, perform action, navigate). An alarm bell shows when bound entities are in a fault state. A graphical editor and support for Tessera ESP32 touch displays are planned.

**Status:** planning phase, no code yet. See [ROADMAP.md](ROADMAP.md).

**Not affiliated** with Home Assistant / Open Home Foundation, the Tessera project or any building-automation vendor. All symbols are original drawings.

**AI notice:** All code and documentation in this repository are created entirely by AI (Claude, Anthropic); every release is reviewed by another, independent AI before publication.

License: MIT.
