# Szimbólumkönyvtár

A szimbólumok saját rajzú SVG-k, a szokásos gépészeti folyamatábra-jelképek mintájára (EN ISO 14617, DIN 2481 jelleg). Szabványábrát, gyártói szimbólumkönyvtárat, logót nem másolunk.

## Rajzolási szabályok

- Egy szimbólum 40 × 40 egységes alapkeretben készül (nagy berendezés: 80 × 80 vagy 80 × 120), középpontja a (0, 0), így forgatás és tükrözés egyszerű.
- Vonalvastagság 2 egység, kerekített végek. Szín nincs beégetve: `currentColor` és CSS-változók (`--hd-stroke`, `--hd-fill`, `--hd-accent`), hogy a HA téma és az állapot színezze.
- Minden szimbólum megadja a **csatlakozási pontjait** (`ports`: név, x, y, irány), a szerkesztő ide illeszti a csöveket.
- Állapotok: legalább `running`/`open`, `stopped`/`closed`, `fault`, `unavailable`; ahol értelmes, `manual`, `heating`, `cooling`, és folytonos érték (szelepállás 0–100 %).
- Az állapot ne csak színnel látszódjon: hiba = piros + felkiáltójel, nem elérhető = szaggatott körvonal + kérdőjel, kézi = kéz jel, jár = forgás/kitöltött jel.
- Animáció csak CSS-sel, `prefers-reduced-motion` és a kártya `options.animations` szerint kikapcsolható.
- Új szimbólum: rajz + nyilvántartás bejegyzés + HU/EN név a szótárban + teszt-fixture + sor ebben a táblázatban + kép a `docs/img/symbols/` mappában (M1-től).

## 1. készlet: hidraulikus fűtési rendszer (M1)

Ezek egy tipikus családi házas, hőszivattyú + gázkazán hibrid, radiátoros és padlófűtéses, zónaszelepes rendszer elemei.

| Típusnév | Magyar név | Állapotok / adat | Megjegyzés |
|---|---|---|---|
| `boiler_gas` | Gázkazán | running, stopped, heating, fault, unavailable | láng jel fűtéskor |
| `heat_pump_monoblock` | Hőszivattyú (monoblokk, kültéri) | running, stopped, heating, cooling, defrost, fault | ventilátor forog járáskor |
| `dhw_tank` | HMV-tároló | hőmérséklet felirat, fűtőpatron állapot | belső hőcserélő csatlakozással is |
| `electric_heater` | Elektromos fűtőpatron | running, stopped, fault | tárolóba helyezhető |
| `buffer_tank` | Puffertároló | felső/alsó hőmérséklet | 4 csatlakozás |
| `pump` | Keringtető szivattyú | running, stopped, fault, manual | járáskor forgó belső jel |
| `valve_2way` | Kétutú szelep (kézi) | open, closed | |
| `valve_2way_motor` | Kétutú motoros (zóna)szelep | open, closed, 0–100 % | állás kitöltéssel |
| `valve_3way_mix` | Háromutú keverőszelep | 0–100 % | A–AB–B kapuk jelölve |
| `valve_check` | Visszacsapó szelep | — | |
| `valve_bypass` | Túláramszelep / nyomáskülönbség-határoló | — | segédenergia nélküli |
| `expansion_vessel` | Tágulási tartály | — | |
| `radiator` | Radiátor | heating, idle | |
| `floor_heating` | Padlófűtési kör | heating, idle | kígyóvonal jel |
| `manifold` | Osztó-gyűjtő | — | 2–8 kör, paraméterezhető |
| `thermostat` | Szobatermosztát | heating, idle, off; cél- és mért hőmérséklet | `climate` entitáshoz |
| `temp_sensor` | Hőmérséklet-érzékelő (merülő/csőre) | érték, fault | kis kör „T” jellel |
| `pressure_sensor` | Nyomásmérő | érték | |
| `flow_switch` | Áramláskapcsoló | on/off | |
| `pv_panel` | Napelem (jelzésszerű) | teljesítmény felirat | a napelemes előfűtés jelzésére |
| `controller` | Vezérlő doboz | online, fault, unavailable | bármely vezérlőhöz, felirattal |
| `bell` | Riasztás harang | nincs / aktív / nyugtázott | külön elemtípus (`bells`), nem a `symbols` listában |

Csővezeték-közegek (`pipes.medium`): `supply` (előremenő, piros), `return` (visszatérő, kék), `dhw` (HMV, narancs), `dhw_circ` (cirkuláció, szaggatott narancs), `cold` (hidegvíz, zöld), `gas` (sárga), `refrigerant` (hűtőközeg, lila), `air_supply`, `air_extract` (M4), `generic`. A színek felülírhatók.

## 2. készlet és tovább (M4, tervezet)

- **Légtechnika:** légkezelő keret, ventilátor, szűrő (szennyezettség), hővisszanyerő (lemezes, forgódobos), fűtő- és hűtőkalorifer, zsalu (nyitott/zárt/állás), párásító, tűzvédelmi csappantyú, légcsatorna-érzékelők.
- **Hűtés:** folyadékhűtő, kompresszor, kondenzátor, hűtőtorony, fan-coil, VRF beltéri.
- **Egyéb:** szolár kollektor, távfűtési hőközpont hőcserélő, vízlágyító, szennyfogó, mérők (hő, víz, gáz, villany).
- **Saját szimbólum import:** felhasználói SVG, engedélylistás tisztítással (lásd AGENTS.md, Biztonság).
