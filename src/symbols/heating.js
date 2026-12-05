// Set 1: hydraulic heating symbols. All drawings are centred on (0,0).
// Markup is built only from constant strings and validated numbers.
// Open paths carry an inline "fill:none" because the .hd-line class sets a fill.
(function () {
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? String(Math.round(n * 100) / 100) : "0";
  };
  const G_OPEN = '<g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
  const wrap = (inner) => G_OPEN + inner + "</g>";
  // Closed or fillable outline.
  const shape = (tag, attrs, cls) => "<" + tag + ' class="hd-line' + (cls ? " " + cls : "") + '" ' + attrs + "/>";
  const rect = (x, y, w, h, r, cls) =>
    shape("rect", 'x="' + num(x) + '" y="' + num(y) + '" width="' + num(w) + '" height="' + num(h) + '" rx="' + num(r || 0) + '"', cls);
  const circle = (cx, cy, r, cls) => shape("circle", 'cx="' + num(cx) + '" cy="' + num(cy) + '" r="' + num(r) + '"', cls);
  const poly = (pts, cls) => shape("polygon", 'points="' + pts + '"', cls);
  // Open stroke path (pipe stub, coil, arrow).
  const line = (d) => '<path class="hd-line" style="fill:none" d="' + d + '"/>';
  const text = (x, y, s, size, anchor) =>
    '<text class="hd-txt" x="' + num(x) + '" y="' + num(y) + '" font-size="' + num(size || 8) + '" text-anchor="' +
    (anchor || "middle") + '" style="stroke:none" fill="currentColor">' + s + "</text>";
  const FLAME = "M0 8 C-6 5 -5 -2 -1 -8 C-1 -3 2 -2 3 -5 C6 0 6 5 0 8Z";
  const flame = (tr) =>
    '<path class="hd-flame" transform="' + tr + '" fill="currentColor" d="' + FLAME + '"/>';
  const port = (name, x, y, dir) => ({ name: name, x: x, y: y, dir: dir });
  const reg = registerSymbol;

  // Motor actuator on top of a valve (stem + box with "M").
  const actuator = () => line("M0 0 V-11") + rect(-8, -20, 16, 9, 1.5) + text(0, -13, "M", 8);

  reg("pump", {
    size: [40, 40],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e")],
    draw: () => wrap(
      line("M-20 0 H-14 M14 0 H20") +
      circle(0, 0, 14) +
      poly("-7,-9 -7,9 11,0", "hd-open-fill") +
      '<g class="hd-rotor">' + circle(-1, 0, 3.5) + line("M-1 -3.5 V3.5 M-4.5 0 H2.5") + "</g>"
    ),
  });

  reg("valve_2way", {
    size: [40, 40],
    ports: [port("a", -20, 0, "w"), port("b", 20, 0, "e")],
    draw: () => wrap(
      line("M-20 0 H-12 M12 0 H20 M0 0 V-12 M-5 -12 H5") +
      poly("-12,-8 -12,8 0,0", "hd-open-fill") +
      poly("12,-8 12,8 0,0", "hd-open-fill")
    ),
  });

  reg("valve_2way_motor", {
    size: [40, 40],
    ports: [port("a", -20, 0, "w"), port("b", 20, 0, "e")],
    position: true,
    draw: () => wrap(
      line("M-20 0 H-12 M12 0 H20") +
      poly("-12,-8 -12,8 0,0", "hd-open-fill") +
      poly("12,-8 12,8 0,0", "hd-open-fill") +
      actuator()
    ),
  });

  reg("valve_3way_mix", {
    size: [40, 40],
    ports: [port("A", -20, 0, "w"), port("B", 0, 20, "s"), port("AB", 20, 0, "e")],
    position: true,
    draw: () => wrap(
      line("M-20 0 H-9 M9 0 H20 M0 9 V20") +
      poly("-9,-7 -9,7 0,0", "hd-open-fill") +
      poly("9,-7 9,7 0,0", "hd-open-fill") +
      poly("-7,9 7,9 0,0", "hd-open-fill") +
      actuator() +
      text(-19, 5, "A", 7, "start") + text(19, 5, "AB", 7, "end") + text(4, 18, "B", 7, "start")
    ),
  });

  reg("valve_check", {
    size: [40, 40],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e")],
    draw: () => wrap(
      line("M-20 0 H-9 M9 0 H20") +
      poly("-9,-8 -9,8 7,0", "hd-open-fill") +
      line("M9 -8 V8") +
      line("M-6 -14 H6 M3 -17 L6 -14 L3 -11")
    ),
  });

  reg("valve_bypass", {
    size: [40, 40],
    ports: [port("in", -20, 0, "w"), port("out", 20, 0, "e")],
    draw: () => wrap(
      line("M-20 0 H-8 M8 0 H20") +
      rect(-8, -8, 16, 16, 1) +
      line("M-5 0 H4 M1 -3 L4 0 L1 3") +
      line("M0 -8 V-10 L-3 -11.5 L3 -14.5 L-3 -17.5 L0 -19")
    ),
  });

  reg("expansion_vessel", {
    size: [40, 40],
    ports: [port("conn", 0, 20, "s")],
    draw: () => wrap(
      line("M0 10 V20") +
      circle(0, -4, 14) +
      line("M-13 -1 Q0 7 13 -1") +
      text(0, -8, "N2", 7)
    ),
  });

  reg("electric_heater", {
    size: [40, 40],
    ports: [],
    draw: () => wrap(
      rect(-15, -12, 30, 24, 2, "hd-open-fill") +
      line("M-11 0 H-8 L-6 -7 L-2 7 L2 -7 L6 7 L8 0 H11")
    ),
  });

  reg("pv_panel", {
    size: [40, 40],
    ports: [],
    draw: () => wrap(
      poly("-18,10 -10,-12 18,-12 10,10", "hd-open-fill") +
      line("M-14 -1 H14 M-0.7 -12 L-8.7 10 M8.7 -12 L0.7 10") +
      line("M0 10 V17 M-6 17 H6")
    ),
  });

  reg("radiator", {
    size: [80, 40],
    ports: [port("in", -40, 0, "w"), port("out", 40, 0, "e")],
    draw: () => wrap(
      line("M-40 0 H-28 M28 0 H40") +
      rect(-28, -14, 56, 28, 3, "hd-open-fill") +
      line("M-18 -10 V10 M-9 -10 V10 M0 -10 V10 M9 -10 V10 M18 -10 V10")
    ),
  });

  reg("floor_heating", {
    size: [80, 40],
    ports: [port("in", -40, -10, "w"), port("out", -40, 10, "w")],
    draw: () => wrap(
      rect(-30, -16, 60, 32, 3, "hd-open-fill") +
      line("M-40 -10 H-24 H24 V-3.3 H-24 V3.3 H24 V10 H-24 H-40")
    ),
  });

  reg("thermostat", {
    size: [40, 40],
    ports: [],
    draw: () => wrap(
      rect(-14, -15, 28, 30, 5) +
      circle(0, -4, 7, "hd-open-fill") +
      line("M0 -4 L3.5 -7.5") +
      flame("translate(0 7) scale(0.7)")
    ),
  });

  reg("temp_sensor", {
    size: [40, 40],
    ports: [port("tap", 0, 16, "s")],
    draw: () => wrap(
      line("M0 0 V16") +
      circle(0, -8, 8) +
      text(0, -5, "T", 9)
    ),
  });

  reg("pressure_sensor", {
    size: [40, 40],
    ports: [port("tap", 0, 16, "s")],
    draw: () => wrap(
      line("M0 4 V16") +
      circle(0, -7, 11) +
      line("M-6 -2 A8 8 0 0 1 6 -2") +
      line("M0 -7 L4 -12") +
      text(0, 1, "P", 7)
    ),
  });

  reg("flow_switch", {
    size: [40, 40],
    ports: [port("tap", 0, 16, "s")],
    draw: () => wrap(
      line("M0 0 V16 M-6 10 H6") +
      circle(0, -8, 8) +
      poly("-3,-3 -3,-13 5,-9", "hd-open-fill")
    ),
  });

  reg("controller", {
    size: [40, 40],
    ports: [],
    draw: () => wrap(
      rect(-16, -13, 32, 26, 3) +
      rect(-11, -8, 22, 9, 1) +
      circle(-9, 7, 2, "hd-open-fill") +
      line("M-2 7 H11") +
      text(0, -1, "DDC", 7)
    ),
  });

  reg("boiler_gas", {
    size: [80, 80],
    ports: [port("supply", 40, -20, "e"), port("return", 40, 20, "e"), port("gas", -14, 40, "s")],
    draw: () => wrap(
      line("M26 -20 H40 M26 20 H40 M-14 30 V40") +
      rect(-26, -30, 52, 60, 4) +
      line("M-16 -14 Q-12 -22 -8 -14 T0 -14 T8 -14 T16 -14") +
      line("M-14 26 H14") +
      flame("translate(0 14) scale(1.3)")
    ),
  });

  reg("heat_pump_monoblock", {
    size: [120, 80],
    ports: [port("supply", 60, -12, "e"), port("return", 60, 12, "e")],
    draw: () => {
      let blades = "";
      const rot = [0, 90, 180, 270];
      for (let i = 0; i < rot.length; i++) {
        blades += '<path class="hd-line hd-open-fill" transform="rotate(' + rot[i] +
          ')" d="M0 0 C-4 -5 -3 -12 0 -15 C4 -12 4 -5 0 0Z"/>';
      }
      return wrap(
        line("M44 -12 H60 M44 12 H60") +
        rect(-44, -30, 88, 60, 4) +
        circle(-20, 0, 21) +
        '<g transform="translate(-20 0)"><g class="hd-fan">' + blades + "</g></g>" +
        line("M8 -22 V22 M14 -22 V22 M20 -22 V22") +
        flame("translate(33 -17)") +
        '<g class="hd-snow">' + line("M33 11 V25 M27 14.5 L39 21.5 M27 21.5 L39 14.5") + "</g>"
      );
    },
  });

  reg("dhw_tank", {
    size: [80, 120],
    ports: [
      port("hot", 0, -60, "n"), port("cold", -12, 60, "s"),
      port("coil_in", -40, -4, "w"), port("coil_out", -40, 20, "w"),
    ],
    draw: () => wrap(
      line("M0 -46 V-60 M-12 46 V60") +
      rect(-24, -46, 48, 92, 14) +
      line("M-40 -4 H-14 L14 2 L-14 8 L14 14 L-14 20 H-40") +
      text(8, -26, "HMV", 8)
    ),
  });

  reg("buffer_tank", {
    size: [80, 120],
    ports: [
      port("gen_flow", -40, -30, "w"), port("gen_return", -40, 30, "w"),
      port("load_flow", 40, -30, "e"), port("load_return", 40, 30, "e"),
    ],
    draw: () => wrap(
      line("M-40 -30 H-24 M-40 30 H-24 M24 -30 H40 M24 30 H40") +
      rect(-24, -48, 48, 96, 12) +
      line("M-24 0 H24")
    ),
  });

  reg("manifold", {
    size: [120, 80],
    ports: [port("supply", -60, -10, "w"), port("return", -60, 10, "w")],
    draw: (params) => {
      let n = Math.round(Number(params && params.circuits));
      if (!Number.isFinite(n)) n = 4;
      n = Math.max(2, Math.min(8, n));
      const step = 12;
      const xs = [];
      for (let i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * step);
      const right = xs[n - 1] + 8;
      let out = rect(-60, -14, right + 60, 8, 1, "hd-open-fill") + rect(-60, 6, right + 60, 8, 1, "hd-open-fill");
      for (let i = 0; i < n; i++) {
        const x = num(xs[i]);
        out += line("M" + x + " -14 V-40 M" + x + " 14 V40") + text(xs[i] + 3, -28, String(i + 1), 7, "start");
      }
      return wrap(out);
    },
  });

  // Dynamic ports of the manifold depend on the circuit count.
  const manifoldBase = SYMBOLS.manifold;
  SYMBOLS.manifold = Object.freeze({
    size: manifoldBase.size,
    position: false,
    draw: manifoldBase.draw,
    ports: [],
    portsFor: function (params) {
      let n = Math.round(Number(params && params.circuits));
      if (!Number.isFinite(n)) n = 4;
      n = Math.max(2, Math.min(8, n));
      const ports = manifoldBase.ports.slice();
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 12;
        ports.push(port("flow" + (i + 1), x, -40, "n"), port("ret" + (i + 1), x, 40, "s"));
      }
      return ports;
    },
  });
  SYMBOLS.manifold = Object.freeze({
    size: SYMBOLS.manifold.size,
    position: false,
    draw: SYMBOLS.manifold.draw,
    portsFor: SYMBOLS.manifold.portsFor,
    ports: SYMBOLS.manifold.portsFor({ circuits: 4 }),
  });
})();
