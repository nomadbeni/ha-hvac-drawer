// Set 4: standard DIN 2481 / DIN EN ISO 14617 / DIN 1946 / VDI 3814 / DIN EN 62424
// HVAC SCADA symbols. Own original SVG drawings made with the flat kit, centred on (0,0).
(function () {
  const k = SYMBOL_KIT;
  const { at, stub, act, paint, K, WH, BD, BD2, LN, INK, fx, swOf, poly, box, ring, vtxt, bowH, damperV, flame } = k;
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

  // ---- Valves & hydraulic fittings (DIN EN ISO 14617-8 / -12, DIN 2481) ----

  // 4-way mixing valve: four opposing triangles meeting at the centre.
  reg("valve_4way", {
    size: [40, 40],
    ports: [port("A", -20, 0, "w"), port("B", 20, 0, "e"), port("C", 0, -20, "n"), port("D", 0, 20, "s")],
    position: true,
    body: (w, h) => {
      const s = swOf(w, h), cx = w / 2, cy = h / 2, a = w * 0.24, b = w * 0.44;
      const c = act(K.gray);
      return (
        bowH(cx, cy, b, a, c, c, s) +
        `<path d="${poly([[cx - a, cy - b], [cx + a, cy - b], [cx, cy]])}${poly([[cx - a, cy + b], [cx + a, cy + b], [cx, cy]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>` +
        `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(w * 0.08)}" fill="${WH}" stroke="${LN}" stroke-width="${fx(s * 0.9)}"/>`
      );
    },
  });

  // Ball valve (ISO 14617-8): opposing triangles with central ball circle.
  reg("valve_ball", {
    size: [40, 30],
    ports: lr(40),
    body: (w, h) => k.ballValve(w, h, act(K.gray)),
  });

  // Butterfly valve (ISO 14617-8): two end flanges with diagonal disc and spindle dot.
  reg("valve_butterfly", {
    size: [40, 34],
    ports: lr(40),
    position: true,
    body: (w, h) => {
      const s = swOf(w, h), cx = w / 2, cy = h / 2;
      const c = act(K.gray);
      return (
        `<path d="M${fx(w * 0.08)} ${fx(h * 0.14)}V${fx(h * 0.86)}M${fx(w * 0.92)} ${fx(h * 0.14)}V${fx(h * 0.86)}" stroke="${LN}" stroke-width="${fx(s * 1.3)}" stroke-linecap="round"/>` +
        `<path d="M${fx(w * 0.12)} ${fx(h * 0.24)}L${fx(w * 0.88)} ${fx(h * 0.76)}" stroke="${c}" stroke-width="${fx(s * 2.4)}" stroke-linecap="round"/>` +
        `<path d="M${fx(w * 0.12)} ${fx(h * 0.24)}L${fx(w * 0.88)} ${fx(h * 0.76)}" stroke="${LN}" stroke-width="${fx(s * 0.7)}" stroke-linecap="round"/>` +
        `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(Math.min(w, h) * 0.14)}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>`
      );
    },
  });

  // Solenoid valve (ISO 14617-8): 2-way valve body + electromagnetic coil square on top.
  reg("valve_solenoid", {
    size: [40, 50],
    ports: lr(40, 8),
    body: (w, h) => {
      const s = swOf(w, h), cx = w / 2, vy = h * 0.66;
      const bw = w * 0.46, bh = h * 0.3, bx = cx - bw / 2, by = s / 2;
      const c = act(K.gray);
      return (
        `<path d="M${fx(cx)} ${fx(by + bh)}V${fx(vy)}" stroke="${LN}" stroke-width="${fx(s * 1.3)}"/>` +
        `<rect x="${fx(bx)}" y="${fx(by)}" width="${fx(bw)}" height="${fx(bh)}" rx="2" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="M${fx(bx + bw * 0.18)} ${fx(by + bh * 0.82)}L${fx(bx + bw * 0.82)} ${fx(by + bh * 0.18)}" stroke="${LN}" stroke-width="${fx(s * 1.1)}" stroke-linecap="round"/>` +
        bowH(cx, vy, w * 0.44, h * 0.22, c, c, s)
      );
    },
  });

  // Pressure reducing valve (DIN 2481 / ISO 14617-8): 2-way body, diaphragm dome and downstream impulse line.
  reg("valve_pressure_reducing", {
    size: [40, 44],
    ports: lr(40, 6),
    body: (w, h) => {
      const s = swOf(w, h), cx = w / 2, vy = h * 0.64, dy = h * 0.28, r = w * 0.24;
      const c = act(K.gray);
      return (
        `<path d="M${fx(cx)} ${fx(dy)}V${fx(vy)}" stroke="${LN}" stroke-width="${fx(s * 1.2)}"/>` +
        `<path d="M${fx(cx - r)} ${fx(dy)}A${fx(r)} ${fx(r)} 0 0 1 ${fx(cx + r)} ${fx(dy)}Z" fill="${BD}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="M${fx(cx + r)} ${fx(dy - r * 0.3)}H${fx(w * 0.88)}V${fx(vy)}" fill="none" stroke="${LN}" stroke-width="${fx(s * 0.85)}" stroke-dasharray="${fx(s * 2)} ${fx(s * 1.4)}"/>` +
        bowH(cx, vy, w * 0.44, h * 0.22, c, c, s)
      );
    },
  });

  // Dirt / sludge separator (DIN 2481 / ISO 14617-12): vertical chamber with internal mesh baffle and drain.
  reg("dirt_separator", {
    size: [40, 70],
    ports: [port("in", -20, -10, "w"), port("out", 20, -10, "e"), port("drain", 0, 35, "s")],
    under: stub("M-20 -10 H-14 M14 -10 H20 M0 28 V35"),
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.gray);
      return (
        at(w * 0.14, h * 0.06, k.tank(w * 0.72, h * 0.82, BD)) +
        `<path d="M${fx(w * 0.24)} ${fx(h * 0.28)}L${fx(w * 0.76)} ${fx(h * 0.52)}" stroke="${LN}" stroke-width="${fx(s * 1.1)}" stroke-dasharray="${fx(s * 2)} ${fx(s * 1.5)}"/>` +
        `<path d="M${fx(w * 0.24)} ${fx(h * 0.68)}H${fx(w * 0.76)}L${fx(w * 0.5)} ${fx(h * 0.82)}Z" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.8)}" stroke-linejoin="round"/>`
      );
    },
  });

  // Air / microbubble separator (DIN 2481 / ISO 14617-12): vertical chamber with bubbles and top vent cap.
  reg("air_separator", {
    size: [40, 70],
    ports: [port("in", -20, 10, "w"), port("out", 20, 10, "e"), port("vent", 0, -35, "n")],
    under: stub("M-20 10 H-14 M14 10 H20 M0 -35 V-28"),
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.water);
      return (
        `<rect x="${fx(w * 0.36)}" y="${fx(h * 0.02)}" width="${fx(w * 0.28)}" height="${fx(h * 0.1)}" rx="2" fill="${BD2}" stroke="${LN}" stroke-width="${fx(s * 0.9)}"/>` +
        at(w * 0.14, h * 0.12, k.tank(w * 0.72, h * 0.82, BD)) +
        `<circle cx="${fx(w * 0.44)}" cy="${fx(h * 0.56)}" r="${fx(w * 0.06)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.7)}"/>` +
        `<circle cx="${fx(w * 0.58)}" cy="${fx(h * 0.42)}" r="${fx(w * 0.07)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.7)}"/>` +
        `<circle cx="${fx(w * 0.48)}" cy="${fx(h * 0.28)}" r="${fx(w * 0.08)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.7)}"/>`
      );
    },
  });

  // ---- Pumps, heat exchangers & heat sources (DIN EN ISO 14617-9 / -11) ----

  // Twin-head (double) circulation pump (DIN 2481 / ISO 14617-9): two pump circles in common housing.
  reg("pump_double", {
    size: [60, 40],
    ports: lr(60),
    under: stub("M-30 0 H-24 M24 0 H30"),
    body: (w, h) => {
      const s = swOf(w, h), r = h * 0.38, c = act(K.green);
      const one = (cx) => {
        const rx = r * 0.82;
        return (
          `<circle cx="${fx(cx)}" cy="${fx(h / 2)}" r="${fx(r)}" fill="${BD}" stroke="${LN}" stroke-width="${s}"/>` +
          `<path d="${poly([[cx + rx, h / 2], [cx - rx * 0.5, h / 2 - rx * 0.86], [cx - rx * 0.5, h / 2 + rx * 0.86]])}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.9)}" stroke-linejoin="round"/>`
        );
      };
      return (
        `<rect x="${fx(w * 0.08)}" y="${fx(h * 0.08)}" width="${fx(w * 0.84)}" height="${fx(h * 0.84)}" rx="${fx(h * 0.42)}" fill="${BD2}" stroke="${LN}" stroke-width="${s}"/>` +
        one(w * 0.31) + one(w * 0.69)
      );
    },
  });

  // Shell-and-tube heat exchanger (DIN 2481 / ISO 14617-11): horizontal capsule shell with internal coil.
  reg("shell_tube_hx", {
    size: [90, 44],
    ports: [
      port("primary_in", -45, -10, "w"), port("primary_out", -45, 10, "w"),
      port("secondary_in", 45, -10, "e"), port("secondary_out", 45, 10, "e"),
    ],
    under: stub("M-45 -10 H-38 M-45 10 H-38 M38 -10 H45 M38 10 H45"),
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.orange);
      return (
        `<rect x="${fx(w * 0.08)}" y="${fx(s / 2)}" width="${fx(w * 0.84)}" height="${fx(h - s)}" rx="${fx(h * 0.44)}" fill="${BD}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="M${fx(w * 0.08)} ${fx(h * 0.27)}H${fx(w * 0.68)}C${fx(w * 0.82)} ${fx(h * 0.27)} ${fx(w * 0.82)} ${fx(h * 0.73)} ${fx(w * 0.68)} ${fx(h * 0.73)}H${fx(w * 0.08)}" fill="none" stroke="${c}" stroke-width="${fx(s * 1.9)}" stroke-linecap="round"/>` +
        `<path d="M${fx(w * 0.24)} ${fx(s)}V${fx(h - s)}M${fx(w * 0.76)} ${fx(s)}V${fx(h - s)}" stroke="${LN}" stroke-width="${fx(s * 0.9)}"/>`
      );
    },
  });

  // Solid fuel / biomass / pellet boiler (DIN 2481 / ISO 14617-11): boiler cabinet with grate and flame.
  reg("boiler_solid", {
    size: [80, 80],
    ports: [port("flow", 20, -40, "n"), port("return", -20, 40, "s")],
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.orange);
      return (
        box(w, h, BD, 5) +
        `<rect x="${fx(w * 0.14)}" y="${fx(h * 0.14)}" width="${fx(w * 0.72)}" height="${fx(h * 0.56)}" rx="3" fill="${WH}" stroke="${LN}" stroke-width="${fx(s * 0.9)}"/>` +
        `<path d="${flame(w * 0.5, h * 0.58, w * 0.34, h * 0.34)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.9)}" stroke-linejoin="round"/>` +
        `<path d="M${fx(w * 0.18)} ${fx(h * 0.64)}H${fx(w * 0.82)}" stroke="${LN}" stroke-width="${fx(s * 1.5)}" stroke-dasharray="${fx(w * 0.07)} ${fx(w * 0.05)}"/>` +
        `<rect x="${fx(w * 0.22)}" y="${fx(h * 0.76)}" width="${fx(w * 0.56)}" height="${fx(h * 0.12)}" rx="2" fill="${BD2}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>`
      );
    },
  });

  // ---- Ventilation / AHU (DIN 1946 / DIN EN 12792 / ISO 14617) ----

  // Motorized damper (DIN 1946 / ISO 14617-8): damper blade with "M" actuator box on top.
  reg("damper_motor", {
    size: [34, 96],
    ports: lr(34, 8),
    position: true,
    body: (w, h) => {
      const s = swOf(w, h), aw = w * 0.72, ah = 18, ax = (w - aw) / 2;
      return (
        `<rect x="${fx(ax)}" y="${fx(s / 2)}" width="${fx(aw)}" height="${fx(ah)}" rx="2" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>` +
        vtxt("M", w / 2, ah / 2 + s / 2, 11, true) +
        at(2, ah, damperV(w - 4, h - ah, act(K.gray)))
      );
    },
  });

  // Electric duct heater (DIN 1946 / ISO 14617-11): duct box with zigzag heating resistor and lightning mark.
  reg("electric_duct_heater", {
    size: [40, 80],
    ports: lr(40),
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.red);
      const pts = [];
      const n = 5;
      for (let i = 0; i <= n; i++) pts.push([i % 2 ? w * 0.72 : w * 0.28, h * 0.14 + (h * 0.52 * i) / n]);
      const zig = pts.map((p, i) => (i ? "L" : "M") + fx(p[0]) + " " + fx(p[1])).join("");
      return (
        box(w, h, BD, 2) +
        `<path d="${zig}" fill="none" stroke="${c}" stroke-width="${fx(s * 2)}" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path d="${poly([[w * 0.54, h * 0.7], [w * 0.34, h * 0.83], [w * 0.5, h * 0.83], [w * 0.44, h * 0.94], [w * 0.66, h * 0.8], [w * 0.5, h * 0.8]])}" fill="${K.yellow}" stroke="${LN}" stroke-width="${fx(s * 0.7)}" stroke-linejoin="round"/>`
      );
    },
  });

  // Dehumidifier (DIN 1946): duct box with cooling triangle and water droplet drain.
  reg("dehumidifier", {
    size: [40, 80],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e"), port("drain", 0, 40, "s")],
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.blue);
      return (
        box(w, h, BD, 2) +
        `<path d="${poly([[s / 2, h * 0.58], [s / 2, s / 2], [w - s / 2, s / 2]])}" fill="${c}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="M${fx(w * 0.5)} ${fx(h * 0.62)}C${fx(w * 0.68)} ${fx(h * 0.76)} ${fx(w * 0.68)} ${fx(h * 0.9)} ${fx(w * 0.5)} ${fx(h * 0.9)}C${fx(w * 0.32)} ${fx(h * 0.9)} ${fx(w * 0.32)} ${fx(h * 0.76)} ${fx(w * 0.5)} ${fx(h * 0.62)}Z" fill="${K.water}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>`
      );
    },
  });

  // Droplet eliminator (DIN 1946): duct box with parallel chevron baffle plates.
  reg("droplet_eliminator", {
    size: [36, 80],
    ports: lr(36),
    body: (w, h) => {
      const s = swOf(w, h);
      const zig = (dx) => {
        let d = "";
        for (let i = 0; i <= 5; i++) {
          d += (i ? "L" : "M") + fx(dx + (i % 2 ? w * 0.16 : 0)) + " " + fx(h * 0.08 + (h * 0.84 * i) / 5);
        }
        return `<path d="${d}" fill="none" stroke="${LN}" stroke-width="${fx(s * 1.15)}" stroke-linejoin="round"/>`;
      };
      return box(w, h, BD, 2) + zig(w * 0.2) + zig(w * 0.56);
    },
  });

  // Mixing box / chamber (DIN 1946): 3-port AHU chamber with two opposing damper blades.
  reg("mixing_box", {
    size: [70, 70],
    ports: [port("in1", -35, 0, "w"), port("in2", 0, -35, "n"), port("out", 35, 0, "e")],
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.gray);
      return (
        box(w, h, BD, 3) +
        `<path d="M${fx(w * 0.12)} ${fx(h * 0.26)}L${fx(w * 0.24)} ${fx(h * 0.74)}" stroke="${c}" stroke-width="${fx(s * 2.2)}" stroke-linecap="round"/>` +
        `<circle cx="${fx(w * 0.18)}" cy="${fx(h * 0.5)}" r="${fx(s * 1.6)}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="M${fx(w * 0.28)} ${fx(h * 0.14)}L${fx(w * 0.72)} ${fx(h * 0.24)}" stroke="${c}" stroke-width="${fx(s * 2.2)}" stroke-linecap="round"/>` +
        `<circle cx="${fx(w * 0.5)}" cy="${fx(h * 0.19)}" r="${fx(s * 1.6)}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="M${fx(w * 0.42)} ${fx(h * 0.58)}H${fx(w * 0.82)}M${fx(w * 0.72)} ${fx(h * 0.48)}L${fx(w * 0.82)} ${fx(h * 0.58)}L${fx(w * 0.72)} ${fx(h * 0.68)}" fill="none" stroke="${INK}" stroke-width="${fx(s * 1.1)}" stroke-linecap="round" stroke-linejoin="round"/>`
      );
    },
  });

  // ---- Measurement & instrumentation (DIN EN 62424 / VDI 3814 / ISO 14617-5) ----

  // Probe sensor helper (circle head + stem).
  const probeSensor = (type, label, h) =>
    reg(type, {
      size: [24, h || 34],
      ports: [port("tap", 0, (h || 34) / 2, "s")],
      body: (w, hh) => {
        const s = swOf(w, hh);
        return `<path d="M${fx(w / 2)} ${fx(w)}V${fx(hh)}" stroke="${LN}" stroke-width="${fx(s * 1.8)}"/>` +
          k.lettered(w, w, act(WH), label, true);
      },
    });

  // CO2 / air quality sensor (VDI 3814 / DIN EN 62424: Q / CO2).
  probeSensor("co2_sensor", "CO₂", 34);

  // Humidity sensor (VDI 3814 / DIN EN 62424: % / rH).
  probeSensor("humidity_sensor", "%", 34);

  // Level sensor (VDI 3814 / DIN EN 62424: L + level ticks on probe).
  reg("level_sensor", {
    size: [24, 38],
    ports: [port("tap", 0, 19, "s")],
    body: (w, h) => {
      const s = swOf(w, h);
      return (
        `<path d="M${fx(w / 2)} ${fx(w)}V${fx(h)}M${fx(w * 0.34)} ${fx(h * 0.78)}H${fx(w * 0.66)}M${fx(w * 0.34)} ${fx(h * 0.9)}H${fx(w * 0.66)}" stroke="${LN}" stroke-width="${fx(s * 1.4)}" stroke-linecap="round"/>` +
        k.lettered(w, w, act(WH), "L", true)
      );
    },
  });

  // Flow meter (ISO 14617-5 / DIN EN 62424): inline venturi arcs + "F" circle.
  reg("flow_meter", {
    size: [40, 34],
    ports: lr(40),
    body: (w, h) => {
      const s = swOf(w, h), c = act(WH);
      return (
        `<path d="M${fx(w * 0.04)} ${fx(h * 0.5)}H${fx(w * 0.96)}" stroke="${LN}" stroke-width="${fx(s * 1.3)}"/>` +
        `<path d="M${fx(w * 0.14)} ${fx(h * 0.24)}Q${fx(w * 0.26)} ${fx(h * 0.5)} ${fx(w * 0.14)} ${fx(h * 0.76)}M${fx(w * 0.86)} ${fx(h * 0.24)}Q${fx(w * 0.74)} ${fx(h * 0.5)} ${fx(w * 0.86)} ${fx(h * 0.76)}" fill="none" stroke="${LN}" stroke-width="${fx(s * 1.1)}"/>` +
        at((w - 24) / 2, (h - 24) / 2, k.lettered(24, 24, c, "F", true))
      );
    },
  });

  // Frost protection thermostat (DIN 1946 / VDI 3814): housing with snowflake + capillary line.
  reg("frost_thermostat", {
    size: [30, 36],
    ports: [port("tap", 0, 18, "s")],
    body: (w, h) => {
      const s = swOf(w, h), cx = w / 2, cy = w * 0.44, r = w * 0.24;
      const c = act(K.blue);
      return (
        `<path d="M${fx(cx)} ${fx(w * 0.86)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.4)}" stroke-dasharray="${fx(s * 1.6)} ${fx(s * 1.2)}"/>` +
        box(w, w * 0.88, WH, 4) +
        `<path d="M${fx(cx)} ${fx(cy - r)}V${fx(cy + r)}M${fx(cx - r)} ${fx(cy)}H${fx(cx + r)}M${fx(cx - r * 0.7)} ${fx(cy - r * 0.7)}L${fx(cx + r * 0.7)} ${fx(cy + r * 0.7)}M${fx(cx + r * 0.7)} ${fx(cy - r * 0.7)}L${fx(cx - r * 0.7)} ${fx(cy + r * 0.7)}" stroke="${c}" stroke-width="${fx(s * 1.2)}" stroke-linecap="round"/>`
      );
    },
  });

  // ---- Set 5: domestic heating additions (owner request, 2026-12-09) ----

  // Fireplace with water jacket (back boiler): hood, mantel, firebox with flame;
  // flow and return leave on the right side.
  reg("fireplace_water", {
    size: [80, 100],
    ports: [port("flow", 40, -10, "e"), port("return", 40, 10, "e")],
    under: stub("M28 -10H40M28 10H40"),
    body: (w, h) => {
      const s = swOf(w, h), c = act(K.orange);
      return (
        `<rect x="34" y="2" width="12" height="10" fill="${BD2}" stroke="${LN}" stroke-width="${s}"/>` +
        `<path d="${poly([[24, 12], [56, 12], [66, 36], [14, 36]])}" fill="${BD}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>` +
        `<rect x="6" y="36" width="68" height="7" rx="1.5" fill="${BD2}" stroke="${LN}" stroke-width="${s}"/>` +
        `<rect x="12" y="43" width="56" height="44" fill="${BD}" stroke="${LN}" stroke-width="${s}"/>` +
        `<rect x="19" y="49" width="42" height="30" rx="2" fill="${WH}" stroke="${LN}" stroke-width="${fx(s * 0.9)}"/>` +
        `<path d="${flame(40, 76, 22, 22)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.8)}" stroke-linejoin="round"/>` +
        `<rect x="6" y="87" width="68" height="10" rx="1.5" fill="${BD2}" stroke="${LN}" stroke-width="${s}"/>`
      );
    },
  });

  // Water tap (draw-off point): supply from the right, spout bending down.
  reg("water_tap", {
    size: [30, 30],
    ports: [port("in", 15, 0, "e")],
    under: stub("M4 0H15"),
    body: (w, h) => {
      const c = act(K.blue);
      return (
        `<path d="M9 15H5Q3 15 3 17V22" fill="none" stroke="${LN}" stroke-width="4.4" stroke-linecap="round"/>` +
        `<path d="M9 15H5Q3 15 3 17V22" fill="none" stroke="${BD}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<path d="M15 15V8" stroke="var(--hd-stub)" stroke-width="1.6"/>` +
        `<rect x="10" y="5.2" width="10" height="3" rx="1.5" fill="${BD}" stroke="${LN}" stroke-width=".9"/>` +
        `<rect x="9" y="10" width="11" height="10" rx="2.5" fill="${c}" stroke="${LN}" stroke-width="1.2"/>` +
        `<circle cx="3" cy="26.5" r="1.8" fill="${K.water}" stroke="${LN}" stroke-width=".6"/>`
      );
    },
  });

  // Operating mode tile (owner request, 2026-12-23): the glyph and the colour
  // follow the configured modes (see resolveMode in rules.js).
  reg("mode_tile", {
    size: [40, 40],
    body: (w, h) =>
      box(w, h, BD) +
      `<rect x="3.6" y="3.6" width="32.8" height="32.8" rx="2.5" fill="${k.MODE_FILL}"/>` +
      at(w / 2, h / 2, k.modeGlyphs()),
  });
})();
