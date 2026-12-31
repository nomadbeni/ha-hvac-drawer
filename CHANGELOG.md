# Változásnapló

A formátum a [Keep a Changelog](https://keepachangelog.com/hu/1.1.0/) mintáját követi, a verziózás [szemantikus](https://semver.org/lang/hu/). Legfelül a legújabb.

## [1.11.1] – 2026-12-31 (próbakiadás: `v1.11.1-beta.1`)

Ez próbakiadás: élő Home Assistanton és valódi kijelzőn még nincs kipróbálva.

### Módosítva
- **`state_not` logikai attribútumon:** igaz attribútumnál a `state_not: "on"` eddig teljesült, mostantól nem (hamisnál ugyanígy a `state_not: "off"`), mert a logikai érték `true`/`on`, illetve `false`/`off` néven is egyezik (#85).
- **`docs/DISPLAY.md`, bővült közös szerződés:** a kijelzőn választható opció legfeljebb 48 bájt (a hosszabbat az integráció kihagyja), az előzmény- és számválasz opcionális `decimal` mezőt kap a tizedesjellel; a logikai attribútum és a riasztásnevek mérete is rögzítve. A `fmt` nem változott (PR #94).

### Javítva
- **Logikai attribútum a feltételekben:** a `state: true` (`state_rules`, `alarm_when`) logikai attribútumon sosem teljesült; a `mode_tile` pedig a `"true"` szövegű hozzárendelést nem ismerte fel. Az integráció 0.5.0 változata ugyanígy értékel (#85).
- **Küldés a kijelzőre, bájtkeret:** a második áramlásnyilak és a színezés elhagyásáról a kártya a ténylegesen küldendő formátum mérete szerint dönt; eddig a 2400 bájt közelében olyan rajzot is küldhetett, amelyet az integráció elutasított (#82).
- **Nyitott szerkesztő, formázó csere:** a felirat a stúdióban is frissül, ha a Home Assistant lecseréli a formázó függvényeit.
- **ARCHITECTURE.md:** a mappafa a tényleges fájlokat sorolja fel (#89).
- **Formázó csere:** a felirat formázatlan maradt, amíg az entitása nem változott, ha a Home Assistant betöltés közben lecserélte a formázó függvényeit (#83).
- **Nyugtázás nézetváltáskor:** a más nézeten nyugtázott riasztás visszatéréskor már nem villog tovább (#84).
- **Számformátum:** a `none` és a `quote_decimal` beállítás a Home Assistant tizedesjelét követi (`en-US`, illetve `de-CH`), a böngésző nyelve helyett (#88).
- **Szerkesztő, nagyon hosszú cső:** a befoglaló keret számítása nem ad `RangeError` hibát (a PR #91 ellenőrzésének megjegyzése).
- **Szerkesztő, hosszú saját SVG:** az 5000 karakternél hosszabb saját szimbólum mentéskor, YAML-exportnál és importnál csonkult és eltűnt. A szerkesztő mostantól semmit nem vág le (200-nál több kulcsú objektumot és 1000-nél hosszabb listát sem); a 32 KB feletti SVG-t a kártya hibaként jelzi (#80).
- **Szerkesztő, azonosítók:** az azonosító nélküli elem nem veszi el a később megadott azonosítót; a szerkesztő ugyanazokat az azonosítókat osztja, mint a kártya (#86).
- **`toggle` saját `entity`-vel:** az alapértelmezett (`hass-action`) módban a kártya az elem entitását kapcsolta a műveletben megadott helyett; saját entitás nélküli elemen a kattintás nem csinált semmit (#81).
- **Tessera kompakt export:** a szimbólum entitásától eltérő entitást kapcsoló `toggle` eddig figyelmeztetés nélkül a szimbólum entitását kapcsolta volna; most nem kattinthatóként kerül ki, `unsupported_action` figyelmeztetéssel (#81).
- **Számjegyes szolgáltatás-tartomány:** a `perform_action` elfogadja pl. az `elkm1.speak_word` alakot, eddig `bad_action` hibát adott (#87).

## [1.11.0] – 2026-12-24

### Új
- **Osztó-gyűjtő, új elrendezés (tulajdonosi kérés):** minden ág egy irányba néz, sorrendben előremenő, egy fan-coilnyi hely, visszatérő; a két vízszintes cső távolabb van egymástól. Legfeljebb 16 kör, a fő ág bal vagy jobb oldalon csatlakozhat (`params.layout: same_side`, `params.side`). Új osztó ezzel jön létre; a meglévő rajzok a régi elrendezést tartják meg, a szerkesztő *Elrendezés* mezőjével válthatók át.

### Módosítva
- **MI-jelölés:** a szöveg nem jelenik meg a kártyán (hibapanel, szerkesztő, súgó, kártyaválasztó); a README-ben és a kiadott fájl fejlécében megmaradt.
- **Osztó-gyűjtő, körszám állítása:** az új elrendezésben az új kör a sor végére kerül, a meglévő ágak nem mozdulnak el.

## [1.10.0] – 2026-12-24

### Új
- **Osztó-gyűjtő, leágazások száma a szerkesztőben:** a kijelölt osztó-gyűjtőn 2 és 8 kör között állítható (eddig csak YAML-ban, `params.circuits`). A körökre kötött csövek vége követi az eltolódó leágazást.

### Javítva
- **Osztó-gyűjtő csatlakozási pontjai:** a szerkesztő és a kijelzőre küldés a beállított körszámtól függetlenül mindig a 8 körös csatlakozási pontokkal számolt; mostantól a rajzolt körökhöz illeszt.
- **Osztó-gyűjtő, üres vagy hibás `params.circuits`:** az üresen hagyott vagy nem szám érték a leírásnak megfelelően 4 kört ad (eddig 2-t).
- **Osztó-gyűjtő, körök sorszáma sötét témában:** sima és illusztrált stílusban a számok a téma szövegszínét kapják, így sötét háttéren is olvashatók. Illusztrált stílusban a szám a csonk mellé került.

### Módosítva
- **Szerkesztő, felesleges mezők:** a *Kézi üzem entitás* mező csak vezérelhető berendezésnél látszik, az üzemmód-jelkockánál a *Riasztás entitás* mező sem. A már kitöltött mező továbbra is megjelenik; a rajzok kinézete és a YAML nem változik.

## [1.9.0] – 2026-12-23

### Új
- **Üzemmód-jelkocka szimbólum (`mode_tile`):** egy entitás állapotából mutatja az aktuális üzemmódot (kézi ki, kézi be, automata, késleltetett, védett), mindhárom rajzstílusban. Az eszközön nem létező üzemmód a `modes` beállításból kihagyható; ismeretlen értéknél kérdőjel látszik. A szerkesztőben külön *Üzemmódok* mezők.

### Javítva
- **Kijelzőre küldés: régi integráció figyelmeztetése (#72):** `fmt < 3` (régebbi, `fmt 2`-es) integrációnál a küldési párbeszédablak mostantól megjeleníti a `w_old_integration` figyelmeztetést (`data-code="old_integration"`), a `tap_kind_left` mellett és önállóan (más figyelmeztetés nélkül) is, aszinkron `hvac_drawer/info` válasz után is frissítve.
- **Kijelzőre küldés: érintéstípusok szűrése a korlát, az összegző és a diff előtt (#74):** a `displayCompile` a támogatott `tapKinds` lista szerint már a 40-es érintéskorlát (`tap_limit`), az összegző sor (`.send-sum`) és a változás-összefoglaló (`displayDiff`) előtt kiszűri a régebbi integráció által nem támogatott érintéstípusokat (`tap_kind_left`), így azok nem veszik el a helyet `toggle` érintések elől, és változatlan rajz újraküldésekor nem okoznak hamis `T +N` / elmozdult eltérést (`displayReadD` a `d` v2 / `fmt 3` 10 karakteres `V` rekordját is értelmezi).

### Módosítva
- **Kijelzőre küldés: böngészős tesztlefedettség bővítése (#73):** a `test/fixtures/display-workshop.js` mintarajz `name`-es megerősítéses `toggle` és `select` érintést is kapott, a `test/browser_test.py` `WS_MOCK` pedig késleltetett `hvac_drawer/info` módot az aszinkron figyelmeztetés-frissítés és a `fmt 2`-es `kind`/`name`/`select` szűrés regressziós teszteléséhez.

## [1.8.0] – 2026-12-22

### Javítva
- **Konfigurációs automatikus azonosítók (#61):** a `cfgList` előre összegyűjti az elemek kifejezett azonosítóit, így a korábbi azonosító nélküli elemek automatikus azonosítója (`s1`, `s2`…) nem veszi el a később megadott kifejezett azonosítót, és nem okoz hamis `dup_id` hibát.
- **Feltétel-ellenőrzés (`when` / `alarm_when`, #62):** a csak `attribute` és/vagy `entity` mezőt tartalmazó, tényleges összehasonlítás nélküli feltételeket a `cfgWhen` `bad_when` hibával elutasítja és eldobja (nem okoznak állandó riasztást vagy mindig illeszkedő szabályt); az üres `{}` szabálynál továbbra is megengedett, riasztásnál elutasított. *(Meglévő konfigurációt érinthet: ha eddig `when: { entity: … }` szerepelt „mindig” szabályként, használd `when` nélkül vagy `when: {}`-vel.)*
- **Trend mini-grafikon: inkrementális frissítés (#63):** az első, teljes ablakos előzményletöltés után a kártya nem tölti le percenként újra a teljes időablakot; közben csak az élő állapotváltozásokat fűzi hozzá (a bal oldali horgonypont megőrzésével), és 15 percenként inkrementálisan (az utolsó szinkronizálástól) kér frissítést.
- **Trend mini-grafikon: WS-hibák jelzése (#64):** a `history/history_during_period` hívás hibái nem vesznek el csendben; konfigurációnként egyszer `console.warn` naplózza a parancsnevet és a biztonságos hibakódot (titok és entitásérték nélkül), az üres grafikon `<title>` eszköztippje pedig a lokalizált „Az előzmény nem érhető el” / „History unavailable” szöveget mutatja.
- **Trend mini-grafikon: le- és visszacsatolás (#65):** ha a kártya az első előzménylekérés (vagy egy inkrementális frissítés) közben lekerül a DOM-ról, a `SparkStore.invalidate()` visszaállítja a várakozó bejegyzések időbélyegét, így visszacsatoláskor azonnal újra lekéri az előzményt (nem marad akár 60 mp-ig üres).
- **Belső műveletkezelő (`action_handler: internal`, #66):** a `toggle` művelet tartományfüggő szolgáltatást hív (`lock`, `cover`, `valve`, `climate`, `water_heater`, `humidifier`, `media_player`), egyéb tartományoknál továbbra is `homeassistant.toggle` fut (`resolveToggleService`).

### Hozzáadva
- **Kijelzőn alapjel és számérték állítása (`number` / `input_number`, #57):** a `Küldés a kijelzőre` (`hvac-display` 3) alapértelmezett vagy `more-info` `tap_action` esetén automatikusan `kind: "number"` érintési területként (`d` jelző: `"3"`) exportálja a `number` és `input_number` entitásokat; a kijelző a `hvac_drawer/number` WS paranccsal kéri le az élő tartományt (`min`, `max`, `step`, mértékegység), és `hvac_drawer.set_number` művelettel állítja az értéket.
- **Érintéstípusok egyeztetése az integrációval (#57, ellenőrzési javítás K-1):** a kártya csak az integráció `hvac_drawer/info` válaszának `tap_kinds` listájában szereplő érintéstípusokat küldi (lista nélkül: `toggle` és `select`); a régebbi integráció által nem ismert `number` érintést `tap_kind_left` figyelmeztetéssel kihagyja, így a küldés nem bukik el `invalid_format` hibával.
- **Riasztás figyelmeztetés (`alarm_always_available`, #67):** önálló `alarm_when: { unavailable: false }` feltétel esetén (más összehasonlítás nélkül) nem blokkoló konfigurációs figyelmeztetés jelenik meg a kártyán és a szerkesztőben is (HU/EN), a feltétel megőrzésével; dokumentálva: `docs/CONFIG.md`, `docs/FEATURES.md`, `docs/GUIDE.md`.

### Módosítva
- **Kijelzőre küldés, `select` / `input_select` (#57):** a választó érintési terület csak alapértelmezett vagy `more-info` `tap_action` esetén jön létre (eddig minden `tap_action`-nél, `none` kivételével). `toggle` mellett `tap_domain`, `navigate` / szolgáltatáshívás mellett `actions_omitted` figyelmeztetés jelenik meg, és nem lesz érintés.
- **Trend adatkezelés tiszta modulban (`src/spark_store.js`, #68):** a trend gyorsítótára, lekéréstervezése, válaszfeldolgozása és élő pont-hozzáfűzése kikerült a `src/card.js`-ből a DOM-mentes `SparkStore` modulba (egységtesztekkel: `test/unit/spark_store.test.mjs`).
- **Közös felirat-értékkiolvasás (`labelRawValue`, #69):** a `computeLabelView` (`src/rules.js`) és a `SparkStore.appendLive` (`src/spark_store.js`) közös tiszta segédfüggvényt használ.

## [1.7.1] – 2026-12-21

### Javítva
- **Trend mini-grafikon (`labels[].sparkline`, PR #60):** a `src/card.js` a nem létező `history/history_during_timestamp` WebSocket parancs helyett a valós Home Assistant **`history/history_during_period`** parancsot hívja, így a trend mini-grafikon élő Home Assistantban is megjelenik. A `test/browser_test.py` `callWS` mockja, a `src/sparkline.js` kommentje, a `docs/CONFIG.md` és a `docs/FEATURES.md` is frissült.

### Hozzáadva
- **Képes funkció- és beállítási útmutató (`docs/FEATURES.md`, PR #59):** teljes magyar összefoglaló minden funkcióról, a 3 szimbólumstílusról (`flat`, `illustrated`, `modern`), minden szimbólum-beállításról, mind a 91 beépített szimbólumról, a trend mini-grafikonról, a riasztáskezelésről, a grafikus szerkesztőről, a kijelzőre küldésről és a hibakódokról, új képekkel (`docs/img/`).
- **Kötelező dokumentációs szabály (`AGENTS.md`, `docs/REVIEW.md`):** minden új funkció, új szimbólum, új/módosított konfigurációs opció vagy látható UI-változás esetén bővíteni kell a `docs/FEATURES.md` fájlt (és vizuális változásnál a képeket a `docs/img/` mappában).

## [Kiadatlan]

### Hozzáadva
- **Trend mini-grafikon felirat mellett (`labels[].sparkline`, `src/sparkline.js`):** a Home Assistant előzményeiből (`history/history_during_timestamp` a `hass.callWS`-en át, kártyánként egy kérés, legfeljebb percenként) kis vonaldiagram rajzolódik a felirat mellé (`sparkline: true` vagy `{ hours, width, height, position, color }`). A tiszta függvények (`src/sparkline.js`) ablakra vágnak, min/max vödrökkel legfeljebb ~120 pontra ritkítanak, és SVG útvonalat adnak. Két lekérés között az élő állapotváltozások pontként hozzáfűződnek; csak az érintett felirat és trendje frissül. A szerkesztőben be/ki kapcsolható, az időablak és a pozíció állítható. Kijelzőre küldéskor `sparkline_left` figyelmeztetés jelenik meg. A grafikon dekoráció (`aria-hidden="true"`).
- **Küldés a kijelzőre, használhatóság (#41):**
  - **Gyakori méretek gyorsgombokkal:** 1228 × 685 (az üres, teljes oldalas csempe belseje 1280 × 800-as kijelzőn; alapérték, a súgóban kiemelve), 480 × 480, 800 × 480, 1280 × 800. A szélesség és a magasság mezője mindig látszik (200–1280), a beírt mérethez illő gomb lenyomva látszik.
  - **Értékdoboz-előrejelzés:** figyelmeztetés, ha egy érték a kijelzőn várhatóan csak kisebb betűvel fér a dobozába (`value_shrink`), vagy a legkisebb betűvel is kilóg belőle (`value_over`). Becslés a kijelző betűkészletével (Roboto, 14/18/24 képpont, inkább bővebben) a mostani állapotra és a legrosszabb esetre (előjel és számjegyek); az állapotok változását követi. A küldést nem akadályozza. Új, tiszta függvények: `src/display/forecast.js`.
  - **Változás-összefoglaló újraküldés előtt:** ha ugyanazzal az azonosítóval (`slug`) már van rajz, a panel megmutatja, mi változik: élő elemek fajtánként (pl. „+2 érték, −1 kapcsoló”), méret, név, illetve hogy az elemek helye változott-e. Az előző rajz adatait a képentitás `d` attribútumából olvassa; a szerződés és az integráció nem változott. Hogy melyik entitás vagy szabály változott, az nem látható (az integráció nem teszi közzé).

### Javítva
- **Küldés a kijelzőre, az utóellenőrzés megjegyzései:** az értékdoboz-előrejelzés az ékezetes betűket (Á, Ő, ű…) az alapbetűjük szélességével számolja (a nagybetűket eddig keskenyebbnek vette, így egy figyelmeztetés kimaradhatott), a `…` jelet szélesnek; az élő elem szélessége a bal szélétől mérve is a képen belül marad (`x + w` legfeljebb a kép szélessége); a küldésablak bezárásakor az állapotfrissítés időzítője is alaphelyzetbe kerül.
- **Küldés a kijelzőre:** ha a hosszú csövek második áramlásnyila az élőelem- vagy a bájtkorlát miatt kimarad, erről is figyelmeztetés jelenik meg (`flow_second`); eddig csendben maradt ki. Az élő elemek szélessége (`w`) is a kép szélességén belül marad, mint az `x` és az `y` (#40).
- **`docs/DISPLAY.md`:** a közös szerződés két új pontja a Tessera-plugin 0.6.2-ből (türelmi idő a hiányzó képnél, sarokjelvény a régi vagy hiányzó képnél), hogy a három tárolóban egyezzen; a kártya működése nem változott.
- **README:** a kijelzőre küldés a funkciólistában is bétaként szerepel (csak a v1.7.0 próbakiadásban), a fejléccel és a változásnaplóval egyezően (#40).

## [1.7.0] – 2026-12-20 (próbakiadás: `v1.7.0-beta.1`, `v1.7.0-beta.2`)

### Hozzáadva
- **Küldés a kijelzőre (`src/display/`, `src/editor/send.js`):** a rajzszerkesztő új gombja a rajzból pontosan a csempe méretében sötét és világos háttérképet készít, kiszámolja az élő elemek (érték, állapotjel, szelepállás, áramlásnyíl, harang) és az érinthető területek helyét, és kattintásra a HVAC Drawer integrációnak küldi (`hvac_drawer/publish`). Előnézet mindkét színben, figyelmeztetések az arrébb tett, rövidített vagy kihagyott elemekről, érthető üzenet, ha az integráció hiányzik, régi, vagy a felhasználó nem rendszergazda. Formátum: `docs/DISPLAY.md`; közös tesztvektorok: `test/fixtures/display-vectors.json` (`tools/display_vectors.mjs`).

### Módosítva
- **Tessera kompakt séma export:** régebbi módszerként jelölve; a teljes séma egy gombbal, egyben másolható, vágólap-hozzáférés nélkül (sima http) is.
- A rajzszerkesztő eszköztárának gombcsoportjai keskeny képernyőn több sorba törnek.

### Javítva
- **Küldés a kijelzőre: a kép jobban követi a kártyát** (kijelzős próba visszajelzése, a `v1.7.0-beta.1` után):
  - két csőből álló saroknál vagy elágazásnál nem készül felesleges csőszakasz a közeli szimbólumig, és a csatlakozási pontnál forduló cső nem ferdül el;
  - a szimbólumok rögzített színei (pl. a hőcserélő piros és kék sarka, az érzékelő gyűrűje) megmaradnak;
  - **a gépek az állapotuk színét veszik fel**, mint a kártyán (járó szivattyú, égő láng): a kártya színezést is küld, az integráció állapotváltáskor ebből készít új képet. Az adatformátum `hvac-display` 2; **integráció 0.2.0 és Tessera-plugin 0.6.0 kell hozzá**, és a rajzot újra kell küldeni. Ha a színezés nem fér a küldeménybe, a gépek semlegesek maradnak, és figyelmeztetés jelenik meg. A szabad hely híján gépre kerülő felirat színezéskor is ép marad;
  - a csövek vastagsága a kártyáéval arányos (eddig 25%-kal vastagabb volt);
  - az értékek mögött nincs doboz, csak ha az érték szabad hely híján rajzelemre kerül.
- **`modern` stílus, három szelep (`valve_2way_motor`, `valve_3way_mix`, `valve_bypass`):** a rajz tengelye 3–4 egységgel a csatlakozási pontok mellett futott, ezért a cső nem a karima közepén érkezett. A tengely most a csatlakozási pontok vonalában van; a méret és a csatlakozási pontok nem változtak. A `modern` galériaképek újragenerálva.

## [1.6.0] – 2026-12-18

### Módosítva
- **Tessera export: `hvac-tessera-v3` formátum (a `v2` helyett; a kísérő plugin 0.4.0-tól).** A szimbólumrekord a forgatás után a rajz szerinti méretet is hordozza (`S<kind><xy><rot><w><h>…`), így a kijelzőn a csövek a szimbólumok széléhez érnek. Legfeljebb 18 entitás (`e1`–`e18`, index `0`–`h`); a 12. utáni entitások a 1280 B-os keretből a rajz elemei előtt esnek ki (`entity_budget` figyelmeztetés). A rövid, semmihez nem csatlakozó, áramlás nélküli egyenes csövek (jelmagyarázat-vonalak, amelyek mellől a szöveg úgysem kerül át) kimaradnak (`detached_pipe_omitted`). A `v2` és a `v1` séma továbbra is beolvasható. Az előnézet a szimbólumok saját méretét mutatja. Új közös tesztvektorok: `test/fixtures/tessera-v3-vectors.json` (a `v2` vektorai befagyasztva maradnak). A `confirmation_dropped` figyelmeztetés a plugin csempeszintű megerősítés-kapcsolójára utal.

### Javítva
- **Dokumentáció, Tessera:** a `docs/GUIDE.md` (HU/EN) a régi `hvac-tessera-v1` formátum helyett a jelenlegi `hvac-tessera-v2` exportot írja le (64 karakteres sorok a csempe `schema` listájába, soronként egy elem, sorrendben; plugin telepítése *Plugins → Add with a link*). A `docs/TESSERA.md` `position_omitted` magyarázata a kísérő plugin 0.3.0 óta meglévő szelepállás-sávjához igazítva.

## [1.5.0] – 2026-12-15

### Hozzáadva
- **Egykattintásos sablon-sémák a grafikus szerkesztőben (`src/editor/model.js`, `studio.js`):** 3 komplett, derékszögű csövekkel összekötött gépészeti alapséma kitalált entitásokkal — **Kazánkör** (`boiler_loop`), **Hőszivattyús kör** (`heat_pump_loop`) és **Légkezelő** (`ahu_basic`). A rajzfelület felső eszköztárának „Sablonok” választójából egy kattintással betölthetők, megőrzik a kártya opcióit és saját szimbólumait, és `Ctrl+Z`-vel visszavonhatók. HU/EN feliratok, egység- és böngészős tesztek.

### Módosítva
- **Nagy testű szimbólumok állapotjelzésének erősítése (`illustrated` és `modern` stílus):** a méretek és csatlakozási pontok változatlanok maradtak. Az `illustrated` stílusban a nagy gépek (`boiler_gas`, `boiler_solid`, `fireplace_water`, `heat_pump_monoblock`, `heat_pump_indoor`, `chiller`, `ac_outdoor`, `ac_indoor`, `dry_cooler`, `district_heating_station`, `cooling_tower`) felső állapotjelző sávot (`statusBar`), a hengeres tartályok (`buffer_tank`, `dhw_tank`, `chilled_water_tank`, `dirt_separator`, `air_separator`) erősebb tónust és állapotgyűrűt (`statusRing`) kaptak. A `modern` stílusban a `buffer_tank`, `dhw_tank`, `chilled_water_tank`, `plate_heat_exchanger` és `cooling_tower` kapott markáns `ledBar` állapot-LED sávot, a `heat_pump_indoor` LED sávja nagyobb lett.
- **Galériaképek optimalizálása:** a 6 teljes galériakép (`docs/img/symbols/gallery-*.png`) 256 színű palettás PNG-re tömörítve (12,63 MB → 4,16 MB, 67% megtakarítás), látható minőségromlás nélkül; a `test/browser_test.py` `--update-screenshots` módja automatikusan elvégzi a tömörítést (`_opt_png`), ha a Pillow elérhető.

## [1.4.1] – 2026-12-15

### Hozzáadva
- **`modern` stílus galériaképei:** `docs/img/symbols/gallery-modern-light.png` és `docs/img/symbols/gallery-modern-dark.png` (91 szimbólum, 10 állapot, világos és sötét téma); a `test/browser_test.py` mindkét témában ellenőrzi és `--update-screenshots` módban frissíti őket.

### Javítva
- **`pv_panel` és `solar_collector` állapotszíne:** a `flat` és a `modern` stílusban a napelem mindig kék volt, most az állapot színét veszi fel (mint az `illustrated` stílusban).

### Módosítva
- **Illusztrált stílus, kis szimbólumok nagyítása** (méret és csatlakozási pontok változatlanok, a csövek nem mozdulnak): `pump` (a ház sugara 14 → 17), `water_meter` (10 → 12,5, a csatlakozás magasságában középen), `air_vent` és `expansion_vessel` (nagyobb test, arányosan nagyobb csatlakozó). `valve_2way`, `valve_2way_motor`, `strainer` és `valve_ball` nagyobb szeleptest (a csonkok a csatlakozási pontig érnek), nagyobb kézikerék, működtető és golyó. `valve_balancing`, `valve_solenoid` és `electric_heater` is nagyobb. A galériaképek újragenerálva.

## [1.4.0] – 2026-12-09

### Hozzáadva
- **Két új szimbólumtípus (5. készlet, 89 → 91 beépített szimbólum), mindhárom stílusban (`flat`, `modern`, `illustrated`):** `fireplace_water` (vízteres kandalló, 80 × 100, `flow` és `return` csatlakozás jobbra, a láng az állapot színében) és `water_tap` (vízcsap / vételi hely, 30 × 30, `in` csatlakozás jobbra, a szeleptest és a csepp az állapot színében). HU/EN név, szerkesztőpaletta (hőtermelők, illetve szivattyúk és szelepek), Tessera-kategória (`bo`, `v2`), `docs/SYMBOLS.md` (5. készlet), `docs/CONFIG.md` (csatlakozási pontok), galériaképek.
- **Illusztrált szimbólumstílus (`options.symbol_style: "illustrated"`, `src/symbols/illustrated.js`) mind a 89 beépített szimbólumra:** a tulajdonos által mintának adott gépészeti séma hangulatában (saját rajz, nem másolat): világos, finoman árnyalt, lekerekített testek enyhe vetett árnyékkal, kör alakú szivattyú „>” nyíllal, kerek „T”/„P” érzékelőfejek szárral, fém tárolóhengerek tisztítónyílás-peremmel, pirosból kékbe váltó hőcserélő csőkígyó, ventilátoros kültéri egységek forgó lapáttal, falikazán és beltéri egység kijelzővel. A méretek és csatlakozási pontok változatlanok, a stílusok között váltva a csövek nem mozdulnak. Színátmenet `url()` nélkül, áttetsző sávokkal; minden szín CSS-változó (`--hd-i-*`, felülírható: `--hd-symbol-i-*`). Az állapotszín áttetsző tónusként és a szivattyúnyíl, láng, lapát, szelepháromszög színeként jelenik meg; a vékony külső szárak a csonk középtónusával sötét témán is látszanak. Stílusváltó a szerkesztő gyorspanelén és a rajzfelület kártyabeállításainál; HU/EN szótár; galériaképek: `docs/img/symbols/gallery-illustrated-{light,dark}.png`; egység- és böngészős tesztek (390 és 1366 px, világos és sötét).

## [1.3.1] – 2026-12-09

### Javítva
- **Tessera export: egyedi sémadarabok:** a Tessera a `multiple` szöveglistában az ismétlődő értékeket elutasítja vagy eldobja, ezért két azonos darab (ismétlődő elemekből álló rajznál) az egész sémát elveszítette. A `tesseraChunk()` mostantól garantálja, hogy minden darab különbözik: az ütköző darabot rövidebbre (63, majd kevesebb kódpont) vágja, és onnan folytatja; az `edParseTessera()` az azonos darabokat `duplicate_chunk` hibával elutasítja. A 64 karakteres korlát a Tessera forrásából ellenőrizve kódpontban értendő (`docs/TESSERA.md`). Új egységteszt és közös vektorok.

## [1.3.0] – 2026-12-09

### Hozzáadva
- **Kimaradt elemek a Tessera-előnézet rajzán (#27):** a kijelzőn nem megjelenő elemek (ritkítás, kapacitás, nem támogatott entitás/attribútum, szabad szövegek) halvány, szaggatott „szellemrétegként” látszanak ugyanazzal a koordináta-leképezéssel, × jellel (nem csak színnel), jelmagyarázattal és „Kimaradt elemek mutatása” kapcsolóval (alapból be). A kimaradt csövek száma már konfigurációs csövenként pontos (nem szakaszonként). `edExportTessera().kept`, `tesseraOmittedGhosts`; egység- és böngészős teszt (világos és sötét).
- **Élő Tessera-előnézet a szerkesztőben (#27):** az Import / Export → Tessera nézetben a kompakt séma kirajzolódik (cső, szimbólumdoboz, felirat, harang) a plugin leképezésével (egységes, középre igazított léptékű, a fejléc `r` értékéből), méretválasztóval (2 × 2, 3 × 2, 4 × 3 csempe, teljes képernyő; becsült csempeméret: 120 px + 8 px köz, teljes képernyő 480 × 320 px), az érinthető szimbólumok szaggatott kerettel és a kimaradt elemek darabszámával. Tiszta függvények: `tesseraPreviewModel`, `tesseraPreviewOmitted`; egység- és böngészős teszt.

### Módosítva
- **Tessera kompakt séma `hvac-tessera-v2` (#25):** a séma ≤ 64 karakteres darabokban kerül a Tessera `schema` szöveglistájába (legfeljebb 16 darab; a Tessera szöveges opciója legfeljebb 64 karakter, ezért a `v1` nem jutott el a kijelzőre). A méretkeret a teljes `options` JSON (≤ 1280 B, a darabok idézőjeleivel és vesszőivel együtt); a külön 1023 B sémakorlát megszűnt. Kétkarakteres 36-os koordináták (0–1295, finomabb felbontás, kevesebb bájt), képarány a fejlécben (`v2;r=<szélesség×100/magasság>`), elválasztók nélküli rekordok (`P`, `S`, `L`, `B`). Az `alarm_unavailable` átkerül (`u` jelző szimbólumriasztáson és harangon), ezért az `alarm_unavailable_omitted` figyelmeztetés megszűnt. A csomagból kikerült a `title` (a pluginnak nincs ilyen opciója). A szerkesztő a darabokat soronként mutatja, a `v1`-et már nem exportálja; az `edParseTessera()` a `v1`-et visszafelé kompatibilitásból még értelmezi. Pontos leírás: `docs/TESSERA.md`; közös tesztvektorok a C++ pluginhoz: `test/fixtures/tessera-v2-vectors.json`. **A kijelzőn csak a `v2`-t értelmező pluginnal működik** (tessera-hvac-drawer#2, #4).

### Dokumentáció
- **Tessera-állapot és `docs/TESSERA.md` (#26):** a README (HU/EN) a Tessera exportot **kísérletinek** jelöli (valódi kijelzőn nem próbáltuk; tessera-hvac-drawer#2–#4 javításáig a kijelzőn nem használható). A `TESSERA.md` kategóriatáblája teljes (89 szimbólum), és egységteszt veti össze a `TESSERA_SYMBOL_KIND` táblával; a 8 domain korlát opciónként értendő (`domains` 1–8), a Plugin API 0.26 óta 24 opció lehet egy csempén, a szöveges opció korlátja 64 karakter.

### Javítva
- **Tessera export: kapcsolás csak kifejezett `toggle` esetén (#22):** az exportáló már nem tesz `t` (toggle) műveletet az alapértelmezett vagy `more-info` szimbólumokra, és `sensor`/`binary_sensor`/`climate`/`water_heater` entitáson sem; `t` csak kifejezett `tap_action: toggle` + `switch`/`fan`/`input_boolean`/`valve` esetén. Nem támogatott művelet (`navigate`, `url`, `perform-action`, nem kapcsolható entitáson kért `toggle`) `unsupported_action`, az elveszett `confirmation` új `confirmation_dropped` figyelmeztetést ad.
- **Tessera export: attribútumos felirat (#23):** az `attribute`-ot mutató feliratok kimaradnak (`label_attribute_omitted` figyelmeztetés), nem az entitás állapotát jelenítik meg, és entitásrekeszt sem foglalnak.
- **Tessera export: figyelmeztetések az elhagyott funkciókra (#24):** új `alarm_when_omitted`, `alarm_unavailable_omitted` (a `v2` `u` jelzője később megszüntette), `state_rules_omitted`, `position_omitted`, `manual_omitted` és `secondary_action_omitted` figyelmeztetések (HU/EN) a szerkesztő Tessera nézetében; a formátum nem változott.

## [1.2.1] – 2026-12-08

### Javítva
- **Forgatott szimbólumok valódi kontúrjára illesztés (`edSnapProbe`, #20):** a grafikus szerkesztőben a szenzor mérési pontjának húzása nem 90°-os többszörös szögben elforgatott szimbólumoknál (pl. 45°) mostantól a tengelypárhuzamos befoglaló helyett a valódi elforgatott (OBB) téglalap 4 oldalára és középpontjára illeszt (`src/editor/model.js`, `test/unit/editor.test.mjs`).

## [1.2.0] – 2026-12-08

### Hozzáadva
- **Szenzor mérési pont (`symbols[].probe: [x, y]`):** a szenzorok alján megjelenő húzható ponttal (`.ed-probe`) a grafikus szerkesztőben ráhúzható egy vékony szaggatott mérővezeték és kontrasztos jelölőpont bármely csőre, eszközre vagy elemre (automatikus illesztéssel csőszakaszra, portra, elem szélére/közepére vagy rácsra; külön `g.probes` SVG-rétegben a szimbólumok fölött; dupla kattintással törölhető; a tulajdonságpanelen `Pont X` / `Pont Y` mezőkkel is szerkeszthető).

## [1.1.0] – 2026-12-07

### Hozzáadva
- **4. szimbólumkészlet (`src/symbols/library4.js` + `src/symbols/modern.js`, +20 új típus → 89 beépített szimbólum):** saját rajzú, szabványos európai gépészeti SCADA jelképek a DIN 2481 / DIN EN ISO 14617 / DIN 1946 / VDI 3814 / DIN EN 62424 mintájára, `flat` és `modern` 2.5D HMI stílusban is: `valve_4way`, `valve_ball`, `valve_butterfly`, `valve_solenoid`, `valve_pressure_reducing`, `dirt_separator`, `air_separator`, `pump_double`, `shell_tube_hx`, `boiler_solid`, `damper_motor`, `electric_duct_heater`, `dehumidifier`, `droplet_eliminator`, `mixing_box`, `co2_sensor`, `humidity_sensor`, `level_sensor`, `flow_meter`, `frost_thermostat`.
- **Tetszőleges fokos (°) elforgatás (`symbols[].rotation`):** a kártya (`src/config.js`, `src/render/svg.js`) és a grafikus szerkesztő (`src/editor/model.js`, `src/editor/props.js`) mostantól bármely valós fokértéket elfogad és `[0, 360)` tartományra normalizál (pl. `45`, `-45` → `315`, `22.5`), pontos befoglaló téglalap- és portkoordináta-számítással; a szerkesztő tulajdonságpaneljén fokban megadható numerikus beviteli mező váltja a korábbi 90°-os legördülőt (az `R` billentyű továbbra is +90°-kal forgat).
- **Tessera export figyelmeztetések (`src/editor/tessera.js`, `src/i18n.js`):** explicit `rotation_rounded` figyelmeztetés a nem 90°-os többszörös forgatások kerekítésére, és `valve_4way_simplified` figyelmeztetés a jelenlegi firmware-kompatibilitás miatt háromutúként (`v3`) exportált négyutú szelepekre.

## [1.0.1] – 2026-12-07

### Hozzáadva
- Belső műveletkezelő (`action_handler: "internal"`) módban a sikertelen vagy elutasított `hass.callService()` hívásoknál a kártya látható figyelmeztetést (`.action-err[role="alert"]`) jelenít meg a szolgáltatás nevével és a hibaüzenettel, valamint `hvac-drawer-action-error` eseményt küld (`console.error` nélkül).
- Bővített Tessera export kompatibilitási figyelmeztetések (`texts_omitted`, `label_prefix_omitted`, `pipe_style_omitted`) és magyar/angol fordításaik.
- A GitHub Actions ellenőrző munkafolyamata (`.github/workflows/validate.yml`) önálló Playwright `browser` feladattal futtatja a `test/browser_test.py` böngészős teszteket is.

### Javítva
- A `heat` `device_class`-ú `binary_sensor` entitások alapértelmezetten hiba (`fault`) megjelenést kapnak és riasztanak (`src/rules.js`, `src/alarms.js`).
- A `url` művelet `url_path` mezője a `http(s)://...` címek mellett a biztonságos, `/`-jellel kezdődő helyi útvonalakat is elfogadja (`//`, `\` és szóköz továbbra is tiltva, `src/config.js`).
- Az `alarm-list` művelet is tiszteletben tartja a `confirmation` megerősítési beállítást, a többi művelethez hasonlóan (`src/actions.js`).
- Billentyűzetes támogatás kiegészítése az interaktív elemeken: `Shift+Enter` / `Shift+Space` → `hold_action`, `Alt+Enter` / `Alt+Space` → `double_tap_action` (`src/actions.js`).
- A nyitott riasztáslista (`alarmRenderList`) változatlan aláírás esetén kihagyja a DOM újraépítését, így független `hass` frissítéseknél megőrzi a DOM-elemeket és a fókuszt (`src/render/alarm_ui.js`).
- A saját SVG szimbólumok csatlakozási pontjainak ellenőrzése (`customPorts`) 8-nál több portnál `too_many`, érvénytelen `dir` esetén `bad_value` (`dir`) hibát jelent, az alapértelmezett `"e"` megtartása mellett (`src/symbols/custom.js`).
- A szerkesztő YAML/JSON importálójának (`edImportText`) UTF-8 bájtszámlálója a szurrogát párokat helyesen 4 bájtnak számolja 6 helyett (`src/editor/yaml.js`).

## [1.0.0] – 2026-12-05 (M6 – stabil)

### Hozzáadva (M6)
- 142 elemes teljesítményteszt (`stress` minta: 40 cső, 50 szimbólum, 36 felirat, 10 szöveg, 6 harang + 30 független entitás) 768×1024 px falitablet nézetben, 4× CPU lassítással (`test_performance_stress` a `test/browser_test.py`-ban): kezdeti felépítés ~116 ms, nem érintett entitások ~0,57 ms (0 újrarajzolás), 60 db 1 mp-es frissítés átlag ~0,48 ms (p95 ~1,5 ms).
- `Intl.NumberFormat` gyorsítótár (`src/format.js`) és diff alapú cső-attribútum frissítés (`svgSetAttr` a `src/render/svg.js`-ben) a 100+ elemes frissítések gyorsításához.
- Akadálymentességi átnézés, javítások és automatikus böngészős teszt (`test_accessibility`): díszítő SVG rétegek (`g.pipes`, `.sym .art/.ovl`, `.bell .bell-art`) és összesítő számláló `aria-hidden="true"`, kártyacím `role="heading" aria-level="2"`, `aria-expanded`/`aria-controls` az összesítő harangon és a szerkesztő Import/Export gombján, tartalék dialógus `aria-modal="true"`, rajzlap `role="region"`, kontrasztosabb figyelmeztetés tartalékszín (`#c76b00`).
- `schema: 1` rögzítése az 1.x verziókhoz: táblavezérelt, nem mutáló és prototípus-biztos `migrateConfig()` futtató (`CFG_MIGRATIONS`, `src/config.js`) és átfogó migrációs / visszafelé kompatibilitási egységtesztek (`test/unit/migration.test.mjs`, v0.1–v0.5 konfigurációk, jövőbeli/hibás sémaverzió).
- Teljes HU/EN dokumentáció és GYIK frissítése (`docs/GUIDE.md`, `docs/CONFIG.md`, `docs/ARCHITECTURE.md`): saját SVG, Tessera export, teljesítmény, akadálymentesség, `schema: 1` stabilitás, HACS egyéni tároló döntés (nem kerül beküldésre a HACS alapértelmezett listájára).
- Választható modern (2.5D HMI) szimbólumstílus (`options.symbol_style: "flat" | "modern"`, `src/symbols/modern.js`) mind a 69 beépített szimbólumra, élő stílusváltó mezővel a szerkesztő gyorspanelén és a rajzfelület kártyabeállításainál.

### Javítva (a független M6 és modern stílus ellenőrzések nyomán)
- A natív `HTMLDialogElement.showModal()` nélküli tartalék (fallback) szerkesztői dialógus most kezeli a `Tab`/`Shift+Tab` fókuszcsapdát, visszahúzza a kiszökő fókuszt (`focusin`), és bezáráskor visszaállítja a fókuszt a megnyitó elemre (`src/editor/studio.js`, `test/browser_test.py`).
- A `docs/GUIDE.md` magyar bevezetőjének verzióhivatkozása frissítve `schema: 1, 1.0`-ra.
- A modern 2.5D szimbólumpaletta öt akcentusszíne (`--hd-m-hot`, `--hd-m-warm`, `--hd-m-amber`, `--hd-m-cool`, `--hd-m-cyan`) is `var(--hd-symbol-m-*, #…)` felülírási változóval működik (`src/render/styles.js`).
- A `docs/CONFIG.md` forráslistája kiegészítve a `src/symbols/modern.js` fájllal.

## [0.5.0] – 2026-12-05 (M5)

### Hozzáadva (M5)
- Tessera kompakt séma export (`src/editor/tessera.js`, `hvac-tessera-v1`): a kártya rajzát 0–100 egész koordinátás, pontosvesszővel tagolt tömör formátumra és `e1`–`e12` entitás-kiosztásra alakítja a Tessera Plugin API (`0.31`) 1280 B (`OPTIONS_BYTES`) korlátjához igazítva, automatikus ritkítással és figyelmeztetésekkel.
- Szerkesztő Import/Export panel: új **Tessera (kompakt séma)** formátum élő UTF-8 bájtkorlát-mérővel, `e1`–`e12` entitás-kiosztás listával, figyelmeztetésekkel, `schema` vágólap-másolással és `hvac-drawer-tessera.json` letöltéssel (HU/EN).
- Specifikáció ([`docs/TESSERA.md`](docs/TESSERA.md)), egységtesztek (`test/unit/tessera.test.mjs`) és böngészős tesztek (`test_editor_tessera_export`).

### Javítva (a független M5 ellenőrzés nyomán, PR #14)
- A 8-nál több nem kollineáris töréspontú csöveket az exportáló automatikusan átfedő, legfeljebb 8 pontos szakaszokra bontja (`TESSERA_MAX_PIPE_PTS = 8`), így a C++ parser nem utasítja el a teljes sémát (P1).
- Az exportáló és a `edParseTessera` összehangolva kezeli a kísérő plugin fix kapacitásait (`24` cső, `24` szimbólum, `16` felirat, `6` harang) és a túllépéskor `pruned` figyelmeztetést ad (P1).
- Egyedi `perform-action`/`call-service` műveletnél nem exportál `p` kódot, hanem `n`-ként menti `unsupported_action` figyelmeztetéssel (P1).
- A támogatott domain-lista pontosan egyezik a `tessera-plugin.yaml` 8 domainjével (`switch`, `binary_sensor`, `sensor`, `climate`, `fan`, `valve`, `water_heater`, `input_boolean`); más domain (pl. `light`) `unsupported_domain` figyelmeztetéssel kimarad (P1).
- A `schema` önálló UTF-8 hossza is legfeljebb 1023 B (`TESSERA_MAX_SCHEMA_BYTES`), a kísérő plugin puffere pedig 1280 B-ra nőtt (P2).

## [0.4.0] – 2026-12-05 (M4)

### Hozzáadva (M4)
- 3. szimbólumkészlet, 11 új típus: `ahu_frame` (légkezelő keret), `fire_damper`, `duct_temp_sensor`, `duct_humidity_sensor`, `duct_pressure_sensor`, `compressor`, `vrf_indoor`, `district_heating_station`, `water_softener`, `gas_meter`, `electricity_meter` (összesen 69 szimbólum). Szótár (HU/EN), paletta-kategóriák, galéria és tesztek.
- Saját SVG szimbólum: `custom_symbols` lista a konfigurációban és **SVG szimbólum importálása…** gomb a szerkesztő palettáján. Engedélylistás tisztítás (`src/symbols/custom.js`): az SVG-t a kártya újraépíti, script, kép, külső hivatkozás, stílus, eseménykezelő, `url()`, DOCTYPE/ENTITY/CDATA nem juthat át; korlátok: 32 KB, 400 elem, 12 szint, 30 szimbólum. Új hibakódok: `bad_custom_id`, `bad_svg`, `svg_removed`.
- Egységtesztek rosszindulatú SVG mintákra és zajvizsgálat (`test/unit/custom.test.mjs`), böngészős teszt (importálás, törlés, visszavonás, két kártya azonos azonosítóval, nincs külső kérés, nem fut beinjektált kód).

### Javítva (a független ellenőrzés nyomán, `docs/reviews/0.4.0-2026-12-05.md`)
- A szerkesztő SVG-importja a megtisztított, kanonikus SVG-t menti a `custom_symbols` listába (`sanitizeSvg().cleanSvg`), így a kiszűrt tartalom a konfigurációba/exportba sem kerül bele (H1).
- A 32 KiB-os SVG-méretkorlát (`CUSTOM_MAX_BYTES`) a sanitizerben UTF-8 bájthosszt mér (`TextEncoder` + tartalék), nem UTF-16 kódegység-számot (H2).
- `docs/CONFIG.md` forráslistája kiegészítve a `src/symbols/library3.js` és `src/symbols/custom.js` fájlokkal (H3).

### Hozzáadva (#9)
- Kezdőknek szóló, kétnyelvű (magyar + angol) használati útmutató ([`docs/GUIDE.md`](docs/GUIDE.md)) képernyőképekkel világos és sötét témában (telepítés, első fűtőkör lépésről lépésre, szerkesztő és billentyűparancsok, entitások és `state_rules`, kattintási műveletek és `confirmation`, riasztások és nyugtázás, gyakori receptek, hibakód-táblázat, hibaelhárítás, GYIK), valamint hivatkozás a `README.md`-ből (#9).
- Beépített súgópanel a grafikus szerkesztőben (`?` gomb az eszköztáron, `F1` / `?` billentyűparancs, `Escape` bezárás): rövid kezelési tippek, billentyűparancsok listája, kattintásra nyíló GitHub útmutató-link és MI-jelölés (#9).
- Mezőszintű segítség (`aria-describedby`) a szerkesztő tulajdonságpanelének fontosabb mezőinél, magyarul és angolul (#9).
- Egység- és böngészős tesztek (390 és 1366 px, világos/sötét téma, HU/EN, billentyűzet, `aria`, hálózati kérés nélkül) a súgópanelhez és mezőszintű súgóhoz (#9).

## [0.3.0] – 2026-12-05 (M3)

### Hozzáadva
- Grafikus szerkesztő (`getConfigElement`): a kártya szerkesztőablakából teljes képernyős rajzfelület nyílik (natív modális `<dialog>`), a **Kész** a szabványos `config-changed` eseménnyel adja vissza a rajzot, a **Mégse** elveti (kérdez, ha volt módosítás).
- Szimbólumpaletta kategóriákkal és keresővel (magyar/angol név, típusnév), húzással vagy kattintással.
- Kijelölés (egyes, Shift/Ctrl, többes kijelölés kapcsoló, kijelölő keret), mozgatás rácsra illesztéssel, forgatás 90°, tükrözés, méretezés, törlés, másolás/beillesztés/kettőzés/kivágás, visszavonás/újra (100 lépés), nagyítás.
- Csőrajzolás derékszögű szakaszokkal, rácsra és csatlakozási pontra illesztéssel; töréspontok húzása, törlése, beszúrása; mozgatott szimbólum portjain végződő csővégek követik a szimbólumot.
- Tulajdonságpanel: entitás (javaslatok a HA entitásaiból), műveletek, állapotszabályok, riasztás és kézi üzem entitás, szelepállás, rajzlap- és kártyabeállítások, elemlista, konfigurációs hibák.
- Import / export YAML-ban és JSON-ban (512 KiB korlát, saját, korlátozott YAML-olvasó: horgony, alias, tag, több dokumentum tiltva; `__proto__` kulcsok eldobva; ellenőrzés a kártya szabályaival; visszavonható).
- Érintéses használat (koppintás, egyujjas görgetés üres helyen, többes kijelölés kapcsoló) és billentyűparancsok gépen.
- `canvas.grid`: a szerkesztő rácsosztása (alap 10).
- Új egységtesztek (`test/unit/editor.test.mjs`) és böngészős tesztek (szerkesztő 390 és 1366 px, világos/sötét, érintés, import, `config-changed`).

### Javítva (a független ellenőrzés nyomán, `docs/reviews/0.3.0-2026-12-05.md`)
- A szerkesztő problémalistája szerkesztés és visszavonás után is mutatja az ismeretlen szimbólumtípust (`unknown_type`).
- Az `alarm-list` művelet minden elemen választható a tulajdonságpanelen, nem csak harangon.
- Az élő előnézet a kártya teljes entitáslistáját figyeli (kézi üzem, szabály- és `alarm_when`-entitások is); megszakított palettás húzás (`pointercancel`) nem hagy kint előnézeti képet.

## [0.2.0] – 2026-12-05 (M2)

### Hozzáadva
- Riasztás harang (`bells`): figyelt entitások listája, három állapot (nincs riasztás: halvány körvonal; aktív: piros, szám jelvény, villog; nyugtázott: piros, szám és pipa jel, nem villog).
- Riasztási feltétel: alapból a `problem`, `safety`, `smoke`, `gas`, `moisture` osztályú `binary_sensor` `on` állapota; `alarm_when` (a `when` feltételek nyelvén, bármelyik egyezés) felülírja; `alarm_unavailable: true` a nem elérhető entitást is riasztásnak veszi.
- Szimbólum saját riasztása (`symbols[].alarm`, rövid és hosszú alak): `fault` megjelenés és „!” jel, minden más megjelenésnél erősebb.
- Aktív riasztások listája a kártyán belül (`alarm-list` művelet, a harang alapművelete): név → `more-info`, nyugtázás egyenként és együtt, bezárás `Esc`-kel, élő frissítés.
- Nyugtázás böngészőlapra (`sessionStorage`), előfordulásonként (állapot + `last_changed`); szolgáltatást nem hív.
- Összesítő harang a kártya fejlécében (`options.alarm_summary`), villogás kikapcsolása (`options.alarm_blink`), a `prefers-reduced-motion` mindig leállítja.
- Új hibakód: `no_entities`. Új egység- és böngészős tesztek a riasztásokra.

### Javítva (a független ellenőrzés nyomán, `docs/reviews/0.2.0-2026-12-05.md`)
- Nem elérhető entitásnál az `alarm_when` `unavailable: true` feltétele `alarm_unavailable` nélkül is riaszt.
- A riasztáslista a harangot objektum-azonossággal választja ki; egy haranggal azonos `id`-jű szimbólum a kártya teljes listáját nyitja.

## [0.1.0] – 2026-12-05 (M1)

### Hozzáadva
- `hvac-drawer-card` megjelenítő kártya: SVG folyamatábra arányos méretezéssel, csővezetékek közegszínekkel és áramlás-animációval, szimbólumok, értékfeliratok, szöveg elemek.
- Konfiguráció-ellenőrzés (`schema: 1`) alapértékekkel, elemenkénti hibalistával; a hibás elem kimarad, a többi kirajzolódik.
- Szabálymotor (`state_rules`, `when` feltételek, `look` megjelenések) és alapértelmezett szabályok domain / `device_class` szerint.
- Kattintás: `tap_action`, `hold_action`, `double_tap_action`, `confirmation`; a HA `hass-action` eseményével, tartalék saját kezeléssel. Billentyűzet és képernyőolvasó támogatás.
- Nem elérhető entitás („?” + szaggatott körvonal), kézi üzem (kéz jel), szelepállás sáv.
- 1. szimbólumkészlet (21 hidraulikus fűtési szimbólum), magyar és angol szótár.
- Új, lapos szimbólumstílus a tulajdonos saját ikonjai alapján (világos test, sötét körvonal, az aktív rész állapotszínnel, sötét témában is világos test); a színek CSS-változókból (`--hd-symbol-*`, `--hd-k-*`). Az 1. készlet típusai, méretei és csatlakozási pontjai nem változtak.
- 2. szimbólumkészlet (37 típus): légtechnika (ventilátor, zsalu, szűrő, kaloriferek, hővisszanyerők, VAV, anemosztát, klímaegységek), hűtés és hőcserélők (hűtőgép, hűtőtorony, szárazhűtő, lemezes hőcserélő, napkollektor, fan-coil), tárolók és hidraulika, szerelvények, mérők. A `damper` és a `vav_box` alapból állást mutat.
- Eszközök: `tools/build.py`, `tools/check.py`, `tools/test.py`; tesztoldal (`test/harness.html`), szimbólumgaléria (`test/gallery.html`).
- Dokumentáció: `docs/CONFIG.md`, példa: `examples/hybrid-heating.yaml`.
- HACS validáció push és pull request eseményre is.

### Javítva (a független ellenőrzések nyomán)
- A cső `flow` entitása szelep esetén is működik: `open` és `opening` állapotban a cső „folyik” (eddig csak `on` vagy pozitív szám).
- Az `options.show_unavailable: false` a feliratokra és a csövekre is vonatkozik, nem csak a szimbólumokra.
- Az `unknown_type` hiba útvonala a felhasználó konfigurációjában lévő sorszámot mutatja akkor is, ha egy korábbi elem kimaradt.
- A hibapanel 50 tétel után jelzi, hány hiba maradt ki a listából.
- A szimbólumok csatlakozócsonkjai középtónusú színt kapnak (`--hd-stub`, felülírható: `--hd-symbol-stub`), így sötét témában is látszanak.
- A mintasémán a HMV-tároló hőmérséklet-felirata a tárolón belülre került.

## [0.0.0] – M0 (nem került kiadásra)

### Hozzáadva
- Projektalapok: ügynökszabályok, architektúra és sématerv, szimbólumkönyvtár terve, ütemterv, ellenőrzési rend, munkanapló, README (HU/EN), MIT licenc, `hacs.json`, HACS validáló munkafolyamat.
