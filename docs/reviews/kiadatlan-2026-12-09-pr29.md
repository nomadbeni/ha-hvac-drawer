# Ellenőrzés: kiadatlan (#27 utómunka – kimaradt elemek szellemrétege a Tessera-előnézeten, PR #29)

- Dátum: 2026-12-09
- Ellenőrző: Claude Opus 5.5 (Anthropic), független munkamenet. Ez a munkamenet nem dolgozott az ellenőrzött változtatáson.
- Vizsgált ág / commit: `fix-27-preview-omitted` @ `01807cb` (összevetve: `origin/main` @ `37465c4`)
- Eredmény: **elfogadva megjegyzésekkel** (nincs ❌, nincs P2; négy P3 megjegyzés)

Súlyosság: P1 = blokkoló (❌), P2 = jelentős, beolvasztás előtt javítandó (⚠️), P3 = apró, később is javítható (⚠️).

## Lefuttatott ellenőrzések
- `python tools/build.py`: `dist/ha-hvac-drawer.js` (v1.2.1, 481 714 B) újraépítve, a munkakönyvtár utána tiszta (a dist naprakész).
- `python tools/check.py`: minden szabály OK (e-mail/link, JS-biztonság, hacs.json, verzió, dist, `node --check`, MI-jelölés, commit-higiénia).
- `python tools/test.py`: 144 egységteszt (144 pass, 0 fail), 682 böngészős ellenőrzés, 0 hiba.
- Commit szerző/üzenet szűrő (AGENTS.md 4. lépés): a commit szerzője és commitolója a noreply cím, egyetlen MI-jelölő sor.
- Kézi vizsgálat: a teljes `git diff origin/main...HEAD`, `gh issue view 27 --comments`.
- Export-egyezés: saját node-szkripttel az `origin/main` és az ág `edExportTessera()` teljes kimenetét (nem csak a vektorok által nézett mezőket) vetettem össze a `test/fixtures/tessera-v2-vectors.json` minden export-vektorán, az `examples/*.yaml` fájlokon és egy 60 cső + 60 szimbólum + 60 felirat terhelési eseten (ritkítás, kapacitás- és bájtkorlát-vágás). A `kept` mező elhagyásával a kimenet **minden esetben bájtra azonos** (0 eltérés); az `src` mező nem kerül a sémába.
- Sorvégek: `git ls-files --eol` szerint minden módosított fájl `i/lf w/lf`.

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1 | ✅ | A commit szerzője és commitolója a noreply cím; új fájlban nincs e-mail cím. |
| A2 | ✅ | Nincs link, token, IP, gépnév; a teszt kitalált azonosítókat használ (`sensor.x`, `foo.x`). |
| A3 | ✅ | Magyar üzenet, egyetlen `AI-generated: Claude (Anthropic)` sor, társszerzői sor nincs. |
| A4 | ✅ | README / súgó MI-jelölése nem változott; `check.py` „AI notice” zöld. |
| A5 | ✅ | MIT; új harmadik fél kódja nincs. |
| A6 | ➖ | Nem érinti. |
| B1 | ✅ | Új hálózati kérés nincs. |
| B2 | ✅ | Nincs `eval`, `new Function`, szöveges `setTimeout`, `document.write`. |
| B3 | ✅ | A szellemréteg kizárólag a meglévő `svgEl` segédfüggvénnyel készül (`createElementNS` + `setAttribute` + `textContent`, `studio.js` 1453–1458); a felhasználói szöveg (szabad szöveg, entitásazonosító) `textContent`-ként kerül a `<text>` elembe. Új `innerHTML` nincs. |
| B4 | ➖ | Nem érinti. |
| B5 | ✅ | Az előnézet szolgáltatást nem hív. |
| B6 | ✅ | `tesseraOmittedGhosts` hiányzó tömbökre (`|| []`), hiányzó `kept`-re (üres tömb, nincs réteg) és hiányzó pontokra (`p.points || []`, `< 2` pont kihagyva) védett; a koordináták a meglévő `tesseraNormCoord` vágásán mennek át. |
| B7 | ➖ | Nem érinti. |
| C1 | ✅ | #27 hiányzó része („a kimaradt elemek kiemelése a rajzon”) elkészült: szimbólum, felirat, harang, cső és szabad szöveg a megjelenő elemekkel azonos X/Y leképezéssel. A csempe/szimbólum pixelméret-egyeztetés továbbra is nyitott (a WORKLOG jelzi). |
| C2 | ✅ | `kept` követés helyes: minden exportált rekord `src` forrásindexet kap, a kapacitás-vágás (`slice`, szimbólum-ritkítás) és a bájtkorlát-vágás (`pop`, `splice`) az objektumokat megtartja, így a `curPipes/curSymbols/curLabels/curBells` végső listájából számolt `kept` pontos. Az előnézet és a darabszám ugyanazt a `normalizeConfig` kimenetet indexeli, amit az export is (`tessera.js` 371), így az indexek egyeznek. |
| C3 | ➖ | Kattintáskezelés nem változott. |
| C4 | ✅ | Hibás sémánál az előnézet a korábbi hibaszöveget mutatja; `kept`/`cfg` nélkül a modell üres `ghosts` tömböt ad (egységteszt). |
| C5 | ➖ | Riasztáslogika nem változott. |
| C6 | ✅ | A `tesseraPreviewModel` és `tesseraPreviewOmitted` új paraméterei opcionálisak; régi hívás változatlanul működik. |
| D1 | ➖ | Nem érinti. |
| D2 | ✅ | „Kimaradt” = a kijelzőn nem megjelenő elem; a jelmagyarázat ezt pontosan mondja. |
| D3 | ✅ | „Kimaradt elemek mutatása”, „szellemréteg”, „ritkított” egységes a meglévő Tessera-szótárral. |
| E1 | ✅ | A böngészős teszt a szerkesztőt 390 és 1366 px-en futtatja, hiba nélkül. |
| E2 | ✅ | Színek téma-változókból (`--secondary-text-color`, `--error-color`) tartalékkal; a böngészős teszt világos és sötét témában is ellenőrzi a réteget. |
| E3 | ✅ | Nem csak szín: szaggatott körvonal, halványítás és × jel (`pv-gx`), szövegnél „× ” előtag; szöveges jelmagyarázat. |
| E4 | ✅ | A kapcsoló a meglévő `edCheckField` (címkézett natív checkbox); az SVG `role="img"` + `aria-label`, a jelentést a jelmagyarázat és a darabszám szövegesen is közli. |
| E5 | ➖ | Új animáció nincs. |
| E6 | ✅ | HU/EN szótárkulcs mindkét nyelven (`ed.tessera.preview_show_omitted`, `ed.tessera.preview_legend`). |
| F1–F3 | ✅ | `hacs.json`, verzió nem változott; CHANGELOG „Kiadatlan” bejegyzés megvan. |
| F4 | ✅ | A dist naprakész (build után nincs változás). |
| F5 | ➖ | Nem érinti. |
| G1 | ✅ | WORKLOG bejegyzés megvan, nyitott pontokkal. |
| G2 | ➖ | ROADMAP nem változott. |
| G3 | ⚠️ | CONFIG.md (HU/EN) frissült; a letöltött `hvac-drawer-tessera.json` új `kept` mezőjét a `TESSERA.md` nem említi (lásd 2.). |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | P3 | `src/editor/tessera.js` 708–713 | Egy hosszú, több szakaszra bontott csőnél a cső „megtartott”, ha legalább egy szakasza bekerült; a bájtkorlát miatt levágott további szakaszai nem látszanak szellemként és nem számítanak kimaradtnak. A kód kommentje ezt kimondja; a mostani példákban nem fordul elő (hybrid-heating: 31 cső = 31 szakasz). | Később: szakaszszintű `kept` (pl. `{src, seg}`), a hiányzó szakaszok szellemként. |
| 2 | P3 | `src/editor/studio.js` 1611; `docs/TESSERA.md` 27 | A „Letöltés fájlba” a teljes `edExportTessera()` objektumot menti, így a letöltött csomagba bekerül a belső `kept` mező is. Ártalmatlan (az `options` változatlan), de nem dokumentált. | A letöltésből hagyja ki (`{...lastTessera, kept: undefined}`), vagy említse a `TESSERA.md`-ben. |
| 3 | P3 | `src/editor/studio.js` 1501 | A szabad szöveg / felirat szellemének aláhúzása becsült szélességű (`(hossz + 2) * 5.4`), hosszú szövegnél túlnyúlhat a kereten; a WORKLOG is jelzi. | Később: `getComputedTextLength()` vagy levágás (pl. 24 karakter + „…”). |
| 4 | P3 | `src/editor/tessera.js` 975–979 | Kevesebb mint két (egyszerűsített) pontú cső kimaradtnak számít, de szellem nem rajzolódik hozzá, így a darabszám és a rajz eltérhet. | Ilyenkor egy kis × jel a meglévő ponton, vagy a darabszámból kihagyás. |

## Az ellenőrző saját javításai
- nincs

## Ami nem volt ellenőrizhető
- Valós Home Assistant példány és Tessera kijelző (a szellemréteg csak a szerkesztő előnézete, a kijelzőre nem kerül).
- Képernyőolvasóval végzett kézi próba.
