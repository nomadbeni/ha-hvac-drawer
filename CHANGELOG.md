# Változásnapló

A formátum a [Keep a Changelog](https://keepachangelog.com/hu/1.1.0/) mintáját követi, a verziózás [szemantikus](https://semver.org/lang/hu/). Legfelül a legújabb.

## [0.1.0] – kiadás előtt (M1, független ellenőrzésre vár)

### Hozzáadva
- `hvac-drawer-card` megjelenítő kártya: SVG folyamatábra arányos méretezéssel, csővezetékek közegszínekkel és áramlás-animációval, szimbólumok, értékfeliratok, szöveg elemek.
- Konfiguráció-ellenőrzés (`schema: 1`) alapértékekkel, elemenkénti hibalistával; a hibás elem kimarad, a többi kirajzolódik.
- Szabálymotor (`state_rules`, `when` feltételek, `look` megjelenések) és alapértelmezett szabályok domain / `device_class` szerint.
- Kattintás: `tap_action`, `hold_action`, `double_tap_action`, `confirmation`; a HA `hass-action` eseményével, tartalék saját kezeléssel. Billentyűzet és képernyőolvasó támogatás.
- Nem elérhető entitás („?” + szaggatott körvonal), kézi üzem (kéz jel), szelepállás sáv.
- 1. szimbólumkészlet (21 hidraulikus fűtési szimbólum), magyar és angol szótár.
- Új, lapos szimbólumstílus a tulajdonos saját ikonjai alapján (világos test, sötét körvonal, az aktív rész állapotszínnel, sötét témában is világos test); a színek CSS-változókból (`--hd-symbol-*`, `--hd-k-*`). Az 1. készlet típusai, méretei és csatlakozási pontjai nem változtak.
- 2. szimbólumkészlet (37 típus): légtechnika (ventilátor, zsalu, szűrő, kaloriferek, hővisszanyerők, VAV, anemosztát, klímaegységek), hűtés és hőcserélők (hűtőgép, hűtőtorony, szárazhűtő, lemezes hőcserélő, napkollektor, fan-coil), tárolók és hidraulika, szerelvények, mérők. A `damper` és a `vav_box` alapból állást mutat.
- Eszközök: `tools/build.py`, `tools/check.py`, `tools/test.py`; tesztoldal (`test/harness.html`), szimbólumgaléria (`test/gallery.html`).
- Dokumentáció: `docs/CONFIG.md`, példa: `examples/hybrid-heating.yaml`.
- HACS validáció push és pull request eseményre is.

## [0.0.0] – M0 (nem került kiadásra)

### Hozzáadva
- Projektalapok: ügynökszabályok, architektúra és sématerv, szimbólumkönyvtár terve, ütemterv, ellenőrzési rend, munkanapló, README (HU/EN), MIT licenc, `hacs.json`, HACS validáló munkafolyamat.
