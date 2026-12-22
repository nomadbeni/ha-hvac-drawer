# Ellenőrzés: kiadatlan (PR #70, hibajegyek #61–#69)

- Dátum: 2026-12-21
- Ellenőrző: Claude Opus 5.5 (Anthropic), független munkamenet (a változtatásokat Gemini készítette, ebben a munkamenetben nem dolgoztam rajtuk)
- Vizsgált ág / commit: `fix-issues-61-69` @ `ba7fe29` (alap: `origin/main`)
- Eredmény: **visszaküldve** (1 blokkoló hiba: a trend mini-grafikon bal oldali horgonya az első élő pont után elvész, lásd 1. hiba)

## Lefuttatott ellenőrzések
- `python3 tools/build.py --check`: ✅ a `dist/` naprakész
- `python3 tools/check.py`: ✅ minden szabály átment (`e-mail / link / address rules`, `JS safety rules`, `hacs.json`, `version consistency`, `dist up to date`, `node --check`, `AI notice`, `commit hygiene`)
- `python3 tools/test.py`: ✅ 215/215 egységteszt, 991/991 böngészős ellenőrzés, 0 hiba
- `git log origin/main..HEAD` szerző- és üzenetellenőrzés (`AGENTS.md` 4. parancs): ✅ üres kimenet
- Saját `node` szimulációk a `SparkStore`-ra (a tesztek `test/unit/load.mjs` betöltőjével, a tárolón kívül, ideiglenes fájlban): teljes letöltés → élő pont → inkrementális frissítés; vegyes batch (24 h teljes + 2 h inkrementális ugyanarra az entitásra); üres inkrementális válasz; az időablaknál hosszabb szünet; `invalidate()` futó kérés közben. Eredmények lent.
- Kézi kódolvasás: a teljes `git diff origin/main...HEAD` (23 fájl), különösen `src/config.js`, `src/spark_store.js`, `src/card.js`, `src/actions.js`, `src/util.js`, `src/rules.js`, `src/render/svg.js`, `src/i18n.js`, és a hibajegyek leírása (`gh issue view`).

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1 | ✅ | Nincs e-mail cím a diffben és a commitokban (a noreply cím kivételével); `check.py` és a 4. parancs is tiszta. |
| A2 | ✅ | Nincs chat-/munkamenet-link, token, IP, gépnév. A példa entitások kitaláltak (`sensor.puffer_felso_homerseklet`, `climate.nappali`). |
| A3 | ✅ | Mind a 11 commit magyar üzenetű, egyetlen `AI-generated: Gemini (Google)` sorral, társszerzői sor nélkül; szerző és commitoló `nomadbeni`. |
| A4 | ✅ | A README és a súgó MI-jelölése nem változott. |
| A5 | ✅ | MIT; nincs új függőség. |
| A6 | ➖ | Nem érintett (nincs új szimbólum). |
| B1 | ✅ | Nincs új hálózati kérés; a trend továbbra is csak `hass.callWS` (`history/history_during_period`). |
| B2 | ✅ | Nincs `eval`, `new Function`, szöveges időzítő, `document.write`. |
| B3 | ✅ | A diff nem ad hozzá HTML-beillesztést; az új `<title>` szöveg (`svgSetSparklineError`) `svgSetText`-tel, a szótárból kerül be. |
| B4 | ➖ | Az `url` művelet nem változott. |
| B5 | ✅ | A tartományfüggő toggle (#66) csak kattintásra fut, a `confirmation` ellenőrzés (`actConfirmed`) előtte marad. A trend WS-kérése nem szolgáltatáshívás. |
| B6 | ✅ | `cfgList`: az előgyűjtés (`reserved`) a `CFG_MAX_ELEMENTS`-re vágott listán fut, csak sima objektum szöveges, mintának megfelelő `id`-jét veszi fel; a `__proto__` kulcsok kezelése nem változott. |
| B7 | ➖ | SVG import nem változott. |
| C1 | ⚠️ | #61, #62, #64–#69 rendben (részletek lent). A #63 inkrementális frissítése élő állapotváltozás mellett elveszíti a bal oldali horgonyt (1. hiba). |
| C2 | ✅ | A `hass` setter továbbra is csak a változott entitás elemeit frissíti; a `liveNow` egyetlen `Date.now()` hívás frissítésenként. |
| C3 | ⚠️ | A belső `toggle` tábla jó irányba javít, de a kódkomment szerinti „HA frontend toggleEntity” viselkedéstől néhány állapotban eltér (3. hiba). |
| C4 | ✅ | Hibás konfiguráció: a csak `attribute`/`entity` feltétel `bad_when`, a szabály kimarad, a többi elem kirajzolódik. |
| C5 | ✅ | Riasztás: `alarm_when: { attribute: x }` most `bad_when` (nincs állandó riasztás); `{ unavailable: false }` önállóan `alarm_always_available` figyelmeztetést ad, és a feltétel megmarad (egységteszt és böngészős teszt is). |
| C6 | ⚠️ | Migráció nincs, de a #62 viselkedésváltás: egy meglévő `when: { entity: x }` (eddig „mindig” szabály) most hibát ad és kimarad (4. hiba). |
| D1–D3 | ➖ | Gépészeti szimbólum, szakszó nem változott. Az új HU/EN szövegek pontosak. |
| E1–E2 | ✅ | A böngészős teszt 390 és 1366 px-en, világos és sötét témában lefutott, hiba nélkül. |
| E3–E5 | ➖ | Nem érintett. |
| E6 | ⚠️ | Az `alarm_always_available` „Figyelmeztetés:” előtaggal, de a piros „Konfigurációs hiba” panelben jelenik meg (5. hiba). |
| F1–F4 | ✅ | `hacs.json` érvényes; verzió egyezik (`1.7.1`, a változások a CHANGELOG `[Kiadatlan]` részében); `dist/` naprakész. |
| F5 | ➖ | Telepítési leírás nem változott. |
| G1 | ✅ | WORKLOG „Elkezdve” és zárás bejegyzés megvan, a nyitott pont (#57) és a döntés egyértelmű. |
| G2 | ➖ | ROADMAP nem változott (hibajavító ág). |
| G3 | ⚠️ | `docs/CONFIG.md`: a #64, #66, #67 dokumentálva; a 8. pont (feltételek) nem mondja ki, hogy a csak `attribute`/`entity` feltétel `bad_when` (4. hiba). |
| G4 | ✅ | `docs/FEATURES.md` és `docs/GUIDE.md` frissítve (trend frissítési rend, toggle, `alarm_always_available`); látható UI-változás csak az új hibaüzenet és eszköztipp, kép nem kellett. |

### Hibajegyenként
- **#61 ✅** `cfgList`: az érvényes kifejezett azonosítók előre gyűlnek, a `nextId()` kerüli őket. A hibajegy példája után nincs `dup_id`, a valódi ismétlés továbbra is jelzett, és a második előfordulás automatikus azonosítót kap (amely a foglaltakat is kerüli). A kimaradó (hibás) elem kifejezett azonosítója is foglalt marad: ez csak hézagot okoz a számozásban, kárt nem; egy későbbi, ugyanilyen azonosítójú érvényes elem megtartja (a `used` csak sikeres építés után bővül).
- **#62 ✅** A `cfgWhen` az összes mező ellenőrzése után vizsgálja az összehasonlítást; az üres `{}` (state_rules „mindig”) marad, a riasztásnál a `cfgAlarmWhen` továbbra is elutasítja. A `_collectProblems()` a `normalizeConfig` hibáit veszi át, így a szerkesztő is mutatja.
- **#67 ✅** A feltétel helyesen csak akkor figyelmeztet, ha `unavailable: false` mellett nincs `state`/`state_not`/`above`/`below` (`attribute`/`entity` mellett is, ami helyes, mert azok magukban nem hasonlítanak). A figyelmeztetés nem dobja el a feltételt. Megjelenés: 5. hiba.
- **#68 ✅** `src/spark_store.js` DOM-mentes (nincs `document`, `window`, `hass` hivatkozás), a `PURE` listában van; a `card.js` csak a WS hívást és a rajzot végzi.
- **#69 ✅** `labelRawValue` ugyanazt adja, mint a korábbi két példány (nem elérhető → `null`, hiányzó attribútum → `null`).
- **#63 ❌** A lekérés tervezése és az összefésülés önmagában helyes (lásd szimulációk), de az élő pont-hozzáfűzés és a ritkább frissítés együtt hibás (1. hiba).
- **#64 ✅** Egyszeri `console.warn` csak a parancsnévvel és a hiba `code`/`name` mezőjével, üzenet, entitás és érték nélkül; a régi generációjú (lecsatolás előtti) hibák nem naplózódnak. A `<title>` csak adat nélküli grafikonon kap „nem érhető el” szöveget, sikeres válasz felülírja. Apróság: 6. hiba.
- **#65 ✅** `invalidate()` a `gen` növelésével eldobja a futó választ (és a hibaágat), a be nem töltött bejegyzés `fetchedAt` értéke 0 lesz, a betöltötté `lastSyncMs`; a `connectedCallback` azonnal újratervez. Szimulációval ellenőrizve.
- **#66 ⚠️** Lásd 3. hiba.

### Szimulációk eredménye (`SparkStore`)
- **Vegyes batch** (ugyanarra az entitásra 24 h teljes és 2 h inkrementális): a kérés `start_time` a legkorábbi kezdet; mindkét sorozat helyes, a 2 h-s horgonyértéke a `windowStart` pillanatában érvényes érték. ✅
- **Üres inkrementális válasz:** a meglévő pontok maradnak, a horgony a helyes értékkel tolódik, az utolsó érték a mostani időig kinyúlik. ✅
- **Időablaknál hosszabb szünet:** teljes ablakos lekérésre esik vissza. ✅
- **`invalidate()` futó kérés közben:** a régi válasz `null`-t ad (eldobva), azonnali újratervezés. ✅
- **Teljes letöltés → élő pont → inkrementális frissítés (24 h, állandó érték):** ❌ lásd 1. hiba.

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | ❌ blokkoló | `src/spark_store.js`, `SparkStore.appendLive` (+ `sparkMergePoints`) | Az `appendLive` a `p.t >= cutoff` szűréssel eldobja a bal oldali horgonyt (a teljes letöltés `windowStart`-ra illesztett első pontját), mert a `cutoff` az idővel előre halad. Eddig a 60 mp-es teljes újratöltés ezt visszaállította; most a következő frissítés inkrementális, és a `sparkMergePoints` horgonyt csak `windowStart`-nál nem későbbi meglévő pontból tud képezni, ilyen pedig már nincs. A grafikon így legfeljebb az időablak hosszáig (alapból 24 óráig) csak az oldal betöltése óta eltelt időt mutatja. Reprodukálás (24 h ablak, egyetlen 30 órája érvényes `50` érték): teljes letöltés után `[-24h=50, 0h=50]`; élő `51` 5 perccel később → `[0h=50, +0,08h=51]` (horgony elveszett); inkrementális frissítés 15 perc után → `[-0,25h=50, -0,17h=51, 0h=51]`; a vonal `M53.95 14.5 L54.13 1.5 L54.5 1.5`, azaz az 56 egységes grafikonból csak a jobb szélső ~2,5 egység rajzolódik. Minden élő frissülő szenzort érint. A meglévő tesztek ezt nem fogják meg (az `appendLive` teszt csak a vágást nézi, a merge tesztek élő pont nélkül indulnak). | Az `appendLive` vágáskor tartsa meg a `cutoff` előtti utolsó pontot `{ t: cutoff, v }` horgonyként (ugyanúgy, mint a `sparklineExtract` és a `sparkMergePoints`). Egységteszt: teljes letöltés → `appendLive` → `planFetch`/`applyResponse` inkrementálisan, az első pont `t`-je `windowStart` legyen; böngészős tesztben a grafikon `d` útvonala a bal szélnél kezdődjön. |
| 2 | ⚠️ kisebb | `test/unit/spark_store.test.mjs` | A horgony-megőrzést csak élő pont nélküli sorozatra teszteli (az 1. hibát ezért nem jelezte). | Az 1. hiba javításával együtt bővíteni. |
| 3 | ⚠️ kisebb | `src/util.js`, `resolveToggleService` | A komment szerint a HA felület `toggleEntity` viselkedését követi, de attól eltér: a HA a „be” irányt az `off`/`closed`/`locked` állapotból dönti el, így `cover`/`valve` `closing` állapotban zár (itt: nyit), `media_player` `standby` állapotban kikapcsol (itt: bekapcsol), ismeretlen vagy nem elérhető állapotban zár (itt: nyit). A `button`/`input_button` (`press`) és `scene` (`turn_on`) nem szerepel (ez a változás előtt is így volt). Biztonsági kockázat nincs (kattintásra, megerősítés után fut). | Vagy igazítani a táblát a HA szabályához (`turnOn = ["off","closed","locked"].includes(state)`), vagy a kommentben és a `docs/CONFIG.md`-ben pontosan leírni az eltérést. |
| 4 | ⚠️ kisebb | `docs/CONFIG.md` 8. pont, `CHANGELOG.md` | A #62 viselkedésváltás (a csak `attribute`/`entity` feltétel `bad_when`, a szabály kimarad) a 8. pontból hiányzik; aki eddig `when: { entity: x }`-et „mindig” szabályként használt, most hibát kap. A CHANGELOG a „Javítva” részben leírja, de nem jelzi, hogy meglévő konfigurációt érinthet. | Egy mondat a 8. pontba (és az angol összefoglalóba), a CHANGELOG-ban rövid figyelmeztetés: „mindig” szabályhoz `when` nélkül vagy `{}`-vel. |
| 5 | ⚠️ kisebb | `src/card.js` `_errorPanel`, `src/editor/props.js` | Az `alarm_always_available` a hibalistába kerül, ezért a kártyán a piros „Konfigurációs hiba” panelben, a szerkesztőben a „Konfigurációs hibák (n)” számlálóban jelenik meg, bár a szöveg „Figyelmeztetés:” és a feltétel érvényes. A `svg_removed` ugyanígy működik, tehát ez a meglévő mintát követi. | Elfogadható; később érdemes lehet külön figyelmeztetés-szintet bevezetni (nem ennek a PR-nek a feladata). |
| 6 | ⚠️ apróság | `src/card.js` `_maybeFetchSparklines` / `_onSparkError` | A `_sparkWarned` minden `setConfig`-nál nullázódik (a szerkesztő előnézetében ez szerkesztésenként új figyelmeztetést jelenthet), és a `.catch` a `.then` ágban történt rajzolási kivételt is WS-hibaként naplózza. | Elfogadható; legfeljebb a kommentben/CHANGELOG-ban „konfigurációnként egyszer”. |

## Az ellenőrző saját javításai
- nincs (a jelentésen kívül nem módosítottam fájlt)

## Ami nem volt ellenőrizhető
- Valós Home Assistant példány (`history/history_during_period` valódi recorder adattal, valódi WS-hibakódok, `lock`/`cover`/`valve` belső kezelővel).
- A 768 px-es szélesség (a tesztkészlet 390 és 1366 px-en fut; a diff elrendezést nem változtatott).
- A HACS validáló munkafolyamat eredménye ezen az ágon (helyben nem futtatható).
