# Munkanapló

Átadó napló az egymás után dolgozó ügynököknek. Új bejegyzés mindig **a fájl végére** kerül. Korábbi bejegyzést nem törlünk és nem írunk át (javítást új bejegyzésben jelezz).

Bejegyzés sablon:

```markdown
## ÉÉÉÉ-HH-NN – <modell> – <ág> – <feladat>
**Állapot:** elkezdve | befejezve | félbehagyva
**Elkészült:** …
**Nyitva maradt:** …
**Tudnivaló a következőnek:** …
**Döntésre vár (tulajdonos):** …
```

---

## 2026-12-05 – Claude (Anthropic) – main – M0 alapok
**Állapot:** befejezve

**Elkészült:**
- Ügynökszabályok (`AGENTS.md`), architektúra és konfigurációs sématerv (`docs/ARCHITECTURE.md`), szimbólumkönyvtár terve (`docs/SYMBOLS.md`), ellenőrzési rend (`docs/REVIEW.md`), ütemterv (`ROADMAP.md`).
- README (HU/EN), CONTRIBUTING, CHANGELOG, MIT licenc, `hacs.json`, HACS validáló munkafolyamat (csak kézi indítás), PR sablon, `.gitignore`.
- Kód még nincs.

**Tudnivaló a következőnek (M1):**
- Az első feladat a `tools/build.py`, `tools/check.py`, `tools/test.py` és a `test/harness.html`; ezek nélkül a kötelező ellenőrzés nem futtatható.
- A HACS validáció most csak kézzel indítható (`workflow_dispatch`), mert még nincs `dist/ha-hvac-drawer.js`, és piros lenne. Amikor a dist fájl megvan, kapcsold be push/PR-re.
- A HACS a legutóbbi GitHub Release-t telepíti; az első kiadásig (v0.1.0) a tároló HACS-ból nem telepíthető érdemben.
- A `hass-action` esemény támogatását és a legkisebb HA verziót (`hacs.json` → `homeassistant`) ellenőrizni kell; a mostani `2025.1.0` csak ideiglenes érték.
- A Tessera nem böngészőt futtat (ESPHome + LVGL, rácsos csempék). A megoldási utak az `ARCHITECTURE.md` 7. pontjában vannak; M5 döntés nélkül nem indulhat.

**Döntésre vár (tulajdonos):**
1. GitHub tároló beállítások: rövid leírás (javaslat: „Gépészeti folyamatábra kártya Home Assistanthoz – HVAC schematic card”), témák: `home-assistant`, `hacs`, `lovelace`, `custom-card`, `hvac`, `scada`, `hmi`, `building-automation`; Issues bekapcsolva. (Ezt az ügynök nem tudta beállítani.)
2. Tessera út (A/B/C/D) – ráér M5 előtt.
3. Riasztás tartós nyugtázása (M2) – ráér M2 előtt.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – M1 megjelenítő kártya
**Állapot:** elkezdve

**Terv:** eszközök (`tools/build.py`, `check.py`, `test.py`, `test/harness.html`), majd a kártya váza, konfiguráció-ellenőrzés, szabálymotor, SVG megjelenítés, 1. szimbólumkészlet, dokumentáció.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – M1 megjelenítő kártya
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- Eszközök: `tools/build.py` (`--check`), `tools/check.py` (e-mail, chat-link, IP, tiltott API-k, `innerHTML` csak `static-markup` jelöléssel a `src/render/svg.js`-ben és a `src/symbols/`-ban, hacs.json, verzió, dist naprakész, `node --check`, MI-jelölés, commit tisztaság), `tools/test.py` (node egységtesztek + Playwright).
- Kártya: konfiguráció-ellenőrzés, szabálymotor, formázás, HU/EN szótár, 21 szimbólum, SVG megjelenítés diff alapú frissítéssel, műveletek (`hass-action` HA 2023.7-től, tartalék saját kezelés `window.confirm` megerősítéssel), akadálymentesség, téma színek, `prefers-reduced-motion`.
- Teszt: 56 egységteszt és 131 böngészős ellenőrzés (390/768/1366 px, világos/sötét), mind zöld. Képek: `docs/img/example-hybrid-*.png`, `docs/img/symbols/gallery-*.png` (kitalált adatok).
- Dokumentáció: `docs/CONFIG.md`, `examples/hybrid-heating.yaml`, README telepítés, CHANGELOG 0.1.0.
- A munkát alügynökök végezték egy közös modulszerződés alapján (a tulajdonos kérésére); az integrációt és a teljes ellenőrzést a fő ügynök futtatta le.

**Nyitva maradt:**
- HACS validáció zöld futása (csak a PR/push után látszik).
- Független ellenőrzés (`docs/reviews/0.1.0-*.md`), majd kiadás v0.1.0 tulajdonosi jóváhagyással.
- Valós HA példányban nem volt kipróbálva (a `hass-action` útvonal csak a tesztoldal eseménynaplójában ellenőrzött; HA-módban a megerősítést a HA végzi).
- Double tap böngészős teszt nincs; felirat fókuszkerete böngészőnként eltérhet.

**Tudnivaló a következőnek / az ellenőrzőnek:**
- Az ellenőrző nézze meg: a mintaséma képén a HMV-tároló hőmérséklet-felirata a tároló szélére lóg, a padlófűtési és radiátoros kör csövezése vázlatos; a `unknown_type` hiba útvonalában az index a már kiszűrt elemek utáni sorszám lehet.
- `symbols[].attribute` elfogadott, de még nincs használva (a `CONFIG.md` fenntartottnak jelöli).
- A `test/gallery.html` a szimbólumtípusokat kézzel sorolja fel (a nyilvántartás az IIFE-n belül van); új szimbólumnál ott is fel kell venni.
- Az M0 „Kiadatlan” szakasza a CHANGELOG-ban `[0.0.0] – M0 (nem került kiadásra)` címet kapott, hogy a verzió-ellenőrzés egyértelmű legyen.
- A `.venv/` (Playwright) helyi, nincs a tárolóban; CI-ben csak `--unit-only` fut.

**Döntésre vár (tulajdonos):** az M0-ból maradt GitHub beállítások (leírás, témák, Issues) — ezek a HACS-hoz is kellenek.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – CI javítás, tároló beállítások
**Állapot:** befejezve

**Elkészült:**
- `tools/check.py`: a commitvizsgálat `--no-merges` móddal fut, mert pull_request eseménynél a CI a GitHub ideiglenes merge commitját is látta (hamis hiba).
- GitHub tároló leírás és témák beállítva a tulajdonos jóváhagyásával (M0 „Döntésre vár” 1. pont lezárva). A HACS validáció és a `checks` job zöld a PR #1-en.

**Nyitva maradt:** független ellenőrzés és kiadás v0.1.0.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – Szimbólumok a tulajdonos ikonjaiból
**Állapot:** befejezve (commitolva és pusholva a tulajdonos jóváhagyásával, PR #1)

**Elkészült:**
- A tulajdonos kérésére a kártya szimbólumai az ő saját „Gépészeti séma” szerkesztőjének ikonjait használják (a tulajdonos saját rajzai, engedélyével, MIT alatt). A rajzfüggvények átírva: `src/symbols/kit.js` (közös rajzkészlet, `paint()` a `var()` színeket `style`-ba teszi), `src/symbols/heating.js` (1. készlet, 21 típus: név, méret, csatlakozási pont változatlan), új `src/symbols/library.js` (2. készlet, 37 típus: légtechnika, hűtés, hőcserélők, szerelvények, mérők).
- Stílus: világos test, sötét körvonal, aktív rész `var(--hd-act, alapszín)`; szabály / alapértelmezett megjelenés esetén az állapot színe. Paletta CSS-változókban (`--hd-symbol-*` felülírható, `--hd-k-*` alapszínek). A tulajdonos döntése: sötét témában is világos test marad.
- Animáció: a pumpa már nem forog (az aktív háromszög színe jelzi a járást), a ventilátorlapátok (`hd-spin`) forognak; a régi `hd-rotor`, `hd-fan`, `hd-flame`, `hd-snow`, `hd-open-fill` CSS-szabályok törölve.
- `RULE_POSITION_TYPES` bővült: `damper`, `vav_box`.
- HU/EN nevek, `CONFIG.md` 12. pont (2. készlet táblázat a csatlakozási pontokkal), `SYMBOLS.md` (eredet, stílus, paletta, 2. készlet), README, CHANGELOG, ROADMAP (M4 elemek részben előrehozva).
- Tesztek: egységtesztek (szimbólumok: minden típus, nincs beégetett szín, nincs `var()` megjelenítési attribútumban, csatlakozási pontok a kereten belül), böngészős tesztek (galéria 58 kártya, animáció a hőszivattyú ventilátorán). Képek frissítve (`docs/img/`).

**Nyitva maradt:**
- Valós HA példányban nem volt kipróbálva.
- A tulajdonos szerkesztőjének néhány eleme nem lett külön típus (lista: `SYMBOLS.md` 2. készlet vége).
- A `test/gallery.html` típuslistája továbbra is kézzel vezetett.

**Tudnivaló a következőnek / az ellenőrzőnek:**
- A 2. készlet az M4-ből lett előrehozva az M1 ágon, a tulajdonos kifejezett kérésére; a független ellenőrzésnek ezt is át kell néznie.
- A `paint()` csak `fill`/`stroke` attribútum `var(...)` értékét mozgatja; új rajznál más attribútumba ne kerüljön `var()`.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – CI javítás az ellenőrzési jelentés után
**Állapot:** befejezve

**Elkészült:**
- A CI az ellenőrzési jelentés (`5ab25ba`) óta piros volt: a `tools/check.py` tiltott mintának vette, hogy a `docs/reviews/0.1.0-2026-12-05.md` A3 sora szó szerint megnevezi a tiltott commit-sort. A tulajdonos jóváhagyásával a sor átfogalmazva („nincs társszerző-sor”), a jelentés tartalma és eredménye nem változott; ugyanott négy elírás javítva („static-markup”, „ügynök”, „higiénia”, „jelzés”). A szabály nem lett lazítva.
- Helyben lefutott: `build.py --check`, `check.py`, `test.py` (az ellenőrző környezetében nem futottak).

**Tudnivaló a következőnek / az ellenőrzőnek:**
- Az ellenőrzés az `ea0829d` fejre vonatkozik; a `def4821` (2. szimbólumkészlet) kiegészítő független ellenőrzést igényel beolvasztás és kiadás előtt.
- A jelentés 3. találata (`heating.js` `text()` segéd) a `def4821` óta tárgytalan, a rajz a `kit.js`-be került; az 1., 2. és 4. találat a jelenlegi kódban is fennáll.
- Ellenőrzőknek: a jelentésben a tiltott minták nevét ne írják le szó szerint, mert a `check.py` a `docs/reviews/`-t is vizsgálja.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – A két független ellenőrzés találatainak javítása
**Állapot:** befejezve (a tulajdonos kérésére)

**Elkészült** (`docs/reviews/0.1.0-2026-12-05.md` és `0.1.0-2026-12-05-2.md` nyitott pontjai):
- Cső `flow`: `open` és `opening` állapot is „folyik” (`PIPE_FLOW_STATES`, `src/rules.js`); a mintaséma HMV töltőcsövei `valve.*` entitással most animálnak. Egységteszt a négy szelepállapotra.
- `options.show_unavailable: false` a feliratokra és a csövekre is hat (`svgUpdateLabel`, `svgUpdatePipe` megkapja az `options`-t). Böngészős teszt (`test_show_unavailable`, a tesztoldal `unavail=0` paramétere).
- `unknown_type` útvonala az eredeti sorszámot mutatja: a `cfgList` egy `WeakMap`-be (`CFG_SOURCE_PATH`) jegyzi az elem nyers útvonalát, a normalizált elem alakja nem változott. A `broken` tesztkészletben a sorrend úgy módosult, hogy a kimaradó elem az ismeretlen típus előtt álljon (a régi kód itt rossz indexet adna).
- Hibapanel: 50 tétel után „…és további N hiba” sor (`err.more`, HU/EN), böngészős teszt 60 hibával.
- `double_tap_action` böngészős teszt: dupla koppintás → egy `hass-action(double_tap)`; egyszeri koppintás csak a 250 ms-os ablak után fut.
- Sötét téma: a csatlakozócsonkok külön színt kapnak (`--hd-stub`, alapból `#7a8794`, kb. 3,7:1 fehéren és 4,6:1 `#1c1c1c`-n; felülírható: `--hd-symbol-stub`). A test és a körvonal (tulajdonosi döntés) nem változott.
- Tesztkészlet/mintakép: a HMV-felirat a tárolón belülre került (`y: 440`). Képek frissítve (`docs/img/`).
- `docs/CONFIG.md`: forráslista, animáció leírása (szivattyú nem forog), `damper`/`vav_box` állássáv, `running` jelentése, `flow` állapotok, `show_unavailable` hatóköre, hibapanel és index (HU és EN összefoglaló). `SYMBOLS.md` paletta, CHANGELOG „Javítva” rész.
- Lefutott: `build.py`, `check.py`, `test.py` (egységtesztek + 144 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:**
- Ezek a javítások az ellenőrzések után készültek; kiadás előtt egy rövid független utóellenőrzés javasolt (csak ez a commit).
- Valós HA példányban továbbra sem volt kipróbálva.

**Döntésre vár (tulajdonos):** a csonkszín (`--hd-stub`) megfelel-e a saját ikonstílusodnak; ha nem, a téma `--hd-symbol-stub` változójával vagy itt az alapértékkel állítható.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – Tulajdonosi döntés: csonkszín
**Állapot:** befejezve

- A tulajdonos jóváhagyta a csatlakozócsonkok színét (`--hd-stub`, alapból `#7a8794`); az előző bejegyzés „Döntésre vár” pontja lezárva, a szín marad.
- Nyitva: rövid független utóellenőrzés az `1f14168` commitra, utána tulajdonosi jóváhagyás, beolvasztás és v0.1.0 kiadás.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – v0.1.0 kiadás előkészítése
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- Az utóellenőrzés (`docs/reviews/0.1.0-2026-12-05-3.md`, Gemini) „elfogadva”, nyitott találat nincs; a ROADMAP ellenőrzési pontja `[x]`.
- MI-jelölés az AGENTS.md szerint átírva (az első lezárt ellenőrzés után megengedett): README HU/EN, kártya `ai_notice` (HU/EN), `customCards` leírás, dist fejléc: „…MI készítette, az ellenőrzést egy másik MI végezte.” A README megnevezi az ellenőrző modelleket.
- README állapot és telepítés: v0.1.0 az első kiadás; CHANGELOG `[0.1.0] – 2026-12-05`.

**Nyitva maradt / következő lépés:**
1. A tulajdonos beolvasztja a PR #1-et a `main`-be (saját PR-t ügynök nem olvaszt be).
2. Utána: GitHub Release `v0.1.0` címkével a `main`-ről, a `dist/ha-hvac-drawer.js` csatolva; a ROADMAP „Kiadás v0.1.0” pontja és az M1 fejléc `[x]`.
- Ez a commit csak szöveget és jelölést módosít (a kód logikája nem változott); a tulajdonos döntése, hogy ehhez kell-e újabb ellenőrzés.

## 2026-12-05 – Claude (Anthropic) – m1-lezaras – v0.1.0 kiadás, M1 lezárása
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A PR #1 a független ellenőrzések előtt, az `ea0829d` állapotban lett beolvasztva; az azóta készült commitokat (2. szimbólumkészlet, három ellenőrzési jelentés, javítások, kiadás-előkészítés) a PR #2 hozta a `main`-be (tulajdonos olvasztotta be, `46961c4`).
- GitHub Release `v0.1.0` a `main`-ről (`46961c4`), csatolva: `dist/ha-hvac-drawer.js` (117 924 bájt; a `build.py --check` és a `check.py` a `main`-en zöld volt). Kiadási jegyzet a CHANGELOG alapján.
- ROADMAP: M1 és a „Kiadás v0.1.0” pont `[x]`.

**Tudnivaló a következőnek:**
- Következő mérföldkő: M2 (riasztás harang), új ágon (`m2-<rovid-nev>`), friss `main`-ből.
- Tanulság: a PR-t csak az ellenőrzés „elfogadva” eredménye után szabad beolvasztani; a PR #1 korai beolvasztása miatt kellett a PR #2.
- Valós Home Assistant példányban a kártya még kevés tapasztalattal bír; az első visszajelzéseket érdemes a WORKLOG-ba gyűjteni.

## 2026-12-05 – Claude (Anthropic) – m2-riasztas – M2 riasztáskezelés
**Állapot:** elkezdve

**Terv:** a tulajdonos a v0.1.0-t HACS-ból kipróbálta (települt). A tulajdonos döntése: előbb M2, utána M3 (a ROADMAP sorrendje marad). Riasztási feltétel (tiszta függvények, `src/alarms.js`), `bells` elem, szimbólum `alarm` kulcs, villogás, aktív riasztások listája, összesítő harang, nyugtázás böngésző-munkamenetre. A tartós nyugtázás (`[?]`) tulajdonosi döntésre vár, ebben az ágban nem készül.

## 2026-12-05 – Claude (Anthropic) – m2-riasztas – M2 riasztáskezelés
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- Tulajdonosi visszajelzés: a v0.1.0 HACS-ból települt. A tulajdonos döntése: M2 az M3 előtt.
- `src/alarms.js` (tiszta függvények): `alarmActive` (alapfeltétel, `alarm_when` – helyettesíti az alapot –, `alarm_unavailable`), `alarmToken` / `alarmIsAcked` (nyugtázás előfordulásonként: állapot + `last_changed`), `computeBellView`, `computeSymbolAlarm`, `collectAlarms` (entitásonként egy sor, forrásokkal), `alarmEntities`.
- Konfiguráció: `bells[]` (`x`, `y`, `entities` vagy `entity`, `name`, `scale`, `alarm_when`, `alarm_unavailable`, műveletek; alap `tap_action: alarm-list`), `symbols[].alarm` (rövid és hosszú alak), `options.alarm_blink` (alap `true`), `options.alarm_summary` (alap `false`), új művelet `alarm-list`, új hibakód `no_entities`.
- Megjelenítés: harang SVG (`svg.js`, konstans útvonalak, szám `textContent`-tel; nincs / aktív / nyugtázott, alakkal is: üres körvonal, kitöltés + szám, pipa), szimbólum `data-alarm` (a `fault` megjelenés és „!” jel minden más megjelenést felülír), villogás csak `alarm_blink` + `prefers-reduced-motion: no-preference` mellett.
- `src/render/alarm_ui.js`: nyugtázás tárolása (`sessionStorage`, 500 bejegyzés, hibatűrő betöltés), a kártyák közös ablakeseménnyel szinkronizálnak; összesítő harang gomb; riasztáslista (név → `hass-more-info`, Nyugtáz / Mind nyugtáz, `×` és `Esc`, fókusz vissza a harangra, élő frissítés, megjegyzés: a nyugtázás csak a jelzést állítja le).
- `alarm-list` műveletet mindig a kártya kezeli (`hass-action` módban sem megy a HA-hoz).
- Tesztek: 71 egységteszt (új: `test/unit/alarms.test.mjs`), 279 böngészős ellenőrzés (új `alarms` tesztkészlet: 390/768/1366 px × világos/sötét, lista, nyugtázás, újraelőfordulás, újratöltés után megmaradó nyugtázás, `alarm_unavailable`, `alarm_when`, villogás be/ki/reduced motion, billentyűzet, nincs hálózati kérés). Lefutott: `build.py`, `check.py`, `test.py` – mind zöld.
- Dokumentáció: `docs/CONFIG.md` 15. pont (és angol összefoglaló), ARCHITECTURE döntési napló, README, CHANGELOG `[0.2.0] – kiadatlan`, `examples/hybrid-heating.yaml` (két harang, vezérlő saját riasztása, összesítő), képek: `docs/img/example-alarms-*.png` (kitalált adatok). Verzió: 0.2.0.

**Nyitva maradt:**
- Független ellenőrzés (`docs/reviews/0.2.0-*.md`), utána tulajdonosi jóváhagyás, beolvasztás, kiadás v0.2.0.
- Valós Home Assistant példányban nem volt kipróbálva (különösen: a `hass-more-info` a listából, a `sessionStorage` a Companion appban, a fejléc és a `ha-card` együttese).
- Egy korábbi egységteszt az `alarm-list` műveletet tiltottként várta (M1-ben fenntartott volt); ez a teszt most a 16 tiltott eset listájából kikerült, mert a művelet érvényes lett.

**Tudnivaló a következőnek / az ellenőrzőnek:**
- A `computeSymbolView` harmadik paramétere (`acks`) opcionális; a `rules.js` a `alarms.js` függvényét hívja (a bundle egy hatókör, a sorrend: `rules.js`, `alarms.js`).
- A böngészős tesztben egy hamis pozitív villogás-ellenőrzést találtam és javítottam (a szelektor nem talált elemet, és ez átment); az `anim_of` segéd most hibának veszi a hiányzó elemet.
- Az `--update-screenshots` a régi képeket (galéria, mintaséma) is újraírja; ezek csak animációs fázisban tértek el, ezért nem lettek commitolva.

**Döntésre vár (tulajdonos):**
1. Tartós nyugtázás és riasztásnapló (ROADMAP M2 `[?]`): helper entitással (pl. `input_text`/`input_boolean`, ehhez a nyugtázás szolgáltatást hívna) vagy maradjon a böngészőlapos nyugtázás? Javaslat: maradjon így a v0.2.0-ban, a HA saját naplója (logbook) úgyis rögzíti az entitások állapotváltásait.

## 2026-12-05 – Claude (Anthropic) – m2-riasztas – Tulajdonosi döntés: nyugtázás
**Állapot:** befejezve

- A tulajdonos döntése: a v0.2.0-ban marad a böngészőlapos nyugtázás; tartós nyugtázás és saját riasztásnapló nincs. Az előző bejegyzés „Döntésre vár” pontja lezárva; ROADMAP M2 `[?]` → `[x]`, az ötlet az „Ötletek” közé került. ARCHITECTURE döntési napló és `docs/CONFIG.md` 15. pont frissítve.
- Nyitva: független ellenőrzés (`docs/reviews/0.2.0-*.md`), utána tulajdonosi jóváhagyás, beolvasztás és v0.2.0 kiadás.

## 2026-12-05 – Claude (Anthropic) – m2-riasztas – Az M2 ellenőrzés megjegyzéseinek javítása
**Állapot:** befejezve

**Elkészült** (`docs/reviews/0.2.0-2026-12-05.md`, Gemini: elfogadva megjegyzésekkel; mindkét megjegyzés a kódban igazolódott):
1. `src/alarms.js` `alarmActive`: nem elérhető entitásnál `alarm_unavailable` nélkül is riaszt az `alarm_when` olyan feltétele, amelyben `unavailable: true` van. Más feltétel ilyenkor szándékosan nem számít (a `state_not: "on"` minden kiesésre riasztana). Egységteszt.
2. `src/card.js` `_openAlarmList`: a harangot objektum-azonossággal (`bells.indexOf(cfg)`) keresi, a nyitott lista a harang objektumát tárolja. Böngészős teszt: haranggal azonos `id`-jű szimbólum a teljes listát nyitja (az `alarms` tesztkészletbe került egy `b_net` id-jű vezérlő szimbólum).
- `docs/CONFIG.md` 15. pont és angol összefoglaló, CHANGELOG „Javítva”. Lefutott: `build.py`, `check.py`, `test.py` (72 egységteszt, 280 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:** rövid független utóellenőrzés erre a commitra (az M1 gyakorlata szerint), utána tulajdonosi jóváhagyás, beolvasztás, v0.2.0 kiadás.


## 2026-12-05 – Claude (Anthropic) – m2-riasztas – v0.2.0 kiadás előkészítése
**Állapot:** befejezve

**Elkészült:**
- Az utóellenőrzés (`docs/reviews/0.2.0-2026-12-05-2.md`, Gemini) „elfogadva”, nyitott találat nincs; a PR #5 CI-je (build, szabályok, egységtesztek, HACS) zöld.
- ROADMAP: M2 ellenőrzési pont `[x]`; a kiadás pont nyitva. CHANGELOG `[0.2.0] – 2026-12-05 (M2)`. README állapot és jelvény v0.2.0. Az MI-jelölés szövege változatlanul igaz (a v0.2.0-t is Gemini ellenőrizte).
- Ez a commit csak szöveget módosít; a kód és a dist nem változott.

**Következő lépés:**
1. A tulajdonos beolvasztja a PR #5-öt a `main`-be (saját PR-t ügynök nem olvaszt be).
2. Utána: GitHub Release `v0.2.0` a `main`-ről, `dist/ha-hvac-drawer.js` csatolva; ROADMAP „Kiadás v0.2.0” és az M2 fejléc `[x]`. Majd M3 új ágon (`m3-<rovid-nev>`).

## 2026-12-05 – Claude (Anthropic) – m2-lezaras – v0.2.0 kiadás, M2 lezárása
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A tulajdonos beolvasztotta a PR #5-öt (`4dff07f`). A `main`-en lefutott: `build.py --check`, `check.py`, `test.py` (72 egységteszt, 280 böngészős ellenőrzés) – mind zöld.
- GitHub Release `v0.2.0` a `main`-ről (`4dff07f`), csatolva: `dist/ha-hvac-drawer.js` (148 232 bájt). Kiadási jegyzet a CHANGELOG alapján.
- ROADMAP: M2 és a „Kiadás v0.2.0” pont `[x]`.

**Tudnivaló a következőnek:**
- Következő mérföldkő: M3 (grafikus szerkesztő), új ágon (`m3-<rovid-nev>`), friss `main`-ből. Az M3 nagy feladat; az ARCHITECTURE 3. pontja szerint a keretrendszer-igény tulajdonosi döntés, alapból vanília Web Components marad.
- Valós Home Assistant példányban a riasztáskezelés még nem volt kipróbálva; a tulajdonos visszajelzését érdemes ide gyűjteni.

## 2026-12-05 – Claude (Anthropic) – m3-szerkeszto – M3 grafikus szerkesztő
**Állapot:** elkezdve

**Terv:** a tulajdonos kérésére („jöhet az m3”) indul az M3. Az ág az `m2-lezaras` ágból indul (az a `main` + egy dokumentációs commit, PR #6 nyitott), hogy a ROADMAP és a WORKLOG ne ütközzön; ha a PR #6 beolvad, a különbség eltűnik. Vanília Web Components marad (ARCHITECTURE 3. pont). Tiszta modell (`src/editor/model.js`, `src/editor/yaml.js`) egységtesztekkel, DOM-os szerkesztő (`getConfigElement`, teljes képernyős rajzfelület), böngészős tesztek.

## 2026-12-05 – Claude (Anthropic) – m3-szerkeszto – M3 grafikus szerkesztő
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- Tiszta modell, egységtesztekkel: `src/editor/model.js` (munkapéldány a nyers konfigurációból, egyedi azonosítók, hozzáadás, törlés, mozgatás csővég-követéssel és derékszög-megtartással, forgatás/tükrözés csoportosan is, méretezés, mezőírás, átnevezés, másolás/beillesztés, előzmények 100 lépés, rács- és portillesztés, derékszögű útvonal, egyszerűsítés, paletta kategóriák és kereső, kijelölő keret), `src/editor/yaml.js` (korlátozott YAML-olvasó: horgony/alias/tag/több dokumentum tiltva, mélység- és csomópontkorlát, ismétlődő kulcs hiba, `__proto__` eldobva; YAML/JSON kiírás; import 512 KiB korláttal és `normalizeConfig` ellenőrzéssel).
- DOM rész: `src/editor/editor.js` (`<hvac-drawer-card-editor>`, `getConfigElement`, `config-changed` csak a Kész gombra), `src/editor/studio.js` (teljes képernyős rajzfelület natív modális `<dialog>`-ban; paletta húzással/kattintással; kijelölés, keret, mozgatás, forgatás, tükrözés, méretezés, másolás, kettőzés, törlés, visszavonás; csőrajzoló; töréspont-szerkesztés; nagyítás; érintés: koppintás, egyujjas görgetés, többes kijelölés kapcsoló; billentyűparancsok; import/export panel), `src/editor/props.js` (tulajdonságpanel), `src/editor/styles.js`. Az `innerHTML` csak az `svg.js` új `svgSymbolPreview` függvényében van (beépített szimbólumrajz, `static-markup`).
- `canvas.grid` a konfigurációban (1 … 200, alap 10). HU/EN szótár (`ed.*` kulcsok). Verzió 0.3.0, CHANGELOG `[0.3.0] – kiadatlan`, README, `docs/CONFIG.md` 16. pont (és angol összefoglaló), ARCHITECTURE (fájllista, döntési napló), ROADMAP. Képek: `docs/img/editor-light.png`, `editor-dark.png` (kitalált adatok).
- Tesztek: 92 egységteszt (20 új: `test/unit/editor.test.mjs`), 380 böngészős ellenőrzés (új: `test_editor` 390/1366 px × világos/sötét, interakciók, import, Kész/Mégse, csőillesztés portra; `test_editor_touch` 768 px érintés-emulációval). A `test/harness.html` `?editor=1` paraméterrel a szerkesztőt is betölti. Lefutott: `build.py`, `check.py`, `test.py` – mind zöld.

**Nyitva maradt:**
- Független ellenőrzés (`docs/reviews/0.3.0-*.md`), tulajdonosi jóváhagyás, beolvasztás, kiadás v0.3.0.
- Valós Home Assistant példányban nem volt kipróbálva: a kártyaablak + saját `<dialog>` együttese, a `config-changed` utáni mentés, a Companion app és valós tablet érintés. Ezt a tulajdonosnak érdemes megnéznie a kiadás előtt.
- A panelen nem szerkeszthető (YAML-ban igen, a szerkesztő megtartja): `alarm_when`, a szabályok összetett feltételei (`attribute`, `entity`, több kulcs), `params`, `fire-dom-event` művelet, `confirmation.text` / `exemptions`.
- A szerkesztő kódja a teljes bundle-ben van (a dist kb. 148 KB-ról 278 KB-ra nőtt); külön betöltés egy fájlos HACS-kiadásnál dinamikus `import()` nélkül nem megoldható, azt a szabályok tiltják.

**Tudnivaló a következőnek / az ellenőrzőnek:**
- Az ág az `m2-lezaras` ágból indult (PR #6, csak dokumentáció); ha a PR #6 előbb beolvad, ez a PR csak az M3 commitokat mutatja.
- A szerkesztő a nyers konfiguráció másolatán dolgozik (`edPrepare`), a rajzot a kártya saját `normalizeConfig` + `svgBuildScene` útján rajzolja; a megjelenítéshez az üres harangok helyőrző entitást kapnak (`_displayDoc`), ez nem kerül a kimenetbe.
- Húzás közben a mozgatás a kiinduló pillanatkép másolatán számol (`edMove(..., follow=true)`), és csak elengedéskor kerül az előzményekbe.
- A `main.js` kártyaválasztó-leírása és az `ai_notice` szövege („…az ellenőrzést egy másik MI végezte”) változatlan; az M3 kódjára a kiadás előtti ellenőrzés teszi igazzá.

**Döntésre vár (tulajdonos):**
1. Entitásválasztó: a ROADMAP `ha-entity-picker`-t írt; a szerkesztő saját mezőt használ `datalist` javaslatokkal (azonosító és név szerint), mert a HA elem legördülője a top layerben nyitott teljes képernyős dialógus alatt maradna. Elfogadható így, vagy próbáljam meg a `ha-entity-picker`-t (pl. a dialógus helyett rögzített réteggel, ami a HA kártyaablakának viselkedésétől függ)?

## 2026-12-05 – Claude (Anthropic) – m3-szerkeszto – Tulajdonosi döntés: entitásválasztó
**Állapot:** befejezve

- A tulajdonos döntése: a szerkesztő saját entitásmezője (`<input list>` + `datalist` a `hass.states`-ből) marad, `ha-entity-picker` nem kell. Az előző bejegyzés „Döntésre vár” pontja lezárva; ROADMAP M3 és ARCHITECTURE döntési napló frissítve.
- Nyitva: független ellenőrzés (`docs/reviews/0.3.0-*.md`), valós HA-próba (tulajdonos), beolvasztás, kiadás v0.3.0.

## 2026-12-05 – Claude (Anthropic) – m3-szerkeszto – Az M3 ellenőrzés megjegyzéseinek javítása
**Állapot:** befejezve

**Elkészült** (`docs/reviews/0.3.0-2026-12-05.md`, elfogadva megjegyzésekkel; mindhárom megjegyzés a kódban igazolódott):
1. `src/editor/studio.js`: közös `_collectProblems()` (a `_render` és a `_commit` is ezt használja), így az `unknown_type` szerkesztés és visszavonás után sem tűnik el.
2. `src/editor/props.js` `edActionBox`: az `alarm-list` minden elemen választható (a kártya mindenhol támogatja; nem harangon a kártya teljes listáját nyitja).
3. `src/editor/studio.js`: (a) `setHass` a `trackedEntities(this.cfg)` halmazt figyeli; (b) a palettás húzás `pointercancel`-re is lezárul (előnézet eltűnik, elem nem kerül fel), a `close()` is leveszi a figyelőt.
- Új böngészős teszt: `test_editor_review_fixes` (a három találat + a palettáról a rajzlapra húzás sikeres esete, ami eddig nem volt automatikusan tesztelve). CHANGELOG „Javítva”. Lefutott: `build.py`, `check.py`, `test.py` (92 egységteszt, 392 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:** rövid független utóellenőrzés erre a commitra (az M1/M2 gyakorlata szerint), valós HA-próba (tulajdonos), beolvasztás, kiadás v0.3.0.

## 2026-12-05 – Claude (Anthropic) – m3-szerkeszto – v0.3.0 kiadás előkészítése
**Állapot:** befejezve

**Elkészült:**
- Az utóellenőrzés (`docs/reviews/0.3.0-2026-12-05-2.md`, Gemini, `48e811a`) „elfogadva”, nyitott találat nincs; a PR #7 CI-je (build, szabályok, egységtesztek, HACS) zöld.
- ROADMAP: M3 ellenőrzési pont `[x]`, a kiadás pont nyitva. CHANGELOG `[0.3.0] – 2026-12-05 (M3)`. README állapot és jelvény v0.3.0 (HU, EN). Az MI-jelölés szövege igaz (a v0.3.0-t is független MI ellenőrizte).
- Ez a commit csak szöveget módosít; a kód és a dist nem változott.

**Következő lépés:**
1. A tulajdonos lehetőleg kipróbálja valós Home Assistantban (szerkesztő a kártyaablakból, Kész, mentés; Companion app / tablet), majd beolvasztja a PR #7-et a `main`-be (saját PR-t ügynök nem olvaszt be).
2. Utána: GitHub Release `v0.3.0` a `main`-ről, `dist/ha-hvac-drawer.js` csatolva; ROADMAP „Kiadás v0.3.0” és az M3 fejléc `[x]`. Majd M4 új ágon.

## 2026-12-05 – Claude (Anthropic) – m3-lezaras – v0.3.0 kiadás, M3 lezárása
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A tulajdonos beolvasztotta a PR #7-et (`b3830a5`). A `main`-en lefutott: `build.py --check`, `check.py`, `test.py` (92 egységteszt, 392 böngészős ellenőrzés) – mind zöld.
- GitHub Release `v0.3.0` a `main`-ről (`b3830a5`), csatolva: `dist/ha-hvac-drawer.js` (277 990 bájt). Kiadási jegyzet a CHANGELOG alapján.
- ROADMAP: M3 és a „Kiadás v0.3.0” pont `[x]`.

**Tudnivaló a következőnek:**
- Nyitva maradt az M3-ból: valós Home Assistant próba (szerkesztő a kártyaablakból, mentés, Companion app, tablet) — ROADMAP M3 `[ ]` pont, a tulajdonos visszajelzését ide érdemes gyűjteni.
- Következő mérföldkő: M4 (ikonkészlet bővítés, saját SVG szimbólum import engedélylistás tisztítással), új ágon (`m4-<rovid-nev>`), friss `main`-ből. Az SVG-importnál az AGENTS.md biztonsági szabályai és a REVIEW.md B pontja kötelezők (rosszindulatú SVG minták tesztje).

## 2026-12-05 – Gemini (Google) – issue-9-sugo-utmutato – Súgó és használati útmutató (#9)
**Állapot:** befejezve

**Elkészült:**
- **Használati útmutató (`docs/GUIDE.md`)**: teljes, kezdőknek szóló magyar útmutató + angol összefoglaló (`#english-guide`), amely lefedi a HACS/manuális telepítést, frissítést, eltávolítást, az első egyszerű fűtőkör összerakását lépésről lépésre (YAML-lel és kitalált entitásokkal), a grafikus szerkesztő kezelését, billentyűparancsokat, érintéses használatot, entitáskötést és `defaultLook`/`state_rules` szabályokat, kattintási műveleteket és `confirmation`-t, riasztásokat és munkamenet-szintű nyugtázást, 4 gyakori receptet (`examples/hybrid-heating.yaml`-re építve), mind a 18 hibakód táblázatát, hibaelhárítást és GYIK-et.
- **Képernyőképek (`docs/img/`)**: elkészült kitalált adatokkal világos és sötét témában a `guide-simple-heating-{light,dark}.png` és a `guide-editor-help-{light,dark}.png`.
- **`README.md`**: hivatkozások a `docs/GUIDE.md`-re a magyar `Első kártya` és `Dokumentáció` részekben, valamint az `English summary`-ban; az MI-jelölés változatlanul megmaradt.
- **Kártyán belüli súgó (`src/editor/studio.js`, `src/editor/styles.js`, `src/i18n.js`)**: `?` gomb az eszköztáron (`data-act="help"`, `aria-expanded`, `aria-controls`), `F1` / `?` és `Escape` billentyűkezelés fókusz-visszaadással, `.help` súgópanel rövid tippekkel, `<kbd>` billentyűparancsokkal (sötét/világos témában is kontrasztos háttérrel), kattintásra nyíló GitHub útmutató-linkkel (`target="_blank" rel="noopener noreferrer"`) és MI-jelöléssel.
- **Mezőszintű segítség (`src/editor/props.js`, `src/editor/styles.js`, `src/i18n.js`)**: `.fld-help` + `aria-describedby` a szimbólum, cső, felirat, harang és rajzlap fontosabb mezőinél (HU + EN).
- **Szabályellenőrzés (`tools/check.py`)**: az `URL_OK` engedélylistába bekerült az egyetlen fix, kattintásra nyíló GitHub útmutató URL (`https://github.com/nomadbeni/ha-hvac-drawer/blob/main/docs/GUIDE.md`).
- **Tesztek (`test/unit/i18n.test.mjs`, `test/browser_test.py`)**: az összes új `ed.help.*` és `ed.fhelp.*` kulcs ellenőrzése, valamint `test_editor_help` (390 és 1366 px, világos/sötét, HU/EN, billentyűzet, `aria`, fókusz, hálózati kérés = 0, nincs vízszintes túlcsordulás).
- **Build és ellenőrzés**: `tools/build.py`, `tools/check.py`, `tools/test.py` mind zöld (93 egységteszt, 535 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt / következő lépés:**
- Független MI-ellenőrzés (`docs/REVIEW.md`) és tulajdonosi jóváhagyás a PR beolvasztása előtt.

## 2026-12-05 – Claude (Anthropic) – m4-ikonok – M4 ikonkészlet bővítés és saját SVG import
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- 3. szimbólumkészlet (`src/symbols/library3.js`, 11 típus): légkezelő keret, tűzvédelmi csappantyú, 3 csatornaérzékelő, kompresszor, VRF beltéri, távfűtési hőközpont, vízlágyító, gázmérő, villanyóra. HU/EN név, paletta-kategória, galéria (69 típus), egységteszt, `docs/SYMBOLS.md`, `docs/CONFIG.md` táblázat.
- Saját SVG szimbólum (`src/symbols/custom.js`, nincs DOM, nincs `DOMParser`): kis XML-olvasó, elem- és attribútum-engedélylista, a jelölést csak ellenőrzött értékekből írja újra. `custom_symbols` konfigurációs kulcs, a típus `custom_<id>`. Szerkesztő: importálás gomb a palettán, saját csoport, „×” törlés (használatban nem engedi), visszavonható.
- Hatókör (scope): a saját definíciók konfigurációnként élnek (`config.customDefs`); `useCustomSymbols()` köré tekeredik a felépítés (`svgBuildScene`, `setConfig` szűrő, a szerkesztő nyitása/rajzolása), előző állapot visszaállítással. Két kártya azonos `id`-vel is más rajzot használ (böngészős teszt).
- Tesztek: `test/unit/custom.test.mjs` (rosszindulatú minták, entitás-trükkök, zajvizsgálat, korlátok, scope), `test_custom_symbols` (böngésző: hostile SVG, nincs külső kérés, nincs beinjektált kód, importálás/törlés/visszavonás a szerkesztőben). Lefutott: `build.py`, `check.py`, `test.py` (egység + 558 böngészős ellenőrzés, 0 hiba).

**Döntések / eltérések:**
- A „szűrő szennyezettség-jelzéssel” nem lett külön típus: `filter` + `state_rules` (pl. dP `above`) elég; ezt a SYMBOLS.md írja.
- A saját SVG a konfigurációban szövegként tárolódik (YAML-ban többsoros blokk), mérete 32 KB-ig; a hibalistában az eltávolított részek `svg_removed` figyelmeztetésként jelennek meg.
- `fill`/`stroke` kulcsszavak (`active`, `ink`, `body`, …) a kártya témájához kötnek; a gyökér alapkitöltése `--hd-ink`, hogy sötét témában is látszódjon.
- A képernyőképek közül csak a szimbólumgalériát frissítettem (az új típusok miatt).

**Nyitva maradt:**
- Független ellenőrzés (`docs/reviews/0.4.0-*.md`), különös figyelemmel a `custom.js` tisztítóra (kerülő utak: entitások, szokatlan tag-szintaxis, attribútum-trükkök) és a scope kezelésre.
- Verziószám (0.4.0), CHANGELOG fejléc, README állapot és kiadás: az ellenőrzés és a tulajdonosi jóváhagyás után.
- Valós HA-ban nem próbáltam: importálás fájlválasztóval a kártyaablakban, nagyobb saját SVG a konfigurációs mentésnél.

**Döntésre vár (tulajdonos):** nincs.

## 2026-12-05 – Gemini (Google) – m4-ikonok – Az M4 ellenőrzés megjegyzéseinek javítása (H1–H3)
**Állapot:** befejezve

**Elkészült** (`docs/reviews/0.4.0-2026-12-05.md`, elfogadva megjegyzésekkel; mindhárom találat javítva):
1. **H1 (`src/symbols/custom.js`, `src/editor/studio.js`):** a `sanitizeSvg()` most kanonikus, megtisztított `<svg>` szöveget is visszaad (`cleanSvg`), amely csak az ellenőrzött elemekből és attribútumokból épül fel (`active` és `var(--hd-…)` színértékekkel, így újra-szanitizáláskor változtatás nélkül átmegy). Az `_importSvg()` ezt a `cleanSvg` értéket menti a `custom_symbols` listába az eredeti nyers bemenet helyett, így tiltott tartalom (`<script>`, `onload`, külső URL) a konfigurációba/exportba sem kerül be.
2. **H2 (`src/symbols/custom.js`):** a `CUSTOM_MAX_BYTES` (32 KiB) korlátot a `customByteLength()` UTF-8 bájthosszal ellenőrzi (`TextEncoder`, tartalékként kézi UTF-8 számítás), nem `s.length` UTF-16 kódegység-számmal; a visszaadott `cleanSvg` bájthosszát is ellenőrzi.
3. **H3 (`docs/CONFIG.md`):** a dokumentum forráslistája kiegészítve a `src/symbols/library3.js` és `src/symbols/custom.js` fájlokkal.
- Új tesztek: `test/unit/custom.test.mjs` (`cleanSvg` tisztítás + round-trip, több-bájtos UTF-8 bájthossz-határ) és `test/browser_test.py` (`test_custom_symbols` ellenőrzi, hogy a szerkesztő által tárolt SVG mentes a tiltott részektől). `CHANGELOG.md` kiegészítve.
- Lefutott: `build.py`, `check.py`, `test.py` (105 egységteszt, 559 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:** rövid független utóellenőrzés erre a javításra, valós HA-próba (tulajdonos), majd beolvasztás és `v0.4.0` kiadás.

## 2026-12-05 – Gemini (Google) – m4-ikonok – v0.4.0 kiadás előkészítése
**Állapot:** befejezve

**Elkészült:**
- A független utóellenőrzés (PR #12 hozzászólás, `9bbbfff`, GPT-6) mindhárom korábbi észrevételt (H1–H3) lezártnak minősítette; blokkoló hiba nincs, verdikt: „elfogadva megjegyzésekkel” (az egyetlen megjegyzés a CI `--unit-only` módja).
- Verziószám frissítve `0.4.0`-ra (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` fejléc `[0.4.0] – 2026-12-05 (M4)`, `README.md` jelvény és állapot (HU/EN), `ROADMAP.md` ellenőrzési pont `[x]`, a kiadás pont nyitva.

**Következő lépés:**
1. Tulajdonosi jóváhagyás és PR #12 beolvasztása a `main`-be (saját PR-t ügynök nem olvaszt be).
2. Utána: GitHub Release `v0.4.0` a `main`-ről, `dist/ha-hvac-drawer.js` csatolva; ROADMAP „Kiadás v0.4.0” és az M4 fejléc `[x]`.
3. M5 (Tessera kijelzők) csak a tulajdonos út-döntése után indul (`ROADMAP.md` M5).

## 2026-12-05 – Gemini (Google) – m4-lezaras – M4 lezárása, v0.4.0 kiadva
**Állapot:** befejezve

**Elkészült:**
- A tulajdonos beolvasztotta a PR #12-t a `main`-be (`13d9dc2`), jóváhagyásával elkészült a `v0.4.0` GitHub Release (`dist/ha-hvac-drawer.js` csatolva).
- `ROADMAP.md` M4 fejléc és kiadás pont `[x]`.

**Tudnivaló a következőnek:**
- Következő mérföldkő: **M5 – Tessera kijelzők (v0.5.0)** — **indulás csak a tulajdonos út-döntése után** (`ROADMAP.md` M5, `docs/ARCHITECTURE.md` 7. pont: A kép-entitás / B Tessera oldal export / C mindkettő / D Tessera-fejlesztési javaslat), vagy ha a tulajdonos előrehozza, **M6 – 1.0 (stabil)**.
- Valós Home Assistant próbák továbbra is nyitva (szerkesztő, saját SVG fájlimport, Companion app / tablet).

## 2026-12-05 – Gemini (Google) – m5-tessera – M5 Tessera kijelzők (kompakt séma export + specifikáció)
**Állapot:** elkezdve

**Terv:** a tulajdonos döntése (2026-12-05): **natív LVGL Tessera Plugin (kompakt séma, ≤ 1280 B, külön tárolóban) + export a `ha-hvac-drawer` szerkesztőből**. A Tessera aktuális képességeinek újraellenőrzése megtörtént (`MaxGramser/homeassistant_espscreen` Plugin API 0.31, `MaxGramser/tessera-plugins`, `OPTIONS_BYTES = 1280`, `kind: entity` opciók). Ebben az ágban elkészül a tiszta `src/editor/tessera.js` kompakt exportáló (`hvac-tessera-v1`), a szerkesztő Import/Export panelének Tessera nézete (bájtkorlát-mérő, entitás-kiosztás `e1`..`e12`, figyelmeztetések, másolás/letöltés), a teljes formátum-specifikáció (`docs/TESSERA.md`), valamint egység- és böngészős tesztek.

## 2026-12-05 – Gemini (Google) – m5-tessera – M5 Tessera kompakt séma export (ha-hvac-drawer rész)
**Állapot:** befejezve (független ellenőrzésre vár; a külön C++ Tessera plugin tároló külön lépés)

**Elkészült:**
- **Tessera újraellenőrzés és tulajdonosi döntés:** a Tessera már hivatalos Plugin rendszert kínál (`MaxGramser/tessera-plugins`, Plugin API `0.31`, a `0.4.87` óta minden alkalmazásban aktív) natív C++/LVGL csempékkel, teljes képernyős kártyákkal (`tessera::Card`), több `kind: entity` opcióval és `tessera::action` vezérléssel (`OPTIONS_BYTES = 1280`). A tulajdonos a **natív LVGL Tessera Plugin (külön tárolóban) + kompakt séma export a `ha-hvac-drawer` szerkesztőből** utat választotta (`ROADMAP.md`, `docs/ARCHITECTURE.md` frissítve).
- **Tiszta exportáló modul (`src/editor/tessera.js`, `tools/build.py` `ORDER` + `PURE`):** `edExportTessera(rawConfig)` és `edParseTessera(schema)`. A teljes rajzot 0–100 egész koordinátás, pontosvesszővel tagolt `hvac-tessera-v1` (`v1;P:…;S:…;L:…;B:…`) formátumra alakítja, mind a 69 beépített szimbólumot 19 LVGL rajzkategóriába képezi le (`custom_*` → `cu` figyelmeztetéssel), prioritási sorrendben deduplikálva legfeljebb 12 entitást oszt ki (`e1`–`e12`), szűri a felirat-mértékegységeket (elválasztó-injektálás ellen), pontos UTF-8 bájthosszt mér a teljes Tessera `options` JSON-ra, és 1280 B felett fokozatosan ritkítja az alacsonyabb prioritású elemeket.
- **Szerkesztő UI (`src/editor/studio.js`, `src/editor/styles.js`, `src/i18n.js`):** az Import/Export panel Formátum választójában megjelent a **Tessera (kompakt séma)** opció; élő bájtkorlát-mérőt (`Séma: X B · Összesen: Y / 1280 B`), figyelmeztetéseket és `e1`–`e12` entitás-kiosztás táblázatot mutat; a Másolás a `schema` szöveget másolja, a Letöltés a teljes `hvac-drawer-tessera.json` csomagot menti; importálás és fájlmegnyitás ebben a módban le van tiltva. Teljes HU/EN fordítás.
- **Dokumentáció:** új specifikáció [`docs/TESSERA.md`](TESSERA.md), frissítve: `docs/CONFIG.md`, `docs/ARCHITECTURE.md`, `ROADMAP.md`, `README.md`, `CHANGELOG.md` (`[0.5.0] – kiadatlan`).
- **Tesztek:** 6 új egységteszt (`test/unit/tessera.test.mjs`) és új böngészős teszt (`test_editor_tessera_export`, 1366px light HU és 390px dark EN). Lefutott: `build.py`, `check.py`, `test.py` — **111 egységteszt és 577 böngészős ellenőrzés, 0 hiba**.

**Nyitva maradt:**
- Külön GitHub tárolóban a C++/LVGL Tessera plugin (`tessera-hvac-drawer`, MIT licenc, `docs/TESSERA.md` alapján) elkészítése és tesztelése a Tessera WASM előnézetével (`preview.py`) és valós ESP32 kijelzőn (tulajdonos).
- Független MI-ellenőrzés (`docs/reviews/0.5.0-*.md`), majd verzióemelés (`0.5.0`), beolvasztás és kiadás tulajdonosi jóváhagyással.

**Tudnivaló a következőnek:**
- A `src/version.js` szándékosan `0.4.0` maradt az ellenőrzés lezárásáig (a `CHANGELOG.md`-ben `[0.5.0] – kiadatlan` került a `[0.4.0]` fölé).
- A `docs/TESSERA.md` tartalmazza a teljes `hvac-tessera-v1` drótformátumot és a 19 szimbólumkódot, amelyre a külön `tessera-hvac-drawer` C++ plugin közvetlenül ráépülhet.

## 2026-12-05 – Gemini (Google) – m5-tessera – Az M5 független ellenőrzés (PR #14) találatainak javítása
**Állapot:** befejezve (utóellenőrzés és P2 paritási javítás kész, beolvasztva tulajdonosi jóváhagyással)

**Elkészült** (PR #14 független review mind az 5 találata — 4× P1, 1× P2 — és az utóellenőrzés P2 parser-paritási megjegyzése javítva):
1. **P1 (cső > 8 pont):** `tesseraSplitPipePoints()` a 8-nál több nem kollineáris pontot tartalmazó csöveket automatikusan átfedő, legfeljebb 8 pontos szakaszokra bontja (`TESSERA_MAX_PIPE_PTS = 8`); `edParseTessera` is elutasítja a 8-nál több pontos nyers rekordot. Egységteszt mindkét repóban.
2. **P1 (rekorddarabszám-korlátok):** `TESSERA_MAX_PIPES = 24`, `TESSERA_MAX_SYMBOLS = 24`, `TESSERA_MAX_LABELS = 16`, `TESSERA_MAX_BELLS = 6` érvényesítve az exportálóban (szimbólumoknál az entitással/riasztással bíró elemek megmaradnak a nem kötöttek előtt), túllépéskor `pruned` figyelmeztetéssel. Mind a 4 határérték tesztelve (határ és határ+2).
3. **P1 (`perform-action`):** az exportáló nem bocsát ki `p` műveletkódot; `perform-action`/`call-service` esetén `n` kerül ki és `unsupported_action` figyelmeztetés jelenik meg (HU/EN). A `edParseTessera` és a C++ `hvac_schema.h` is elutasítja a `p` műveletkódot.
4. **P1 (`light` és nem támogatott domainek):** `TESSERA_ALLOWED_DOMAINS` pontosan megegyezik a `tessera-plugin.yaml` 8 domainjével (`switch`, `binary_sensor`, `sensor`, `climate`, `fan`, `valve`, `water_heater`, `input_boolean`); más domain (pl. `light`) nem kap `e1`–`e12` helyet és `unsupported_domain` figyelmeztetést ad (HU/EN).
5. **P2 (1024 B puffer vs 1280 B keret):** az exportáló egyszerre ellenőrzi `totalOptionBytes <= 1280` ÉS `schemaBytes <= 1023` feltételeket; a `tessera-hvac-drawer` C++ puffere `schema_str_[1280]`-ra bővült.
6. **P2 (utóellenőrzés – parser-paritás):** `edParseTessera()` szigorú `0–100` koordináta, `0–3` forgatás, `0–4` tizedesjegy, üres mező, 1 karakteres közeg, 2 karakteres szimbólumkód és max 12 harang-entitás ellenőrzéssel egyezik a C++ parserrel.
- `docs/TESSERA.md` és `CHANGELOG.md` frissítve; mindkét repó tesztjei kiegészítve (`115` egységteszt, `577` böngészős ellenőrzés, `tessera-hvac-drawer` C++17 CI zöld).

## 2026-12-05 – Gemini (Google) – main – v0.5.0 kiadás, M5 lezárása
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- PR #14 beolvasztva a `main`-be (`5480de1`), régi ágak törölve, `#4` és `#10` issue lezárva.
- Verziószám `0.5.0`-ra emelve (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` `[0.5.0] – 2026-12-05 (M5)`, `README.md` (HU/EN) és `ROADMAP.md` M5 `[x]` frissítve.
- GitHub Release `v0.5.0` kiadva a `main`-ről a `dist/ha-hvac-drawer.js` csatolmánnyal.

**Tudnivaló a következőnek:**
- Következő mérföldkő: **M6 – 1.0 (stabil)** (100+ elemes teljesítménymérés, akadálymentességi átnézés, séma rögzítése és migrációs tesztek, teljes HU/EN dokumentáció, HACS alapértelmezett tároló döntés).
- Nyitva maradt tulajdonosi próbák: valós Home Assistant próba (M3/M4) és valós Tessera ESP32 kijelzős próba (`nomadbeni/tessera-hvac-drawer`, M5).

## 2026-12-05 – Gemini (Google) – m6-stabil – M6 1.0 (stabil)
**Állapot:** elkezdve

**Terv:** a tulajdonos kérésére („jöhet az m6. Ne küld be az alapértelmezett hacs tárolókhoz”) indul az M6 mérföldkő a `m6-stabil` ágon:
1. HACS alapértelmezett tárolókhoz való beküldés elvetése (tulajdonosi döntés: marad egyéni tárolóként, `ROADMAP.md` és `ARCHITECTURE.md` rögzíti).
2. Teljesítménymérés 100+ elemmel (120+ elemes valósághű gépészeti tesztséma, 1 mp-es frissítés, falitablet 768 px + CPU lassítás Playwright mérés, esetleges szűk keresztmetszetek javítása, automatikus teljesítményteszt).
3. Akadálymentességi átnézés (kártya, SVG, riasztáslista, grafikus szerkesztő: ARIA, billentyűzet, fókuszkezelés, kontraszt, `prefers-reduced-motion`, nem csak színbeli jelzés), talált hiányosságok javítása és automatikus tesztek.
4. Séma (`schema: 1`) rögzítése és migrációs / visszafelé kompatibilitási tesztek (`migrateConfig`, hiányzó / régi / jövőbeli sémaverzió, v0.1–v0.5 konfigurációk, ismeretlen kulcsok, prototípus-szennyezés).
5. Teljes HU/EN dokumentáció és GYIK átnézése és kiegészítése (`README.md`, `docs/GUIDE.md`, `docs/CONFIG.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`).
6. Független ellenőrzésre előkészített PR a `main`-be (`src/version.js` a független ellenőrzés lezárásáig `0.5.0` marad, a `CHANGELOG.md`-ben `[1.0.0] – kiadatlan`).

## 2026-12-05 – Gemini (Google) – m6-stabil – M6 1.0 (stabil)
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- **HACS alapértelmezett lista döntés:** a tulajdonos döntése alapján a tároló nem kerül beküldésre a HACS alapértelmezett tárolói közé, marad egyéni tárolóként (Custom repository, kategória: Dashboard) telepíthető (`ROADMAP.md`, `docs/ARCHITECTURE.md` döntési napló, `docs/GUIDE.md` GYIK).
- **Teljesítménymérés 100+ elemmel (`test/fixtures/hybrid.js` `stress`, `test/browser_test.py` `test_performance_stress`):** 142 elemes valósághű séma (40 cső, 50 szimbólum, 36 felirat, 10 szöveg, 6 harang + 30 független entitás), 768×1024 px falitablet nézet, 4× CPU lassítás (CDP `Emulation.setCPUThrottlingRate`). Két kisebb optimalizálás: `Intl.NumberFormat` gyorsítótár (`src/format.js`, max. 32 bejegyzés) és diff alapú attribútumírás a csöveken (`svgSetAttr`, `src/render/svg.js`). Mért eredmények: kezdeti felépítés ~116 ms, 30 nem érintett entitás frissítése ~0,57 ms (0 teljes és 0 részleges újrarajzolás), 60 db 1 mp-es frissítés (5 entitás + periodikus riasztás) átlag ~0,48 ms, p95 ~1,5 ms, max ~3,2 ms (60 fps kereten belül, legfeljebb 6 érintett elem).
- **Akadálymentességi átnézés és javítások (`src/render/svg.js`, `src/card.js`, `src/render/alarm_ui.js`, `src/render/styles.js`, `src/editor/studio.js`, `test_accessibility`):** díszítő SVG rétegek (`g.pipes`, `.sym .art/.ovl`, `.bell .bell-art`) és az összesítő harang számlálója `aria-hidden="true"`, kártyacím `role="heading" aria-level="2"`, `aria-expanded` + `aria-controls="hd-alarm-list"` az összesítő harangon, `aria-expanded` + `aria-controls="ed-io-panel"` a szerkesztő IO gombján, tartalék dialógus `aria-modal="true"`, rajzlap `role="region"`, kontrasztosabb figyelmeztetés tartalékszín (`#c76b00`).
- **Séma rögzítése és migrációs tesztek (`src/config.js`, `test/unit/migration.test.mjs`, `docs/ARCHITECTURE.md`, `docs/CONFIG.md`):** `schema: 1` rögzítve az 1.x verziókhoz; táblavezérelt, nem mutáló és prototípus-biztos `migrateConfig()` futtató (`CFG_MIGRATIONS`); 6 új migrációs és visszafelé kompatibilitási egységteszt (v0.1–v0.5 konfigurációk, többlépcsős migráció, jövőbeli/hibás sémaverzió).
- **Teljes HU/EN dokumentáció és GYIK (`docs/GUIDE.md`, `docs/CONFIG.md`, `CHANGELOG.md`):** `GUIDE.md` frissítve az 1.0 szintre (minden hibakód a 3 saját SVG kóddal együtt, saját SVG import, Tessera export, teljesítmény, akadálymentesség, `schema: 1` kompatibilitás, teljes HU GYIK és EN FAQ); `CONFIG.md` angol összefoglaló kiegészítve; `CHANGELOG.md` `[1.0.0] – kiadatlan (M6 – stabil)` szakasszal bővítve.

**Nyitva maradt:**
- Független MI-ellenőrzés (`docs/reviews/1.0.0-*.md`), majd tulajdonosi jóváhagyással verzióemelés `1.0.0`-ra (`src/version.js`, `dist/ha-hvac-drawer.js`, `README.md`, `CHANGELOG.md` dátum), PR beolvasztása és `v1.0.0` GitHub Release.
- Valós Home Assistant és valós Tessera ESP32 kijelzős próbák (tulajdonos).

**Tudnivaló a következőnek / az ellenőrzőnek:**
- A `src/version.js` szándékosan `0.5.0` maradt a független ellenőrzés lezárásáig (a `CHANGELOG.md`-ben `[1.0.0] – kiadatlan (M6 – stabil)` áll a `[0.5.0]` fölött).
- A teljesítménymérés headless Chromiumban 4× CPU-lassítással futott (valós falitablet hardveren a tulajdonos próbája egészíti ki).

**Döntésre vár (tulajdonos):** nincs (a HACS alapértelmezett lista elvetése rögzítve).

## 2026-12-05 – Gemini (Google) – feat-modern-symbols – Modern (2.5D HMI) szimbólumstílus és szerkesztői stílusváltó
**Állapot:** elkezdve

**Terv:** a tulajdonos kérésére választható szimbólumstílus (`options.symbol_style: "flat" | "modern"`, alapértelmezett `"flat"` a visszafelé kompatibilitásért) bevezetése. Mind a 69 beépített szimbólum megkapja a modern 2.5D rétegzett HMI rajzot (`src/symbols/modern.js`, tiszta SVG, CSS-változókkal, külső kép és `url()` nélkül, a meglévő méretekkel és csatlakozási pontokkal), és a szerkesztő kártyabeállításaihoz (+ gyorspanelhez) bekerül a stílusváltó mező, amely élőben frissíti a rajzlapot és a szimbólumpalettát is.

## 2026-12-05 – Gemini (Google) – feat-modern-symbols – Modern (2.5D HMI) szimbólumstílus és szerkesztői stílusváltó
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- **Konfiguráció és stílus-nyilvántartás (`src/config.js`, `src/symbols/index.js`, `src/render/svg.js`, `src/render/styles.js`, `tools/build.py`):**
  - Új opcionális mező: `options.symbol_style: "flat" | "modern"` (alapértelmezett `"flat"`, visszafelé kompatibilis, érvénytelen értéknél `bad_value`).
  - `registerSymbolStyle(style, type, drawFn)` és `symbolDraw(type, params, style)` az alapértelmezett `flat` rajzra való automatikus visszaeséssel (a saját `custom_symbols` ikonok érintetlenek maradnak).
  - Modern 2.5D HMI CSS-változó paletta (`--hd-m-*`, HA témából `--hd-symbol-m-*` néven felülírható).
- **Teljes modern ikonkészlet (`src/symbols/modern.js`, 69/69 szimbólum):**
  - Mind a 3 készlet összes beépített szimbóluma (1. készlet: 21, 2. készlet: 37, 3. készlet: 11) megkapta a 2.5D rétegzett HMI rajzot a meglévő méretek és csatlakozási pontok megtartásával, kizárólag CSS-változókkal (`url()` és beégetett színek nélkül). A `pump` járókereke `hd-spin` osztállyal járáskor forog.
- **Szerkesztői stílusváltó (`src/editor/props.js`, `src/editor/editor.js`, `src/editor/studio.js`, `src/i18n.js`):**
  - „Szimbólumstílus” (`Klasszikus (lapos)` / `Modern (2.5D HMI)`) választómező a Lovelace kártyaszerkesztő gyorspanelén és a teljes képernyős rajzfelület Kártya beállításai panelén is; váltáskor a rajzlap és a teljes szimbólumpaletta (valamint a húzás előnézete) azonnal frissül. Teljes HU/EN fordítás.
- **Tesztek és dokumentáció:**
  - `test/unit/symbols.test.mjs` (mind a 69 modern szimbólum biztonsági, CSS-változó, `hd-spin` és `manifold` tesztje), `test/unit/config.test.mjs`, `test/unit/alarms.test.mjs`, `test/unit/migration.test.mjs`.
  - `test/gallery.html` (`?style=modern` paraméter) és `test/browser_test.py` (`test_symbol_style`: 69 modern szimbólum galériateszt + gyorspanel és stúdió élő stílusváltás).
  - Dokumentáció frissítve: `docs/SYMBOLS.md`, `docs/CONFIG.md`, `CHANGELOG.md`.
  - Lefutott: `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (**123 egységteszt, 626 böngészős ellenőrzés, 0 hiba**).

**Nyitva maradt:**
- Független ellenőrzés és PR a `main`-be tulajdonosi jóváhagyással.

## 2026-12-05 – Gemini (Google) – main – M6 és modern stílus független ellenőrzések megjegyzéseinek javítása
**Állapot:** befejezve (v1.0.0 kiadásra kész, tulajdonosi jóváhagyásra vár)

**Elkészült:**
- **M6 ellenőrzés (`docs/reviews/1.0.0-2026-12-05-gpt6.md`, GPT-6, elfogadva megjegyzésekkel):** mindkét P2 megjegyzés (H1: fallback dialógus fókuszcsapda és fókusz-visszaállítás + böngészős teszt; H2: `docs/GUIDE.md` magyar bevezető `schema: 1, 1.0`) javítva és a PR #16 (`7e6829f`) beolvasztásával a `main`-be került; a második ellenőrzés (`1.0.0-2026-12-05-gpt6-modern.md`) mindkettőt ✅ javítottnak minősítette.
- **Modern 2.5D stílus ellenőrzése (`docs/reviews/1.0.0-2026-12-05-gpt6-modern.md`, GPT-6, elfogadva megjegyzésekkel):** mindkét fennmaradó megjegyzés javítva:
  - **H1 (P2):** `src/render/styles.js` — a `--hd-m-hot`, `--hd-m-warm`, `--hd-m-amber`, `--hd-m-cool` és `--hd-m-cyan` tokenek `var(--hd-symbol-m-*, #…)` felülírásra kötve, összhangban a `docs/SYMBOLS.md` leírásával.
  - **H2 (P3):** `docs/CONFIG.md` — a forráslista kiegészítve a `src/symbols/modern.js` fájllal.
- `CHANGELOG.md` kiegészítve a négy javítással; `dist/ha-hvac-drawer.js` újraépítve.

**Nyitva maradt / következő lépés:**
- Tulajdonosi jóváhagyás a `v1.0.0` kiadásra: verzióemelés `1.0.0`-ra (`src/version.js`, `dist/ha-hvac-drawer.js`), `CHANGELOG.md` dátum, `README.md` (HU/EN) és `ROADMAP.md` M6 `[x]` frissítése, majd GitHub Release `v1.0.0` a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-05 – Gemini (Google) – main – v1.0.0 kiadás, M6 lezárása
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- Független ellenőrzések lezárva: GPT-6 (`docs/reviews/1.0.0-2026-12-05-gpt6.md` és `1.0.0-2026-12-05-gpt6-modern.md`, minden P2/P3 javítva) és Mistral (független áttekintés `main @ aa0877d`-re: 0 blokkoló hiba; biztonság, PII, működés, licenc, 69/69 szimbólum rendben; CI/HACS validáció zöld `df6fe85`-ön).
- Verziószám `1.0.0`-ra emelve (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` `[1.0.0] – 2026-12-05 (M6 – stabil)`, `README.md` (HU/EN jelvény, állapot, modern 2.5D stílus, Mistral az ellenőrzők között) és `ROADMAP.md` M6 `[x]` frissítve.
- GitHub Release `v1.0.0` kiadva a `main`-ről a `dist/ha-hvac-drawer.js` csatolmánnyal, régi merge-elt ágak (`m6-stabil`, `feat-modern-symbols`) törölve.

**Tudnivaló a következőnek:**
- Mind a 6 ütemezett mérföldkő (M0–M6) lezárult, a `schema: 1` rögzített az 1.x verziókhoz.
- Nyitva maradt tulajdonosi próbák: valós Home Assistant próba (szerkesztő, saját SVG, modern stílus, falitablet) és valós Tessera ESP32 kijelzős próba (`nomadbeni/tessera-hvac-drawer`).
- További bővítésekhez lásd a `ROADMAP.md` „Ötletek (nem ütemezett)” listáját.

## 2026-12-07 – Gemini (Google) – fix-v1-0-1-review – Kódátvizsgálási megjegyzések javítása
**Állapot:** befejezve (PR / független ellenőrzés és tulajdonosi jóváhagyás előtt)

**Elkészült:**
- `src/rules.js`: `heat` `device_class` felvétele a `RULE_PROBLEM_CLASSES` listába (paritás a Tessera pluginnal; automatikusan érvényes a szimbólum alapértelmezett `fault` megjelenésére és a `src/alarms.js` riasztásaira is).
- `src/config.js`: `url` action `url_path` mezője mostantól a biztonságos relatív `/`-es útvonalakat is elfogadja (`//`, `\` és szóköz továbbra is tiltva).
- `src/actions.js`: `alarm-list` action tiszteletben tartja a `confirmation` beállítást; billentyűzetről elérhető a `hold_action` (`Shift+Enter`/`Shift+Space`) és a `double_tap_action` (`Alt+Enter`/`Alt+Space`).
- `src/render/alarm_ui.js`, `src/card.js`: a riasztáslista szignatúra-ellenőrzéssel elkerüli a felesleges DOM-újjáépítést változatlan riasztásállapot mellett (fókusz és kattintás megmarad), és biztonságos `data-key` egyeztetéssel állítja vissza a fókuszt; bezáráskor `_hdSig` törlődik.
- `src/render/svg.js`: `innerHTML` kommentek pontosítva (beépített és engedélylistásan szanitizált saját szimbólumok).
- `src/symbols/custom.js`: `customPorts` >8 port esetén `too_many`, érvénytelen `dir` esetén `bad_value` figyelmeztetést jelez (az `"e"` tartalék megtartásával).
- `src/editor/yaml.js`: UTF-8 bájtszámláló pontosítva a surrogate párokra (4 bájt).
- **2. review kiegészítések (HA-02, HA-01/TES-07, CI):**
  - `src/actions.js`, `src/card.js`, `src/render/styles.js`, `src/i18n.js`: `internal` módban a sikertelen `hass.callService` hívás (szinkron kivétel vagy elutasított Promise) látható `role="alert"` sávban (`.action-err`, 6 mp után eltűnik) jelenik meg és `hvac-drawer-action-error` eseményt küld, konzolhiba nélkül.
  - `src/editor/tessera.js`, `src/i18n.js`, `docs/TESSERA.md`: bővített Tessera-export figyelmeztetések az elhagyott statikus szövegekről (`texts_omitted`), felirat-előtagokról (`label_prefix_omitted`) és egyedi csőstílusokról (`pipe_style_omitted`).
  - `.github/workflows/validate.yml`: Playwright böngészős teszt (`browser` job) bekötve a GitHub Actions munkafolyamatba.
- Dokumentáció (`docs/CONFIG.md`, `docs/ARCHITECTURE.md`, `docs/GUIDE.md`, `docs/TESSERA.md`, `CHANGELOG.md`), egység- és böngészős tesztek bővítve, `dist/ha-hvac-drawer.js` újraépítve.
- Lefutott: `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (**125 egységteszt, 638 böngészős ellenőrzés, 0 hiba**).

**Nyitva maradt:**
- Független ellenőrzés és beolvasztás / `v1.0.1` kiadás a tulajdonos jóváhagyásával.
- A külön tárolóban lévő Tessera plugin (`nomadbeni/tessera-hvac-drawer`) javításai (pl. `rebuild()` parse-hibánál `doc_ = SchemaDoc{}`).

## 2026-12-07 – Gemini (Google) – main – v1.0.1 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A PR #17 (`88f5a27`) beolvasztva a `main` ágba; a második független review (2026-12-07) minden HA-oldali javítást elfogadott (0 új blokkoló hiba, 3/3 CI zöld: HACS, unit, Playwright).
- Verziószám `1.0.1`-re emelve (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.0.1] – 2026-12-07`) és `README.md` (HU/EN jelvény és állapot) frissítve.
- GitHub Release `v1.0.1` kiadva a `main`-ről a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-07 – Gemini (Google) – feat-din-symbols-rotation – DIN / EN ISO 14617 szimbólumkészlet bővítés és tetszőleges fokos forgatás
**Állapot:** elkezdve

**Terv:** a tulajdonos kérésére:
1. Tetszőleges szögű (°) elforgatás támogatása a szimbólumokon (`src/config.js`, `src/render/svg.js`, `src/editor/model.js`, `src/editor/props.js`, `src/i18n.js`): bármely valós fokérték elfogadása és `[0, 360)` tartományba normalizálása, forgatott befoglaló téglalap és portkoordináta-számítás, fokban megadható numerikus beviteli mező a szerkesztő tulajdonságpaneljén.
2. 4. szimbólumkészlet (`src/symbols/library4.js` + `src/symbols/modern.js`, 20 új típus): saját rajzú SVG szimbólumok a DIN 2481 / DIN EN ISO 14617 / DIN 1946 / VDI 3814 / DIN EN 62424 gépészeti SCADA jelképek mintájára (gyártói szimbólumkönyvtár másolása nélkül), `flat` és `modern` stílusban is, HU/EN fordítással, paletta-kategorizálással, Tessera leképezéssel, egység- és böngészős tesztekkel, dokumentációval.

## 2026-12-07 – Gemini (Google) – feat-din-symbols-rotation – DIN / EN ISO 14617 szimbólumkészlet bővítés és tetszőleges fokos forgatás
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült:**
- **Tetszőleges fokos (°) elforgatás:**
  - `src/config.js`: `symbols[].rotation` bármely valós számot elfogad fokban, `[0, 360)` tartományra normalizálva (pl. `45`, `-45` → `315`, `22.5`, `405` → `45`), csak nem szám értéknél jelez `bad_value` hibát.
  - `src/render/svg.js`: `svgExtents()` általános forgatott befoglaló téglalapot számol (`w|cos θ| + h|sin θ|`, `w|sin θ| + h|cos θ|`).
  - `src/editor/model.js`: `edSymRotation()`, `edLocalToWorld()`, `edBounds()`, `edRotate()`, `edMirror()` általános szögre átírva (port-illesztés, kijelölő keret, 90°-os gyorsforgatás és tükrözés bármely kiinduló szögről pontosan működik).
  - `src/editor/props.js`, `src/i18n.js`: a szimbólum tulajdonságpaneljén a `rotation` mező fokban megadható numerikus beviteli mező (`type="number"`, `step="1"`, HU/EN súgószöveggel).
- **4. szimbólumkészlet (+20 új típus → 89 beépített szimbólum):**
  - `src/symbols/library4.js` (`flat`) és `src/symbols/modern.js` (`modern` 2.5D HMI): saját rajzú, kizárólag CSS-változókat használó SVG szimbólumok a DIN 2481 / DIN EN ISO 14617 / DIN 1946 / VDI 3814 / DIN EN 62424 gépészeti SCADA jelképek mintájára (gyártói szimbólumkönyvtár másolása nélkül): `valve_4way`, `valve_ball`, `valve_butterfly`, `valve_solenoid`, `valve_pressure_reducing`, `dirt_separator`, `air_separator`, `pump_double`, `shell_tube_hx`, `boiler_solid`, `damper_motor`, `electric_duct_heater`, `dehumidifier`, `droplet_eliminator`, `mixing_box`, `co2_sensor`, `humidity_sensor`, `level_sensor`, `flow_meter`, `frost_thermostat`.
  - Bekötve: `tools/build.py` (`ORDER` + `PURE`), `src/rules.js` (`RULE_POSITION_TYPES` bővítve: `valve_4way`, `valve_butterfly`, `damper_motor`), `src/editor/model.js` (`ED_CATEGORIES`), `src/editor/tessera.js` (`TESSERA_SYMBOL_KIND`), `src/i18n.js` (HU/EN).
- **Dokumentáció és tesztek:**
  - Frissítve: `docs/SYMBOLS.md`, `docs/CONFIG.md`, `docs/GUIDE.md`, `README.md`, `CHANGELOG.md` (`[1.1.0] – kiadatlan`), `test/gallery.html` (89 szimbólum), `dist/ha-hvac-drawer.js`.
  - Tesztek bővítve: `test/unit/symbols.test.mjs`, `test/unit/config.test.mjs`, `test/unit/editor.test.mjs`, `test/unit/i18n.test.mjs`, `test/unit/tessera.test.mjs`, `test/browser_test.py` (89/89 flat és modern galéria + szerkesztő fokos rotáció bevitel).
  - Lefutott: `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (**125 egységteszt, 640 böngészős ellenőrzés, 0 hiba**).

**Nyitva maradt:**
- Független MI-ellenőrzés (`docs/REVIEW.md`), majd tulajdonosi jóváhagyással `v1.1.0` kiadás és beolvasztás a `main`-be.

## 2026-12-07 – Gemini (Google) – feat-din-symbols-rotation – PR #18 független ellenőrzés megjegyzéseinek javítása (P2-01, P2-02, dokumentáció)
**Állapot:** befejezve

**Elkészült:**
- **P2-01 (`src/editor/tessera.js`, `src/i18n.js`, `docs/TESSERA.md`):** a nem 90°-os többszörös szimbólumforgatásokra a Tessera exportáló `rotation_rounded` figyelmeztetést ad (`count` darabszámmal, HU/EN fordítással), jelezve a legközelebbi 90°-os lépésre való kerekítést.
- **P2-02 (`src/editor/tessera.js`, `src/i18n.js`, `docs/TESSERA.md`):** a `valve_4way` exportálásakor explicit `valve_4way_simplified` figyelmeztetés jelenik meg (HU/EN), jelezve, hogy a jelenlegi Tessera firmware-kompatibilitás miatt háromutú szelepként (`v3`) kerül átadásra.
- **Dokumentáció (`docs/CONFIG.md`):** a 16. szakasz „Amit a szerkesztő nem csinál” és a 17. angol összefoglaló elavult `0/90/180/270` forgatási leírása frissítve a tetszőleges fokos (°) forgatásra.
- **Tesztek (`test/unit/tessera.test.mjs`):** új egységtesztek a `22.5°`, `45°`, `90°`, `135°`, `270°`, `315°` szögekre és a `valve_4way_simplified` figyelmeztetésre.

## 2026-12-07 – Gemini (Google) – main – v1.1.0 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A PR #18 (`ec30c1b`) a független utóellenőrzés („Merge-re alkalmas”, 3/3 CI zöld: HACS, unit, Playwright) és tulajdonosi jóváhagyás után beolvasztva a `main` ágba.
- Verziószám `1.1.0`-ra emelve (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.1.0] – 2026-12-07`), `README.md` (HU/EN jelvény és állapot) és `docs/GUIDE.md` (szabad fokos forgatás említése) frissítve.
- GitHub Release `v1.1.0` kiadva a `main`-ről a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-08 – Gemini (Google) – feat-sensor-probe – Szenzor mérési pont (húzható beépítési pont)
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült:**
- **Konfiguráció (`src/config.js`):** új opcionális, `schema: 1`-kompatibilis `symbols[].probe: [x, y]` mező validációval (`bad_value` érvénytelen értékre).
- **SVG megjelenítés (`src/render/svg.js`, `src/render/styles.js`):** a `probe`-bal rendelkező szimbólumok aljától (`tap` csatlakozási pont, vagy alsó közép) szaggatott mérővezeték (`.probe-line`) és kontrasztos jelölőpont (`.probe-dot`) rajzolódik a beépítési helyre (világos/sötét témában és színes csöveken is látható, CSS-változókkal).
- **Szerkesztő modell (`src/editor/model.js`):** `ED_PROBE_TYPES`, `edHasProbeHandle()`, `edSymbolProbeOrigin()`, `edSnapProbe()` (automatikus illesztés csőszakaszra, portra, más eszközök szélére/közepére vagy rácsra), valamint `edMove`, `edRotate`, `edMirror` támogatás a `probe` koordinátára.
- **Grafikus szerkesztő UI (`src/editor/studio.js`, `src/editor/props.js`, `src/editor/styles.js`, `src/i18n.js`):** kijelölt szenzor alján megjelenő narancs húzható fogantyú (`.ed-probe`, illesztéskor zöld `.hot`), vászonhatáron belüli korlátozás, dupla kattintással törlés (visszavonható), valamint `Pont X` / `Pont Y` + törlés gomb a tulajdonságpanelen HU/EN fordítással.
- **Dokumentáció és tesztek:** `docs/CONFIG.md`, `CHANGELOG.md`, `test/unit/config.test.mjs`, `test/unit/editor.test.mjs`, `test/unit/i18n.test.mjs`, `test/browser_test.py` (`test_sensor_probe`), `dist/ha-hvac-drawer.js`.
- **Ellenőrzés:** `python3 tools/build.py`, `python3 tools/check.py` OK, `python3 tools/test.py` (**128 egységteszt, 648 Playwright böngészős ellenőrzés, 0 hiba**).

## 2026-12-08 – Gemini (Google) – feat-sensor-probe – PR #19 ellenőrzési megjegyzések javítása (P2-1, P2-2, P3)
**Állapot:** befejezve

**Elkészült:**
- **P2-1 (`src/editor/studio.js`):** a mérési pont húzása már a `_down()` eseménynél azonnal meghívja a `_capture(ev)` függvényt (a cső csúcspontokkal azonosan), így gyors, SVG-n kívüli húzásnál sem marad beragadt `drag` állapot.
- **P2-2 (`src/render/svg.js`):** a mérővezetékek és jelölőpontok külön `g.probes` SVG-rétegbe kerültek közvetlenül a `g.symbols` réteg fölé (`pipes` → `symbols` → `probes` → `labels` → `texts` → `bells`), így később kirajzolt szimbólumok soha nem takarják el a mérési pontot.
- **P3 (`test/unit/editor.test.mjs`, `test/browser_test.py`):** bővített egységtesztek több objektum együttes forgatására és tükrözésére, skálázott/tükrözött szenzorokra és visszavonás/újraalkalmazásra; bővített Playwright teszt a `g.probes` rétegsorrendre és a vásznon kívüli húzás korlátozására.

## 2026-12-08 – Gemini (Google) – main – v1.2.0 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A PR #19 (`a53412a`) a független utóellenőrzés (APPROVE) és a 6/6 zöld CI (HACS, unit, Playwright) után beolvasztva a `main` ágba; a P3 észrevételhez megnyílt az #20-as issue.
- Verziószám `1.2.0`-ra emelve (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.2.0] – 2026-12-08`) és `README.md` (HU/EN jelvény és állapot) frissítve.
- GitHub Release `v1.2.0` kiadva a `main`-ről a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-08 – Gemini (Google) – fix-issue-20-probe-obb – Mérési pont illesztése forgatott szimbólumok valódi kontúrjára (Issue #20)
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült:**
- `src/editor/model.js`: az `edSnapProbe()` 3. lépése a tengelypárhuzamos befoglaló téglalap (`edBounds("symbol", sym)`) helyett a szimbólumok valódi elforgatott (OBB) téglalapjának lokális koordináta-rendszerében számol (`-rad` visszaforgatás, `[-hw, hw] × [-hh, hh]` oldal- és középpont-illesztés vagy legközelebbi él/sarok vetítés, majd `+rad` visszatranszformálás világkoordinátába).
- `test/unit/editor.test.mjs`: új egységteszt (`edSnapProbe snaps to rotated symbol OBB contour, not AABB corner`) 45°-os, skálázott 45°-os és 90°-os `chiller` szimbólummal, amely igazolja a valódi forgatott kontúrra illesztést és hogy az AABB üres sarkában nem tapad hibásan.
- `dist/ha-hvac-drawer.js` újraépítve (`python3 tools/build.py`).
- **Ellenőrzés:** `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (**129 egységteszt, 650 Playwright böngészős ellenőrzés, 0 hiba**).

**Nyitva maradt:**
- Független ellenőrzés és PR beolvasztás a tulajdonos jóváhagyásával (`Closes #20`).

## 2026-12-08 – Gemini (Google) – main – v1.2.1 patch kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A PR #21 (`d85c83f`) a független ellenőrzés (APPROVE, P1/P2/P3: 0) és a 3/3 zöld CI után beolvasztva a `main` ágba (Issue #20 automatikusan lezárva).
- Verziószám `1.2.1`-re emelve (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.2.1] – 2026-12-08`) és `README.md` (HU/EN jelvény és állapot) frissítve.
- GitHub Release `v1.2.1` kiadva a `main`-ről a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-09 – Claude (Anthropic) – m5-tessera-javitasok – Tessera export javítások (#22, #23, #24)
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült:**
- `src/editor/tessera.js`: `tesseraActionCode()` csak kifejezett `tap_action: toggle` + kapcsolható domain (`switch`, `fan`, `input_boolean`, `valve`) esetén ad `t`-t; az alapértelmezett `more-info` és minden más `n`. `unsupported_action` a nem támogatott műveletekre (a `more-info` alapértelmezés nem figyelmeztet, hogy ne zajoljon minden szimbólumnál); új `confirmation_dropped` (#22).
- Attribútumos felirat kimarad `label_attribute_omitted` figyelmeztetéssel, entitásrekeszt sem foglal (#23).
- Új figyelmeztetések: `alarm_when_omitted`, `alarm_unavailable_omitted`, `state_rules_omitted`, `position_omitted`, `manual_omitted`, `secondary_action_omitted` (hold: ha nem `more-info`/`none`; double_tap: ha nem `none`) (#24). Formátumváltozás nincs.
- `src/i18n.js` (HU/EN szövegek), `docs/TESSERA.md`, `CHANGELOG.md` (`[Kiadatlan]`), `test/unit/tessera.test.mjs` (új tesztek; a korábbi, alapértelmezett-toggle-ra épülő teszt kifejezett `toggle`-re módosítva), `dist/` újraépítve.

**Döntések:** `climate` nem kapcsolható domain (a toggle az egész eszközt ki/bekapcsolná); az alapértelmezett viselkedés változása (több szimbólum `n`) szándékos.

**Nyitva maradt:** formátum `v2` (harang kiesés-jelző, szelepállás, attribútumos felirat) külön feladat; tessera-hvac-drawer#6 (megerősítés a pluginban).

## 2026-12-09 – Claude (Anthropic) – m5-tessera-javitasok – Tessera kompakt séma v2 (#25)
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült:**
- `src/editor/tessera.js`: új `hvac-tessera-v2` exportáló és értelmező. Fejléc `v2;r=<round(W*100/H)>` (1–9999); koordináták két kisbetűs 36-os jeggyel (0–1295, tengelyenként normálva); rekordok elválasztó nélkül: `P<med><xxyy>…[,flow]`, `S<kind><xxyy><rot>[,eIdx[,act[,alarmIdx[,u]]]]`, `L<xxyy><eIdx>[,prec[,unit]]`, `B<xxyy><idx…>[,u]`. A séma 64 karakteres darabokra vágva (`tesseraChunk`, kódpont-biztos), `options = { schema: [darabok], e1…e12 }`, `title` nélkül. Keret: teljes `options` JSON ≤ 1280 B és ≤ 16 darab (a v1 1023 B-os korlátja megszűnt); a ritkítási sorrend változatlan. Az `alarm_unavailable` exportálva (`u`), az `alarm_unavailable_omitted` figyelmeztetés és szövege törölve. A mértékegységből a szóköz is törlődik (darabhatáron ne legyen levágható szóköz). `edParseTessera()` darablistát vagy szöveget fogad, `v2`-t és örökölt `v1`-et értelmez.
- `src/editor/studio.js`, `src/i18n.js`: a Tessera nézet soronként egy darabot mutat; keretkijelzés karakter/darab/bájt (HU/EN); `over_budget` a darabszámot is mutatja.
- `test/fixtures/tessera-v2-vectors.json`: közös tesztvektorok (4 export: kézzel ellenőrzött 1:1-es, széles képarány + opcionális mezők, többdarabos, `examples/hybrid-heating.yaml`; 27 hibás bemenet hibakóddal). Újragenerálás csak szándékos formátumváltozás után: `UPDATE_TESSERA_VECTORS=1 node --test test/unit/tessera.test.mjs`.
- `test/unit/tessera.test.mjs`: v2-re átírt és új tesztek (vektorok, elfogadási teszt a hibrid példára: 10 darab, mind ≤ 64 karakter, 1043 B ≤ 1280 B; képarány, base36, darabolás, v1 visszafelé kompatibilitás); `test/browser_test.py`: `v2;r=` kezdet és ≤ 16 × 64 karakteres sorok.
- `docs/TESSERA.md` (v2 nyelvtan, fejléc, darabolás, koordináták és léptékezés, hibakódok, tesztvektorok, v1 örökölt), `docs/ARCHITECTURE.md`, `README.md` (v2 említés), `CHANGELOG.md`, `dist/` újraépítve.
- Ellenőrzés: `python tools/build.py`, `python tools/check.py` (minden szabály zöld), `python tools/test.py` (140 egységteszt, 652 böngészős ellenőrzés, 0 hiba).

**Döntések:** képarány decimálisan, századokban (`r=267` = 2,67:1), a hívó javaslata szerint; a darabhatár rekord közepére is eshet (a plugin elválasztó nélkül fűz össze, így jobb a kihasználtság). Szelepállás (`position`) nem került a formátumba: a plugin leírója nem kéri a `current_position` attribútumot, ez új attribútum-jogosultságot igényelne; marad a `position_omitted` figyelmeztetés.

**A pluginnak (`nomadbeni/tessera-hvac-drawer`) meg kell valósítania:**
- `tessera-plugin.yaml`: `schema` opció `kind: text`, `multiple: 16`; a beolvasás a listaelemeket sorrendben, elválasztó nélkül fűzi össze (egyetlen szöveget egy darabnak tekint).
- `v2` értelmező a `docs/TESSERA.md` 4. pontja szerint (hibakódok ugyanazok), kapacitások változatlanok (24/24/16/6, 8 pont/cső).
- Egységes léptékű, középre igazított rajzolás az `r` alapján, ugyanazzal a leképezéssel a hit-testben (tessera-hvac-drawer#4).
- `u` jelző: szimbólumriasztásnál és harangnál az `unavailable`/`unknown` állapot is riaszt.
- C++ egységtesztek a `test/fixtures/tessera-v2-vectors.json` alapján (`expect.options.schema` → `expect.parsed`, `parse_errors`).
- A `v1` támogatás a pluginból elhagyható (a kártya már nem exportálja).

**Nyitva maradt / döntésre vár:**
- Ellenőrizni kell a Tessera Screen Managerben, hogy a `multiple` szöveglista az `options` JSON-ban valóban szöveg-tömbként (`"schema": ["…", "…"]`) érkezik-e; ha más alakban, az exportáló `tesseraBuildOptionsObj()` és a mérés igazítandó.
- Próba valós Tessera kijelzőn (ROADMAP M5, tulajdonos).
- A hibrid példa 23 entitásából csak 12 fér a csempébe (`entity_limit`): ez a Tessera korlátja, nem a formátumé.

## 2026-12-09 – Claude (Anthropic) – m5-tessera-javitasok – Élő Tessera-előnézet (#27) és Tessera-dokumentáció (#26)
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült:**
- #27: `src/editor/tessera.js`: tiszta `tesseraPreviewModel(parsed, méret, entitások)` (v2 séma → SVG-leírás: cső, szimbólumdoboz, felirat, harang; egységes, középre igazított lépték az `r` fejlécből, `x/1295`), `tesseraPreviewSizePx`, `tesseraPreviewOmitted` (forrás- és exportált elemszám különbsége). Becsült méretek: csempe 120 px + 8 px köz (2×2 = 248×248, 3×2 = 376×248, 4×3 = 504×376), teljes képernyő 480×320; szimbólumdoboz névleges, a rövidebb rajzoldal 9 %-a (min. 14 px). `src/editor/studio.js`: az Import/Export → Tessera nézetben méretválasztó és SVG (`createElementNS`/`textContent`), érinthető szimbólumok szaggatott kerettel, kimaradt elemek számával; `styles.js`, `i18n.js` (HU/EN). Egységteszt és böngészős teszt (390 px sötét/EN, 1366 px világos/HU).
- #26: README (HU/EN) a Tessera exportot kísérletinek jelöli; `docs/TESSERA.md` 1. és 3. pont javítva (domain korlát opciónként, 24 opció/csempe 0.26 óta, 64 karakteres szövegopció), teljes kategóriatábla (89 szimbólum) és új egységteszt, amely a markdown táblát veti össze a `TESSERA_SYMBOL_KIND`-del.

**Nyitva maradt:** a kimaradt elemek csak darabszámmal látszanak (nem kiemelve a rajzon, a ritkítás nem követi nyomon az egyes elemeket); a csövek száma alsó becslés (hosszú cső több szakaszra bomlik). A tényleges plugin szimbólumméretét és a kijelző csempeméretét a tulajdonosnak kell megerősítenie.

## 2026-12-09 – Claude (Anthropic) – m5-tessera-javitasok – Ellenőrzési megjegyzések javítása (H1, H3–H8)
**Állapot:** befejezve

**Elkészült:**
- H1: a CRLF-re átírt fájlok (WORKLOG, i18n.js, CHANGELOG, TESSERA.md, tessera.js) visszaállítva LF-re; új `.gitattributes` (`* text=auto eol=lf`, képek binárisak).
- H3: `docs/CONFIG.md` (HU/EN) a `hvac-tessera-v2`-t írja (darabok, élő előnézet, kísérleti).
- H4: az `edParseTessera()` üres darabot `bad_chunk`-kal elutasít; a `TESSERA.md` kimondja, hogy az egyetlen szöveg összefűzött sémaként értelmezett (referencia-viselkedés). Új egységteszt és vektor a `parse_errors`-ban.
- H5: CHANGELOG `alarm_unavailable_omitted` megjegyzés (a `v2` `u` jelzője megszüntette). H6: döntésnapló-sor az ARCHITECTURE.md-ben.
- H7: entitás nélküli riasztós szimbólum `act` mezője üres (`,,,<idx>`); a nyelvtan ezt már megengedte.
- H8: a `TESSERA.md` kimondja a feltételezést (64 = karakter, nem bájt, eszközön nem ellenőrzött).

**Nyitva maradt:** H2 (PR-leírás `Closes` → `Refs`) a PR-t érinti, nem ebben a commitban. A karakter/bájt kérdés és a darablista JSON-alakja a Screen Managerben ellenőrzendő.

## 2026-12-09 – Claude (Anthropic) – fix-27-preview-omitted – Kimaradt elemek kiemelése az előnézeten (#27)
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- `edExportTessera()` minden exportált elemhez forrásindexet (`src`) tart, és `kept` mezőben adja vissza a ténylegesen a sémába került konfigurációs elemek indexeit (ritkítás és méretkeret-vágás után is).
- Tiszta `tesseraOmittedGhosts()` (a `tesseraPreviewModel` 4–5. paramétere: `cfg`, `kept`): a kimaradt szimbólumok, feliratok (attribútumos is), harangok, csövek és szabad szövegek ugyanazzal az X/Y leképezéssel; `tesseraPreviewOmitted` a `kept` alapján konfigurációs csövenként számol (a „alsó becslés” hiba megszűnt).
- Szerkesztő: szellemréteg (szaggatott, halvány, × jel; téma-CSS-változók), jelmagyarázat, „Kimaradt elemek mutatása” kapcsoló (alapból be); HU/EN szótár; CHANGELOG, CONFIG.md.
- Tesztek: új egységteszt (geometria, darabszám), a böngészős előnézeti teszt (világos és sötét) a réteget, a kapcsolót és a jelmagyarázatot is ellenőrzi.

**Nyitva maradt:** a csempe/szimbólum pixelméreteinek egyeztetése a pluginnal (tulajdonos); a szellemréteg szövege a szabad szövegek nominális szélességével aláhúzott.

## 2026-12-09 – Claude (Anthropic) – main – v1.3.0 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- A PR #28 (Tessera export javítások #22–#24, `hvac-tessera-v2` #25, élő előnézet #27, dokumentáció #26) és a PR #29 (kimaradt elemek kiemelése az előnézeten, #27) független ellenőrzés (`docs/reviews/kiadatlan-2026-12-09.md`, `docs/reviews/kiadatlan-2026-12-09-pr29.md`: elfogadva megjegyzésekkel) és zöld CI után beolvasztva.
- Verziószám `1.3.0` (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.3.0] – 2026-12-09`), `README.md` (HU/EN állapot).
- GitHub Release `v1.3.0` a `dist/ha-hvac-drawer.js` csatolmánnyal.

**Nyitva maradt:**
- #25: a kijelzős elfogadási feltétel a `tessera-hvac-drawer` plugin v2 olvasójára (tessera-hvac-drawer#2, #4) és eszközös próbára vár.
- A #29 ellenőrzés P3 észrevételei (szakaszonkénti `kept` darabolt csövekre, szellemszöveg aláhúzás szélessége, 2 pontnál rövidebb cső szellemképe) nincsenek javítva; a `kept` a letöltött JSON-ból már kimarad.
- A tulajdonos jóváhagyta: `climate` nem kapcsolható a panelen; a csempe/szimbólum pixelméretek, a `multiple` szöveglista átadási alakja és a 64-es korlát (karakter vagy bájt) a pluginnal egyeztetendő.

## 2026-12-09 – Claude (Anthropic) – fix-tessera-unique-chunks – Egyedi Tessera-sémadarabok
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- A Tessera a `multiple` szöveglistában az ismétlődő értékeket elutasítja vagy eldobja, ezért két azonos sémadarab az egész sémát elveszítené. `tesseraChunk()` mostantól páronként különböző darabokat ad (ütközésnél 63, majd kevesebb kódpontra vág és onnan folytat); az összefűzött séma változatlan, a 16 darabos / 1280 B keretet a szokásos ritkítás tartja.
- `edParseTessera()`: lista bemenetnél azonos darabok → új `duplicate_chunk` hiba.
- `docs/TESSERA.md` 4.1/4.2: a 64-es korlát kódpontban értendő, **a Tessera forrásából ellenőrizve** (Python `len`); az „eszközön nem ellenőrzött” megjegyzés kikerült; egyediségi szabály és `duplicate_chunk` rögzítve.
- Tesztek: új egységteszt (ütközés, ismétlődő rajz exportja, parser), közös vektorok (`repetitive_unique_chunks` export, `duplicate_chunk` parse_errors); a meglévő vektorok változatlanul igazak.

**Nyitva maradt:** a C++ pluginnak (tessera-hvac-drawer) ugyanígy kell kezelnie a `duplicate_chunk` esetet (elutasítás), és a vektorokat át kell vennie.

## 2026-12-09 – Claude (Anthropic) – main – v1.3.1 kiadás és plugin 0.2.0
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- PR #30 (egyedi Tessera-sémadarabok, `duplicate_chunk`) független ellenőrzés (`docs/reviews/kiadatlan-2026-12-09-pr30.md`: elfogadva) és zöld CI után beolvasztva; verzió `1.3.1`, GitHub Release `v1.3.1`.
- A `tessera-hvac-drawer` plugin v2 olvasója (nomadbeni/tessera-hvac-drawer#7, lezárta a plugin #2 és #4 issue-ját) két ellenőrzési kör után beolvasztva, kiadva `v0.2.0`-ként.

**Nyitva maradt:**
- #25: eszközös próba (a `examples/hybrid-heating.yaml` exportja a Tessera szerkesztőben és a kijelzőn).
- Plugin: #3 (Tessera kódszabályok), #5 (hivatalos ellenőrző a CI-ban), #6 (kijelzőfunkciók); a plugin `.cpp` fájlját a CI nem fordítja.

## 2026-12-09 – Claude (Anthropic) – feat-illustrated-style – Illusztrált szimbólumstílus
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Feladat:** a tulajdonos egy gépészeti sémaképet adott mintának (kandalló, falikazán, kültéri hőszivattyú, HMV- és puffertároló, radiátor, padlófűtés, keverőszelep), és azt kérte, hogy a tároló szimbólumai ebben a stílusban is elkészüljenek. A kép nem került a tárolóba, belőle semmi nincs átmásolva, csak a stílusát követi a saját rajz.

**Elkészült:**
- `src/symbols/illustrated.js`: harmadik stílus (`illustrated`) mind a 89 beépített szimbólumra a `registerSymbolStyle()`-lal. Rajzkészlet: árnyalt panel (vetett árnyék, bal fény, jobb árnyék), domború végű fémhenger függőlegesen/vízszintesen, árnyalt korong, „>” nyilas szivattyúfej, betűs érzékelőfej szárral, szelepháromszögek, „M” hajtómű, kézikerék, rugó, színátmenetes csőkígyó (piros → lila → kék), villámjeles fűtőpatron, forgó ventilátorkerék, rács, kijelző, tisztítónyílás-perem csavarkörrel, zsalulap, hópehely, vízcsepp. Méret és csatlakozási pont változatlan.
- Színek csak CSS-változóból: új paletta `--hd-i-*` (`src/render/styles.js`, felülírható: `--hd-symbol-i-*`). Nincs `url()`, `id`, beégetett szín; színátmenet helyett áttetsző sávok. Állapotszín: aktív rész + áttetsző tónus (`act(BODY)`, állapot nélkül láthatatlan). A testen kívüli szárak `--hd-stub` színűek (sötét témán a `--hd-i-line` nem látszott).
- Bekötés: `SYMBOL_STYLES`, `config.js` (enum: `flat` | `modern` | `illustrated`; nem sémaváltozás, a régi konfiguráció változatlanul érvényes), `tools/build.py` (ORDER és PURE), szerkesztő gyorspanel és rajzfelület-beállítás választója (`SYMBOL_STYLES` alapján), `ed.style.illustrated` HU/EN, `test/gallery.html` `style=illustrated`.
- Tesztek: `test/unit/symbols.test.mjs` (mind a 89 típus, biztonsági és színszabályok, eltér a `flat`-tól és a `modern`-től, állapotszínes rész, forgás, elosztó feliratszáma 2/6/8/99/„x”), `test/unit/config.test.mjs`, `test/browser_test.py` (illusztrált galéria 390 és 1366 px, világos és sötét: 890 szimbólum, hiba, külső kérés, túlcsordulás; szerkesztő stílusváltó → paletta és rajzfelület).
- Dokumentáció: `docs/SYMBOLS.md`, `docs/CONFIG.md` (HU/EN), README (HU/EN állapotsor), CHANGELOG `[Kiadatlan]`, ROADMAP (Kiegészítések 1.x alatt), galériaképek `docs/img/symbols/gallery-illustrated-{light,dark}.png`.
- **Ellenőrzés:** `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (egységtesztek és 708 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt / döntésre vár:**
- A mintaképen két elem van, amelyhez nincs típus: **vízteres kandalló** és **vízcsap / HMV kifolyó**. Új szimbólumtípus a tulajdonos döntése (ROADMAP-on kívüli bővítés).
- A Tessera exportot a stílus nem érinti (a kijelző saját rajzot használ).
- Valós Home Assistantban és falitableten a stílust nem próbáltuk.

## 2026-12-09 – Claude (Anthropic) – feat-illustrated-style – Ellenőrzési megjegyzések javítása (PR #31)
**Állapot:** befejezve (utóellenőrzésre és tulajdonosi jóváhagyásra vár)

**Elkészült** (jelentés: `docs/reviews/kiadatlan-2026-12-09-pr31.md`):
- H1 (P2): `air_separator` csonkjai `y = 10`-en, alsó csonk nélkül; a közös `vessel()` paramétert kapott (oldalcsonk magassága, felső légtelenítő vagy alsó ürítő csonk).
- H2 (P2): `radiator` csonkjai `y = 0`-n.
- Az ellenőrzés nyomán új egységteszt (`illustrated stubs end on every connection port`): minden típus minden csatlakozási pontjában `--hd-stub` színű csonknak vagy szárnak kell végződnie. Két további eltérést talált, ezek is javítva: `floor_heating` (a portokat csak a csőkígyó érte el, most csonk is van alatta), `ahu_frame` (a keret 2 egységgel a portok előtt ért véget, most csonk köti be).
- H3 (P3): `docs/CONFIG.md` vessző.
- H4 (P3): a README `v1.3.1` állapotsora visszaállítva; **a következő kiadás verzióemelésekor** az állapotsorba (HU/EN) bekerül az illusztrált stílus.
- Galériaképek újragenerálva.
- Ellenőrzés: `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (egységtesztek és 708 böngészős ellenőrzés, 0 hiba).

## 2026-12-09 – Claude (Anthropic) – feat-fireplace-tap – Vízteres kandalló és vízcsap
**Állapot:** befejezve (független ellenőrzésre vár; utána a tulajdonos kérésére v1.4.0 kiadás)

**Elkészült:**
- Tulajdonosi döntés (2026-12-09): a PR #31 „Döntésre vár” pontja szerint a mintakép két hiányzó eleme új típusként bekerül.
- `fireplace_water` (Vízteres kandalló, 80 × 100; `flow`: 40, −10, kelet; `return`: 40, 10, kelet) és `water_tap` (Vízcsap, 30 × 30; `in`: 15, 0, kelet). Rajz: `flat` (`src/symbols/library4.js`, 5. készlet szakasz), `modern` (`src/symbols/modern.js`), `illustrated` (`src/symbols/illustrated.js`). Állapotszínes rész: láng, illetve szeleptest/fogantyú és csepp.
- Bejegyzés: `src/i18n.js` (HU/EN), `src/editor/model.js` (paletta: hőtermelő, illetve szivattyú/szelep), `src/editor/tessera.js` (`bo`, `v2`), `docs/TESSERA.md` kategóriatábla, `docs/SYMBOLS.md` (5. készlet), `docs/CONFIG.md` (csatlakozási pontok, darabszám), `docs/GUIDE.md` (darabszám), `test/gallery.html`.
- Tesztek: típuslisták és darabszámok 89 → 91 (egység és böngészős); a csonk–port teszt és a stílusok biztonsági tesztje az új típusokra is fut. Galériaképek (lapos és illusztrált, világos/sötét) újragenerálva; a `modern` galériáról nincs kép a tárolóban.
- A ROADMAP-ben az illusztrált stílus (PR #31, beolvasztva) `[x]`.
- Ellenőrzés: `python3 tools/build.py`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (147 egységteszt, 708 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:** a README darabszáma (89) és állapotsora a v1.4.0 kiadás verzióemelésével frissül. A Tessera C++ plugin a két új típust a meglévő `bo`/`v2` kategóriával rajzolja, plugin-módosítás nem kell.

## 2026-12-09 – Claude (Anthropic) – feat-fireplace-tap – Ellenőrzési megjegyzések (PR #32)
**Állapot:** befejezve

- P3-1: a `water_tap` fogantyúja a `flat` és a `modern` stílusban is a csonk középtónusú szárát (`--hd-stub`) és kitöltött, körvonalas fogantyút kapott, sötét kártyán is látszik (mint az `illustrated` változatban).
- P3-2: a fenti bejegyzésben az egységtesztek száma javítva 147-re (a `tools/test.py` ennyit futtat; a korábbi 148 egy másik futtatási mód száma volt).
- Ellenőrzés: `python3 tools/build.py`, `python3 tools/check.py`, `python3 tools/test.py` (147 egységteszt, 708 böngészős ellenőrzés, 0 hiba).

## 2026-12-09 – Claude (Anthropic) – main – v1.4.0 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- PR #31 (illusztrált szimbólumstílus; `docs/reviews/kiadatlan-2026-12-09-pr31.md`: elfogadva az utóellenőrzés után) és PR #32 (vízteres kandalló, vízcsap; `docs/reviews/kiadatlan-2026-12-09-pr32.md`: elfogadva megjegyzésekkel, a két P3 javítva) zöld CI után beolvasztva.
- Verziószám `1.4.0` (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.4.0] – 2026-12-09`), `README.md` (HU/EN állapot: 91 szimbólum, három stílus; a PR #31 ellenőrzésének H4 pontja itt rendezve), ROADMAP.
- GitHub Release `v1.4.0` a `dist/ha-hvac-drawer.js` csatolmánnyal.

**Nyitva maradt:** valós Home Assistantban és falitableten az illusztrált stílus és a két új szimbólum nincs kipróbálva (tulajdonos).

## 2026-12-15 – Claude (Anthropic) – m7-szimbolum-felujitas – Szimbólum-felújítás (első kör)
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- `illustrated`: `pump`, `water_meter`, `air_vent`, `expansion_vessel` nagyobb rajz ugyanazon a méreten és csatlakozási pontokon (a csonkok a portig érnek, a csonk–port teszt zöld).
- `pv_panel` / `solar_collector` állapotszíne a `flat` (`kit.js`) és `modern` stílusban.
- Galériaképek és példaképek újragenerálva (`python3 tools/test.py --update-screenshots`).
- Ellenőrzés: `python3 tools/build.py`, `python3 tools/check.py`, `python3 tools/test.py` (0 hiba).

**Nyitva maradt / döntésre vár:**
- A többi kis szimbólum (`valve_*`, `strainer`, `electric_heater`) nagyítása és az egységes méretarány: a méret változtatása elmozdítaná a csöveket, ezért csak a rajzon belül lehet; külön kör.
- Állapotgyűrű nagy testű szimbólumokon (színtévesztőknek): tervezés kell, új vizuális elem minden stílusban.
- `modern` galériakép nincs a tárolóban (a teszt nem generálja).

## 2026-12-15 – Claude (Anthropic) – m7-szimbolum-felujitas – Második kör
**Állapot:** befejezve (független ellenőrzésre vár)

- `illustrated`: `valve_2way`, `valve_2way_motor`, `strainer`, `valve_ball` nagyobb rajz, azonos méret és portok; képek újragenerálva.
- Ellenőrzés: `tools/build.py`, `tools/check.py`, `tools/test.py` (0 hiba).
- Nyitva: `valve_balancing`, `valve_solenoid`, `valve_thermostatic`, `electric_heater`; állapotgyűrű (tervezés kell); `modern` galériakép.

## 2026-12-15 – Claude (Anthropic) – m7-szimbolum-felujitas – Harmadik kör
**Állapot:** befejezve (független ellenőrzésre vár)

- `illustrated`: `valve_balancing`, `valve_solenoid`, `electric_heater` nagyobb rajz, azonos méret és portok. A `valve_thermostatic` 30 egység széles, ezért változatlan.
- Ellenőrzés: `tools/build.py`, `tools/check.py`, `tools/test.py` (0 hiba).
- Nyitva: állapotgyűrű (tervezés kell, tulajdonosi döntés), `modern` galériakép. A PR még nincs megnyitva.

## 2026-12-15 – Gemini (Google) – feat-modern-gallery – `modern` stílus galériaképei
**Állapot:** befejezve (független ellenőrzésre vár)

**Előzmény:** a PR #33 (`m7-szimbolum-felujitas`) független ellenőrzés (Mistral / GLM: elfogadva megjegyzésekkel), zöld CI és tulajdonosi jóváhagyás után beolvasztva a `main`-be (`2e0e469`).

**Elkészült:**
- `test/browser_test.py`: a `test_symbol_style` `modern` galériatesztje kiterjesztve mindkét témára (`light` és `dark`, 91 kártya / 910 szimbólumállapot, `pumpSpin`, túlcsordulás, konzolhiba és hálózati kérés ellenőrzése), `--update-screenshots` módban menti a `docs/img/symbols/gallery-modern-{light,dark}.png` képeket.
- Legenerálva és szemrevételezve: `docs/img/symbols/gallery-modern-light.png` és `docs/img/symbols/gallery-modern-dark.png` (1366 × 17397 px).
- Dokumentáció: `docs/SYMBOLS.md` (`modern` stílus galériahivatkozás), `CHANGELOG.md` (`[Kiadatlan]`).
- Ellenőrzés: `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py --update-screenshots` (147 egységteszt, 716 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:**
- Állapotgyűrű nagy testű szimbólumokon (tulajdonosi döntésre vár).
- Valós Home Assistant példányban és falitableten kézi próba (tulajdonos).

## 2026-12-15 – Gemini (Google) – main – v1.4.1 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- PR #33 (illusztrált kis szimbólumok nagyítása, napelem állapotszín; független ellenőrzés: Mistral / GLM, elfogadva megjegyzésekkel) és PR #34 (`modern` stílus galériaképei; független ellenőrzés: Mistral / GLM, elfogadva megjegyzésekkel) zöld CI után beolvasztva.
- Verziószám `1.4.1` (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.4.1] – 2026-12-15`), `README.md` (HU/EN állapotsor).
- GitHub Release `v1.4.1` a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-15 – Gemini (Google) – feat-templates-status-opt – Sablon-sémák, nagy szimbólumok állapotjelzése, galéria PNG optimalizálás
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- **Sablon-sémák a szerkesztőben (`b79d5c1`):** `EDITOR_TEMPLATES` és `edApplyTemplate()` a `src/editor/model.js`-ben (`boiler_loop`, `heat_pump_loop`, `ahu_basic`, kitalált entitásokkal, portokra illesztett derékszögű csövekkel), „Sablonok” választó a rajzfelület eszköztárában (`studio.js`, `styles.js`), Undo támogatás, HU/EN feliratok (`i18n.js`), egység- és böngészős tesztek.
- **Nagy testű szimbólumok állapotjelzésének erősítése (`3a5c8b0`):** `illustrated` stílusban `statusBar` (nagy gépek) és `statusRing` + erősebb tint (hengeres tartályok); `modern` stílusban `ledBar` a tartályokon (`buffer_tank`, `dhw_tank`, `chilled_water_tank`), `plate_heat_exchanger` és `cooling_tower` szimbólumokon, nagyobb LED a `heat_pump_indoor`-on. Méretek és csatlakozási pontok változatlanok, minden szín CSS-változó.
- **Galériaképek frissítése és optimalizálása:** mind a 6 galériakép (`docs/img/symbols/gallery-*.png`) újragenerálva és 256 színű palettás PNG-re tömörítve (12,63 MB → 4,16 MB, 67,1% megtakarítás); `_opt_png()` segédfüggvény a `test/browser_test.py`-ban. Kivágások szemrevételezve (`illustrated` és `modern` világos téma).
- **Ellenőrzés:** `python3 tools/build.py --check`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py --update-screenshots` (148 egységteszt, 720 böngészős ellenőrzés, 0 hiba).

**Nyitva maradt:**
- Független ellenőrzés (`docs/REVIEW.md`) és tulajdonosi jóváhagyás a PR beolvasztása előtt.
- Valós Home Assistant példányban és falitableten kézi próba (tulajdonos).

## 2026-12-15 – Gemini (Google) – feat-templates-status-opt – Ellenőrzési megjegyzések javítása (PR #35)
**Állapot:** befejezve (CI és beolvasztás folyamatban)

- P3-1: sablonok `t_title` szövegelemeiben `bold: true` → `weight: "bold"` (`src/editor/model.js`).
- P3-2: `edApplyTemplate()` az eredeti konfiguráció klónjából indul, így megőrzi a Lovelace ismeretlen gyökérkulcsait (`grid_options`, `layout_options`, `visibility`); új ellenőrzés a `test/unit/editor.test.mjs`-ben.
- P3-3: `ahu_basic` elrendezés javítva — az elszívott ágon a szűrő (`flt_ext`) a ventilátor (`fan_ext`) elé került, `t_ext` a kereten kívülre (`x=810`), a bal oldali feliratok (`Friss`, `Kidobott`) a kereten kívülre igazítva (`x=102`, `anchor: "end"`).
- P3-4: `_opt_png()` (`test/browser_test.py`) Pillow hiánya esetén rendszer-`python3` fallbackkel is tömörít.
- P3-5: `docs/CONFIG.md` 16. fejezet kiegészítve a **Sablonok** leírásával.

## 2026-12-15 – Gemini (Google) – main – v1.5.0 kiadás
**Állapot:** befejezve (a tulajdonos jóváhagyásával)

**Elkészült:**
- PR #35 (`feat-templates-status-opt`; független ellenőrzés: Claude, `docs/reviews/kiadatlan-2026-12-15-pr35.md`, elfogadva megjegyzésekkel, mind az 5 P3 javítva `29e4a79`) zöld CI után beolvasztva (`e9415e7`).
- Verziószám `1.5.0` (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.5.0] – 2026-12-15`), `README.md` (HU/EN állapotsor), `ROADMAP.md`.
- GitHub Release `v1.5.0` a `dist/ha-hvac-drawer.js` csatolmánnyal.

## 2026-12-18 – Claude (Anthropic) – docs-tessera-v2 – Tessera dokumentáció javítása, plugin hibakeresés
**Állapot:** befejezve (PR-re vár)

**Elkészült:**
- `docs/GUIDE.md` (HU GYIK, dokumentációs lista, EN 8. pont): `hvac-tessera-v1` → `hvac-tessera-v2`, a sorok bemásolásának módja és a plugin telepítése.
- `docs/TESSERA.md`: a `position_omitted` magyarázata ellentmondott a kísérő pluginnak (az a 0.3.0 óta kéri a `current_position` attribútumot és szelepállás-sávot rajzol); pontosítva.
- A tulajdonos jelezte, hogy a valós kijelzőn a csempe a kitöltött `schema` lista ellenére „Illessz be HVAC sémát” üzenetet mutat. Ok (a Tessera forrásából ellenőrizve): a Tessera a csempe opcióit csak a `Tile::create()` `TileContext.options` mezőjében adja át, az `on_state` adataiban csak az entitások állapota jön; a plugin `data["options"]`-t olvasott. Javítás a `tessera-hvac-drawer` tárolóban, `fix/opciok-create` ágon (plugin 0.3.1).

**Nyitva:**
- A `tessera-hvac-drawer` javítását a CI ESPHome-fordítása igazolja; helyben nem volt C++ fordító. Valós kijelzős próba továbbra is a tulajdonosé (ROADMAP M5).
- A `feat-roadmap-bundle` ág (Gemini) érintetlen maradt.

## 2026-12-18 – Claude (Anthropic) – tessera-v3 – Tessera megjelenés: `hvac-tessera-v3`, szimbólumméret, 18 entitás
**Állapot:** befejezve (független ellenőrzésre és tulajdonosi jóváhagyásra vár)

**Előzmény:** a plugin 0.3.1 frissítése után a tulajdonos valós kijelzőjén a rajz megjelent, de rosszul nézett ki. Az okok: a `v2` minden szimbólumot egyforma dobozban rajzol, ezért a csövek nem érnek a szimbólumokhoz; egy bekapcsolt `binary_sensor` világos kitöltése elnyeli a fehér rajzot; a jelmagyarázat-vonalak szöveg nélkül állnak; a 12 entitás kevés (egy valós rajzon 8 kimaradt). A tulajdonos mind a négy javítást kérte („Mind a négyet”), ez a formátumváltás jóváhagyása is.

**Elkészült (kártya):**
- `src/editor/tessera.js`: `hvac-tessera-v3` export (szimbólumméret a forgatás után, `tesseraSymbolBox`, `tesseraNormSize`), 18 entitás (`TESSERA_MAX_ENTITIES`), a 12. utániak a bájtkeretből elsőként esnek ki (`entity_budget`), rövid, semmihez nem csatlakozó csövek kihagyása (`tesseraDetachedPipe`, `detached_pipe_omitted`). Az értelmező a `v3`, a `v2` és a `v1` sémát is olvassa (a `v2` eredménye bájtra azonos a korábbival), az előnézet a szimbólumok saját méretét használja.
- `src/i18n.js` (HU/EN): v3 feliratok, két új figyelmeztetés, a `confirmation_dropped` szövege a plugin `confirm` opciójára utal.
- Tesztek: `test/fixtures/tessera-v3-vectors.json` (új közös vektorok), a `tessera-v2-vectors.json` befagyasztva, a `v2` visszafelé kompatibilitását ellenőrzi; új tesztek: 18 entitás, `entity_budget`, jelmagyarázat-cső.
- Dokumentáció: `docs/TESSERA.md` (v3 nyelvtan, 7. pont: örökölt `v2`), `GUIDE.md`, `CONFIG.md`, `ARCHITECTURE.md` (döntési sor), `README.md` állapotsor, `CHANGELOG.md`.

**Kísérő plugin:** `tessera-hvac-drawer`, `feat/v3-meret` ág (0.4.0): v3 értelmező, szimbólumonkénti méret, kontrasztjavítás, `e1`–`e18`.

**Nyitva / tudnivaló:**
- A tulajdonos valós rajzán a v3 export 18 entitással 1249 B (befér); a kártya maga a valós entitásneveket nem tárolja a tárolóban.
- Az `examples/hybrid-heating.yaml` exportja 15 entitással, 1273 B; 3 entitás `entity_budget` miatt marad ki.
- Valós kijelzős próba a plugin 0.4.0-val a tulajdonosé: újra kell exportálni (v3), a `schema` listát cserélni, és a pluginfrissítést a Tessera *Plugins* oldalán elvégezni.

## 2026-12-18 – Claude (Anthropic) – tessera-v3 – Ellenőrzési megjegyzések javítása (PR #37)
**Állapot:** befejezve (tulajdonosi jóváhagyásra vár)

- Független ellenőrzés: `docs/reviews/kiadatlan-2026-12-18-pr37.md` (Claude Sonnet, friss kontextus), elfogadva megjegyzésekkel.
- P2-1 javítva: az előnézet a v3 (már elforgatott) méretet még egyszer elforgatta, így 90°/270°-nál felcserélt oldalú dobozt rajzolt; a `tesseraPreviewModel` páratlan forgatásnál visszacseréli az oldalakat. Új egységteszt.
- P3-2 javítva: `tesseraParseV2` → `tesseraParseCompact` (v3-at és v2-t is olvas).
- P3-1 (a jelmagyarázat-heurisztika ritkán valódi rövid csonkot is elhagyhat) nyitva: a figyelmeztetés jelzi a darabszámot; szükség esetén a cső áramlás-entitással vagy egy harmadik ponttal megtartható.
- P3-3: a plugin viselkedésére vonatkozó állításokat a plugin PR #13 (0.4.0) ellenőrzése igazolta (elfogadva megjegyzésekkel).
- A jelentés A1–A3 sora a tiltott jelölőszót idézte; átfogalmazva, hogy a `tools/check.py` átmenjen.
- `tools/build.py`, `tools/check.py`, `tools/test.py`: 152 egységteszt, 720 böngészős ellenőrzés, 0 hiba.

## 2026-12-18 – Claude (Anthropic) – kiadas-1.6.0 – v1.6.0 kiadás előkészítése
**Állapot:** befejezve (beolvasztásra és kiadásra a tulajdonos jóváhagyásával)

- PR #37 (`tessera-v3`; független ellenőrzés: `docs/reviews/kiadatlan-2026-12-18-pr37.md`, elfogadva megjegyzésekkel, P2-1 és P3-2 javítva) zöld CI után a tulajdonos jóváhagyásával beolvasztva (`ad0e6af`). A kísérő plugin PR #13 (0.4.0, ellenőrzés: tessera-hvac-drawer `docs/reviews/2026-12-18-pr13.md`) is beolvasztva.
- Verziószám `1.6.0` (`src/version.js`, újraépített `dist/ha-hvac-drawer.js`), `CHANGELOG.md` (`[1.6.0] – 2026-12-18`), `README.md` (HU/EN állapotsor), `ROADMAP.md`.
- Kiadás: GitHub Release `v1.6.0` a `dist/ha-hvac-drawer.js` csatolmánnyal, a tulajdonos jóváhagyása után.
- Nyitva: valós Tessera kijelzős próba a v3 sémával és a plugin 0.4.0-val (tulajdonos); a plugin P3-2 (sok riasztás a felugró ablakban) és P3-3 (fűtés/hűtés csak tónusban tér el) megjegyzése ehhez kötött.

## 2026-12-20 – Claude (Anthropic) – m5-kijelzo-kuldes – Küldés a kijelzőre (kártyaoldal)
**Állapot:** elkezdve

- Feladat: a `docs/DISPLAY.md` szerződés kártyaoldala: közös tesztvektorok, elrendezés, háttérképek, szerkesztőpanel, a kompakt séma megjelölése régebbi módszerként. Az integráció és a Tessera plugin külön tárolóban, ugyanezen szerződés alapján készül.

## 2026-12-20 – Claude (Anthropic) – m5-kijelzo-kuldes – Küldés a kijelzőre (kártyaoldal), zárás
**Állapot:** a kártyaoldal kész, nincs commitolva (független ellenőrzésre és a valódi integrációval való próbára vár)

**Elkészült:**
- `tools/display_vectors.mjs` → `test/fixtures/display-vectors.json`: 259 kiértékelési eset és csomagolási minták a kártya saját kódjából; egységteszt ellenőrzi, hogy naprakész.
- `src/display/wire.js`, `compile.js`, `picture.js`, `src/editor/send.js`; a `formatLabel` közös része külön függvényben (`formatLabelWith`).
- Szerkesztőpanel: integráció-ellenőrzés, név, méret, kétszínű előnézet élő mintával, figyelmeztetések, küldés csak kattintásra. A kompakt séma régebbi módszerként jelölve, egyben másolható.
- `tools/test.py`: 166 egységteszt, 860 böngészős ellenőrzés, 0 hiba. A csővég-ellenőrzés szándékosan rövidített csövekkel hibát jelzett (kipróbálva, a módosítás nem maradt benne).

**Nyitva / tudnivaló:**
- Csak utánzott `hass.callWS` hívással futott. Valódi integráció, valódi Tessera plugin és kijelző még nem volt a másik oldalon.
- A leírás méretét a kártya csak becsli; a végső döntés (`too_big`) az integrációé.
- A szöveges állapotok a kijelzőn lefordítatlanok; az érték előtagja a háttérképbe kerül, nem az élő elembe.
- A keresztező csöveknél mindig áthidalás látszik; négyágú csomóponthoz a csöveket végponttal kell egymáshoz kötni.
- A szaggatott cső tömör végén nagyításban enyhe vastagodás látszik.

**Próbarajz:** `test/fixtures/display-workshop.js`, a semmiből tervezett, kitalált tanműhely fűtése (gázkazán, hidraulikus váltó, két kevert radiátoros kör, légfűtő, HMV-tároló cirkulációval; 21 cső, 16 szimbólum, 13 felirat, 11 szöveg, 1 harang, 3 keresztezés). Mind a 24 szimbólumhoz kötött csővéget a böngészős teszt a ténylegesen elküldött képeken ellenőrzi.

**Javítva az új próbarajz alapján (`src/display/compile.js`):** kis méretnél egy érték a saját köréből egy másik berendezés mellé kerülhetett. A helyétől messze került csoport most keskenyebb alakot (az előtag az érték fölött), majd kisebb betűt próbál, és csak akkor marad távol, ha így sem fér el (figyelmeztetéssel).

**A szerződés pontosítása után:** a kijelzőről kapcsolható entitástípusok listája a `docs/DISPLAY.md` szerinti kilenc típus; a többi figyelmeztetéssel kimarad (egységteszt a dokumentumból olvassa a listát).

**Nyitva (szimbólumkészlet, nem a küldés hibája):** a `valve_3way_mix` `modern` rajzának átmenő tengelye 3 egységgel a csatlakozási pontok mellett fut (`src/symbols/modern.js`), ezért a cső a karimához ér, de nem a közepén; a kártyán is így látszik.

## 2026-12-20 – Claude (Anthropic) – m5-kijelzo-kuldes – Az ellenőrzés hibáinak javítása
**Állapot:** javítva, nincs commitolva; újbóli független ellenőrzésre vár

Az ellenőrzés (`docs/reviews/kiadatlan-2026-12-20-kijelzo-kuldes.md`) visszaküldte a változtatást. Javítva:
- **P2-1 (lefagyás):** rácsos térbeli index, számolt (géptől független) keresési korlát `search_limited` figyelmeztetéssel, 20 ms-os szeletek, és azonnali elutasítás, ha már az élő elemek leírása sem fér a bájtkorlátba. Asztali gépen, más terhelés nélkül, böngészőben 5 futásból: 500 elem (50 érték) a panel megnyitásától a kész képekig 638–692 ms, a leghosszabb megszakítás nélküli szakasz 55 ms; 500 elem 125 értékkel 42–45 ms alatt elutasítva.
- **P2-2 (cső a szelepen):** a `modern` `valve_2way_motor`, `valve_3way_mix` és `valve_bypass` tengelye a csatlakozási pontok vonalában van (a kártyán is), ezzel az előző bejegyzés nyitott pontja lezárva. A cső emellett megáll, ha a fél szélessége már tömör részhez ért.
- **P2-3 (csőszín):** a téma változói képenként oldódnak fel; a háttértől alig elütő saját színre figyelmeztetés jön (2:1 kontraszt alatt).
- **P2-4:** tükrözött vagy 180°-ban forgatott saját szimbólum szövege a saját dobozának közepe körül fordul.
- **P3-1..P3-5:** az integráció `max_slots` korlátja érvényesül; 45°-nál nincs téves csővég-figyelmeztetés; a név vezérlőkarakter nélkül, egész karaktereknél vágva; vezérlőkarakter a saját szimbólumban nem rontja el a képet; küldés közben bezárt panelnél nincs második küldés, az eredmény újranyitáskor látszik.

**Ellenőrzés:** `tools/test.py`: 170 egységteszt, 889 böngészős ellenőrzés, 0 hiba; `build.py`, `check.py`, `display_vectors.mjs --check` rendben. Mind a 14 kipróbált visszarontást (a javítás kikapcsolva) jelezte valamelyik teszt. A HVAC Drawer integráció 0.1.0 leírás- és képellenőrzője 36 teljes küldeményt (4 rajz, 3 stílus, 3 méret) elfogadott, a bájtszám mindenhol egyezett.

**Módosított teszt:** a „nothing disappears without a warning” 150 feliratos rajza most azonnali elutasítást vár (`too_many_bytes`), a `slot_limit` külön, kisebb rajzon van ellenőrizve.

**Nyitva / tudnivaló:**
- Valódi Home Assistant, Tessera plugin és kijelző továbbra sem volt a másik oldalon. Firefox, Safari és falitablet sebessége nincs mérve.
- A `search_limited` figyelmeztetés sűrű, közepes rajznál is megjelenhet: 480×320, 200×1280 és 1280×200 méretnél, egy esetben 800×480-nál is.
- A többi galériakép (`flat`, `illustrated`) és a `example-hybrid` kép újragenerálva ezen a gépen eltér a tárolóban lévőtől, pedig a rajzuk nem változott; ezeket nem cseréltem le. Az utóellenőrzés szerint a `flat` galéria eltérése nem ettől a módosítástól van (a változatlan 1.6.0 kódból is futásonként más világos kép készült), az `illustrated` pontosan ugyanaz lett; az `example-hybrid` eltérésének oka nincs kivizsgálva.

**Utóellenőrzés után (Claude, Anthropic):** eredménye „elfogadva megjegyzésekkel” (`docs/reviews/kiadatlan-2026-12-20-kijelzo-kuldes-utoellenorzes.md`). A P3-megjegyzések javítva: ha két percig nem jön válasz, a nyitva hagyott panelen is magától újra használható a Küldés gomb, és egy kései válasz is megjelenik (böngészős teszttel); a fenti két mondat pontosítva. Ezt az utolsó, kis javítást külön ellenőr is átnézte: elfogadva, megjegyzés nélkül (`docs/reviews/kiadatlan-2026-12-20-kijelzo-kuldes-021567a.md`).

**Közös próba:** a kártya böngészőben elküldött, kitalált rajza az integráció 0.1.0 saját ellenőrzésén és kiértékelésén át a Tessera-plugin 0.5.0 számítógépes előnézetében jelent meg, 1228×685 képponton, figyelmeztetés nélkül, sötét és világos nézetben, hibás állapottal is. Koppintás ebben a futásban nem volt; valódi Home Assistanton és kijelzőn a végleges változat még nem futott.

**Döntésre vár (tulajdonos):** a PR beolvasztása és a kiadás, előtte ajánlott a próba a valódi kijelzőn.

**Próbakiadás (tulajdonosi jóváhagyással, 2026-12-20):** `v1.7.0-beta.1`, GitHub-próbakiadásként (pre-release) erről az ágról, a `main`-be olvasztás nélkül, hogy a tulajdonos HACS-ból kipróbálhassa. A kártya fejlécében `1.7.0` áll, mert a build csak `X.Y.Z` alakot fogad el. A végleges 1.7.0 kiadás és a beolvasztás a próba után, külön jóváhagyással.

## 2026-12-20 – Claude (Anthropic) – m5-kijelzo-hasonlosag – A kijelzős kép eltérései a kártyától
**Állapot:** a kártyaoldali javítás kész, független ellenőrzésre vár (az ág a `m5-kijelzo-kuldes` ágra épül)

**Előzmény:** tesztelői visszajelzés két fényképpel: a kijelzőn nem minden úgy jelenik meg, mint a kártyán; a szivattyú színe nem követi az állapotot, a méret és az irány sem pontos. Kitalált rajzzal, a kártya és az elküldött kép egymás mellé tételével reprodukálva.

**Javítva (`src/display/compile.js`, `src/display/picture.js`):**
- Két csőből álló sarok: a csővéget a közeli szimbólumhoz tartozónak vette, és felesleges szakaszt húzott a házig. Ha a csővég egy másik csövön fekszik, már nem keres szimbólumot.
- A csatlakozási pontnál forduló cső első szakasza 1,5 képponttal elferdült.
- A szimbólumok rögzített színei megmaradnak; csak az állapotszínű rész semleges, és csak ott, ahol az állapot változhat.
- A csövek a kártyával arányos vastagságúak; az értékek mögül elkerült a doboz (kivéve, ha rajzelem fölé kerülnek).

**Nem javítva, döntésre vár (tulajdonos): a szimbólum állapotszíne.** A `docs/DISPLAY.md` (`fmt: 1`) szerint a háttérkép semleges, az állapotot csak a szimbólum sarkán lévő kis jel mutatja, ezért a szivattyú vagy a láng nem színeződhet át. Javaslat `fmt: 2`-re: a kártya képenként egy színmaszkot is küld (hol és mennyire látszik az állapotszín), az integráció ebből állapotváltáskor átszínezett képet készít, a plugin pedig a régi képet az új megérkezéséig kint hagyja. Mindhárom tárolót érinti.

**Tudnivaló:** az élő értékek legnagyobb betűje 24 képpont (a szerződés három mérete), ezért erősen nagyított rajznál a szám kisebb, mint a kártyán.

**Ellenőrzés:** `tools/build.py --check`, `tools/check.py`, `tools/test.py` (172 egységteszt, 895 böngészős ellenőrzés, 0 hiba). Valódi kijelzőn ez a javítás még nem futott; a hatáshoz a rajzot újra kell küldeni.

## 2026-12-20 – Claude (Anthropic) – m5-kijelzo-hasonlosag – Állapotszín a kijelzőn (`hvac-display` 2)
**Állapot:** kész mindhárom tárolóban, független ellenőrzésre vár. A tulajdonos a szerződés bővítését jóváhagyta; a feltöltés, a beolvasztás és a kiadás külön jóváhagyást kér.

**Mi változott:**
- Kártya: a háttérképen a gépek a saját színeikkel látszanak, és három kis kép (`tint_dark`, `tint_light`, `tint_mask`), valamint a téma állapotszínei (`colors`) is elmennek. A rajzot fekete és fehér állapotszínnel rajzolja ki; mivel az állapotszín csak összeadódik a képpel, ebből bármely szín kiszámolható. Az előnézet a mostani állapotok színeivel jelenik meg.
- Integráció (0.2.0, `allapot-szin` ág): állapotváltáskor átszínezi a képet, és új képverziót (`p`) ad, két kép között legalább 3 másodperccel. A `rev` a rajz azonosítója marad, ezért az érintések közben is érvényesek.
- Tessera-plugin (0.6.0, `kepes-szin` ág): a `p` szerint kéri a képet; a régi kép az új megérkezéséig kint marad.

**Tudnivaló a következőnek:**
- A kézi üzem a kártyán is csak jel, nem színez; a `displayBody` és az integráció `evaluate_body` ezért hagyja ki.
- Átfedő gépeknél a színezés a kisebb befoglalójúé.
- Frissítési sorrend: integráció és plugin, majd kártya, végül a rajz újraküldése. A `v1.7.0-beta.1` kártya az új integrációval nem küld (a kártya frissítését kéri); a már elküldött régi rajzok működnek tovább, színezés nélkül.

**Ellenőrzés:** `build.py`, `check.py`, `test.py` (173 egységteszt, 896 böngészős ellenőrzés, 0 hiba; ebből egy a színezett képet veti össze a közvetlenül kirajzolttal, három stílusban, két témában). Integráció: 423 teszt, a kártya kódjával összevetve is. Plugin: C++-tesztek, hivatalos plugin-ellenőrző, teljes firmware-fordítás (jc8012p4a1). Közös próba kitalált rajzzal a számítógépes előnézetben, két állapottal, sötét és világos nézetben: rendben.

**Nincs kipróbálva:** valódi Home Assistant és kijelző; a képcsere villogásmentessége futás közben (a Tessera forrása szerint a régi kép marad kint, de mozgásban nem láttuk).

**Próbakiadás (tulajdonosi jóváhagyással, 2026-12-20):** `v1.7.0-beta.2` erről az ágról, az integráció `v0.2.0-beta.1` próbakiadásával és a Tessera-plugin `kepes-szin` ágával együtt, beolvasztás és független ellenőrzés nélkül. A kártya fejlécében továbbra is `1.7.0` áll. A független ellenőrzés és a kijelzős próba a beolvasztás előtt még hátravan.

## 2026-12-20 – Claude (Anthropic) – m5-kijelzo-hasonlosag – A független ellenőrzés megjegyzéseinek javítása
**Állapot:** javítva; a javítások utóellenőrzésére és a kijelzős próbára vár

Az ellenőrzés a nyitott PR-eket blokkoló hiba nélkül, megjegyzésekkel elfogadta (a jelentését az ellenőrző adja be).
- **Felirat a színezett gépen:** ha egy rögzített felirat szabad hely híján gépre került, az átszínezés felülírta a betűit. A színezés most a feliratokkal együtt készül, így a betűk alatt nincs állapotszín. Új böngészős teszt, amely a javítás nélkül hibát jelez.
- Az integrációban javítva: képverzió visszaállított óránál, vezérlőkarakter a névben, gyorsítótár.

**Ellenőrzés:** `build.py --check`, `check.py`, `test.py` (173 egységteszt, 897 böngészős ellenőrzés, 0 hiba).

**Tudnivaló:** a `v1.7.0-beta.2` és az integráció `v0.2.0-beta.1` próbakiadása még e javítások nélküli.

## 2026-12-21 – Claude (Anthropic) – fix-40-aramlasnyil-figyelmeztetes – Elkezdve
**Feladat:** a #40 hibajegy: figyelmeztetés a kimaradó második áramlásnyilakról, a README kijelzős feliratának egységesítése, a `w` mező korlátozása.

**Tulajdonosi döntés rögzítése (2026-12-21):** a kijelzőre küldéshez tartozó mind az öt PR (a kártya #39 és #43, valamint az integráció és a Tessera-plugin tárolójának PR-jei) be van olvasztva a `main`-be, de béta marad. Stabil kiadás nincs; a kártya legutóbbi stabil kiadása a v1.6.0. Valódi kijelzős próba még nem volt.

## 2026-12-21 – Claude (Anthropic) – fix-40-aramlasnyil-figyelmeztetes – A #40 javítása
**Állapot:** kész, független ellenőrzésre vár (PR a `main`-be, nincs beolvasztva)

**Mi változott:**
- `src/display/compile.js`: ha a második áramlásnyilak az élőelem- (`maxSlots`) vagy a bájtkorlát (`DISPLAY_MAX_BYTES`) miatt kimaradnak, új `flow_second` figyelmeztetés sorolja fel a csöveket (eddig csendben maradtak ki, a `slot_limit` üres listát kapott). Új szöveg: `ed.send.w_flow_second` (hu, en).
- Ugyanott a `w` mező a kimenetben `x`/`y` mintájára a kép szélességére korlátozva és kerekítve.
- `README.md`: a funkciólista kijelzős sora (magyar és angol) „béta, csak a v1.7.0 próbakiadásban; stabil kiadásban még nincs, valódi kijelzőn még nem próbáltuk ki”, a fejléccel és a `CHANGELOG.md` v1.7.0 próbakiadásaival egyezően.
- `CHANGELOG.md`: bejegyzés a `[Kiadatlan]` részben; verziószám nem változott, címke és kiadás nem készült.

**Ellenőrzés:** `build.py`, `check.py`, `test.py` (173 egységteszt, 897 böngészős ellenőrzés, 0 hiba). A „limits: nothing disappears without a warning” teszt új részei a javítás nélkül hibát jeleznek (mindkét javítást külön visszarontva kipróbáltam).

**Tudnivaló:** a `w` túllépése valódi rajzon nem fordult elő (a szöveg előbb rövidül); a tesztben egy mesterségesen nagy szövegszélesség-mérő idézi elő. Kimaradó második nyíl esetén a fő nyíl megmarad, ezért ez figyelmeztetés, nem hiba.

## 2026-12-21 – Claude (Anthropic) – fix-40-aramlasnyil-figyelmeztetes – Közös szerződés összehangolása
**Állapot:** kész; a tulajdonos jóváhagyásával beolvasztásra kerül

- `docs/DISPLAY.md`: a Tessera-plugin `javitas-16` ágának (0.6.2) két új pontja bájtra azonosan átvéve (türelmi idő a „nincs kép” válasznál, sarokjelvény a régi vagy hiányzó képnél). Enélkül az integráció `tools/check_contract.py` ellenőrzése elbukna, amint a plugin ága beolvad. A kártya kódja nem változott.
- **Ellenőrzés:** a nyitott PR-eket (#44, #45, integráció #4, plugin #19, #20) egy külső MI átnézte (blokkoló hiba nélkül, a tulajdonos beillesztette a munkamenetbe; jelentés a `docs/reviews/`-ba nem készült). A tulajdonos 2026-12-21-én mind az öt PR beolvasztását jóváhagyta, új kiadás nélkül (kiadás az új funkciók után).

## 2026-12-21 – Claude (Anthropic) – fix-41-kuldes-ablak-ux – Küldés ablak használhatósága (#41)
**Állapot:** elkezdve

- Feladat: a #41 hibajegy három pontja a „Küldés a kijelzőre” panelen: méret-gyorsgombok, értékdoboz-szélesség előrejelzése, változás-összefoglaló újraküldés előtt. A `hvac-display` 2 szerződés és az integráció nem változik.
- Állapot a kezdéskor: a kijelzőre küldés PR-jei (#39, #43) 2026-12-21-én beolvasztva a `main`-be, de béta maradt (stabil kiadás nincs, a stabil kártya v1.6.0). Párhuzamosan egy másik ügynök a #40-en dolgozik (`src/display/compile.js`, `slot_limit`); ezért ez az ág a `compile.js`-hez nem nyúl.

## 2026-12-21 – Claude (Anthropic) – fix-41-kuldes-ablak-ux – Küldés ablak használhatósága (#41), zárás
**Állapot:** kész, független ellenőrzésre vár (PR a `main`-be)

**Elkészült (`src/editor/send.js`, új: `src/display/forecast.js`, `test/unit/forecast.test.mjs`):**
- **Méret-gyorsgombok:** 1228 × 685 (üres, teljes oldalas csempe 1280 × 800-as kijelzőn; alapérték, a súgóban kiemelve), 480 × 480, 800 × 480, 1280 × 800. A régi „Méret” lenyíló és az „Egyéni…” elem helyett gombcsoport (`role="group"`, `aria-pressed`); a szélesség és a magasság mezője mindig látszik.
- **Értékdoboz-előrejelzés:** `displayValueFit()` / `displayValueWarnings()`; figyelmeztetés `value_shrink` (csak kisebb betűvel fér el) és `value_over` (a legkisebb betűvel is kilóg). Feltevés (kódkommentben és a panel magyarázó sorában): a Tessera a Roboto betűvel rajzol (kicsi és közepes: normál, nagy: medium), a szerződés méreteiben (14/18/24 px); a táblázat a Roboto szélességeit kb. 3–10%-kal felfelé kerekíti. Mintaszövegek: a mostani érték és a legrosszabb eset, ugyanúgy, mint a `dspReserve` (előjel °-nál, legalább két számjegy, a felsorolt opciók, 12 bájtra vágva). Állapotszabálynál a jel helye (18 px) levonva. A figyelmeztetés az állapotok változását követi (a stúdió `setHass` értesíti a panelt, 1 s-os összevonással); a küldést nem akadályozza.
- **Változás-összefoglaló:** ha a `slug` már szerepel a `hvac_drawer/info` listájában, a panel a régi rajz fő képentitásának `d` attribútumából (`docs/DISPLAY.md` 5.) kiolvassa a méretet és a rekordokat, és fajtánként összeveti a mostani tervvel (`displayReadD`, `displayDiff`): pl. „+2 érték, −1 kapcsoló (érinthető terület)”, méret- és névváltozás; azonos darabszámnál azt is, hogy az elemek helye változott-e (a `d` szövegének egyezése). Ha a képentitás vagy a `d` nem olvasható, csak a méret és a név (az `info` válaszából) kerül összevetésre, és ezt a panel kiírja.

**Ellenőrzés:** `tools/build.py`, `tools/check.py` rendben; `tools/test.py`: 180 egységteszt (ebből 7 új), 937 böngészős ellenőrzés (ebből 40 új, `test_send_dialog_ux`: gyorsgombok, kiemelt súgó, figyelmeztetés állapotváltozás után, a küldés nem tiltott, összefoglaló fajtánként és méretváltozással, új `slug`-nál nincs, hiányzó képentitásnál a korlát kiírva; 1366 px világos/hu és 390 px sötét/en), 0 hiba.

**Korlátok, tudnivaló:**
- Az értékszélesség becslés: a valódi betűméret táblánként eltér (a Tessera betűi a kijelző sűrűségével skálázódnak; a `jc8012p4a1`-en épp 14/18/24 px), a végső mérést és a kisebb betűre váltást a plugin végzi. A mintarajzon (tanműhely) a szokásos méreteknél nincs figyelmeztetés (egységteszt őrzi), mert az elrendezés a böngészőben mért szélesség +4% +2 px-et hagy; a figyelmeztetés akkor jön, ha az érték azóta szélesebb lett, vagy a böngésző betűje keskenyebb a kijelzőénél.
- Az összefoglaló nem tudja megmondani, **melyik** entitás, szabály, felirat vagy rajzelem változott, mert az integráció csak a `d`, `v`, `s` attribútumokat teszi közzé (entitásazonosítót nem). Valódi kijelzőn és Home Assistanton nem próbáltam.

**Döntésre vár (tulajdonos):** kell-e részletesebb (entitásszintű) eltérés újraküldés előtt? Ehhez az integrációnak a tárolt `slots` listát (vagy egy lenyomatát) is ki kellene adnia, pl. a `hvac_drawer/info` válaszában rajzonként; ez mindhárom tárolót érintő szerződésbővítés lenne, ezért nem csináltam meg.

**Döntés (tulajdonos, 2026-12-21):** entitásszintű összefoglaló nem kell; a darabszám-, méret- és névösszefoglaló elég, a szerződés nem bővül.

## 2026-12-21 – Claude (Anthropic) – fix-ellenorzes-megjegyzesek – Az utóellenőrzés megjegyzéseinek javítása
**Állapot:** kész, független ellenőrzésre vár (PR a `main`-be, nincs beolvasztva)

Az utóellenőrzés (`docs/reviews/kiadatlan-2026-12-21-pr44-45.md`, PR #46) négy kisebb megjegyzéséből hármat javít:
- `src/display/forecast.js`, `displayCharEm`: az ékezetes latin betű az alapbetűje osztályába esik (Á → A, nagybetű 0,70 em; eddig 0,62 em, alulbecslés); a `…` széles; más nagybetű (görög, cirill) nagybetűként számít.
- `src/display/compile.js`: `w` legfeljebb `W - x` (eddig csak `W`).
- `src/editor/send.js`, `stop()`: a `statesTimer` törlés után `null`.
- **Nem javítva:** a `displayReadD` elfogadja a jó hosszúságú, de hibás belső karakterű rekordot; csak a változás-összefoglalóhoz olvas, kárt nem okoz.

**Ellenőrzés:** `build.py`, `check.py`, `test.py` (181 egységteszt, minden böngészős ellenőrzés átment). A közös tesztvektorok (`test/fixtures/display-vectors.json`) nem változtak.

## 2026-12-21 – Claude (Anthropic) – terv-trend-es-fmt3 – Félbehagyott ágak felmérése, terv a következő fejlesztésekhez
**Állapot:** kész (csak dokumentum), PR a `main`-be

- Mindhárom tároló félbehagyott ágai felmérve. Egyik sem olvasztható be: a kártya `feat-roadmap-bundle` és `sub-*` ágain csak egy WORKLOG-commit van (2026-12-15), a tényleges munka (sparkline + közös nyugtázás, több oldal, német) commitolatlanul áll egy másik eszköz munkafáiban. A részletek és a takarítás lépései: `docs/plans/2026-12-21-trend-es-fmt3.md`, A. rész.
- **Tulajdonosi döntések (2026-12-21):** több oldal és német nyelv elvetve; #25 (kompakt séma v2) lezárva, a kijelzőre küldés váltja ki. A trend mini-grafikon (B. rész) és a közös formátum 3 (#42, C. rész) következik. A közös nyugtázásról nincs döntés.
- `ROADMAP.md`: „Tervezett” és „Elvetve” rész; a kijelzős funkció „javítások újbóli független ellenőrzése” pontja kész (#46 jelentés, #47 javítás).

**Döntésre vár:**
- Ágak és munkafák törlése (terv A. rész): a tulajdonos jóváhagyása kell, előtte a commitolatlan sparkline+ack munka helyi WIP-commitba kerül.
- A C. rész szerződés-javaslatát (`hvac-display` 3) a tulajdonosnak jóvá kell hagynia, mielőtt kód készül.

## 2026-12-21 – Claude (Anthropic) – terv-trend-es-fmt3 – Az ágak rendezése (terv A. rész)
**Állapot:** kész, a tulajdonos jóváhagyásával

- **Megőrizve:** a trend mini-grafikon és a közös nyugtázás commitolatlan munkája helyi WIP-commitban, a `wip-sparkline-ack-2026-12-15` ágon (csak helyben, nincs feltöltve; a B. rész kiindulópontja). A próbaplugin a Tessera-plugin tárolójában a `proba-kepes-hatter-2026-12-19` címkén.
- **Eldobva:** a német fordítás és a több oldal commitolatlan munkája (a tulajdonos elvetette mindkettőt).
- **Törölve:** a beolvasztott és a lecserélt helyi és távoli ágak mindhárom tárolóban, a kártya `feat-roadmap-bundle`, `sub-*` és `subagent-*` ága, a Tessera-plugin `fix/issue-3-kodszabalyok` és `proba-kepes-hatter` távoli ága, valamint a beolvasztott ágak munkafái. A távoli tárolókban most csak a `main` és a nyitott PR-ek ágai vannak.
- **Nem nyúltam hozzá:** a tulajdonos kijelzős próbakörnyezetének munkafái (a kártya `m5-kijelzo-hasonlosag`, a Tessera-plugin `kepes-szin` és `proba-kepes-hatter`, az integráció `allapot-szin` ága, és két leválasztott munkafa). Ezek az ágak helyben megmaradtak, mert munkafa használja őket. Ha a próbakörnyezet már nem kell, a munkafákkal együtt törölhetők.

## 2026-12-21 – Gemini (Google) – m7-trend – Trend mini-grafikon felirat mellett (terv B. rész)
**Állapot:** befejezve (független ellenőrzésre vár, `m7-trend` ág)

**Elkészült:**
- **Átvétel a `wip-sparkline-ack-2026-12-15` ágról (csak a trend rész, a nyugtázás/`ack*` és `options.ack_entity` kimaradt):** `src/sparkline.js` (tiszta függvények, DOM nélkül), a `src/config.js` `cfgSparkline`, a `src/render/svg.js` és `src/render/styles.js` trend rajza, valamint a `src/card.js` `callWS` előzménylekérése (átnézve és javítva: `cfgSparkline` tartományon kívüli értékre most hibát jelez; `set hass` periodikus lekérés-ellenőrzés `CARD_SPARK_THROTTLE_MS` mellett; `sparkTitle` min/max tooltip a szótárból; élő pontoknál ablakra vágás `now - windowMs`).
- **Build (`tools/build.py`):** `sparkline.js` az `ORDER` és a `PURE` listában.
- **Szerkesztő (`src/editor/props.js`), szótár (`src/i18n.js`):** a felirat tulajdonságai között be/ki kapcsoló, időablak (óra, 1–168) és pozíció (`right | left | below | above`), HU/EN szövegek.
- **Kijelzőre küldés (`src/display/compile.js`):** trendes feliratnál új `sparkline_left` figyelmeztetés; a statikus háttérképre nem kerül, a közös tesztvektorok nem változtak.
- **Dokumentáció:** `docs/CONFIG.md` 6. pont, `docs/ARCHITECTURE.md`, `docs/GUIDE.md`, `CHANGELOG.md` (`[Kiadatlan]`), `ROADMAP.md`.
- **Tesztek:** új egységtesztek (`test/unit/sparkline.test.mjs`, 6 teszt), `test/unit/config.test.mjs` alapérték frissítve (`sparkline: null`), új böngészős teszt (`test_sparkline` a `test/browser_test.py`-ban: 390/1366 px, világos/sötét, `callWS` gúnyolva, percenként legfeljebb 1 hívás, részleges frissítés, `callWS` hibaág, 20 feliratos teljesítménypróba).
- **Ellenőrzés:** `python3 tools/build.py --check`, `python3 tools/check.py`, `python3 tools/test.py` — **186/186 egységteszt, 961/961 böngészős ellenőrzés, 0 hiba**.

**Nyitva maradt:**
- Független MI-ellenőrzés (`docs/REVIEW.md`), PR a `main`-be és tulajdonosi jóváhagyás.
- Valós Home Assistant példányban kipróbálás (`history/history_during_timestamp` valódi recorder adattal).
- C. rész (közös formátum 3, #42): az 1. lépés (`m8-fmt3-szerzodes` dokumentum-PR mindhárom tárolóban) külön következik; a 2–4. lépéshez a tulajdonos jóváhagyása kell.

## 2026-12-21 – Gemini (Google) – docs-reszletes-utmutato – Képes funkcióútmutató és dokumentációs szabály
**Állapot:** befejezve (PR a `main`-be, független ellenőrzésre vár)

**Elkészült:**
- **`docs/FEATURES.md`:** teljes, képes magyar útmutató a `v1.7.0` (`schema: 1`) minden funkciójáról, a 3 szimbólumstílusról (`flat`, `illustrated`, `modern`), minden szimbólum-beállításról (`rotation`, `scale`, `mirror`, `alarm`, `manual`, `position`, `params.circuits`, `probe`, `state_rules`), mind a 91 beépített szimbólumról, a saját SVG szimbólumokról, a 10 csőközégről, a trend mini-grafikonról (`sparkline`), a riasztáskezelésről, a grafikus szerkesztőről, a kijelzőre küldésről (`hvac-display` 3 béta és `hvac-tessera-v3`) és a hibakódokról.
- **Új képernyőképek (`docs/img/`, kitalált adatokkal, a `dist/ha-hvac-drawer.js`-ből generálva):** `styles-comparison-light.png`, `styles-comparison-dark.png`, `symbol-states-showcase.png`, `sparkline-demo.png`, `send-dialog.png`.
- **Kötelező szabály (`AGENTS.md`, `docs/REVIEW.md`):** minden új funkció, új szimbólum, új/módosított konfigurációs opció vagy látható UI-változás esetén kötelező bővíteni a `docs/FEATURES.md` fájlt (és vizuálisan releváns változásnál frissíteni / hozzáadni a képeket a `docs/img/` mappában).
- **`README.md`:** hivatkozás a `docs/FEATURES.md`-re a Dokumentáció táblázatban.

**Nyitva maradt:**
- Pull request ellenőrzése és beolvasztása tulajdonosi jóváhagyással.

## 2026-12-21 – Gemini (Google) – fix-sparkline-ws-command – Trend mini-grafikon WS parancsnév javítása
**Állapot:** befejezve (beolvasztva a `main`-be: PR #60)

**Elkészült:**
- Valós Home Assistant próbán derült ki, hogy a `src/card.js` a nem létező `history/history_during_timestamp` WebSocket parancsot hívta a helyes `history/history_during_period` helyett, és a `.catch(() => {})` csendben elnyelte az `unknown_command` hibát.
- Javítva: `src/card.js`, `src/sparkline.js` (komment), `test/browser_test.py` (`callWS` mock), `docs/CONFIG.md`; `dist/ha-hvac-drawer.js` újraépítve.

**Nyitva maradt:**
- PR ellenőrzése és beolvasztása, majd próba valós Home Assistanton.
- A nyitott `docs-reszletes-utmutato` PR-ben (#59) lévő `docs/FEATURES.md`-ben is érdemes `history/history_during_period`-ra javítani a nevet.

## 2026-12-21 – Gemini (Google) – fix-issues-61-69 – Átnézési hibajegyek javítása (#61–#69)
**Állapot:** elkezdve

**Terv:** a kódkontrolból nyílt 9 hibajegy (#61–#69) javítása külön, friss kontextusú alügynökökkel (1 issue = 1 ügynök), függőségi hullámokban:
1. hullám: #61 (konfigurációs automatikus azonosító előfoglalás), #66 (belső műveletkezelő tartományfüggő toggle), #68 (trend adatkezelés kiemelése `src/spark_store.js` tiszta modulba).
2. hullám: #62 (csak `attribute`/`entity` feltétel elutasítása), #64 (trend WS-hiba naplózása és jelzése), #69 (közös `labelRawValue` kiolvasás).
3. hullám: #67 (`alarm_when: { unavailable: false }` figyelmeztetés), #63 (trend inkrementális/ritkább újratöltés), #65 (trend lecsatolás-visszacsatolás utáni azonnali újratöltés).
A #57 (kijelzőn alapjel állítása) három tárolót érintő szerződésbővítés, tulajdonosi döntésre vár, ebbe az ágba nem kerül bele.

## 2026-12-21 – Gemini (Google) – fix-issues-61-69 – Átnézési hibajegyek javítása (#61–#69), zárás
**Állapot:** befejezve (független ellenőrzésre vár, PR a `main`-be)

**Elkészült** (mind a 9 hibajegy külön, friss kontextusú alügynökkel, külön commitban javítva):
- **#61 (`src/config.js`, `test/unit/config.test.mjs`):** `cfgList` előre gyűjti az érvényes kifejezett azonosítókat (`reserved`), `nextId()` mind `used`-ot, mind `reserved`-et elkerüli; nincs hamis `dup_id`, valódi ismétlésnél továbbra is jelzi.
- **#62 (`src/config.js`, `test/unit/config.test.mjs`, `test/unit/alarms.test.mjs`):** `cfgWhen` `bad_when` hibával elutasítja a csak `attribute`/`entity` mezőt tartalmazó, összehasonlítás nélküli feltételeket (`state_rules` és `alarm_when` alatt is), miközben az üres `{}` szabálynál megmarad.
- **#63 (`src/spark_store.js`, `test/unit/spark_store.test.mjs`, `test/browser_test.py`, `docs/CONFIG.md`, `docs/FEATURES.md`, `docs/GUIDE.md`):** `SPARK_REFRESH_MS = 15 min` inkrementális frissítés (`lastSyncMs` alapú `start_time`, `sparkMergePoints` összefésülés bal oldali horgonnyal és ablakra vágással), közben csak élő hozzáfűzés.
- **#64 (`src/card.js`, `src/render/svg.js`, `src/i18n.js`, `test/unit/i18n.test.mjs`, `test/browser_test.py`):** kártyánként egyszeri `console.warn` a WS parancsnévvel és biztonságos hibakóddal (titok és entitásérték nélkül) + lokalizált `<title>` (`spark.unavailable`) üres grafikonon hiba esetén.
- **#65 (`src/spark_store.js`, `test/unit/spark_store.test.mjs`, `test/browser_test.py`):** `SparkStore.invalidate()` lecsatoláskor visszaállítja a be nem fejezett bejegyzések `fetchedAt` értékét (`loaded ? lastSyncMs : 0`), így visszacsatoláskor azonnal újraindul a megszakított lekérés.
- **#66 (`src/util.js`, `src/actions.js`, `docs/CONFIG.md`, `docs/FEATURES.md`, `test/unit/util.test.mjs`, `test/browser_test.py`):** `resolveToggleService()` tiszta segédfüggvény tartományfüggő belső toggle-höz (`lock`, `cover`, `valve`, `climate`, `water_heater`, `humidifier`, `media_player`, egyébként `homeassistant.toggle`).
- **#67 (`src/config.js`, `src/i18n.js`, `docs/CONFIG.md`, `docs/FEATURES.md`, `docs/GUIDE.md`, `test/unit/alarms.test.mjs`, `test/unit/i18n.test.mjs`, `test/browser_test.py`):** nem blokkoló `alarm_always_available` figyelmeztetés önálló `alarm_when: { unavailable: false }` feltételre (HU/EN, kártyán és szerkesztőben is megjelenik, a feltétel megmarad).
- **#68 (`src/spark_store.js`, `tools/build.py`, `src/card.js`, `docs/ARCHITECTURE.md`, `test/unit/spark_store.test.mjs`):** trend gyorsítótár, tervezés, válaszfeldolgozás és élő pont-hozzáfűzés kiemelve a DOM-mentes `SparkStore` (`PURE`) modulba.
- **#69 (`src/rules.js`, `src/spark_store.js`, `test/unit/rules.test.mjs`):** közös `labelRawValue(label, stateObj)` segédfüggvény a `computeLabelView` és a `SparkStore.appendLive` számára.
- `dist/ha-hvac-drawer.js` újraépítve, `CHANGELOG.md` `[Kiadatlan]` rész bővítve.

**Ellenőrzés:** `python3 tools/build.py --check`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (**215/215 egységteszt, 991/991 böngészős ellenőrzés, 0 hiba**).

**Nyitva maradt:**
- Független MI-ellenőrzés (`docs/REVIEW.md`) a PR-re és tulajdonosi jóváhagyás beolvasztás előtt.
- **#57** (kijelzőn alapjel állítása: `number` / `input_number`): 3 tárolót érintő `hvac-display` szerződésbővítés, külön tulajdonosi döntés és szerződés-javaslat szükséges.

**Döntésre vár (tulajdonos):**
- A PR beolvasztása a független ellenőrzés után; új patch kiadás (`v1.7.2`) igénye.
- A **#57** szerződés-javaslatának indítása.

## 2026-12-21 – Gemini (Google) – fix-issues-61-69 – PR #70 ellenőrzési találatok javítása
**Állapot:** javítva; független utóellenőrzésre vár (PR #70)

**Elkészült** (`docs/reviews/kiadatlan-2026-12-21-pr70.md`, visszaküldve 1 blokkoló + kisebb megjegyzésekkel):
- **1. és 2. találat (❌ blokkoló, #63):** `SparkStore.appendLive` (`src/spark_store.js`) az ablakra vágáskor most megőrzi a `cutoff` előtti utolsó pontot `{ t: cutoff, v }` bal oldali horgonyként (ugyanúgy, mint a `sparklineExtract` és a `sparkMergePoints`), és az azonos időbélyegű pontot felülírja. Új egységteszt (`test/unit/spark_store.test.mjs`) és böngészős teszt (`test/browser_test.py`) a 30 órája állandó érték → élő pont → 15 perces inkrementális frissítés láncra (`M1.5 ` bal szélen induló útvonal).
- **3. találat (⚠️ kisebb, #66):** `resolveToggleService` (`src/util.js`) a HA frontend `toggleEntity` szabályához igazítva (`STATES_OFF`: `off`, `closed`, `locked`), így `closing`, `standby`, `unknown`, `unavailable` és `null` állapotoknál is a HA-val megegyezően zár/kikapcsol; egységtesztek bővítve (`test/unit/util.test.mjs`).
- **4. találat (⚠️ kisebb, #62):** `docs/CONFIG.md` 8. pont (és angol összefoglaló) + `CHANGELOG.md` kiegészítve az új `bad_when` viselkedéssel és a „mindig” szabály (`when` nélkül vagy `{}`) útmutatásával.
- **6. találat (⚠️ apróság, #64):** `src/card.js` kétargumentumos `.then(onFulfilled, onRejected)`-et használ, hogy a rajzolási kivétel ne keveredjen a WS-hibával; a `CHANGELOG.md` „konfigurációnként egyszer” megfogalmazásra pontosítva.
- **5. találat (⚠️ kisebb, #67):** meglévő `svg_removed` minta szerint marad (az ellenőrző is elfogadhatónak minősítette).

**Ellenőrzés:** `python3 tools/build.py --check`, `python3 tools/check.py` (minden szabály zöld), `python3 tools/test.py` (**216/216 egységteszt, 992/992 böngészős ellenőrzés, 0 hiba**).

**Nyitva maradt:** független utóellenőrzés a javítási commitra, majd tulajdonosi jóváhagyás a PR #70 beolvasztásához.

## 2026-12-22 – Gemini (Google) – fix-issues-61-69 – Utóellenőrzés megjegyzéseinek (U-1, U-2) javítása és PR #70 beolvasztása
**Állapot:** befejezve (tulajdonosi jóváhagyással)

**Elkészült** (`docs/reviews/kiadatlan-2026-12-21-pr70-2.md` elfogadva megjegyzésekkel; a tulajdonos kérésére az U-1 és U-2 megjegyzések javítva a beolvasztás előtt):
- **U-1 (`src/card.js`):** a `_maybeFetchSparklines` `.then` sikeres ágának törzse saját `try/catch`-et kapott, így rajzolási kivétel nem okoz kezeletlen Promise-elutasítást és nem keveredik WS-hibával.
- **U-2 (`src/util.js`, `src/actions.js`):** `resolveToggleService` hiányzó állapotobjektum (`null`) vagy hiányzó tartomány esetén `null`-t ad, a belső `toggle` ilyenkor nem hív szolgáltatást (egyezve a HA felület `toggleEntity` viselkedésével). Egység- és böngészős teszt bővítve.
- `dist/ha-hvac-drawer.js` újraépítve; kiadás a tulajdonos kérésére még nem készült (előbb a #57 következik, utána egy közös kiadás).

## 2026-12-22 – Gemini (Google) – feat-number-picker – Kijelzőn alapjel állítása (#57, kártyaoldal)
**Állapot:** befejezve (független ellenőrzésre vár; a társ-PR-ek az integrációban és a Tessera-pluginban ugyanazzal a `docs/DISPLAY.md`-vel készültek)

**Elkészült:**
- `docs/DISPLAY.md`: `kind: "number"` (`number` / `input_number`), `d` rekord `"3"` jelző, `hvac_drawer/number` WS parancs (élő `current`, `min`, `max`, `step`, `unit`), `hvac_drawer.set_number` művelet (bájtra azonos mindhárom tárolóban).
- `src/display/compile.js`, `src/display/wire.js`, `src/editor/send.js`: `DISPLAY_NUMBER_DOMAINS`, automatikus `kind: "number"` export (`tap_action: none` kivételével), `"3"` csomagolás a `d`-ben, régi `fmt < 3` szűrés.
- `docs/FEATURES.md`, `CHANGELOG.md`, `test/unit/display_fmt3.test.mjs`, `dist/ha-hvac-drawer.js`.

## 2026-12-22 – Claude Opus 5.5 (Anthropic) – feat-number-picker – Független ellenőrzés (#57) és K-1 javítás
**Állapot:** ellenőrzés kész (visszaküldve); a K-1 javítása a tulajdonos kérésére elkészült, újabb független ellenőrzésre vár.

**Elkészült:**
- Jelentés: `docs/reviews/kiadatlan-2026-12-22-pr71-57.md` (PR #71, integráció #10, plugin #28). Egy blokkoló hiba (K-1), megjegyzések K-2 … K-8.
- K-1 javítás („képességjelző az info-ban”): az integráció `hvac_drawer/info` válasza `tap_kinds` listát ad; a kártya (`displayTapKinds`, `src/editor/send.js`) csak ezeket az érintéstípusokat küldi, a többit `tap_kind_left` figyelmeztetéssel kihagyja. `docs/DISPLAY.md` mindhárom tárolóban azonos (info mező, 8. pont: régi plugin, frissítési sorrend).

**A következőnek:**
- A K-1 javítást én írtam, így annak ellenőrzése egy másik ügynök feladata.
- Nyitott: K-2 (a `select` export szűkülése és a „`tap_action: none` kivételével” szöveg pontatlansága, mindhárom tárolóban), K-3 … K-8.
- Korábbi hiba, nem javítva: a `w_old_integration` figyelmeztetést a kód nem mutatja.

**Döntésre vár:** a K-2 szándékos-e (a `select` csak alapértelmezett / `more-info` érintésnél legyen választó), vagy maradjon a régi viselkedés.

## 2026-12-22 – Claude Opus 5.5 (Anthropic) – feat-number-picker – K-2 döntés rögzítése
**Állapot:** kész; független ellenőrzésre vár (a K-1 javítással együtt).

- A tulajdonos döntése: a `select` / `input_select` (és a `number` / `input_number`) választó csak alapértelmezett vagy `more-info` `tap_action` esetén jön létre; más `tap_action` mellett nem lesz érintés. Ez szándékos, a kód nem változott.
- `docs/DISPLAY.md` (mindhárom tárolóban azonos) és `CHANGELOG.md` szövege ehhez igazítva; „Módosítva” bejegyzés a `select` viselkedésváltozásról.
- Új egységteszt (`test/unit/display_fmt3.test.mjs`): `select` + `toggle` / `navigate`, `number` + `toggle` / szolgáltatáshívás / `none`.
- Nyitva: K-3 … K-6, K-7 (régi integrációs szűrés teszt), K-8 (Tessera CHANGELOG).

## 2026-12-22 – Gemini (Google) – feat-number-picker – Ellenőrzési megjegyzések (K-3–K-8) javítása (#57)
**Állapot:** kész; független utóellenőrzésre vár (mindhárom PR: #71, #10, #28)

**Elkészült:**
- **K-3 (`docs/DISPLAY.md`, mindhárom tárolóban azonos):** a `number` pont bővítve a `min >= max`/`unknown`/nem szám → `unavailable` szabályokkal, az alapértelmezett `0`/`100`/`1` határokkal, a `unit` 12 bájtos UTF-8 korlátjával és a `set_number` hibakódjaival.
- **K-4 (`tessera-hvac-drawer`):** `number_decimals` felső határa 3-ról 6-ra emelve (`step = 0.0001`, `0.0005` tesztelve `tests/test_display.cpp`-ben).
- **K-5 (`tessera-hvac-drawer`):** új UTF-8-biztos `copy_utf8` segéd (`hvac_display.h`) a `NumberPopup` `unit_` és `name_` másolásához, több-bájtos csonkítási teszttel.
- **K-6 (`src/display/compile.js`):** az automatikus `select`/`number` ág korai visszatérése előtt is jelzi az `actions_omitted` figyelmeztetést nem alapértelmezett `hold_action`/`double_tap_action` esetén (`test/unit/display_fmt3.test.mjs`).
- **K-7 (`test/browser_test.py`):** új böngészős teszt (`old_fmt2` integráció, `fmt: 2`, nincs `tap_kinds`): `fmt: 2`-ként küld, a 3 `number` érintés kimarad `tap_kind_left` figyelmeztetéssel, `kind`/`name` törölve.
- **K-8 (`tessera-hvac-drawer`):** `docs/KIJELZOS-PROBA.md` 8. pont (`NumberPopup` kijelzős próbalista). A `tessera-hvac-drawer/CHANGELOG.md` nem kaphat `## Kiadatlan` fejezetet, mert a hivatalos `tessera-plugins/tools/check.py` megköveteli, hogy minden `##` címsor háromtagú verziószám legyen és az első pontosan egyezzen a `tessera-plugin.yaml` `version` mezőjével; a `#57` Tessera CHANGELOG-bejegyzése ezért a tulajdonos által jóváhagyott kiadási verzióemeléssel együtt kerül be.


## 2026-12-22 – Claude Opus 5.5 (Anthropic) – feat-number-picker – Független utóellenőrzés (#57, 2. kör)
**Állapot:** kész, **elfogadva megjegyzésekkel**; jelentés: `docs/reviews/kiadatlan-2026-12-22-pr71-57-2.md` (PR #71 @ `bdffc76`, integráció #10 @ `346e906`, plugin #28 @ `b7d1f10`).

- Friss munkamenetben, a K-1 … K-8 javításokon nem dolgozva. Minden helyi ellenőrzés és mindhárom PR CI-je zöld.
- K-1 … K-8 rendben; a K-7 böngészős teszt a `fmt` 2-es `kind` / `name` törlést és a `select` szűrést nem fedi (U-2). A Tessera CHANGELOG megkötése (K-8) a hivatalos `tools/check.py` alapján valós.
- Új megjegyzések: U-1 (`copy_utf8` gyengébb a meglévő `copy_text`-nél), U-2 (K-7 tesztrajz), U-3 … U-6 tájékoztató.

**A következőnek:** az U-1 és U-2 javítása ajánlott, de nem feltétele a beolvasztásnak. Beolvasztás után a `CARD_REF` / `TESSERA_REF` a `main` commitokra írandó; kiadáskor a plugin CHANGELOG #57 bejegyzése (U-5).

**Döntésre vár (tulajdonos):** a három PR beolvasztása; az U-1 / U-2 előtte vagy külön javítva.

## 2026-12-22 – Gemini (Google) – main – v1.8.0 kiadás (társ-kiadások: integráció v0.4.0, Tessera-plugin v0.8.0)
**Állapot:** befejezve (a tulajdonos jóváhagyásával; az U-1 és U-2 a tulajdonos döntése szerint későbbi körre marad)

**Elkészült:**
- Beolvasztva: `tessera-hvac-drawer` PR #28 (`3ca6c1d`), `ha-hvac-drawer` PR #71 (`cbf4093`), `ha-hvac-drawer-integration` PR #10 (`519f81f`), független utóellenőrzés (`docs/reviews/kiadatlan-2026-12-22-pr71-57-2.md`, elfogadva megjegyzésekkel) és zöld CI után.
- Kártya (`v1.8.0`): tartalmazza a PR #70 (#61–#69 javítások) és a PR #71 (#57 kijelzőn alapjel állítása, `tap_kinds` képesség-egyeztetés, `select` érintés pontosítása) változásait; `src/version.js`, újraépített `dist/ha-hvac-drawer.js`, `CHANGELOG.md`, `README.md`.
- Társ-kiadások (`docs/DISPLAY.md` 8. pont frissítési sorrendjében): `tessera-hvac-drawer` `v0.8.0` (`tessera-plugin.yaml` és `CHANGELOG.md` 0.7.0 + 0.8.0 pótlásával), `ha-hvac-drawer-integration` `v0.4.0` (`manifest.json`, `const.py`, `CHANGELOG.md`, `CARD_REF`/`TESSERA_REF` a kiadási `main` commitokra rögzítve).

**Nyitva maradt (későbbi körre):**
- Az utóellenőrzés U-1 (`copy_utf8` → `copy_text` a Tessera pluginban) és U-2 (K-7 tesztrajz bővítése) megjegyzései, valamint a korábbi `w_old_integration` figyelmeztetés.
- Valódi Home Assistant példányban és Tessera kijelzőn történő próba (`docs/KIJELZOS-PROBA.md` 8. pont).

## 2026-12-22 – Gemini (Google) – fix-issues-72-74 – Utóellenőrzési hibajegyek javítása (#72, #73, #74; Tessera #29, #30)
**Állapot:** elkezdve

**Terv:** a nyitott hibajegyek javítása friss kontextusú alügynökökkel (1 hibajegy = 1 alügynök):
- `ha-hvac-drawer` (`fix-issues-72-74`): #74 (`tap_kind_left` kiszűrése a diff-összefoglalóból és a 40-es érintéskorlát elől), #72 (`w_old_integration` figyelmeztetés régi `fmt < 3` integrációnál), #73 (böngészős tesztrajz bővítése `select`, `name`-es `toggle` és késleltetett `info` móddal).
- `tessera-hvac-drawer` (`fix-issues-29-30`): #29 (`copy_utf8` lecserélése `copy_text`-re), #30 (`NumberPopup` szélső esetek: `< 1e-6` lépésköz, nagy tartomány UTF-8-biztos puffere, rácson kívüli kezdőérték, `docs/KIJELZOS-PROBA.md` 8. pont bővítése).
- `ha-hvac-drawer-integration`: jelenleg nincs nyitott hibajegy (`0` nyitott issue); a javítások után szerződés- és paritásellenőrzés fut.

## 2026-12-22 – Gemini (Google) – fix-issues-72-74 – Utóellenőrzési hibajegyek javítása (#72, #73, #74; Tessera #29, #30), zárás
**Állapot:** befejezve (független ellenőrzésre vár; PR-ek megnyitva, nincs beolvasztva)

**Elkészült** (minden hibajegy külön, friss kontextusú alügynökkel, külön commitban javítva):
- **`ha-hvac-drawer` (`fix-issues-72-74`):**
  - **#74 (`fa452dd`):** `DISPLAY_TAP_KINDS` (`src/display/wire.js`), opcionális `opts.tapKinds` szűrés a `displayCompile`-ban még a `tap_over`, a 40-es `tap_limit` és a bájtkorlát előtt (`src/display/compile.js`); `displayReadD` / `displayDiff` `d` v2 (`fmt 3`) és `fmt 2` támogatás (`src/display/forecast.js`); `src/editor/send.js` `_tapKinds()`/`_tapKindsKey()` újrarajzolással képességváltozáskor, így a `.send-sum`, `displayDiff`, `tap_limit` és a kimenő csomag összhangban van; `docs/FEATURES.md`, egység- és böngészős tesztek.
  - **#72 (`2545a85`):** `src/editor/send.js` `_showWarnings()` idempotens ürítéssel és `old_integration` (`ed.send.w_old_integration`) figyelmeztetéssel `info.fmt < 3` (`oldFmt`) esetén, önállóan és `tap_kind_left` mellett is, aszinkron `_check()` frissítéssel is; `docs/FEATURES.md`, HU/EN i18n egységteszt és böngészős tesztek.
  - **#73 (`56a78c7`):** `test/fixtures/display-workshop.js` bővítve `name`-es megerősítéses `toggle` (`switch.muhely_szivattyu`) és `select.vezerlo_uzemmod` elemmel (a `test/fixtures/display-vectors.json` változatlan maradt); `test/browser_test.py` `WS_MOCK` késleltetett `slow_info_*` móddal és szigorított `ok` / `no_kinds` / `old_fmt2` ellenőrzésekkel (`kind`/`name`/`select` szűrés és aszinkron `info` válasz utáni frissítés).
  - `CHANGELOG.md` `[Kiadatlan]` szakasz és `dist/ha-hvac-drawer.js` naprakész.
- **`tessera-hvac-drawer` (`fix-issues-29-30`, PR #31):**
  - **#29 (`fc146b2`):** `copy_utf8` lecserélve a meglévő `copy_text`-re (null-biztos védelemmel és 3 paraméteres túlterheléssel `hvac_display.h`-ban, `NumberPopup` `name_` és `unit_` átállítva `hvac_display.cpp`-ben), bővített UTF-8 tesztek `tests/test_display.cpp`-ben.
  - **#30 (`448e8d5`):** `number_decimals` skálaarányos tűrése (`MAX_NUMBER_DECIMALS = 9`, `< 1e-6` lépésközök támogatása), `format_decimals`, `step_number` `dir == 0` esetén csak tartományra vág (nem kerekít rácsra), UTF-8-biztos `format_number` / `format_number_range` nagyobb pufferekkel (64 / 128 B), változatlan értéknél a Beállítás gomb nem küld `set_number` műveletet, bővített `tests/test_display.cpp` és `docs/KIJELZOS-PROBA.md` 8. pont (8.4–8.8). `CHANGELOG.md` a `tessera-plugin-check` szabálya miatt kiadásig változatlan.
- **`ha-hvac-drawer-integration`:** nincs nyitott hibajegy; `tools/check_contract.py` (3× ok), `ruff` és `HVAC_CARD_DIR=../ha-hvac-drawer pytest -n auto` lefutott.

**Nyitva maradt:**
- Független MI-ellenőrzés (`docs/REVIEW.md`) a kártya és a Tessera PR-re, majd tulajdonosi jóváhagyás a beolvasztáshoz.
- A Tessera PR #31 kiadáskori `CHANGELOG.md` bejegyzése (#29, #30) a következő verzióemeléssel együtt.
- Valódi Home Assistant és Tessera kijelzős próba (`docs/KIJELZOS-PROBA.md` 8. pont).

## 2026-12-22 – Claude Opus 5.5 (Anthropic) – fix-issues-72-74 – Független ellenőrzés (#72, #73, #74; Tessera #29, #30)
**Állapot:** kész, **elfogadva megjegyzésekkel**; jelentés: `docs/reviews/kiadatlan-2026-12-22-pr75-31.md` (PR #75 @ `6cdafff`, Tessera PR #31 @ `448e8d5`, integráció `main` @ `6ffa2fc`).

- Friss munkamenetben, a vizsgált javításokon nem dolgozva. Minden helyi ellenőrzés (kártya: build, vektorok, `check.py`, 225 egység- és 1056 böngészős ellenőrzés; Tessera: vektorok, YAML/JSON; integráció: szerződés 3× ok, `ruff`, 445 `pytest`) és mindkét PR CI-je zöld.
- Mind az öt hibajegy javítása megvan; a `display-vectors.json` nem változott, a `docs/DISPLAY.md` mindhárom tárolóban azonos.
- Új megjegyzések: R-1 (küldés utáni újraellenőrzés nem rajzol újra), R-4 (a Tessera `step_number` szélsőségesen nagy `érték / lépésköz` aránynál beragad), R-2, R-3, R-5, R-6 tájékoztató.

**A következőnek:** az R-1 és R-4 javítása ajánlott, de nem feltétele a beolvasztásnak. Kiadáskor a Tessera CHANGELOG #29 / #30 bejegyzése.

**Döntésre vár (tulajdonos):** a két PR beolvasztása; az R-5 (tartományon kívüli élő érték „Beállítás” viselkedése) szándékos-e.

## 2026-12-22 – Gemini (Google) – fix-issues-72-74 – Ellenőrzési megjegyzések lezárása (R-1, R-4, R-5)
**Állapot:** kész; beolvasztásra vár (PR #75 és Tessera PR #31)

- **R-1 (`ha-hvac-drawer`, `src/editor/send.js`):** közös `_applyCheck(check)` segédfüggvény a `_check()` és a küldés utáni `_showResult()` számára — ha a `max_slots` vagy a `tapKinds` megváltozott (és `check.ok`), a küldőablak újrarajzol, frissíti a `.send-sum` összegzőt, a figyelmeztetéseket és a diffet, miközben a küldés eredményét (`.msg.ok`, `.send-entity`) megtartja. Regressziós böngészős teszt hozzáadva (`test/browser_test.py`, `fmt 3 → fmt 2` és `fmt 2 → fmt 3 + max_slots: 5`).
- **R-4 (`tessera-hvac-drawer`, PR #31):** a `step_number` szélsőségesen nagy `érték / lépésköz` arány melletti beragadása javítva a társ-PR-ben.
- **R-5 (tulajdonosi döntés):** marad a jelenlegi viselkedés — ha a HA-beli élő érték a `min .. max` tartományon kívül van, megnyitáskor a határra vágott érték látszik, és léptetés nélküli „Beállítás” szándékosan nem küld semmit (biztonságos, nincs nem kért írás).

## 2026-12-22 – Claude Opus 5.5 (Anthropic) – fix-issues-72-74 – Független utóellenőrzés, 2. kör (R-1, R-4, R-5)
**Állapot:** kész, **elfogadva megjegyzésekkel**; jelentés: `docs/reviews/kiadatlan-2026-12-22-pr75-31-2.md` (PR #75 @ `a9d98ab`, Tessera PR #31 @ `4598114`, integráció `main` @ `6ffa2fc`).

- Az R-1 (`_applyCheck()`: újrarajzolás küldés után, az eredményüzenet megmarad) és az R-4 (`step_number` nem ragad be, `format_decimals` nagy értéknél zajmentes) javítása helyes; az R-5 a `docs/KIJELZOS-PROBA.md` 8.9 pontjában és a WORKLOG-ban pontosan rögzítve.
- Minden helyi ellenőrzés (kártya: 225 egység- és 1071 böngészős ellenőrzés; Tessera: vektorok, YAML/JSON; integráció: szerződés 3× ok, `ruff`, 445 `pytest`) és mindkét PR CI-je zöld. Az R-4 számtanát Python-másolaton próbáltam (helyi C++ fordító nincs).
- Új megjegyzések: S-1 … S-3, mind tájékoztató.

**A következőnek:** kiadáskor a Tessera CHANGELOG #29 / #30 bejegyzése; valódi kijelzős próba (8.1 … 8.9).

**Döntésre vár (tulajdonos):** a két PR beolvasztása.

## 2026-12-23 – Claude Opus 5.6 (Anthropic) – feat-mode-tile – Üzemmód-jelkocka (`mode_tile`)
**Állapot:** kész, független ellenőrzésre vár (az ág a `main` @ `d52902a` commitból indult, a PR #75 nincs benne).

**Elkészült (tulajdonosi kérés, a négy bemutatott változatból a „jelkocka” lett kiválasztva):**
- Új szimbólum mindhárom stílusban: kézi ki, kézi be, automata, késleltetett, védett. A `modes` leképezésből az eszközön nem létező üzemmód kihagyható (`src/config.js` `cfgModes`, `src/rules.js` `resolveMode`). Nem sémaváltás: új típus, új, csak nála értelmezett mező.
- Ismeretlen állapotnál kérdőjel, érték nélkül semleges `0 I A` jel; az üzemmód az `aria-label`-ben is szerepel. Az `attribute` ennél a típusnál működik.
- A kulcs `manual_off` / `manual_on`, nem `off` / `on`, mert azokat a YAML logikai értéknek olvashatja.
- Szerkesztő: *Üzemmódok* mezők; Tessera kategória: `ct`.
- Tesztek: `test/unit/mode_tile.test.mjs`, `test_mode_tile` (3 stílus, 2 téma, 390 és 1366 px, szerkesztő). Eredmény: 225 egységteszt, 1051 böngészős ellenőrzés, `check.py` zöld. Galériaképek újragenerálva.

**Nyitva maradt:**
- A kijelzőre küldött háttérképen és a Tessera exportban a kocka nem mutatja az élő üzemmódot (semleges jel); mellé felirat tehető. Élő jelkocka a kijelzőn a wire-formátum és a Tessera-plugin bővítését kívánná.
- Valódi Home Assistantban nem volt kipróbálva.
- A PR #75 beolvasztása után a `CHANGELOG.md`, a `docs/WORKLOG.md` és a `dist/` ütközhet: a szövegekből mindkét rész marad, a `dist/` újraépítendő.

**Döntésre vár (tulajdonos):** a „védett” most lila, nem hibaszínű (védelem miatti tiltásként értelmezve); jó-e így.

## 2026-12-23 – Claude Opus 5.5 (Anthropic) / Gemini (Google) – feat-mode-tile – Független ellenőrzés (`mode_tile`)
**Állapot:** ellenőrzés lezárva; eredmény: **elfogadva megjegyzésekkel** (`docs/reviews/kiadatlan-2026-12-23-mode-tile.md`).

**Ellenőrizve (`feat-mode-tile` @ `afe6fb4` vs. `origin/main` @ `d52902a`):**
- `python3 tools/build.py` és `--check`, `python3 tools/check.py`, `python3 tools/test.py` (225/225 egységteszt, 1051 böngészős ellenőrzés, 0 hiba), `AGENTS.md` 4. commit-tisztasági parancs: mind zöld.
- Saját szélsőeset-próbák (`node` + Playwright): `cfgModes` / `resolveMode` hibás, hiányzó, ismeretlen és `__proto__` értékekkel; kihagyott üzemmód egyetlen esetben sem jelent meg; riasztás + `state_rules` + nem elérhető entitás együttese mindhárom stílusban, világos és sötét témában, HU/EN `aria-label`-lel; szerkesztőmezők oda-vissza mentése (*Kész* + újranyitás); kijelzőre küldött háttérkép és Tessera export; visszafelé kompatibilitás.

**Megjegyzések (blokkoló hiba nincs; nem javítottam):**
- Apró hibák: M-1 (fehér jel kontrasztja 3:1 alatt `unknown` szürkén és `warning` sárgán), M-2 (`rotation` elforgatja a jelkocka jelét), M-3 (`docs/CONFIG.md` 5. pont táblázatban az `attribute` még „fenntartott”, a `modes` sor hiányzik a táblázatból, a hibás `modes` visszaesés nincs részletezve), M-4 (Tessera export a `mode_tile` entitását figyelmeztetés nélkül `eIdx`-ként viszi át).
- Tájékoztató: M-5 (`cfgModes` listában `[""]` és rossz elem), M-6 (`kit.js` elcsúszott komment), M-7 („?” kétféle jelentése), M-8 (szerkesztőben minden mező törlése → `modes: {}`).
- Tulajdonosi döntéshez: a „védett” lila színe rendben van, riasztáskor a piros háttér és a pajzs jel jól elkülönül.

**Következő lépés:** a tulajdonos döntése, hogy az M-1…M-4 apró hibákat javítjuk-e beolvasztás előtt, vagy ebben az állapotban kerül beolvasztásra. Nem pusholtam és nem olvasztottam be.

## 2026-12-23 – Claude Opus 5.6 (Anthropic) – feat-mode-tile – Ellenőrzési megjegyzések javítása (M-1 … M-7)
**Állapot:** kész, utóellenőrzésre vár (jelentés: `docs/reviews/kiadatlan-2026-12-23-mode-tile.md`).

- **M-1:** az ismeretlen és a semleges kocka sötétebb szürke (`--hd-mode-neutral`); ha riasztás, szabály vagy nem elérhető állapot színezi a kockát, 30%-os sötétítés kerül a fehér jel alá. Böngészős teszt méri: minden üzemmód és minden `look` legalább 3:1, világos és sötét témában.
- **M-2:** a kocka mindig egyenesen áll: a normalizálás a `rotation` és a `mirror` értékét figyelmen kívül hagyja, a szerkesztő nem írja és nem kínálja fel.
- **M-3, M-7:** `docs/CONFIG.md` 5. és 5.1. pont kiegészítve (`attribute`, `modes`, hibás és üres `modes`, a kétféle kérdőjel).
- **M-4:** a Tessera export `mode_tile_static` figyelmeztetést ad; az entitás nem foglal rekeszt, kivéve, ha a kockának `toggle` érintése van.
- **M-5:** listában az üres vagy rossz elem `bad_value`, a jó elemek megmaradnak. **M-6:** a komment a helyére került.
- **M-8:** nem változott; az üres `modes: {}` hatását a `CONFIG.md` írja le.
- Eredmény: 227 egységteszt, 1063 böngészős ellenőrzés, `check.py` zöld (a böngészős tesztek függvényenként, párhuzamos részekben futottak).

**Döntésre vár (tulajdonos):** feltöltés és PR; a „védett” lila színe.

## 2026-12-23 – Gemini (Google) – feat-mode-tile – Utóellenőrzés (2. kör, PR #76: M-1 … M-8)
**Állapot:** utóellenőrzés lezárva; eredmény: **elfogadva** (`docs/reviews/kiadatlan-2026-12-23-mode-tile-2.md`).

**Ellenőrizve (`git diff 49bbdac..1f8924a`):**
- `python3 tools/build.py` és `--check`, `python3 tools/check.py`, `python3 tools/test.py` (227/227 egységteszt, 1063/1063 böngészős ellenőrzés, 0 hiba), `AGENTS.md` 4. parancs: mind zöld.
- M-1 … M-7 javítása helyes és teljes, M-8 dokumentálása megfelelő, új hiba nem keletkezett. Saját `node` próbák igazolták a `cfgModes`, `edRotate`/`edMirror` (egyedi és csoportos) és `edExportTessera` szélsőeseteit; az újragenerált jelkocka-képeket megnéztem.

**Következő lépés:** a tulajdonos jóváhagyásával beolvasztható (nyitott tulajdonosi kérdés a korábbi körből: a „védett” lila színe). Nem pusholtam és nem olvasztottam be.

## 2026-12-23 – Claude Opus 5.6 (Anthropic) – feat-mode-tile – Beolvasztás (PR #75, PR #76)
**Állapot:** a tulajdonos jóváhagyta mindkét PR beolvasztását.

- PR #75 beolvasztva (`d6adbc8`), majd a `main` behúzva a `feat-mode-tile` ágba. Ütközés csak a `CHANGELOG.md` és a `docs/WORKLOG.md` fájlban volt, mindkét rész megmaradt; a `dist/` újraépítve, a teljes teszt újrafuttatva.

**Nyitva maradt:** a Tessera PR #31 beolvasztása (tulajdonosi döntés), új kiadás, valódi Home Assistant és kijelzős próba.

## 2026-12-23 – Claude Opus 5.6 (Anthropic) – main – v1.9.0 kiadás
**Állapot:** a tulajdonos jóváhagyásával.

- PR #76 beolvasztva (`2c42756`), zöld CI után. Tartalom: üzemmód-jelkocka (`mode_tile`) és a kijelzőre küldés javításai (#72, #73, #74).
- Verzió 1.8.0 → 1.9.0: `src/version.js`, újraépített `dist/`, `CHANGELOG.md`, `README.md`, `ROADMAP.md`.
- A verzióemelés két commitban van: a `584139f` a `CHANGELOG.md` bejegyzése nélkül került fel (a `check.py` hibát jelzett rá), a következő commit pótolta. A kiadás címkéje már a javított commitra mutat.
- A Tessera PR #31 közben szintén beolvadt; társ-kiadás most nem készült, a kártya új verziója nem igényli.

**Nyitva maradt:** valódi Home Assistant és kijelzős próba; a Tessera-plugin következő kiadása (CHANGELOG #29, #30).

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – editor-field-filter – Szerkesztő: felesleges mezők elrejtése
**Állapot:** kész, független ellenőrzésre vár.

- Tulajdonosi észrevétel: a jelkockán nincs értelme a kézi üzem és a riasztás mezőnek, a kézi üzemnek pedig a nem vezérelhető szimbólumokon sem.
- `src/editor/model.js` `ED_MANUAL_TYPES`, `edShowsField`; `src/editor/props.js` ezt kérdezi. Már beállított mező mindig látszik, séma és megjelenítés változatlan.
- Új szimbólumnál el kell dönteni, hogy bekerül-e az `ED_MANUAL_TYPES` listába.

## 2026-12-24 – Gemini (Google) – editor-field-filter – Független ellenőrzés (PR #77)
**Állapot:** ellenőrzés lezárva; eredmény: **elfogadva** (`docs/reviews/kiadatlan-2026-12-24-pr77.md`).

- Vizsgálva: `git diff origin/main...979da09`, mind a 92 beépített szimbólum (`ED_MANUAL_TYPES`: 36 típus, hiányzó vezérelhető szimbólum nincs), `edShowsField` minden típuson és él-eseten (már kitöltött `manual`/`alarm` mindig látszik, saját szimbólumok megkapják a `manual` mezőt).
- Lefuttatva: `python3 tools/build.py` és `--check`, `python3 tools/check.py`, `python3 tools/test.py` (233/233 egységteszt, 1137/1137 böngészős ellenőrzés, 0 hiba), commit higiénia tiszta.
- Blokkoló vagy javítandó hiba nem található.

**Következő lépés:** a tulajdonos jóváhagyásával beolvasztható. Nem pusholtam és nem olvasztottam be.

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – manifold-circuits – Osztó-gyűjtő leágazásszáma a szerkesztőben
**Állapot:** kész, független ellenőrzésre vár.

- Tulajdonosi kérés: az osztó-gyűjtőnél lehessen állítani a leágazások számát. A `params.circuits` (2–8) már létezett, de csak YAML-ban; most a tulajdonságpanelen is van mező (`src/editor/props.js`).
- Hiba javítva: a `portsFor` definiálva volt, de semmi nem hívta, ezért a szerkesztő és a kijelzőre küldés mindig a 8 körös csatlakozási pontokkal számolt. Új `symbolPorts(type, params)` (`src/symbols/index.js`), ezt kell használni a `def.ports` helyett. A körszám kiolvasása egy helyre került (`manifoldCircuits`).
- `edSetCircuits` (`src/editor/model.js`): a körökre kötött csövek vége név szerint követi a leágazást; a megszűnő körre kötött cső a helyén marad.
- Tesztek: `edSetCircuits`, csatlakozási pontok, kijelzős csővég egységteszt; `test_manifold_circuits` böngészős teszt. Eredmény: 236 egységteszt, 1153 böngészős ellenőrzés, `check.py` zöld. Séma nem változott.

**Tudnivaló:**
- Más beépített szimbólumnak nincs ismétlődő leágazása (a puffertároló és a hidraulikus váltó csatlakozásai rögzítettek), ezért csak az osztó-gyűjtő kapott mezőt.
- Páratlan körszámú, korábban rajzolt osztónál a régi (hibás) pontokra illesztett csővég 6 egységgel a rajzolt kör mellett állhat; kézzel kell a helyére húzni.
- Meglévő, nem ebben az ágban keletkezett hiba: sima (`flat`) stílusban, sötét témában a körök száma alig olvasható (a szövegszín sötét marad).
- A Tessera kompakt export a körszámot nem viszi át. Valódi Home Assistantban nem volt kipróbálva.

**Döntésre vár (tulajdonos):** kell-e 8-nál több kör (szélesebb szimbólumot kívánna).

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – manifold-circuits – Körök sorszáma sötét témában
**Állapot:** kész, a PR #78 része, független ellenőrzésre vár.

- A tulajdonos kérésére az előző bejegyzésben jelzett hiba javítva: sima és illusztrált stílusban a körök száma a kártya hátterén áll, ezért a téma szövegszínét (`--hd-stroke`) kapja, nem a testekre szánt sötét színt. Illusztrált stílusban a szám a csonkról mellé került. A `modern` stílus nem érintett.
- Új kontrasztellenőrzés a `test_manifold_circuits` tesztben (legalább 4,5:1, két stílus, két téma); a képek és a galériák újragenerálva.
- Eredmény: 236 egységteszt, 1157 böngészős ellenőrzés, `check.py` zöld.

## 2026-12-24 – Gemini (Google) – manifold-circuits – Független ellenőrzés (PR #78)
**Állapot:** ellenőrzés lezárva; eredmény: **elfogadva megjegyzésekkel** (`docs/reviews/kiadatlan-2026-12-24-pr78.md`).

- Vizsgálva: `git diff origin/main...origin/manifold-circuits` (`1e484d3`), `symbolPorts`/`manifoldCircuits` él-esetek, `edSetCircuits` forgatott/tükrözött/méretezett osztón és kétvégű csöveken, szerkesztői Visszavonás/Újra, kijelzőre küldés páratlan körszámmal, sorszám-kontraszt és vizuális megjelenés mindhárom stílusban (világos és sötét témában), régi konfigurációk, HU/EN szövegek és dokumentáció.
- Lefuttatva: `python3 tools/build.py --check`, `python3 tools/check.py`, `python3 tools/test.py` (236/236 egységteszt, 1157/1157 böngészős ellenőrzés, 0 hiba), commit higiénia tiszta.
- Talált kisebb hiba (nem javítottam): **M-1** (`src/symbols/index.js:56-59`) — `manifoldCircuits` `Number(...)`-t használ `toNumber(...)` helyett, ezért `null`, `""`, `false`, `true`, `[]` (pl. YAML-ban üres `params: { circuits: }`) esetén 4 helyett 2 kört ad. Tájékoztató megjegyzések: M-2 (maradék 3 `def.ports` a `"tap"` szondánál), M-3 (`ROADMAP.md` jelölés).

**Következő lépés:** a tulajdonos döntése szerint az M-1 javítható a beolvasztás előtt vagy külön, illetve a PR beolvasztható. Nem pusholtam és nem olvasztottam be.


## 2026-12-24 – Claude Opus 5.6 (Anthropic) – manifold-circuits – Ellenőrzési megjegyzések javítása (PR #78)
**Állapot:** kész, a tulajdonos jóváhagyására vár (jelentés: `docs/reviews/kiadatlan-2026-12-24-pr78.md`, elfogadva megjegyzésekkel).

- **M-1:** `manifoldCircuits` a `toNumber` segédfüggvényt használja; üres, logikai vagy más nem szám érték 4 kört ad. Egységteszttel lefedve.
- **M-2:** nem változott; a három `def.ports` csak a `tap` pontot keresi, az osztót nem érinti. **M-3:** a ROADMAP sora a jelentésre hivatkozik.
- Eredmény: 236 egységteszt, 1157 böngészős ellenőrzés, `check.py` zöld.

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – main – v1.10.0 kiadás
**Állapot:** a tulajdonos jóváhagyásával.

- PR #78 beolvasztva (`fd8be2a`), zöld CI után. Tartalom: osztó-gyűjtő leágazásszáma a szerkesztőben, csatlakozási pontok és körsorszámok javítása (#78), felesleges szerkesztőmezők elrejtése (#77).
- Az M-1 javítását (`7f485e3`, a `toNumber` használata) a független ellenőrző már nem látta; az ő javaslata szerint készült, egységteszttel.
- Verzió 1.9.0 → 1.10.0: `src/version.js`, újraépített `dist/`, `CHANGELOG.md`, `README.md`, `ROADMAP.md`, egy commitban.

**Nyitva maradt:** valódi Home Assistant és kijelzős próba.

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – manifold-same-side – Osztó-gyűjtő új elrendezése
**Állapot:** kész, független ellenőrzésre vár.

- Tulajdonosi kérés mintakép alapján: 16 kör, minden ág egy irányba (előremenő, fan-coilnyi hely, visszatérő), nagyobb távolság a két vízszintes cső között, állítható főág-oldal.
- Új, nem kötelező kulcsok: `params.layout: same_side`, `params.side`. `layout` nélkül a régi rajz marad, így a meglévő konfigurációk nem változnak; a `schema` maradt 1.
- A szimbólum mérete most függhet a paraméterektől: `symbolSize(type, params)` használandó a `def.size` helyett (`src/symbols/index.js`). A közös geometria a `manifoldRow`, ezt rajzolja mindhárom stílus.
- `edSetManifold` (`src/editor/model.js`, korábban `edSetCircuits`): az első ágat rögzíti, a csövek név szerint követik a csatlakozásokat.
- Eredmény: 240 egységteszt, 1179 böngészős ellenőrzés, `check.py` zöld.

**Tudnivaló:**
- A 16 körös osztó 1920 egység széles (méretarány 1); kisebb rajzlapon a `scale` csökkenthető, ekkor a köztes hely is arányosan kisebb.
- A Tessera kompakt export az osztó méretét átviszi, az új elrendezést és a körszámot nem (a plugin saját rajzát mutatja). A kijelzőre küldött kép az új rajzot tartalmazza.
- Valódi Home Assistantban nem volt kipróbálva.

## 2026-12-24 – Gemini (Google) – manifold-same-side – Független ellenőrzés (PR #79)
**Állapot:** ellenőrzés lezárva; eredmény: **elfogadva** (`docs/reviews/kiadatlan-2026-12-24-pr79.md`).

- Lefuttatva: `python3 tools/build.py --check`, `python3 tools/check.py`, `python3 tools/test.py` (240/240 egységteszt, 1179/1179 böngészős ellenőrzés, 0 hiba) és a commit-tisztasági parancs — mind zöld.
- Saját próbák (`node` és Playwright, 228/228 ellenőrzés): régi rajzok bitről bitre egyezése az `origin/main`-nel 21 paraméter-esetre és 3 stílusban; `same_side` 2–16 kör, bal/jobb főág és hibás `layout`/`side`/`circuits` bemenetek; `def.size`/`def.ports` átvizsgálása a teljes `src/` alatt; `edSetManifold` 10 transzformáción, kétvégű csöveken, csőkövetéssel és 3 lépéses Visszavonás/Újra próbával; palettáról kattintás, húzás és típusváltás; olvashatóság és keret 3 stílusban, világos/sötét témában, 390/1366 px-en; mind a 6 új kép, a HU/EN szövegek, a dokumentáció, a kijelzőre küldés és a Tessera v3 méretátvitel ellenőrzése.
- Blokkoló vagy kisebb hiba nem került elő (4 tájékoztató megjegyzés a jelentésben).

**Következő lépés:** a tulajdonos jóváhagyásával beolvasztható. Nem pusholtam és nem olvasztottam be.

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – manifold-same-side – MI-szöveg levétele a kártyáról
**Állapot:** kész, a PR #79 része; ez a rész független ellenőrzésre vár.

- Tulajdonosi döntés: az MI-jelölés elég a tárolóban, a kártyán nem kell. Kikerült a hibapanelről, a szerkesztőből, a súgóból és a kártyaválasztó leírásából.
- A README (HU, EN) és a `dist/` fejléce változatlanul tartalmazza, a `check.py` ezt továbbra is ellenőrzi. Az `AGENTS.md` és a `docs/REVIEW.md` szabálya ehhez igazítva; a tesztek most azt ellenőrzik, hogy a felületen nincs ilyen szöveg.

## 2026-12-24 – Claude Opus 5.6 (Anthropic) – main – v1.11.0 kiadás
**Állapot:** a tulajdonos jóváhagyásával.

- PR #79 beolvasztva (`d23dbe8`), zöld CI után. Tartalom: osztó-gyűjtő új elrendezése (egy irányba néző ágak, 16 kör, választható főág-oldal), az MI-szöveg levétele a kártya felületéről.
- Az MI-szöveg levétele a független ellenőrzés után került a PR-be (szövegtörlés, tesztekkel); a következő ellenőrzés nézze át.
- Verzió 1.10.0 → 1.11.0: `src/version.js`, újraépített `dist/`, `CHANGELOG.md`, `README.md`, `ROADMAP.md`, egy commitban.

**Nyitva maradt:** valódi Home Assistant és kijelzős próba.

## 2026-12-31 – Claude Sonnet 5.6 (Anthropic) – fix-81-87-muveletek – műveletek (#81, #87)
**Állapot:** kész, független ellenőrzésre vár.

- #81: a `hass-action` `config.entity` a kiváltott művelet `entity`-je, ha van; a Tessera kompakt export eltérő entitású `toggle`-t nem exportál érintésként (`unsupported_action`).
- #87: a `perform_action` tartományrésze számjegyet is tartalmazhat; az `isEntityId` szándékosan változatlan (az integrációval együtt módosítható).
- Böngészős teszt csak a CI-ben futott (Playwright nincs helyben); élő Home Assistantban nem próbáltuk.

## 2026-12-31 – Claude Sonnet 5.6 (Anthropic) – fix-80-86-szerkeszto – szerkesztő adatvesztése és azonosítói (#80, #86)
**Állapot:** kész, független ellenőrzésre vár.

- #80: a szerkesztő, az export/import és a sémamigráció a veszteségmentes `safeCopy`-t használja (csak a mélység korlátos); a kártya `safeClone` korlátai nem változtak.
- #86: az `edPrepare` előbb lefoglalja a megadott azonosítókat, mint a kártya `cfgList`-je.
- A K1 ellenőrzésének megjegyzése: a `docs/CONFIG.md` angol összefoglalója említi a `toggle` `entity` felülírását (külön commit). A böngészős teszt csak a CI-ben fut.

## 2026-12-31 – Claude Sonnet 5.6 (Anthropic) – fix-83-84-88-formazo – formázó, nyugtázás, számformátum (#83, #84, #88)
**Állapot:** kész, független ellenőrzésre vár.

- #83: a formázó függvények cseréjekor a kártya a kötött elemeket és a riasztásokat frissíti (teljes újrarajzolás nélkül). #84: a visszacsatolt kártya frissíti a riasztásokat. #88: `none` → `en-US`, `quote_decimal` → `de-CH`.
- Külön commitban az `edBounds` csőkerete ciklusos (PR #91 ellenőrzése). A teljes böngészős teszt helyben is lefutott; élő Home Assistantban nem próbáltuk.

## 2026-12-31 – Claude Sonnet 5.6 (Anthropic) – fix-82-89-bajtkeret – bájtkeret, mappafa (#82, #89)
**Állapot:** kész, független ellenőrzésre vár.

- #82: a `displayCompile` `fmt` paramétert kap (alap: 3; a küldőpanel a felderített integrációét adja), minden becslés ezzel számol. A `docs/DISPLAY.md` és a közös tesztvektorok nem változtak. #89: mappafa frissítve.
- Külön commitban: a nyitott stúdió is figyeli a formázó függvények cseréjét (PR #92 ellenőrzése, a hiba valós volt).
- Valódi integrációval és kijelzővel nem próbáltuk.
- PR #93 ellenőrzése után: a korai elutasítás is a küldendő `fmt`-vel számol, a nyilak és a színezés döntése pedig az elhagyható érintésnevek nélkül (azok előttük esnek ki).

## 2026-12-31 – Claude Sonnet 5.6 (Anthropic) – fix-85-logikai – logikai attribútum a feltételekben (#85)
**Állapot:** kész, független ellenőrzésre vár. A 2. kör (közös szerződés) K része.

- `src/rules.js`: a valódi logikai érték két néven egyezik (`state`, `state_not`, `mode_tile`). `docs/DISPLAY.md`, a közös vektorok és a generátor az előre egyeztetett szöveg bájtra azonos másolata.
- Nyitva: a #85 integrációs fele az integráció PR-jével lesz teljes (a `CARD_REF` ott erre a main-re áll). Kijelzőn nem próbáltuk.

## 2026-12-31 – Claude Sonnet 5.6 (Anthropic) – beta-1.11.1 – verzióemelés próbakiadáshoz
**Állapot:** kész; a tulajdonos béta kiadást kért, a címkét és a Release-t a koordinátor készíti.

- 1.11.0 → 1.11.1: `src/version.js`, újraépített `dist/`, `CHANGELOG.md`, `README.md`, `ROADMAP.md`; kód nem változott.
- Nyitva: próba élő Home Assistanton és valódi kijelzőn, utána a végleges 1.11.1.
