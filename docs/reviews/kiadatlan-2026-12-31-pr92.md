# Ellenőrzés: kiadatlan (PR #92 – formázó, nyugtázás, számformátum, #83, #84, #88)

- Dátum: 2026-12-31
- Ellenőrző: Claude Opus 5.6 (Anthropic), független munkamenet
- Vizsgált ág / commit: `fix-83-84-88-formazo` @ `a672ded`
- Eredmény: **elfogadva** (egy kisebb megjegyzéssel)

## Lefuttatott ellenőrzések

- `python3 tools/build.py`: a `dist/` újraépítés után változatlan
- `python3 tools/check.py`: minden szabály rendben
- `python3 tools/test.py --unit-only`: 250/250
- `test/browser_test.py` helyben, fej nélküli Chromiumban: 1188 ellenőrzés, 0 hiba; a CI-ben ugyanennyi
- Az új tesztek a `main` forrásán: 3 egységteszt és 2 böngészős ellenőrzés bukik (#83, #84, #88, `edBounds`), a többi átmegy
- Saját böngészős próba a két változaton azonos lépésekkel, és az `edBounds` összevetése 50 000 véletlen csővel

## Issue-k

| Issue | Eredmény | Megjegyzés |
|---|---|---|
| #83 | ✅ | A felirat, az `aria-label` és a nyitott riasztáslista is frissül, teljes újrarajzolás nélkül; a lista nyitva marad. Azonos formázónál nincs frissítés. A trendvonal nem kap hamis pontot. 100 felirat frissítése kb. 0,2 ms. |
| #84 | ✅ | Visszacsatoláskor minden harang, a riasztásos szimbólumok és az összesítő is nyugtázottra vált. `hass` nélküli, végzetesen hibás és csak hibapanelt mutató kártya ki- és visszacsatolása nem ad hibát. |
| #88 | ✅ | A `none` → `en-US` tagolás nélkül, `quote_decimal` → `de-CH` megegyezik a Home Assistant nyilvános `format_number.ts` szabályával. A kijelzőre küldött tizedesjel ugyanebből a függvényből jön. |
| `edBounds` (PR #91, 1. megjegyzés) | ✅ | 200 000 ponttal sincs `RangeError`; 50 000 véletlen bemenetre (üres, hibás, nem szám pontok is) a régivel azonos eredmény. |

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A | ✅ | Szerző, commit üzenet, MI-jelölés, linkek rendben. |
| B | ✅ | Nincs új DOM-írás, hálózati kérés vagy szolgáltatáshívás. |
| C | ✅ | Lásd az issue-táblát. |
| D, E | ➖ | Nincs rajzi változás. |
| F | ✅ | `dist/` naprakész, nincs verzióemelés, a HACS validáció zöld. |
| G | ✅ | CHANGELOG, WORKLOG, `CONFIG.md` egyezik a kóddal; a `DISPLAY.md` és a közös tesztvektorok változatlanok. |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | kisebb | `src/editor/studio.js` (`setHass`) | A stúdió élő rajza a formázó cseréjét továbbra sem figyeli: ha a `states` ugyanaz, kilép (kódolvasás alapján). Csak akkor látszik, ha a stúdió már a csere előtt nyitva volt; bármely kötött entitás változása helyreállítja. Az issue a kártyáról szól, ezért nem akadály. | A stúdió is rajzoljon újra a formázó cseréjekor. |

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Élő Home Assistant: a formázó tényleges cseréje induláskor, és a kártya ki- és visszacsatolása nézetváltáskor.
