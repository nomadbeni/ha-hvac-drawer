# Ellenőrzés: kiadatlan (PR #78 – osztó-gyűjtő leágazásszáma, csatlakozási pontok, sorszám-kontraszt)

- Dátum: 2026-12-24
- Ellenőrző: Gemini (Google), független munkamenet
- Vizsgált ág / commit: `manifold-circuits` @ `1e484d3` (`git diff origin/main...origin/manifold-circuits`, alap: `b7ca424`)
- Eredmény: **elfogadva megjegyzésekkel**

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`: rendben (`dist is up to date (v1.9.0)`)
- `python3 tools/check.py`: rendben (`check: all rules pass` – e-mail/link/cím, JS biztonság, `hacs.json`, verzióegyezés, `dist` naprakészség, `node --check`, MI-jelölés, commit higiénia)
- `python3 tools/test.py`: rendben (**236/236** egységteszt, **1157/1157** böngészős ellenőrzés, 0 hiba)
- Commit tisztaság (`git log origin/main..HEAD ...`): üres kimenet (rendben; mindkét commit magyar üzenettel, `AI-generated: Claude (Anthropic)` jelöléssel, noreply szerzővel)
- Saját célzott próbák (`node` és Playwright):
  - `manifoldCircuits` és `symbolPorts`: 2–8 kör, hiányzó, `null`, üres szöveg, logikai, tömb, `NaN`, `Infinity`, tört (`2.4`, `2.5`, `3.6`, `7.5`), határon kívüli (`-5`, `0`, `1`, `9`, `99`), számszöveg (`"5"`, `" 6 "`), egyéb és ismeretlen típusok; összes `.ports` / `portsFor` hivatkozás átnézése a `src/` alatt.
  - `edSetCircuits`: elforgatott (90°, 180°, 270°, 45°), tükrözött, méretezett (`1.5×`, `2×`) és kombinált osztó; két végén kötött csövek (`flow1`→`ret1`, `ret1`→`ret2`, `flow1`→`flow4`); megszűnő kör csöve; `supply`/`return` portok; egyéb `params` kulcsok megmaradása; szerkesztői Visszavonás (Undo) és Újra (Redo) a `<select>` értékével együtt.
  - `displayCompile` (kijelzőre küldés): 2–8 kör (különösen 3, 5, 7 páratlan körszám) elforgatott, tükrözött, méretezett osztón a `flow1` és középső ág csővégeinek normálvektorával.
  - Körök sorszámának olvashatósága és kontrasztja mindhárom stílusban (`flat`, `modern`, `illustrated`), világos és sötét témában, páros és páratlan körszámmal (2, 3, 5, 7, 8) képernyőképeken és számított WCAG kontrasztaránnyal.
  - Régi konfigurációk kompatibilitása (`examples/hybrid-heating.yaml`, teszt-fixture-ök), HU/EN szövegek, dokumentáció és képek (`docs/img/manifold-circuits-*.png`).

## Kiemelt szempontok vizsgálata

### 1. `symbolPorts` és `manifoldCircuits`

- **2–8 kör:** `symbolPorts("manifold", { circuits: n })` mind a 7 értékre pontosan `2 + 2·n` portot ad (`supply`, `return`, `flow1..flowN`, `ret1..retN`), a dokumentált `x = (i − (n − 1) / 2) · 12` képlettel (`y = −40` / `40`). Más beépített típusok (`pump` stb.) a statikus `def.ports` tömböt kapják, ismeretlen/`null` típusra üres tömböt ad.
- **Tört és határon kívüli értékek:** `2.4 → 2`, `2.5 → 3`, `3.6 → 4`, `7.5 → 8`, `-5 / 0 / 1 → 2`, `9 / 99 → 8`, `"5" → 5`, `" 6 " → 6`, `undefined / {} / "abc" / NaN / Infinity → 4` — rendben.
- **Hibás / nem-szám értékek (`M-1`):** `manifoldCircuits` `Number(params && params.circuits)`-et használ a `src/util.js`-ben meglévő `toNumber(...)` helyett. Emiatt `null`, `{ circuits: null }`, `{ circuits: "" }`, `{ circuits: "   " }`, `{ circuits: false }`, `{ circuits: true }`, `{ circuits: [] }` esetén `Number(...)` `0`-t vagy `1`-et ad, ami `clamp` után **`2`** kört eredményez az alapértelmezett **`4`** helyett (YAML-ban pl. üresen hagyott `params: { circuits: }` → `null`). Ez ellentmond a `docs/CONFIG.md` 495. sorának (*„a nem számot 4-nek veszi”*).
- **Maradék `def.ports` helyek (`M-2`):** a teljes `src/` kódbázisban a `src/editor/model.js:173` (`edPortsWorld`) és a `src/display/compile.js:303` már `symbolPorts`-ot hív. Csak három közvetlen `def.ports` maradt (`src/render/svg.js:54`, `src/editor/model.js:185`, `src/editor/model.js:192`), mindhárom kizárólag a mérőszonda `"tap"` portját keresi, így az osztó-gyűjtőt nem érinti.

### 2. `edSetCircuits` és visszavonás

- Mind a 7 kipróbált transzformáción (`rot90`, `rot180`, `rot270`, `rot45`, `mirror`, `scale 1.5`, `rot90 + mirror + scale 2`) a meglévő körök csővégei (egy- és kétvégű csövek egyaránt, beleértve a `flow1→ret1`, `ret1→ret2`, `flow1→flow4` eseteket) pontosan követték az eltolódó csatlakozási pontot, a megszűnő 4. kör csővége a helyén maradt, a `supply`/`return` nem mozdult, és az egyéb `params` kulcsok (`keep`, `note`) megmaradtak.
- A szerkesztőben a `S.apply(() => edSetCircuits(S.doc, ref, Number(v)), false)` egyetlen előzménylépést rögzít: Visszavonásra (Undo) a `params.circuits`, a csövek és a tulajdonságpanel `<select>` értéke is pontosan visszaállt, Újra (Redo) gombra újra alkalmazódott, konzolhiba nélkül.

### 3. Kijelzőre küldés (`displayCompile`)

- 2, 3, 4, 5, 6, 7 és 8 körnél (elforgatott, tükrözött, 1,5× méretezett osztón) a `flow1` és a középső ág csővége minden esetben helyesen találta meg a csatlakozási pont normálvektorát (`[-1, 0]`).

### 4. Körök sorszámának olvashatósága (3 stílus × 2 téma)

- Számított WCAG kontrasztarányok (2, 3, 5, 7, 8 körön, összesen 25 szövegelem/eset):
  - `flat`: világos **16,10:1**, sötét **13,03:1**
  - `modern`: világos **12,45:1**, sötét **12,45:1** (sötét korongon világos szám)
  - `illustrated`: világos **16,10:1**, sötét **13,03:1**
- Vizuálisan is ellenőrizve mindhárom stílusban és mindkét témában (beleértve a `docs/img/manifold-circuits-light.png` és `-dark.png` képeket is): a számok élesek, jól olvashatók, az `illustrated` stílusban a csonk mellé (`xs[i] + 4.5, -29`) helyezett sorszámok 8 körnél sem fednek át a következő csonkkal.

### 5. Kompatibilitás, HU/EN szövegek, dokumentáció

- Séma változatlan (`schema: 1`), `examples/hybrid-heating.yaml` hibátlanul normalizálódik.
- `src/i18n.js`: `ed.f.circuits` és `ed.fhelp.circuits` HU és EN nyelven pontos, szakszerű.
- `docs/CONFIG.md` (HU és EN összefoglaló), `docs/FEATURES.md`, `docs/SYMBOLS.md`, `CHANGELOG.md`, `docs/WORKLOG.md` és a generált képek naprakészek és összhangban vannak a kóddal (kivéve az `M-1` él-esetet).

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A3 | ✅ | `check.py` és `git log` tiszta; magyar commit üzenetek, `AI-generated: Claude (Anthropic)`, noreply szerző. |
| A4–A6 | ✅ | MI-jelölés, MIT licenc és nem-hivatalos nyilatkozat érintetlen (`check.py` OK). |
| B1–B7 | ✅ | Nincs hálózati kérés, `eval`, új `innerHTML` vagy jogosulatlan művelet; a rajzban csak statikus CSS-változó (`var(--hd-stroke)`) és ellenőrzött egész szám szerepel. |
| C1–C6 | ⚠️ | A fő működés, csőkövetés, visszavonás és kijelzőre küldés hibátlan; `M-1` kisebb eltérés hibás (`null`/`""`/logikai) `params.circuits` értéknél. |
| D1–D3 | ✅ | Az osztó-gyűjtő ágai, csatlakozási pontjai és a HU/EN gépészeti szakkifejezések pontosak, egységesek. |
| E1–E6 | ✅ | 390/768/1366 px rendben; mindhárom stílusban, világos és sötét témában ≥ 12,45:1 kontraszt; 1157 böngészős ellenőrzés zöld. |
| F1–F5 | ✅ | `hacs.json`, verzió (`1.9.0`), `CHANGELOG.md` `[Kiadatlan]` és `dist/ha-hvac-drawer.js` naprakész. |
| G1–G4 | ✅ | `docs/WORKLOG.md`, `docs/CONFIG.md` (HU/EN), `docs/FEATURES.md`, `docs/SYMBOLS.md` és `docs/img/manifold-circuits-*.png` frissítve (tájékoztató: `M-3` a `ROADMAP.md` jelölésről). |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| M-1 | ⚠️ kisebb | `src/symbols/index.js:56-59` | `manifoldCircuits(params)` a `Number(params && params.circuits)` kifejezést használja, ezért `null`, `""`, `"   "`, `false`, `true`, `[]` (pl. YAML-ban üres `params: { circuits: }`) esetén `0`/`1` → `2` kört ad vissza az alapértelmezett `4` helyett, ellentmondva a `docs/CONFIG.md` 495. sorának (*„a nem számot 4-nek veszi”*). | A meglévő `toNumber` és `clamp` segédfüggvények használata: `const raw = toNumber(params && params.circuits); return raw === null ? MANIFOLD_CIRCUITS.def : clamp(Math.round(raw), MANIFOLD_CIRCUITS.min, MANIFOLD_CIRCUITS.max);`, egységteszttel lefedve. |

### Tájékoztató megjegyzések (nem hibák)

1. **M-2 (`def.ports` a mérőszondánál):** `src/render/svg.js:54`, `src/editor/model.js:185` és `src/editor/model.js:192` közvetlenül `def.ports`-ot olvas a `"tap"` port kereséséhez. Az osztó-gyűjtőt nem érinti, de ha a jövőben dinamikus portú szimbólum kapna `tap` portot, ezeket is érdemes `symbolPorts`-ra átállítani.
2. **M-3 (`ROADMAP.md` 133. sor):** a sor már `[x]`-szel van jelölve, miközben mellette „független ellenőrzésre vár” szerepel; beolvasztáskor a jelentésre való hivatkozással együtt pontosítható.

## Az ellenőrző saját javításai

- Nincs.

## Ami nem volt ellenőrizhető

- Valós Home Assistant példányban és valódi Tessera kijelzőn történő kipróbálás (csak álhass-objektumos Playwright és Node tesztek futottak).
