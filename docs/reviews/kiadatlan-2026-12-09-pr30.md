# Ellenőrzés: kiadatlan (egyedi Tessera-sémadarabok, `duplicate_chunk`, PR #30)

- Dátum: 2026-12-09
- Ellenőrző: Claude Opus 5.5 (Anthropic), független munkamenet. Ez a munkamenet nem dolgozott az ellenőrzött változtatáson.
- Vizsgált ág / commit: `fix-tessera-unique-chunks` @ `e7bb46b` (összevetve: `origin/main`)
- Eredmény: **elfogadva megjegyzésekkel** (nincs ❌, nincs P2; két P3)

Súlyosság: P1 = blokkoló (❌), P2 = jelentős, beolvasztás előtt javítandó (⚠️), P3 = apró, később is javítható (⚠️).

## Lefuttatott ellenőrzések
- `python tools/check.py`: minden szabály OK (dist naprakész, `node --check`, MI-jelölés, commit-higiénia).
- `python tools/test.py`: egységtesztek sikeresek, 682 böngészős ellenőrzés, 0 hiba.
- Commit szerző/üzenet szűrő (AGENTS.md 4. lépés): üres.
- Kézi vizsgálat: `git diff origin/main...HEAD`.
- Saját node-szkript (a tárolón kívül): 20 000 véletlen, ismétlődő mintájú szöveg (`;`, `a`, `°`, `😀`, `P`; 1–1100 kódpont) a `tesseraChunk()`-ra: az összefűzés mindig az eredeti, minden darab 1–64 kódpont, surrogate pár nem vágódik, és ≤ 16 darabnál soha nincs ismétlődés.
- Vektorfájl: csak hozzáadás (0 törölt sor); bájtra azonos a `tessera-hvac-drawer` `v2-olvaso` ágának `tests/fixtures/tessera-v2-vectors.json` fájljával.

## Ellenőrzőlista (érintett pontok)
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A3 | ✅ | Noreply szerző, magyar üzenet, egyetlen MI-jelölő sor. |
| B1–B3 | ✅ | Nincs új hálózati kérés, `eval`, `innerHTML`. |
| Darabolás | ✅ | `Array.from` kódpontonként vág; a rövidítés `n > 1`-nél áll meg, így a ciklus mindig előrehalad (`i += n ≥ 1`), véget ér. |
| Keret | ✅ | A 16 darab / 1280 B ellenőrzés a már egyedivé tett darabokon fut (`measure()`), a többletdarabot a ritkítás kezeli. |
| Összefűzött séma | ✅ | Változatlan; a meglévő export-vektorok változatlanul átmennek. |
| Értelmező | ✅ | `duplicate_chunk` csak lista bemenetnél; az egyetlen szöveg ugyanazzal a tartalommal érvényes marad. |
| Dokumentáció | ✅ | `TESSERA.md` 4.1 (kódpont, a Tessera forrásából igazolva) és 4.2 (egyediség, hibakód), CHANGELOG, WORKLOG. |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | P3 | `src/editor/tessera.js` 897–903 kontra plugin `hvac_schema.h` 250–259 | Hibasorrend: a JS elemenként egy menetben vizsgál (`bad_chunk` → `chunk_too_long` → `duplicate_chunk`), a C++ előbb minden elemre az első kettőt, csak utána az ismétlődést. `["a","a",""]`: JS `duplicate_chunk`, C++ `bad_chunk`. Tesseráról ilyen lista nem érkezhet, vektor nem fedi. | Az egyik oldalt igazítani, vagy a `TESSERA.md` 4.2 rögzítse a sorrendet. |
| 2 | P3 | `src/editor/tessera.js` 191–213 | A komment szerint „All chunks are distinct”, de az `n > 1` alsó korlát miatt nagyon hosszú, egyforma szövegnél (pl. 2100 × `;`: 84 darab, 64 különböző) ismétlődés marad. A 16 darabos keretben ez nem fordulhat elő (a k-adik darab legalább 64 − k ≥ 49 kódpont, és legfeljebb 15 korábbi darabbal ütközhet), és a kereten túli kimenetet az export `over_budget`-tel jelzi. | A kommentben jelezni, hogy a garancia a 16 darabos keretre vonatkozik. |

## Az ellenőrző saját javításai
- nincs

## Ami nem volt ellenőrizhető
- Valódi Tessera-kijelzőn a lista mentése és megjelenítése.
