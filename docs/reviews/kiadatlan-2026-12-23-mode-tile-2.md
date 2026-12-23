# Utóellenőrzés: kiadatlan (üzemmód-jelkocka, `mode_tile`), 2. kör

- Dátum: 2026-12-23
- Ellenőrző: Gemini (Google), független munkamenet. A vizsgált javításon (`1f8924a`) nem dolgoztam, a fejlesztő munkamenet beszélgetését nem láttam.
- Előzmény: `docs/reviews/kiadatlan-2026-12-23-mode-tile.md` (1. kör, elfogadva megjegyzésekkel, M-1 … M-8)
- Vizsgált ág / commit: `feat-mode-tile` @ `1f8924a`, összevetve: `git diff 49bbdac..1f8924a` (PR #76)
- Eredmény: **elfogadva**. Az M-1 … M-7 pontok javítása helyes és teljes, az M-8 dokumentálása megfelelő, új hiba nem keletkezett. Kódot nem javítottam, nem pusholtam, nem olvasztottam be.

## Lefuttatott ellenőrzések

- `python3 tools/build.py`, majd `python3 tools/build.py --check`: ✅ `dist is up to date (v1.8.0)` (`738587` bájt); újraépítés után a munkakönyvtár tiszta maradt
- `python3 tools/check.py`: ✅ minden szabály (e-mail / link, JS biztonság, `hacs.json`, verzió, dist, `node --check`, MI-jelölés, commit-tisztaság)
- `python3 tools/test.py`: ✅ 227/227 egységteszt, 1063/1063 böngészős ellenőrzés, 0 hiba (a WORKLOG számai egyeznek)
- `AGENTS.md` 4. parancs (`origin/main..HEAD`): ✅ üres kimenet. A `1f8924a` commit szerzője és commitolója `nomadbeni` (noreply), magyar üzenet, egy `AI-generated: Claude (Anthropic)` sor, társszerzői sor nincs
- Saját szélsőeset-próbák (`node`, a `test/unit/load.mjs` betöltővel, tárolón kívül):
  - `cfgModes`: `[""]`, `[1, {}, ["nested"], "x"]`, `[]`, `true`, `0` → hibás/üres listaelemekre `bad_value`, jó elemek megmaradnak; `rotation: "bad"` továbbra is `bad_value` + `0`
  - `edRotate` / `edMirror`: önállóan kijelölt `mode_tile` változatlan marad; csoportos kijelölésben (`mode_tile` + `pump`) a kocka pozíciója forog/tükröződik a középpont körül, de a kocka egyenes marad, a `pump` pedig rendesen elfordul/tükröződik
  - `edExportTessera`: entitással rendelkező statikus `mode_tile` felirattal közös entitás mellett sem kap `eIdx`-et (`-1`), a felirat megkapja (`0`), `mode_tile_static` figyelmeztetés jelenik meg; entitás nélküli `mode_tile` nem ad felesleges figyelmeztetést; riasztásentitás (`alarmIdx`) megmarad statikus `mode_tile`-nál is
- Képek megtekintése: az újragenerált `docs/img/mode-tile-flat-light.png`, `mode-tile-modern-dark.png`, `mode-tile-illustrated-light.png` képeken az *Ismeretlen* és *Nem elérhető* kockák sötétebb szürke hátterén a fehér jel jól olvasható.

## A korábbi megjegyzések (M-1 … M-8) ellenőrzése

| # | Eredmény | Ellenőrzés / megjegyzés |
|---|---|---|
| M-1 kontraszt | ✅ | `src/render/styles.js`: `--hd-mode-neutral` (`#5d6875`) és `.mg-shade` (`#000000`, `0.3` átlátszóság) minden `data-look !== "none"` esetén. `src/symbols/kit.js` `modeFace()` mindhárom stílusban (`library4.js`, `modern.js`, `illustrated.js`). A `test/browser_test.py` `MODE_TILE_CONTRAST` mind a 7 üzemmód × 14 `look` kombinációra 3:1 fölötti kontrasztot ellenőriz világos és sötét témában; a `modern` stílus felső `.16`-os fénycsíkján is 3:1 fölött marad (sötét `warning`: ~3,04:1). |
| M-2 forgatás / tükrözés | ✅ | `src/config.js` (`cfgSymbol`): `mode_tile`-nál `rotation: 0, mirror: false`. `src/editor/model.js`: `edSymRotation` 0-t ad, `edRotate` és `edMirror` kihagyja a kocka forgatását/tükrözését (csoportos műveletnél a pozíciót helyesen viszi). `src/editor/props.js`: elrejti a forgatás és tükrözés mezőt. Egységteszt megvan. |
| M-3 `docs/CONFIG.md` | ✅ | Mindhárom részpont javítva: 5. pont táblázatban az `attribute` jelzi a `mode_tile` kivételt, új `modes` sor a táblázatban, az 5.1 pontosan leírja a hibás/üres listaelemet, a nem objektum `modes` visszaesést, az üres `modes: {}` viselkedést, a `rotation`/`mirror` mellőzését és a `--hd-symbol-mode-neutral` változót. |
| M-4 Tessera export | ✅ | `src/editor/tessera.js`: `tesseraStaticTile()` miatt a nem `toggle` jelkocka nem foglal entitásrekeszt és `eIdx = -1`; explicit `toggle` esetén foglal rekeszt. Entitásos jelkockánál `mode_tile_static` figyelmeztetés, `src/i18n.js` HU/EN szöveggel (`studio.js` `ed.tessera.w_` automatikusan megjeleníti), `docs/TESSERA.md` 4. pont frissítve, egységteszt megvan. |
| M-5 `cfgModes` listaelemek | ✅ | `src/config.js`: listában az üres szöveg, beágyazott tömb és érvénytelen elem is `bad_value`, a jó elemek megmaradnak; egységteszt és saját próba igazolja. |
| M-6 `kit.js` komment | ✅ | A `Presentation attributes...` komment visszakerült a `paint()` függvény elé. |
| M-7 kétféle kérdőjel | ✅ | `docs/CONFIG.md` 5.1 külön pontban leírja a nagy `?` (ismeretlen üzemmód) és a sarokban lévő kis `?` + szaggatott keret (nem elérhető) különbségét. |
| M-8 üres `modes: {}` | ✅ | A `docs/CONFIG.md` 5.1 egyértelműen leírja („Üres `modes: {}` esetén minden állapotnál kérdőjel látszik”), a `docs/WORKLOG.md` feljegyzi, hogy a szerkesztő viselkedése szándékosan változatlan. Megfelelő. |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| – | – | – | Új hiba nincs. | – |

## Az ellenőrző saját javításai
- nincs (csak ez a jelentés és a WORKLOG-bejegyzés).

## Ami nem volt ellenőrizhető
- Valódi Home Assistant példány és valódi Tessera kijelző (a próbák álhass-objektummal és egység-/böngészős tesztekkel futottak).
