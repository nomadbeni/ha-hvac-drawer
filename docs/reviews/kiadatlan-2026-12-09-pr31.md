# Ellenőrzés: kiadatlan (illusztrált szimbólumstílus, `options.symbol_style: "illustrated"`, PR #31)

- Dátum: 2026-12-09
- Ellenőrző: Gemini 4 Neon (Google), független munkamenet. Ez a munkamenet nem dolgozott az ellenőrzött változtatáson.
- Vizsgált ág / commit: `feat-illustrated-style` @ `fc3c766` (összevetve: `origin/main`)
- Eredmény: **elfogadva megjegyzésekkel** (nincs ❌ / P1; 2 db P2 beolvasztás előtt javítandó, 2 db P3)

Súlyosság: P1 = blokkoló (❌), P2 = jelentős, beolvasztás előtt javítandó (⚠️), P3 = apró, később is javítható (⚠️).

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`: OK (`dist` naprakész, `v1.3.1`).
- `python3 tools/check.py`: minden szabály OK (e-mail/link, JS biztonság, `hacs.json`, verzióegyezés, `dist` naprakész, `node --check`, MI-jelölés, commit-higiénia).
- `python3 tools/test.py`: **146 egységteszt** sikeres, **708 böngészős ellenőrzés**, 0 hiba (beleértve a 390 és 1366 px-es világos/sötét illusztrált galériát és a szerkesztő élő stílusváltóját).
- Commit szerző/üzenet szűrő (`AGENTS.md` 4. lépés): üres (tiszta).
- CI (GitHub Actions PR #31): 6/6 ellenőrzés zöld.
- Kézi és szkriptes vizsgálat:
  - Teljes `git diff origin/main...HEAD` áttekintése.
  - Mind a 89 illusztrált szimbólum SVG kimenetének szigorú XML-ellenőrzése (`xml.etree.ElementTree`): 0 hiba.
  - Minden hivatkozott CSS-változó (`var(--hd-*)`) összevetése a `src/render/styles.js` `:host` definícióival: 0 hiányzó változó, minden `--hd-i-*` token rendelkezik `--hd-symbol-i-*` téma-felülírással, és a szerkesztő (`src/editor/editor.js`) is betölti a `CARD_CSS`-t.
  - `--hd-act` és `hd-spin` összevetése a `flat` és `modern` stílussal mind a 89 típusra.
  - Minden szimbólum `ports` koordinátáinak összevetése az `src/symbols/illustrated.js` csatlakozócsonkjaival (itt derült ki a H1 és H2 hiba).
  - Galériaképek (`docs/img/symbols/gallery-illustrated-light.png`, `gallery-illustrated-dark.png`) szemrevételezése.

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A3 | ✅ | Noreply szerző, magyar commit üzenet, egyetlen `AI-generated: Claude (Anthropic)` sor, társszerzői jelölés és chat-link nincs. |
| A4–A6 | ✅ | MI-jelölés, MIT licenc, nem hivatalos termék nyilatkozat rendben; saját rajz, nincs másolt kép vagy harmadik fél kódja. |
| B1–B2 | ✅ | Nincs `fetch`, XHR, WebSocket, `eval`, `new Function`, `url()`, `id=` vagy beégetett szín az `illustrated.js`-ben és a `dist/`-ben. |
| B3 | ✅ | Csak statikus SVG-k; az egyetlen paraméterezett szimbólum (`manifold`) `Number()` + `Number.isFinite` + `[2, 8]` korláttal dolgozik, minden más típus figyelmen kívül hagyja a `params`-ot. |
| B4–B7 | ➖ | A PR nem módosít műveletkezelést, szolgáltatáshívást vagy saját SVG importot. |
| C1–C2 | ✅ | Mind a 89 típus regisztrálva, `options.symbol_style` enum (`flat` \| `modern` \| `illustrated`), gyorspanel és rajzfelület stílusváltója élőben frissít. |
| C3–C6 | ✅ | Régi konfigurációk változatlanul érvényesek (`schema: 1`, alapértelmezett `flat`); érvénytelen `symbol_style` `bad_value`-val `flat`-re esik vissza. |
| D1 | ⚠️ | Két szimbólumnál (`air_separator`, `radiator`) a csonkok koordinátái nem egyeznek az alapdefiníció csatlakozási pontjaival (lásd H1, H2). A többi 87 szimbólum csatlakozása pontos, a rajzok felismerhetők. |
| D2–D3 | ✅ | Az `--hd-act` állapotszínezés minden aktív típusnál megvan (sőt több passzív/érzékelő típusnál is reagál a szabályokra), a magyar/angol szótár (`ed.style.illustrated`) pontos. |
| E1–E6 | ✅ | 390 és 1366 px világos/sötét galérián nincs vízszintes túlcsordulás és konzolhiba; a testen kívüli szárak `--hd-stub`-bal sötét témán is láthatók; a `hd-spin` tiszteletben tartja az animációkapcsolót és a `prefers-reduced-motion`-t. |
| F1–F5 | ✅ | `hacs.json` érvényes, `dist/` naprakész, CI zöld. |
| G1–G3 | ⚠️ | WORKLOG és ROADMAP (`[~]`) naprakész; `docs/CONFIG.md`-ben egy hiányzó vessző (H3), `README.md`-ben a `v1.3.1` állapotsor előre említi az új stílust (H4). |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | P2 | `src/symbols/illustrated.js:789-803` (`air_separator`) | Az `air_separator` alapdefiníciójának portjai `[-20, 10]`, `[20, 10]` és `[0, -35]` (`src/symbols/library4.js`), de a közös `vessel(inner, true)` segédfüggvény `M-20 -10H-12 M12 -10H20 M0 26V35 M0 -35V-30` csonkokat rajzol: a vízszintes csonkok **20 egységgel feljebb** (`y = -10` a `y = +10` helyett) vannak, és alul egy nem létező portra (`[0, 35]`) is rajzol csonkot. Stílusváltáskor a bekötött csövek elcsúsznak. | A `vessel` segédfüggvény kapjon külön `y` és alsó/felső csonk paramétert (vagy az `air_separator` külön `stub("M-20 10H-12M12 10H20M0 -35V-30")` csonkokat rajzoljon), a `modern.js` megoldásához hasonlóan. |
| 2 | P2 | `src/symbols/illustrated.js:363` (`radiator`) | A `radiator` portjai `[-40, 0]` és `[40, 0]` (`src/symbols/heating.js`), de az illusztrált rajz `stub("M-40 4H-31M27 4H40")`-t húz `y = 4`-en, így a portra illesztett csövek 4 egységgel elcsúsznak a csonktól. | A csonkokat `y = 0`-ra tenni (`stub("M-40 0H-31M27 0H40")`), szükség esetén a 3 rétegű radiátortestet 2–4 egységgel felfelé igazítva. |
| 3 | P3 | `docs/CONFIG.md:68` | Hiányzó vessző a felsorolásban: `` `"flat"` (klasszikus, lapos műszaki jelképek) `"modern"` ``. | Vessző pótlása a zárójel után. |
| 4 | P3 | `README.md:7`, `README.md:122` | A már kiadott `v1.3.1` melletti állapotsor már tartalmazza az `illustrated` stílust, holott az a `CHANGELOG.md`-ben helyesen a `[Kiadatlan]` részben van. | Beolvasztás után a következő kiadás (`v1.4.0`) verzióemelésével együtt frissíteni, vagy addig pontosítani. |

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Valós Home Assistant példány és falitablet (Android WebView / Fully Kiosk).
- A tulajdonos által adott eredeti mintakép (a tárolóba nem került be, a vizuális összhangot a tulajdonos tudja jóváhagyni a `docs/img/symbols/gallery-illustrated-{light,dark}.png` alapján).

---

## Utóellenőrzés (2026-12-09, `f4da9f9`)

- Ellenőrző: Gemini 4 Neon (Google), független munkamenet
- Vizsgált commit: `feat-illustrated-style` @ `f4da9f9` (összevetve: `37c1898`)
- Eredmény: **elfogadva** (minden P2 és P3 találat javítva, új hiba nincs)

### Ellenőrzött javítások
| # | Eredeti hiba | Állapot | Megjegyzés |
|---|---|---|---|
| 1 | `air_separator` csonkok (P2) | ✅ javítva | `vessel(inner, y, top)` `y = 10`-en húzza az oldalcsonkokat, felső légtelenítő csonkkal, alsó csonk nélkül. |
| 2 | `radiator` csonkok (P2) | ✅ javítva | `stub("M-40 0H-31M27 0H40")` pontosan a `[-40, 0]` és `[40, 0]` portokon. |
| 3 | `docs/CONFIG.md:68` vessző (P3) | ✅ javítva | Vessző pótolva. |
| 4 | `README.md` `v1.3.1` állapotsor (P3) | ✅ javítva | Visszaállítva (a következő kiadás verzióemelésével frissül). |
| + | Új regressziós teszt | ✅ | `illustrated stubs end on every connection port` (`test/unit/symbols.test.mjs`) mind a 89 típus minden portját ellenőrzi; a `floor_heating` és az `ahu_frame` csonkjai is pótolva. |

### Lefuttatott ellenőrzések (`f4da9f9`)
- `python3 tools/build.py --check`: OK (`dist` naprakész)
- `python3 tools/check.py`: minden szabály OK
- `python3 tools/test.py`: **147 egységteszt**, **708 böngészős ellenőrzés**, 0 hiba
- Commit szerző/üzenet szűrő (`AGENTS.md` 4. lépés): üres (tiszta).
