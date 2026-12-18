# Ellenőrzés: kiadatlan (PR #37, `tessera-v3`: `hvac-tessera-v3` export)

- Dátum: 2026-12-18
- Ellenőrző: Claude (Anthropic), független munkamenet
- Vizsgált ág / commit: `tessera-v3` @ 37c81d3
- Eredmény: elfogadva megjegyzésekkel

## Lefuttatott ellenőrzések
- `tools/build.py`: rendben (v1.5.0, 556365 bájt); build után a munkafa tiszta, a `dist/` naprakész.
- `tools/check.py`: minden szabály OK (e-mail/link, JS biztonság, hacs.json, verzió, dist, node --check, MI-jelölés, commit-higiénia).
- `tools/test.py`: 151 egységteszt zöld, a böngészős tesztek mind átmentek (`tests: all passed`).
- AGENTS.md 4. pont (commit-higiénia grep `origin/main..HEAD`): üres eredmény; mindkét commit magyar, egyetlen `AI-generated: Claude (Anthropic)` sorral.
- Saját véletlenszerű vizsgálat (nem került a tárolóba): 400 véletlen konfiguráció (24 entitásig, forgatott és méretezett szimbólumok): az export mindig értelmezhető, minden entitásindex a kiosztott rekeszek tartományában, az `options` e-kulcsainak száma egyezik a kiosztással. Külön 18 hosszú nevű entitásos eset: `entity_budget:6` + `pruned:2`, 12 rekesz, 1224 B, az értelmező rendben, a harang megmaradó entitásai tartományban.
- E-mail / valós adat keresés a diffben: nincs; a példák kitalált entitásokat használnak (`switch.kazan_kor1_szivattyu`, `binary_sensor.kazan_hiba`).

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A3 | ✅ | Nincs e-mail, link, valós név a diffben és a commitokban; commitok magyarok, egy MI-jelölő sor, `Co-Authored-By` nélkül. |
| A4 | ✅ | A README/súgó MI-jelölése nem változott; a README állapotsora a v3-ra frissült, igaz állítással. |
| A5–A6 | ➖ | Licenc, szimbólumkönyvtár nem érintett. |
| B1–B3 | ✅ | A `check.py` szabályai zöldek; új `innerHTML`/hálózati hívás nincs. A tessera.js tiszta függvény, DOM nélkül. |
| B4–B5 | ➖ | Nem érintett. |
| B6 | ✅ | `hasOwnProperty`-védelem megmaradt (`tesseraSymbolBox` egyedi definíciónál is); NaN méret: `toNumber(...) \|\| 40`; a fuzz nem omlott össze. |
| C1 | ✅ | A WORKLOG/CHANGELOG állításai egyeznek a kóddal (18 entitás, `entity_budget`, `detached_pipe_omitted`, v2/v1 olvasás). |
| C2 | ✅ | A `cap` ciklus (tessera.js:743–753) után a szerializáló (:429–457) a `cap` feletti cső-áramlás, szimbólum-entitás, riasztás, felirat és harang hivatkozást nem bocsát ki; a harang megmaradó entitásai maradnak, teljesen kieső harang elmarad. Az értelmező kimenete tartományban marad (v3: `0-9a-h`, harang legfeljebb 18). |
| C3 | ⚠️ | Az előnézet 90°/270°-os, nem négyzetes szimbólumnál rossz tájolású dobozt rajzol (P2-1). |
| C4 | ✅ | A v2 értelmezése változatlan eredményt ad (befagyasztott v2 vektorok zöldek); v1 külön értelmező, a bell-korlát (12) megőrzött (`TESSERA_V1_MAX_ENTITIES`). |
| C5 | ➖ | Riasztáskezelés nem érintett (a `u` jelző változatlan). |
| D1–D3 | ✅ | Szakmai tartalom nem változott; HU/EN figyelmeztetések érthetők. |
| E1–E6 | ➖ | A kártya megjelenése nem változott; csak a szerkesztő előnézete (lásd P2-1). |
| F1–F5 | ✅ | Verzió nem változott (kiadatlan), dist naprakész, HACS-fájlok érintetlenek. |
| G1 | ✅ | A WORKLOG bejegyzés teljes, nyitott pontokkal (plugin 0.4.0, kijelzős próba). |
| G2 | ✅ | A ROADMAP nem igényel változást. |
| G3 | ⚠️ | A docs/TESSERA.md 4.3 nyelvtana egyezik a kóddal (`reS`, `reB`, `idx`, méret 1–1295). A „jellemzően jelmagyarázat-vonalak” állítás a heurisztikára igaz, de nem garancia (P3-1). |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| P2-1 | P2 | `src/editor/tessera.js:1085–1087`, `src/editor/studio.js:1552` | A v3 `w`×`h` a forgatás UTÁNI doboz (docs 4.3), az előnézet viszont ezt a dobozt még egyszer elforgatja `rotate(rot)`-tal. 90°/270°-nál a téglalap fél fordulattal rossz tájolású (pl. 80×120-as puffertartály 90°-on: a modell 37×25 px, a rajzolt doboz 25×37 px, pedig 37×25 kell). Csak az előnézetet érinti, az exportot és a pluginnak szánt adatot nem. A közös tesztek ezt nem fogják meg. | A modell `w`/`h` felcserélése páratlan `rot`-nál (vagy a rajzolt rect forgatás nélkül, a forgatást csak a glifához), plusz egységteszt egy 90°-os, nem négyzetes szimbólumra. |
| P3-1 | P3 | `src/editor/tessera.js:358–372` | A `detached_pipe_omitted` szabály valódi, rövid (≤ a rajzlap szélességének 6 %-a), két pontú csonkot is eldobhat, ha a vége > 6 egységre van a szimbólum dobozától (pl. szabadon hagyott leágazás, vagy egyedi SVG portja a dobozon kívül), vagy ha csak egy másik, szintén kiejtett csővel érintkezik. Nincs `flow` és kötés nélkül ez a kijelzőn amúgy is statikus rövid vonal, a kockázat kicsi, és a figyelmeztetés jelzi a darabszámot. | A doksiban jelezni, hogy „heurisztika”; opcionálisan a cső saját kapcsolódásának vizsgálatakor a más (kiejtett) csöveket is figyelembe venni, vagy a figyelmeztetésben a cső azonosítóit felsorolni. |
| P3-2 | P3 | `src/editor/tessera.js:937` | A `tesseraParseV2` neve már v3-at és v2-t is értelmez; félrevezető név (a doksi `tesseraParseV2`-ként hivatkozik rá). | Átnevezés később (pl. `tesseraParseCompact`), nem sürgős. |
| P3-3 | P3 | `docs/TESSERA.md` 4.4, 7. pont | A plugin viselkedéséről szóló állítások (legalább 7 mm / 4 mm nagyítás, v2-nél névleges doboz) a külön tárolóban lévő pluginra vonatkoznak, ebből a PR-ből nem ellenőrizhetők. | Kiadás előtt a pluginnal (0.4.0) egyeztetni. |

## Az ellenőrző saját javításai
- nincs

## Ami nem volt ellenőrizhető
- A `tessera-hvac-drawer` plugin 0.4.0 (külön tároló) és a valós Tessera kijelző; a v3 értelmezés C++ oldali egyezése a közös vektorokkal.
- Valós Home Assistant példány.
