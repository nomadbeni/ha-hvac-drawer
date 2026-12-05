// Set 3 (M4): air-handling frame, fire damper, duct sensors, compressor, VRF
// indoor unit, district heating station, water softener, gas and electricity
// meter. Own drawings made with the flat kit, centred on (0,0).
(function () {
  const k = SYMBOL_KIT;
  const { at, stub, act, paint, K, WH, BD, BD2, LN, fx, swOf } = k;
  const port = (name, x, y, dir) => ({ name: name, x: x, y: y, dir: dir });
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

  // Air handling unit frame: dashed outline, other symbols are placed inside.
  reg("ahu_frame", {
    size: [200, 90],
    ports: lr(200),
    body: (w, h) => {
      const s = swOf(w, h);
      return `<rect x="${fx(s / 2)}" y="${fx(s / 2)}" width="${fx(w - s)}" height="${fx(h - s)}" rx="3" fill="none" stroke="${LN}" stroke-width="${fx(s)}" stroke-dasharray="${fx(s * 4)} ${fx(s * 2.5)}"/>`;
    },
  });

  // Fire damper: damper blade plus a flame badge.
  reg("fire_damper", {
    size: [30, 80],
    ports: lr(30),
    position: true,
    body: (w, h) =>
      k.damperV(w, h, act(K.gray)) +
      `<circle cx="${fx(w * 0.5)}" cy="${fx(h * 0.9)}" r="${fx(w * 0.2)}" fill="${WH}" stroke="${LN}" stroke-width="${fx(swOf(w, h) * 0.8)}"/>` +
      `<path d="${k.flame(w * 0.5, h * 0.94, w * 0.2, w * 0.3)}" fill="${K.red}"/>`,
  });

  // Duct sensors: round head with a letter on a short probe.
  const ductSensor = (type, letter) =>
    reg(type, {
      size: [24, 34],
      ports: [port("tap", 0, 17, "s")],
      body: (w, h) => {
        const s = swOf(w, h);
        return `<path d="M${fx(w / 2)} ${fx(w)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 2)}"/>` +
          k.lettered(w, w, act(WH), letter, true);
      },
    });
  ductSensor("duct_temp_sensor", "T");
  ductSensor("duct_humidity_sensor", "H");
  ductSensor("duct_pressure_sensor", "P");

  // Compressor: circle with converging lines, the rotor dot follows the state.
  reg("compressor", {
    size: [40, 40],
    ports: [port("suction", -20, 0, "w"), port("discharge", 0, -20, "n")],
    body: (w, h) => {
      const s = swOf(w, h), cx = w / 2, cy = h / 2;
      return k.ring(w, h, BD) +
        `<path d="M${fx(cx - w * 0.2)} ${fx(cy - h * 0.38)}L${fx(cx + w * 0.4)} ${fx(cy - h * 0.12)}V${fx(cy + h * 0.12)}L${fx(cx - w * 0.2)} ${fx(cy + h * 0.38)}Z" fill="${act(K.gray)}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
    },
  });

  // VRF indoor unit (4-way cassette): square with a cross.
  reg("vrf_indoor", {
    size: [60, 40],
    ports: [port("liquid", -10, 20, "s"), port("gas", 10, 20, "s")],
    body: (w, h) => {
      const s = swOf(w, h);
      return k.box(w, h, BD, 4) +
        `<path d="M${fx(w * 0.1)} ${fx(h * 0.12)}L${fx(w * 0.9)} ${fx(h * 0.88)}M${fx(w * 0.9)} ${fx(h * 0.12)}L${fx(w * 0.1)} ${fx(h * 0.88)}" stroke="${LN}" stroke-width="${fx(s * 0.7)}"/>` +
        `<circle cx="${fx(w / 2)}" cy="${fx(h / 2)}" r="${fx(Math.min(w, h) * 0.2)}" fill="${act(K.gray)}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>` +
        k.vtxt("VRF", w * 0.5, h * 0.5, Math.min(h * 0.2, 7), true);
    },
  });

  // District heating substation: box with a plate heat exchanger inside.
  reg("district_heating_station", {
    size: [100, 80],
    ports: [
      port("primary_flow", -50, -20, "w"), port("primary_return", -50, 20, "w"),
      port("secondary_flow", 50, -20, "e"), port("secondary_return", 50, 20, "e"),
    ],
    under: stub("M-50 -20 H-40 M-50 20 H-40 M40 -20 H50 M40 20 H50"),
    body: (w, h) => {
      const s = swOf(w, h);
      return k.box(w, h, BD, 4) +
        `<rect x="${fx(s)}" y="${fx(s)}" width="${fx(w - 2 * s)}" height="${fx(h * 0.14)}" fill="${act(K.red)}"/>` +
        at(w * 0.35, h * 0.26, k.plateHx(w * 0.3, h * 0.58)) +
        k.vtxt("DH", w * 0.5, h * 0.88, Math.min(h * 0.14, 11), true);
    },
  });

  // Water softener: tank with a salt mark.
  reg("water_softener", {
    size: [40, 70],
    ports: [port("in", -10, -35, "n"), port("out", 10, -35, "n")],
    body: (w, h) => k.tank(w, h, act(K.blue)) + k.vtxt("Na", w * 0.5, h * 0.55, Math.min(w * 0.34, 14), true),
  });

  // Gas meter: rounded box with a yellow band.
  reg("gas_meter", {
    size: [40, 36],
    ports: lr(40),
    body: (w, h) => {
      const s = swOf(w, h);
      return k.box(w, h, WH, 5) +
        `<rect x="${fx(s)}" y="${fx(s)}" width="${fx(w - 2 * s)}" height="${fx(h * 0.26)}" fill="${act(K.yellow)}"/>` +
        k.vtxt("G", w * 0.5, h * 0.2, h * 0.2, true) + k.vtxt("m³", w * 0.5, h * 0.62, h * 0.3, true);
    },
  });

  // Electricity meter: round dial with a lightning bolt.
  reg("electricity_meter", {
    size: [34, 34],
    ports: [],
    body: (w, h) =>
      k.ring(w, h, WH) +
      `<path d="${k.poly([[w * 0.56, h * 0.12], [w * 0.28, h * 0.54], [w * 0.48, h * 0.54], [w * 0.42, h * 0.88], [w * 0.72, h * 0.44], [w * 0.52, h * 0.44]])}" fill="${act(K.yellow)}" stroke="${LN}" stroke-width="${fx(swOf(w, h) * 0.8)}" stroke-linejoin="round"/>`,
  });
})();
