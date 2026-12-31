# Ellenőrzés: kiadatlan (PR #91 – szerkesztő adatvesztése és azonosítói, #80 és #86)

- Dátum: 2026-12-31
- Ellenőrző: Claude Opus 5.6 (Anthropic), független munkamenet
- Vizsgált ág / commit: `fix-80-86-szerkeszto` @ `4844e20`
- Eredmény: **elfogadva** (két kisebb megjegyzéssel)

## Lefuttatott ellenőrzések

- `python3 tools/build.py`: a `dist/` újraépítés után változatlan
- `python3 tools/check.py`: minden szabály rendben
- `python3 tools/test.py --unit-only`: 248/248
- Az új egységtesztek a `main` forrásán: mind a 4 bukik, a fájl többi 27 tesztje átmegy
- Böngészős tesztcsomag: helyben nem futott (nincs Playwright), a CI-ben zöld: 1184 ellenőrzés, 0 hiba
- Az új böngészős teszt lépései helyben, fej nélküli Chromiumban, a két `dist/` fájllal: a 7311 karakteres SVG a `main`-en 5000-re csonkul, az ágon változatlan
- Saját próba a két változaton azonos bemenettel: tiltott kulcsok, rosszindulatú SVG, mély és óriási import, azonosítók

## Issue-k

| Issue | Eredmény | Megjegyzés |
|---|---|---|
| #80 | ✅ | Szerkesztés, mentés, YAML- és JSON-export, import után is változatlan az SVG, a pontosan 32 768 bájtos is. 32 769 bájtnál a szöveg megmarad, a hiba `bad_svg` / `too_big`. A 200 kulcs és az 1000 listaelem feletti rész sem vész el. |
| #86 | ✅ | Az `edPrepare` az issue bemenetére és vegyes listákra (nem objektum, hibás vagy ismétlődő azonosító, csövek) ugyanazt adja, mint a kártya. |

## Biztonság (külön vizsgálva)

| Kérdés | Eredmény | Megjegyzés |
|---|---|---|
| Tiltott kulcsok | ✅ | `__proto__`, `constructor`, `prototype` JSON- és YAML-importnál is kimarad, a két változat kimenete azonos. |
| SVG-tisztítás | ✅ | A `src/symbols/custom.js` nem változott, a 32 KB, 400 csomópont és 12 szint korlát él. `script`, `foreignObject`, `on*`, `style`, `href` továbbra is kiesik. |
| Import mérete | ✅ | Az 512 KB, valamint YAML-nál a 200 000 csomópont és 40 szint korlát változatlan. A másolás mélysége továbbra is legfeljebb 16 szint (YAML-exportnál 32). |
| Kártya | ✅ | A kártya saját másolásai a korlátos `safeClone`-t használják, az elem- és pontkorlát (500) él. A migráció másolata korlátlan lett, de bejegyzett migráció most nincs, és utána ugyanaz a normalizálás fut. |
| Stúdió óriási bemenettel | ⚠️ | Megnyitás és mentés 30 000 szimbólummal is gyors. Kijelölésnél lásd az 1. megjegyzést. |

## Ellenőrzőlista

| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A | ✅ | Szerző, commit üzenet, MI-jelölés, linkek rendben. |
| B | ⚠️ | Lásd a fenti táblát. |
| C | ✅ | Lásd az issue-táblát. |
| D, E | ➖ | Nincs rajzi vagy megjelenésbeli változás. |
| F | ✅ | `dist/` naprakész, nincs verzióemelés, a HACS validáció zöld. |
| G | ✅ | CHANGELOG, WORKLOG, `CONFIG.md` egyezik a kóddal; a `DISPLAY.md` és a közös tesztvektorok változatlanok. |

## Talált hibák

| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|
| 1 | kisebb | `src/editor/model.js` (`edBounds`, `edFind` hívói) | Az eddigi 1000-es vágás a stúdiót is védte. Szándékosan óriási rajznál most 170 000 pontú cső kijelölése `RangeError`-t ad, 30 000 szimbólum együttes másolása vagy mozgatása kb. 6–7 s. Csak felhasználói műveletre jön elő, a kártyát, a megnyitást és a mentést nem érinti; a kártya eleve 500 elemet és pontot rajzol. | Az `edBounds` ciklussal számoljon a `Math.min(...xs)` helyett; a tömeges műveletek azonosító szerinti táblából keressenek. |
| 2 | kisebb | `src/editor/yaml.js` | Sok nagy SVG-nél az export meghaladhatja az 512 KB-ot, ezt az import `import_too_big` hibával elutasítja. Eddig csonkítva ment át, a mostani hibajelzés a jobb. | Exportnál figyelmeztetés, ha a szöveg nem importálható vissza. |

Egyik sem akadálya a beolvasztásnak.

## Az ellenőrző saját javításai

- nincs

## Ami nem volt ellenőrizhető

- Élő Home Assistant: a dashboard mentése nagy SVG-vel.
