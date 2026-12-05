// Test fixtures with fictional data only: a hybrid heating system (heat pump +
// gas boiler + buffer + DHW tank + mixing circuit + floor heating + radiator).
(function () {
  const fx = (window.HD_FIXTURES = window.HD_FIXTURES || {});
  const st = (state, attributes) => ({ state: state, attributes: attributes || {} });

  const config = {
    type: "custom:hvac-drawer-card",
    schema: 1,
    title: "Hybrid heating",
    canvas: { width: 1100, height: 620 },
    pipes: [
      // heat pump -> buffer
      { id: "p_hp_sup", medium: "supply", points: [[170, 138], [300, 138], [300, 170], [360, 170]], flow: "binary_sensor.kazan_kor1_aramlas" },
      { id: "p_hp_ret", medium: "return", points: [[170, 162], [250, 162], [250, 230], [360, 230]] },
      // buffer -> mixing circuit
      { id: "p_load_sup", medium: "supply", points: [[440, 170], [580, 170]] },
      { id: "p_mix_out", medium: "supply", points: [[620, 170], [760, 170], [760, 130], [950, 130], [950, 190]], flow: "switch.futes_kor_szivattyu" },
      { id: "p_fh_sup", medium: "supply", points: [[840, 130], [840, 220], [860, 220]] },
      { id: "p_fh_ret", medium: "return", points: [[860, 240], [820, 240], [820, 330]] },
      { id: "p_rad_ret", medium: "return", points: [[950, 270], [950, 330], [500, 330], [500, 230], [440, 230]] },
      { id: "p_mix_b", medium: "return", points: [[600, 190], [600, 330]] },
      // gas boiler -> DHW tank coil
      { id: "p_gas", medium: "gas", points: [[96, 526], [96, 590]] },
      { id: "p_b_sup", medium: "supply", points: [[150, 466], [360, 466]] },
      { id: "p_b_ret", medium: "return", points: [[150, 506], [300, 506], [300, 490], [360, 490]] },
      // DHW
      { id: "p_dhw", medium: "dhw", points: [[400, 410], [400, 380], [600, 380]] },
      { id: "p_circ", medium: "dhw_circ", points: [[600, 380], [600, 450], [424, 450]] },
      { id: "p_cold", medium: "cold", points: [[388, 530], [388, 590], [300, 590]] }
    ],
    symbols: [
      { id: "hp", type: "heat_pump_monoblock", x: 110, y: 150, entity: "climate.hoszivattyu", name: "Heat pump",
        state_rules: [
          { when: { entity: "binary_sensor.hoszivattyu_hiba", state: "on" }, look: "fault" },
          { when: { attribute: "hvac_action", state: "heating" }, look: "heating" },
          { when: { attribute: "hvac_action", state: "cooling" }, look: "cooling" },
          { when: { state: "off" }, look: "off" }
        ] },
      { id: "boiler", type: "boiler_gas", x: 110, y: 486, entity: "switch.gazkazan_engedely", name: "Gas boiler" },
      { id: "buffer", type: "buffer_tank", x: 400, y: 200, name: "Buffer tank" },
      { id: "dhw", type: "dhw_tank", x: 400, y: 470, entity: "sensor.hmv_homerseklet", name: "DHW tank" },
      { id: "k1", type: "pump", x: 230, y: 138, entity: "switch.kazan_kor1_szivattyu", name: "Pump K1",
        manual: { entity: "input_boolean.kazan_kor1_kezi" }, tap_action: { action: "toggle" } },
      { id: "k2", type: "pump", x: 250, y: 466, entity: "switch.kazan_kor2_szivattyu", name: "Pump K2 (boiler)",
        tap_action: { action: "toggle", confirmation: true } },
      { id: "chk", type: "valve_check", x: 320, y: 466 },
      { id: "kc", type: "pump", x: 520, y: 450, rotation: 180, entity: "switch.hmv_cirk_szivattyu", name: "Circulation pump" },
      { id: "exv", type: "expansion_vessel", x: 330, y: 210 },
      { id: "psys", type: "pressure_sensor", x: 290, y: 214, entity: "sensor.futes_nyomas", name: "System pressure" },
      { id: "mix", type: "valve_3way_mix", x: 600, y: 170, entity: "valve.kor1_keverszelep", name: "Mixing valve" },
      { id: "k3", type: "pump", x: 680, y: 170, entity: "switch.futes_kor_szivattyu", name: "Pump K3" },
      { id: "tflow", type: "temp_sensor", x: 520, y: 154, entity: "sensor.kor1_elore_homerseklet", name: "Flow temperature" },
      { id: "zone", type: "valve_2way_motor", x: 840, y: 175, rotation: 90, entity: "valve.padlo_zona_szelep", name: "Floor zone valve" },
      { id: "fh", type: "floor_heating", x: 900, y: 230, entity: "climate.padlo_kor", name: "Floor heating" },
      { id: "rad", type: "radiator", x: 950, y: 230, rotation: 90, entity: "climate.nappali_radiator", name: "Radiator" },
      { id: "tstat", type: "thermostat", x: 1040, y: 230, entity: "climate.nappali_termosztat", name: "Living room thermostat" },
      { id: "ctrl", type: "controller", x: 1040, y: 60, entity: "binary_sensor.vezerlo_online", name: "Controller" }
    ],
    labels: [
      { id: "l_out", x: 110, y: 205, entity: "sensor.kulso_homerseklet", precision: 1, size: 13 },
      { id: "l_buf_top", x: 400, y: 168, entity: "sensor.puffer_felso_homerseklet", precision: 1, size: 12 },
      { id: "l_buf_bot", x: 400, y: 236, entity: "sensor.puffer_also_homerseklet", precision: 1, size: 12 },
      { id: "l_dhw", x: 400, y: 440, entity: "sensor.hmv_homerseklet", precision: 1, size: 12 },
      { id: "l_flow", x: 520, y: 128, entity: "sensor.kor1_elore_homerseklet", precision: 1, size: 12,
        state_rules: [{ when: { above: 60 }, look: "warning" }] },
      { id: "l_press", x: 290, y: 262, entity: "sensor.futes_nyomas", precision: 1, size: 12 },
      { id: "l_room", x: 1040, y: 275, entity: "climate.nappali_termosztat", attribute: "current_temperature", precision: 1, size: 13, suffix: "°C" }
    ],
    texts: [
      { id: "t_hp", x: 110, y: 95, text: "Heat pump", size: 14, anchor: "middle", weight: "bold" },
      { id: "t_boiler", x: 110, y: 420, text: "Gas boiler", size: 14, anchor: "middle", weight: "bold" },
      { id: "t_buf", x: 400, y: 120, text: "Buffer", size: 14, anchor: "middle", weight: "bold" },
      { id: "t_dhw", x: 440, y: 402, text: "DHW", size: 14, anchor: "start", weight: "bold", tap_action: { action: "none" } },
      { id: "t_circ", x: 640, y: 80, text: "Circuit 1 (mixed)", size: 14, anchor: "start", weight: "bold" },
      { id: "t_fh", x: 900, y: 290, text: "Floor", size: 13, anchor: "middle" },
      { id: "t_rad", x: 990, y: 230, text: "Rad.", size: 13, anchor: "start" },
      { id: "t_cold", x: 296, y: 585, text: "Cold water", size: 12, anchor: "end" },
      { id: "t_gas", x: 106, y: 585, text: "Gas", size: 12, anchor: "start" }
    ]
  };

  const states = {
    "climate.hoszivattyu": st("heat", { hvac_action: "heating", friendly_name: "Heat pump" }),
    "binary_sensor.hoszivattyu_hiba": st("off", { device_class: "problem", friendly_name: "Heat pump fault" }),
    "switch.gazkazan_engedely": st("off", { friendly_name: "Gas boiler enable" }),
    "switch.kazan_kor1_szivattyu": st("on", { friendly_name: "Pump K1" }),
    "switch.kazan_kor2_szivattyu": st("off", { friendly_name: "Pump K2" }),
    "switch.futes_kor_szivattyu": st("on", { friendly_name: "Pump K3" }),
    "switch.hmv_cirk_szivattyu": st("off", { friendly_name: "Circulation pump" }),
    "input_boolean.kazan_kor1_kezi": st("off", { friendly_name: "K1 manual" }),
    "binary_sensor.kazan_kor1_aramlas": st("on", { friendly_name: "K1 flow" }),
    "valve.kor1_keverszelep": st("open", { current_position: 60, friendly_name: "Mixing valve" }),
    "valve.padlo_zona_szelep": st("open", { current_position: 100, friendly_name: "Floor zone valve" }),
    "climate.padlo_kor": st("heat", { hvac_action: "heating", friendly_name: "Floor heating" }),
    "climate.nappali_radiator": st("heat", { hvac_action: "idle", friendly_name: "Radiator" }),
    "climate.nappali_termosztat": st("heat", { hvac_action: "heating", current_temperature: 21.4, temperature: 22, friendly_name: "Living room" }),
    "sensor.puffer_felso_homerseklet": st("52.34", { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Buffer top" }),
    "sensor.puffer_also_homerseklet": st("38.1", { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Buffer bottom" }),
    "sensor.hmv_homerseklet": st("48.5", { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "DHW temperature" }),
    "sensor.kulso_homerseklet": st("6.2", { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Outdoor temperature" }),
    "sensor.kor1_elore_homerseklet": st("41.0", { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Circuit 1 flow" }),
    "sensor.futes_nyomas": st("1.6", { unit_of_measurement: "bar", friendly_name: "System pressure" }),
    "binary_sensor.vezerlo_online": st("on", { device_class: "connectivity", friendly_name: "Controller online" })
  };

  fx.hybrid = { config: config, states: states };

  // Deliberately invalid elements: unknown symbol type, missing coordinate, bad entity id.
  fx.broken = {
    config: {
      type: "custom:hvac-drawer-card",
      schema: 1,
      title: "Broken drawing",
      canvas: { width: 400, height: 200 },
      pipes: [{ id: "p1", medium: "supply", points: [[20, 100], [380, 100]] }],
      symbols: [
        { id: "good", type: "pump", x: 100, y: 100, entity: "switch.kazan_kor1_szivattyu" },
        { id: "bad_pos", type: "pump", entity: "switch.kazan_kor1_szivattyu" },
        { id: "bad_type", type: "pump_xyz", x: 200, y: 100 }
      ],
      labels: [{ id: "l_bad", x: 100, y: 40, entity: "Switch.BAD ID" }],
      texts: [{ id: "t1", x: 20, y: 180, text: "Still rendered", size: 14 }]
    },
    states: { "switch.kazan_kor1_szivattyu": st("on", { friendly_name: "Pump K1" }) }
  };

  // Alarm handling: two bells, a symbol with its own alarm, header summary bell.
  fx.alarms = {
    config: {
      type: "custom:hvac-drawer-card",
      schema: 1,
      title: "Boiler room alarms",
      canvas: { width: 500, height: 220 },
      options: { alarm_summary: true },
      pipes: [{ id: "p1", medium: "supply", points: [[20, 110], [480, 110]] }],
      symbols: [
        { id: "boiler", type: "boiler_gas", x: 90, y: 110, entity: "switch.gazkazan_engedely", name: "Gas boiler",
          alarm: { entity: "binary_sensor.kazan_hiba" } },
        { id: "k1", type: "pump", x: 230, y: 110, entity: "switch.kazan_kor1_szivattyu", name: "Pump K1",
          alarm: { entity: "sensor.futes_nyomas", alarm_when: [{ below: 0.8 }, { above: 2.5 }] }, tap_action: { action: "toggle" } },
        // same id as a bell on purpose (ids are unique per list only): must open the whole-card list
        { id: "b_net", type: "controller", x: 360, y: 40, name: "Controller", tap_action: { action: "alarm-list" } }
      ],
      labels: [{ id: "l_p", x: 230, y: 160, entity: "sensor.futes_nyomas", precision: 1 }],
      bells: [
        { id: "b_boiler", x: 440, y: 40, name: "Boiler alarms",
          entities: ["binary_sensor.kazan_hiba", "binary_sensor.gaz_szivargas", "binary_sensor.kazan_kor1_szivattyu_hiba"] },
        { id: "b_net", x: 440, y: 180, name: "Controller link", entities: ["binary_sensor.vezerlo_online"],
          alarm_when: [{ state: "off" }], alarm_unavailable: true }
      ]
    },
    states: {
      "switch.gazkazan_engedely": st("on", { friendly_name: "Gas boiler enable" }),
      "switch.kazan_kor1_szivattyu": st("on", { friendly_name: "Pump K1" }),
      "sensor.futes_nyomas": st("1.6", { unit_of_measurement: "bar", friendly_name: "System pressure" }),
      "binary_sensor.kazan_hiba": st("off", { device_class: "problem", friendly_name: "Boiler fault" }),
      "binary_sensor.gaz_szivargas": st("off", { device_class: "gas", friendly_name: "Gas leak" }),
      "binary_sensor.kazan_kor1_szivattyu_hiba": st("off", { device_class: "problem", friendly_name: "Pump K1 fault" }),
      "binary_sensor.vezerlo_online": st("on", { device_class: "connectivity", friendly_name: "Controller online" })
    }
  };

  // Performance stress fixture (M6): 142 elements (40 pipes, 50 symbols, 36 labels,
  // 10 texts, 6 bells) + 30 unrelated HA entities, fictional data only.
  (function buildStress() {
    const pipes = [];
    const symbols = [];
    const labels = [];
    const texts = [];
    const bells = [];
    const sStates = {};
    const media = ["supply", "return", "dhw", "cold", "air_supply", "air_extract"];
    const symTypes = [
      "pump", "valve_2way_motor", "valve_3way_mix", "boiler_gas", "heat_pump_monoblock",
      "fan", "damper", "radiator", "floor_heating", "temp_sensor"
    ];
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const x = 40 + col * 220;
      const y = 70 + row * 95;
      const p = { id: "sp" + i, medium: media[i % media.length], points: [[x, y], [x + 180, y]], width: 6 };
      if (i < 12) {
        const fid = "binary_sensor.stress_aramlas_" + i;
        p.flow = fid;
        sStates[fid] = st(i % 2 === 0 ? "on" : "off", { friendly_name: "Stress flow " + i });
      }
      pipes.push(p);
    }
    for (let i = 0; i < 50; i++) {
      const row = Math.floor(i / 10);
      const col = i % 10;
      const type = symTypes[i % symTypes.length];
      const x = 60 + col * 110;
      const y = 70 + row * 150;
      const s = { id: "ss" + i, type: type, x: x, y: y, name: "Zone " + i };
      if (type === "valve_2way_motor" || type === "valve_3way_mix" || type === "damper") {
        const eid = "valve.stress_szelep_" + i;
        s.entity = eid;
        s.position = { attribute: "current_position", min: 0, max: 100 };
        sStates[eid] = st("open", { current_position: (i * 17) % 101, friendly_name: "Stress valve " + i });
      } else {
        const eid = "switch.stress_eszkoz_" + i;
        s.entity = eid;
        s.tap_action = { action: "toggle" };
        sStates[eid] = st(i % 3 === 0 ? "on" : "off", { friendly_name: "Stress device " + i });
      }
      if (i < 6) {
        const aid = "binary_sensor.stress_hiba_" + i;
        s.alarm = { entity: aid };
        sStates[aid] = st("off", { device_class: "problem", friendly_name: "Stress fault " + i });
      }
      symbols.push(s);
    }
    for (let i = 0; i < 36; i++) {
      const row = Math.floor(i / 9);
      const col = i % 9;
      const eid = "sensor.stress_homerseklet_" + i;
      sStates[eid] = st((20 + (i % 40) + 0.5).toFixed(1), { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Stress temp " + i });
      labels.push({
        id: "sl" + i, x: 75 + col * 120, y: 115 + row * 185, entity: eid, precision: 1,
        state_rules: [{ when: { above: 55 }, look: "warning" }]
      });
    }
    for (let i = 0; i < 10; i++) {
      texts.push({ id: "st" + i, x: 30 + (i % 5) * 220, y: 30 + Math.floor(i / 5) * 410, text: "Circuit " + (i + 1), size: 15, weight: "bold" });
    }
    for (let i = 0; i < 6; i++) {
      const ents = [];
      for (let j = 0; j < 3; j++) {
        const aid = "binary_sensor.stress_riasztas_" + (i * 3 + j);
        ents.push(aid);
        sStates[aid] = st("off", { device_class: "problem", friendly_name: "Stress alarm " + (i * 3 + j) });
      }
      bells.push({ id: "sb" + i, x: 1140, y: 60 + i * 110, name: "Bell " + (i + 1), entities: ents });
    }
    for (let i = 0; i < 30; i++) {
      sStates["sensor.unrelated_" + i] = st(String(i), { friendly_name: "Unrelated " + i });
    }
    fx.stress = {
      config: {
        type: "custom:hvac-drawer-card",
        schema: 1,
        title: "Large plant (142 elements)",
        canvas: { width: 1200, height: 820 },
        options: { animations: true, alarm_summary: true },
        pipes: pipes,
        symbols: symbols,
        labels: labels,
        texts: texts,
        bells: bells
      },
      states: sStates
    };
  })();
})();
