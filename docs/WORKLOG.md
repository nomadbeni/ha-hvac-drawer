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
