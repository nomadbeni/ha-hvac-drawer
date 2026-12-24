// Set 1: hydraulic heating symbols, drawn with the flat kit (symbols/kit.js).
// All drawings are centred on (0,0); type names, sizes and ports are part of
// the configuration contract and must not change.
(function () {
  const k = SYMBOL_KIT;
  const { at, stub, act, paint, K, LN, BD, WH } = k;
  const port = (name, x, y, dir) => ({ name: name, x: x, y: y, dir: dir });
  const reg = (type, def) => {
    const draw = def.draw;
    registerSymbol(type, Object.assign({}, def, { draw: (p) => paint(draw(p || {})) }));
  };

  reg("pump", {
    size: [40, 40],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e")],
    draw: () => at(-20, -20, k.pumpR(40, 40, act(K.gray))),
  });

  reg("valve_2way", {
    size: [40, 40],
    ports: [port("a", -20, 0, "w"), port("b", 20, 0, "e")],
    draw: () => stub("M-20 0 H-16 M16 0 H20") + at(-20, -12, k.ballValve(40, 24, act(K.gray))),
  });

  reg("valve_2way_motor", {
    size: [40, 40],
    ports: [port("a", -20, 0, "w"), port("b", 20, 0, "e")],
    position: true,
    draw: () => stub("M-20 0 H-16 M16 0 H20") + at(-20, -20, k.motorValve2(40, 40, act(K.gray))),
  });

  reg("valve_3way_mix", {
    size: [40, 40],
    ports: [port("A", -20, 0, "w"), port("B", 0, 20, "s"), port("AB", 20, 0, "e")],
    position: true,
    draw: () => stub("M-20 0 H-16 M16 0 H20 M0 16 V20") + at(-20, -20, k.motorValve3(40, 40, act(K.gray))),
  });

  reg("valve_check", {
    size: [40, 40],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e")],
    draw: () => stub("M-20 0 H-16 M16 0 H20") + at(-20, -12, k.checkValve(40, 24, act(K.gray))),
  });

  // Spring-loaded overflow valve: valve body with a spring above it.
  reg("valve_bypass", {
    size: [40, 40],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e")],
    draw: () =>
      stub("M-20 0 H-16 M16 0 H20") +
      `<path d="M0 0 L0 -3 L-5 -6 L5 -9.5 L-5 -13 L5 -16.5 L0 -18" fill="none" stroke="${LN}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<path d="M-6 -19 H6" stroke="${LN}" stroke-width="2" stroke-linecap="round"/>` +
      k.bowH(0, 0, 16, 9, act(K.gray), act(K.gray), 1.4),
  });

  reg("expansion_vessel", {
    size: [40, 40],
    ports: [port("conn", 0, 20, "s")],
    draw: () => at(-13, -20, k.expansion(26, 40, act(K.red))),
  });

  reg("electric_heater", {
    size: [40, 40],
    ports: [],
    draw: () =>
      at(-15, -12, k.box(30, 24, BD, 2)) +
      `<path d="M-11 0 H-8 L-6 -7 L-2 7 L2 -7 L6 7 L8 0 H11" fill="none" stroke="${act(K.red)}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  });

  reg("pv_panel", {
    size: [40, 40],
    ports: [],
    draw: () => stub("M0 8 V17 M-6 17 H6", 1.6) + at(-20, -14, k.solarPanel(40, 24)),
  });

  reg("radiator", {
    size: [80, 40],
    ports: [port("in", -40, 0, "w"), port("out", 40, 0, "e")],
    draw: () => stub("M-40 0 H-30 M30 0 H40") + at(-32, -16, k.radiator(64, 32, act(WH), false)),
  });

  reg("floor_heating", {
    size: [80, 40],
    ports: [port("in", -40, -10, "w"), port("out", -40, 10, "w")],
    draw: () =>
      at(-30, -17, k.box(60, 34, BD, 3)) +
      `<path d="M-40 -10 H24 V-3.3 H-24 V3.3 H24 V10 H-40" fill="none" stroke="${act(K.red)}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`,
  });

  reg("thermostat", {
    size: [40, 40],
    ports: [],
    draw: () =>
      at(-14, -15, k.box(28, 30, BD, 4)) +
      `<path d="${k.flame(0, 10, 13, 19)}" fill="${act(K.orange)}" stroke="${LN}" stroke-width="1"/>`,
  });

  reg("temp_sensor", {
    size: [40, 40],
    ports: [port("tap", 0, 16, "s")],
    draw: () => stub("M0 0 V16", 2.4) + at(-11, -19, k.lettered(22, 22, WH, "T", true)),
  });

  reg("pressure_sensor", {
    size: [40, 40],
    ports: [port("tap", 0, 16, "s")],
    draw: () => at(-12, -18, k.dial(24, 34, "bar")),
  });

  reg("flow_switch", {
    size: [40, 40],
    ports: [port("tap", 0, 16, "s")],
    draw: () => stub("M0 0 V16", 2.4) + at(-11, -19, k.lettered(22, 22, act(WH), "FS", true)),
  });

  reg("controller", {
    size: [40, 40],
    ports: [],
    draw: () =>
      at(-16, -13, k.box(32, 26, BD, 3)) +
      `<rect x="-11" y="-8" width="22" height="9" rx="1" fill="${K.lcd}" stroke="${LN}" stroke-width="1"/>` +
      k.vtxt("DDC", 0, -3.5, 6, true, true) +
      `<circle cx="-9" cy="7" r="2.2" fill="${act(K.gray)}" stroke="${LN}" stroke-width="0.8"/>` +
      `<path d="M-3 7 H11" stroke="${LN}" stroke-width="1.4" stroke-linecap="round"/>`,
  });

  reg("boiler_gas", {
    size: [80, 80],
    ports: [port("supply", 40, -20, "e"), port("return", 40, 20, "e"), port("gas", -14, 40, "s")],
    draw: () => stub("M24 -20 H40 M24 20 H40 M-14 34 V40") + at(-26, -36, k.boiler(52, 72, act(K.orange))),
  });

  reg("heat_pump_monoblock", {
    size: [120, 80],
    ports: [port("supply", 60, -12, "e"), port("return", 60, 12, "e")],
    draw: () => at(-60, -40, k.heatPumpOutdoor(120, 80, act(K.gray))),
  });

  reg("dhw_tank", {
    size: [80, 120],
    ports: [
      port("hot", 0, -60, "n"), port("cold", -12, 60, "s"),
      port("coil_in", -40, -4, "w"), port("coil_out", -40, 20, "w"),
    ],
    draw: () =>
      stub("M0 -60 V-50 M-12 60 V50 M-40 -4 H-24 M-40 20 H-24") +
      at(-26, -56, k.tank(52, 112, act(K.dhw))) +
      `<path d="M-26 -4 H-14 L14 2 L-14 8 L14 14 L-14 20 H-26" fill="none" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/>`,
  });

  reg("buffer_tank", {
    size: [80, 120],
    ports: [
      port("gen_flow", -40, -30, "w"), port("gen_return", -40, 30, "w"),
      port("load_flow", 40, -30, "e"), port("load_return", 40, 30, "e"),
    ],
    draw: () =>
      stub("M-40 -30 H-24 M-40 30 H-24 M24 -30 H40 M24 30 H40") +
      at(-26, -56, k.tank(52, 112, act(K.tank))),
  });

  // Manifold: layout, main side and circuit count are parameters; ports and size follow.
  const xsOf = (n) => {
    const xs = [];
    for (let i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * 12);
    return xs;
  };
  const manifoldPorts = (params) => {
    if (manifoldSameSide(params)) {
      const m = manifoldRow(params);
      const x = m.right ? m.half : -m.half;
      const dir = m.right ? "e" : "w";
      const row = [port("supply", x, m.ySupply, dir), port("return", x, m.yReturn, dir)];
      for (let i = 0; i < m.n; i++) row.push(port("flow" + (i + 1), m.flow[i], m.top, "n"), port("ret" + (i + 1), m.back[i], m.top, "n"));
      return row;
    }
    const ports = [port("supply", -60, -10, "w"), port("return", -60, 10, "w")];
    xsOf(manifoldCircuits(params)).forEach((x, i) => {
      ports.push(port("flow" + (i + 1), x, -40, "n"), port("ret" + (i + 1), x, 40, "s"));
    });
    return ports;
  };
  // The return branches pass in front of the supply header: their outline separates them.
  const sameSide = (m) => {
    const branch = (x, y, c) => {
      const d = `M${k.fx(x)} ${m.top} V${y}`;
      return `<path d="${d}" fill="none" stroke="${LN}" stroke-width="8"/><path d="${d}" fill="none" stroke="${c}" stroke-width="5.2"/>`;
    };
    const bar = (y, [x0, x1], c) => `<rect x="${k.fx(x0)}" y="${y - 5}" width="${k.fx(x1 - x0)}" height="10" rx="3" fill="${c}" stroke="${LN}" stroke-width="1.4"/>`;
    return (
      m.flow.map((x) => branch(x, m.ySupply, K.red)).join("") + bar(m.ySupply, m.supply, act(K.red)) +
      m.back.map((x) => branch(x, m.yReturn, K.blue)).join("") + bar(m.yReturn, m.ret, K.blue) +
      m.mid.map((x, i) => k.vtxt(String(i + 1), x, -27, 10, true, false, "var(--hd-stroke)")).join("")
    );
  };
  registerSymbol("manifold", {
    size: [120, 80],
    ports: manifoldPorts({ circuits: 8 }),
    portsFor: manifoldPorts,
    sizeFor: (params) => (manifoldSameSide(params) ? [manifoldCircuits(params) * 120, 80] : [120, 80]),
    initParams: Object.freeze({ layout: "same_side" }),
    previewParams: Object.freeze({ layout: "same_side", circuits: 2 }),
    draw: (params) => {
      if (manifoldSameSide(params)) return paint(sameSide(manifoldRow(params)));
      const n = manifoldCircuits(params);
      const xs = xsOf(n);
      const right = xs[n - 1] + 8;
      let out = "";
      for (let i = 0; i < n; i++) {
        out += stub("M" + k.fx(xs[i]) + " -14 V-40 M" + k.fx(xs[i]) + " 14 V40", 2.4);
      }
      const bar = (y) => `<rect x="-60" y="${y}" width="${k.fx(right + 60)}" height="9" rx="4.5" fill="${act(K.body2)}" stroke="${LN}" stroke-width="1.4"/>`;
      out += bar(-14.5) + bar(5.5);
      // The numbers stand on the card background, not on a body: theme text colour.
      for (let i = 0; i < n; i++) out += k.vtxt(String(i + 1), xs[i] + 4.5, -27, 7, true, false, "var(--hd-stroke)");
      return paint(out);
    },
  });
})();
