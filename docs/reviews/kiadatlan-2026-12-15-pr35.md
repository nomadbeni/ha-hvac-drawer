# Ellenőrzés: kiadatlan (sablon-sémák, nagy testű szimbólumok állapotjelzése, galériaképek optimalizálása, PR #35)

- Dátum: 2026-12-15
- Ellenőrző: Gemini 4 Carbon (Google), független munkamenet. Ez a munkamenet nem dolgozott az ellenőrzött változtatáson.
- Vizsgált ág / commit: `feat-templates-status-opt` @ `c05d7ac` (összevetve: `origin/main` @ `0d9f215`)
- Eredmény: **elfogadva megjegyzésekkel** (nincs ❌ / P1, nincs P2; 5 db apró P3 észrevétel — beolvasztható)

Súlyosság: P1 = blokkoló (❌), P2 = jelentős, beolvasztás előtt javítandó (⚠️), P3 = apró, később is javítható (⚠️).

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`: OK (`dist` naprakész, `v1.4.1`).
- `python3 tools/check.py`: minden szabály OK (e-mail/link, JS biztonság, `hacs.json`, verzióegyezés, `dist` naprakész, `node --check`, MI-jelölés, commit-higiénia).
- `python3 tools/test.py`: **148 egységteszt**, **720 böngészős ellenőrzés**, 0 hiba (teljesítményteszt 142 elemmel, 4× CPU lassítással: `init=127.4ms`, `tick_mean=0.59ms`, `p95=1.70ms`).
- Commit szerző/üzenet szűrő (`AGENTS.md` 4. lépés): üres (tiszta).
- CI (GitHub Actions PR #35): mindhárom ellenőrzés (`HACS`, `Build, szabályok, egységtesztek`, `Böngészős tesztek (Playwright)`) zöld.
- Kézi és szkriptes ellenőrzés:
  - Teljes `git diff origin/main...HEAD` áttekintése (20 fájl).
  - Mind a 91 szimbólum SVG kimenetének szigorú XML-érvényessége (`xml.etree.ElementTree`) mindhárom stílusban (`flat`, `modern`, `illustrated`, alap- és `position: 50` paraméterrel): 0 hiba, 0 `url()` / `id=`, minden `var(--hd-*)` változó definiált a `src/render/styles.js`-ben.
  - A 3 új sablon (`boiler_loop`, `heat_pump_loop`, `ahu_basic`) port–csővég csatlakozásának, csőderékszögűségének és Tessera kompakt exportjának ellenőrzése (`430 B`, `569 B`, `636 B` ≤ `1280 B`, mindhárom `fits: true`).
  - Mindhárom sablon élő böngészős renderelése és szemrevételezése (`flat`, `modern`, `illustrated` stílusban, aktív álhass-állapotokkal), valamint a rajzszerkesztő eszköztárának túlcsordulás-ellenőrzése 390, 768 és 1366 px szélességen (`scrollWidth === clientWidth`).
  - A 6 db 256 színű palettás PNG galériakép (`docs/img/symbols/gallery-*.png`, összesen `4,16 MB`) kivágásainak szemrevételezése világos és sötét témában: az új `statusBar`, `statusRing` és `ledBar` elemek tiszták, kvantálási sávosodás nem látszik.

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A6 | ✅ | Noreply szerző, magyar commit üzenetek egyetlen `AI-generated: Gemini (Google)` sorral; kizárólag kitalált entitásnevek a sablonokban; MIT licenc és MI-jelölés érintetlen. |
| B1–B7 | ✅ | Nincs hálózati kérés, `eval` vagy új `innerHTML`; a sablonválasztó `edNode` / `textContent` DOM-építést, az `edApplyTemplate()` pedig `__proto__`-biztos `safeClone`-t használ; szerkesztés közben nincs szolgáltatáshívás. |
| C1–C6 | ⚠️ | A sablonválasztó, a `Ctrl+Z` visszavonás, az `options` és `custom_symbols` megőrzése, valamint a szimbólumok állapotfrissítése működik; apró séma-mezőnév elírás (`bold: true` a `weight: "bold"` helyett, H1) és ismeretlen felső szintű kártyakulcsok eldobása (H2). |
| D1–D3 | ⚠️ | A `boiler_loop` és `heat_pump_loop` hidraulikai kapcsolása és jelölése szakszerű, az új állapotjelzők (`statusBar`, `statusRing`, `ledBar`) jól olvashatók és nem változtatnak méretet/portot; az `ahu_basic` sablonban kisebb keret-átfedés és szűrő–ventilátor sorrendi észrevétel (H3). |
| E1–E6 | ✅ | 390, 768 és 1366 px-en sincs vízszintes görgetés; világos és sötét témában jó kontraszt; `aria-label`, `:focus-visible`, fókuszvisszaadás és állapotjelzés (nem csak színnel) rendben. |
| F1–F5 | ⚠️ | `hacs.json`, verziószám (`1.4.1`), `dist/` és CI zöld; a `test/browser_test.py` `_opt_png()` segédfüggvényéhez a `.venv`-ben nincs telepítve a `Pillow` (H4). |
| G1–G3 | ⚠️ | `CHANGELOG.md`, `ROADMAP.md` (`[~]`) és `docs/WORKLOG.md` pontos (148 egységteszt, 720 böngészős ellenőrzés); a „Sablonok…” vezérlő még nem szerepel a felhasználói leírásokban (`CONFIG.md`, `GUIDE.md`, beépített súgó — H5). |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | P3 | `src/editor/model.js:695, 735, 781` | Mindhárom sablon `t_title` szövegeleme `bold: true` kulcsot ad meg, míg a `schema: 1` konfiguráció (`docs/CONFIG.md` 7. pont, `src/config.js:486`, `src/render/svg.js:161`, `src/editor/props.js:447`) a `weight: "bold"` mezőt ismeri. A `bold: true` ismeretlen kulcsként figyelmen kívül marad (normál vastagságú szöveg, a tulajdonságpanel „Félkövér” jelölője üres). Emellett a kártyaszintű `title` és a vásznon lévő `t_title` egyszerre megismétli ugyanazt a címet egymás alatt. | Cseréld `weight: "bold"`-ra (vagy hagyd el a vásznon lévő `t_title` elemet, mivel a `title` fejléc már kiírja). |
| 2 | P3 | `src/editor/model.js:791-805` (`edApplyTemplate`) | Az `edApplyTemplate()` üres objektumból építkezik, és csak a `type`, `schema`, `options`, `custom_symbols` kulcsokat másolja át, így eldobja a Home Assistant Lovelace (pl. Sections nézet) által a kártya gyökerébe írt ismeretlen kulcsokat (`grid_options`, `layout_options`, `visibility`). | Klónozd a teljes `src` objektumot (`safeClone`), töröld belőle a rajzmezőket (`title`, `canvas`, `symbols`, `pipes`, `labels`, `texts`, `bells`), majd másold rá a sablon mezőit. |
| 3 | P3 | `src/editor/model.js:741-787` (`ahu_basic`) | A `Légkezelő` sablonban az `ahu_frame` (`y: 215, scale: 3.4`) felső szaggatott vonala átmetszi a `t_ext` érzékelő fejét (`y: 85`), bal oldalon a `"Kidobott levegő"` felirat beleér a bal keretvonalba, alul pedig a `dmp_exh` zsalu `100%` állássávja ráül az alsó keretvonalra. Gépészetileg az elszívott ágon a ventilátor (`fan_ext`, `x: 650`) a szűrő (`flt_ext`, `x: 480`) elé került (szűretlen helyiséglevegő oldalon). | Kissé magasabb/szélesebb vászonnal vagy `t_ext` lejjebb hozásával elkerülhető a keretmetszés; az elszívó szűrőt érdemes a ventilátor (és a hővisszanyerő) elé tenni. |
| 4 | P3 | `test/browser_test.py:36-44` (`_opt_png`) | A `tools/test.py` a Playwrightot tartalmazó `.venv/bin/python` értelmezővel indítja a `browser_test.py`-t; ebben a `.venv`-ben nincs telepítve a `Pillow` (`PIL`), így az `_opt_png()` `except Exception: pass` ága csendben kihagyja a palettás tömörítést egy jövőbeli `python3 tools/test.py --update-screenshots` futtatásnál. | Telepítsd a `Pillow`-t a `.venv`-be, vagy `ImportError` esetén hívj át a rendszerszintű `python3`-ra / írj ki rövid figyelmeztetést. |
| 5 | P3 | `docs/CONFIG.md` (16. pont), `docs/GUIDE.md` | Az eszköztár új „Sablonok…” (`Templates…`) választója még nincs megemlítve a szerkesztő dokumentációjában és beépített súgójában. | Egy rövid mondattal egészítsd ki a szerkesztő leírását a következő dokumentációs körben. |

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Valós Home Assistant példány, falitablet és fizikai Tessera ESP32 kijelző.
