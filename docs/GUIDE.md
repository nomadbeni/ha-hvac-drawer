# HVAC Drawer – Használati útmutató

Üdvözlünk a **HVAC Drawer** (`custom:hvac-drawer-card`) felhasználói kézikönyvében! Ez az útmutató lépésről lépésre végigvezet a telepítéstől az első élő gépészeti séma elkészítésén át a grafikus szerkesztő, az entitáskötések, a kattintási műveletek, a riasztások és a hibaelhárítás minden fontos részletéig (**schema: 1**, 1.0).

> **Megjegyzés:** A dokumentumban szereplő összes entitásnév és adat kitalált példa — használd helyettük a saját Home Assistant entitásaidat. A kártya megjelenítő és kezelő felület; nem helyettesíti a gépészeti rendszer saját védelmeit és szabályozását.

## Tartalomjegyzék

1. [Telepítés, frissítés és eltávolítás](#1-telepítés-frissítés-és-eltávolítás)
2. [Első rajz percek alatt](#2-első-rajz-percek-alatt)
3. [A grafikus szerkesztő kezelése](#3-a-grafikus-szerkesztő-kezelése)
4. [Entitások kötése és állapotszabályok](#4-entitások-kötése-és-állapotszabályok)
5. [Kattintási műveletek és megerősítés](#5-kattintási-műveletek-és-megerősítés)
6. [Riasztások és nyugtázás](#6-riasztások-és-nyugtázás)
7. [Gyakori receptek](#7-gyakori-receptek)
8. [Hibaelhárítás](#8-hibaelhárítás)
9. [GYIK és további dokumentáció](#9-gyik-és-további-dokumentáció)
10. [English guide](#english-guide)

---

## 1. Telepítés, frissítés és eltávolítás

### Telepítés HACS-on keresztül (ajánlott)

1. Nyisd meg a Home Assistantban a **HACS** menüpontot.
2. Kattints a jobb felső sarokban lévő **⋮** menüre, majd válaszd az **Egyéni tárolók** (*Custom repositories*) lehetőséget.
3. Add meg a tároló címét és kategóriáját:
   - **Tároló (Repository):** `https://github.com/nomadbeni/ha-hvac-drawer`
   - **Típus / kategória (Type):** `Dashboard` (régebbi HACS verziókban *Lovelace*)
4. Kattints a **Hozzáadás** (*Add*) gombra, majd zárd be a dialógust.
5. Keresd meg a listában a **HVAC Drawer** elemet, nyisd meg, és kattints a **Letöltés** (*Download*) gombra.
6. Frissítsd a böngészőt (asztali gépen `Ctrl+Shift+R`, mobilon a Companion App újraindítása / gyorsítótár ürítése).

### Erőforrás ellenőrzése

A HACS automatikusan felveszi a kártya erőforrását. Ha ellenőrizni szeretnéd (vagy a kártya nem jelenik meg):

1. Nyisd meg a **Beállítások → Irányítópultok → jobb felső ⋮ → Erőforrások** (*Settings → Dashboards → Resources*) menüt.
2. Keresd meg az alábbi bejegyzést:
   - **URL:** `/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js`
   - **Típus:** **JavaScript modul** (*JavaScript Module*)
3. Ha hiányzik, add hozzá kézzel a fenti értékekkel, majd töltsd újra a böngészőt.

### Manuális telepítés (HACS nélkül)

1. Töltsd le a legutóbbi GitHub Release-ből a `dist/ha-hvac-drawer.js` fájlt.
2. Másold a Home Assistant `config/www/` mappájába (`config/www/ha-hvac-drawer.js`).
3. Vedd fel az erőforrást: **Beállítások → Irányítópultok → ⋮ → Erőforrások → Erőforrás hozzáadása**:
   - **URL:** `/local/ha-hvac-drawer.js`
   - **Típus:** **JavaScript modul**
4. Frissítsd a böngészőt.

### Frissítés

- **HACS-on keresztül:** új kiadás megjelenésekor a HACS jelzi a frissítést. Kattints a **Frissítés** (*Update*) gombra, majd **ürítsd a böngésző gyorsítótárát** (`Ctrl+Shift+R`), hogy az új verzió töltődjön be.
- **Manuálisan:** írd felül a `config/www/ha-hvac-drawer.js` fájlt az új verzióval, majd frissítsd a böngésző gyorsítótárát (érdemes az erőforrás URL végére verzióparamétert tenni, pl. `/local/ha-hvac-drawer.js?v=0.3.0`).

### Eltávolítás

1. Távolítsd el a `HVAC Drawer` kártyákat a dashboardjaidról (különben hiányzó kártyaelem-hibát fognak mutatni).
2. A **HACS**-ban nyisd meg a **HVAC Drawer** elemet → **⋮ → Eltávolítás** (*Remove*).
3. Ellenőrizd a **Beállítások → Irányítópultok → ⋮ → Erőforrások** listát, és ha a `/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js` bejegyzés ott maradt, töröld.
4. Frissítsd a böngészőt.

---

## 2. Első rajz percek alatt

Ebben a részben összerakunk egy egyszerű fűtőkört: **gázkazán**, **háromutú keverőszelep**, **keringtető szivattyú**, **előremenő hőmérő** (értékfelirattal) és **radiátor**, előremenő és visszatérő csövekkel.

![Egyszerű fűtőkör – világos téma](img/guide-simple-heating-light.png)

![Egyszerű fűtőkör – sötét téma](img/guide-simple-heating-dark.png)

### Lépésről lépésre a grafikus szerkesztővel

1. **Kártya felvétele:** nyisd meg a dashboardot → jobb felső **Szerkesztés** (ceruza) → **+ Kártya hozzáadása** → keresd ki a **HVAC Drawer** kártyát.
2. **Szerkesztő megnyitása:** a kártya szerkesztőablakában kattints a **Rajzszerkesztő megnyitása** gombra. Megnyílik a teljes képernyős rajzfelület.

![Grafikus szerkesztő – világos téma](img/editor-light.png)

![Grafikus szerkesztő – sötét téma](img/editor-dark.png)

3. **Vászon beállítása:** ha nincs kijelölve egyetlen elem sem, a jobb oldali tulajdonságpanelen add meg a címet (pl. `Egyszerű fűtőkör`), a méretet (`800 × 340`) és a hátteret (`Kártya`).
4. **Szimbólumok elhelyezése:** a bal oldali palettán keress rá a következő elemekre, és húzd ki őket a rajzlapra balról jobbra haladva:
   - **Gázkazán** (`boiler_gas`) — bal oldalra
   - **Háromutú keverőszelep** (`valve_3way_mix`) — a kazán előremenő ágába
   - **Keringtető szivattyú** (`pump`) — a keverőszelep után
   - **Hőmérséklet-érzékelő** (`temp_sensor`) — a szivattyú utáni előremenő cső fölé
   - **Radiátor** (`radiator`) — jobb oldalra
5. **Csövek berajzolása:**
   - Nyomd meg a `P` billentyűt (vagy válaszd a **Cső** eszközt az eszköztáron). A cső közege alapból **előremenő** (piros).
   - Kattints a gázkazán felső jobb oldali csatlakozási pontjára (zöld kör), majd a keverőszelep bal pontjára — a cső automatikusan ráilleszkedik és lezárul.
   - Kösd össze ugyanígy a keverőszelepet a szivattyúval, majd a szivattyút a radiátor bal csatlakozási pontjával.
   - Kattints az eszköztáron a közegválasztóra, válaszd a **Visszatérő** (kék) közeget, és rajzold meg a radiátor jobb csatlakozásától a kazán alsó csatlakozásáig vezető visszatérő csövet, valamint a keverőszelep alsó csatlakozásából lefelé futó bekeverő ágat.
6. **Értékfelirat felvétele:** nyomd meg az `L` billentyűt (**Felirat** eszköz), és kattints a hőmérséklet-érzékelő fölé.
7. **Entitások hozzárendelése:** válts vissza kijelölésre (`V`), majd kattints az elemekre egyesével, és a jobb oldali tulajdonságpanelen válaszd ki az entitásokat:
   - Gázkazán → `climate.gazkazan`
   - Keverőszelep → `valve.futes_keveroszelep`
   - Szivattyú → `switch.kazan_kor1_szivattyu` (kattintási művelet: `Kapcsolás (toggle)` + **Megerősítés** bepipálva)
   - Hőmérséklet-érzékelő és az értékfelirat → `sensor.futes_eloremeno_homerseklet` (feliratnál tizedesjegyek: `1`)
   - Előremenő és visszatérő csövek → **Áramlás entitás**: `switch.kazan_kor1_szivattyu`
8. **Mentés:** kattints a jobb felső **Kész** gombra (ez visszaadja a rajzot a Home Assistant kártyaszerkesztőjének), majd a kártyaszerkesztőben a **Mentés** gombra.

Ha elakadsz a szerkesztőben, bármikor megnyithatod a beépített súgót az eszköztár **`?`** gombjával (vagy az `F1` / `?` billentyűvel):

![Beépített súgó a szerkesztőben – világos téma](img/guide-editor-help-light.png)

![Beépített súgó a szerkesztőben – sötét téma](img/guide-editor-help-dark.png)

### Ugyanez bemásolható YAML-ként

Ha inkább kódszerkesztőből indulnál, másold be az alábbi teljes, működő konfigurációt egy új kártyába (a kitalált entitásokat cseréld a sajátjaidra):

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Egyszerű fűtőkör
canvas:
  width: 800
  height: 340
  background: card
  grid: 10
options:
  animations: true
  show_unavailable: true
pipes:
  - id: p_kazan_kevero
    medium: supply
    points: [[160, 150], [260, 150]]
  - id: p_kevero_sziv
    medium: supply
    flow: switch.kazan_kor1_szivattyu
    points: [[300, 150], [400, 150]]
  - id: p_sziv_rad
    medium: supply
    flow: switch.kazan_kor1_szivattyu
    points: [[440, 150], [620, 150]]
  - id: p_bekevero
    medium: return
    points: [[280, 170], [280, 230]]
  - id: p_visszatero
    medium: return
    flow: switch.kazan_kor1_szivattyu
    points: [[700, 150], [740, 150], [740, 230], [200, 230], [200, 190], [160, 190]]
symbols:
  - id: s_kazan
    type: boiler_gas
    x: 120
    y: 170
    entity: climate.gazkazan
    name: Gázkazán
  - id: s_kevero
    type: valve_3way_mix
    x: 280
    y: 150
    entity: valve.futes_keveroszelep
    name: Keverőszelep
  - id: s_szivattyu
    type: pump
    x: 420
    y: 150
    entity: switch.kazan_kor1_szivattyu
    name: Fűtőkör szivattyú
    tap_action:
      action: toggle
      confirmation: true
    hold_action:
      action: more-info
  - id: s_homero
    type: temp_sensor
    x: 530
    y: 134
    entity: sensor.futes_eloremeno_homerseklet
    name: Előremenő hőmérő
  - id: s_radiator
    type: radiator
    x: 660
    y: 150
    entity: climate.gazkazan
    name: Radiátoros kör
labels:
  - id: l_eloremeno
    x: 530
    y: 98
    size: 14
    entity: sensor.futes_eloremeno_homerseklet
    precision: 1
texts:
  - id: t_kazan
    x: 120
    y: 230
    text: Gázkazán
    size: 13
    anchor: middle
  - id: t_rad
    x: 660
    y: 190
    text: Radiátor
    size: 13
    anchor: middle
```

---

## 3. A grafikus szerkesztő kezelése

A v0.3.0-tól a kártya teljes képernyős grafikus szerkesztőt tartalmaz, amely közvetlenül a Home Assistant kártyaszerkesztőjéből nyitható meg.

### Felépítés

- **Bal oldali szimbólumpaletta:** **91 beépített szimbólum**, **7 kategóriában** csoportosítva (hőtermelők, tárolók, szivattyúk és szelepek, hőleadók, érzékelők és vezérlés, légtechnika, hűtés és hőcserélők). A paletta tetején lévő kereső **ékezetfüggetlenül** keres magyar névre, angol névre és technikai típusnévre is (pl. `szivattyu`, `pump`).
  - **Kattintás** (vagy `Enter`) egy szimbólumon: a látható rajzterület közepére helyezi el.
  - **Húzás és ejtés (drag & drop):** pontosan a kívánt helyre teszi a rajzlapon.
- **Középső rajzlap:** állítható ráccsal (`canvas.grid`, alapértelmezés 10 egység), nagyítással és élő entitásállapot-előnézettel. A szerkesztőben a kattintás csak kijelöl — szolgáltatást soha nem hív.
- **Jobb oldali tulajdonságpanel:**
  - Kijelölt elemnél mutatja az összes fontos tulajdonságot (azonosító, típus, név, entitás, attribútum, koordináták, forgatás, méretarány, tükrözés, riasztás és kézi üzem entitás, szelepállás min/max, kattintási műveletek, állapotszabályok; csőnél közeg, vastagság, szín, áramlás, szaggatott; feliratnál előtag/utótag/tizedesjegyek/trend mini-grafikon; harangnál figyelt entitások).
  - A **Trend mini-grafikon** (`labels[].sparkline`) a Home Assistant előzményeiből (`recorder`/`history`) rajzol egy kis vonaldiagramot a felirat mellé (1–168 óra, jobbra/balra/alatta/felette). Az első betöltéskor lekéri a teljes időablakot, utána élő állapotváltozásokkal bővül, és legfeljebb 15 percenként frissít inkrementálisan. A kijelzőre küldéskor nem kerül a statikus háttérképre.
  - A fontosabb mezők alatt rövid **mezőszintű súgó** segít a kitöltésben.
  - Az entitásmezők beépített **entitáskereső javaslatlistát** (`datalist`) kínálnak a Home Assistant élő entitásaiból (azonosító és `friendly_name` alapján).
  - Ha nincs kijelölés, a panel a **vászon beállításait** (cím, méret, rács, háttér, `options`), az **elemek listáját** és az **élő hibalistát** mutatja.
- **Felső eszköztár:** eszközválasztás, transzformációk (forgatás, tükrözés, méretezés), vágólap, visszavonás/újra, nagyítás, import/export, beépített súgó (`?`), valamint **Mégse** és **Kész**.

### Elemek szerkesztése és csőrajzolás

- **Mozgatás és portkövetés:** szimbólum mozgatásakor a csatlakozási pontjaira illesztett csővégek **automatikusan követik a szimbólumot**, megtartva a derékszögű csővezetést (kétpontos csőbe szükség esetén töréspontot szúr be a szerkesztő).
- **Forgatás, tükrözés, méretezés:** gyorsforgatás 90°-os lépésekben (`R`) vagy tetszőleges fokos (°) elforgatás a tulajdonságpanelen, vízszintes tükrözés (`M`), átméretezés (`+` / `-`), másolás (`Ctrl+C`), kivágás (`Ctrl+X`), beillesztés (`Ctrl+V`), duplikálás (`Ctrl+D`).
- **Csőrajzolás (`P`):**
  - Minden szakasz vízszintes vagy függőleges (derékszögű vezetés).
  - A pontok a rácsra és a szimbólumok **csatlakozási pontjaira** (zöld körök, 12 px körzetben) illeszkednek.
  - Ha az **`Alt`** billentyűt nyomva tartod húzáskor/rajzoláskor, az illesztés ideiglenesen kikapcsol.
  - Csatlakozási pontra kattintva a szerkesztő derékszögű töréssel odavezeti és automatikusan lezárja a csövet; egyébként **dupla kattintással** vagy **`Enter`** billentyűvel fejezheted be (`Escape` megszakítja).
- **Cső töréspontjainak utólagos szerkesztése:** kijelölt csövön a töréspontok fogantyúkkal húzhatók; **dupla kattintás egy törésponton** törli azt (legalább 2 pont marad), **dupla kattintás egy csőszakaszon** új töréspontot szúr be.
- **Visszavonás / Újra:** `Ctrl+Z` / `Ctrl+Y` (vagy `Ctrl+Shift+Z`), legfeljebb **100 lépésig**.
- **Beépített súgó:** az eszköztár **`?`** gombjával, illetve az **`F1`** vagy **`?`** billentyűvel nyitható meg.
- **Import / Export:** az eszköztár letöltés ikonjával exportálhatsz **YAML** vagy **JSON** formátumba (vágólapra másolás vagy fájlba mentés), illetve importálhatsz szövegből vagy fájlból (legfeljebb **512 KiB** méretig). Az import a meglévő rajzot megerősítés után cseréli le, és visszavonható (`Ctrl+Z`).
- **Mentés és elvetés:** a **Kész** gomb átadja a módosított konfigurációt a Home Assistant kártyaszerkesztőjének (ott a kártya **Mentés** gombjával véglegesíted); a **Mégse** gomb elveti a változtatásokat (módosítás esetén megerősítést kér). A szerkesztő a tulajdonságpanel által nem kezelt egyedi YAML-kulcsokat is megőrzi.

### Billentyűparancsok

| Billentyű | Művelet |
|---|---|
| `V` | Kijelölés eszköz |
| `P` | Csőrajzolás eszköz |
| `L` | Értékfelirat (`label`) eszköz |
| `T` | Szabad szöveg (`text`) eszköz |
| `B` | Riasztásharang (`bell`) eszköz |
| `R` | Kijelölt elem(ek) forgatása 90°-kal |
| `M` | Kijelölt elem(ek) tükrözése |
| `+` / `-` | Kijelölt elem(ek) nagyítása / kicsinyítése |
| Nyilak | Mozgatás 1 rácsosztással |
| `Shift` + nyilak | Finom mozgatás 1 egységgel |
| `Alt` (húzáskor) | Rácsra és portra illesztés ideiglenes kikapcsolása |
| `Ctrl+Z` | Visszavonás (max. 100 lépés) |
| `Ctrl+Y` vagy `Ctrl+Shift+Z` | Újra |
| `Ctrl+C` | Másolás |
| `Ctrl+X` | Kivágás |
| `Ctrl+V` | Beillesztés |
| `Ctrl+D` | Duplikálás |
| `Ctrl+A` | Összes elem kijelölése |
| `Delete` vagy `Backspace` | Kijelölt elem(ek) törlése |
| `Enter` | Csőrajzolás befejezése / paletta elem elhelyezése |
| `Escape` | Kijelölés megszüntetése / csőrajzolás megszakítása / súgó bezárása |
| `Ctrl` + egérgörgő | Rajzlap nagyítása / kicsinyítése |
| `?` vagy `F1` | Beépített súgó megnyitása / bezárása |

### Érintéses kezelés (tablet, telefon)

- **Üres terület húzása egy ujjal:** görgeti a rajzlapot.
- **Elem érintése:** kijelöli az elemet.
- **Kijelölt elem húzása:** mozgatja az elemet.
- **Több elem kijelölése:** kapcsold be az eszköztáron a **Több elem** (*Multi-select*) módot — ilyenkor az elemek érintése hozzáadja/elveszi őket a kijelölésből, üres terület húzása pedig kijelölő keretet rajzol.
- **Keskeny képernyő (900 px alatt):** a szimbólumpaletta és a tulajdonságpanel becsukható fiókként működik, az eszköztár gombjaival nyithatók-csukhatók, így több hely marad a rajzlapnak.

---

## 4. Entitások kötése és állapotszabályok

### Milyen entitás mihez illik? (Alapértelmezett megjelenés)

Ha egy szimbólumhoz entitást kötsz, `state_rules` nélkül is automatikusan értelmes megjelenést kap a Home Assistant domain és `device_class` alapján:

| Entitás domain | Állapot / feltétel | Alapértelmezett megjelenés (`look`) | Tipikus elemek |
|---|---|---|---|
| `switch`, `input_boolean`, `fan`, `light` | `on` / `off` | `running` / `stopped` | Szivattyú, ventilátor, égő, fűtőpatron |
| `binary_sensor` (hibaosztály: `problem`, `safety`, `smoke`, `gas`, `moisture`, `heat`) | `on` / `off` | `fault` / `stopped` | Hibaérzékelő, gázérzékelő, vízbetörés, túlmelegedés |
| `binary_sensor` (egyéb osztály) | `on` / `off` | `running` / `stopped` | Áramláskapcsoló, kör aktív jelző |
| `valve`, `cover` | `open`, `opening` / `closed`, `closing` | `open` / `closed` | Motoros szelep, zsalu, VAV doboz |
| `climate` | `hvac_action` attribútum (`heating`, `cooling`, `idle`, `off`, `defrosting` → `defrost`), tartalék: `state == "off"` → `off` | A megfelelő `look` | Kazán, hőszivattyú, klíma, termosztát, padlófűtés |
| `water_heater` | `off` / egyéb | `off` / `idle` | HMV-tároló, bojler |
| `sensor`, `number` | Numerikus érték | Nincs külön szín (szabályok ajánlottak); értékfelirathoz (`label`) vagy szelepálláshoz (`position`, pl. 0–100%) ideális | Hőmérő, nyomásmérő, keverőszelep állás |

### Mikor érdemes `state_rules` szabályokat használni?

Állapotszabályra akkor van szükség, ha:
- **`sensor` vagy `number` értékét** határértékek alapján szeretnéd színezni (`above` / `below`, pl. puffer hőmérséklet > 65 °C → `warning`),
- egy **másik entitás** állapotától függő megjelenést akarsz (pl. hőszivattyúnál `binary_sensor.hoszivattyu_leolvasztas` `on` → `defrost`),
- egy **attribútumot** vizsgálnál (`attribute`), vagy egyedi `state` / `state_not` feltételt adnál meg,
- felülírnád az alapértelmezett megjelenést (pl. `switch.kazan_ego` `on` állapota `running` helyett `heating` legyen).

**Kiértékelési sorrend és elsőbbség:**
1. **Szimbólum saját riasztása (`alarm`):** ha aktív, **minden másnál erősebb** — piros `fault` megjelenés + `!` jelvény.
2. **Nem elérhető (`unavailable` / `unknown` / hiányzó entitás):** ha `options.show_unavailable: true` (alapértelmezés), szürke szaggatott körvonal és `?` jelvény (kivéve, ha egy szabály kifejezetten `unavailable: true` feltételre illeszkedik).
3. **`state_rules` lista:** fentről lefelé vizsgálja; **az első illeszkedő szabály nyer**. Egy szabály `when` blokkján belül minden megadott feltételnek egyszerre kell teljesülnie.
4. **Alapértelmezett megjelenés:** ha egyetlen szabály sem illeszkedett.

Példa `state_rules` használatára:

```yaml
- id: s_kazan
  type: boiler_gas
  x: 140
  y: 460
  entity: switch.kazan_ego
  name: Gázkazán
  state_rules:
    - when: { entity: binary_sensor.kazan_hiba, state: "on" }
      look: fault
    - when: { state: "on" }
      look: heating
```

### Kiegészítő kötések: `flow`, `manual`, `position`

- **Cső áramlás (`pipes[].flow`):** bármely entitás megadható. A csőben akkor fut az áramlás-animáció, ha az entitás állapota `on`, `open`, `opening`, vagy `0`-nál nagyobb szám (pl. térfogatáram-mérő).
- **Kézi üzemmód (`symbols[].manual`):** pl. `manual: { entity: input_boolean.kazan_kezi_uzem }`. Ha az entitás aktív (`on`), a szimbólumon kék kéz jelvény jelenik meg.
- **Szelep- vagy zsaluállás (`symbols[].position`):** motoros szelepeken (`valve_2way_motor`, `valve_3way_mix`), zsalun (`damper`) és VAV dobozon (`vav_box`) állássávot és százalékot mutat. Ha az entitás 0–100 közötti szám (vagy a `current_position` attribútum), automatikusan megjelenik; eltérő tartománynál vagy attribútumnál add meg: `position: { attribute: current_position, min: 0, max: 100 }`.

---

## 5. Kattintási műveletek és megerősítés

A szimbólumokon, értékfeliratokon és harangokon beállítható a `tap_action` (kattintás), a `hold_action` (hosszú nyomás) és a `double_tap_action` (dupla kattintás).

### Alapértelmezett műveletek

- **Entitáshoz kötött szimbólum vagy értékfelirat:** kattintásra és hosszú nyomásra **`more-info`** (a Home Assistant szokásos részletes ablaka), dupla kattintásra `none`.
- **Entitás nélküli szimbólum/felirat:** minden művelet `none`.
- **Harang (`bells`):** kattintásra **`alarm-list`** (a kártyán belüli riasztáslista), hosszú és dupla kattintásra `none`.

### Támogatott műveletek

| `action` | Mit csinál? |
|---|---|
| `more-info` | Megnyitja az entitás standard HA részletes ablakát (`entity` opcionálisan felülírható). |
| `toggle` | Átkapcsolja a kötött entitást (pl. `switch`, `valve`, `fan`, `light`). |
| `perform-action` | Tetszőleges Home Assistant szolgáltatást hív (`perform_action: "domain.service"`, `data`, `target`; a régebbi `call-service` név is elfogadott). |
| `navigate` | Másik dashboard nézetre ugrik (`navigation_path: "/lovelace/futes"`, `/` jellel kell kezdődnie). |
| `url` | Külső vagy belső `http://` / `https://` címet nyit meg (`url_path`). |
| `alarm-list` | Megnyitja a kártyán belüli riasztáslistát (harangnál annak saját listáját, más elemen a kártya teljes listáját). |
| `none` | Nem csinál semmit. |

### Megerősítés (`confirmation`) kritikus műveleteknél

Gépészeti beavatkozásoknál (pl. kazán vagy keringtető szivattyú leállítása) erősen ajánlott megerősítést kérni véletlen érintés ellen. Használhatsz egyszerű `confirmation: true` beállítást, vagy egyedi szöveget és felhasználói kivételeket (`exemptions`):

```yaml
- id: s_szivattyu
  type: pump
  x: 250
  y: 440
  entity: switch.kazan_kor1_szivattyu
  name: Kazánkör szivattyú
  tap_action:
    action: toggle
    confirmation:
      text: "Biztosan átkapcsolod a kazánkör szivattyúját?"
      exemptions:
        - user: 0123456789abcdef0123456789abcdef
  hold_action:
    action: more-info
```

---

## 6. Riasztások és nyugtázás

A riasztáskezelés három módon jeleníthető meg: **harangokkal** (`bells`), a **kártyafejléc összefoglaló harangjával** (`options.alarm_summary: true`), valamint egy-egy **szimbólum saját riasztásával** (`symbols[].alarm`).

![Riasztási nézet – világos téma](img/example-alarms-light.png)

![Riasztási nézet – sötét téma](img/example-alarms-dark.png)

### Harangok és fejléc-összefoglaló

- A `bells` listában bármennyi harangot elhelyezhetsz, egy harang akár 100 entitást is figyelhet.
- Ha `options.alarm_summary: true`, a kártya fejlécében megjelenik egy összefoglaló harang, amely a kártya összes harangjának és szimbólumának aktív riasztásait egyben számolja.
- **Harang állapotai (színnel és alakkal is megkülönböztetve):**
  - **Nincs riasztás:** halvány, üres körvonalas harang.
  - **Aktív (van nyugtázatlan):** piros, kitöltött harang, piros jelvény a darabszámmal, és villog (ha `options.alarm_blink: true` és a rendszerben nincs bekapcsolva a `prefers-reduced-motion`).
  - **Nyugtázott (hiba még fennáll, de mind nyugtázva):** piros, kitöltött harang a darabszámmal és egy **pipa** jelvénnyel, villogás nélkül.

### Szimbólum saját riasztása

Bármely szimbólumhoz köthető `alarm` entitás (rövid alakban vagy feltételekkel). Aktív riasztásnál a szimbólum piros `fault` megjelenést és villogó `!` jelvényt kap, amely minden más megjelenést felülír:

```yaml
symbols:
  - id: s_szivattyu
    type: pump
    x: 250
    y: 150
    entity: switch.kazan_kor1_szivattyu
    alarm: binary_sensor.kazan_kor1_szivattyu_hiba
  - id: s_nyomas
    type: pressure_sensor
    x: 560
    y: 308
    entity: sensor.futes_nyomas
    alarm:
      entity: sensor.futes_nyomas
      alarm_when: [{ below: 0.8 }, { above: 2.5 }]
```

### Mikor riaszt egy entitás?

- **Alapértelmezés (`alarm_when` nélkül):** akkor riaszt, ha az entitás `binary_sensor`, a `device_class`-a `problem`, `safety`, `smoke`, `gas`, `moisture` vagy `heat`, és az állapota `on`.
- **Egyedi feltételek (`alarm_when`):** egy vagy több feltétel adható meg (bármelyik teljesülése riasztást vált ki, legfeljebb 20 feltétel). **Fontos:** az `alarm_when` **felülírja** az alapértelmezett szabályt, nem kiegészíti.
- **Elérhetetlenség riasztásként (`alarm_unavailable: true`):** ha bekapcsolod, akkor az `unavailable`, `unknown` vagy hiányzó entitás is riasztást vált ki (alapból `false`).

### Riasztáslista és nyugtázás

- Harangra kattintva a rajz alatt, a kártyán belül nyílik meg a riasztáslista. Egy sor nevére kattintva megnyílik a szokásos `more-info` ablak.
- A **Nyugtáz** (vagy több nyugtázatlan elemnél a **Mind nyugtáz**) gomb leállítja a villogást és pipa jelvényt tesz a harangra.
- **Fontos tudnivalók a nyugtázásról:**
  - A nyugtázás **böngésző-munkamenethez kötött** (`sessionStorage`): a böngészőlap bezárásával elvész, és nem szinkronizálódik más eszközökre.
  - A nyugtázás **nem törli a hibát** a Home Assistantban és nem hív szolgáltatást — kizárólag a vizuális villogást csendesíti el.
  - Egy adott előfordulásra (állapot + `last_changed`) vonatkozik: ha a hiba elmúlik, majd később újra jelentkezik, a riasztás **ismét aktívként villog**.

---

## 7. Gyakori receptek

### 1) Egyszerű fűtőkör

A teljes lépésről lépésre útmutatót és a bemásolható YAML-t a [2. fejezetben](#2-első-rajz-percek-alatt) találod.

**Gyakorlati tippek:**
- A `pump` `tap_action` mezőjében kapcsold be a `confirmation: true` beállítást, hogy tableten ne lehessen véletlenül leállítani a keringtetést.
- A csöveken a `flow` mezőt kösd a szivattyú `switch` entitására, így egy pillantással látszik, merre folyik a fűtővíz.

---

### 2) Puffertartály réteghőmérsékletekkel

Egy puffertartály (`buffer_tank`) három réteghőmérséklet-felirattal (felső, középső, alsó), amelyek `state_rules` alapján színeződnek a hőmérséklettől függően:

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Puffertartály rétegződés
canvas: { width: 460, height: 280, background: card }
pipes:
  - { id: p_gen_s, medium: supply, points: [[80, 110], [190, 110]] }
  - { id: p_gen_r, medium: return, points: [[80, 170], [190, 170]] }
  - { id: p_load_s, medium: supply, points: [[270, 110], [380, 110]] }
  - { id: p_load_r, medium: return, points: [[270, 170], [380, 170]] }
symbols:
  - { id: s_puffer, type: buffer_tank, x: 230, y: 140, name: Puffertároló }
labels:
  - id: l_felso
    x: 230
    y: 105
    size: 14
    entity: sensor.puffer_felso_homerseklet
    precision: 1
    state_rules:
      - { when: { above: 65 }, look: warning }
      - { when: { above: 45 }, look: heating }
      - { when: { below: 30 }, look: cooling }
  - id: l_kozepso
    x: 230
    y: 142
    size: 14
    entity: sensor.puffer_kozepso_homerseklet
    precision: 1
    state_rules:
      - { when: { above: 45 }, look: heating }
      - { when: { below: 30 }, look: cooling }
  - id: l_also
    x: 230
    y: 178
    size: 14
    entity: sensor.puffer_also_homerseklet
    precision: 1
    state_rules:
      - { when: { above: 45 }, look: heating }
      - { when: { below: 30 }, look: cooling }
texts:
  - { id: t_puffer, x: 230, y: 222, text: Puffertároló, size: 13, anchor: middle }
```

---

### 3) Hőszivattyús hibrid rendszer

A tárolóban találsz egy teljes, kipróbálható hibrid fűtési sémát: [examples/hybrid-heating.yaml](../examples/hybrid-heating.yaml).

![Hibrid fűtési séma – világos téma](img/example-hybrid-light.png)

![Hibrid fűtési séma – sötét téma](img/example-hybrid-dark.png)

**Felépítése:**
- **Hőtermelők (bal oldal):** monoblokk hőszivattyú (`heat_pump_monoblock`, leolvasztás és hiba `state_rules` szabályokkal) és gázkazán (`boiler_gas`, kézi üzemmód jelvénnyel és megerősített szivattyúkapcsolással).
- **Központi egység (középen):** puffertároló (`buffer_tank`) felső és alsó hőmérséklet-felirattal, tágulási tartály (`expansion_vessel`), rendszernyomás-mérő (`pressure_sensor`) és közös előremenő/visszatérő gyűjtő.
- **Fogyasztók (jobb oldal):** HMV-tároló (`dhw_tank`) töltőszeleppel, keverőszelepes padlófűtési kör (`valve_3way_mix` pozíciósávval + `pump` + `floor_heating`), valamint radiátoros zóna (`valve_2way_motor` + `radiator` + `thermostat`).
- **Riasztáskezelés:** összefoglaló harang a fejlécben (`options.alarm_summary: true`), két külön harang (hőtermelők hibái és rendszernyomás határérték-figyelés), valamint a hibrid vezérlő saját `alarm` kötése (`alarm_unavailable: true`).

---

### 4) Légkezelő (AHU)

Egy hővisszanyerős légkezelő alapelrendezése zsalukkal (`damper`), szűrőkkel (`filter`), forgódobos hővisszanyerővel (`heat_recovery_wheel`), utófűtő kaloriferrel (`heating_coil`), befúvó és elszívó ventilátorral (`fan`), légcsatornákkal (`air_supply`, `air_extract`) és hőmérséklet-feliratokkal:

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Légkezelő (AHU)
canvas: { width: 820, height: 320, background: card }
pipes:
  - { id: p_friss, medium: air_supply, flow: fan.legkezelo_befuvo, points: [[50, 120], [115, 120]] }
  - { id: p_szuro_hrv, medium: air_supply, flow: fan.legkezelo_befuvo, points: [[145, 120], [205, 120]] }
  - { id: p_hrv_be, medium: air_supply, flow: fan.legkezelo_befuvo, points: [[235, 120], [320, 120]] }
  - { id: p_hrv_kal, medium: air_supply, flow: fan.legkezelo_befuvo, points: [[360, 120], [450, 120]] }
  - { id: p_kal_vent, medium: air_supply, flow: fan.legkezelo_befuvo, points: [[490, 120], [570, 120]] }
  - { id: p_befuvo, medium: air_supply, flow: fan.legkezelo_befuvo, points: [[630, 120], [770, 120]] }
  - { id: p_elszivo, medium: air_extract, flow: fan.legkezelo_elszivo, points: [[770, 180], [630, 180]] }
  - { id: p_vent_szuro, medium: air_extract, flow: fan.legkezelo_elszivo, points: [[570, 180], [485, 180]] }
  - { id: p_szuro_hrv_e, medium: air_extract, flow: fan.legkezelo_elszivo, points: [[455, 180], [360, 180]] }
  - { id: p_hrv_zsalu, medium: air_extract, flow: fan.legkezelo_elszivo, points: [[320, 180], [205, 180]] }
  - { id: p_kidobott, medium: air_extract, flow: fan.legkezelo_elszivo, points: [[175, 180], [50, 180]] }
symbols:
  - { id: s_zsalu_friss, type: damper, x: 130, y: 120, entity: valve.legkezelo_friss_zsalu, name: Frisslevegő zsalu }
  - { id: s_szuro_be, type: filter, x: 220, y: 120, entity: binary_sensor.legkezelo_szuro_csere, name: Befúvó szűrő }
  - { id: s_hrv, type: heat_recovery_wheel, x: 340, y: 150, entity: switch.legkezelo_hovisszanyero, name: Hővisszanyerő }
  - { id: s_kalorifer, type: heating_coil, x: 470, y: 120, entity: valve.legkezelo_utofuto_szelep, name: Utófűtő kalorifer }
  - { id: s_vent_be, type: fan, x: 600, y: 120, entity: fan.legkezelo_befuvo, name: Befúvó ventilátor }
  - { id: s_vent_el, type: fan, x: 600, y: 180, mirror: true, entity: fan.legkezelo_elszivo, name: Elszívó ventilátor }
  - { id: s_szuro_el, type: filter, x: 470, y: 180, name: Elszívó szűrő }
  - { id: s_zsalu_ki, type: damper, x: 190, y: 180, entity: valve.legkezelo_kidobott_zsalu, name: Kidobott zsalu }
labels:
  - { id: l_friss_t, x: 80, y: 98, size: 13, entity: sensor.legkezelo_friss_homerseklet, precision: 1 }
  - { id: l_befuvo_t, x: 710, y: 98, size: 13, entity: sensor.legkezelo_befuvo_homerseklet, precision: 1 }
  - { id: l_elszivo_t, x: 710, y: 212, size: 13, entity: sensor.legkezelo_elszivo_homerseklet, precision: 1 }
  - { id: l_kidobott_t, x: 100, y: 212, size: 13, entity: sensor.legkezelo_kidobott_homerseklet, precision: 1 }
texts:
  - { id: t_friss, x: 50, y: 74, text: Friss levegő →, size: 12 }
  - { id: t_befuvo, x: 770, y: 74, text: Befújt →, size: 12, anchor: end }
  - { id: t_elszivo, x: 770, y: 236, text: ← Elszívott, size: 12, anchor: end }
  - { id: t_kidobott, x: 50, y: 236, text: ← Kidobott, size: 12 }
```

---

## 8. Hibaelhárítás

### A kártya hibalistájának értelmezése

A kártya hibás konfiguráció esetén sem omlik össze: kirajzolja az érvényes elemeket, és a hibás mezőkről listát mutat `útvonal` (pl. `symbols[2].tap_action`) és hibakód megjelöléssel.

| Hibakód | Mit jelent? | Mit javíts? |
|---|---|---|
| `not_object` | A kártya konfigurációja nem YAML objektum. | Ellenőrizd a kártya YAML szerkezetét (kulcs-érték pároknak kell lenniük). |
| `internal` | Belső hiba történt a feldolgozás közben. | Ellenőrizd a böngésző konzolját, és ha ismétlődik, nyiss hibajegyet. |
| `unsupported_schema` | A `schema` értéke magasabb, mint amit ez a verzió ismer. | Frissítsd a HVAC Drawer kártyát, vagy állítsd `schema: 1`-re. |
| `bad_value` | Érvénytelen érték egy választható mezőben (az alapérték lépett életbe). | Ellenőrizd a megnevezett mező típusát (szám, logikai érték, szöveg, attribútumnév). |
| `bad_list` | A mezőnek listának kellene lennie (`pipes`, `symbols`, `labels`, `texts`, `bells`, `state_rules`). | Használj YAML listát (`- ...` vagy `[...]`). |
| `bad_element` | Egy lista eleme nem objektum (kimaradt). | Minden listaelem kulcs-érték objektum legyen (pl. `- id: s1, ...`). |
| `too_many` | Túllépted a korlátot (max. 500 elem listánként / csőpont, 100 entitás harangonként, 20 `alarm_when`, 50 `state_rules`). | Csökkentsd az elemek vagy pontok számát. |
| `dup_id` | Két elemnek azonos az `id`-je ugyanabban a listában (a második automatikus azonosítót kapott). | Adj egyedi `id`-t az elemeknek. |
| `bad_type` | Hiányzó vagy érvénytelen formátumú `type` egy szimbólumnál (elem kimaradt). | Add meg a szimbólum érvényes típusát (pl. `type: pump`). |
| `unknown_type` | Nem létező szimbólumtípus (elem kimaradt). | Ellenőrizd az elírást a [docs/CONFIG.md](CONFIG.md#12-szimbólumtípusok) listájában. |
| `bad_coord` | Hiányzó vagy nem szám `x` / `y` koordináta (elem kimaradt). | Adj meg érvényes számokat `x` és `y` értéknek. |
| `bad_points` | A cső `points` mezője hiányzik vagy kevesebb mint két `[x, y]` pontot tartalmaz (cső kimaradt). | Adj meg legalább két koordinátapárt: `points: [[0, 0], [100, 0]]`. |
| `bad_entity` | Érvénytelen entitásazonosító formátum. | Használj `domain.objektum` alakot (csak kisbetű, szám, `_`, pl. `switch.kazan_kor1_szivattyu`). |
| `bad_when` | Érvénytelen vagy üres `when` / `alarm_when` feltétel (szabály kimaradt). | Adj meg legalább egy érvényes feltételkulcsot (`state`, `state_not`, `above`, `below`, `unavailable`). |
| `bad_look` | Ismeretlen `look` érték egy állapotszabályban (szabály kimaradt). | Használj érvényes értéket (`running`, `stopped`, `fault`, `warning`, `manual`, `unavailable`, `open`, `closed`, `heating`, `cooling`, `defrost`, `idle`, `off`). |
| `bad_action` | Érvénytelen vagy nem engedélyezett művelet (alapművelet lépett életbe). | Ellenőrizd az `action` nevét, a `/`-rel kezdődő `navigation_path`-ot vagy a `http(s)` URL-t. |
| `bad_color` | Érvénytelen vagy nem biztonságos CSS szín (alapszín lépett életbe). | Használj `#rrggbb`, `rgb(...)`, `hsl(...)`, `var(--...)` vagy szabványos CSS színnevet. |
| `no_entities` | A harangnak nincs egyetlen érvényes entitása sem (harang kimaradt). | Adj meg legalább egy érvényes entitást a harang `entities` listájában. |
| `alarm_always_available` | Figyelmeztetés: az `alarm_when: { unavailable: false }` feltétel más összehasonlítás nélkül mindig riaszt, amikor az entitás elérhető (a feltétel érvényben marad). | Ha az elérhetetlenségre akarsz riasztani, használj `alarm_unavailable: true` vagy `alarm_when: { unavailable: true }` beállítást; egyébként adj hozzá `state`/`above`/`below` feltételt. |
| `bad_custom_id` | Érvénytelen vagy foglalt saját szimbólum-azonosító (`custom_symbols`). | Használj kisbetűs, számokat és `_` karaktert tartalmazó, egyedi azonosítót. |
| `bad_svg` | A megadott saját SVG nem érvényes vagy túl nagy (> 32 KiB / > 400 elem). | Tisztítsd meg az SVG fájlt (pl. egyszerű vektoros rajz, nincs DOCTYPE/CDATA), és tartsd 32 KiB alatt. |
| `svg_removed` | A biztonsági szűrő nem engedélyezett elemeket/attribútumokat távolított el a saját SVG-ből (pl. `<script>`, `style`, külső hivatkozás). | Tájékoztató figyelmeztetés: a megtisztított szimbólum ettől még működik; ha hiányzik egy részlet, alakítsd egyszerű SVG alakzatokra (`path`, `rect`, `circle`, `line`). |

### „Nem jelenik meg a kártya” / `Custom element doesn't exist: hvac-drawer-card`

1. Ellenőrizd a **Beállítások → Irányítópultok → ⋮ → Erőforrások** listában, hogy szerepel-e a `/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js` (vagy kézi telepítésnél `/local/ha-hvac-drawer.js`) **JavaScript modul** típussal.
2. Ha a HACS-ból telepítetted és nincs meg a fájl, töltsd le újra a HACS-ban (**Újraletöltés** / *Redownload*).
3. Ürítsd a böngésző gyorsítótárát (`Ctrl+Shift+R`), mobilon pedig a **Home Assistant Companion App** beállításaiban töröld a webes gyorsítótárat (*Troubleshooting → Reset frontend cache*), majd indítsd újra az alkalmazást.

### Szürke, szaggatott elem (`unavailable`)

Ha egy szimbólum szaggatott körvonalat és `?` jelet kap, vagy egy felirat `—` / nem elérhető állapotot mutat:
- Ellenőrizd, hogy nincs-e elírva az entitás neve (a Fejlesztői eszközök → Állapotok nézetben ellenőrizhető).
- Ellenőrizd, hogy maga az entitás elérhető-e a Home Assistantban (nincs-e `unavailable` vagy `unknown` állapotban).
- Ha tudatosan nem szeretnéd kiemelni a nem elérhető állapotot, állítsd `options.show_unavailable: false`-ra.

### YAML import hibák a grafikus szerkesztőben

- **Behúzás és tabulátor:** a YAML csak szóközöket fogad el behúzásra, tabulátor (`Tab`) karaktert nem.
- **Nem támogatott YAML elemek:** a beépített YAML-olvasó biztonsági okokból nem fogad el horgonyokat (`&`), aliasokat (`*`), tageket (`!include`, `!secret`) és többdokumentumos (`---`) fájlokat.
- **Méretkorlát:** az importált szöveg vagy fájl legfeljebb **512 KiB** lehet.

---

## 9. GYIK és további dokumentáció

**Hová menti a kártya a rajzot?**
Közvetlenül a Home Assistant dashboard konfigurációjába (a kártya saját YAML/JSON blokkjába). Nem hoz létre külső fájlt és nem igényel külön backend integrációt.

**Működik internetkapcsolat nélkül (helyi hálózaton)?**
Igen. A kártya **egyetlen külső hálózati kérést sem indít** (nincs CDN, nincs külső betűtípus, nincs analitika); kizárólag a Home Assistant `hass` objektumával kommunikál.

**Hogyan kapcsolhatom ki az animációkat falitableten?**
Állítsd `options.animations: false`-ra (ez leállítja a csőáramlást és a forgó ventilátorokat), és ha a riasztás villogását is ki szeretnéd kapcsolni, add hozzá az `options.alarm_blink: false` sort. Az operációs rendszer `prefers-reduced-motion` beállítását a kártya automatikusan tiszteletben tartja.

**Milyen nyelven jelenik meg a kártya és a szerkesztő?**
A Home Assistant felhasználói nyelvét követi (`hass.locale.language`). Beépítve **magyar** és **angol** nyelvet tartalmaz (más nyelveknél angol a tartalék).

**Miért nem marad meg a riasztás nyugtázása új böngészőlapon vagy más eszközön?**
A nyugtázás tudatosan a böngésző `sessionStorage` tárában él, mert a kártya nem módosít HA entitást és nem hív szolgáltatást nyugtázáskor. Ugyanazon a böngészőlapon lévő több kártya viszont közösen látja a nyugtázást.

**Hol találom az összes szimbólum nevét és csatlakozási pontját?**
A grafikus szerkesztő bal oldali palettáján keresővel azonnal látod mind a 91 beépített szimbólumot, a pontos típusneveket és port-koordinátákat pedig a referencia tartalmazza.

**Importálhatok saját SVG szimbólumot?**
Igen. A grafikus szerkesztő palettáján az **SVG szimbólum importálása…** gombbal (vagy YAML-ban a `custom_symbols` listában) legfeljebb 30 saját szimbólumot vehetsz fel (egyenként max. 32 KiB). A beépített engedélylistás szűrő minden nem biztonságos részt (`<script>`, eseménykezelők, külső URL-ek, `<foreignObject>`) eltávolít, és az `active` színkulcsszóval a saját rajz is követi az entitás állapotát.

**Használható a séma Tessera ESP32 kijelzőn?**
Igen, kétféleképpen.

*Ajánlott: Küldés a kijelzőre.* A rajzszerkesztő eszköztárának **Küldés a kijelzőre** gombja kész háttérképet készít a rajzból (sötét és világos változatban, pontosan a csempe méretében), és a HVAC Drawer **integrációnak** adja át. A képen a szimbólumok, csövek és feliratok állnak, az értékeket, állapotjeleket, nyilakat és a harangot a Home Assistant frissíti rajta.

1. Telepítsd és add hozzá a HVAC Drawer integrációt, a kijelzőre pedig a hozzá való Tessera plugint (mindkettő külön tárolóban van).
2. Nyisd meg a rajzot a grafikus szerkesztőben, és kattints a **Küldés a kijelzőre** gombra. Küldeni csak rendszergazda tud.
3. Adj nevet, és válaszd ki a méretet egy gyorsgombbal (1228 × 685 – az üres, teljes oldalas csempe belseje 1280 × 800-as kijelzőn, ez az alapérték –, 480 × 480, 800 × 480, 1280 × 800), vagy írd be a szélességet és a magasságot (200–1280 képpont). A pontos méretet az üres csempe kiírja.
4. Nézd meg az előnézetet és a **Tudnivalók** listáját: itt látszik, mi került arrébb, mi nem fért el, és melyik művelet nem működik a kijelzőn. Ha egy érték várhatóan nem fér a kijelzőn a dobozába (például `-12,5 °C`), erre is figyelmeztet. Ez becslés a kijelző betűkészletével (Roboto, 14, 18 és 24 képpont) és a legrosszabb esettel (előjel és számjegyek), a küldést nem akadályozza.
5. Kattints a **Küldés** gombra, majd a Tesserában válaszd ki a kiírt `image.…` entitást.

Ugyanazzal a névvel újra elküldve a rajz felülíródik; ilyenkor a panel előre mutatja a változást (például „+2 érték, −1 kapcsoló”, méret- és névváltozás). Hogy melyik entitás, szabály vagy rajzelem változott, azt az integráció nem teszi közzé, ezért az összefoglaló csak az élő elemek számát és helyét, a méretet és a nevet veti össze. A kijelzőn csak a kifejezetten beállított `toggle` koppintás működik; navigálás, hosszú vagy dupla érintés, felugró adatlap és riasztásnyugtázás nincs. A szöveges állapotok lefordítatlanul jelennek meg (például `on`). Az átadott adatok leírása: [docs/DISPLAY.md](DISPLAY.md).

*Régebbi módszer: kompakt séma.* Integráció nélkül, egyszerűsített jelekkel működik. Az **Import / Export** ablakban a **Tessera – régebbi módszer (kompakt séma, v3)** formátumot választva `hvac-tessera-v3` séma és `e1`–`e18` entitás-kiosztás készül a Tessera 1280 bájtos opciókorlátjához igazítva. A séma legfeljebb 64 karakteres sorokból áll: ezeket a Tessera csempéjének `schema` listájába kell bemásolni, soronként egy elembe, ugyanabban a sorrendben (a **Teljes séma másolása egyben** gomb az összes sort egyszerre teszi a vágólapra). A rajzot a külön tárolóban elérhető natív LVGL plugin (`tessera-hvac-drawer`, a Tesserában *Plugins → Add with a link*; a `v3` sémához legalább a 0.4.0-s változat kell) jeleníti meg. Ha a plugint linkkel adtad hozzá, új változat után a Tessera *Plugins* oldalán frissíteni kell. Részletek: [docs/TESSERA.md](TESSERA.md).

**Bírja a kártya a 100+ elemes nagy sémákat falitableten is?**
Igen. A kártya diff alapon frissít: a `hass` setter csak a kötött entitások változásakor nyúl a DOM-hoz, és csak az érintett elemeket frissíti (a nem érintett HA entitások frissítése 0 újrarajzolást okoz). A 142 elemes, 4× CPU-lassítással mért falitablet tesztben (768×1024 px) az 1 másodperces frissítések átlagosan ~0,5 ms alatt futnak le.

**Miért nem található meg a kártya a HACS alapértelmezett tárolói között?**
Tulajdonosi döntés alapján a tároló nem kerül beküldésre a HACS alapértelmezett listájára; továbbra is egyéni tárolóként (*Custom repository*, kategória: *Dashboard*) telepíthető és frissíthető a HACS-ban.

**Kompatibilis marad a régi YAML konfigurációm újabb 1.x verziókkal?**
Igen. A `schema: 1` konfigurációs séma rögzített az 1.x verziókhoz: minden v0.1–v0.5 konfiguráció változtatás nélkül működik, az ismeretlen kulcsok nem okoznak hibát, és a jövőbeli sémaváltások automatikus migrációval (`migrateConfig`) történnek.

### További dokumentáció

- [Konfigurációs referencia (`docs/CONFIG.md`)](CONFIG.md) — minden kulcs, szabály, szimbólum-port és hibakód részletes leírása
- [Szimbólumkészlet (`docs/SYMBOLS.md`)](SYMBOLS.md) — az összes beépített szimbólum vizuális és technikai leírása
- [Küldés a kijelzőre, adatformátum (`docs/DISPLAY.md`)](DISPLAY.md) — a kártya, az integráció és a Tessera plugin közös leírása
- [Tessera kijelzők, régebbi módszer (`docs/TESSERA.md`)](TESSERA.md) — kompakt séma specifikáció (`hvac-tessera-v3`) ESP32 kijelzőkhöz
- [Példák (`examples/`)](../examples/) — kipróbálható teljes konfigurációk (pl. `hybrid-heating.yaml`)

---

## English guide

Welcome to the **HVAC Drawer** (`custom:hvac-drawer-card`) user guide (**schema 1**, 1.0). All entity names in this guide are fictional examples — replace them with your own Home Assistant entities.

### 1. Installation, updates & removal

- **HACS (recommended):**
  1. Go to **HACS → ⋮ (top right) → Custom repositories**.
  2. Add `https://github.com/nomadbeni/ha-hvac-drawer` with category **Dashboard** (older HACS: *Lovelace*).
  3. Find **HVAC Drawer**, click **Download**, then hard-refresh your browser (`Ctrl+Shift+R`).
  4. Verify the resource under **Settings → Dashboards → ⋮ → Resources**: `/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js` (**JavaScript Module**).
- **Manual:** copy `dist/ha-hvac-drawer.js` to `config/www/ha-hvac-drawer.js` and add `/local/ha-hvac-drawer.js` as a **JavaScript Module** resource.
- **Updates:** update via HACS and clear your browser / Companion App cache.
- **Removal:** remove all `HVAC Drawer` cards from your dashboards, remove the integration in HACS, and confirm the resource entry is gone.

### 2. Quick start

1. Edit your dashboard → **+ Add Card** → select **HVAC Drawer** → click **Open drawing editor**.
2. Drag symbols from the left palette (91 built-in symbols in 7 categories with accent-insensitive search) onto the canvas — for example `boiler_gas`, `valve_3way_mix`, `pump`, `temp_sensor`, and `radiator`.
3. Press **`P`** to draw right-angled pipes (`supply` red, `return` blue); clicking a green symbol port snaps and finishes the pipe automatically.
4. Press **`L`** to place a live value label above the temperature sensor.
5. Switch to Select (**`V`**), click each item, and pick its Home Assistant entity from the property panel suggestions (e.g., `climate.gazkazan`, `switch.kazan_kor1_szivattyu`, `valve.futes_keveroszelep`, `sensor.futes_eloremeno_homerseklet`).
6. Click **Done** in the editor, then **Save** in the Home Assistant card dialog.

### 3. Graphical editor & keyboard shortcuts

- Moving a symbol automatically moves connected pipe endpoints while keeping right angles.
- Double-click a pipe vertex to delete it (min. 2 points); double-click a pipe segment to insert a new vertex.
- Undo / redo supports up to **100 steps** (`Ctrl+Z` / `Ctrl+Y`).
- Import / export supports **YAML** and **JSON** up to **512 KiB** (YAML anchors, aliases, tags, and multi-document files are rejected for safety).
- Built-in help opens with the **`?`** toolbar button, **`F1`**, or **`?`**.
- **Touch (tablet/phone):** drag empty space to pan, tap to select, drag a selected item to move, enable **Multi-select** mode to add/remove items or draw a selection box; below 900 px the palette and property panel collapse into drawers.

| Shortcut | Action |
|---|---|
| `V` / `P` / `L` / `T` / `B` | Select / Pipe / Label / Text / Bell tool |
| `R` / `M` / `+` / `-` | Rotate 90° / Mirror / Scale up / Scale down |
| Arrows / `Shift`+Arrows | Move by 1 grid step / 1 canvas unit |
| `Alt` (while dragging) | Temporarily disable grid and port snapping |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Ctrl+C` / `X` / `V` / `D` / `A` | Copy / Cut / Paste / Duplicate / Select all |
| `Delete` / `Backspace` | Delete selection |
| `Enter` / `Escape` | Finish pipe / Cancel or clear selection |
| `Ctrl` + scroll wheel | Zoom canvas |
| `?` or `F1` | Open / close built-in help |

### 4. Entity binding & `state_rules`

Without `state_rules`, symbols use automatic default looks:
- `switch`, `input_boolean`, `fan`, `light`: `on` → `running`, `off` → `stopped`
- `binary_sensor`: safety/fault classes (`problem`, `safety`, `smoke`, `gas`, `moisture`, `heat`) `on` → `fault`; others `on` → `running`, `off` → `stopped`
- `valve`, `cover`: `open`/`opening` → `open`, `closed`/`closing` → `closed`
- `climate`: uses `hvac_action` (`heating`, `cooling`, `idle`, `off`, `defrosting` → `defrost`), fallback `state == "off"` → `off`
- `water_heater`: `off` → `off`, otherwise `idle`
- `sensor`, `number`: ideal for `labels`, `position` (0–100% bar on motorized valves/dampers), or `state_rules` with `above` / `below`

Rules in `state_rules` are evaluated top-to-bottom (first match wins). A symbol's own active `alarm` overrides every other look; `unavailable` is shown as dashed grey with `?` unless `options.show_unavailable: false`. Additional bindings: pipe `flow` (animates on `on`, `open`, `opening`, or numeric `> 0`), symbol `manual` (blue hand badge), and `position` (valve/damper bar).

### 5. Click actions & confirmation

- **Defaults:** entity-bound symbol/label → `more-info` (tap & hold); bell → `alarm-list` (tap).
- **Supported actions:** `more-info`, `toggle`, `perform-action`, `navigate`, `url`, `alarm-list`, `none`.
- **Confirmation:** protect critical controls (such as boiler or pump switches) with `confirmation: true` or `{ text: "Confirm action?", exemptions: [{ user: "<user_id>" }] }`.

### 6. Alarms & acknowledgement

- Add `bells` to monitor up to 100 entities per bell, enable `options.alarm_summary: true` for a header summary bell, or bind `symbols[].alarm` for an on-symbol red `fault` + `!` badge.
- **Default alarm condition:** `binary_sensor` with device class `problem`, `safety`, `smoke`, `gas`, `moisture`, or `heat` in state `on`. Custom `alarm_when` replaces the default; `alarm_unavailable: true` treats unavailable/missing entities as alarms.
- **Acknowledgement:** click a bell to open the in-card alarm list and acknowledge alarms to stop blinking (a check mark badge appears). Acknowledgement is stored per browser tab in `sessionStorage`, does **not** clear the fault or call any HA service, and resets if the fault clears and reoccurs.

### 7. Troubleshooting & error codes

- **`Custom element doesn't exist: hvac-drawer-card`:** verify the resource URL (`/hacsfiles/ha-hvac-drawer/ha-hvac-drawer.js`, JavaScript Module), redownload in HACS if missing, and clear browser / Companion App frontend cache.
- **Invalid config:** the card never crashes; it renders valid elements and lists errors using codes: `not_object`, `internal`, `unsupported_schema`, `bad_value`, `bad_list`, `bad_element`, `too_many`, `dup_id`, `bad_type`, `unknown_type`, `bad_coord`, `bad_points`, `bad_entity`, `bad_when`, `bad_look`, `bad_action`, `bad_color`, `no_entities`, `alarm_always_available`, `bad_custom_id`, `bad_svg`, `svg_removed`.
- **YAML import errors:** use spaces (no tabs), stay under 512 KiB, and avoid YAML anchors, aliases, tags, or multi-document files.

### 8. Custom SVG symbols & Tessera ESP32 export

- **Custom SVG symbols (`custom_symbols`):** import up to 30 custom SVG icons (≤ 32 KiB each) from the editor palette (*Import SVG symbol…*) or in YAML. An allow-list sanitizer strips scripts, event handlers, `<foreignObject>`, and external URLs; use `fill="active"` / `stroke="active"` to make your icon react to entity state colors.
- **Send to display (recommended for Tessera ESP32 displays):** the **Send to display** button of the drawing editor turns the drawing into a finished background picture (dark and light, exactly the size of the tile) and hands it to the HVAC Drawer **integration**, which keeps the values, state marks, arrows and the bell on it up to date. Install and add the integration, and install the matching Tessera plugin on the display (both live in separate repositories). Enter a name, choose the size with a quick button (1228 × 685 – the inside of an empty full page tile on a 1280 × 800 screen, the default –, 480 × 480, 800 × 480, 1280 × 800) or type width and height (200–1280 pixels; the empty tile shows its exact size), check the preview and the **Please note** list (it also warns when a value will probably not fit its box on the display, e.g. `-12.5 °C`: an estimate with the display's font, Roboto 14/18/24 px, and a worst case of sign and digits; it does not block sending), press **Send** (administrators only), then choose the `image.…` entity it names in Tessera. Sending again under the same name overwrites the drawing; the panel then shows what changes beforehand (e.g. “+2 values, −1 switches”, size and name). Which entity, rule or drawing element changed is not published by the integration, so the summary only compares the number and places of the live elements, the size and the name. On the display only an explicit `toggle` tap works; navigation, hold, double tap, the more-info dialog and alarm acknowledgement do not, and text states are shown untranslated. Data format: [docs/DISPLAY.md](DISPLAY.md).
- **Compact schematic (older method, no integration needed):** in the editor's **Import / Export** dialog, select **Tessera – older method (compact schematic, v3)** to generate a `hvac-tessera-v3` schema and `e1`–`e18` entity assignments fitting the 1280 B Tessera `OPTIONS_BYTES` cap. The schema comes as lines of at most 64 characters: paste them into the Tessera tile's `schema` list, one line per item, in the same order (**Copy the whole schema in one piece** puts all lines on the clipboard at once). The companion native LVGL plugin (`tessera-hvac-drawer`, in Tessera: *Plugins → Add with a link*; the `v3` schema needs version 0.4.0 or newer) draws it. A plugin added by link must be updated on the Tessera *Plugins* page after a new version. See [docs/TESSERA.md](TESSERA.md).

### 9. FAQ

- **Where is the drawing stored?** Directly inside the Lovelace card's YAML/JSON configuration — no external files or backend integration required.
- **Does it work offline (local network only)?** Yes. The card makes **zero** external network requests (no CDN, no external fonts, no analytics) and talks only through the Home Assistant `hass` object.
- **How does it perform on wall tablets with 100+ elements?** Updates are strictly diff-based: unrelated HA entity updates cause 0 redraws, and only elements bound to changed entities update. In a 142-element benchmark (768×1024 px, 4× CPU throttling), 1-second ticks average ~0.5 ms. Disable animations with `options.animations: false` and `options.alarm_blink: false` if desired; `prefers-reduced-motion` is always respected.
- **Is it accessible by keyboard and screen readers?** Yes. All interactive elements expose `role="button"`, `tabindex="0"`, localized `aria-label` (entity name + state), and `Enter`/`Space` activation; decorative SVG layers are marked `aria-hidden="true"`; states never rely on color alone (badges, outlines, underlines, check marks).
- **Why is it not in the HACS default repositories?** By owner decision, the card stays installable via HACS **Custom repositories** (*Dashboard* category) rather than being submitted to the HACS default list.
- **Will my v0.x configuration keep working in 1.x?** Yes. `schema: 1` is frozen for 1.x; older v0.1–v0.5 configs work unchanged, unknown keys are ignored safely, and future breaking schema changes will use automatic migration (`migrateConfig`).

### Further documentation

- [Configuration reference (`docs/CONFIG.md`)](CONFIG.md)
- [Symbol library (`docs/SYMBOLS.md`)](SYMBOLS.md)
- [Send to display, data format (`docs/DISPLAY.md`)](DISPLAY.md)
- [Tessera ESP32 displays, older method (`docs/TESSERA.md`)](TESSERA.md)
- [Examples (`examples/`)](../examples/)
