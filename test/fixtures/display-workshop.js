// Test fixture with fictional data only: the heating of an invented training workshop
// for the display export. Gas boiler, hydraulic separator, two mixed radiator circuits,
// an air heater and a hot water tank with circulation (crossings, mirrored and turned
// symbols, prefixes, symbols without ports, a legend).
(function () {
  const fx = (window.HD_FIXTURES = window.HD_FIXTURES || {});
  const st = (state, attributes) => ({ state: state, attributes: attributes || {} });
  const temp = (v) => st(v, { unit_of_measurement: "°C", device_class: "temperature" });
  const config = {
    type: "custom:hvac-drawer-card",
    schema: 1,
    title: "Tanműhely fűtés",
    canvas: { width: 1180, height: 660 },
    options: { symbol_style: "modern" },
    pipes: [
      { id: "kazan_elore", medium: "supply", points: [[136, 302], [310, 302]], flow: "switch.kazankor_szivattyu" },
      { id: "kazan_vissza", medium: "return", points: [[310, 358], [196, 358], [196, 342], [136, 342]], flow: "switch.kazankor_szivattyu" },
      { id: "gaz", medium: "gas", points: [[82, 362], [82, 428]] },
      { id: "gerinc_elore", medium: "supply", points: [[350, 302], [962, 302], [962, 462], [1050, 462]], flow: "fan.legfuto" },
      { id: "gerinc_vissza", medium: "return", points: [[1012, 358], [350, 358]] },
      { id: "tarolo_elore", medium: "supply", points: [[414, 302], [414, 506], [482, 506]], flow: "switch.tarolo_szivattyu" },
      { id: "tarolo_vissza", medium: "return", points: [[482, 530], [382, 530], [382, 358]], flow: "switch.tarolo_szivattyu" },
      { id: "csapokhoz", medium: "dhw", points: [[522, 450], [522, 412], [706, 412]] },
      { id: "cirkulacio", medium: "dhw_circ", points: [[662, 412], [662, 518], [562, 518]], flow: "switch.cirkulacios_szivattyu" },
      { id: "halozati", medium: "cold", points: [[444, 612], [510, 612], [510, 570]] },
      { id: "muhely_be", medium: "supply", points: [[622, 302], [622, 272]] },
      { id: "muhely_kor", medium: "supply", points: [[622, 232], [622, 94], [674, 94]], flow: "switch.muhely_szivattyu" },
      { id: "muhely_vissza", medium: "return", points: [[754, 94], [784, 94], [784, 358]], flow: "switch.muhely_szivattyu" },
      { id: "muhely_kever", medium: "return", points: [[784, 252], [642, 252]] },
      { id: "terem_be", medium: "supply", points: [[852, 302], [852, 272]] },
      { id: "terem_kor", medium: "supply", points: [[852, 232], [852, 94], [904, 94]], flow: "switch.tanterem_szivattyu" },
      { id: "terem_vissza", medium: "return", points: [[984, 94], [1012, 94], [1012, 358]], flow: "switch.tanterem_szivattyu" },
      { id: "terem_kever", medium: "return", points: [[1012, 252], [872, 252]] },
      { id: "legfuto_vissza", medium: "return", points: [[1050, 482], [932, 482], [932, 358]], flow: "fan.legfuto" },
      { id: "jel_elore", medium: "supply", points: [[846, 586], [888, 586]] },
      { id: "jel_vissza", medium: "return", points: [[846, 618], [888, 618]] }
    ],
    symbols: [
      { id: "kazan", type: "boiler_gas", x: 96, y: 322, entity: "climate.kazan_szabalyzo", alarm: "binary_sensor.kazan_zavar",
        state_rules: [{ when: { attribute: "hvac_action", state: "heating" }, look: "heating" }] },
      { id: "valto", type: "hydraulic_separator", x: 330, y: 330 },
      { id: "sz_kazan", type: "pump", x: 252, y: 358, mirror: true, entity: "switch.kazankor_szivattyu" },
      { id: "tarolo", type: "dhw_tank", x: 522, y: 510 },
      { id: "sz_tarolo", type: "pump", x: 414, y: 436, rotation: 90, entity: "switch.tarolo_szivattyu" },
      { id: "sz_cirk", type: "pump", x: 614, y: 518, mirror: true, entity: "switch.cirkulacios_szivattyu" },
      { id: "kev_muhely", type: "valve_3way_mix", x: 622, y: 252, rotation: 270, entity: "valve.muhely_kevero" },
      { id: "sz_muhely", type: "pump", x: 622, y: 192, rotation: 270, entity: "switch.muhely_szivattyu",
        name: "Műhely szivattyú",
        manual: { entity: "input_boolean.muhely_kezi" }, tap_action: { action: "toggle", confirmation: true } },
      { id: "t_muhely", type: "temp_sensor", x: 638, y: 138, rotation: 90, entity: "sensor.muhely_eloremeno" },
      { id: "rad_muhely", type: "radiator", x: 714, y: 94 },
      { id: "kev_terem", type: "valve_3way_mix", x: 852, y: 252, rotation: 270, entity: "valve.tanterem_kevero" },
      { id: "sz_terem", type: "pump", x: 852, y: 192, rotation: 270, entity: "switch.tanterem_szivattyu" },
      { id: "rad_terem", type: "radiator", x: 944, y: 94 },
      { id: "legfuto", type: "fan_coil", x: 1090, y: 472, entity: "fan.legfuto", tap_action: { action: "toggle" } },
      { id: "vezerlo", type: "controller", x: 1098, y: 196, entity: "binary_sensor.vezerlo_kapcsolat" },
      { id: "t_udvar", type: "temp_sensor", x: 268, y: 548, entity: "sensor.udvar_homerseklet" }
    ],
    labels: [
      { id: "e_udvar", x: 268, y: 588, entity: "sensor.udvar_homerseklet", precision: 1 },
      { id: "e_kazan", x: 222, y: 276, entity: "sensor.kazan_eloremeno", precision: 1 },
      { id: "e_kazan_vissza", x: 166, y: 392, entity: "sensor.kazan_visszatero", precision: 1 },
      { id: "e_telj", x: 96, y: 246, entity: "sensor.kazan_teljesitmeny", precision: 0, suffix: "%" },
      { id: "e_nyomas", x: 330, y: 420, entity: "sensor.rendszer_nyomas", prefix: "nyomás: ", precision: 1, size: 12 },
      { id: "e_tarolo", x: 590, y: 596, entity: "sensor.tarolo_homerseklet", precision: 1, size: 18,
        state_rules: [{ when: { above: 65 }, look: "warning" }] },
      { id: "e_tarolo_cel", x: 590, y: 618, entity: "number.tarolo_alapjel", prefix: "alapjel: ", precision: 0, size: 12 },
      { id: "e_muhely", x: 708, y: 152, entity: "sensor.muhely_eloremeno", precision: 1 },
      { id: "e_muhely_cel", x: 708, y: 172, entity: "number.muhely_alapjel", prefix: "alapjel: ", precision: 0, size: 12 },
      { id: "e_terem", x: 936, y: 152, entity: "sensor.tanterem_eloremeno", precision: 1 },
      { id: "e_terem_cel", x: 936, y: 172, entity: "number.tanterem_alapjel", prefix: "alapjel: ", precision: 0, size: 12 },
      { id: "e_mod", x: 1098, y: 236, entity: "select.vezerlo_uzemmod" },
      { id: "e_legfuto", x: 1090, y: 534, entity: "sensor.legfuto_befujt", precision: 1 }
    ],
    texts: [
      { id: "f_kazan", x: 96, y: 222, text: "Gázkazán", anchor: "middle", weight: "bold" },
      { id: "f_valto", x: 330, y: 262, text: "Hidraulikus váltó", anchor: "middle", size: 13 },
      { id: "f_tarolo", x: 590, y: 574, text: "Vízmelegítő", anchor: "middle", weight: "bold" },
      { id: "f_csapok", x: 716, y: 416, text: "Mosdók", size: 13 },
      { id: "f_halozat", x: 436, y: 616, text: "Hálózati víz", anchor: "end", size: 13 },
      { id: "f_muhely", x: 714, y: 54, text: "Műhelycsarnok", anchor: "middle" },
      { id: "f_terem", x: 944, y: 54, text: "Tanterem", anchor: "middle" },
      { id: "f_legfuto", x: 1090, y: 430, text: "Légfűtő", anchor: "middle" },
      { id: "f_udvar", x: 268, y: 518, text: "Udvar", anchor: "middle" },
      { id: "f_jel_elore", x: 898, y: 590, text: "Fűtővíz oda", size: 13 },
      { id: "f_jel_vissza", x: 898, y: 622, text: "Fűtővíz vissza", size: 13 }
    ],
    bells: [{ id: "csengo", x: 1136, y: 62, entities: ["binary_sensor.kazan_zavar", "binary_sensor.viznyomas_alacsony"] }]
  };
  const states = {
    "climate.kazan_szabalyzo": st("heat", { hvac_action: "heating" }),
    "binary_sensor.kazan_zavar": st("off", { device_class: "problem" }),
    "binary_sensor.viznyomas_alacsony": st("off", { device_class: "problem" }),
    "binary_sensor.vezerlo_kapcsolat": st("on", { device_class: "connectivity" }),
    "switch.kazankor_szivattyu": st("on"),
    "switch.tarolo_szivattyu": st("off"),
    "switch.cirkulacios_szivattyu": st("on"),
    "switch.muhely_szivattyu": st("on"),
    "switch.tanterem_szivattyu": st("off"),
    "input_boolean.muhely_kezi": st("off"),
    "fan.legfuto": st("on"),
    "valve.muhely_kevero": st("open", { current_position: 62 }),
    "valve.tanterem_kevero": st("closed", { current_position: 0 }),
    "sensor.udvar_homerseklet": temp("-1.8"),
    "sensor.kazan_eloremeno": temp("64.27"),
    "sensor.kazan_visszatero": temp("47.9"),
    "sensor.kazan_teljesitmeny": st("58.4", { unit_of_measurement: "%" }),
    "sensor.rendszer_nyomas": st("1.74", { unit_of_measurement: "bar" }),
    "sensor.tarolo_homerseklet": temp("53.7"),
    "number.tarolo_alapjel": temp("55"),
    "sensor.muhely_eloremeno": temp("45.1"),
    "number.muhely_alapjel": temp("46"),
    "sensor.tanterem_eloremeno": temp("26.5"),
    "number.tanterem_alapjel": temp("42"),
    "select.vezerlo_uzemmod": st("Nappali", { friendly_name: "Üzemmód", options: ["Nappali", "Éjjel", "Ki"] }),
    "sensor.legfuto_befujt": temp("31.6")
  };
  fx.workshop = { config: config, states: states };
})();
