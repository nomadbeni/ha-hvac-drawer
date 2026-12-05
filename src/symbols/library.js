// Set 2: air handling, cooling, heat exchangers, fittings and meters, drawn
// with the flat kit (symbols/kit.js). All drawings are centred on (0,0).
// Mirrored or rotated variants come from the symbol's mirror/rotation options.
(function () {
  const k = SYMBOL_KIT;
  const { at, stub, act, paint, K, WH } = k;
  const port = (name, x, y, dir) => ({ name: name, x: x, y: y, dir: dir });
  // Body drawn in a w x h box centred on (0,0); extra markup may go below it.
  const reg = (type, def) => {
    const [w, h] = def.size;
    registerSymbol(type, {
      size: def.size,
      ports: def.ports || [],
      position: def.position === true,
      draw: () => paint((def.under || "") + at(-w / 2, -h / 2, def.body(w, h)) + (def.over || "")),
    });
  };
  const lr = (w, y) => [port("in", -w / 2, y || 0, "w"), port("out", w / 2, y || 0, "e")];

  // Air handling
  reg("fan", { size: [60, 60], ports: lr(60), body: (w, h) => k.fanR(w, h, act(K.gray)) });
  reg("fan_axial", { size: [60, 60], ports: lr(60), body: (w, h) => k.axial(w, h, act(K.gray)) });
  reg("damper", { size: [30, 80], ports: lr(30), position: true, body: (w, h) => k.damperV(w, h, act(K.gray)) });
  reg("filter", { size: [30, 80], ports: lr(30), body: (w, h) => k.filter(w, h) });
  reg("heating_coil", { size: [40, 80], ports: lr(40), body: (w, h) => k.coil(w, h, act(K.red), true) });
  reg("cooling_coil", { size: [40, 80], ports: lr(40), body: (w, h) => k.coil(w, h, act(K.blue), false) });
  reg("heat_recovery_plate", {
    size: [80, 80],
    ports: [port("a_in", -40, 0, "w"), port("a_out", 40, 0, "e"), port("b_in", 0, -40, "n"), port("b_out", 0, 40, "s")],
    body: (w, h) => k.plateHrv(w, h),
  });
  reg("heat_recovery_wheel", {
    size: [40, 80],
    ports: [port("a_in", -20, -20, "w"), port("a_out", 20, -20, "e"), port("b_in", 20, 20, "e"), port("b_out", -20, 20, "w")],
    body: (w, h) => k.wheel(w, h, act(K.body2)),
  });
  reg("runaround_coil", {
    size: [40, 80],
    ports: [port("flow", -13.6, 40, "s"), port("return", -6.4, 40, "s")],
    body: (w, h) => k.runaroundCoil(w, h, act(K.teal)),
  });
  reg("runaround_system", { size: [40, 140], ports: [], body: (w, h) => k.runaroundSystem(w, h, act(K.teal)) });
  reg("humidifier", { size: [40, 80], ports: lr(40), body: (w, h) => k.humidifier(w, h) });
  reg("silencer", { size: [40, 80], ports: lr(40), body: (w, h) => k.silencer(w, h) });
  reg("vav_box", { size: [60, 40], ports: lr(60), position: true, body: (w, h) => k.vav(w, h, act(K.gray)) });
  reg("air_diffuser", { size: [40, 30], ports: [port("in", 0, -15, "n")], body: (w, h) => k.diffuser(w, h, act(K.gray)) });
  reg("ac_indoor", { size: [80, 30], ports: [], body: (w, h) => k.acIndoor(w, h, act(K.gray)) });
  reg("ac_outdoor", { size: [80, 60], ports: [], body: (w, h) => k.outdoorUnit(w, h, act(K.gray)) });

  // Generation, cooling, heat exchange
  reg("chiller", {
    size: [120, 60],
    ports: [port("supply", 60, -12, "e"), port("return", 60, 12, "e")],
    body: (w, h) => k.chiller(w, h, act(K.gray)),
  });
  reg("heat_pump_indoor", {
    size: [50, 80],
    ports: [port("a", -12.5, 40, "s"), port("b", 0, 40, "s"), port("c", 12.5, 40, "s")],
    body: (w, h) => k.heatPumpIndoor(w, h, act(K.green)),
  });
  reg("plate_heat_exchanger", {
    size: [40, 70],
    ports: [
      port("hot_in", -20, -25, "w"), port("hot_out", -20, 25, "w"),
      port("cold_in", 20, 25, "e"), port("cold_out", 20, -25, "e"),
    ],
    under: stub("M-20 -25 H-18 M-20 25 H-18 M18 25 H20 M18 -25 H20"),
    body: (w, h) => k.plateHx(w, h),
  });
  reg("solar_collector", { size: [80, 50], ports: [], body: (w, h) => k.solarPanel(w, h) });
  reg("cooling_tower", { size: [60, 80], ports: [], body: (w, h) => k.coolingTower(w, h, act(K.gray)) });
  reg("dry_cooler", { size: [120, 50], ports: [], body: (w, h) => k.dryCooler(w, h, act(K.gray)) });
  reg("fan_coil", { size: [80, 40], ports: [], body: (w, h) => k.fanCoil(w, h, act(K.gray)) });

  // Storage and hydraulics
  reg("chilled_water_tank", {
    size: [80, 120],
    ports: [
      port("gen_flow", -40, -30, "w"), port("gen_return", -40, 30, "w"),
      port("load_flow", 40, -30, "e"), port("load_return", 40, 30, "e"),
    ],
    under: stub("M-40 -30 H-24 M-40 30 H-24 M24 -30 H40 M24 30 H40"),
    body: () => at(14, 4, k.tank(52, 112, act(K.chw))),
  });
  reg("hydraulic_separator", {
    size: [40, 100],
    ports: [
      port("gen_flow", -20, -28, "w"), port("gen_return", -20, 28, "w"),
      port("load_flow", 20, -28, "e"), port("load_return", 20, 28, "e"),
    ],
    body: (w, h) => k.separator(w, h, act(K.body2)),
  });
  reg("air_vent", { size: [20, 30], ports: [port("conn", 0, 15, "s")], body: (w, h) => k.airVent(w, h) });

  // Valves and fittings
  reg("valve_3way", {
    size: [40, 40],
    ports: [port("a", 5.6, -20, "n"), port("b", 5.6, 20, "s"), port("c", -20, 0, "w")],
    body: (w, h) => k.valve3(w, h, act(K.gray)),
  });
  reg("valve_balancing", {
    size: [40, 30],
    ports: lr(40),
    under: stub("M-20 0 H-17 M17 0 H20"),
    body: (w, h) => k.balancingValve(w, h, act(K.gray)),
  });
  reg("valve_thermostatic", {
    size: [30, 40],
    ports: lr(30, 8.8),
    under: stub("M-15 8.8 H-13 M13 8.8 H15"),
    body: (w, h) => k.thermostaticValve(w, h, act(WH)),
  });
  reg("valve_safety", {
    size: [30, 40],
    ports: [port("in", -2.4, 20, "s"), port("out", 15, 4.8, "e")],
    body: (w, h) => k.safetyValve(w, h, act(K.gray)),
  });
  reg("strainer", {
    size: [40, 40],
    ports: lr(40),
    under: stub("M-20 0 H-17 M17 0 H20"),
    body: (w, h) => k.strainer(w, h, act(K.gray)),
  });

  // Meters and field devices
  reg("heat_meter", { size: [50, 36], ports: lr(50, 7.9), body: (w, h) => k.heatMeter(w, h) });
  reg("water_meter", { size: [30, 30], ports: lr(30, 4.2), body: (w, h) => k.waterMeter(w, h) });
  reg("thermometer", { size: [24, 34], ports: [port("tap", 0, 17, "s")], body: (w, h) => k.dial(w, h, "°C") });
  reg("motor", { size: [24, 24], ports: [], body: (w, h) => k.lettered(w, h, act(WH), "M", true) });
  reg("dp_sensor", {
    size: [50, 40],
    ports: [port("plus", -23.6, 20, "s"), port("minus", 23.6, 20, "s")],
    body: (w, h) => k.dpSensor(w, h),
  });
  reg("service_switch", { size: [24, 24], ports: [], body: (w, h) => k.serviceSwitch(w, h, act(K.red)) });
})();
