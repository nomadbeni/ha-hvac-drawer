# Változásnapló

A formátum a [Keep a Changelog](https://keepachangelog.com/hu/1.1.0/) mintáját követi, a verziózás [szemantikus](https://semver.org/lang/hu/). Legfelül a legújabb.

## [0.2.0] – kiadatlan (M2, független ellenőrzésre vár)

### Hozzáadva
- Riasztás harang (`bells`): figyelt entitások listája, három állapot (nincs riasztás: halvány körvonal; aktív: piros, szám jelvény, villog; nyugtázott: piros, szám és pipa jel, nem villog).
- Riasztási feltétel: alapból a `problem`, `safety`, `smoke`, `gas`, `moisture` osztályú `binary_sensor` `on` állapota; `alarm_when` (a `when` feltételek nyelvén, bármelyik egyezés) felülírja; `alarm_unavailable: true` a nem elérhető entitást is riasztásnak veszi.
- Szimbólum saját riasztása (`symbols[].alarm`, rövid és hosszú alak): `fault` megjelenés és „!” jel, minden más megjelenésnél erősebb.
- Aktív riasztások listája a kártyán belül (`alarm-list` művelet, a harang alapművelete): név → `more-info`, nyugtázás egyenként és együtt, bezárás `Esc`-kel, élő frissítés.
- Nyugtázás böngészőlapra (`sessionStorage`), előfordulásonként (állapot + `last_changed`); szolgáltatást nem hív.
- Összesítő harang a kártya fejlécében (`options.alarm_summary`), villogás kikapcsolása (`options.alarm_blink`), a `prefers-reduced-motion` mindig leállítja.
- Új hibakód: `no_entities`. Új egység- és böngészős tesztek a riasztásokra.

### Javítva (a független ellenőrzés nyomán, `docs/reviews/0.2.0-2026-12-05.md`)
- Nem elérhető entitásnál az `alarm_when` `unavailable: true` feltétele `alarm_unavailable` nélkül is riaszt.
- A riasztáslista a harangot objektum-azonossággal választja ki; egy haranggal azonos `id`-jű szimbólum a kártya teljes listáját nyitja.

## [0.1.0] – 2026-12-05 (M1)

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

### Javítva (a független ellenőrzések nyomán)
- A cső `flow` entitása szelep esetén is működik: `open` és `opening` állapotban a cső „folyik” (eddig csak `on` vagy pozitív szám).
- Az `options.show_unavailable: false` a feliratokra és a csövekre is vonatkozik, nem csak a szimbólumokra.
- Az `unknown_type` hiba útvonala a felhasználó konfigurációjában lévő sorszámot mutatja akkor is, ha egy korábbi elem kimaradt.
- A hibapanel 50 tétel után jelzi, hány hiba maradt ki a listából.
- A szimbólumok csatlakozócsonkjai középtónusú színt kapnak (`--hd-stub`, felülírható: `--hd-symbol-stub`), így sötét témában is látszanak.
- A mintasémán a HMV-tároló hőmérséklet-felirata a tárolón belülre került.

## [0.0.0] – M0 (nem került kiadásra)

### Hozzáadva
- Projektalapok: ügynökszabályok, architektúra és sématerv, szimbólumkönyvtár terve, ütemterv, ellenőrzési rend, munkanapló, README (HU/EN), MIT licenc, `hacs.json`, HACS validáló munkafolyamat.
