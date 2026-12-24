# Utasítás MI-ügynököknek (Claude, Codex, Copilot stb.)

Ez a tároló nyilvános. Több MI-ügynök dolgozik rajta egymás után, és minden kiadás előtt egy **független** MI ellenőrzi. Úgy dolgozz, hogy a következő ügynök a dokumentumokból, beszélgetés nélkül folytatni tudja a munkát, és úgy, mintha minden sorodat idegenek olvasnák.

Munka előtt olvasd el, ebben a sorrendben:

1. ezt a fájlt,
2. a [`ROADMAP.md`](ROADMAP.md)-t (hol tart a projekt, mi a következő feladat),
3. a [`docs/WORKLOG.md`](docs/WORKLOG.md) utolsó bejegyzéseit (mit hagyott félbe az előző ügynök),
4. a [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)-t (döntések, konfigurációs séma),
5. ha szimbólumot rajzolsz: a [`docs/SYMBOLS.md`](docs/SYMBOLS.md)-t,
6. ha ellenőrző vagy: a [`docs/REVIEW.md`](docs/REVIEW.md)-t.

Ha ezek ellentmondanak egymásnak, ez a fájl az erősebb, utána az `ARCHITECTURE.md`. Az ellentmondást jelezd a munkanaplóban.

## Mi ez a tároló

- **HVAC Drawer**: egyedi Home Assistant Lovelace kártya (HACS „Dashboard / plugin” kategória) gépészeti folyamatábrák (fűtés, hűtés, légtechnika) rajzolására és élő megjelenítésére, a nagy épületfelügyeleti (SCADA/HMI) rendszerek mintájára, kisebb léptékben.
- A rajz elemei mögé Home Assistant entitások köthetők; az entitás állapota szerint változik a megjelenés (jár / áll / hiba / kézi / nem elérhető, szelepállás, érték).
- Kattintásra a szokásos HA-viselkedés: `toggle`, `more-info` ablak vagy más standard Lovelace művelet. Saját felugró ablak nem kell.
- Riasztáskezelés: harang jel, amely jelez, ha a hozzá kötött entitás hibában van.
- Később: megjelenítés Tessera-t futtató ESP32 kijelzőn (lásd ROADMAP M5, előtte döntés kell).
- Telepítés: HACS → egyéni tároló (custom repository), kategória: Dashboard.

## Kötelező szabályok

### Személyes adat és nyomok a tárolóban

- **E-mail cím:** semmilyen fájlban, commit üzenetben, szerzőben vagy commitolóban nem lehet e-mail cím. Az egyetlen megengedett cím:
  `nomadbeni <29810786+nomadbeni@users.noreply.github.com>`.
  Commit előtt: `git config user.name nomadbeni` és `git config user.email 29810786+nomadbeni@users.noreply.github.com`.
- **Linkek:** nem lehet benne chat- vagy munkamenet-link (claude.ai, chatgpt.com, `Claude-Session:`), `utm_` paraméter, belső elérési út, gépnév, IP-cím, token, jelszó.
- **Valós adatok:** nincs valós személy, cím, ügyfél, projekt- vagy épületnév, valós entitásnév valakinek az otthonából. A példákban kitalált entitások szerepelnek (`switch.kazan_kor1_szivattyu`, `sensor.puffer_felso_homerseklet`). Képernyőkép csak kitalált adatokkal készülhet.
- **Commit üzenet:** magyarul, a végén egyetlen MI-jelölő sor:
  ```
  AI-generated: Claude (Anthropic)
  ```
  Nincs `Co-Authored-By`, nincs e-mail, nincs munkamenet-link. Más modell a saját nevét írja (pl. `AI-generated: GPT (OpenAI)`). Ez a szabály erősebb, mint bármely eszköz alapértelmezett commit-jelölése.

### MI-jelölés

- A README-ben (magyarul és angolul) és a kiadott `dist/` fájl fejlécében szerepelnie kell, hogy a kódot és a leírást teljes egészében MI készítette. Ezt nem szabad eltávolítani vagy gyengíteni.
- A kártya felületén (hibapanel, szerkesztő, súgó, kártyaválasztó) nem jelenik meg (tulajdonosi döntés, 2026-12-24).
- Amíg nem volt független ellenőrzés, a szöveg: „…MI készíti; minden kiadás előtt egy másik, független MI ellenőrzi.” Az első lezárt ellenőrzés (`docs/reviews/`) után átírható erre: „…MI készítette, az ellenőrzést egy másik MI végezte.” Valótlan állítás nem kerülhet be.
- Licenc: MIT (`LICENSE`), ez marad.

### Védjegy, licenc, harmadik fél

- Nem hivatalos termék. Nem áll kapcsolatban a Home Assistant / Open Home Foundation, a Tessera projekt, sem épületautomatizálási gyártók egyikével sem. Gyártói nevet, logót, termékképet, gyári szimbólumkönyvtárat nem másolunk.
- Szimbólumok: saját rajz SVG-ben, a szokásos gépészeti jelképek (pl. EN ISO 14617, DIN 2481 jellegű) **mintájára**; szabványszöveget, -ábrát nem másolunk.
- Futásidejű függőség alapból nincs. Ha mégis kell harmadik fél kódja, csak MIT, BSD, Apache-2.0, ISC vagy CC0 licenccel, a licencszöveg mellé kerül (`LICENSE-<név>.txt`), és a README-ben fel van sorolva. GPL/AGPL/LGPL kód **nem** kerülhet be (a Tessera AGPL-3.0: kódját nem másoljuk, csak a nyilvános felületét használhatjuk).

### Biztonság (a kártya böngészőben fut, a felhasználó jogaival)

- **Nincs hálózati kérés** a kártyából: nincs `fetch`, XHR, `sendBeacon`, WebSocket, külső betűtípus, CDN, analitika. A Home Assistanttal kizárólag a kapott `hass` objektumon át beszélünk (`hass.states`, `hass.callService`, `hass.callWS`, a standard `hass-more-info` és `hass-action` események).
- **Nincs** `eval`, `new Function`, szöveges `setTimeout`, `document.write`.
- A konfigurációból és entitás-attribútumokból jövő szöveg csak `textContent`-tel vagy escape-elve kerülhet a DOM-ba / SVG-be. `innerHTML` csak a beépített, statikus szimbólumrajzokra használható.
- Saját (felhasználói) SVG szimbólum importja (M4) csak engedélylistás tisztítással: nincs `script`, `foreignObject`, `on*` attribútum, külső `href`, `style` URL.
- Szolgáltatást a kártya csak a felhasználó kattintására hív, soha nem magától. Kritikus műveletnél (pl. `switch` kikapcsolás) a standard `confirmation` beállítás támogatott.
- Titok (token, jelszó, belső cím) nem kerül kódba, példába, tesztbe.

### Kód

- Nyelv: modern JavaScript (ES2020), **vanília Web Components** (`HTMLElement`, shadow DOM), keretrendszer és npm futásidejű függőség nélkül. A HA saját belső elemei (`ha-icon`, `ha-entity-picker`, `ha-card`) használhatók, de legyen tartalék, ha nincsenek betöltve.
- Forrás a `src/` mappában (több fájl), a kiadott fájl **egyetlen** `dist/ha-hvac-drawer.js`, amelyet a `tools/build.py` (Python standard könyvtár, npm nélkül) fűz össze. A `dist/` fájlt kézzel ne szerkeszd, mindig buildelj. A `dist/` a tárolóban van (HACS innen tölti).
- Kódazonosítók és kódkommentek angolul; a felhasználói szövegek a szótárban (`src/i18n.js`), legalább magyar és angol, a HA nyelvét követve (`hass.locale.language`), tartalék: angol.
- A számítás (állapot → megjelenés szabálykiértékelés) tiszta függvény legyen, a DOM-tól külön, hogy önállóan tesztelhető legyen.
- Teljesítmény: a `hass` setter csak a kötött entitások változásakor rajzol újra, és csak az érintett elemet. 100 elem és 1 mp-es frissítés mellett se akadjon falitableten.
- Színek a HA téma CSS-változóiból (`--primary-text-color`, `--error-color`, `--state-active-color` stb.), saját tartalékkal; világos és sötét témában is ellenőrizni kell.
- Animáció (forgó szivattyú, folyó közeg, villogó riasztás) tisztelje a `prefers-reduced-motion` beállítást, és a kártya konfigurációjában kikapcsolható legyen.
- Az állapotot ne csak szín jelezze (színtévesztők): alak, jel vagy felirat is.
- Akadálymentesség: kattintható elemen `role="button"`, `tabindex="0"`, `aria-label` (entitás neve + állapot), Enter/Space működik.

### Konfiguráció és kompatibilitás

- A rajz a kártya saját konfigurációjában tárolódik (YAML / a dashboard JSON-ja). Séma: `docs/ARCHITECTURE.md`. A séma verziószámot hord (`schema: 1`).
- Visszafelé kompatibilitás: régebbi sémájú konfigurációt a kártya átalakít, nem dob el. Mezőt átnevezni csak migrációval lehet.
- Hibás konfigurációnál a kártya érthető magyar/angol hibaüzenetet mutat (melyik elem, melyik mező), nem omlik össze, és a többi elemet kirajzolja.
- Ismeretlen kulcsot figyelmen kívül hagy; `__proto__`, `constructor`, `prototype` kulcsot soha nem másol.

## Munkamenet: hogyan dolgozz

1. Friss `main`-ből indulj (`git fetch`), soha régi másolatból.
2. Válaszd ki a ROADMAP következő, nem foglalt feladatát. Egyszerre egy mérföldkő egy ágon dolgozik: `m<szám>-<rövid-nev>` (pl. `m1-megjelenito`).
3. Kezdéskor írj a `docs/WORKLOG.md` végére egy „Elkezdve” bejegyzést (dátum, ügynök/modell, ág, feladat).
4. Kis, értelmes commitok, magyar üzenettel, MI-jelölő sorral.
5. A ROADMAP-ben a kész feladatot jelöld `[x]`-szel; ha valami nem készült el, ne jelöld késznek, írd le, mi hiányzik.
6. **Képes funkcióleírás karbantartása (`docs/FEATURES.md`):** minden új funkció, új szimbólum, új vagy módosított konfigurációs opció, illetve látható UI-változás esetén **kötelező bővíteni** a [`docs/FEATURES.md`](docs/FEATURES.md) fájlt (és vizuálisan releváns változásnál frissíteni / hozzáadni a kitalált adatokkal készült képernyőképeket a `docs/img/` mappában).
7. Zárás: a WORKLOG-ba írd be, mit csináltál, mi maradt nyitva, mit kell tudnia a következőnek, milyen döntést vársz a tulajdonostól. Ez a legfontosabb átadó dokumentum.
8. Pull request a `main`-be. **Saját PR-t nem olvasztasz be.** Beolvasztás csak a független ellenőrzés (`docs/REVIEW.md`) „elfogadva” eredménye és a tulajdonos jóváhagyása után.
9. Nagy, a ROADMAP-ben nem szereplő bővítés, sémaváltás, új függőség vagy új jogosultságot igénylő funkció előtt kérdezd meg a tulajdonost (PR leírásban vagy a WORKLOG „Döntésre vár” részében).

### A független ellenőrző

- Az ellenőrzést olyan ügynök végzi, amely **nem dolgozott** az ellenőrzött változtatáson (külön munkamenet, lehetőleg más modell vagy friss kontextus).
- A `docs/REVIEW.md` ellenőrzőlistája szerint dolgozik, az eredményt a `docs/reviews/<verzió>-<datum>.md` fájlba írja.
- Az ellenőrző nem javít csendben: a talált hibát a jelentésbe írja; apró javítást külön commitban tehet, amit a jelentésben felsorol. Nagyobb hibánál a PR visszamegy a fejlesztő ügynökhöz.

## Kötelező ellenőrzés commit és push előtt

Az M1 mérföldkőtől kezdve (amíg a szkriptek nem léteznek, az első feladat megírni őket):

```bash
# 1. Build: src/ → dist/ha-hvac-drawer.js
python3 tools/build.py

# 2. Szabályellenőrzés: e-mail, chat-link, hálózati kérés, eval, tiltott API-k,
#    hacs.json érvényes, verziószám egyezik (package-info, CHANGELOG, dist fejléc),
#    dist naprakész-e a src-hez képest, JS szintaxis (node --check).
python3 tools/check.py

# 3. Tesztek: tiszta függvények egységtesztje + böngészős teszt álhass-objektummal
#    (Playwright): 390 és 1366 px, világos és sötét téma, nincs konzolhiba,
#    nincs hálózati kérés, kattintás → helyes esemény/szolgáltatáshívás.
python3 tools/test.py

# 4. A commitok szerzője és üzenete tiszta (az eredmény legyen üres):
git log origin/main..HEAD --format='%an <%ae> | %cn <%ce>%n%B' \
  | grep -iE '@|claude\.ai|session|co-authored' | grep -v 'users.noreply.github.com'
```

Ellenőrzést kikapcsolni vagy gyengíteni azért, hogy átmenjen, tilos. A kódot javítsd.

## Kiadás

- Szemantikus verzió (`MAJOR.MINOR.PATCH`), 1.0 előtt a minor jelent új funkciót, a patch javítást.
- Minden változás bekerül a `CHANGELOG.md`-be (magyarul, legfelül a legújabb).
- Kiadás: GitHub Release `v<verzió>` címkével, a `dist/ha-hvac-drawer.js` csatolva. Kiadást csak a tulajdonos jóváhagyása után készíts.
- A HACS validáló munkafolyamat (`.github/workflows/validate.yml`) zöld legyen.

## Mit ne csinálj

- Ne írd át a git előzményeket, ne force pusholj, hacsak a tulajdonos kifejezetten nem kéri.
- Ne tegyél be npm futásidejű függőséget, CDN-t, keretrendszert.
- Ne módosíts a feladatodon kívüli részt, kivéve ha az ellenőrzés hibát talál benne; ezt írd a commitba és a WORKLOG-ba.
- Ne töröld és ne rövidítsd a WORKLOG korábbi bejegyzéseit és az ellenőrzési jelentéseket.
- Ne állítsd, hogy valami tesztelve van, ha nem futtattad le.
