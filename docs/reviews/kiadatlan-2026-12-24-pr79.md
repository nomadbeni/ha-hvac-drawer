# Ellenőrzés: kiadatlan (PR #79 – osztó-gyűjtő új elrendezése, 16 kör, választható főág-oldal)

- Dátum: 2026-12-24
- Ellenőrző: Gemini (Google), független munkamenet
- Vizsgált ág / commit: `manifold-same-side` @ `324eaf2` (`git diff origin/main...origin/manifold-same-side`)
- Eredmény: **elfogadva**

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`: rendben (`dist is up to date (v1.10.0)`)
- `python3 tools/check.py`: rendben (`check: all rules pass` – e-mail/link/cím, JS biztonság, `hacs.json`, verzióegyezés, `dist` naprakészség, `node --check`, MI-jelölés, commit higiénia)
- `python3 tools/test.py`: rendben (**240/240** egységteszt, **1179/1179** böngészős ellenőrzés, 0 hiba)
- Commit tisztaság (`git log origin/main..HEAD ...`): üres kimenet (rendben; magyar commit üzenet, `AI-generated: Claude (Anthropic)` jelölés, noreply szerző, `Co-Authored-By` nélkül)
- Saját célzott próbák (`node` és Playwright, **228/228** egyedi böngészős ellenőrzés, 0 hiba):
  - **Régi rajzok visszafelé kompatibilitása:** `origin/main` és `HEAD` `dist/ha-hvac-drawer.js` összevetése 21 paraméter-esetre (`undefined`, `null`, `{}`, `circuits: 2..8 / 16 / 0 / -3 / 2.6 / null / "" / "abc" / NaN`, `layout: "other" / "both_sides"`, `side: "right"`) mindhárom stílusban (`flat`, `modern`, `illustrated`) — a rajz (SVG karakterlánc), a csatlakozási pontok és a méret (`[120, 80]`) bitről bitre változatlan.
  - **Új elrendezés (`layout: same_side`):** 2–16 kör, `side: "left"` és `"right"`, hibás `circuits` (`null`, `""`, `"  "`, `false`, `true`, `[]`, `{}`, `NaN`, `Infinity`, `-5`, `0`, `1`, `2.4`, `2.5`, `15.6`, `17`, `999`, `"12"`, `" 15 "`), hibás `side` (`null`, `123`, `"top"`, `"RIGHT"`), hibás `layout` (`null`, `""`, `"same"`, `"SAME_SIDE"`, `123`, `true`, `{}`, `[]`) — méret (`n·120 × 80`), portok (`2 + 2n`), rajz (`n` db `<text>`, nincs `NaN`/`undefined`/nyers hex/`url(`), és `.art` / `.hit` befoglaló keret mindhárom stílusban.
  - **`def.size` / `def.ports` átvizsgálás a teljes `src/` kódbázisban:** elemhez minden méretolvasás `symbolSize(type, params)`-t használ (`svgExtents`, `svgProbeOrigin`, `svgSymbolPreview`, `edSymbolProbeOrigin`, `edBounds`, `edSnapProbe`, `dspFromSymbol`), a Tessera export (`tesseraSymbolBox`) pedig `def.sizeFor(s.params)`-t (a `customDefs` támogatása miatt).
  - **`edSetManifold` és visszavonás:** 10 transzformáció (`{}`, `rot 90/180/270/45`, `mirror`, `scale 0.5/1.5`, kombinált `rot90 + mirror + scale 1.5`, `rot180 + mirror + scale 2`): körszám növelés (`4 → 10`) és csökkentés (`10 → 2`), oldalváltás (`right → left`), elrendezésváltás (`same_side → régi`), kétvégű cső (`flow1 → supply`), megszűnő ágra kötött cső, egyéb `params` kulcsok megmaradása; szerkesztői Visszavonás (`Ctrl+Z`) és Újra (`Ctrl+Y`) 3 lépésen át (elrendezés, oldal, körszám + `x` visszatolódás és UI `<select>` állapot).
  - **Szerkesztő paletta és típusváltás:** paletta előnézet (2 kör), új osztó felvétele palettáról **kattintással** és **húzással (drag & drop)** — mindkettő `{ layout: "same_side" }` paraméterrel jön létre; típusváltás `pump → manifold` szintén `{ layout: "same_side" }` paramétert kap.
  - **Megjelenés, olvashatóság, kijelző és Tessera:** 390 px és 1366 px, 3 stílus × 2 téma, 2 és 16 kör, bal és jobb főág (nincs vízszintes görgetés, a rajz a saját keretén belül marad, 0 konzolhiba); mind a 6 új képernyőkép (`docs/img/manifold-*.png`) vizuálisan átnézve; `displayCompile` (16 körös dobozszélesség és portcsatlakozás) és `edExportTessera` v3 (16 körös méretarány átvitele) ellenőrizve.
  - **HU/EN szövegek és dokumentáció:** `src/i18n.js`, `docs/CONFIG.md` (HU + EN összefoglaló), `docs/FEATURES.md`, `docs/SYMBOLS.md`, `CHANGELOG.md`, `ROADMAP.md`, `docs/WORKLOG.md` összevetve a kóddal.

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A3 | ✅ | `check.py` és `git log` tiszta; magyar commit üzenet, `AI-generated: Claude (Anthropic)`, noreply szerző, `Co-Authored-By` nélkül. |
| A4–A6 | ✅ | MI-jelölés, MIT licenc és nem-hivatalos nyilatkozat érintetlen (`check.py` OK). |
| B1–B7 | ✅ | Nincs hálózati kérés, `eval`, új jogosulatlan `innerHTML` vagy külső URL; a rajz csak ellenőrzött számokat és statikus CSS-változókat használ. |
| C1–C6 | ✅ | Régi rajzok bitről bitre változatlanok; `same_side` 2–16 kör, bal/jobb főág, hibás bemenetek, `edSetManifold` (elforgatva/tükrözve/méretezve), visszavonás/újra, paletta kattintás/húzás, típusváltás, kijelzőre küldés és Tessera v3 méretátvitel mind hibátlan. |
| D1–D3 | ✅ | A gépészeti elrendezés (előremenő, 80 egység hely, visszatérő; előremenő fölött elhaladó visszatérő kontúrral elválasztva; bal/jobb főág) és a HU/EN szakszavak pontosak, egységesek. |
| E1–E6 | ✅ | 390 és 1366 px rendben, nincs vízszintes túlcsordulás; mindhárom stílusban, világos és sötét témában jól olvasható (WCAG ≥ 4,5:1 a tesztben, 6 új kép vizuálisan is ellenőrizve); 1179 böngészős ellenőrzés zöld. |
| F1–F5 | ✅ | `hacs.json`, verzió (`1.10.0`), `CHANGELOG.md` `[Kiadatlan]` és `dist/ha-hvac-drawer.js` naprakész. |
| G1–G4 | ✅ | `docs/WORKLOG.md`, `docs/CONFIG.md` (HU és EN), `docs/FEATURES.md`, `docs/SYMBOLS.md` és a `docs/img/manifold-*.png` képek összhangban vannak a kóddal. |

## Talált hibák

Nincs.

### Tájékoztató megjegyzések (nem hibák)

1. **Típusváltás meglévő üres `params: {}` esetén (`src/editor/props.js:367`):** `if (init && !e.params) e.params = safeClone(init);` — ha egy másik szimbólumra valahonnan már üres `params: {}` objektum került, `manifold`-ra váltáskor az nem kapja meg a `{ layout: "same_side" }` kezdeti értéket (régi elrendezés lesz), de a tulajdonságpanel *Elrendezés* mezőjével egy kattintással átváltható.
2. **16 körös `same_side` → régi elrendezés váltás (`src/editor/model.js:441`):** `layout: null` beállításakor a korábbi `circuits: 16` és `side: "right"` kulcsok megmaradnak a `params` objektumban (a régi elrendezés 8-ra vágja és a `side`-ot figyelmen kívül hagyja, így véletlen átkattintás után visszaváltva visszakapja az értékeket).
3. **Mérőszonda `def.ports` olvasás:** a `src/render/svg.js:54`, `src/editor/model.js:185` és `src/editor/model.js:192` továbbra is csak a `"tap"` portot keresi `def.ports`-ban (az osztó-gyűjtőt nem érinti; megegyezik a PR #78 megjegyzésével).
4. **`ROADMAP.md` 135. sor:** a sor már `[x]`-szel van jelölve, mellette „független ellenőrzésre vár” szerepel; beolvasztáskor a jelen jelentésre való hivatkozással frissíthető.

## Az ellenőrző saját javításai

- Nincs.

## Ami nem volt ellenőrizhető

- Valós Home Assistant példányban és valódi Tessera kijelzőn történő kipróbálás (csak álhass-objektumos Playwright és Node tesztek futottak).
