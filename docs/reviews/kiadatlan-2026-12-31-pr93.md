# Ellenőrzés: kiadatlan (PR #93 – bájtkeret, mappafa, #82, #89)

- Dátum: 2026-12-31
- Ellenőrző: Claude Opus 5.6 (Anthropic), független munkamenet
- Vizsgált ág / commit: `fix-82-89-bajtkeret` @ `77efd0d`
- Eredmény: **visszaküldve** (2 hiba, mindkettő a `src/display/compile.js`-ben)

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`, `python3 tools/check.py`, `node tools/display_vectors.mjs --check`: rendben
- `python3 tools/test.py --unit-only`: 252/252
- `test/browser_test.py` helyben, fej nélküli Chromiumban: 1194 ellenőrzés, 0 hiba; a CI is zöld
- Az új tesztek a `main` forrásán: 2 egységteszt és 2 böngészős ellenőrzés bukik, a többi egységteszt átmegy
- Saját összevetés: a régi és az új fordító kitalált, korlát közeli rajzokon; a kiválasztott leírások az integráció (`main`) `validate_schematic` függvényével is ellenőrizve

## Issue-k

| Issue | Eredmény | Megjegyzés |
|---|---|---|
| #82 | ❌ | Az issue példája jó: 2424 helyett 2389 bájt, az integráció elfogadja. A korai elutasítás viszont `fmt` 2 szerint számol (1. hiba), és a javítás új veszteséget okoz névvel ellátott érinthető elemeknél (2. hiba). |
| #89 | ✅ | A mappafa minden felsorolt fájlja létezik, és az `src/` minden fájlja szerepel benne. |
| Stúdió, formázó csere (PR #92, 1. megjegyzés) | ✅ | A nyitott stúdió felirata frissül; a teszt a régi kódon bukik. |

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A | ✅ | Szerző, commit üzenet, MI-jelölés, linkek rendben. |
| B | ✅ | Nincs új DOM-írás, hálózati kérés vagy szolgáltatáshívás. |
| C | ❌ | Lásd a talált hibákat. |
| D, E | ➖ | Nincs rajzi változás. |
| F | ✅ | `dist/` naprakész, nincs verzióemelés, a HACS validáció zöld. |
| G | ⚠️ | A WORKLOG szerint „minden becslés ezzel számol”, ez az 1. hiba miatt nem igaz. A `DISPLAY.md` és a közös tesztvektorok változatlanok. |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | közepes | `src/display/compile.js:514` (`leastBytes`) | A korai elutasítás nem kapja meg az `fmt`-t, ezért mindig `fmt` 2 szerint számol. 90–93 értékfelirat 1280×800-on: `fmt` 3-ban már a legkisebb leírás is 2410–2488 bájt, a rajz mégis átjut. Böngészőben 92 felirattal a panel „ready”, a küldés gomb él, csak a `too_many_bytes` figyelmeztetés látszik; az integráció a 90 és a 93 feliratos leírást is `too_big` hibával elutasítja. 94-től a panel helyesen tilt. A hiba a `main`-ben is megvan. | A `leastBytes` is az `fmt`-vel számoljon; teszt a 90–93 feliratos sávra `fmt` 3-mal (elutasít) és `fmt` 2-vel (átenged). |
| 2 | közepes (új) | `src/display/compile.js:718–731` | A második nyilak és a színezés döntése most az érinthető elemek nevét (`tn`) is beleszámolja, pedig az később maga is elhagyható. Előfordul, hogy előbb a színezés (vagy a második nyíl) marad ki, aztán a név is, így mindkettő elvész, pedig a név elhagyása elég lett volna. Példa: 86 felirat és 4 névvel ellátott, kapcsolható szivattyú: a `main` 2397 bájtos, színezett leírást ad, amelyet az integráció elfogad; a PR 2382 bájtosat, színezés és nevek nélkül. 1458 korlát közeli rajzból 43-nál a színezés, 23-nál a második nyíl veszett el így. | A két döntés az elhagyható `fmt` 3 mezők (`tn`, `t`, `an`/`a`) nélkül becsüljön, a `V` rekordok hosszabb alakjával; vagy a nevek elhagyása után a színezés és a nyilak kerüljenek vissza, ha beleférnek. Teszt a fenti példára. |

## Az `fmt` követése a küldőpanelen

- A fordítás és a küldés ugyanazt az `fmt`-t használja (`_fmt()`). `fmt` 2-es integrációnál a panel az első, `fmt` 3-as kép után újrarajzol, mert az elfogadott érintéstípusok is változnak (kódolvasás és a böngészős teszt alapján). Olyan esetet, amikor `fmt` 2-es küldést `fmt` 3 szerint ítél meg, nem találtam.

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Küldés élő Home Assistantba és megjelenítés valódi kijelzőn.
