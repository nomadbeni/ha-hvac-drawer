# Ellenőrzés: kiadatlan (PR #94 – logikai attribútum, közös szerződés, #85)

- Dátum: 2026-12-31
- Ellenőrző: Claude Opus 5.6 (Anthropic), független munkamenet
- Vizsgált ág / commit: `fix-85-logikai` @ `d84fc8a`
- Eredmény: **elfogadva megjegyzésekkel** (3 apróság, egyik sem akadály)

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`, `python3 tools/check.py`, `node tools/display_vectors.mjs --check`: rendben
- `python3 tools/test.py --unit-only`: 257/257
- `test/browser_test.py` helyben, fej nélküli Chromiumban: 1194 ellenőrzés, 0 hiba; a CI a vizsgált commiton zöld
- Az új tesztek a `main` forrásán: a `rules`, a `mode_tile` és a vektor-teszt bukik, más nem

## Tulajdonosi döntések a `DISPLAY.md`-ben

| Döntés | Eredmény | Megjegyzés |
|---|---|---|
| #85, logikai attribútum | ✅ | A kód, a szöveg és a vektorok egyeznek. 400 000 véletlen feltétel a régi és az új kóddal: nem logikai értéknél nincs eltérés, logikainál mind a szöveg szerinti. A `mode_tile`-nál 100 000 esetből nem logikai értéknél szintén nincs eltérés. |
| #34, 48 bájt | ✅ | Kihagyás, nem rövidítés; a szűrés után az első 12. A Tessera forrása szerint a válasz szövegeinek határa 48 bájt. |
| #36, névlista | ✅ | A korlátokat az integráció (`main`) saját csomagolójával újraszámoltam, minden harang- és névszámra: `an` 1979 (7 harang, 80 név), `a` 791 (61 harang), együtt 2065 bájt. Névlista nélkül a darabszám látszik. A manifest becslése a plugin PR-jének dolga. |
| #40, tizedesek | ✅ | Az opcionális `decimal` mindkét válaszban szerepel, hiánya pont; a `value` mindig ponttal írt szám; az `fmt` marad 3. |

- **Vektorok:** a régi 259 `eval` eset változatlan, 32 új van, a régi kód ezekből 10-ben ad mást. Az `alarm_lists` mind a hat esete az integráció csomagolójával is bájtra ugyanaz, a két leghosszabb pontosan 2400 bájt.
- **Megvalósítható-e:** az integráció eldobható másolatán, az új szerződéssel és vektorokkal a mai kód 11 tesztje bukik (ez a várt eltérés). A szöveg alapján írt, csak a feltételre vonatkozó javítással mind a 496 átmegy, a kártyával összevetett véletlen esetek is.
- **Régi partner:** a 8. pont állításait a plugin és az integráció `main` kódjával vetettem össze (511 / 63 bájtos határ, 49–63 bájtos opció, hiányzó `decimal`): igazak.
- **`state_not` mellékhatása:** a CHANGELOG (külön „Módosítva” tétel), a CONFIG és a PR leírása is kimondja.

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A | ✅ | Szerző, commit üzenet, MI-jelölés, linkek rendben; a vektorok entitásai kitaláltak. |
| B | ✅ | Nincs új DOM-írás, hálózati kérés vagy szolgáltatáshívás. |
| C | ✅ | Lásd fent. |
| D, E | ➖ | Nincs rajzi változás. |
| F | ✅ | `dist/` naprakész, nincs verzióemelés, a HACS validáció zöld. |
| G | ✅ | CHANGELOG, WORKLOG, CONFIG, FEATURES, ARCHITECTURE frissítve. |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | apró (korábbi) | `docs/DISPLAY.md`, 5. „Legrosszabb eset” | 10 darab 24 bájtos `tn` név JSON kerettel 274 bájt, nem „legfeljebb ~260”. Csak tájékoztató szám, a keretet a kód számolja. | A következő szerződésmódosításkor javítandó. |
| 2 | apró | `docs/DISPLAY.md`, 7. „Riasztáslista” | Nincs kimondva, mi történjen, ha az aktív riasztások közül csak egyeseknek van neve. A mai plugin a névtelent kihagyja, így a lista rövidebb lehet a harang számánál. | Ugyanakkor egy fél mondat. |
| 3 | apró | `docs/DISPLAY.md`, 2. `history` | A `precision` nélküli kerekítés a példákkal érthető, de nem mondja ki, hogy a különbségnek hány jegye maradjon meg. A plugint nem érinti, mert a kapott számot írja ki. | Az integráció tesztje rögzítse a három példát. |

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Az integráció és a plugin végleges javítása (külön PR-ek), élő Home Assistant és valódi kijelző.
