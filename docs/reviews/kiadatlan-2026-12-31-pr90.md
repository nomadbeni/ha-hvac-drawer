# Ellenőrzés: kiadatlan (PR #90 – műveletek, #81 és #87)

- Dátum: 2026-12-31
- Ellenőrző: Claude Opus 5.6 (Anthropic), független munkamenet
- Vizsgált ág / commit: `fix-81-87-muveletek` @ `6d39994` (alap: `36f4a87`)
- Eredmény: **elfogadva**

## Lefuttatott ellenőrzések

- `python3 tools/build.py`: a `dist/` újraépítés után változatlan
- `python3 tools/check.py`: minden szabály rendben
- `python3 tools/test.py --unit-only`: 244/244
- Böngészős teszt: helyben nem futott (nincs Playwright), a CI-ben zöld: 1182 ellenőrzés, 0 hiba
- Az új egységtesztek a `main` forrásán: mind a 4 bukik, a többi 33 átmegy a két érintett tesztfájlban
- Saját próba a `main` és az ág forrásán, ugyanazzal a bemenettel: 14 Tessera-export, 12 `hass-action` esemény, 8 szolgáltatásnév. Csak a várt esetek kimenete tér el.

## Issue-k

| Issue | Eredmény | Megjegyzés |
|---|---|---|
| #81 kártya | ✅ | A `config.entity` a kiváltott művelet `entity`-je, enélkül az elemé; saját entitás nélküli elemen is működik. A HA nyilvános `handle-action.ts` forrása szerint a `toggle` valóban csak a `config.entity`-t nézi, a `more-info` előbb a művelet `entity`-jét, ezért az utóbbi célja nem változik. |
| #81 Tessera-export | ✅ | Eltérő entitásnál nincs érintés, `unsupported_action` figyelmeztetés van (az issue egyik javasolt megoldása). Azonos, üres vagy érvénytelen felülírásnál az eddigi kimenet marad. |
| #87 | ✅ | A konfiguráció-ellenőrző és a szerkesztő mintája egyformán módosult; hibás alakok (`Elk.x`, `a.b.c`, `a-b.c`, `.x`) továbbra is `bad_action`. Az `isEntityId` az issue kérése szerint változatlan. |

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A | ✅ | Szerző, commit üzenet, MI-jelölés, linkek rendben; a példák kitalált entitások. |
| B | ✅ | Nincs új DOM-írás, hálózati kérés vagy magától induló szolgáltatáshívás. |
| C | ✅ | Lásd az issue-táblát. |
| D, E | ➖ | Nincs rajzi vagy megjelenésbeli változás, csak egy figyelmeztetés szövege bővült (HU, EN). |
| F | ✅ | `dist/` naprakész, nincs verzióemelés, a HACS validáció zöld. |
| G | ✅ | CHANGELOG, WORKLOG, `CONFIG.md`, `TESSERA.md` egyezik a kóddal; a `DISPLAY.md` és a közös tesztvektorok változatlanok. |

## Talált hibák

Nincs javítandó hiba. Megjegyzés: a `docs/CONFIG.md` angol összefoglalója nem említi a `toggle` `entity` felülírását, csak a magyar rész.

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Élő Home Assistant és valódi Tessera kijelző. A szerkesztő mezőjének új mintáját (`src/editor/props.js`) külön teszt nem fedi, csak a kódból néztük meg.
