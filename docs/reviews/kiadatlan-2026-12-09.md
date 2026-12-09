# Ellenőrzés: kiadatlan (M5 utómunka – Tessera javítások, PR #28: #22–#27)

- Dátum: 2026-12-09
- Ellenőrző: Claude Opus 5.5 (Anthropic), független munkamenet. Ez a munkamenet nem dolgozott az ellenőrzött változtatáson.
- Vizsgált ág / commit: `m5-tessera-javitasok` @ `2765825` (összevetve: `origin/main` @ `f6ee6a8`)
- Eredmény: **elfogadva megjegyzésekkel** (nincs ❌; három P2 és öt P3 megjegyzés; a P2-ket beolvasztás előtt javasolt rendezni)

Súlyosság: P1 = blokkoló (❌), P2 = jelentős, beolvasztás előtt javítandó (⚠️), P3 = apró, később is javítható (⚠️).

## Lefuttatott ellenőrzések
- `python tools/build.py`: `dist/ha-hvac-drawer.js` (v1.2.1, 475 755 B) újraépítve, a munkakönyvtár utána tiszta (a dist naprakész).
- `python tools/check.py`: minden szabály OK (e-mail/link, JS-biztonság, hacs.json, verzió, dist, `node --check`, MI-jelölés, commit-higiénia).
- `python tools/test.py`: 142 egységteszt (142 pass, 0 fail), 666 böngészős ellenőrzés, 0 hiba.
- `git log origin/main..HEAD` szerző/üzenet szűrő (AGENTS.md 4. lépés): üres eredmény.
- Kézi vizsgálat: a teljes `git diff origin/main...HEAD` (sorvég-különbség nélkül is), `gh issue view 22..27`, `gh pr view 28`; node-os próbák az `edExportTessera`/`edParseTessera`/`tesseraPreviewModel` függvényekkel (az issue-k reprodukciós esetei, hibás bemenetek, `__proto__` méretkulcs, 500 cső + 300 szimbólum: 6 ms, ritkítással befér); a `TESSERA.md` példájának kézi dekódolása; `grep` `innerHTML`/`fetch`/`eval` után.

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1 | ✅ | Mind a 4 commit szerzője és commitolója a noreply cím. Új fájlban nincs e-mail cím. |
| A2 | ✅ | Nincs chat-link, token, IP, gépnév. A tesztvektorok és példák kitalált entitásokat használnak (`switch.kazan_kor1_szivattyu`, `sensor.puffer_felso_homerseklet`, `binary_sensor.kazan_hiba`). |
| A3 | ✅ | Magyar üzenetek, mindegyik végén egyetlen `AI-generated: Claude (Anthropic)` sor, társszerzői sor nincs. |
| A4 | ✅ | README MI-jelölése változatlan; a `check.py` „AI notice” szabálya zöld. A README új Tessera-állapota („kísérleti”, eszközön nem próbált) igaz. |
| A5 | ✅ | MIT, új harmadik fél kódja nincs. A Tessera (AGPL) kódjából nincs másolás, csak a nyilvános korlátokra hivatkozik. |
| A6 | ✅ | Nincs gyártói logó; a nem hivatalos nyilatkozat a `TESSERA.md`-ben megmaradt. |
| B1 | ✅ | Új hálózati kérés nincs. A `studio.js` `http://www.w3.org/2000/svg` szövege csak névtér-azonosító (`createElementNS`), nem kérés. |
| B2 | ✅ | Nincs `eval`, `new Function`, szöveges `setTimeout`, `document.write`. |
| B3 | ✅ | Az előnézet SVG-je kizárólag `createElementNS` + `setAttribute` + `textContent` (`studio.js` `svgEl`); a felirat szövege (entitásnév, mértékegység) `textContent`-tel kerül be. A dist-ben továbbra is csak a két ismert, statikus szimbólumrajz-`innerHTML` van. |
| B4 | ➖ | Az `url` művelet kezelése nem változott. |
| B5 | ✅ | A változás biztonsági szempontból javít: a kijelzőn csak kifejezett `tap_action: toggle` lesz kapcsolás (#22), a `confirmation` elvesztése figyelmeztetést ad. A szerkesztő/előnézet szolgáltatást nem hív. |
| B6 | ✅ | `edParseTessera`: nem szöveges darab, túl hosszú darab, túl sok darab, `__proto__`/ismeretlen verzió, rossz arány, hibás rekordok mind hibakóddal térnek vissza, kivétel nélkül (27 hibavektor + saját próbák). `tesseraPreviewSizePx("constructor")` a 2×2 alapértékre esik vissza. Nagy konfiguráció (500 cső, 300 szimbólum) 6 ms alatt, ritkítva befér. |
| B7 | ➖ | SVG-import nem változott. |
| C1 | ⚠️ | #22, #23, #24, #26 teljesül (a reprodukciós esetekkel ellenőrizve: `a`/`b` → `n`, `c` → `t` + `confirmation_dropped`, `d` szenzor → `n` + `unsupported_action`; attribútumos felirat kimarad és rekeszt sem foglal; a hat figyelmeztetés megjelenik, alapértelmezett konfigurációnál egyik sem). #25: a formátum, darabolás, képarány, `title` elhagyása, közös vektorok és a `v1` exportjának megszüntetése kész, de az elfogadási feltétel („a kijelzőn megjelenik”) nem teljesülhetett. #27: a kimaradt elemek csak darabszámmal látszanak, kiemelés nincs. Lásd H2. |
| C2 | ✅ | Az előnézet csak a Tessera nézetben, export és méretváltás után rajzolódik újra; a kártya frissítési útvonala nem változott (a teljesítményteszt zöld). |
| C3 | ➖ | A kártya kattintáskezelése nem változott. |
| C4 | ✅ | Hibás/túl nagy sémánál az előnézet hibaszöveget mutat (`ed.tessera.preview_error`), nem omlik össze. |
| C5 | ✅ | `alarm_unavailable` a `v2`-ben átkerül (`u` jelző szimbólumon és harangon); az `alarm_when` figyelmeztetést ad. |
| C6 | ✅ | Visszafelé kompatibilitás: az `edParseTessera()` a `v1` szöveget továbbra is értelmezi (saját próba és egységteszt); a kártya `schema: 1` konfigurációja nem változott. |
| D1 | ➖ | Szimbólumrajz nem változott. |
| D2 | ✅ | A kapcsolható domainek köre (`switch`, `fan`, `input_boolean`, `valve`; `climate` szándékosan nem) indokolt és dokumentált. |
| D3 | ✅ | Az új HU szövegek pontosak, egységesek (szelepállás, kézi üzem, riasztási feltétel). |
| E1 | ✅ | Böngészős teszt 390 és 1366 px-en; az előnézet SVG `max-width: 100%`. 768 px-en a Tessera nézetet a teszt nem futtatja (P3 alatt nem soroltam, a meglévő 768 px-es szerkesztőteszt zöld). |
| E2 | ✅ | Az előnézet HA témaváltozókat használ tartalékkal; a teszt világos (1366/HU) és sötét (390/EN) témában is ellenőrzi, a cső vonala témázott. |
| E3 | ✅ | Az érinthető szimbólum szaggatott kerettel (alak) is jelölt, nem csak színnel. |
| E4 | ✅ | A méretválasztó címkézett `select`; az SVG `role="img"` + `aria-label`. |
| E5 | ➖ | Az előnézetben nincs animáció. |
| E6 | ✅ | Az új figyelmeztetések megmondják, mi maradt ki és miért; az `over_budget` a darabszámot is mutatja. |
| F1 | ✅ | `hacs.json` nem változott, érvényes. |
| F2 | ➖ | A CI-t (HACS validáció) nem futtattam; a PR nem érinti a HACS-fájlokat. |
| F3 | ✅ | Verzió nem változott (1.2.1); a CHANGELOG `[Kiadatlan]` szakaszba ír. |
| F4 | ✅ | A dist naprakész (`check.py`, újraépítés után tiszta munkakönyvtár). |
| F5 | ➖ | A telepítési leírás nem változott. |
| G1 | ✅ | Három WORKLOG-bejegyzés: mi készült, döntések, a pluginnak teendők, nyitott kérdések (Screen Manager listaalak, eszközös próba). |
| G2 | ✅ | A ROADMAP nem változott; az M5 „Próba valós kijelzőn” pont helyesen nyitott. A 105. sor `hvac-tessera-v1` említése történeti, elfogadható. |
| G3 | ⚠️ | A `docs/CONFIG.md` még a `v1`-et írja le (H3). A `TESSERA.md` nyelvtana, hibakódjai és példája egyezik az exportálóval, az értelmezővel és a `tessera-v2-vectors.json`-nal (a példát kézzel dekódoltam: `Spu10201` → (36, 72), 90°; `L2s5k2` → (100, 200), `e3`). Egy apró eltérés: H4. |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| H1 | P2 | `docs/WORKLOG.md`, `src/i18n.js`, `CHANGELOG.md`, `docs/TESSERA.md` (teljes fájl CRLF), `src/editor/tessera.js` (vegyes: 869 CRLF / 954 sor) | A PR LF sorvégű fájlokat CRLF-re (a `tessera.js`-t vegyesre) írt át. Emiatt a diff ezekben a fájlokban teljes cserének látszik (pl. WORKLOG +1298/−1250 a valós +48 helyett), a `git blame` és a későbbi összefésülés elromlik. A `.gitattributes` hiányzik, `core.autocrlf=false`. A dist LF, így a működést nem érinti. | Az öt fájlt LF-re visszaalakítani (pl. `dos2unix` vagy szerkesztő), és egy `.gitattributes` (`* text=auto eol=lf`) hozzáadása, hogy ne ismétlődjön. |
| H2 | P2 | PR #28 leírása (`Closes #25`, `Closes #27`) | A beolvasztás automatikusan lezárná a #25-öt, pedig az elfogadási feltétele („a kijelzőn megjelenik”) eszköz és `v2`-képes plugin nélkül nem teljesülhetett (a README is „kísérleti”-nek írja). A #27 „kimaradt elemek kiemelése” feladata csak darabszámként készült el (a WORKLOG ezt nyíltan írja). | `Closes #25` → `Refs #25` (vagy a feltétel kifejezett átírása a tulajdonossal); a #27-nél vagy `Refs`, vagy a tulajdonos fogadja el a darabszámos megoldást, és a maradék (rajzon kiemelés) kerüljön új issue-ba. |
| H3 | P2 | `docs/CONFIG.md:666` (HU) és `:686` (EN) | A szerkesztő Import/Export leírása még „Tessera (kompakt séma) … `hvac-tessera-v1`, 1280 B bájtkorlát-mérővel” – a kód már csak `v2`-t exportál, darabolva. REVIEW G3 szerint a CONFIG.md-nek egyeznie kell a kóddal. | Mindkét helyen `hvac-tessera-v2`, ≤ 64 karakteres darabok (soronként), élő előnézet említése. |
| H4 | P3 | `docs/TESSERA.md:65` ↔ `src/editor/tessera.js:855` | A doksi szerint az egyetlen szövegként kapott `schema` „egyetlen darab” (tehát 64 karakter felett `chunk_too_long` kellene), az `edParseTessera()` viszont a szöveget összefűzött sémának veszi (1024 karakterig). A C++ oldal a doksi és a JS közül bármelyiket követheti. Üres darab (`""`) a listában a doksi szerint (1–64 karakter) hibás, a JS elfogadja. | Egyeztetni: vagy a doksi mondja, hogy a szöveg az összefűzött séma (JS referencia-viselkedés), vagy a JS darabként ellenőrizze; egy-egy vektor a `parse_errors`-ba. |
| H5 | P3 | `CHANGELOG.md:19` | Ugyanabban a `[Kiadatlan]` szakaszban a #24 sor az `alarm_unavailable_omitted`-et új figyelmeztetésként sorolja, a 11. sor szerint megszűnt. | A 19. sorból törölni az `alarm_unavailable_omitted`-et (vagy jelezni, hogy a `v2` megszüntette). |
| H6 | P3 | `docs/ARCHITECTURE.md` döntésnapló (252. sor körül) | A formátumváltás (`v1` → `v2`, darabolás, base36, képarány) döntés, de a döntési táblában nincs sora; csak a WORKLOG-ban szerepel. | Új sor a döntésnaplóba (2026-12-09, `hvac-tessera-v2`, indok: 64 karakteres szövegopció, képarány). |
| H7 | P3 | `src/editor/tessera.js:353` | Entitás nélküli, riasztós szimbólumnál az exportáló `,,n,<idx>` alakot ír; az üres `act` (`,,,<idx>`) is érvényes és 1 karakterrel rövidebb. Nem hiba, csak bájt. | Entitás nélkül az `act` mező legyen üres (`""`); a vektorok újragenerálása. |
| H8 | P3 | `docs/TESSERA.md` 4.1–4.2 | A 64 karakteres korlátot a terv kódpontban érti; ha a Tessera valójában bájtot számol, a `°` (2 B) tartalmú darabok túllépnek. A WORKLOG ezt nem említi a plugin oldali nyitott kérdések között. | A Screen Manager-ellenőrzés (WORKLOG „Nyitva maradt”) mellé felvenni: karakter vagy bájt a 64-es korlát. |

## Az ellenőrző saját javításai
- nincs (csak ez a jelentés került commitba)

## Ami nem volt ellenőrizhető
- Valós Tessera kijelző és a `v2`-t értelmező C++ plugin (tessera-hvac-drawer#2–#4): a darabolt `schema` lista tényleges JSON-alakja, a 64-es korlát mértékegysége, a valós csempe- és szimbólumméret.
- Valós HA példány; a HACS validáló CI-t nem futtattam helyben.
