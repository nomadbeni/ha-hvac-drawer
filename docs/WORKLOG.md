# Munkanapló

Átadó napló az egymás után dolgozó ügynököknek. Új bejegyzés mindig **a fájl végére** kerül. Korábbi bejegyzést nem törlünk és nem írunk át (javítást új bejegyzésben jelezz).

Bejegyzés sablon:

```markdown
## ÉÉÉÉ-HH-NN – <modell> – <ág> – <feladat>
**Állapot:** elkezdve | befejezve | félbehagyva
**Elkészült:** …
**Nyitva maradt:** …
**Tudnivaló a következőnek:** …
**Döntésre vár (tulajdonos):** …
```

---

## 2026-12-05 – Claude (Anthropic) – main – M0 alapok
**Állapot:** befejezve

**Elkészült:**
- Ügynökszabályok (`AGENTS.md`), architektúra és konfigurációs sématerv (`docs/ARCHITECTURE.md`), szimbólumkönyvtár terve (`docs/SYMBOLS.md`), ellenőrzési rend (`docs/REVIEW.md`), ütemterv (`ROADMAP.md`).
- README (HU/EN), CONTRIBUTING, CHANGELOG, MIT licenc, `hacs.json`, HACS validáló munkafolyamat (csak kézi indítás), PR sablon, `.gitignore`.
- Kód még nincs.

**Tudnivaló a következőnek (M1):**
- Az első feladat a `tools/build.py`, `tools/check.py`, `tools/test.py` és a `test/harness.html`; ezek nélkül a kötelező ellenőrzés nem futtatható.
- A HACS validáció most csak kézzel indítható (`workflow_dispatch`), mert még nincs `dist/ha-hvac-drawer.js`, és piros lenne. Amikor a dist fájl megvan, kapcsold be push/PR-re.
- A HACS a legutóbbi GitHub Release-t telepíti; az első kiadásig (v0.1.0) a tároló HACS-ból nem telepíthető érdemben.
- A `hass-action` esemény támogatását és a legkisebb HA verziót (`hacs.json` → `homeassistant`) ellenőrizni kell; a mostani `2025.1.0` csak ideiglenes érték.
- A Tessera nem böngészőt futtat (ESPHome + LVGL, rácsos csempék). A megoldási utak az `ARCHITECTURE.md` 7. pontjában vannak; M5 döntés nélkül nem indulhat.

**Döntésre vár (tulajdonos):**
1. GitHub tároló beállítások: rövid leírás (javaslat: „Gépészeti folyamatábra kártya Home Assistanthoz – HVAC schematic card”), témák: `home-assistant`, `hacs`, `lovelace`, `custom-card`, `hvac`, `scada`, `hmi`, `building-automation`; Issues bekapcsolva. (Ezt az ügynök nem tudta beállítani.)
2. Tessera út (A/B/C/D) – ráér M5 előtt.
3. Riasztás tartós nyugtázása (M2) – ráér M2 előtt.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – M1 megjelenítő kártya
**Állapot:** elkezdve

**Terv:** eszközök (`tools/build.py`, `check.py`, `test.py`, `test/harness.html`), majd a kártya váza, konfiguráció-ellenőrzés, szabálymotor, SVG megjelenítés, 1. szimbólumkészlet, dokumentáció.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – M1 megjelenítő kártya
**Állapot:** befejezve (független ellenőrzésre vár)

**Elkészült:**
- Eszközök: `tools/build.py` (`--check`), `tools/check.py` (e-mail, chat-link, IP, tiltott API-k, `innerHTML` csak `static-markup` jelöléssel a `src/render/svg.js`-ben és a `src/symbols/`-ban, hacs.json, verzió, dist naprakész, `node --check`, MI-jelölés, commit tisztaság), `tools/test.py` (node egységtesztek + Playwright).
- Kártya: konfiguráció-ellenőrzés, szabálymotor, formázás, HU/EN szótár, 21 szimbólum, SVG megjelenítés diff alapú frissítéssel, műveletek (`hass-action` HA 2023.7-től, tartalék saját kezelés `window.confirm` megerősítéssel), akadálymentesség, téma színek, `prefers-reduced-motion`.
- Teszt: 56 egységteszt és 131 böngészős ellenőrzés (390/768/1366 px, világos/sötét), mind zöld. Képek: `docs/img/example-hybrid-*.png`, `docs/img/symbols/gallery-*.png` (kitalált adatok).
- Dokumentáció: `docs/CONFIG.md`, `examples/hybrid-heating.yaml`, README telepítés, CHANGELOG 0.1.0.
- A munkát alügynökök végezték egy közös modulszerződés alapján (a tulajdonos kérésére); az integrációt és a teljes ellenőrzést a fő ügynök futtatta le.

**Nyitva maradt:**
- HACS validáció zöld futása (csak a PR/push után látszik).
- Független ellenőrzés (`docs/reviews/0.1.0-*.md`), majd kiadás v0.1.0 tulajdonosi jóváhagyással.
- Valós HA példányban nem volt kipróbálva (a `hass-action` útvonal csak a tesztoldal eseménynaplójában ellenőrzött; HA-módban a megerősítést a HA végzi).
- Double tap böngészős teszt nincs; felirat fókuszkerete böngészőnként eltérhet.

**Tudnivaló a következőnek / az ellenőrzőnek:**
- Az ellenőrző nézze meg: a mintaséma képén a HMV-tároló hőmérséklet-felirata a tároló szélére lóg, a padlófűtési és radiátoros kör csövezése vázlatos; a `unknown_type` hiba útvonalában az index a már kiszűrt elemek utáni sorszám lehet.
- `symbols[].attribute` elfogadott, de még nincs használva (a `CONFIG.md` fenntartottnak jelöli).
- A `test/gallery.html` a szimbólumtípusokat kézzel sorolja fel (a nyilvántartás az IIFE-n belül van); új szimbólumnál ott is fel kell venni.
- Az M0 „Kiadatlan” szakasza a CHANGELOG-ban `[0.0.0] – M0 (nem került kiadásra)` címet kapott, hogy a verzió-ellenőrzés egyértelmű legyen.
- A `.venv/` (Playwright) helyi, nincs a tárolóban; CI-ben csak `--unit-only` fut.

**Döntésre vár (tulajdonos):** az M0-ból maradt GitHub beállítások (leírás, témák, Issues) — ezek a HACS-hoz is kellenek.

## 2026-12-05 – Claude (Anthropic) – m1-megjelenito – CI javítás, tároló beállítások
**Állapot:** befejezve

**Elkészült:**
- `tools/check.py`: a commitvizsgálat `--no-merges` móddal fut, mert pull_request eseménynél a CI a GitHub ideiglenes merge commitját is látta (hamis hiba).
- GitHub tároló leírás és témák beállítva a tulajdonos jóváhagyásával (M0 „Döntésre vár” 1. pont lezárva). A HACS validáció és a `checks` job zöld a PR #1-en.

**Nyitva maradt:** független ellenőrzés és kiadás v0.1.0.
