# HVAC Drawer – Teljes, képes funkció- és beállítási útmutató

> **Verzió:** `v1.7.1` (`schema: 1`, 1.x kompatibilitási garanciával) · **Licenc:** MIT · **Futásidejű függőség:** nincs (100% vanília Web Components, külső hálózati kérés nélkül).
>
> *Megjegyzés:* A kódot és a leírásokat teljes egészében MI készítette, a kiadások előtt egy másik, független MI ellenőrzi. A képeken látható minden entitásnév és adat kitalált példa.

---

## Tartalomjegyzék

1. [Áttekintés és alapelvek](#1-áttekintés-és-alapelvek)
2. [Legfelső szintű kártyabeállítások](#2-legfelső-szintű-kártyabeállítások)
3. [A 3 szimbólumstílus összehasonlítása (`symbol_style`)](#3-a-3-szimbólumstílus-összehasonlítása)
4. [Szimbólumok (`symbols`) – minden beállítási lehetőség](#4-szimbólumok-symbols--minden-beállítási-lehetőség)
5. [Állapotok (`look`), alapértelmezett szabályok és `state_rules`](#5-állapotok-look-alapértelmezett-szabályok-és-state_rules)
6. [Mind a 92 beépített szimbólum katalógusa](#6-mind-a-92-beépített-szimbólum-katalógusa)
7. [Saját SVG szimbólumok (`custom_symbols`)](#7-saját-svg-szimbólumok-custom_symbols)
8. [Csővezetékek (`pipes`) és közegszínek](#8-csővezetékek-pipes-és-közegszínek)
9. [Értékfeliratok (`labels`) és Trend mini-grafikon (`sparkline`)](#9-értékfeliratok-labels-és-trend-mini-grafikon-sparkline)
10. [Szabad szövegek (`texts`)](#10-szabad-szövegek-texts)
11. [Riasztáskezelés (`bells`, `alarm`, nyugtázás)](#11-riasztáskezelés-bells-alarm-nyugtázás)
12. [Kattintási műveletek és megerősítés](#12-kattintási-műveletek-és-megerősítés)
13. [Grafikus szerkesztő (rajzfelület, sablonok, billentyűk)](#13-grafikus-szerkesztő)
14. [Küldés Tessera / ESP32 kijelzőre (`hvac-display` 3 béta & `v3`)](#14-küldés-tessera--esp32-kijelzőre)
15. [Mintarendszerek (egyszerű és hibrid fűtés)](#15-mintarendszerek)
16. [Hibakódok táblázata](#16-hibakódok-táblázata)

---

## 1. Áttekintés és alapelvek

A **HVAC Drawer** (`custom:hvac-drawer-card`) egy Home Assistant Lovelace kártya gépészeti folyamatábrák (fűtés, hűtés, légtechnika, HMV) rajzolására és élő megjelenítésére:

- **Offline, biztonságos működés:** semmilyen külső hálózati kérés nincs (nincs CDN, külső font vagy analitika). Minden kommunikáció a HA `hass` objektumán zajlik (`hass.states`, `hass.callService`, `hass.callWS`, `hass-action`, `hass-more-info`).
- **Rétegek sorrendje (alulról felfelé):** `pipes` → `symbols` → `labels` → `texts` → `bells`.
- **Hibatűrő feldolgozás:** hibás kötelező mezőnél csak az érintett elem marad ki, opcionális hibás mezőnél az alapérték lép életbe. A többi elem mindig kirajzolódik, és a hibák listaként megjelennek (max. 200 tétel, az első 50 felsorolva).
- **Képernyőolvasó és színtévesztés-támogatás:** az állapotot nemcsak szín, hanem alak/jel is mutatja (pl. `!` hiba, `?` nem elérhető, kéz ikon kézi üzem, pipa nyugtázott harang). Kattintható elemeken `role="button"`, `tabindex="0"`, `aria-label`, `Enter` / `Space` támogatott.
- **Teljesítmény:** diff alapú frissítés – a `hass` setter csak a kötött entitások változásakor, és csak az érintett elemet rajzolja újra. 142 elemnél és 4× lassított CPU mellett átlagosan ~0,48 ms / tick.
- **Nyelv:** automatikusan követi a `hass.locale.language` beállítást (**magyar** és **angol**; egyéb nyelvnél angol tartalék).

---

## 2. Legfelső szintű kártyabeállítások

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Kazánkör
canvas:
  width: 1200
  height: 700
  grid: 10
  background: card
options:
  animations: true
  show_unavailable: true
  action_handler: auto
  alarm_blink: true
  alarm_summary: false
  symbol_style: illustrated
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `type` | szöveg | *(kötelező)* | `custom:hvac-drawer-card` |
| `schema` | szám (≥ 1) | `1` | A konfigurációs séma verziója. Magasabb értéknél `unsupported_schema` figyelmeztetés. |
| `title` | szöveg | nincs | Fejléccím és képernyőolvasó felirat (max. 200 karakter). |
| `canvas.width` | szám | `800` | Rajzvászon szélessége egységben (`10 … 10000`). |
| `canvas.height` | szám | `450` | Rajzvászon magassága egységben (`10 … 10000`). |
| `canvas.grid` | szám | `10` | A grafikus szerkesztő rácsosztása (`1 … 200`). A kártya nem rajzolja ki. |
| `canvas.background` | `none` \| `card` | `none` | `none`: átlátszó, `card`: a kártya háttérszínével kitöltött. |
| `options.animations` | logikai | `true` | Forgó ventilátor/járókerék és csőáramlás-animáció. A `prefers-reduced-motion` felülbírálja. |
| `options.show_unavailable` | logikai | `true` | Ha `false`, a nem elérhető entitás nem kap `?` / szaggatott megjelenést (sem szimbólumon, sem feliraton, sem csövön). |
| `options.action_handler` | `auto` \| `hass` \| `internal` | `auto` | `auto`: HA 2023.7+ esetén `hass-action`, különben saját végrehajtó (`internal`). |
| `options.alarm_blink` | logikai | `true` | Nyugtázatlan riasztás villogása (az `animations` nem hat rá; `prefers-reduced-motion` mindig leállítja). |
| `options.alarm_summary` | logikai | `false` | Összesítő harang a kártya fejlécében (cím nélkül is megjelenik a fejlécsor). |
| `options.symbol_style` | `flat` \| `illustrated` \| `modern` | `flat` | Beépített szimbólumok vizuális stílusa (méretek és csatlakozási pontok azonosak maradnak). |
| `custom_symbols` | lista | `[]` | Saját SVG szimbólumok definíciója (max. 30 db). |
| `pipes`, `symbols`, `labels`, `texts`, `bells` | lista | `[]` | Az 5 rajzlista (listánként max. 500 elem). |

---

## 3. A 3 szimbólumstílus összehasonlítása

Mind a **92 beépített szimbólum** három stílusban érhető el. A váltás nem mozgatja el a csöveket és nem módosítja a csatlakozási pontokat.

![A három szimbólumstílus egymás alatt – világos téma](img/styles-comparison-light.png)

![A három szimbólumstílus egymás alatt – sötét téma](img/styles-comparison-dark.png)

| Stílus | Jellemzők | Téma-felülírási CSS-változók |
|---|---|---|
| **`flat`** *(alap)* | Klasszikus, letisztult lapos műszaki séma. Világos test (sötét témában is világos marad), vékony sötét kontúr, aktív rész állapotszínben. | `--hd-symbol-ink`, `--hd-symbol-stub`, `--hd-symbol-text`, `--hd-symbol-body`, `--hd-symbol-body2`, `--hd-symbol-white` |
| **`illustrated`** | Finoman árnyalt, lekerekített gépészeti illusztráció vetett árnyékkal, fénysávval, kör alakú szivattyú „>” nyíllal, átmenetes hőcserélő-kígyóval. Nagy gépeken `statusBar`, tartályokon `statusRing`. | `--hd-symbol-i-*` (színátmenet / `url()` nélkül, tiszta áttetsző sávokból) |
| **`modern`** | 2.5D rétegzett ipari HMI stílus fémes házakkal, karimás csőcsonkokkal, süllyesztett sötét kamrákkal, LED-sávokkal és **forgó szivattyú-járókerékkel**. | `--hd-symbol-m-*` |

> A stílus a kártya YAML-jában (`options.symbol_style`), a grafikus szerkesztő **Vászon beállítások** panelén, valamint a **Küldés a kijelzőre** ablakban (`Lapos (flat) ikonstílus csak a kijelzőn` opcióval) is állítható.

---

## 4. Szimbólumok (`symbols`) – minden beállítási lehetőség

Az alábbi ábrán élőben láthatók a szimbólumok állapotai, a szelepállás-sáv, a transzformációk (`rotation`, `mirror`, `scale`), a szenzor mérővezetéke (`probe`), az osztó-gyűjtő körszáma (`params.circuits`), mind a 10 csőközeg, valamint a riasztás harang állapota:

![Szimbólum állapotok, opciók, csőközegek és harangok](img/symbol-states-showcase.png)

### Minden szimbólum-konfigurációs kulcs

```yaml
symbols:
  - id: s_pump_1
    type: pump
    x: 420
    y: 200
    rotation: 0
    scale: 1
    mirror: false
    entity: switch.kazan_kor1_szivattyu
    name: Kazánkör szivattyú
    alarm:
      entity: binary_sensor.kazan_hiba
      alarm_when: [{ state: "on" }]
      alarm_unavailable: false
    manual:
      entity: input_boolean.kazan_kezi
    position:
      attribute: current_position
      min: 0
      max: 100
    params:
      circuits: 4
    probe: [420, 290]
    state_rules:
      - when: { state: "on" }
        look: running
    tap_action: { action: toggle, confirmation: true }
    hold_action: { action: more-info }
    double_tap_action: { action: none }
```

| Kulcs | Típus | Alapérték | Részletes leírás |
|---|---|---|---|
| `id` | szöveg | auto (`s1`…) | Egyedi azonosító (`A-Z`, `a-z`, `0-9`, `_`, `-`, max. 64 kar.). |
| `type` | szöveg | *(kötelező)* | Beépített típusnév (6. pont) vagy saját SVG: `custom_<id>`. |
| `x`, `y` | szám | *(kötelező)* | A szimbólum **középpontja** a rajzvásznon (`-100000 … 100000`). |
| `rotation` | szám | `0` | Tetszőleges forgatási szög **fokban**, óramutató járása szerint (`[0, 360)`-ra normalizálva; pl. `0`, `45`, `90`, `180`, `-45`). |
| `scale` | szám | `1` | Méretarány (`0.1 … 10`). |
| `mirror` | logikai | `false` | Vízszintes tükrözés (balra ↔ jobbra), **forgatás előtt** érvényesül. |
| `entity` | entitás | nincs | A fő állapotot adó Home Assistant entitás. |
| `name` | szöveg | `friendly_name` / típusnév | Megjelenített név (tooltip, `aria-label`, riasztáslista, kijelző megerősítő szöveg; max. 100 kar.). |
| `attribute` | szöveg | nincs | Tárolt, de a `schema: 1` megjelenítésnél még fenntartott mező. Használd helyette a `state_rules[].when.attribute` vagy `position.attribute` kulcsot. |
| `alarm` | entitás / objektum | nincs | Saját riasztás (piros `fault` + villogó `!` jelvény, **minden mást felülír**). Rövid alak: `alarm: binary_sensor.hiba`. Hosszú: `{ entity, alarm_when, alarm_unavailable }`. |
| `manual` | `{ entity }` | nincs | Kézi üzem jelvény: ha a megadott entitás `on`, kék **kéz ikon** jelenik meg a szimbólumon (nem színezi át a testet). A szerkesztőben csak vezérelhető berendezésnél látszik a mezője. |
| `position` | objektum | nincs *(kivéve 7 típus)* | Folyamatos állás sáv + % kijelzése: `{ attribute, min: 0, max: 100 }`. Ha `attribute` üres, `valve`/`cover` entitásnál `current_position`, másnál a számszerű állapot. |
| `params.circuits` | egész | `4` | Csak `manifold` (osztó-gyűjtő) típusnál: körök (leágazások) száma, `2 … 16` (régi elrendezésben `2 … 8`). |
| `params.layout`, `params.side` | szöveg | nincs, `left` | Csak `manifold`: `same_side` = minden ág egy irányba; a fő ág oldala (`left`, `right`). |
| `probe` | `[x, y]` | nincs | Mérési pont koordinátája rajzlapon: szaggatott mérővezetéket és pontot húz a szenzor aljától (`tap` port) a csőig vagy gépig. A szerkesztőben narancs fogantyúval húzható (dupla kattintással törölhető). |
| `state_rules` | lista | `[]` | Állapotszabályok (max. 50 db, lásd 5. pont). |
| `tap_action` | művelet | `more-info` (entitással) / `none` | Kattintás / koppintás művelet. |
| `hold_action` | művelet | `more-info` (entitással) / `none` | Hosszú nyomás (500 ms). |
| `double_tap_action` | művelet | `none` | Dupla koppintás (250 ms-os ablak). |

### Automatikus szelep-/zsaluállás-sáv (`position`)

A következő **7 típus** `position` megadása nélkül is automatikusan megjeleníti a 0–100%-os állássávot:
`valve_2way_motor`, `valve_3way_mix`, `valve_4way`, `valve_butterfly`, `damper`, `damper_motor`, `vav_box` (és `fire_damper` is támogatja).

### Mérőpont-fogantyú (`probe`) a szerkesztőben

Alapból ezeknél a **13 szenzortípusnál** (és bármely `tap` portos vagy már `probe` mezővel rendelkező szimbólumnál) jelenik meg:
`temp_sensor`, `pressure_sensor`, `flow_switch`, `thermometer`, `dp_sensor`, `thermostat`, `duct_temp_sensor`, `duct_humidity_sensor`, `duct_pressure_sensor`, `co2_sensor`, `humidity_sensor`, `level_sensor`, `frost_thermostat`.

### Csatlakozási pont (port) számítása

Egy port világkoordinátája (ha `mirror: true`, `sx = -scale`, különben `sx = scale`; szög radiánban `θ`):
- `lx = port.x · sx`, `ly = port.y · scale`
- `X = x + lx · cos(θ) - ly · sin(θ)`
- `Y = y + lx · sin(θ) + ly · cos(θ)`

---

## 5. Állapotok (`look`), alapértelmezett szabályok és `state_rules`

### Kiértékelési sorrend (elsőbbség)

1. **Aktív `alarm`** → mindig `fault` (piros + `!`).
2. **Nem elérhető / ismeretlen / hiányzó entitás** → `unavailable` (szaggatott + `?`), ha `options.show_unavailable: true` és nincs rá `unavailable: true` szabály.
3. **`state_rules` lista** → fentről lefelé az **első egyező** szabály nyer.
4. **Alapértelmezett megjelenés** → domain és `device_class` alapján.

### A 13 `look` (megjelenés) érték

`running` (jár) · `stopped` (áll) · `fault` (hiba, piros + `!`) · `warning` (figyelmeztetés, narancs + `!`) · `manual` (kézi üzem) · `unavailable` (nem elérhető, szaggatott + `?`) · `open` (nyitva) · `closed` (zárva) · `heating` (fűt) · `cooling` (hűt) · `defrost` (leolvasztás) · `idle` (készenlét) · `off` (kikapcsolva).

### Feltételkulcsok (`when`)

Egy szabályban több kulcs is megadható – **mindnek egyszerre** teljesülnie kell (logikai ÉS):

| Kulcs | Típus | Jelentés |
|---|---|---|
| `state` | szöveg / szám / logikai / lista (max. 50) | Egyezik valamelyikkel (`true`=`"on"`, `false`=`"off"`). A logikai attribútum mindkét nevével egyezik (`true`/`on`, `false`/`off`). |
| `state_not` | mint `state` | Egyikkel sem egyezik. |
| `above` | szám | Számértékként nagyobb. |
| `below` | szám | Számértékként kisebb. |
| `attribute` | szöveg | Az állapot helyett ezt az attribútumot vizsgálja (pl. `hvac_action`). |
| `entity` | entitás | Másik entitásra vonatkozik. |
| `unavailable` | logikai | `true`: `unavailable`/`unknown`/hiányzik; `false`: elérhető. |

### Alapértelmezett megjelenés `state_rules` nélkül

| Entitás domain | Feltétel | Eredmény `look` |
|---|---|---|
| `switch`, `input_boolean`, `fan`, `light` | `on` / `off` | `running` / `stopped` |
| `binary_sensor` (`problem`, `safety`, `smoke`, `gas`, `moisture`, `heat`) | `on` / `off` | `fault` / *(nincs)* |
| `binary_sensor` (egyéb) | `on` / `off` | `running` / `stopped` |
| `valve`, `cover` | `open`, `opening` / `closed`, `closing` | `open` / `closed` |
| `climate` | `hvac_action`: `heating`, `cooling`, `idle`, `off`, `defrosting` | azonos (`defrosting`→`defrost`) |
| `water_heater` | `off` / egyéb | `off` / `idle` |

---

## 6. Mind a 92 beépített szimbólum katalógusa

A szerkesztő bal oldali palettáján **7 kategóriában** találhatók (ékezetfüggetlen keresővel magyar/angol/típusnévre). A teljes méretet és port-koordinátákat a [CONFIG.md](CONFIG.md) 12. pontja tartalmazza; a teljes vizuális galéria pedig a `docs/img/symbols/gallery-{light,dark,illustrated-light,illustrated-dark,modern-light,modern-dark}.png` fájlokban érhető el.

| Kategória | Db | Típusok (zárójelben speciális tulajdonság) |
|---|---|---|
| **Hőtermelők** (`heat_source`) | 9 | `boiler_gas`, `boiler_solid`, `fireplace_water`, `heat_pump_monoblock`, `heat_pump_indoor`, `electric_heater`, `solar_collector`, `pv_panel`, `district_heating_station` |
| **Tárolók és hőcserélők** (`storage`) | 8 | `buffer_tank`, `dhw_tank`, `chilled_water_tank`, `expansion_vessel`, `hydraulic_separator`, `plate_heat_exchanger`, `shell_tube_hx`, `water_softener` |
| **Szivattyúk és szelepek** (`pump_valve`) | 21 | `pump`, `pump_double`, `valve_2way`, `valve_2way_motor` *(pozíció)*, `valve_3way_mix` *(pozíció)*, `valve_3way`, `valve_4way` *(pozíció)*, `valve_ball`, `valve_butterfly` *(pozíció)*, `valve_solenoid`, `valve_pressure_reducing`, `valve_check`, `valve_bypass`, `valve_balancing`, `valve_thermostatic`, `valve_safety`, `strainer`, `dirt_separator`, `air_separator`, `air_vent`, `water_tap` |
| **Hőleadók** (`emitter`) | 4 | `radiator`, `floor_heating`, `manifold` *(`params.circuits`: 2–16)*, `fan_coil` |
| **Légtechnika** (`air`) | 24 | `fan`, `fan_axial`, `damper` *(pozíció)*, `damper_motor` *(pozíció)*, `fire_damper` *(pozíció)*, `filter`, `heating_coil`, `cooling_coil`, `electric_duct_heater`, `heat_recovery_plate`, `heat_recovery_wheel`, `runaround_coil`, `runaround_system`, `humidifier`, `dehumidifier`, `droplet_eliminator`, `mixing_box`, `silencer`, `vav_box` *(pozíció)*, `air_diffuser`, `ahu_frame` *(előbb vedd fel, mint a benne lévő elemeket)*, `duct_temp_sensor` *(probe)*, `duct_humidity_sensor` *(probe)*, `duct_pressure_sensor` *(probe)* |
| **Hűtés** (`cooling`) | 7 | `chiller`, `ac_outdoor`, `ac_indoor`, `cooling_tower`, `dry_cooler`, `compressor`, `vrf_indoor` |
| **Mérés és vezérlés** (`measure`) | 19 | `thermostat` *(probe)*, `frost_thermostat` *(probe)*, `temp_sensor` *(probe)*, `thermometer` *(probe)*, `pressure_sensor` *(probe)*, `dp_sensor` *(probe)*, `flow_switch` *(probe)*, `flow_meter`, `co2_sensor` *(probe)*, `humidity_sensor` *(probe)*, `level_sensor` *(probe)*, `heat_meter`, `water_meter`, `gas_meter`, `electricity_meter`, `controller`, `motor`, `service_switch`, `mode_tile` *(`modes`)* |

### Osztó-gyűjtő (`manifold`)

Minden ág egy irányba néz: előremenő, egy fan-coilnyi (vagy radiátornyi) hely, visszatérő. A szerkesztőben állítható:

- *Leágazások (körök) száma*: 2 … 16 (`params.circuits`). Az új kör a sor végére kerül, a meglévő ágak a helyükön maradnak.
- *Fő ág csatlakozása*: bal vagy jobb oldal (`params.side`).
- *Elrendezés*: egy irányba (`params.layout: same_side`), vagy a régi, két irányba néző rajz legfeljebb 8 körrel. A korábban készült rajzok a régit tartják meg, amíg át nem állítod.

A rákötött csövek vége követi a csatlakozást; a megszűnő körre kötött cső a helyén marad.

![Osztó-gyűjtő öt radiátorral, sima stílus, sötét téma](img/manifold-flat-dark.png)
![Osztó-gyűjtő öt radiátorral, modern stílus, sötét téma](img/manifold-modern-dark.png)
![Osztó-gyűjtő öt radiátorral, illusztrált stílus, világos téma](img/manifold-illustrated-light.png)

### Üzemmód-jelkocka (`mode_tile`)

Egyetlen kocka mutatja az eszköz aktuális üzemmódját: **kézi ki**, **kézi be**, **automata**, **késleltetett**, **védett**. Csak azt az üzemmódot kell megadni, amelyik az eszközön létezik; ismeretlen értéknél kérdőjel látszik. A szerkesztőben az *Üzemmódok* mezőkben állítható (üresen hagyott mező = nincs ilyen üzemmód). Részletek: [CONFIG.md](CONFIG.md) 5.1. pont.

![Üzemmód-jelkocka, sima stílus](img/mode-tile-flat-light.png)
![Üzemmód-jelkocka, modern stílus](img/mode-tile-modern-light.png)
![Üzemmód-jelkocka, illusztrált stílus, sötét téma](img/mode-tile-illustrated-dark.png)

```yaml
symbols:
  - id: szivattyu_uzemmod
    type: mode_tile
    x: 200
    y: 80
    entity: sensor.szivattyu_uzemmod
    modes:
      manual_off: "0"
      manual_on: "1"
      auto: ["2", "3"]        # több állapot is tartozhat egy üzemmódhoz
      delayed: "4"
      # protected kimarad: ezen az eszközön nincs védett állapot
```

> *Megjegyzés:* A `bell` (riasztás harang) külön elemlistában (`bells`) él, nem a `symbols` között.

---

## 7. Saját SVG szimbólumok (`custom_symbols`)

A grafikus szerkesztő palettáján az **SVG szimbólum importálása…** gombbal vagy YAML-ban legfeljebb **30 saját szimbólum** adható hozzá (egyenként max. **32 KiB UTF-8**, **400 csomópont**, **12 szint mélység**). Hivatkozás: `type: custom_<id>`.

```yaml
custom_symbols:
  - id: sajat_kazan              # a-z, 0-9, _ (max. 40 kar.)
    name: Saját kazán
    width: 60                    # 4 … 400 (alap: viewBox / width)
    height: 80
    position: false              # opcionális állássáv
    ports:
      - { name: in, x: -30, y: 0, dir: w }   # max. 8 port, dir: n|e|s|w
    svg: |
      <svg viewBox="0 0 60 80">
        <rect x="2" y="2" width="56" height="76" rx="6" fill="body" stroke="ink" stroke-width="2"/>
        <circle cx="30" cy="40" r="14" fill="active" stroke="ink" stroke-width="2"/>
      </svg>
```

- **Biztonsági szűrés (engedélylista):** az SVG soha nem kerül nyersen a DOM-ba, a kártya tiszta XML-olvasóval újraépíti.
  - **Engedélyezett elemek:** `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `text`, `tspan`.
  - **Színkulcsszavak (`fill`/`stroke`):** `active` *(állapotszínre kötődik)*, `ink`, `text`, `body`, `body2`, `white`, `stub` vagy `var(--hd-…)`.
  - **Forgás:** `class="hd-spin"` egy `<g>` elemen → jár állapotban forog a `(0, 0)` körül.
  - **Tiltott / törölt:** `script`, `style`, `foreignObject`, `image`, `use`, `a`, `defs`, `filter`, `clipPath`, `animate*`, `on*` attribútumok, `href`/`xlink:href`, `url()`, `DOCTYPE`, `ENTITY`, CDATA.

---

## 8. Csővezetékek (`pipes`) és közegszínek

```yaml
pipes:
  - id: p_supply
    medium: supply
    width: 6
    dashed: false
    flow: switch.kazan_kor1_szivattyu
    points: [[160, 150], [260, 150], [260, 280]]
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | auto (`p1`…) | Egyedi azonosító. |
| `points` | `[[x,y], …]` | *(kötelező)* | Legalább 2, max. 500 pont. |
| `medium` | szöveg | `generic` | Közegnév (meghatározza a színt, lásd lent). |
| `width` | szám | `6` | Vonalvastagság (`1 … 40`). |
| `color` | CSS szín | közegszín | Biztonságos szín felülírása (`#rgb`/`#rrggbb`, `rgb()`, `hsl()`, `var(--…)`, színnév). |
| `flow` | entitás | nincs | Áramlás-animáció, ha `on`, `open`, `opening` vagy `> 0` szám. |
| `dashed` | logikai | `false` | Szaggatott vonal (`dhw_circ` mindig szaggatott). |

### A 10 beépített csőközeg

| `medium` | Jelentés | Alapszín | CSS-változó |
|---|---|---|---|
| `supply` | előremenő | `#e53935` (piros) | `--hd-medium-supply` |
| `return` | visszatérő | `#1e88e5` (kék) | `--hd-medium-return` |
| `dhw` | használati melegvíz | `#fb8c00` (narancs) | `--hd-medium-dhw` |
| `dhw_circ` | HMV-cirkuláció *(mindig szaggatott)* | `#fb8c00` (narancs) | `--hd-medium-dhw_circ` |
| `cold` | hidegvíz | `#43a047` (zöld) | `--hd-medium-cold` |
| `gas` | gáz | `#fdd835` (sárga) | `--hd-medium-gas` |
| `refrigerant` | hűtőközeg | `#8e24aa` (lila) | `--hd-medium-refrigerant` |
| `air_supply` | befújt levegő | `#26a69a` (zöldeskék) | `--hd-medium-air_supply` |
| `air_extract` | elszívott levegő | `#8d6e63` (barna) | `--hd-medium-air_extract` |
| `generic` | általános | HA másodlagos szöveg | `--hd-medium-generic` |

---

## 9. Értékfeliratok (`labels`) és Trend mini-grafikon (`sparkline`)

![Trend mini-grafikon 4 pozícióban](img/sparkline-demo.png)

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | auto (`l1`…) | Egyedi azonosító. |
| `x`, `y` | szám | *(kötelező)* | A szöveg alapvonalának pontja. |
| `entity` | entitás | nincs | Entitás (hiányzó: `?`, nem elérhető: `—`). |
| `attribute` | szöveg | nincs | Attribútum megjelenítése állapot helyett. |
| `precision` | egész | HA formázás | Tizedesjegyek száma (`0 … 6`). |
| `prefix` | szöveg | `""` | Előtag (max. 50 kar.). |
| `suffix` | szöveg | mértékegység | Utótag (max. 30 kar.). Üres `""` = nincs mértékegység. |
| `size` | szám | `14` | Betűméret (`4 … 200`). |
| `anchor` | `start` \| `middle` \| `end` | `middle` | Szöveg igazítása `x`-hez. |
| `state_rules` | lista | `[]` | Szöveg színezése állapot/érték alapján (pl. `above: 65` → `warning`). |
| `sparkline` | `boolean` / objektum | nincs | Trend mini-grafikon HA előzményekből (`history/history_during_period`). |
| `tap_action` / `hold_action` / `double_tap_action` | művelet | `more-info` / `more-info` / `none` | Műveletek entitás esetén. |

### `sparkline` opciók

Rövid alak: `sparkline: true` (24 óra, `56×16`, `right`). Objektumként:
- `hours`: időablak órában (`1 … 168`, alap `24`).
- `width`: szélesség rajzegységben (`20 … 300`, alap `56`).
- `height`: magasság rajzegységben (`8 … 120`, alap `16`).
- `position`: `"right"` | `"left"` | `"below"` | `"above"` (alap `"right"`).
- `color`: opcionális CSS-szín (alap: a HA témaszíne).
- Első betöltéskor lekéri a teljes időablakot (`hass.callWS`), ezután élő állapotváltozásokkal bővül, és legfeljebb 15 percenként frissít inkrementálisan (csak az utolsó szinkronizálás óta eltelt időszakra). Kijelzőre küldéskor nem kerül a statikus háttérképre (`sparkline_left` figyelmeztetés).

---

## 10. Szabad szövegek (`texts`)

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | auto (`t1`…) | Egyedi azonosító. |
| `x`, `y` | szám | *(kötelező)* | Pozíció. |
| `text` | szöveg | *(kötelező)* | Megjelenített szöveg (max. 500 kar.). |
| `size` | szám | `16` | Betűméret (`4 … 200`). |
| `anchor` | `start` \| `middle` \| `end` | `start` | Igazítás. |
| `weight` | `normal` \| `bold` | `normal` | Betűvastagság. |
| `tap_action` / `hold_action` / `double_tap_action` | művelet | `none` | Kifejezetten megadva (pl. `navigate`) kattinthatóvá tehető. |

---

## 11. Riasztáskezelés (`bells`, `alarm`, nyugtázás)

![Riasztási nézet és aktív lista – világos téma](img/example-alarms-light.png)

![Riasztási nézet és aktív lista – sötét téma](img/example-alarms-dark.png)

### Harangok (`bells`)

```yaml
bells:
  - id: b_kazan
    x: 1150
    y: 30
    name: Kazánkör riasztás
    entities:
      - binary_sensor.kazan_hiba
      - binary_sensor.kazan_nyomas_hiba
    alarm_when: [{ state: "on" }]
    alarm_unavailable: false
    scale: 1
    tap_action: { action: alarm-list }
```

- **Alapértelmezett riasztási feltétel** (`alarm_when` nélkül): `binary_sensor`, amelynek `device_class`-a `problem`, `safety`, `smoke`, `gas`, `moisture` vagy `heat`, és állapota `on`.
- **`alarm_when`:** **felülírja** az alapértelmezést (nem bővíti); bármelyik feltétel (max. 20) teljesülése riaszt. Más összehasonlítás nélküli `{ unavailable: false }` feltétel esetén a kártya és a szerkesztő `alarm_always_available` figyelmeztetést mutat (a feltétel ettől még érvényben marad).
- **`alarm_unavailable: true`:** az `unavailable` / `unknown` / hiányzó entitás is riaszt (alapból `false`).
- **Állapotok:** nincs (halvány körvonal) · aktív (piros kitöltés + darabszám + villogás) · nyugtázott (piros + szám + pipa, villogás nélkül).
- **Nyugtázás:** böngészőlapra érvényes (`sessionStorage`), előfordulásonként (`state` + `last_changed`). Csak a jelzést/villogást némítja el, szolgáltatást nem hív. Több azonos böngészőlapon lévő kártya szinkronizál.

---

## 12. Kattintási műveletek és megerősítés

| `action` | Kötelező mezők | Leírás |
|---|---|---|
| `none` | – | Nem csinál semmit. |
| `more-info` | – | Standard HA részletes ablak (`entity` opcionális). |
| `toggle` | – | Kapcsolás (a belső kezelőben tartományfüggő szolgáltatással: `lock`, `cover`, `valve`, `climate`, `water_heater`, `humidifier`, `media_player`, egyébként `homeassistant.toggle`). |
| `perform-action` *(vagy `call-service`)* | `perform_action` | Szolgáltatáshívás (`data`, `target` opcionális). |
| `navigate` | `navigation_path` | HA nézetre ugrás (`/` jellel kezdődik). |
| `url` | `url_path` | `http://`, `https://` vagy `/` helyi útvonal. |
| `fire-dom-event` | – | `ll-custom` esemény küldése. |
| `alarm-list` | – | A kártya saját riasztáslistájának megnyitása (harangon a sajátja, más elemen a teljes). |

- **Megerősítés (`confirmation`):** `confirmation: true`, vagy `{ text: "…", exemptions: [{ user: "<id>" }] }`.
- **Billentyűzet:** `Enter`/`Space` = `tap_action`, `Shift+Enter`/`Space` = `hold_action`, `Alt+Enter`/`Space` = `double_tap_action`.

---

## 13. Grafikus szerkesztő

A kártya szerkesztőablakában a **Rajzszerkesztő megnyitása** gomb natív modális `<dialog>` ablakban nyitja meg a teljes képernyős szerkesztőt. A módosításokat csak a **Kész** gomb adja vissza a Home Assistantnak (`config-changed`), a **Mégse** tisztán elveti őket.

![Grafikus szerkesztő – világos téma](img/editor-light.png)

![Grafikus szerkesztő – sötét téma](img/editor-dark.png)

![Beépített súgópanel – világos téma](img/guide-editor-help-light.png)

![Beépített súgópanel – sötét téma](img/guide-editor-help-dark.png)

### Főbb funkciók

- **Szimbólumpaletta (bal oldal):** 92 szimbólum 7 kategóriában, ékezetfüggetlen keresővel, húzás-ejtéssel és kattintással, **SVG importálás** gombbal.
- **Sablonok… (eszköztár):** 3 kész alapséma egy kattintással (**Kazánkör**, **Hőszivattyús kör**, **Légkezelő**). Megőrzi a kártya opcióit és a Lovelace gyökérkulcsokat (`grid_options`, `visibility`).
- **Derékszögű csőrajzolás (`P`):** rácsra és portra (zöld körök, 12 px) illeszt; szimbólum mozgatásakor a végpontok követik a portokat. Dupla kattintás törésponton: töröl; csőszakaszon: új pontot szúr be.
- **Mérőpont-fogantyú (`probe`):** szenzor alján narancs fogantyúval húzható a csőre/eszközre.
- **Tulajdonságpanel (jobb oldal):** élő `datalist` entitásjavaslatok a `hass.states`-ből, mezőszintű súgók, állapotszabály- és műveletszerkesztő, sparkline beállítások, valamint üres kijelölésnél a vászonbeállítások, elemek listája és hibalista.
- **Import / Export:** YAML / JSON (max. **512 KiB**, horgony/alias/tag tiltva) és **Tessera (kompakt séma, v3)**.
- **Visszavonás / Újra:** `Ctrl+Z` / `Ctrl+Y` (100 lépés).
- **Érintéses mód (tablet / telefon):** egy ujjal görgetés üres helyen, **Többes kijelölés** kapcsoló az eszköztáron, 900 px alatt fiókos paletta és tulajdonságpanel.

### Gyorsbillentyűk

| Billentyű | Művelet |
|---|---|
| `V` / `P` / `L` / `T` / `B` | Kijelölés / Cső / Felirat / Szöveg / Harang eszköz |
| `R` / `M` / `+` `-` | Forgatás 90° / Tükrözés / Nagyítás-kicsinyítés |
| Nyilak / `Shift`+nyilak | Mozgatás 1 rácsosztással / 1 egységgel |
| `Alt` (húzáskor) | Illesztés ideiglenes kikapcsolása |
| `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z`) | Visszavonás / Újra (100 lépés) |
| `Ctrl+C` / `X` / `V` / `D` / `A` | Másolás / Kivágás / Beillesztés / Kettőzés / Összes kijelölése |
| `Delete` / `Backspace` | Törlés |
| `Enter` / `Escape` | Befejezés / Megszakítás, bezárás |
| `?` / `F1` | Beépített súgó megnyitása / bezárása |

---

## 14. Küldés Tessera / ESP32 kijelzőre

![Küldés a kijelzőre ablak előnézettel](img/send-dialog.png)

### 1) Ajánlott út: *Küldés a kijelzőre* (`hvac-display` 3 – béta)

A grafikus szerkesztő **Küldés a kijelzőre** gombja elkészíti a két kész háttérképet (sötét + világos) és az opcionális **állapotszínező maszkokat** (`tint_dark`, `tint_light`, `tint_mask` + témaszínek), és a külön **HVAC Drawer integráció** `hvac_drawer/publish` websocket parancsával adja át őket (csak rendszergazda).

- **Méret-gyorsgombok:** `1228 × 685` (üres teljes oldalas csempe 1280×800-on, alapérték), `480 × 480`, `800 × 480`, `1280 × 800`, vagy egyedi `200 … 1280` px.
- **Értékdoboz-előrejelzés:** figyelmeztet (`value_shrink`, `value_over`), ha egy érték (legrosszabb esetben, pl. `-12,5 °C`) várhatóan kisebb betűre vált vagy kilóg a dobozból (becslés Roboto 14/18/24 px alapon).
- **Régebbi integráció figyelmeztetése (`old_integration`):** ha a telepített integráció régebbi formátumot használ (`fmt < 3`, pl. `fmt: 2`), a küldési ablak külön figyelmeztetéssel jelzi, hogy a rajz `fmt 2`-ként megy ki (nevek, trendjel és riasztáslista nélkül) – más figyelmeztetések mellett és önállóan is.
- **Régebbi integráció érintéstípusai (`tap_kind_left`):** ha a telepített integráció `hvac_drawer/info` válaszában nincs `number` vagy `select` a `tap_kinds` listában (pl. a #57 előtti vagy `fmt: 2` integrációnál), a kártya a nem támogatott érintési területeket már a 40-es érintéskorlát, az összegző sor és a változás-összefoglaló előtt kihagyja, és erről figyelmeztet; a rajz többi része változatlanul elmegy.
- **Változás-összefoglaló újraküldéskor:** összeveti a meglévő rajz méretét, nevét és az élő elemek darabszámát/helyét.
- **Kijelzőn támogatott `fmt: 3` funkciók:**
  - `V`: élő érték + trendjel (`↑`/`↓`) + koppintásra trend-ablak (`hvac_drawer/history`, 1 / 24 / 168 óra).
  - `M`: állapotjel + a gépek valós állapotszíne a képen.
  - `P`: szelepállás-sáv.
  - `F`: álló áramlásnyíl (mozgó animáció nincs).
  - `A`: riasztás harang + riasztáslista (max. 12 statikus név).
  - `T`: érinthető területek (`toggle` 9 domainre, `select` / `input_select` opcióválasztóval, `number` / `input_number` alapjel- és értékállítóval, opcionális elemnévvel a megerősítő kérdésben).

### 2) Régebbi módszer: Tessera kompakt séma (`hvac-tessera-v3`)

Az Import/Export panelről érhető el: legfeljebb **16 × 64 karakteres** darabok, teljes `options` JSON **≤ 1280 B**, szimbólumonkénti méret, **e1–e18** entitás-kiosztás, élő előnézet csempeméretenként (2×2, 3×2, 4×3, teljes képernyő). Részletek: [TESSERA.md](TESSERA.md).

---

## 15. Mintarendszerek

![Egyszerű fűtőkör – világos téma](img/guide-simple-heating-light.png)

![Egyszerű fűtőkör – sötét téma](img/guide-simple-heating-dark.png)

![Hibrid fűtési rendszer – világos téma](img/example-hybrid-light.png)

![Hibrid fűtési rendszer – sötét téma](img/example-hybrid-dark.png)

A teljes, bemásolható hibrid YAML séma megtalálható a tárolóban: [examples/hybrid-heating.yaml](../examples/hybrid-heating.yaml).

---

## 16. Hibakódok táblázata

| Hibakód | Jelentés |
|---|---|
| `not_object` | A konfiguráció nem YAML objektum (üres rajz jelenik meg). |
| `internal` | Belső hiba feldolgozás közben. |
| `unsupported_schema` | A `schema` újabb, mint amit ez a verzió ismer. |
| `bad_value` | Érvénytelen érték egy opcionális mezőben (alapérték lépett életbe). |
| `bad_list` | Listának kell lennie (`pipes`, `symbols`, `labels`, `texts`, `bells`, `state_rules`). |
| `bad_element` | A lista eleme nem objektum (kimaradt). |
| `too_many` | Túllépted a korlátot (500 elem/lista, 500 csőpont, 100 harang-entitás, 50 `state_rules`, 20 `alarm_when`). |
| `dup_id` | Ismétlődő azonosító ugyanabban a listában (a második auto `id`-t kapott). |
| `bad_type` | Hiányzó vagy érvénytelen formátumú `type` (elem kimaradt). |
| `unknown_type` | Ismeretlen szimbólumtípus (elem kimaradt). |
| `bad_coord` | Hiányzó vagy érvénytelen `x`/`y` (elem kimaradt). |
| `bad_points` | Hiányzó vagy kevesebb mint 2 pontos cső `points` mező (cső kimaradt). |
| `bad_entity` | Érvénytelen entitásazonosító (`domain.objektum` alak kell). |
| `bad_when` | Érvénytelen vagy üres `when` / `alarm_when` feltétel (szabály kimaradt). |
| `bad_look` | Ismeretlen `look` érték (szabály kimaradt). |
| `bad_action` | Érvénytelen vagy tiltott művelet (alapművelet lépett életbe). |
| `bad_color` | Érvénytelen vagy nem biztonságos CSS szín (alapszín lépett életbe). |
| `no_entities` | A harangnak nincs érvényes entitása (harang kimaradt). |
| `alarm_always_available` | Figyelmeztetés: `alarm_when: { unavailable: false }` más összehasonlítás nélkül mindig riaszt, amikor az entitás elérhető (tájékoztató, a feltétel érvényben marad). |
| `bad_custom_id` | Érvénytelen vagy foglalt `custom_symbols[].id`. |
| `bad_svg` | A saját SVG elutasítva (üres, >32 KiB, hibás XML, tiltott elem, >400 csomópont, >12 mélység, rossz méret). |
| `svg_removed` | A biztonsági szűrő nem engedélyezett részeket távolított el a saját SVG-ből (tájékoztató). |

---

### Kapcsolódó dokumentumok

- [CONFIG.md](CONFIG.md) – teljes konfigurációs referencia és portkoordináta-táblázat
- [GUIDE.md](GUIDE.md) – lépésről lépésre felhasználói útmutató
- [SYMBOLS.md](SYMBOLS.md) – szimbólumkészletek és rajzolási szabályok
- [DISPLAY.md](DISPLAY.md) – `hvac-display` 3 kijelzőre küldés szerződés
- [TESSERA.md](TESSERA.md) – `hvac-tessera-v3` kompakt séma specifikáció
