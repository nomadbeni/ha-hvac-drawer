# Terv: félbehagyott ágak, trend mini-grafikon, közös formátum 3 (2026-12-21)

Ezt a tervet egy MI-ügynök írta a tulajdonos kérésére, hogy egy másik ügynök beszélgetés nélkül folytatni tudja. Munka előtt olvasd el az `AGENTS.md`-t, a `ROADMAP.md`-t és a `docs/WORKLOG.md` utolsó bejegyzéseit. Ha ez a terv ellentmond nekik, azok az erősebbek; az ellentmondást írd a WORKLOG-ba.

**Tulajdonosi döntések (2026-12-21):**

| ROADMAP-ötlet / hibajegy | Döntés |
|---|---|
| Trend mini-grafikon felirat mellett (HA előzményekből) | **meg kell csinálni** → B. rész |
| Több oldal / navigáció egy kártyán belül | elvetve, nem kell |
| Német nyelv | elvetve, nem kell |
| Tartós, eszközök között közös riasztás-nyugtázás | nincs döntés, ötlet marad (nem része ennek a tervnek) |
| #42: közös formátum ötletek (elemnév a megerősítésben, trendjel, riasztáslista) | **meg kell csinálni** → C. rész |
| #25: Tessera kompakt séma v2 | lezárva: a kijelzőre küldés (`docs/DISPLAY.md`) váltja ki |

Kiadást (GitHub Release, címke) egyik rész sem készít: a tulajdonos az új funkciók után dönt róla. Minden rész külön ágon, külön PR-ben, független ellenőrzéssel megy be (`docs/REVIEW.md`). Saját PR-t nem olvasztasz be.

---

## A. Félbehagyott ágak (felmérve 2026-12-21)

Egyik ág sem olvasztható be. Ami érték van rajtuk, az **nincs commitolva**: egy másik eszköz (Gemini) munkafái tartják, a `git worktree list` mutatja őket.

### Kártya (`ha-hvac-drawer`)

| Ág | Mi van rajta | Javaslat |
|---|---|---|
| `feat-roadmap-bundle` | 1 commit (`f3a1366`, 2026-12-15): csak a WORKLOG „Elkezdve” bejegyzése hat feladatról. 33 committal le van maradva. | törölhető |
| `sub-de-guide`, `subagent-German-Translation-and-Guide-Author-…` | ugyanaz az 1 commit; a munkafában commitolatlanul német fordítás (`src/i18n.js`, `docs/GUIDE.md`, teszt; +600 sor) | **elvetve** (német nem kell): törölhető a munkafával együtt |
| `sub-pages-align`, `subagent-Multi-Page-and-Editor-Alignment-Developer-…` | ugyanaz az 1 commit; a munkafában commitolatlanul több oldal (`pages`, `switch-page` művelet; `src/config.js`, `src/alarms.js`, `src/i18n.js`; +173 sor). Igazítás/elosztás a szerkesztőben **nincs** benne. | **elvetve** (több oldal nem kell): törölhető a munkafával együtt |
| `sub-sparkline-ack`, `subagent-Sparkline-and-Shared-Ack-Developer-…` | ugyanaz az 1 commit; a munkafában commitolatlanul: `src/sparkline.js` (új, tiszta függvények), `src/card.js`, `src/config.js`, `src/render/svg.js`, `src/render/styles.js`, `src/alarms.js`, `tools/build.py` (+382 sor). Két funkció keveredik: trend mini-grafikon és közös nyugtázás (`options.ack_entity`). Tesztet nem tartalmaz, nem tudni, futott-e. | **ne olvaszd be.** A trend részét a B. rész kiindulópontnak használhatja (lásd ott), a nyugtázás részét tedd félre későbbre |
| `fix-40-…`, `fix-41-…`, `fix-ellenorzes-megjegyzesek`, `m5-kijelzo-hasonlosag`, `ellenorzes-2026-12-21` és a hozzájuk tartozó munkafák | már be vannak olvasztva | törölhetők |

### Tessera-plugin (`tessera-hvac-drawer`)

| Ág | Mi van rajta | Javaslat |
|---|---|---|
| `fix/issue-3-kodszabalyok` (távoli is) | 1 commit (2026-12-09). A PR-je (#8) le van zárva, a munkát a #9 (`fix/issue-3-v2`) vitte be. | törölhető |
| `proba-kepes-hatter` (távoli is, saját munkafával) | a képháttér-módszer próbapluginja (1 commit, 2026-12-19). A módszer bevált, a végleges változat be van olvasztva. | nem kell beolvasztani; törölhető, vagy ha a tulajdonos meg akarja tartani: címke (pl. `proba-kepes-hatter-2026-12-19`), utána ág törlés |
| `javitas-15`, `javitas-16`, `javitas-17-…`, `kepes-szin`, `ellenorzes-2026-12-21` és munkafáik | be vannak olvasztva | törölhetők |

### Integráció (`ha-hvac-drawer-integration`)

Nincs beolvasztatlan ág. A beolvasztott `szigoritasok`, `allapot-szin` és `ellenorzes-2026-12-21` ág, valamint a munkafáik törölhetők.

### Lépések (a tulajdonos „igen”-je után; ág törlése nem visszafordítható, ezért kérdezz)

1. Mentsd el a commitolatlan munkát, mielőtt bármit törölsz. A sparkline+ack munkafában: `git add -A && git commit -m "WIP: sparkline és közös nyugtázás (Gemini, 2026-12-15, nem ellenőrzött)"` helyben, **push nélkül**. A szabályos MI-jelölő sor itt is kell (`AI-generated: Gemini (Google)`, mert az ő munkája). Ebből a commitból lesz a helyi `wip-sparkline-ack-2026-12-15` ág.
2. A német és a több oldalas munkafa változásait a tulajdonos döntése szerint eldobhatod. Ha mégis meg akarja tartani, ugyanígy egy helyi WIP-commit.
3. Munkafák eltávolítása: `git worktree remove <út>`. Csak tiszta munkafát távolíts el; módosított fánál állj meg és kérdezz.
4. A beolvasztott és az elvetett helyi ágak törlése (`git branch -d`, az elvetetteknél `-D`), és a beolvasztott távoli ágaké (`git push origin --delete <ág>`).
5. Írd a WORKLOG-ba, mit töröltél és mit tartottál meg.

---

## B. Trend mini-grafikon felirat mellett (kártya, ROADMAP „Ötletek” 1.)

**Cél:** egy `labels[]` elem mellett kis vonaldiagram mutatja az érték utolsó N órás alakulását a Home Assistant előzményeiből. Ág: `m7-trend` (vagy a ROADMAP-ben elfogadott név).

### Séma (`schema: 1` marad, csak új, opcionális mező)

```yaml
labels:
  - id: puffer_felso
    x: 300
    y: 80
    entity: sensor.puffer_felso_homerseklet
    sparkline: true            # rövid alak: 24 óra, alapméret
    # vagy:
    sparkline:
      hours: 24                # 1–168
      width: 56                # 20–300 rajzegység
      height: 16               # 8–120
      position: right          # right | left | below | above
      color: null              # null: a téma színe; egyébként mint más szín mezők
```

- Hibás érték: érthető hu/en hibaüzenet az elemre és a mezőre, a többi elem kirajzolódik (`AGENTS.md`).
- A `docs/ARCHITECTURE.md` és a `docs/CONFIG.md` sémarésze frissül. Migráció nem kell (új mező).

### Adat

- `hass.callWS({ type: "history/history_during_timestamp", start_time, end_time, entity_ids, minimal_response: true, no_attributes: true, significant_changes_only: false })`. Attribútumos feliratnál `no_attributes: false`. Ez a `hass` objektumon át megy, nem hálózati kérés a kártyából, megfelel a szabályoknak.
- Egy kérés kártyánként, az összes trendes entitásra együtt, a leghosszabb `hours`-szal. Ismétlés legfeljebb percenként egyszer, és csak ha a kártya a DOM-ban van.
- Két lekérés között az élő állapotváltozás pontként hozzáfűződik (nincs új kérés). A régi pontok kiesnek az ablakból.
- Hiba, hiányzó `recorder`/`history`, nem számértékű állapot: nincs grafikon, nincs konzolhiba, a felirat változatlan.
- Konfigurációváltásnál a folyamatban lévő válasz eldobódik (generációszámláló).

### Kód

- **Tiszta függvények** új fájlban, `src/sparkline.js` (a `tools/build.py` `ORDER` és `PURE` listájába), DOM nélkül, egységtesztekkel: előzménylista → pontok (ablakra vágás, kezdőpont horgonyzása, `unavailable`/`unknown` kihagyása), legfeljebb ~120 pontra ritkítás min/max vödrökkel, SVG útvonal (vonal és kitöltés, egyetlen pont, lapos sor).
- **Kiindulópont:** a félretett `wip-sparkline-ack-2026-12-15` ág (A. rész) `src/sparkline.js`-e és a `src/card.js`/`src/config.js` trend része. Csak a trend részt vedd át, a nyugtázást (`ack*`, `options.ack_entity`) ne. Minden sorát nézd át és teszteld; a commitban írd le, mit vettél át (MIT, ugyanez a tároló, harmadik fél nincs).
- **Rajz:** `src/render/svg.js`, a felirat csomópontja mellé egy `<g>`; frissítéskor csak ez az elem rajzolódik újra (`AGENTS.md` teljesítmény). Szín a téma CSS-változóiból, saját tartalékkal; világos és sötét témában is ellenőrizd. Animáció nincs.
- **Akadálymentesség:** a grafikon dekoráció (`aria-hidden="true"`). A felirat `aria-label`-je változatlan. Ha kell, a min/max szövegként a `title`-ben, a szótárból.
- **Szerkesztő:** `src/editor/props.js`, a felirat tulajdonságai közé: be/ki kapcsoló + órák + pozíció. A súgóba (`src/i18n.js` hu/en, `docs/GUIDE.md`) egy rövid bekezdés.
- **Kijelzőre küldés:** a trend nem kerül a kijelzőre, mert a háttérkép statikus. A `src/display/compile.js` a trendes feliratnál új figyelmeztetést ad (pl. `sparkline_left`, hu/en szöveg), a háttérképre nem rajzolja. A közös tesztvektorok nem változhatnak; ha mégis, az már a C. rész.

### Tesztek és kész-feltétel

- Egységtesztek a tiszta függvényekre, és a séma hibaágaira.
- Böngészős teszt az álhass-objektummal: a `callWS` válasza egy kitalált előzménylista (`sensor.puffer_felso_homerseklet`). Méretek: 390 és 1366 px, világos és sötét téma. Nincs konzolhiba, nincs hálózati kérés. A `callWS` hívások száma a vártnak megfelelő (percenként legfeljebb egy). Állapotváltozáskor csak a trend és a felirat frissül. A `callWS` hibájánál a kártya ép.
- Teljesítmény: 20 trendes felirat, 1 másodperces frissítés mellett se akadjon (a meglévő teljesítményteszt mintájára).
- `python3 tools/build.py`, `python3 tools/check.py`, `python3 tools/test.py` zöld. CHANGELOG `[Kiadatlan]`, ROADMAP, WORKLOG.

---

## C. Közös formátum 3 (#42): elemnév a megerősítésben, trendjel, riasztáslista

Három tárolót érint. A `docs/DISPLAY.md` mindhárom helyen bájtra azonos kell legyen, az integráció CI-ja ezt ellenőrzi (`tools/check_contract.py`). Ez sémaváltás (`fmt` 2 → 3), ezért **az 1. lépés után a tulajdonos jóváhagyása kell** (`AGENTS.md`), csak utána jöhet a kód.

### 1. lépés: szerződés-javaslat (csak dokumentum)

Ág mindhárom tárolóban: `m8-fmt3-szerzodes`. A `docs/DISPLAY.md` módosítása `hvac-display` 3-ra, tárolónként azonos szöveggel, egy PR-csomagban. A javaslatnak el kell döntenie és le kell írnia:

1. **Elemnév a `T` (érintés) rekordban:** rövid név (javaslat: legfeljebb 24 bájt UTF-8, vezérlőkarakter és `|` nélkül). A kártya a szimbólum `name` mezőjéből vagy az entitás `friendly_name`-jéből veszi; a szerkesztőben felülírható. A Tessera `TapPopup` kérdése ezzel egészül ki („Kazán szivattyú: bekapcsolod?”). Hely a `d` nyelvtanában, és mennyit ad a legrosszabb esethez.
2. **Trendjel a `V` értékeknél:** az integráció számolja a saját állapotelőzményéből (pl. az utolsó 10 perc változása a `precision` szerinti küszöb fölött). Új attribútum (pl. `t`), elemenként 1 ASCII karakter (`+`, `-`, `=`, `.` nincs adat), 48-as darabokban, mint az `s`. A kártya `V` elemenként jelzi, kér-e trendet (pl. `trend: true`); a B. rész `sparkline` beállítása ezt magától bekapcsolhatja. A plugin `↑`/`↓` jelet rajzol (ha a betűkészlet nem tartalmazza: `^`/`v`, a `ui::covers` mintájára, mint a `×` → `x`).
3. **Riasztáslista az `A` harangnál:** a kártya küldéskor rögzíti a harang entitásainak rövid nevét (legfeljebb N darab, egyenként legfeljebb 24 bájt). Az integráció futás közben csak azt adja át, melyik riaszt (pl. az `s`-hez hasonló jelsor vagy sorszámlista). A plugin koppintásra listát mutat a darabszám helyett. A neveket nem futás közben küldi az integráció, mert a 2600 bájtos keret szűk.
4. **Bájtkeret:** a 2400/2410/2600 bájtos korlátok legrosszabb esetének új számítása mindhárom új adattal, és mi a sorrend, ha nem fér bele (a kártya figyelmeztet és elhagyja: először a riasztásneveket, aztán a trendet, a nevet utoljára; a pontos sorrendet a javaslat döntse el). A korábbi `friendly_name`-kérdés (az integráció WORKLOG-jának „Döntésre vár” része) itt dől el.
5. **Visszafelé kompatibilitás:** az integráció továbbra is elfogad `fmt` 1-et és 2-t. A 3-as plugin a 2-es entitást is kirajzolja. A régi plugin 3-as entitásnál érthető üzenetet mutat (`pic_unknown_fmt`), nem omlik össze. A `hvac_drawer/info` `fmt` értéke 3 lesz; a kártya régebbi integrációval 2-esként küld, és jelzi, hogy az új adatok kimaradnak.
6. **Tesztvektorok:** a `test/fixtures/display-vectors.json` (kártya) és a `tests/fixtures/display-vectors.json` (integráció) új esetei. Kitalált entitásokkal, pl. `switch.kazan_kor1_szivattyu`.

Kész, ha a három PR szövege azonos, a WORKLOG „Döntésre vár” részében ott a kérdés a tulajdonosnak, és a tulajdonos jóváhagyta.

### 2–4. lépés: megvalósítás (a jóváhagyás után, ebben a sorrendben)

Minden lépés külön ág és PR a saját tárolójában, a jóváhagyott `docs/DISPLAY.md`-vel.

2. **Integráció** (`m8-fmt3-integracio`): `const.py` `FMT = 3`; `validation.py`, `packer.py`, `evaluator.py` (trend számítása, riasztó sorszámok), `image.py` (új attribútumok). Tesztek: `test_publish.py`, `test_live.py`, `test_races.py`, `test_parity.py` (a kártya kódjával összevetve). Bájtkeret-teszt a legrosszabb esetre. `ruff`, `pytest`.
3. **Tessera-plugin** (`m8-fmt3-plugin`): `hvac_display.h/.cpp` (a `d` értelmezése, a `t` attribútum, a `TapPopup` szövege, a harang listája), `translations/hu.json`, `en.json`, `tests/test_display.cpp` és vektorok. A CI (`firmware-build`, `schema-tests`, `tessera-plugin-check`) zöld; a tessera CHANGELOG-jában csak verziószámos cím lehet. Memória- és veremigény a meglévő számítás mintájára. A `docs/KIJELZOS-PROBA.md` kiegészül.
4. **Kártya** (`m8-fmt3-kartya`): `src/display/compile.js` és `wire.js` (név a `T`-be, trend-kérés a `V`-be, harangnevek), `src/editor/send.js` (figyelmeztetések, a régi integráció esete), `src/i18n.js` hu/en, tesztvektorok (`tools/display_vectors.mjs`), tesztek.
5. **Összehangolás:** az integráció `validate.yml`-jében a `CARD_REF` és a `TESSERA_REF` a beolvasztott `main` ágakra; a `check_contract.py` 3× `ok`. A beolvasztás sorrendje: plugin → kártya → integráció (a `CARD_REF`/`TESSERA_REF` frissítésével), ahogy 2026-12-21-én is.

**Amit csak a tulajdonos tud ellenőrizni:** valódi kijelzős próba (`docs/KIJELZOS-PROBA.md`), valódi Home Assistant. Ezt ne jelöld késznek.

---

## Sorrend és párhuzamosság

- Az A. rész az első, mert a B. rész a félretett WIP-ágra épít. Az ágak törléséhez a tulajdonos „igen”-je kell.
- A B. rész és a C. rész 1. lépése (a szerződés-javaslat) párhuzamosan mehet: külön tároló-részek, külön fájlok.
- A C. rész 2–4. lépése csak a szerződés jóváhagyása után jöhet. Ha a B. rész már bent van, a trendjel a `sparkline` beállításra is épülhet.
