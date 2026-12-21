# Ellenőrzés: kiadatlan (M5, Küldés a kijelzőre, kártyaoldal)

- Dátum: 2026-12-20
- Ellenőrző: Claude (Anthropic), független munkamenet; a változtatáson nem dolgozott
- Vizsgált ág / commit: `m5-kijelzo-kuldes`, még nem commitolt állapot a `f386f25` fölött (`dist/ha-hvac-drawer.js` SHA-256 eleje: `18e5d6b64315`)
- Eredmény: **visszaküldve** (egy ❌: nagy rajznál lefagy a lap; mellette három ⚠️ képhiba, amelyet kiadás előtt javítani kell)

A vizsgálat közben a fejlesztő ág megváltozott (új próbarajz, kapcsolható típusok listája, elrendezés). Az alábbi eredmények a végső állapotra vonatkoznak; a függő próbák azon újra lefutottak.

## Lefuttatott ellenőrzések
- `tools/build.py --check`: a dist naprakész (v1.6.0)
- `tools/check.py`: minden szabály rendben
- `tools/display_vectors.mjs --check`: naprakész
- `tools/test.py`: 166 egységteszt, 860 böngészős ellenőrzés, 0 hiba
- Saját próbák (Chromium, utánzott `hass.callWS`):
  - Mind a 91 szimbólumtípus 3 stílusban, 5 helyzetben (0°, 90°, 180° tükrözve, 270° nagyítva, 45° tükrözve), minden csatlakozón csővel: 75 rajz. Az integráció valódi ellenőrzője mind a 75 leírást és képpárt elfogadta, a bájtbecslés mindenhol egyezett.
  - Szélső esetek 1228×685 és 480×320 képponton: jelölőnyelv nevekben, feliratokban, állapotokban és saját SVG-ben, 100 entitásos harang, fordított szelepállás-tartomány, túl nagy és üres rajz.
  - Kiértékelés: 30 060 véletlen állapot a ténylegesen elküldött elemeken, a kártya és az integráció között 0 eltérés.
  - Visszalépés: 48 kártyakép és SVG-kimenet az 1.6.0-val összevetve azonos; `formatLabel` 200 000 véletlen bemeneten azonos.
  - Teljesítmény: külön futtatva, más próba nélkül, lassítás nélküli asztali gépen.

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A2 | ✅ | `check.py`; a próbarajz (`display-workshop.js`) kitalált tanműhely, általános nevekkel |
| A3 | ➖ | Az ág még nincs commitolva |
| A4–A6 | ✅ | Az MI-jelölés megmaradt, új függőség és gyártói rajz nincs |
| B1–B2 | ✅ | Hálózati kérés a panel megnyitása után sem volt; a kép `data:` címből készül, a canvas olvasható maradt |
| B3 | ✅ | Az új kód szöveget `textContent`-tel és canvasra ír; a próbált beszúrások egyike sem futott le |
| B4 | ➖ | Nem változott; URL-művelet nem kerül a kijelzőre |
| B5 | ✅ | Küldés csak kattintásra; dupla kattintásra egy hívás; nem rendszergazdánál egyetlen hívás sem |
| B6 | ❌ | Nagy rajznál a lap hosszan lefagy (P2-1) |
| B7 | ✅ | `script`, `foreignObject`, `on*`, külső `href` és `url()` nem jutott a képbe |
| C1 | ⚠️ | A kártyaoldal `[x]` jelölése a P2-es hibák miatt korai; a valódi integrációs és kijelzős próba helyesen nyitott |
| C2–C3, C6 | ✅ | A kártya megjelenése változatlan |
| C4 | ✅ | Hiányzó, régi, új, hibázó integráció, betelt tároló és öt küldési hiba érthető üzenetet ad |
| C5 | ✅ | A harang az integrációval azonosan számol |
| D1 | ⚠️ | Két szelep rajzát a cső eltakarja (P2-2) |
| D2–D3 | ✅ | |
| E1 | ✅ | 390 és 1366 px szélességen nincs túlnyúlás. 768 px-en a panelt külön nem néztem |
| E2 | ⚠️ | A téma színét használó cső az egyik képen alig látszik (P2-3) |
| E3–E4, E6 | ✅ | |
| E5 | ➖ | A képen nincs mozgás |
| F1, F3–F4 | ✅ | |
| F2, F5 | ➖ | Távoli munkafolyamat nem futott; a telepítés nem változott |
| G1–G3 | ✅ | `DISPLAY.md` azonos az integráció példányával |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| P2-1 | ❌ | `src/display/compile.js:276` (`search`), `:701` (`orders`) | A panel megnyitása a fő szálon számol. Böngészőben mérve, teljes idő: 39 elem 0,3 s, 109 elem 1,0 s, 195 elem 4,0 s, **489 elem 63 s**, ebből egyetlen 63 s-os megszakítás nélküli feladat. A kártya listánként 500 elemet enged. Az idő nagy része a `search` és a `dspGap` függvényben telik. Figyelmeztetés nincs, és a küldés végül úgyis elbukik a bájtkorláton. | Rácsos térbeli index az akadályokhoz; időkeret vagy csoportszám fölött egyetlen elrendezési kör; a csoportok között a vezérlés visszaadása (`await`), hogy a panel bezárható maradjon. Teszt 500 elemmel, időkorláttal. |
| P2-2 | ⚠️ | `src/symbols/modern.js:205`, `:241`; `src/display/picture.js:124` | `modern` stílusban a `valve_2way_motor` és a `valve_bypass` csöve a karimán túl a szeleptestig fut, és a szelep felét eltakarja, minden vizsgált helyzetben. A rajz tengelye 4 egységgel a csatlakozó alatt van, ezért a karima csak a cső fél szélességét éri, és a keresés továbbmegy. A kártyán a cső a csatlakozónál megáll. A tároló saját `hybrid` próbarajzán is látszik. A WORKLOG csak a `valve_3way_mix` eltolását említi; ott a cső a karimánál megáll. | A két rajz tengelyét a csatlakozó vonalába tenni, vagy `dspConnect`-ben megállni, ha a cső fél szélessége már tömör részhez ért. Teszt: minden típus és stílus, a meghosszabbítás ne haladja meg a csonk hosszát. |
| P2-3 | ⚠️ | `src/display/picture.js:240` (`dspColors`) | A cső `color` értéke a böngésző éppen aktív témájával számolódik, és mindkét képre ugyanaz kerül. Világos témában `var(--primary-text-color)` a sötét képen szinte láthatatlan. Ugyanígy a fehér cső a világos, a fekete a sötét képen. Figyelmeztetés nincs, a panel szerint „Minden elem a helyére került”. | A szöveg- és háttérszín-változókat képenként a `DSP_THEME` értékeivel feloldani; kis kontrasztnál figyelmeztetés. |
| P2-4 | ⚠️ | `src/display/picture.js:69` (`dspUprightTexts`) | Saját SVG szimbólum 180°-os forgatásánál vagy tükrözésénél a szöveg a kezdőpontja körül fordul, ezért kilóg a szimbólumból. A beépített, középre igazított betűknél nincs gond. | A szöveg tényleges dobozának közepe (`getBBox`) körül forgatni. |
| P3-1 | ⚠️ | `src/editor/send.js:276` | Az első rajzolás az integráció válasza előtt indul, ezért a `max_slots` soha nem érvényesül: 5-ös korlátnál 38 elemet küldött. Ma mindkét oldalon 120 a korlát. | A válasz után újraszámolni, ha a korlát kisebb; a meglévő, de nem használt `few_slots` próbamódra teszt. |
| P3-2 | ⚠️ | `src/display/compile.js:218` | Az elforgatott szimbólum befoglaló téglalapja miatt 45°-nál a cső szabad vége is a szimbólumhoz kötődik, és téves „nem éri el a szimbólumát” figyelmeztetés jön. | A távolságot a szimbólum saját, elforgatott téglalapjához mérni. |
| P3-3 | ⚠️ | `src/editor/send.js:86`, `:198` | A 60 karakteres vágás kettévághat egy emojit; az integráció ekkor elutasítja a nevet. | Kódpontonként vágni (`Array.from`). |
| P3-4 | ⚠️ | `src/display/picture.js:285` | Vezérlőkarakter egy saját szimbólum szövegében érvénytelen XML-t ad, így az egész kép elmarad („A kép elkészítése nem sikerült”), pedig a kártya kirajzolja. | A tiltott XML-karaktereket a képkészítés előtt eltávolítani. |
| P3-5 | ⚠️ | `src/editor/send.js:354` | Küldés közben bezárt panelnél a hívás lefut, de az eredmény vagy a hiba nem jelenik meg; újranyitás után egy második küldés is indítható, mielőtt az első véget ér. | A folyamatban lévő küldést a szerkesztőben tartani, és az eredményt ott kiírni. |

## Az ellenőrző saját javításai
- nincs

## Ami nem volt ellenőrizhető
- Valódi Home Assistant, Tessera plugin és kijelző. Az integrációból a leírás- és képellenőrző, a csomagoló és a kiértékelő futott, a tárolás és a websocket nem.
- A kijelző saját betűinek tényleges szélessége az értékek dobozához képest.
- Firefox és Safari. Falitablet sebességére nincs megbízható mérés.
