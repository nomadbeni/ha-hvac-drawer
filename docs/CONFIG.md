# Konfigurációs referencia

Ez a dokumentum a **HVAC Drawer** kártya (`custom:hvac-drawer-card`) konfigurációját írja le, a rögzített 1. sémaváltozatban (`schema: 1`, 1.x kompatibilitási garanciával). A forrása a kód (`src/config.js`, `src/rules.js`, `src/alarms.js`, `src/format.js`, `src/symbols/kit.js`, `src/symbols/heating.js`, `src/symbols/library.js`, `src/symbols/library3.js`, `src/symbols/library4.js`, `src/symbols/modern.js`, `src/symbols/illustrated.js`, `src/symbols/custom.js`, `src/editor/tessera.js`); ha eltérést találsz, a kód az erősebb, és az eltérést jelezd. A tervezési háttér az [ARCHITECTURE.md](ARCHITECTURE.md) 4. pontjában van.

A teljes, kipróbálható példa: [examples/hybrid-heating.yaml](../examples/hybrid-heating.yaml). Minden példában szereplő entitás kitalált.

Tartalom:

1. [Alapelvek](#1-alapelvek)
2. [Legfelső szint](#2-legfelső-szint)
3. [Közös szabályok: azonosítók, koordináták, hibák](#3-közös-szabályok)
4. [`pipes`: csővezetékek](#4-pipes-csővezetékek)
5. [`symbols`: szimbólumok](#5-symbols-szimbólumok)
6. [`labels`: értékfeliratok](#6-labels-értékfeliratok)
7. [`texts`: szabad szövegek](#7-texts-szabad-szövegek)
8. [Állapotszabályok: `state_rules`, `when`, `look`](#8-állapotszabályok)
9. [Alapértelmezett megjelenés entitás szerint](#9-alapértelmezett-megjelenés-entitás-szerint)
10. [Műveletek: `tap_action`, `hold_action`, `double_tap_action`](#10-műveletek)
11. [Számformázás](#11-számformázás)
12. [Szimbólumtípusok](#12-szimbólumtípusok)
13. [Csőközegek és színek](#13-csőközegek-és-színek)
14. [Hibakódok](#14-hibakódok)
15. [Riasztások: `bells`, szimbólum `alarm`, nyugtázás](#15-riasztások)
16. [Grafikus szerkesztő](#16-grafikus-szerkesztő)
17. [English summary](#17-english-summary)

## 1. Alapelvek

- A rajz a kártya saját konfigurációjában tárolódik (YAML). Öt lista adja: `pipes`, `symbols`, `labels`, `texts`, `bells`. A rétegek sorrendje alulról felfelé: csövek, szimbólumok, feliratok, szövegek, harangok.
- A koordináták a **rajzvászon egységeiben** vannak (`canvas.width` × `canvas.height`), a bal felső sarok a (0, 0). A vászon a kártya szélességéhez igazodik, az arány megmarad.
- A konfiguráció feldolgozása **soha nem dob hibát**. Ami hibás, arról a kártya hibalistát mutat (melyik elem, melyik mező, mi a baj), a többi elemet kirajzolja:
  - kötelező mező hibája (pl. hiányzó `x`) esetén az **elem kimarad**;
  - választható mező hibája esetén az **alapértéket** használja.
- Ismeretlen kulcsot a kártya figyelmen kívül hagy. A `__proto__`, `constructor`, `prototype` kulcsot soha nem másolja.
- Szöveg (feliratok, nevek) csak szövegként kerül a rajzba, HTML-ként soha.

## 2. Legfelső szint

```yaml
type: custom:hvac-drawer-card
schema: 1
title: Hibrid fűtés
canvas: { width: 1200, height: 700, background: card, grid: 10 }
options: { animations: true, show_unavailable: true, action_handler: auto, alarm_blink: true, alarm_summary: false, symbol_style: flat }
pipes: []
symbols: []
labels: []
texts: []
bells: []
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `type` | szöveg | – | Kötelező a Home Assistantnak: `custom:hvac-drawer-card`. A kártya kódja nem használja. |
| `schema` | szám (≥ 1) | `1` | A séma verziója. Hiányzik: 1. Nem szám vagy < 1: `bad_value`. Nagyobb, mint amit a kártya ismer: `unsupported_schema` (a kártya ettől még a tőle telhetőt kirajzolja). |
| `title` | szöveg | nincs | A rajz címe (a kártya fejléce és a képernyőolvasó felirata). Legfeljebb 200 karakter, a hosszabbat levágja. |
| `canvas` | objektum | lásd lent | A rajzvászon. Nem objektum: `bad_value`, alapértékek. |
| `canvas.width` | szám | `800` | 10 … 10000 (a határon kívüli értéket a határra vágja). Nem szám: `bad_value`. |
| `canvas.height` | szám | `450` | 10 … 10000, mint fent. |
| `canvas.background` | `none` \| `card` | `none` | `card`: a vászon a kártya háttérszínével kitöltött; `none`: átlátszó. |
| `canvas.grid` | szám | `10` | A grafikus szerkesztő rácsosztása (illesztés), 1 … 200. A kártya nem rajzolja ki. Nem szám: `bad_value`. (v0.3.0) |
| `options` | objektum | lásd lent | Kártyaszintű beállítások. Nem objektum: `bad_value`. |
| `options.animations` | igaz/hamis | `true` | Animációk (forgó ventilátorlapát, folyás a csőben). Ha `false`, nincs animáció. A böngésző `prefers-reduced-motion` beállítása ettől függetlenül is leállítja. Nem logikai érték: `bad_value`, alapérték. |
| `options.show_unavailable` | igaz/hamis | `true` | Ha `false`, a nem elérhető entitás nem kap külön „nem elérhető” megjelenést: sem a szimbólum (jel, szaggatott körvonal), sem a felirat, sem a cső (halványítás). |
| `options.action_handler` | `auto` \| `hass` \| `internal` | `auto` | Ki hajtsa végre a kattintás műveletét, lásd a [10. pontot](#10-műveletek). |
| `options.alarm_blink` | igaz/hamis | `true` | A nyugtázatlan riasztás villog (harang, szimbólum „!” jele, összesítő harang). A `prefers-reduced-motion` ettől függetlenül leállítja; az `animations` nem hat rá. Lásd a [15. pontot](#15-riasztások). |
| `options.alarm_summary` | igaz/hamis | `false` | Összesítő harang a kártya fejlécében: a kártya összes riasztását számolja (harangok és szimbólumok `alarm` kulcsa), kattintásra a teljes lista. Cím nélkül is megjelenik egy fejlécsor. |
| `options.symbol_style` | szöveg | `"flat"` | A beépített szimbólumok stílusa: `"flat"` (klasszikus, lapos műszaki jelképek), `"modern"` (2.5D rétegzett HMI megjelenés, karimás csatlakozásokkal és forgó szivattyú-járókerékkel) vagy `"illustrated"` (illusztrált, finoman árnyalt rajz: világos lekerekített testek, kör alakú szivattyú „>” nyíllal, kerek T/P érzékelők, fém tárolók). A méretek és csatlakozási pontok minden stílusban azonosak. |
| `custom_symbols` | lista | üres | Saját SVG szimbólumok, lásd a [12. pont](#saját-svg-szimbólumok-custom_symbols-v040) végét. |
| `pipes`, `symbols`, `labels`, `texts`, `bells` | lista | üres | Lásd a következő pontokat. Nem lista: `bad_list`. Legfeljebb 500 elem listánként (`too_many`, a többi kimarad). |

## 3. Közös szabályok

### Azonosító (`id`)

- Minden elemnek lehet `id`-je: betű, szám, `_`, `-`, 1–64 karakter. Nem kötelező.
- Ha hiányzik vagy a formátuma érvénytelen, a kártya automatikusan ad: csövek `p1, p2…`, szimbólumok `s1…`, feliratok `l1…`, szövegek `t1…`. (Érvénytelen formátumnál nincs hibaüzenet.)
- Listán belül az azonosító egyedi. Ismétlődésnél hiba (`dup_id`), a második elem automatikus azonosítót kap.
- Az azonosító a hibaüzenetekben és a frissítési követésben segít; a megjelenést nem befolyásolja.

### Koordináta

`x`, `y`, `points`: szám vagy számot tartalmazó szöveg (pl. `"120"`), a vászon egységeiben, −100000 … 100000 közé vágva. Hiányzó vagy érvénytelen `x`/`y`: `bad_coord`, az elem kimarad.

### Számmezők

Ahol határ van megadva, a határon kívüli számot a kártya a határra vágja (nincs hiba). Ami nem szám (és nem számot tartalmazó szöveg), az `bad_value` hibát ad, és az alapérték lép életbe.

### Entitásazonosító

Alakja `domain.objektum` (kisbetű, szám, `_`; pl. `switch.kazan_kor1_szivattyu`), legfeljebb 255 karakter. Érvénytelen: `bad_entity` (a mező üres marad).

### Attribútumnév

Betű, szám, `_`, 1–64 karakter. Érvénytelen: `bad_value`.

### Szín

Csak ellenőrzött CSS szín fogadható el (legfeljebb 64 karakter): `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`; `rgb(...)`, `rgba(...)`, `hsl(...)`, `hsla(...)` számokkal; `var(--név)`; vagy színnév betűkkel (pl. `red`). Más: `bad_color`, a mező üres marad (alapszín).

## 4. `pipes`: csővezetékek

```yaml
pipes:
  - id: hp_supply
    medium: supply
    flow: switch.hp_kor_szivattyu
    points: [[200, 148], [320, 148], [320, 280], [380, 280]]
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | automatikus | Lásd a 3. pontot. |
| `points` | `[[x, y], …]` | – (kötelező) | Legalább 2, legfeljebb 500 pont; a cső a pontokat egyenesekkel köti össze. Hibás/hiányzó lista vagy pont: `bad_points`, a cső kimarad. 500-nál több pont: `too_many`. |
| `medium` | szöveg | `generic` | A közeg neve: kisbetű és `_`, 1–32 karakter. Meghatározza a színt, lásd a [13. pontot](#13-csőközegek-és-színek). Érvénytelen név: `bad_value`, `generic`. |
| `width` | szám | `6` | Vonalvastagság, 1 … 40. |
| `color` | szín | nincs | Felülírja a közeg színét (szabályok a 3. pontban). |
| `flow` | entitás | nincs | Az áramlást jelző entitás. A cső „folyik”, ha az állapota `on`, `open` vagy `opening` (szelep entitás), vagy 0-nál nagyobb szám. Ha az entitás nem elérhető, a cső „nem elérhető” megjelenést kap. |
| `dashed` | igaz/hamis | `false` | Szaggatott vonal. A `dhw_circ` közeg mindig szaggatott. A nem logikai érték csendben `false`. |

A csövek nem kapcsolódnak automatikusan a szimbólumokhoz: a végpontot a szimbólum csatlakozási pontjára kell tenni (pont = `x + port.x`, `y + port.y`, lásd a [12. pontot](#12-szimbólumtípusok)).

## 5. `symbols`: szimbólumok

```yaml
symbols:
  - id: boiler_pump
    type: pump
    x: 250
    y: 440
    entity: switch.kazan_kor1_szivattyu
    name: Kazánkör szivattyú
    manual: { entity: input_boolean.kazan_kezi_uzem }
    tap_action: { action: toggle, confirmation: true }
    hold_action: { action: more-info }
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | automatikus | Lásd a 3. pontot. |
| `type` | szöveg | – (kötelező) | Szimbólumtípus (12. pont). Formátuma `[a-z0-9_]`, 1–64 karakter, különben `bad_type`. Ismeretlen típus: `unknown_type` (ezt a kártya jelzi a kirajzoláskor), az elem kimarad. |
| `x`, `y` | szám | – (kötelező) | A szimbólum **középpontja** a vásznon. |
| `rotation` | szám | `0` | Forgatás fokban (°), az óramutató járásával megegyezően: tetszőleges valós szám (pl. `0`, `45`, `90`, `180`, `-45`), `[0, 360)` tartományra normalizálva. Nem szám érték: `bad_value`, `0`. |
| `scale` | szám | `1` | Nagyítás, 0,1 … 10. |
| `mirror` | igaz/hamis | `false` | Tükrözés a függőleges tengely mentén (balra-jobbra). A forgatás előtt érvényesül. |
| `entity` | entitás | nincs | A szimbólumhoz kötött entitás; ez adja az állapotot. |
| `name` | szöveg | nincs | Megjelenített név (súgószöveg, képernyőolvasó). Legfeljebb 100 karakter. Ha nincs, az entitás `friendly_name`-je, ennek híján a szimbólum típusneve. |
| `attribute` | attribútumnév | nincs | Elfogadott és tárolt, de az 1. változatban a megjelenítés **nem használja** (fenntartott), kivéve a `mode_tile` típust (5.1. pont). Attribútum alapú megjelenéshez használd a `state_rules[].when.attribute` és a `position.attribute` mezőt. |
| `state_rules` | lista | üres | Állapotszabályok, lásd a 8. pontot. |
| `alarm` | entitás vagy objektum | nincs | A szimbólum saját riasztása (piros + „!” jel), lásd a [15. pontot](#15-riasztások). Rövid alak: `alarm: binary_sensor.kazan_hiba`. Hosszú alak: `{ entity, alarm_when, alarm_unavailable }`. |
| `manual` | `{ entity }` | nincs | Kézi üzem jelzése: ha a megadott entitás állapota `on`, a szimbólum kézi jelet kap. Az `entity` kötelező és érvényes entitás legyen; hibás: `bad_entity`. Nem objektum: `bad_value`. |
| `position` | objektum | nincs | Folyamatos érték (pl. szelepállás) megjelenítése sávként és százalékként. |
| `position.attribute` | attribútumnév | nincs | Melyik attribútum adja az értéket. Ha nincs megadva: `valve`/`cover` entitásnál a `current_position`, másnál az entitás állapota (számként). |
| `position.min` | szám | `0` | Az érték, amely 0 %-nak felel meg. |
| `position.max` | szám | `100` | Az érték, amely 100 %-nak felel meg. Ha `min` = `max`: `bad_value`, 0 és 100 lép életbe. Az eredmény 0–100 % közé vágott. |
| `params` | objektum | `{}` | Szimbólumspecifikus paraméterek. Jelenleg csak a `manifold` használja: `circuits`, `layout`, `side` (lásd a 12. pontban). Más kulcsok tárolódnak, de nincs hatásuk. |
| `modes` | objektum | saját kulcsok | Csak a `mode_tile` típusnál: üzemmód → entitásállapot, lásd az 5.1. pontot. Más típusnál nincs hatása. |
| `probe` | `[x, y]` | nincs | Szenzor mérési (beépítési) pontja rajzlap-koordinátában: vékony szaggatott mérővezeték és pont jelzi a szenzor aljától a csőre, eszközre vagy elemre mutatva. A grafikus szerkesztőben a szenzor alján lévő narancs pont húzásával helyezhető el (dupla kattintással törölhető). |
| `tap_action` | művelet | `more-info` (ha van `entity`), különben `none` | Kattintás / koppintás. Lásd a 10. pontot. |
| `hold_action` | művelet | `more-info` (ha van `entity`), különben `none` | Hosszú nyomás. |
| `double_tap_action` | művelet | `none` | Dupla koppintás. |

Megjegyzések:

- A `valve_2way_motor`, `valve_3way_mix`, `valve_4way`, `valve_butterfly`, `damper`, `damper_motor` és `vav_box` típus a `position` megadása nélkül is mutatja az állást (0–100, `min: 0`, `max: 100`). Más típusnál a sáv csak akkor jelenik meg, ha `position` meg van adva.
- Ha az `entity` megadott, de nem található vagy nem elérhető (`unavailable`, `unknown`), a szimbólum „nem elérhető” megjelenést kap (szaggatott körvonal és jel), az állapotszabályok ilyenkor nem futnak. Entitás nélküli szimbólum nem kap állapot szerinti megjelenést (kivéve ha a szabályai `when.entity`-vel másik entitásra hivatkoznak).
- A szimbólum állapota nem csak színnel látszik (alak, jel, felirat), és billentyűzettel is kezelhető (`Enter` / `Space`).

### 5.1. Üzemmód-jelkocka (`type: mode_tile`)

Egy entitás szöveges állapotából mutatja az eszköz aktuális üzemmódját. A `modes` mondja meg, melyik üzemmódhoz melyik állapot tartozik; **amelyik üzemmód az eszközön nincs, azt hagyd ki**.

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

| `modes` kulcs | Jel | Jelentés |
|---|---|---|
| `manual_off` | kéz + 0 | kézi ki |
| `manual_on` | kéz + I | kézi be |
| `auto` | A | automata |
| `delayed` | óra | késleltetett |
| `protected` | pajzs | védett |

- Az érték egy állapot vagy állapotok listája (szám és `on` / `off` is lehet). Ha egy állapot több üzemmódnál szerepel, a táblázat szerinti első érvényes.
- Ha a `modes` teljesen hiányzik, minden üzemmódot a saját kulcsa jelöl (`manual_off`, `manual_on`, `auto`, `delayed`, `protected`).
- A listában nem szereplő állapotnál a kocka **kérdőjelet** mutat, nem tippel. Entitás nélkül vagy nem elérhető entitásnál a semleges `0 I A` jel látszik.
- Az `attribute` ennél a típusnál működik: megadva az entitás állapota helyett ezt az attribútumot olvassa.
- Az entitás típusából adódó alapértelmezett megjelenés (9. pont) itt nem érvényes; a saját riasztás és a `state_rules` továbbra is felülírja a kocka színét, a jel marad.
- Hibás érték: `bad_value`; a hibás (vagy üres) állapot kimarad, a lista többi eleme megmarad. Ha a `modes` nem objektum: `bad_value`, és az alapértelmezett leképezés érvényes. Üres `modes: {}` esetén minden állapotnál kérdőjel látszik.
- A nagy kérdőjel ismeretlen üzemmódot jelent; a sarokban lévő kis kérdőjel szaggatott kerettel azt, hogy az entitás nem elérhető.
- A kocka mindig egyenesen áll: a `rotation` és a `mirror` itt nem érvényes.
- Színek a témából: `--hd-symbol-mode-manual-off`, `-manual-on`, `-auto`, `-delayed`, `-protected`, `-neutral`. Ha riasztás vagy szabály színezi a kockát, a szín kissé sötétebb, hogy a fehér jel olvasható maradjon.
- A kocka csak kijelez; kattintásra a szokásos művelet fut (alapból a részletek ablak).
- Kijelzőre küldésnél és Tessera exportnál a kocka nem mutatja az élő üzemmódot (a háttérképen a semleges `0 I A` jel van); ott tegyél mellé feliratot ugyanazzal az entitással.

## 6. `labels`: értékfeliratok

Entitásból számolt felirat (pl. hőmérséklet).

```yaml
labels:
  - { id: l_buf_top, x: 420, y: 296, size: 14, entity: sensor.puffer_felso_homerseklet, precision: 1,
      state_rules: [{ when: { above: 65 }, look: warning }] }
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | automatikus | Lásd a 3. pontot. |
| `x`, `y` | szám | – (kötelező) | A szöveg alapvonalának pontja (`anchor` szerint igazítva). |
| `entity` | entitás | nincs | A megjelenített entitás. Nélküle a felirat csak a `prefix` + `suffix` szövegét mutatja. |
| `attribute` | attribútumnév | nincs | Ha meg van adva, az állapot helyett ezt az attribútumot mutatja. |
| `precision` | egész | nincs | Tizedesjegyek száma, 0 … 6 (kerekítve). Ha nincs megadva, a HA saját formázását használja (11. pont). |
| `prefix` | szöveg | üres | Az érték elé kerül. Legfeljebb 50 karakter. |
| `suffix` | szöveg | nincs | Mértékegység vagy utótag; legfeljebb 30 karakter. Ha nincs megadva, az entitás mértékegysége (`unit_of_measurement`) kerül ki (attribútumnál nem). Üres szöveg (`""`) = nincs mértékegység. |
| `size` | szám | `14` | Betűméret a vászon egységeiben, 4 … 200. |
| `anchor` | `start` \| `middle` \| `end` | `middle` | A szöveg igazítása az `x` ponthoz. |
| `state_rules` | lista | üres | Állapotszabályok (8. pont); a felirat megjelenését (pl. `warning`, `fault`) változtatják. |
| `sparkline` | `boolean` \| objektum | nincs | Trend mini-grafikon a felirat mellett a Home Assistant előzményeiből (`history/history_during_period`). Rövid alak: `true` (24 óra, 56×16 rajzegység, `right`). Objektum mezői: `hours` (1–168, alap 24), `width` (20–300, alap 56), `height` (8–120, alap 16), `position` (`right` \| `left` \| `below` \| `above`, alap `right`), `color` (opcionális témaszín/CSS-szín). A grafikon dekoráció (`aria-hidden="true"`): az első betöltéskor lekéri a teljes időablakot, utána élő állapotváltozásokkal bővül, és legfeljebb 15 percenként frissít inkrementálisan (csak az utolsó szinkronizálás óta eltelt időszakra). A kijelzőre küldéskor nem kerül a statikus háttérképre (`sparkline_left` figyelmeztetés). |
| `tap_action`, `hold_action` | művelet | `more-info` (ha van `entity`), különben `none` | Lásd a 10. pontot. |
| `double_tap_action` | művelet | `none` | |

Ha az entitás nem található, a felirat `?`, ha nem elérhető, `—` (gondolatjel).

## 7. `texts`: szabad szövegek

```yaml
texts:
  - { id: t_title, x: 30, y: 44, text: Hibrid fűtési rendszer, size: 24, weight: bold }
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | automatikus | Lásd a 3. pontot. |
| `x`, `y` | szám | – (kötelező) | A szöveg pontja. |
| `text` | szöveg | – (kötelező) | A megjelenített szöveg (a szám is jó, szöveggé alakul). Legfeljebb 500 karakter. Más típus: `bad_value`, az elem kimarad. |
| `size` | szám | `16` | Betűméret, 4 … 200. |
| `anchor` | `start` \| `middle` \| `end` | `start` | Igazítás. |
| `weight` | `normal` \| `bold` | `normal` | Vastagság. |
| `tap_action`, `hold_action`, `double_tap_action` | művelet | `none` | A szöveg entitás nélküli, ezért alapból nem kattintható; kifejezetten megadott művelettel (pl. `navigate`) az lehet. |

## 8. Állapotszabályok

A `state_rules` (szimbólumon és feliratón) sorrendben kiértékelt lista; az **első egyező** szabály `look` értéke érvényes. Ha egyik sem egyezik, az [alapértelmezett megjelenés](#9-alapértelmezett-megjelenés-entitás-szerint) lép életbe.

```yaml
state_rules:
  - when: { entity: binary_sensor.kazan_hiba, state: "on" }
    look: fault
  - when: { state: "on" }
    look: heating
```

Egy szabály: `{ when: {...}, look: <megjelenés> }`.

- A szabály, amelynek a `when`-je érvénytelen, **kimarad** (hibaüzenet: `bad_when`; nem egyezhet mindennel). Ismeretlen `look`: `bad_look`, a szabály kimarad. Nem objektum szabály: `bad_element`. A `state_rules` nem lista: `bad_list`. Legfeljebb 50 szabály számít.
- Üres `when` (`{}`) mindig egyezik.

### Feltételek (`when`)

Tiszta adat, sablon és kódfuttatás nincs. Ha több kulcs van, **mindnek** teljesülnie kell.

| Kulcs | Típus | Jelentés |
|---|---|---|
| `state` | szöveg, szám, `true`/`false`, vagy ezek listája (legfeljebb 50) | Az érték egyezik valamelyikkel. A `true` = `"on"`, a `false` = `"off"`. Az összehasonlítás szövegként történik. Logikai attribútum: az igaz a `"true"` és az `"on"`, a hamis a `"false"` és az `"off"` értékkel is egyezik (csak valódi logikai érték; a `"true"` szöveg vagy az `1` csak önmagával). |
| `state_not` | mint `state` | Az érték **egyikkel sem** egyezik. Igaz logikai attribútumnál a `state_not: "on"` (és `"true"`) ezért nem teljesül. |
| `above` | szám | Az érték számként nagyobb (nem szám: nem egyezik). |
| `below` | szám | Az érték számként kisebb. |
| `attribute` | attribútumnév | A vizsgált érték az entitás állapota helyett ez az attribútum (pl. `hvac_action`). |
| `entity` | entitás | A feltétel egy **másik** entitásra vonatkozik (alapból a szimbólum/felirat entitására). |
| `unavailable` | igaz/hamis | `true`: az entitás hiányzik, `unavailable` vagy `unknown`; `false`: elérhető. |

Ha az entitás nem található, vagy a vizsgált érték nincs (pl. hiányzó attribútum), az `state`/`state_not`/`above`/`below` feltétel nem egyezik. Hibás kulcs (pl. nem szám `above`): `bad_when`. A csak `attribute` és/vagy `entity` mezőt tartalmazó, tényleges összehasonlítás (`state`, `state_not`, `above`, `below`, `unavailable`) nélküli feltétel szintén `bad_when` hibát ad, és a szabály kimarad; feltétel nélküli („mindig”) `state_rules` szabályhoz a `when` mezőt el kell hagyni vagy üres `{}`-t kell adni.

### Megjelenések (`look`)

Közös, szimbólumtól független nevek; a szimbólum dönti el, hogyan jeleníti meg.

| `look` | Magyar név | Jelentés |
|---|---|---|
| `running` | jár | jár / be van kapcsolva (pl. a szivattyú aktív része színes, a ventilátor forog) |
| `stopped` | áll | áll / ki van kapcsolva |
| `fault` | hiba | hiba (piros jel és felkiáltójel) |
| `warning` | figyelmeztetés | figyelmeztetés (pl. határérték fölött) |
| `manual` | kézi üzem | kézi üzem |
| `unavailable` | nem elérhető | nem elérhető (szaggatott körvonal, kérdőjel) |
| `open` | nyitva | szelep nyitva |
| `closed` | zárva | szelep zárva |
| `heating` | fűt | fűt (pl. láng jel) |
| `cooling` | hűt | hűt |
| `defrost` | leolvasztás | leolvasztás (hőszivattyú) |
| `idle` | készenlét | készenlét |
| `off` | kikapcsolva | kikapcsolva |

## 9. Alapértelmezett megjelenés entitás szerint

Ha nincs egyező `state_rules` szabály, a kártya az entitás tartománya (domain) és `device_class`-a szerint dönt. Nem elérhető vagy hiányzó entitásnál mindig `unavailable`.

| Tartomány | Állapot / attribútum | Megjelenés |
|---|---|---|
| `switch`, `input_boolean`, `fan`, `light` | `on` / `off` | `running` / `stopped` |
| `binary_sensor` (`device_class`: `problem`, `safety`, `smoke`, `gas`, `moisture`, `heat`) | `on` | `fault` |
| | `off` | nincs külön megjelenés |
| `binary_sensor` (egyéb) | `on` / `off` | `running` / `stopped` |
| `valve`, `cover` | `open`, `opening` | `open` |
| | `closed`, `closing` | `closed` |
| `climate` | `hvac_action`: `heating`, `cooling`, `idle`, `off` | ugyanaz a név |
| | `hvac_action`: `defrosting` | `defrost` |
| | nincs `hvac_action`, állapot `off` | `off` |
| `water_heater` | `off` | `off` |
| | egyéb | `idle` |
| minden más | – | nincs külön megjelenés |

## 10. Műveletek

A `tap_action`, `hold_action` és `double_tap_action` a szokásos Lovelace műveleti formátum.

| `action` | Kötelező mezők | Leírás |
|---|---|---|
| `none` | – | Nem csinál semmit. |
| `more-info` | – (`entity` opcionális) | Megnyitja az entitás részletes ablakát. Az entitás alapból az elem `entity`-je. |
| `toggle` | – (`entity` opcionális) | Kapcsolja az entitást (tartományfüggő szolgáltatással vagy `homeassistant.toggle`-lal). Az entitás alapból az elem `entity`-je; a megadott `entity` felülírja. |
| `perform-action` | `perform_action` | Szolgáltatáshívás, alakja `domain.szolgáltatás` (mindkét rész: `a–z`, `0–9`, `_`); adat: `data`, cél: `target`. |
| `call-service` | `service` | A régi elnevezés: a kártya átalakítja `perform-action`-ra (`service` → `perform_action`, `service_data` → `data`). |
| `navigate` | `navigation_path` | Navigálás a HA-n belül; az útvonal `/`-jellel kezdődik (`//` és `\` tilos), legfeljebb 500 karakter. |
| `url` | `url_path` | Új lap megnyitása; `http://`, `https://` cím vagy `/`-jellel kezdődő helyi útvonal (`//`, `\` és szóköz tilos), legfeljebb 2000 karakter. |
| `fire-dom-event` | – | `ll-custom` esemény küldése (a többi kulcs változatlanul megy az eseménnyel). |
| `alarm-list` | – | A kártya **saját** művelete: megnyitja a kártyán belüli riasztáslistát. Harangon a harang saját riasztásai, más elemen a kártya összes riasztása. Mindig a kártya kezeli (a Home Assistant nem ismeri), `action_handler`-től függetlenül. A harang alapértelmezett `tap_action`-je. |

Közös, opcionális mezők: `entity` (érvényes entitásazonosító), `confirmation`.

Hibás művelet (ismeretlen `action`, hiányzó vagy érvénytelen kötelező mező, tiltott kulcs): `bad_action`, és az adott kulcs **alapműveletét** használja (szimbólum/felirat entitással: `more-info`, `more-info`, `none`; entitás nélkül és szövegnél: `none`).

### Megerősítés (`confirmation`)

- `confirmation: true`: a művelet előtt a kártya rákérdez („Biztosan végrehajtod: …?”).
- Objektumként: `text` (egyedi kérdés, legfeljebb 300 karakter) és `exemptions` (lista, legfeljebb 50 elem, `- user: <felhasználóazonosító>`): azok a felhasználók, akiknek nem kell megerősíteniük.

```yaml
tap_action:
  action: toggle
  confirmation:
    text: Biztosan átkapcsolod a szivattyút?
    exemptions:
      - user: 0123456789abcdef0123456789abcdef
```

Kritikus műveletnél (pl. egy szivattyú vagy kazán kikapcsolása) használj megerősítést.

### Ki hajtja végre: `options.action_handler`

- `hass`: a kártya a HA standard `hass-action` eseményét küldi (a HA saját kártyái is ezt használják). A megerősítést és a végrehajtást a HA végzi.
- `internal`: a kártya saját végrehajtása: `more-info` → `hass-more-info` esemény; `toggle` → tartományfüggő szolgáltatás (`lock`: `lock`/`unlock`, `cover`: `open_cover`/`close_cover`, `valve`: `open_valve`/`close_valve`, `climate` / `water_heater` / `humidifier` / `media_player`: `turn_on`/`turn_off`), minden más tartománynál `homeassistant.toggle`; `perform-action` → szolgáltatáshívás (`hass.callService`); `navigate` → navigálás; `url` → `window.open` (`noopener`); `fire-dom-event` → `ll-custom`. A megerősítés a böngésző kérdőablakával történik (a `confirmation.exemptions` felhasználói azonosítók a bejelentkezett felhasználóéval hasonlítódnak).
- `auto` (alapérték): ha a HA verziója 2023.7 vagy újabb, `hass`, különben `internal`.

A kártya szolgáltatást **csak a felhasználó kattintására** hív, soha magától.

Gesztusok: koppintás = `tap_action`; hosszú nyomás (500 ms) = `hold_action`; dupla koppintás (250 ms-on belül) = `double_tap_action`. Billentyűzettel: `Enter` / `Space` = `tap_action`, `Shift+Enter` / `Shift+Space` = `hold_action`, `Alt+Enter` / `Alt+Space` = `double_tap_action`. Ha `double_tap_action` nincs beállítva (`none`), a koppintás azonnal lefut; ha be van állítva, a koppintás 250 ms-ot vár a második koppintásra.

## 11. Számformázás

A felirat (`labels`) szövege:

1. Ha `precision` meg van adva **és** az érték szám: a szám a megadott tizedesjeggyel, a számformátum szerint, utána szóközzel a `suffix` (ha nincs, az entitás mértékegysége; attribútumnál nincs).
2. Ha `attribute` van megadva: a HA `hass.formatEntityAttributeValue` formázása, ennek híján az érték szövegként; a `suffix` utána kerül.
3. Különben a HA `hass.formatEntityState` formázása (a HA saját nyelvén, mértékegységgel), ennek híján az állapot + mértékegység.

A `prefix` mindig az eredmény elé kerül.

A tizedesjel és az ezres elválasztó a HA felhasználói beállítását követi (`hass.locale.number_format`): nyelv szerinti, rendszer szerinti, vessző tizedes (`decimal_comma`), pont tizedes (`comma_decimal`), szóköz ezres és vessző tizedes (`space_comma`), aposztróf ezres és pont tizedes (`quote_decimal`, `de-CH` szabály); `none`: pont tizedes (`en-US` szabály), ezres tagolás nélkül. A felirat a HA formázó függvényeinek cseréjekor is frissül.

## 12. Szimbólumtípusok

Minden szimbólum a (0, 0) középpont körül van rajzolva; a keret mérete a táblázat „méret” oszlopában van (az 1. készletnél 40 × 40 … 120 × 80, a 2. készletnél 20 × 30 … 120 × 60 egység). A tükrözött vagy elforgatott változat (pl. balra fújó ventilátor, felfelé szállító szivattyú) a `mirror` és `rotation` beállítással készül, külön típus nincs rá.

**A csatlakozási pont helye a vásznon** (forgatás és nagyítás nélkül): `(x + port.x, y + port.y)`. Forgatással, tükrözéssel és nagyítással: a pont `(px, py)` = `(port.x · scale · (mirror ? −1 : 1), port.y · scale)`, majd elforgatva `rotation` fokkal az óramutató járásával megegyezően (`x' = px·cos − py·sin`, `y' = px·sin + py·cos`), és hozzáadva `(x, y)`-t.

A „pozíció” oszlop: igen = alapból mutat 0–100 % állást.

| Típus | Magyar név | Méret | Pozíció | Csatlakozási pontok (név: x, y, irány) |
|---|---|---|---|---|
| `boiler_gas` | Gázkazán | 80 × 80 | nem | `supply`: 40, −20, kelet; `return`: 40, 20, kelet; `gas`: −14, 40, dél |
| `heat_pump_monoblock` | Hőszivattyú (monoblokk, kültéri) | 120 × 80 | nem | `supply`: 60, −12, kelet; `return`: 60, 12, kelet |
| `electric_heater` | Elektromos fűtőpatron | 40 × 40 | nem | nincs |
| `pv_panel` | Napelem | 40 × 40 | nem | nincs |
| `dhw_tank` | HMV-tároló | 80 × 120 | nem | `hot`: 0, −60, észak; `cold`: −12, 60, dél; `coil_in`: −40, −4, nyugat; `coil_out`: −40, 20, nyugat |
| `buffer_tank` | Puffertároló | 80 × 120 | nem | `gen_flow`: −40, −30, nyugat; `gen_return`: −40, 30, nyugat; `load_flow`: 40, −30, kelet; `load_return`: 40, 30, kelet |
| `expansion_vessel` | Tágulási tartály | 40 × 40 | nem | `conn`: 0, 20, dél |
| `pump` | Keringtető szivattyú | 40 × 40 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `valve_2way` | Kétutú szelep (kézi) | 40 × 40 | nem | `a`: −20, 0, nyugat; `b`: 20, 0, kelet |
| `valve_2way_motor` | Kétutú motoros (zóna)szelep | 40 × 40 | igen | `a`: −20, 0, nyugat; `b`: 20, 0, kelet |
| `valve_3way_mix` | Háromutú keverőszelep | 40 × 40 | igen | `A`: −20, 0, nyugat; `B`: 0, 20, dél; `AB`: 20, 0, kelet |
| `valve_check` | Visszacsapó szelep | 40 × 40 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `valve_bypass` | Túláramszelep | 40 × 40 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `radiator` | Radiátor | 80 × 40 | nem | `in`: −40, 0, nyugat; `out`: 40, 0, kelet |
| `floor_heating` | Padlófűtési kör | 80 × 40 | nem | `in`: −40, −10, nyugat; `out`: −40, 10, nyugat |
| `manifold` | Osztó-gyűjtő | 120 × 80 | nem | `supply`: −60, −10, nyugat; `return`: −60, 10, nyugat; körönként `flowN`: x, −40, észak és `retN`: x, 40, dél (régi elrendezés; `layout: same_side` és méretek lásd lent) |
| `thermostat` | Szobatermosztát | 40 × 40 | nem | nincs |
| `temp_sensor` | Hőmérséklet-érzékelő | 40 × 40 | nem | `tap`: 0, 16, dél |
| `pressure_sensor` | Nyomásmérő | 40 × 40 | nem | `tap`: 0, 16, dél |
| `flow_switch` | Áramláskapcsoló | 40 × 40 | nem | `tap`: 0, 16, dél |
| `controller` | Vezérlő | 40 × 40 | nem | nincs |

**2. készlet** (légtechnika, hűtés, hőcserélők, szerelvények, mérők):

| Típus | Magyar név | Méret | Pozíció | Csatlakozási pontok (név: x, y, irány) |
|---|---|---|---|---|
| `fan` | Ventilátor | 60 × 60 | nem | `in`: −30, 0, nyugat; `out`: 30, 0, kelet |
| `fan_axial` | Axiálventilátor | 60 × 60 | nem | `in`: −30, 0, nyugat; `out`: 30, 0, kelet |
| `damper` | Zsalu | 30 × 80 | igen | `in`: −15, 0, nyugat; `out`: 15, 0, kelet |
| `filter` | Szűrő | 30 × 80 | nem | `in`: −15, 0, nyugat; `out`: 15, 0, kelet |
| `heating_coil` | Fűtő kalorifer | 40 × 80 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `cooling_coil` | Hűtő kalorifer | 40 × 80 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `heat_recovery_plate` | Keresztlemezes hővisszanyerő | 80 × 80 | nem | `a_in`: −40, 0, nyugat; `a_out`: 40, 0, kelet; `b_in`: 0, −40, észak; `b_out`: 0, 40, dél |
| `heat_recovery_wheel` | Forgódobos hővisszanyerő | 40 × 80 | nem | `a_in`: −20, −20, nyugat; `a_out`: 20, −20, kelet; `b_in`: 20, 20, kelet; `b_out`: −20, 20, nyugat |
| `runaround_coil` | Vízkörös hővisszanyerő kalorifer | 40 × 80 | nem | `flow`: −13.6, 40, dél; `return`: −6.4, 40, dél |
| `runaround_system` | Vízkörös hővisszanyerő (2 kalorifer, szivattyú) | 40 × 140 | nem | nincs |
| `humidifier` | Nedvesítő | 40 × 80 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `silencer` | Hangcsillapító | 40 × 80 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `vav_box` | VAV doboz | 60 × 40 | igen | `in`: −30, 0, nyugat; `out`: 30, 0, kelet |
| `air_diffuser` | Anemosztát | 40 × 30 | nem | `in`: 0, −15, észak |
| `ac_indoor` | Klíma beltéri egység (fali) | 80 × 30 | nem | nincs |
| `ac_outdoor` | Klíma kültéri egység | 80 × 60 | nem | nincs |
| `chiller` | Hűtőgép (folyadékhűtő) | 120 × 60 | nem | `supply`: 60, −12, kelet; `return`: 60, 12, kelet |
| `heat_pump_indoor` | Hőszivattyú beltéri egység | 50 × 80 | nem | `a`: −12.5, 40, dél; `b`: 0, 40, dél; `c`: 12.5, 40, dél |
| `plate_heat_exchanger` | Lemezes hőcserélő | 40 × 70 | nem | `hot_in`: −20, −25, nyugat; `hot_out`: −20, 25, nyugat; `cold_in`: 20, 25, kelet; `cold_out`: 20, −25, kelet |
| `solar_collector` | Napkollektor | 80 × 50 | nem | nincs |
| `cooling_tower` | Hűtőtorony | 60 × 80 | nem | nincs |
| `dry_cooler` | Szárazhűtő / kondenzátor | 120 × 50 | nem | nincs |
| `fan_coil` | Fan-coil | 80 × 40 | nem | nincs |
| `chilled_water_tank` | Hűtöttvíz-tároló | 80 × 120 | nem | `gen_flow`: −40, −30, nyugat; `gen_return`: −40, 30, nyugat; `load_flow`: 40, −30, kelet; `load_return`: 40, 30, kelet |
| `hydraulic_separator` | Hidraulikus váltó | 40 × 100 | nem | `gen_flow`: −20, −28, nyugat; `gen_return`: −20, 28, nyugat; `load_flow`: 20, −28, kelet; `load_return`: 20, 28, kelet |
| `air_vent` | Automata légtelenítő | 20 × 30 | nem | `conn`: 0, 15, dél |
| `valve_3way` | Háromutú szelep | 40 × 40 | nem | `a`: 5.6, −20, észak; `b`: 5.6, 20, dél; `c`: −20, 0, nyugat |
| `valve_balancing` | Beszabályozó szelep | 40 × 30 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `valve_thermostatic` | Termosztatikus szelep | 30 × 40 | nem | `in`: −15, 8.8, nyugat; `out`: 15, 8.8, kelet |
| `valve_safety` | Biztonsági szelep | 30 × 40 | nem | `in`: −2.4, 20, dél; `out`: 15, 4.8, kelet |
| `strainer` | Szennyfogó (Y-szűrő) | 40 × 40 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `heat_meter` | Hőmennyiségmérő | 50 × 36 | nem | `in`: −25, 7.9, nyugat; `out`: 25, 7.9, kelet |
| `water_meter` | Vízmérő / átfolyásmérő | 30 × 30 | nem | `in`: −15, 4.2, nyugat; `out`: 15, 4.2, kelet |
| `thermometer` | Hőmérő | 24 × 34 | nem | `tap`: 0, 17, dél |
| `motor` | Motor | 24 × 24 | nem | nincs |
| `dp_sensor` | Nyomáskülönbség-mérő (dP) | 50 × 40 | nem | `plus`: −23.6, 20, dél; `minus`: 23.6, 20, dél |
| `service_switch` | Szervizkapcsoló | 24 × 24 | nem | nincs |
| `mode_tile` | Üzemmód-jelkocka (`modes`, lásd 5.1) | 40 × 40 | nem | nincs |
| `ahu_frame` | Légkezelő keret (szaggatott kontúr) | 200 × 90 | nem | `in`: −100, 0, nyugat; `out`: 100, 0, kelet |
| `fire_damper` | Tűzvédelmi csappantyú | 30 × 80 | igen | `in`: −15, 0, nyugat; `out`: 15, 0, kelet |
| `duct_temp_sensor` | Csatorna hőmérséklet-érzékelő | 24 × 34 | nem | `tap`: 0, 17, dél |
| `duct_humidity_sensor` | Csatorna páratartalom-érzékelő | 24 × 34 | nem | `tap`: 0, 17, dél |
| `duct_pressure_sensor` | Csatorna nyomásérzékelő | 24 × 34 | nem | `tap`: 0, 17, dél |
| `compressor` | Kompresszor | 40 × 40 | nem | `suction`: −20, 0, nyugat; `discharge`: 0, −20, észak |
| `vrf_indoor` | VRF beltéri egység | 60 × 40 | nem | `liquid`: −10, 20, dél; `gas`: 10, 20, dél |
| `district_heating_station` | Távfűtési hőközpont | 100 × 80 | nem | `primary_flow`: −50, −20, nyugat; `primary_return`: −50, 20, nyugat; `secondary_flow`: 50, −20, kelet; `secondary_return`: 50, 20, kelet |
| `water_softener` | Vízlágyító | 40 × 70 | nem | `in`: −10, −35, észak; `out`: 10, −35, észak |
| `gas_meter` | Gázmérő | 40 × 36 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `electricity_meter` | Villanyóra | 34 × 34 | nem | nincs |
| `valve_4way` | Négyutú keverőszelep | 40 × 40 | igen | `A`: −20, 0, nyugat; `B`: 20, 0, kelet; `C`: 0, −20, észak; `D`: 0, 20, dél |
| `valve_ball` | Golyóscsap | 40 × 30 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `valve_butterfly` | Pillangószelep | 40 × 34 | igen | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `valve_solenoid` | Mágnesszelep | 40 × 50 | nem | `in`: −20, 8, nyugat; `out`: 20, 8, kelet |
| `valve_pressure_reducing` | Nyomáscsökkentő szelep | 40 × 44 | nem | `in`: −20, 6, nyugat; `out`: 20, 6, kelet |
| `dirt_separator` | Iszapleválasztó | 40 × 70 | nem | `in`: −20, −10, nyugat; `out`: 20, −10, kelet; `drain`: 0, 35, dél |
| `air_separator` | Mikrobuborék-leválasztó | 40 × 70 | nem | `in`: −20, 10, nyugat; `out`: 20, 10, kelet; `vent`: 0, −35, észak |
| `pump_double` | Ikerszivattyú | 60 × 40 | nem | `in`: −30, 0, nyugat; `out`: 30, 0, kelet |
| `shell_tube_hx` | Csőköteges hőcserélő | 90 × 44 | nem | `primary_in`: −45, −10, nyugat; `primary_out`: −45, 10, nyugat; `secondary_in`: 45, −10, kelet; `secondary_out`: 45, 10, kelet |
| `boiler_solid` | Vegyes tüzelésű / pellet kazán | 80 × 80 | nem | `flow`: 20, −40, észak; `return`: −20, 40, dél |
| `fireplace_water` | Vízteres kandalló | 80 × 100 | nem | `flow`: 40, −10, kelet; `return`: 40, 10, kelet |
| `water_tap` | Vízcsap | 30 × 30 | nem | `in`: 15, 0, kelet |
| `damper_motor` | Motoros zsalu | 34 × 96 | igen | `in`: −17, 8, nyugat; `out`: 17, 8, kelet |
| `electric_duct_heater` | Elektromos légcsatorna-fűtő | 40 × 80 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `dehumidifier` | Párátlanító | 40 × 80 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet; `drain`: 0, 40, dél |
| `droplet_eliminator` | Cseppfogó | 36 × 80 | nem | `in`: −18, 0, nyugat; `out`: 18, 0, kelet |
| `mixing_box` | Keverőkamra | 70 × 70 | nem | `in1`: −35, 0, nyugat; `in2`: 0, −35, észak; `out`: 35, 0, kelet |
| `co2_sensor` | CO₂ / levegőminőség-érzékelő | 24 × 34 | nem | `tap`: 0, 17, dél |
| `humidity_sensor` | Páratartalom-érzékelő | 24 × 34 | nem | `tap`: 0, 17, dél |
| `level_sensor` | Szintérzékelő | 24 × 38 | nem | `tap`: 0, 19, dél |
| `flow_meter` | Térfogatáram-mérő | 40 × 34 | nem | `in`: −20, 0, nyugat; `out`: 20, 0, kelet |
| `frost_thermostat` | Fagyvédelmi termosztát | 30 × 36 | nem | `tap`: 0, 18, dél |

Az `a`/`b`, `in`/`out` megnevezés csak jelölés, az áramlás irányát nem rögzíti. A harang (`bell`) M2-ben külön elemtípusként jön.

### `manifold`: osztó-gyűjtő

| `params` kulcs | Érték | Alapérték | Jelentés |
|---|---|---|---|
| `layout` | `same_side` | nincs (régi elrendezés) | `same_side`: minden ág egy irányba néz. A szerkesztőben felvett új osztó ezt kapja. Hiányzó vagy más érték: ágak két irányba. |
| `circuits` | egész | `4` | Körök száma: `same_side` esetén 2 … 16, a régi elrendezésben 2 … 8. A tört értéket kerekíti, a nem számot 4-nek veszi, a határon túlit levágja. |
| `side` | `left`, `right` | `left` | Csak `same_side` esetén: melyik oldalon csatlakozik a fő előremenő és visszatérő. |

**`layout: same_side`** – mérete körök · 120 × 80. Egy kör: előremenő ág, 80 egység hely (egy fan-coil vagy radiátor szélessége), visszatérő ág, majd 40 egység a következő körig. Ha a kör közepe `k = (N − 1 − (körök − 1) / 2) · 120`, a csatlakozások: `flowN` = `(k − 40, −40)`, `retN` = `(k + 40, −40)`, mindkettő észak. Főág: `supply` y = −10, `return` y = 30, x = a szimbólum bal vagy jobb széle (`side`). Azonos méretarányú `radiator` a `(k, −40)` pont fölé téve pontosan a két ágra esik. Lefelé néző ágakhoz: `rotation: 180`.

**Régi elrendezés (`layout` nélkül)** – mérete 120 × 80, az előremenők felfelé, a visszatérők lefelé néznek: `flowN` = `((N − 1 − (körök − 1) / 2) · 12, −40)`, `retN` = ugyanaz az x, y = 40. A korábbi rajzok ezért nem változnak.

A szerkesztőben az *Elrendezés*, a *Leágazások (körök) száma* és a *Fő ág csatlakozása* mező állítja. Változáskor a rákötött csövek vége követi a csatlakozást, a megszűnő körre kötött cső a helyén marad. `same_side` esetén az új kör a sor végére kerül, a meglévő ágak nem mozdulnak (a középpont, `x`/`y` tolódik el).

```yaml
- { id: m1, type: manifold, x: 600, y: 300, params: { layout: same_side, circuits: 5, side: right } }
```

### Saját SVG szimbólumok (`custom_symbols`, v0.4.0)

Saját rajz a kártya konfigurációjába is beírható. A rajz a `custom_symbols` listába kerül, a `symbols` elem `type` értéke `custom_<id>`:

```yaml
custom_symbols:
  - id: kazan_sajat              # a-z, 0-9, _ ; legfeljebb 40 karakter, egyedi
    name: Saját kazán            # a szerkesztő palettájának felirata (alap: az id)
    width: 60                    # opcionális, 4 … 400 (alap: az SVG width / viewBox)
    height: 80
    position: false              # opcionális: alapból mutat 0–100 % állást
    ports:                       # opcionális, legfeljebb 8: a szimbólum közepéhez (0, 0) viszonyítva
      - { name: in, x: -30, y: 0, dir: w }     # dir: n | e | s | w
    svg: |
      <svg viewBox="0 0 60 80">
        <rect x="2" y="2" width="56" height="76" rx="6" fill="body" stroke="ink" stroke-width="2"/>
        <circle cx="30" cy="40" r="14" fill="active" stroke="ink" stroke-width="2"/>
      </svg>
symbols:
  - { id: k1, type: custom_kazan_sajat, x: 300, y: 200, entity: switch.kazan_kor1_szivattyu }
```

A szerkesztőben a paletta **SVG szimbólum importálása…** gombja egy `.svg` fájlt tölt be ugyanebbe a listába (fájlnévből azonosító); a „×” gomb törli a nem használt saját szimbólumot.

**Tisztítás (engedélylista).** Az SVG szövegét a kártya soha nem szúrja be, hanem megjelölt, ellenőrzött elemekből újraépíti. Ami nincs az engedélylistán, **törlődik**, és a hibalista `svg_removed` bejegyzése felsorolja (pl. `script`, `@onclick`). Formai hiba esetén az egész szimbólum elutasított (`bad_svg`, az ok a `reason` mezőben).

| Engedélyezett | Részletek |
|---|---|
| Elemek | `svg` (gyökér), `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `text`, `tspan` |
| Számattribútumok | `x y cx cy r rx ry x1 y1 x2 y2 width height stroke-width font-size stroke-miterlimit` (egység nélkül vagy `px`), `opacity fill-opacity stroke-opacity` (0–1) |
| Alakzat | `d` (csak útvonalparancsok és számok), `points`, `transform` (`translate scale rotate skewX skewY matrix`), `stroke-dasharray` |
| Szöveg | `text-anchor`, `font-weight` (`normal`, `bold`, 400 … 700), `font-family` (`sans-serif`, `serif`, `monospace`); szöveg legfeljebb 40 karakter |
| `fill`, `stroke` | `none`, `#rgb` / `#rrggbb` / `#rrggbbaa`, `rgb()` / `hsl()`, színnév, **kulcsszó**: `active` (a szimbólum állapotszíne, szabály nélkül szürke), `ink`, `text`, `body`, `body2`, `white`, `stub`, vagy `var(--hd-…)` |
| Forgás | `class="hd-spin"` egy `g`-n: jár állapotban forog a (0, 0) körül (a tartalmat `translate(cx cy)` után kell rajzolni) |
| Gyökér | `viewBox` (a méretezéshez), `width`, `height`; `xmlns`, `version`, `id` figyelmen kívül marad |

Nem engedélyezett (törlődik vagy elutasított): `script`, `style`, `foreignObject`, `image`, `use`, `a`, `defs`, színátmenet, `filter`, `mask`, `clipPath`, `animate*`, `set`, minden `on…` attribútum, `href` / `xlink:href`, `style` és `id` attribútum, `url(...)` bárhol, `<!DOCTYPE>`, `<!ENTITY>`, CDATA, feldolgozási utasítás. Korlátok: legfeljebb 32 KB, 400 elem, 12 szint mélység, 30 saját szimbólum kártyánként. A rajz alapkitöltése a kártya körvonalszíne (`--hd-ink`), így sötét témában is látszik.

A saját szimbólum a kártyán belül él: két kártya azonos `id`-vel is más rajzot használhat.

### Szimbólum állapotmegjelenés

A szimbólumok világos testűek, sötét körvonalúak; az aktív részük (szivattyú háromszöge, szeleptest, láng, ventilátorlapát, tároló teste stb.) a `look` színét kapja, szabály nélkül a szimbólum saját alapszínét. A `look` értékek hatása: `running`, `open`, `heating`, `cooling`, `defrost` az állapot színe, és a ventilátorlapátok forognak; `fault` piros felkiáltójel; `unavailable` szaggatott körvonal és kérdőjel; `manual` kéz jel; `position` sáv és százalék. A pontos kinézetet a [SYMBOLS.md](SYMBOLS.md) írja le.

## 13. Csőközegek és színek

A `pipes[].medium` értékei és alapszíneik (a szín a HA témától függetlenül ezek, felülírható CSS változóval, vagy elemenként a `color` mezővel):

| `medium` | Jelentés | Szín (alap) | CSS változó |
|---|---|---|---|
| `supply` | előremenő | piros `#e53935` | `--hd-medium-supply` |
| `return` | visszatérő | kék `#1e88e5` | `--hd-medium-return` |
| `dhw` | használati melegvíz | narancs `#fb8c00` | `--hd-medium-dhw` |
| `dhw_circ` | HMV-cirkuláció (mindig szaggatott) | narancs `#fb8c00` | `--hd-medium-dhw_circ` |
| `cold` | hidegvíz | zöld `#43a047` | `--hd-medium-cold` |
| `gas` | gáz | sárga `#fdd835` | `--hd-medium-gas` |
| `refrigerant` | hűtőközeg | lila `#8e24aa` | `--hd-medium-refrigerant` |
| `air_supply` | befújt levegő | zöldeskék `#26a69a` | `--hd-medium-air_supply` |
| `air_extract` | elszívott levegő | barna `#8d6e63` | `--hd-medium-air_extract` |
| `generic` | általános (alapérték) | a HA másodlagos szövegszíne | `--hd-medium-generic` |

Más (kisbetűs, `_`-t tartalmazó) közegnév is elfogadott, de külön színe nincs: az általános színnel jelenik meg, hacsak nem adsz meg `color` mezőt.

A szín átírható a HA téma változóival (a téma YAML-jában):

```yaml
sajat-tema:
  --hd-medium-supply: "#d81b60"
```

A színek mellett a közeget a feliratok és a jelmagyarázat is megkülönböztetheti (lásd a példát), mert a szín egyedül nem elég a színtévesztőknek.

## 14. Hibakódok

A hibalista elemei `útvonal` (pl. `symbols[2].tap_action`) és `kód` párok; a kártya a felhasználó nyelvén mutatja.

| Kód | Jelentés |
|---|---|
| `not_object` | A konfiguráció nem objektum (a kártya üres rajzot mutat). |
| `internal` | Belső hiba a feldolgozáskor (a kártya üres rajzot mutat). |
| `unsupported_schema` | A `schema` újabb, mint amit a kártya ismer; a kártya a tőle telhetőt jeleníti meg. |
| `bad_value` | Érvénytelen érték egy mezőben (`field` megnevezi); az alapérték lép életbe. |
| `bad_list` | A mezőnek listának kell lennie (`pipes`, `symbols`, `labels`, `texts`, `bells`, `state_rules`). |
| `bad_element` | A lista eleme nem objektum; kihagyva. |
| `too_many` | Legfeljebb 500 elem (vagy cső pont, harangonként 100 entitás, 20 `alarm_when` feltétel) engedélyezett; a többi kimaradt. |
| `dup_id` | Ismétlődő azonosító; az elem automatikus azonosítót kapott. |
| `bad_type` | Hiányzó vagy érvénytelen szimbólumtípus-név; az elem kimaradt. |
| `unknown_type` | Ismeretlen szimbólumtípus (a kártya jelzi kirajzoláskor); az elem kimarad. |
| `bad_custom_id` | A `custom_symbols[].id` érvénytelen (a–z, 0–9, `_`, legfeljebb 40); kihagyva. |
| `bad_svg` | A saját szimbólum SVG-je elutasítva (`reason`: `empty`, `too_big`, `bad_xml`, `no_svg`, `forbidden_construct`, `too_many_nodes`, `too_deep`, `bad_viewbox`, `no_size`, `bad_size`). |
| `svg_removed` | Az SVG-ből nem engedélyezett elemek/attribútumok törlődtek (`items` felsorolja); a szimbólum használható. |
| `bad_coord` | Hiányzó vagy érvénytelen `x`/`y`; az elem kimaradt. |
| `bad_points` | A cső pontjai érvénytelenek (legalább két `[x, y]` kell); a cső kimaradt. |
| `bad_entity` | Érvénytelen entitásazonosító (`field` megnevezi a mezőt). |
| `bad_when` | Érvénytelen `when` feltétel; a szabály kimaradt. |
| `bad_look` | Ismeretlen `look` a szabályban; a szabály kimaradt. |
| `bad_action` | Érvénytelen vagy nem engedélyezett művelet; az alapművelet lép életbe. |
| `bad_color` | Érvénytelen szín; az alapszín lép életbe. |
| `no_entities` | A harangnak nincs egyetlen érvényes entitása sem (`entities`); a harang kimaradt. |
| `alarm_always_available` | Figyelmeztetés: az `alarm_when` `{ unavailable: false }` feltétel más összehasonlítás nélkül mindig riaszt, amíg az entitás elérhető (valószínűleg `alarm_unavailable: true` vagy `unavailable: true` volt a cél); a feltétel érvényben marad. |

A hibalista legfeljebb 200 elemű; a kártya ebből az első 50-et sorolja fel, a többiről egy „…és további N hiba” sor szól. Az útvonalban az index mindig a felhasználó konfigurációjában lévő sorszám (akkor is, ha egy korábbi elem hiba miatt kimaradt).

## 15. Riasztások

### Mikor van egy entitás riasztásban

| Eset | Riasztás |
|---|---|
| Nincs `alarm_when` (alapértelmezés) | `binary_sensor`, amelynek `device_class`-a `problem`, `safety`, `smoke`, `gas`, `moisture` vagy `heat`, és állapota `on`. |
| Van `alarm_when` | Ha **bármelyik** feltétele teljesül (a `when` feltételek nyelve, 8. pont). Az `alarm_when` **helyettesíti** az alapértelmezést, nem bővíti. Üres feltétel (`{}`) nem megengedett (`bad_when`), mert állandó riasztást adna. Az `{ unavailable: false }` feltétel más összehasonlítás nélkül figyelmeztetést ad (`alarm_always_available`), mert amíg az entitás elérhető, mindig riaszt (de a feltétel érvényben marad). Legfeljebb 20 feltétel. |
| `alarm_unavailable: true` | A nem elérhető, ismeretlen vagy hiányzó entitás is riasztás. Alapból (`false`) nem az. |
| Nem elérhető entitás, `alarm_unavailable: false` | Csak az `alarm_when` olyan feltétele számít, amelyben `unavailable: true` szerepel (pl. `alarm_when: [{ unavailable: true }]`). A többi feltétel ilyenkor nem riaszt (egy `state_not: "on"` különben minden kiesésre riasztana). |

### `bells`: riasztás harang

```yaml
bells:
  - id: kazan_harang
    x: 1150
    y: 30
    name: Kazánkör riasztás
    entities:
      - binary_sensor.kazan_hiba
      - binary_sensor.gaz_szivargas
  - id: vezerlo_kapcsolat
    x: 1150
    y: 80
    name: Vezérlő kapcsolat
    entities: [binary_sensor.vezerlo_online]
    alarm_when: [{ state: "off" }]   # connectivity: "off" = nincs kapcsolat
    alarm_unavailable: true
```

| Kulcs | Típus | Alapérték | Leírás |
|---|---|---|---|
| `id` | szöveg | automatikus (`b1`, `b2`, …) | Lásd a 3. pontot. |
| `x`, `y` | szám | – (kötelező) | A harang középpontja. Hiányzik: `bad_coord`, a harang kimarad. |
| `entities` | entitáslista | – (kötelező) | A figyelt entitások, legfeljebb 100 (`too_many`); az ismétlődőt egyszer veszi. Egyetlen entitáshoz `entity: …` is írható. Hibás tétel: `bad_entity` (kimarad); ha egy érvényes sem marad: `no_entities`, a harang kimarad. |
| `name` | szöveg | „Riasztás” | A lista címe és a képernyőolvasó felirata, legfeljebb 100 karakter. |
| `scale` | szám | `1` | Nagyítás, 0,3 … 5. Az alapméret 28 × 28 egység. |
| `alarm_when` | feltétel vagy lista | nincs | Lásd fent. A feltétel a harang minden entitására külön vonatkozik (a `when.entity` itt is megadható). |
| `alarm_unavailable` | igaz/hamis | `false` | Lásd fent. |
| `tap_action` | művelet | `alarm-list` | Alapból a harang riasztáslistáját nyitja. Bármely más művelet is megadható (10. pont). |
| `hold_action`, `double_tap_action` | művelet | `none` | |

A harang állapotai (nem csak színnel, alakkal is):

| Állapot | Megjelenés |
|---|---|
| nincs riasztás | halvány, üres körvonalas harang, szám nélkül |
| aktív (van nyugtázatlan) | piros, kitöltött harang, piros jelvény a riasztások számával; villog, ha az `alarm_blink` engedi |
| nyugtázott (minden riasztás nyugtázva, de még fennáll) | piros, kitöltött harang a számmal és egy pipa jellel; nem villog |

### Szimbólum saját riasztása (`symbols[].alarm`)

```yaml
symbols:
  - id: k1
    type: pump
    x: 250
    y: 440
    entity: switch.kazan_kor1_szivattyu
    alarm: binary_sensor.kazan_kor1_szivattyu_hiba        # rövid alak
  - id: nyomas
    type: pressure_sensor
    x: 300
    y: 200
    entity: sensor.futes_nyomas
    alarm: { entity: sensor.futes_nyomas, alarm_when: [{ below: 0.8 }, { above: 2.5 }] }
```

Riasztásban a szimbólum a `fault` megjelenést kapja (piros) és „!” jelet; ez **minden más** megjelenésnél erősebb (az állapotszabályoknál és a „nem elérhető” jelnél is). A nyugtázatlan riasztás „!” jele villog. A képernyőolvasó felirata „riasztás” / „riasztás (nyugtázva)”. Hibás `alarm.entity`: `bad_entity`; nem szöveg és nem objektum: `bad_value`; ilyenkor a szimbólum riasztás nélkül rajzolódik ki.

### Riasztáslista és nyugtázás

- A lista a kártyán belül, a rajz alatt nyílik meg (nem külön ablak). Soronként: név (`friendly_name`, ennek híján az entitásazonosító), állapot, „aktív” / „nyugtázva”, valamint egy **Nyugtáz** gomb; ha legalább két nyugtázatlan riasztás van, **Mind nyugtáz** gomb is. A névre kattintva a szokásos `more-info` ablak nyílik.
- Bezárás: `×` gomb vagy `Esc`; a fókusz visszakerül a harangra. Az azonosítók csak listán belül egyediek: egy harang `alarm-list` művelete a harang saját listáját nyitja, minden más elemé (akkor is, ha egy harangéval azonos az `id`-je) a kártya teljes listáját. Nyitva tartott lista élőben frissül.
- **A nyugtázás csak a böngészőlapra érvényes** (`sessionStorage`, a lap bezárásával elvész), és csak a jelzést (villogás) állítja le, a hibát nem szünteti meg, szolgáltatást nem hív. Ugyanazon a lapon a kártyák közösen látják a nyugtázást.
- Egy nyugtázás a riasztás **adott előfordulására** vonatkozik (állapot + `last_changed`). Ha a riasztás megszűnik, majd újra fellép, ismét nyugtázatlan.
- Tartós, több eszközön is látszó nyugtázás (pl. helper entitással) nincs (tulajdonosi döntés, 2026-12-05); később ötletként újra felvehető.

## 16. Grafikus szerkesztő

A v0.3.0-tól a kártyának grafikus szerkesztője is van. A dashboard szerkesztésekor a kártya szerkesztőablakában a **Rajzszerkesztő megnyitása** gomb teljes képernyős rajzfelületet nyit; a **Kész** gomb visszaadja a rajzot a Home Assistantnak (a mentés a szokásos módon, a kártyaablak *Mentés* gombjával történik), a **Mégse** elveti a módosításokat (kérdez, ha volt). A YAML kódszerkesztő továbbra is használható; a szerkesztő a nem ismert kulcsokat is megtartja.

![A rajzszerkesztő (kitalált adatok)](img/editor-light.png)

**Felépítés:** bal oldalt a szimbólumpaletta (kategóriák, kereső magyar és angol névre és típusnévre), középen a rajzlap ráccsal, jobb oldalt a tulajdonságpanel, felül az eszköztár. 900 px-nél keskenyebb képernyőn a paletta és a tulajdonságpanel az eszköztár gombjaival nyitható fiókként jelenik meg.

| Művelet | Egérrel / érintéssel | Billentyű |
|---|---|---|
| Szimbólum hozzáadása | húzás a palettáról a rajzlapra, vagy kattintás a palettán (a látható rész közepére kerül) | a paletta gombján Enter |
| Kijelölés | kattintás / koppintás; Shift vagy Ctrl + kattintás, illetve a **Többes kijelölés** kapcsoló: több elem; üres helyen húzás: kijelölő keret (érintésnél: többes kijelölés módban) | Ctrl+A: mind; Esc: kijelölés megszüntetése |
| Mozgatás | húzás (rácsra illeszt; Alt: illesztés nélkül) | nyilak: egy rácsosztás, Shift + nyíl: 1 egység |
| Forgatás 90°, tükrözés | eszköztár | R, M |
| Méretezés | eszköztár (+ / −) | + és − |
| Másolás, beillesztés, kettőzés, kivágás | eszköztár | Ctrl+C, Ctrl+V, Ctrl+D, Ctrl+X |
| Törlés | eszköztár | Delete vagy Backspace |
| Visszavonás / újra | eszköztár | Ctrl+Z, Ctrl+Y vagy Ctrl+Shift+Z (legfeljebb 100 lépés) |
| Eszközök | eszköztár | V kijelölés, P cső, L felirat, T szöveg, B harang |
| Nagyítás | eszköztár (−, teljes rajz, +) | Ctrl + egérgörgő |
| Görgetés | görgetősáv; érintésnél egy ujjal húzás üres helyen | – |

**Csőrajzolás (P):** kattints a kezdőpontra, majd a töréspontokra. A szakaszok mindig vízszintesek vagy függőlegesek (a nagyobb elmozdulás irányába), a pontok a rácsra illeszkednek. A szimbólumok csatlakozási pontjai (zöld körök) 12 képpontos körzetben vonzzák a pontot; csatlakozási pontra kattintva a szerkesztő egy derékszögű töréssel odavezeti a csövet, és befejezi. Befejezés még: dupla kattintás vagy Enter; megszakítás: Esc. Az új cső közege az utoljára választott közeg (alap: előremenő).

**Cső szerkesztése:** kijelölt csőnél a töréspontok fogantyúkkal húzhatók (rácsra és csatlakozási pontra illeszt); dupla kattintás a ponton törli (legalább 2 pont marad), dupla kattintás a csövön új pontot szúr be. Ha egy szimbólumot mozgatsz, a csatlakozási pontjain végződő csövek vége vele mozog, és a szerkesztő a derékszöget megtartja (kétpontos csőbe szükség esetén törést tesz).

**Tulajdonságpanel:** a kijelölt elem minden fontos mezője: azonosító (ütköző vagy érvénytelen azonosítót nem fogad el), típus, név, entitás, attribútum, helyzet, forgatás, méretarány, tükrözés, riasztás és kézi üzem entitás, szelepállás (min/max), műveletek (`tap_action`, `hold_action`, `double_tap_action`: nincs, részletek, kapcsolás, szolgáltatás + adat JSON-ban, navigálás, URL, riasztáslista, megerősítés), állapotszabályok (feltétel: állapot =, állapot ≠, nagyobb, kisebb, nem elérhető, mindig; megjelenés; sorrend, törlés). Csőnél közeg, vastagság, szín, áramlás entitás, szaggatott; osztó-gyűjtőnél a leágazások száma; feliratnál előtag, utótag, tizedesjegyek, betűméret, igazítás; harangnál a riasztó entitások (soronként egy). Az entitásmezők a Home Assistant entitásaiból ajánlanak (azonosító és név alapján). Ha nincs kijelölés, a panel a rajzlap beállításait (cím, méret, rács, háttér, `options`) és az elemek listáját mutatja; a konfigurációs hibák listája is itt látszik. Amit a panel nem kezel (pl. `alarm_when`, összetett szabályfeltétel, `params`), az a YAML-ban szerkeszthető, és a szerkesztő megtartja.

**Típusfüggő mezők:** a *Kézi üzem entitás* mező csak vezérelhető berendezésnél látszik (szivattyú, ventilátor, motoros vagy mágnesszelep, zsalu, hőtermelő, hűtőgép és hasonlók, valamint saját szimbólum). Az üzemmód-jelkockánál ez és a *Riasztás entitás* mező sem látszik. Ha a rajzban már be van állítva valamelyik, a mezője típustól függetlenül megjelenik. YAML-ban a `manual` és az `alarm` minden típusnál megadható.

**Sablonok:** a felső eszköztár **Sablonok…** választójával egy kattintással betölthető három kész gépészeti alapséma (**Kazánkör**, **Hőszivattyús kör**, **Légkezelő**) kitalált entitásokkal. A betöltés megőrzi a kártya opcióit (`options`), saját szimbólumait (`custom_symbols`) és a Lovelace gyökérkulcsait (pl. `grid_options`, `visibility`), a rajzot cseréli, és `Ctrl+Z`-vel visszavonható.

**Import / export:** az eszköztár letöltés ikonja. Export YAML-ban, JSON-ban vagy **Tessera (kompakt séma)** formátumban (`hvac-tessera-v3`: a séma legfeljebb 16 darab, egyenként 1–64 karakter, soronként mutatva; a teljes `options` JSON ≤ 1280 B bájtkorlát-mérővel, `e1`–`e18` entitás-kiosztással, szimbólumonkénti mérettel és élő előnézettel csempeméretenként (2×2, 3×2, 4×3, teljes képernyő; a kimaradt elemek halvány, szaggatott, ×-szel jelölt réteggel, kapcsolható), lásd [TESSERA.md](TESSERA.md); a Tessera export egyirányú és **kísérleti**, kijelzőn még nem próbált). Import szövegből vagy fájlból: legfeljebb 512 KiB; a szöveg JSON objektum vagy YAML lehet. A YAML-olvasó a Home Assistant dashboardokban szokásos részhalmazt ismeri (blokk- és sorközi listák és objektumok, idézőjeles szövegek, `|` és `>` blokkszöveg, megjegyzések); horgonyt, aliast, taget és több dokumentumot biztonsági okból nem fogad el. Az `on`/`off`/`yes`/`no` szövegként marad (mint a HA felületén). A `__proto__`, `constructor`, `prototype` kulcsokat eldobja. Az importált rajzot a kártya ellenőrzése (14. pont) is átnézi; a figyelmeztetések száma megjelenik, és az import visszavonható. Az import a teljes rajzot lecseréli (megerősítést kér), a `type` sor megmarad.

**Amit a szerkesztő nem csinál:** nem hív szolgáltatást és nem futtat műveletet (a rajzon az élő állapotok látszanak, de a kattintás csak kijelöl), nem küld hálózati kérést. Az `R` billentyű 90°-os lépésekben forgat; a tulajdonságpanelen és YAML-ban tetszőleges fokérték (°) megadható. Csövet nem köt logikailag a szimbólumhoz: a „követés” csak mozgatáskor, a pontos egyezés alapján működik.

## 17. English summary

**Overview.** The card `custom:hvac-drawer-card` draws a schematic from five lists in its own YAML config: `pipes`, `symbols`, `labels`, `texts`, `bells` (`schema: 1`, frozen for 1.x with backwards-compatibility guarantee via `migrateConfig`). Coordinates are in canvas units (`canvas.width` x `canvas.height`, default 800 x 450, range 10..10000; `canvas.background`: `none` | `card`; `canvas.grid`: editor grid step 1..200, default 10). Options: `animations` (default true), `show_unavailable` (default true), `action_handler` (`auto` | `hass` | `internal`), `alarm_blink` (default true), `alarm_summary` (default false), `symbol_style` (`flat` | `modern` | `illustrated`, default `flat`). Unknown keys are ignored. Invalid required fields drop the element, invalid optional fields fall back to defaults, and the card shows an error list (path + code, see section 14; up to 200 entries, the first 50 are listed followed by an "and N more" line; the index in a path is the position in your own config) while still rendering everything else. Limits: 500 elements per list, 500 points per pipe, 50 rules per `state_rules`.

**Pipes.** `points` (>= 2 `[x, y]` pairs, required), `medium` (default `generic`; colours from `--hd-medium-<medium>` CSS variables, section 13), `width` 1..40 (6), `color` (safe CSS colour only), `flow` (entity; flowing when `on`, `open`, `opening` or numeric > 0), `dashed`.

**Symbols.** `type` (see the table in section 12 with sizes and port names), `x`, `y` (centre), `rotation` (arbitrary degrees, normalized to `[0, 360)`), `scale` 0.1..10, `mirror`, `entity`, `name`, `state_rules`, `manual.entity`, `position {attribute, min, max}`, `params` (only `manifold`: `layout: same_side` puts every branch on one side (flow, 80 units for a fan coil, return, 40 units to the next circuit; size circuits x 120 by 80; `circuits` 2..16; `side: left | right` for the main connection, default `left`); without `layout` the older drawing with branches on both sides, `circuits` 2..8; default 4 circuits. All three are in the editor, where connected pipe ends follow their branch), `modes` (only `mode_tile`: maps `manual_off`, `manual_on`, `auto`, `delayed`, `protected` to one state or a list; leave out the modes the device does not have; an unmapped state shows a question mark; without `modes` each key matches itself; `attribute` is honoured here). Set 2 adds 37 air handling, cooling, heat exchanger, fitting and meter types (table in section 12); mirrored or rotated variants use `mirror` / `rotation`. Also: `tap_action`, `hold_action`, `double_tap_action`. A port is at `(x + port.x, y + port.y)` for rotation 0, scale 1; for other values rotate/scale/mirror the port offset around the centre (see section 12). For other types `attribute` is accepted but unused in schema 1.

**Labels / texts.** Labels show an entity value (`attribute`, `precision` 0..6, `prefix`, `suffix`, `size`, `anchor`, `state_rules`); texts are static (`text`, `size`, `anchor`, `weight`).

**State rules.** First matching `{ when, look }` wins. `when` keys: `state`, `state_not`, `above`, `below`, `attribute`, `entity`, `unavailable` (all must match). A boolean attribute matches both of its names in `state` and `state_not` (`true` is `"true"` and `"on"`, `false` is `"false"` and `"off"`); a text or a number only itself. A non-empty `when` containing only `attribute` and/or `entity` without an actual comparison (`state`, `state_not`, `above`, `below`, `unavailable`) is rejected with `bad_when` and dropped; for an unconditional ("always") rule, omit `when` or use `{}`. Looks: `running`, `stopped`, `fault`, `warning`, `manual`, `unavailable`, `open`, `closed`, `heating`, `cooling`, `defrost`, `idle`, `off`. Without a matching rule the default look is chosen by domain / device class (section 9).

**Actions.** `none`, `more-info`, `toggle`, `perform-action` (`call-service` is converted), `navigate` (path starts with `/`), `url` (`http(s)://` or relative `/`), `fire-dom-event`, and the card's own `alarm-list` (opens the in-card alarm list; always handled by the card); optional `confirmation: true` or `{ text, exemptions: [{ user }] }`. An action may set its own `entity`, which overrides the element's entity (also for `toggle`). Defaults: tap and hold `more-info` when an entity is set, double tap `none`. With `action_handler: auto` the card fires the standard `hass-action` event on Home Assistant 2023.7 or newer and otherwise uses its own implementation (`hass-more-info`, domain-aware `toggle` for `lock`/`cover`/`valve`/`climate`/`water_heater`/`humidifier`/`media_player` with `homeassistant.toggle` fallback, `hass.callService`, ...). Services are only ever called on a user gesture. Keyboard: `Enter` / `Space` (`tap_action`), `Shift+Enter` / `Shift+Space` (`hold_action`), `Alt+Enter` / `Alt+Space` (`double_tap_action`).

**Alarms (section 15).** An entity is in alarm when (default) it is a `binary_sensor` with device class `problem`, `safety`, `smoke`, `gas`, `moisture` or `heat` and state `on`; `alarm_when` (one condition or a list of up to 20, any match) replaces the default (note: `alarm_when: { unavailable: false }` without another comparison emits an `alarm_always_available` warning because it alerts whenever the entity is available, while keeping the condition active); `alarm_unavailable: true` also treats unavailable / unknown / missing entities as alarms; without it, an unavailable entity only raises an alarm through an `alarm_when` condition that contains `unavailable: true`. `bells[]`: `x`, `y`, `entities` (required, up to 100; or `entity`), `name`, `scale` 0.3..5, `alarm_when`, `alarm_unavailable`, actions (tap default `alarm-list`, hold and double tap `none`). States: none (dim outline), active (red, count badge, blinks), acknowledged (red, count, check mark, no blink). `symbols[].alarm`: an entity id or `{ entity, alarm_when, alarm_unavailable }`; in alarm the symbol shows the `fault` look and a "!" badge, overriding every other look. The alarm list opens inside the card below the drawing (name -> `more-info`, Acknowledge / Acknowledge all, close with the button or Esc). Acknowledging only silences the indication, calls no service, is kept per browser tab (`sessionStorage`) and applies to one occurrence (state + `last_changed`). `options.alarm_blink: false` stops blinking (reduced motion always does); `options.alarm_summary: true` adds a header bell counting every alarm of the card. Error/warning codes: `no_entities`, `alarm_always_available`.

**Graphical editor (section 16, v0.3.0+).** In the card dialog, *Open drawing editor* opens a full-screen studio: symbol palette (92 built-in symbols across categories + custom SVG import, search, drag or click to add), canvas with grid, property panel, toolbar, and built-in help (`?` / `F1`). Select (click, Shift/Ctrl or the multi-select toggle, selection box), move with grid snap (Alt: free; arrow keys), rotate 90° (R), mirror (M), resize (+/−), copy/paste/duplicate/cut, delete, undo/redo (100 steps). Pipe tool (P): right-angled segments, snap to grid and to symbol ports (a click on a port routes there and finishes); pipe ends on a moved symbol's ports follow it. Properties: entity (suggestions from `hass.states`), actions, state rules, alarm/manual entities, position, canvas settings and options; keys the panel does not handle are kept. Import/export as YAML, JSON (512 KiB limit; YAML anchors, aliases, tags and multiple documents are rejected; `__proto__` keys dropped; validated like the card config; undoable), or one-way **Tessera (compact schematic)** (`hvac-tessera-v3`: the schema is at most 16 chunks of 1-64 characters, one per line; the whole `options` JSON stays within 1280 B; `e1`–`e18` entity slots; per-symbol size; live preview per tile size (2x2, 3x2, 4x3, full screen; omitted elements shown as a faint, dashed ghost layer with an × mark, toggleable); see [TESSERA.md](TESSERA.md); **experimental**, not yet tried on a device). *Done* sends the standard `config-changed` event; *Cancel* discards. Touch: tap to select, one-finger drag on empty space scrolls. The editor never calls services and makes no network requests.

**Custom SVG symbols (`custom_symbols`, v0.4.0+).** Up to 30 user-defined SVG symbols (≤ 32 KiB UTF-8, ≤ 400 nodes, depth ≤ 12) referenced as `type: custom_<id>`. Every custom SVG is rebuilt by an allow-list XML sanitizer (`src/symbols/custom.js`) stripping scripts, event handlers, `<foreignObject>`, and external URLs; the color keyword `active` binds to the card's state color. Error codes: `bad_custom_id`, `bad_svg`, `svg_removed`.
