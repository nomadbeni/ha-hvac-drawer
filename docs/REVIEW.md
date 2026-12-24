# Független ellenőrzés

Minden mérföldkő (kiadás) előtt egy olyan MI-ügynök ellenőrzi a munkát, amely **nem dolgozott rajta**. Az ellenőrző a dokumentumokból és a kódból dolgozik, a fejlesztő ügynök beszélgetését nem látja.

## Menete

1. Friss klón, a vizsgált PR ága. Olvasd el: `AGENTS.md`, `ROADMAP.md` (az adott mérföldkő), `docs/ARCHITECTURE.md`, a WORKLOG utolsó bejegyzései.
2. Futtasd le a kötelező ellenőrzéseket (`AGENTS.md`), és nézd meg magad is a kódot. A szkriptek zöld eredménye nem elég.
3. Menj végig az alábbi listán. Minden pontnál: ✅ rendben / ⚠️ kisebb hiba / ❌ blokkoló hiba / ➖ nem vonatkozik, és röviden, hol néztél utána.
4. Írd meg a jelentést: `docs/reviews/<verzió>-<ÉÉÉÉ-HH-NN>.md` (sablon lent).
5. Eredmény: **elfogadva**, **elfogadva megjegyzésekkel** (csak ⚠️ van) vagy **visszaküldve** (van ❌).
6. A jelentést commitold a PR ágára, magyar üzenettel, MI-jelölő sorral, és írj a PR-be egy rövid összefoglalót.

Az ellenőrző nem javít csendben. Apró, egyértelmű javítást (elírás, hiányzó escape) külön commitban tehet, és felsorolja a jelentésben. Minden mást a fejlesztő ügynök javít.

## Ellenőrzőlista

### A. Személyes adat, MI-jelölés, licenc
- [ ] Nincs e-mail cím a fájlokban és a git előzményben (kivéve a noreply címet)
- [ ] Nincs chat-/munkamenet-link, token, belső IP, gépnév, valós entitásnév vagy épület/ügyfél neve
- [ ] Commit üzenetek magyarok, egy MI-jelölő sorral, `Co-Authored-By` nélkül
- [ ] MI-jelölés a README-ben (HU, EN) és a `dist/` fejlécében (a kártya felületén nem); a szöveg igaz (ellenőrzés megtörtént-e)
- [ ] MIT licenc; harmadik fél kódja nincs, vagy engedélyezett licenccel, mellékelve
- [ ] Nincs gyártói logó, termékkép, másolt szimbólumkönyvtár; nem hivatalos termék nyilatkozat megvan

### B. Biztonság
- [ ] Nincs `fetch`, XHR, WebSocket, `sendBeacon`, külső URL a `dist/` fájlban
- [ ] Nincs `eval`, `new Function`, szöveges `setTimeout`, `document.write`
- [ ] Konfigurációból és attribútumból jövő szöveg csak `textContent`-tel vagy escape-elve kerül a DOM-ba (keresd meg az összes `innerHTML`, `insertAdjacentHTML`, `outerHTML` helyet, és indokold mindet)
- [ ] `url` művelet nem enged `javascript:` sémát
- [ ] A kártya magától nem hív szolgáltatást; `confirmation` működik
- [ ] Rosszindulatú konfiguráció (óriási tömb, `__proto__` kulcs, hiányzó/rossz típusú mező, NaN koordináta) nem okoz összeomlást vagy lefagyást
- [ ] (M4) SVG import tisztítás: script, foreignObject, on*, külső href, `style` URL kiszűrve

### C. Működés
- [ ] A ROADMAP adott mérföldkövének minden `[x]` pontja tényleg kész és működik
- [ ] Állapotváltásra a megfelelő elem frissül, más nem rajzolódik újra feleslegesen
- [ ] Kattintás: toggle, more-info, call-service/perform-action, navigate a HA standard módon fut
- [ ] Nem elérhető entitás, hiányzó entitás, hibás konfiguráció kezelése
- [ ] Riasztás (M2-től): hibafeltételek, harang állapotai, lista, nyugtázás
- [ ] Régebbi sémájú konfiguráció betöltése (ha van migráció)

### D. Szakmai helyesség (gépészet)
- [ ] A szimbólumok felismerhetők, a gépészeti gyakorlatnak megfelelők (pl. szivattyú iránya, háromutú szelep kapui, előremenő/visszatérő színek)
- [ ] Az állapotok jelentése egyértelmű és következetes
- [ ] A szakszavak magyarul pontosak, egységesek (szótár)

### E. Megjelenés, használhatóság, akadálymentesség
- [ ] 390, 768 és 1366 px szélességen nincs vízszintes görgetés, az elemek arányosak
- [ ] Világos és sötét HA témában olvasható, megfelelő kontraszt
- [ ] Az állapot nem csak színnel jelzett
- [ ] Billentyűzettel kezelhető, látható fókusz, `aria-label`
- [ ] `prefers-reduced-motion` és az animáció kikapcsolása működik
- [ ] Hibaüzenetek érthetők, megmondják a teendőt

### F. HACS és kiadás
- [ ] `hacs.json` érvényes, a fájlnév egyezik
- [ ] HACS validáció zöld
- [ ] Verziószám egyezik (dist fejléc, CHANGELOG, kiadás címke)
- [ ] A `dist/` naprakész a `src/`-hez képest
- [ ] README telepítési leírás végigkövethető

### G. Dokumentáció és átadás
- [ ] WORKLOG bejegyzés megvan, a nyitott pontok és döntések egyértelműek
- [ ] ROADMAP jelölések igazak
- [ ] `docs/CONFIG.md` és a kód egyezik (minden mező dokumentált, nincs dokumentált, de nem létező mező)
- [ ] `docs/FEATURES.md` (és vizuális változásnál `docs/img/`) frissítve az új funkciókkal, szimbólumokkal és beállításokkal

## Jelentés sablon

```markdown
# Ellenőrzés: v<verzió> (<mérföldkő>)

- Dátum: ÉÉÉÉ-HH-NN
- Ellenőrző: <modell neve>, független munkamenet
- Vizsgált ág / commit: <ág> @ <rövid hash>
- Eredmény: elfogadva | elfogadva megjegyzésekkel | visszaküldve

## Lefuttatott ellenőrzések
- tools/build.py --check: …
- tools/check.py: …
- tools/test.py: …

## Ellenőrzőlista
| Pont | Eredmény | Megjegyzés |
|---|---|---|
| A1 | ✅ | … |

## Talált hibák
| # | Súlyosság | Hely | Leírás | Javaslat |
|---|---|---|---|---|

## Az ellenőrző saját javításai
- (commit, leírás) vagy „nincs”

## Ami nem volt ellenőrizhető
- pl. valós HA példány, Tessera kijelző
```
