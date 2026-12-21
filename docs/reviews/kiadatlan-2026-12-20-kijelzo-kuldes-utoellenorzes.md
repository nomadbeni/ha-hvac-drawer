# Utóellenőrzés: kiadatlan (M5, Küldés a kijelzőre, kártyaoldal)

- Dátum: 2026-12-20
- Ellenőrző: Claude (Anthropic), független munkamenet; a változtatáson nem dolgozott, az első ellenőrzést is ő végezte
- Vizsgált ág / commit: `m5-kijelzo-kuldes`, még nem commitolt állapot a `f386f25` fölött (`dist/ha-hvac-drawer.js` SHA-256 eleje: `7dcb15806723`)
- Előzmény: `kiadatlan-2026-12-20-kijelzo-kuldes.md` (visszaküldve)
- Eredmény: **elfogadva megjegyzésekkel** (❌ nincs; három apró ⚠️ maradt, egyik sem akadálya a pull requestnek)

## Lefuttatott ellenőrzések
- `tools/build.py --check`, `tools/check.py`, `tools/display_vectors.mjs --check`: rendben
- `tools/test.py`: 170 egységteszt, 889 böngészős ellenőrzés, 0 hiba
- Saját próbák (Chromium, utánzott `hass.callWS`):
  - Az integráció valódi ellenőrzője 113 küldeményt fogadott el: 91 szimbólumtípus 3 stílusban és 5 helyzetben (75 rajz), valamint 38 szélső eset. A bájtbecslés mindenhol egyezett.
  - Teljesítmény külön futtatva, asztali gépen.
  - Elhelyezés: rajzok a javítás előtti és utáni kóddal összevetve, több méretben.
  - Azonnali elutasítás: 160 véletlen rajz, eltérő `max_slots` értékekkel.
  - Visszalépés: 48 kártyakép az 1.6.0-val összevetve, a három szelep külön 78 példányban.
- A kiértékelés véletlen állapotos összevetését nem ismételtem meg: a `src/display/wire.js` bájtra azonos az első körben vizsgálttal.

## Az első ellenőrzés hibái
| # | Állapot | Mit láttam |
|---|---|---|
| P2-1 | javítva | Teljes idő: 39 elem 0,11 s, 109 elem 0,23 s, 195 elem 0,37 s, 293 elem 0,49 s. 489 elem (125 értékkel) 0,04 s alatt elutasítva. Ez korábban 63 s-ra megállította a lapot. A leghosszabb feladat 65 ms, négyszeres lassításnál 85 ms. |
| P2-2 | javítva | A cső mindhárom szelepnél a karimánál áll meg, és a közepén érkezik, mind az öt vizsgált helyzetben. |
| P2-3 | javítva | A téma színe képenként oldódik fel. A fekete cső a sötét, a fehér cső a világos képre figyelmeztetést ad. |
| P2-4 | javítva | A saját szimbólum szövege elforgatva és tükrözve is a dobozában marad. |
| P3-1 | javítva | 5-ös `max_slots` mellett 5 elemet küldött. |
| P3-2 | javítva | 45°-os szimbólum mellett nincs téves figyelmeztetés a szabad csővégre. |
| P3-3, P3-4 | javítva | Emojis név és vezérlőkarakteres szimbólum is átment az integráció ellenőrzőjén. |
| P3-5 | javítva | Bezárás és újranyitás után a gomb tiltva marad, egy hívás fut, az eredmény megjelenik. 120 s után újranyitva lehet újra küldeni; az első hívás késői válasza nem zavarja meg a másodikat. Maradt belőle az U-1. |

## Amit külön kértek
- **Az elutasítás sosem téves:** a 160 rajzból 51-et utasított el, mindegyik a teljes számítás szerint is 2400 bájt fölött volt.
- **Az elhelyezés minősége:** ahol nem lépett életbe a keresési korlát, az eredmény szinte mindig azonos. Három véletlen, zsúfolt rajznál volt eltérés, legfeljebb eggyel több arrébb tett felirattal és ferde csőszakasszal. Ahol életbe lépett, ott is legfeljebb egy felirattal több került arrébb.
- **A szelepek a kártyán:** a 91 típus és 3 stílus rajzai közül csak a három `modern` szelepé változott. A 48 kártyaképből 8 tér el, mind `modern` stílusú. A 78 szelep (13 megjelenés, négy irány, tükrözve is, szelepállással) világos és sötét témában is csak a rajzában különbözik; a jelek, a felirat és a kattintható terület azonos.
- **Az átírt teszt helyes, nem gyengítés:** a 150 feliratos rajz nem fér a bájtkorlátba, ezért az elutasítás a jó válasz. A `slot_limit` figyelmeztetést külön rajz ellenőrzi.
- **Az eltérő galériaképek nem a változtatás hibái:** lásd U-3.

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A2, A4–A6 | ✅ | Az új próbarajz (`display-big.js`) kitalált adatokat tartalmaz |
| A3 | ➖ | Még nincs commit; a commitok szerzőjét és üzenetét feltöltés előtt ellenőrizni kell |
| B1–B3, B5–B7 | ✅ | B6: a lefagyás megszűnt |
| B4 | ➖ | Nem változott |
| C1–C6 | ✅ | A valódi integrációs és kijelzős próba a ROADMAP-ben helyesen nyitott |
| D1–D3 | ✅ | |
| E1–E4, E6 | ✅ | 768 px-en a panelt külön nem néztem |
| E5 | ➖ | A képen nincs mozgás |
| F1, F3–F4 | ✅ | |
| F2, F5 | ➖ | Távoli munkafolyamat nem futott; a telepítés nem változott |
| G1–G3 | ⚠️ | A CHANGELOG és a ROADMAP pontos; a WORKLOG két mondata pontosítandó (U-2, U-3) |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| U-1 | ⚠️ (P3) | `src/editor/send.js:8`, `:268` | A 120 s-os feloldáshoz nincs időzítő. Ha a panel nyitva marad és a válasz elvész, a Küldés gomb tiltva marad, és a „küldése…” szöveg látszik, amíg valami nem frissíti a panelt. Bezárás és újranyitás feloldja. | Küldéskor időzítő, amely 120 s után frissíti a panelt, és kiírja, hogy nem jött válasz. |
| U-2 | ⚠️ (P3) | `docs/WORKLOG.md:969` | A `search_limited` nem csak 200×1280-nál jelenhet meg közepes rajznál: 49–68 elemes, zsúfolt véletlen rajzoknál 480×320-on többször, 800×480-on egyszer, a próbarajznál 1280×200-on is előfordult. A figyelmeztetés helyes, a leírás hiányos. | A mondat kiegészítése. |
| U-3 | ⚠️ (P3) | `docs/WORKLOG.md:970`, `test/browser_test.py:470` | Az alap (`flat`) galériakép változatlan 1.6.0-s kóddal sem ismételhető: négy futás négy különböző világos képet adott. Az `illustrated` nálam pontosan egyezett a tárolóban lévővel, a `modern` képek is. Az eltérés tehát a képkészítésből ered, és korábbi a változtatásnál. | A WORKLOG-ban rögzíteni; a képkészítést később ismételhetővé tenni. |

## Az ellenőrző saját javításai
- nincs

## Ami nem volt ellenőrizhető
- Valódi Home Assistant, Tessera plugin és kijelző. Kiadás előtt a ROADMAP nyitott próbáját el kell végezni, vagy a tulajdonos döntsön úgy, hogy e nélkül, kísérletiként adja ki.
- Firefox, Safari és valódi falitablet.
- Az `example-hybrid` kép eltérésének okát külön nem vizsgáltam.
- A fejlesztő 14 visszarontásos próbáját nem ismételtem meg.
