# Ellenőrzés: kiadatlan (üzemmód-jelkocka, `mode_tile`)

- Dátum: 2026-12-23
- Ellenőrző: Claude Opus 5.5 (Anthropic), független, friss munkamenet. A vizsgált változtatáson nem dolgoztam, a fejlesztő munkamenet beszélgetését nem láttam (a WORKLOG szerint a fejlesztő Claude Opus 5.6 volt).
- Vizsgált ág / commit: `feat-mode-tile` @ `afe6fb4`, összevetve: `git diff origin/main...feat-mode-tile` (`origin/main` = `d52902a`, v1.8.0)
- Eredmény: **elfogadva megjegyzésekkel**. Blokkoló hiba nincs. A kihagyott üzemmód egyetlen vizsgált esetben sem jelent meg. Négy apró hibát (M-1 … M-4) és négy tájékoztató megjegyzést (M-5 … M-8) találtam. Nem javítottam, nem pusholtam, nem olvasztottam be.

## Lefuttatott ellenőrzések

- `python3 tools/build.py`, majd `python3 tools/build.py --check`: ✅ `dist is up to date (v1.8.0)`; az újraépítés után a munkakönyvtár tiszta maradt (a commitolt `dist/` egyezik a `src/`-vel)
- `python3 tools/check.py`: ✅ minden szabály (e-mail / link, JS biztonság, `hacs.json`, verzió, dist, `node --check`, MI-jelölés, commit-tisztaság)
- `python3 tools/test.py`: ✅ 225/225 egységteszt, 1051 böngészős ellenőrzés, 0 hiba (a WORKLOG számai egyeznek)
- `AGENTS.md` 4. parancs: ✅ üres kimenet. Egy commit (`afe6fb4`), szerző és commitoló `nomadbeni` (noreply), magyar üzenet, egy `AI-generated: Claude (Anthropic)` sor, társszerzői sor nincs
- A diffben nincs új `innerHTML`, `insertAdjacentHTML`, `outerHTML`, `fetch`, `eval`, `new Function`. A `modes` értékei csak az állapot-összevetésbe és a szerkesztő `input.value`-jába kerülnek, DOM-ba/SVG-be szövegként nem
- Saját próbák (a tárolón kívül, nem commitolva):
  - `node` szkript a `test/unit/load.mjs` betöltővel: `cfgModes` / `resolveMode` / `computeSymbolView` / `dspHasLook` / `edExportTessera` 19 hibás vagy szélső `modes` értékkel és 14 furcsa állapottal (lásd C pont)
  - Playwright (a `test/browser_test.py` segédfüggvényeivel, a `.venv` Playwrightjával): 8 elemes kombinációs rajz (riasztás, `state_rules`, nem elérhető, ismeretlen érték, kihagyott üzemmód, hiányzó entitás, entitás nélkül) × 3 stílus × 2 téma × 2 nyelv; szerkesztő oda-vissza mentés a *Kész* gombbal (`config-changed`) és újranyitással; kijelzőre küldött kép (`displayCompile` + `displayRender`) sötét és világos változata mindhárom stílusban; forgatás (0/90/180/270°) és tükrözés. A friss képeket megnéztem.

## Célzott vizsgálatok

### `cfgModes` (hibás, hiányzó, ismeretlen értékek)
| Bemenet | Eredmény | Hiba |
|---|---|---|
| hiányzik / `null` | mind az 5 kulcs önmagára | – |
| `"auto"`, `5`, `true`, `[]` | visszaesés az alapra (5 kulcs önmagára) | `symbols[0].modes: bad_value` |
| `{}` | üres leképezés → minden érték „?” | – (lásd M-3, M-8) |
| `{ auto: "" }`, `{ auto: [] }`, `{ auto: [{}] }`, `{ auto: NaN }`, 256 karakteres szöveg | `auto` kimarad | `modes.auto: bad_value` |
| `{ auto: [""] }` | `auto: [""]` elfogadva | – (lásd M-5) |
| `{ auto: [1, {}, "x"] }` | `["1", "x"]`, a rossz elem csendben kimarad | – (lásd M-5) |
| `{ AUTO: "2" }`, `{ extra: "9" }` | ismeretlen kulcs figyelmen kívül | – |
| JSON-ból `{"__proto__": {...}, "constructor": "c"}` | üres, nem másolódik | – ✅ |
| 60 elemű lista | 50-re vágva | – ✅ |
| `pump` típuson `modes` | eldobva, a nézetben nincs `mode` mező | – ✅ |

### `resolveMode`
- Leképezés `{ manual_off: "0", manual_on: 1, auto: ["2","3"], protected: "4" }` (a `delayed` kimarad): `"0"`, `"1"`, `"2"`, `"3"`, `"4"` helyes; `"1.0"`, `" 1"`, `""`, `"delayed"`, `"5"`, `"__proto__"`, `"toString"` → `unknown`; `unknown` / `unavailable` HA-állapot és hiányzó entitás → `null` (semleges `0 I A`).
- Attribútum: szám `2` és `2.0` → `auto`; objektum, hiányzó, `null` attribútum, hiányzó `attributes` → `unknown`; nem elérhető entitásnál az attribútumot nem olvassa (`null`).
- Normalizálatlan `sym.modes` (`null`, szöveg, tömb, objektumérték) nem dob kivételt, `unknown`-t ad.
- Ugyanaz az állapot két üzemmódnál: a `SYMBOL_MODES` sorrendje szerinti első nyer, ahogy a `CONFIG.md` 5.1 írja.
- **Kihagyott üzemmód:** a kihagyott `delayed` sem a saját kulcsával, sem más értékkel nem jelent meg, a böngészőben sem (`data-mode="unknown"`, csak az `mg-unknown` jel látható). ✅

### Riasztás, `state_rules`, nem elérhető entitás együtt (böngésző, mindhárom stílus, mindkét téma, HU/EN — az eredmény mind a 12 változatban azonos)
| Eset | `data-mode` | `data-look` | Látható jel | `aria-label` (HU) |
|---|---|---|---|---|
| `auto` + aktív riasztás | `auto` | `fault` | A | „Szivattyú: automata, riasztás” |
| `protected` + aktív riasztás | `protected` | `fault` | pajzs | „Szivattyú: védett, riasztás” |
| `auto` + `state_rules` → `warning` | `auto` | `warning` | A | „Szivattyú: automata, figyelmeztetés” |
| nem elérhető + aktív riasztás | `none` | `fault` | `0 I A` | „Szivattyú: nem elérhető, riasztás” |
| ismeretlen érték (`9`) | `unknown` | `none` | ? | „Szivattyú: 9, ismeretlen üzemmód” |
| kihagyott `delayed` állapota (`5`) | `unknown` | `none` | ? | „Szivattyú: 5, ismeretlen üzemmód” |
| hiányzó entitás | `none` | `unavailable` | `0 I A` | „Szivattyú: entitás nem található, nem elérhető” |
| entitás nélkül | `none` | `none` | `0 I A` | „Szivattyú” (`role="img"`, nem fókuszálható) |

Minden esetben pontosan egy jel látszik; a riasztás és a szabály a kocka színét felülírja, a jel marad (a `CONFIG.md` 5.1 szerint). Konzolhiba és külső kérés nem volt.

### Szerkesztő oda-vissza
Kiinduló YAML: `{ manual_off: 0, manual_on: "1", auto: ["2","3"], protected: true }`. A mezők: `0`, `1`, `2, 3`, üres, `on` ✅. A `delayed` mezőbe `5`, a `manual_off` mezőbe `" , "` → *Kész* → `config-changed`: `{ manual_on: "1", auto: ["2","3"], protected: true, delayed: "5" }` (a `manual_off` törölve, a többi érintetlen) ✅. Újranyitás után a mezők ugyanezt mutatják ✅. Konzolhiba nem volt.

### Kijelzőre küldés és Tessera export
- Kijelző: a `dspHasLook` a `mode_tile`-nál nem ad élő jelet a tartomány alapján (`input_boolean` entitással is `false`, míg `pump`-nál `true`); `state_rules`-szal élő elem lesz. A háttérképen mindhárom stílusban, sötét és világos változatban a semleges `0 I A` jel van, hiba nélkül ✅ (egyezik a `CONFIG.md` 5.1-gyel).
- Tessera: `ct` kategória, az entitás `eIdx`-ként exportálódik, figyelmeztetés nélkül (M-4).

### Visszafelé kompatibilitás
Nincs sémaváltás; a `modes` csak `mode_tile`-nál kerül a normalizált elembe, más típusnál eldobódik, a `data-mode` attribútum csak `mode_tile`-on jelenik meg. A meglévő 91 típus galériatesztje (most 92) és a teljes böngészős csomag zöld. ✅

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1 e-mail | ✅ | `check.py`, 4. parancs, diff átnézve |
| A2 linkek, valós adatok | ✅ | kitalált entitások (`sensor.szivattyu_uzemmod`, `input_boolean.szivattyu_auto`); a képeken kitalált adatok |
| A3 commit üzenet | ✅ | magyar, egy MI-jelölő sor |
| A4 MI-jelölés | ✅ | README HU/EN és súgó változatlan, `check.py` „AI notice” OK |
| A5 licenc | ✅ | MIT, új függőség nincs |
| A6 gyártói elemek | ✅ | saját rajz (kéz, A, óra, pajzs, ?), gyártói jel nincs |
| B1 hálózat | ✅ | a diffben nincs; `check.py`; a böngészős próbákban nem volt külső kérés |
| B2 eval stb. | ✅ | nincs |
| B3 szövegek a DOM-ba | ✅ | a `modes` értéke nem kerül DOM-ba; az `aria-label` a szótárból és a meglévő `svgStateText`-ből jön; a jelrajzok statikusak |
| B4 `url` séma | ➖ | nem változott |
| B5 magától nem hív szolgáltatást | ✅ | a kocka alapművelete `more-info` (`input_boolean` / `switch` entitással is, próbálva) |
| B6 rosszindulatú konfiguráció | ✅ | lásd a `cfgModes` táblát (`__proto__`, óriási lista, rossz típus) |
| B7 SVG import | ➖ | nem változott |
| C1 ROADMAP `[x]` | ✅ | a jelkocka elkészült; a sor jelzi, hogy ellenőrzésre vár |
| C2 diff-frissítés | ✅ | a `data-mode` a meglévő `svgUpdateSymbol`-ban, attribútumszinten frissül |
| C3 kattintás | ✅ | `role="button"`, `tabindex="0"` entitással; entitás nélkül `role="img"` |
| C4 nem elérhető / hiányzó / hibás | ✅ | lásd a táblákat |
| C5 riasztás | ✅ | riasztás + szabály + nem elérhető együtt helyes |
| C6 régebbi konfiguráció | ✅ | nincs sémaváltás, más típusok változatlanok |
| D1 szimbólumok | ✅ | felismerhető jelek; a `0 I A` semleges jel a szokásos kézi-0-automata kapcsoló mintája |
| D2 állapotok jelentése | ⚠️ | M-2 (forgatásnál a jel elfordul), M-7 („?” kétféle jelentéssel) |
| D3 szakszavak | ✅ | „kézi ki / kézi be / automata / késleltetett / védett” egységes HU/EN |
| E1 szélességek | ✅ | 390 és 1366 px tesztelve (`test_mode_tile`), túlcsordulás nincs; 768 px-en külön nem néztem |
| E2 világos / sötét téma | ⚠️ | olvasható, de M-1: a fehér jel kontrasztja néhány háttéren 3:1 alatt |
| E3 nem csak szín | ✅ | minden üzemmódnak saját alakja van, riasztásnál is megmarad |
| E4 billentyű, `aria-label` | ✅ | az üzemmód az `aria-label`-ben, ismeretlennél a nyers érték és „ismeretlen üzemmód” |
| E5 animáció | ➖ | a kocka nem animál |
| E6 hibaüzenetek | ✅ | `bad_value` útvonallal (`symbols[0].modes.auto`) és mezőnévvel |
| F1–F2 HACS | ✅ | `hacs.json` változatlan, `check.py` OK |
| F3 verzió | ✅ | `[Kiadatlan]` CHANGELOG-szakasz, verzió nem változott |
| F4 dist | ✅ | `build.py --check` |
| F5 README | ✅ | a 91 → 92 számok mindenhol átírva (README HU/EN, GUIDE, FEATURES, SYMBOLS, TESSERA, CONFIG) |
| G1 WORKLOG | ✅ | bejegyzés megvan, nyitott pontok és a tulajdonosi döntés egyértelmű |
| G2 ROADMAP | ✅ | igaz |
| G3 `CONFIG.md` ↔ kód | ⚠️ | M-3 |
| G4 `FEATURES.md`, `docs/img/` | ✅ | új alfejezet, 6 új kép (3 stílus × 2 téma), galériaképek frissítve |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| M-1 | ⚠️ apró | `src/symbols/kit.js` (`modeGlyphs`, fehér `WH` jel), `src/render/styles.js` | A jel mindig fehér. Saját számításom szerint a fehér jel kontrasztja a háttérrel: „?” a `--hd-k-gray` (`#98a2ad`) színen **2,6:1**, `warning` szabálynál világos témában (`#e68a00`) **2,6:1**, sötét témában (`#ffa726`) **1,9:1**. Ez a nem szöveges elemekre szokásos 3:1 alatt van, pedig a jel a szín nélküli jelzés (E3). Az öt üzemmódszín 4,6–5,7:1, a `fault` 4,3:1 (világos) és 3,5:1 (sötét), ezek rendben. | Az ismeretlen üzemmódnak sötétebb saját szín (pl. `--hd-mode-unknown`), és világos háttérszínnél (`warning`) sötét jel, vagy sötét körvonal a fehér jel köré. |
| M-2 | ⚠️ apró | `src/symbols/*` (`mode_tile`), `src/render/svg.js` | A `rotation` a jelet is elforgatja: 90°-nál és 270°-nál az „A” oldalra dől, 180°-nál fejjel lefelé áll (a tükrözés rendben, az „A” egyenes marad). Egy állapotjelző kockánál a forgatásnak nincs értelme, a jel viszont olvashatatlan lesz. | A jelet tartsa egyenesen (ellentétes forgatás a jelcsoporton), vagy a `mode_tile` hagyja figyelmen kívül a forgatást, és ezt a `CONFIG.md` 5.1 írja le. |
| M-3 | ⚠️ apró | `docs/CONFIG.md` 5. pont táblázata és 5.1 | (a) Az `attribute` sora továbbra is azt írja, hogy a megjelenítés „nem használja (fenntartott)”, a `mode_tile` viszont használja (az 5.1 helyesen írja; a két hely ellentmond). (b) A `modes` mező nincs az 5. pont mezőtáblájában (csak az 5.1-ben és az angol összefoglalóban). (c) A „Hibás `modes`: `bad_value`, a hibás üzemmód kimarad” nem fedi le, hogy nem objektum `modes` esetén az alapleképezés (minden kulcs önmagára) lép életbe, és hogy `modes: {}` mellett minden érték „?”. | A táblázat `attribute` sorába: „kivéve `mode_tile` (5.1)”; új `modes` sor hivatkozással; az 5.1 hibás-érték pontját kiegészíteni a két esettel. |
| M-4 | ⚠️ apró | `src/editor/tessera.js`, `docs/TESSERA.md` | A Tessera export a `mode_tile` entitását `eIdx`-ként, figyelmeztetés nélkül viszi át: elfoglal egyet a 18 entitáshelyből, a kijelzőn mégsem jelenik meg az üzemmód, és az `attribute`-ot a plugin nem ismeri. Hogy a plugin a `ct` kategóriát saját alapszabálya szerint (pl. `input_boolean` `on` → jár) színezi-e, innen nem ellenőrizhető; ha igen, a kijelző mást mutat, mint a kártya. A `TESSERA.md` „nem kerülnek át” listája nem említi. | Szabály nélküli `mode_tile`-nál ne exportálja az `eIdx`-et, vagy adjon figyelmeztetést (pl. `mode_tile_static`); a `TESSERA.md` 4. pontjába egy mondat. |
| M-5 | ℹ️ | `src/config.js` `cfgModes` | `auto: ""` hiba, de `auto: [""]` hibátlanul elfogadva (az üres állapotra illeszkedik); listában a rossz elem csendben kimarad (`[1, {}, "x"]` → `["1", "x"]`). Ez a meglévő `cfgStateList` viselkedése, kárt nem okoz. | Ha javítás készül: listában az üres szöveg és a rossz elem is `bad_value`. |
| M-6 | ℹ️ | `src/symbols/kit.js` | Az új blokk a „Presentation attributes do not reliably accept var(): move every colour…” komment és a hozzá tartozó `paint()` közé került, így a komment most a jelkockát írja le tévesen. | A `MODE_FILL` / `modeGlyphs` blokkot a komment elé tenni. |
| M-7 | ℹ️ | jelrajzok, `src/render/styles.js` | A „?” két dolgot jelent: nagy „?” jel = ismeretlen üzemmód; kis „?” jelvény + szaggatott keret = nem elérhető. A két eset a kereten és a jelvényen megkülönböztethető, és az ismeretlen szürke közel esik a `manual_off` szürkéhez (a jel különbözik). Nem hiba, de érdemes a súgóban egy mondatban leírni. | – |
| M-8 | ℹ️ | `src/editor/props.js` `edModesBox` | Új kockánál a szerkesztő mind az öt mezőt kitölti a kulcsnévvel; „kihagyni” egy üzemmódot csak a mező törlésével lehet (a súgószöveg ezt mondja). Ha mind az ötöt törlik, `modes: {}` marad, és a kocka mindig „?”-et mutat. | Esetleg: üres leképezésnél figyelmeztetés a panelen. |

### A tulajdonosi döntéshez („védett” lila)
Az ellenőrző véleménye, nem hiba: a lila megfelelő. A „védett” a védelem miatti tiltást jelzi, nem hibát; a hibaszín a riasztásé (`fault`), amely a kockát úgyis pirosra színezi, és a pajzs jel megmarad (a próbában a „védett + riasztás” eset jól megkülönböztethető). A fehér jel kontrasztja a lilán 5,7:1.

## Az ellenőrző saját javításai
- nincs (csak ez a jelentés és a WORKLOG-bejegyzés). A saját próbák a tárolón kívül futottak.

## Ami nem volt ellenőrizhető
- Valódi Home Assistant példány (a próbák a böngészős álhass-objektummal futottak).
- Valódi Tessera kijelző és a kísérő plugin `ct` rajzának viselkedése a `mode_tile` entitásával (M-4).
- A kijelzőre küldés teljes útja az integráción át (csak a `displayCompile` / `displayRender` képét néztem).
- 768 px-es szélesség külön, a jelkockával.
