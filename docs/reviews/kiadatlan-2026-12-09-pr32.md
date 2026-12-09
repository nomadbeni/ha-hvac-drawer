# Ellenőrzés: kiadatlan (vízteres kandalló és vízcsap szimbólum, PR #32)

- Dátum: 2026-12-09
- Ellenőrző: Gemini 4 Neon (Google), független munkamenet. Ez a munkamenet nem dolgozott az ellenőrzött változtatáson.
- Vizsgált ág / commit: `feat-fireplace-tap` @ `b4103d9` (összevetve: `origin/main`)
- Eredmény: **elfogadva megjegyzésekkel** (nincs ❌ / P1, nincs P2; 2 db apró P3 észrevétel — beolvasztható)

Súlyosság: P1 = blokkoló (❌), P2 = jelentős, beolvasztás előtt javítandó (⚠️), P3 = apró, később is javítható (⚠️).

## Lefuttatott ellenőrzések

- `python3 tools/build.py --check`: OK (`dist` naprakész, `v1.3.1`).
- `python3 tools/check.py`: minden szabály OK (e-mail/link, JS biztonság, `hacs.json`, verzióegyezés, `dist` naprakész, `node --check`, MI-jelölés, commit-higiénia).
- `python3 tools/test.py`: **147 egységteszt**, **708 böngészős ellenőrzés**, 0 hiba (az új `fireplace_water` és `water_tap` típusokra fut a mindhárom stílus biztonsági tesztje, az illusztrált port–csonk teszt, a Tessera-leképezés és a galériatesztek is).
- Commit szerző/üzenet szűrő (`AGENTS.md` 4. lépés): üres (tiszta).
- CI (GitHub Actions PR #32): 6/6 ellenőrzés zöld.
- Kézi és szkriptes ellenőrzés:
  - Teljes `git diff origin/main...HEAD` áttekintése.
  - `fireplace_water` és `water_tap` SVG kimeneteinek szigorú XML-érvényessége (`xml.etree.ElementTree`) mindhárom stílusban (`flat`, `modern`, `illustrated`): 0 hiba.
  - Minden hivatkozott CSS-változó (`var(--hd-*)`) ellenőrzése `src/render/styles.js` ellen: 0 hiányzó változó.
  - Méretek és csatlakozási pontok ellenőrzése mindhárom stílusban:
    - `fireplace_water` (`80 × 100`, `flow: [40, -10, "e"]`, `return: [40, 10, "e"]`): mindhárom stílusban pontosan a portokon végződnek a csonkok/karimák, a rajz a kereten belül marad.
    - `water_tap` (`30 × 30`, `in: [15, 0, "e"]`): mindhárom stílusban pontosan a porton végződik a csonk/karima, a rajz a kereten belül marad.

## Ellenőrzőlista (érintett pontok)

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1–A6 | ✅ | Noreply szerző, magyar commit üzenet, egyetlen `AI-generated: Claude (Anthropic)` sor; saját rajz, nincs külső kép vagy kód. |
| B1–B3 | ✅ | Csak statikus SVG, CSS-változók, nincs `url()`, `id=`, `fetch`, `eval` vagy beégetett szín. |
| C1–C6 | ✅ | 91 beépített típus regisztrálva; HU/EN szótár, szerkesztőpaletta (`heat_source`, `pump_valve`), Tessera-kategória (`bo`, `v2`) és visszafelé kompatibilitás rendben. |
| D1–D3 | ✅ | Mindkét szimbólum felismerhető, a csatlakozási pontok pontosak, az `--hd-act` állapotszín (láng, illetve csaptest/fogantyú/csepp) működik. |
| E1–E6 | ⚠️ | Világos/sötét galérián nincs túlcsordulás vagy konzolhiba; apró sötét téma kontraszt-észrevétel a `water_tap` fogantyújára (H1). |
| F1–F5 | ✅ | `hacs.json` érvényes, `dist/` naprakész, CI 6/6 zöld. |
| G1–G3 | ⚠️ | `SYMBOLS.md`, `CONFIG.md`, `TESSERA.md`, `GUIDE.md`, `CHANGELOG.md`, `ROADMAP.md` (`[~]` / PR #31 `[x]`) és `WORKLOG.md` frissítve; apró számláló-elírás a WORKLOG-ban (H2). |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | P3 | `src/symbols/library4.js:359`, `src/symbols/modern.js:1249` (`water_tap`) | A `flat` és `modern` rajzban a szabadon álló csapfogantyú (`M15 15V7M10 6.5H20` / `M0 -4V-9M-5 -9.5H5`) `stroke="${LN}"` (`#3b4550`) színnel készül, amely sötét kártyaháttéren (`#1c1c1c`) alacsony kontrasztú (az `illustrated.js` ezt `--hd-stub` szárral és kitöltött fogantyúval már megoldotta). | Később a fogantyú szárára `STUB` (`--hd-stub`) vagy kitöltött fogantyú használható a jobb sötét-téma láthatóságért. |
| 2 | P3 | `docs/WORKLOG.md:768` (és PR #32 leírás) | „148 egységteszt” szerepel, míg a `python3 tools/test.py` valójában 147 egységtesztet futtat (147 pass, 0 fail). | Igény szerint javítható 147-re. |

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Valós Home Assistant példány és falitablet.
