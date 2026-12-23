// Drawing kit for the flat symbol style: light body, thin dark outline, the
// active part filled with the state colour. The shapes were contributed by the
// repository owner from their own schematic editor (own work, MIT licensed here).
// Every drawing works in local coordinates 0..w, 0..h; the symbol definitions
// place it around (0,0). Colours are CSS custom properties only (see
// render/styles.js), never literal values, so the HA theme and the state rules
// can recolour them. Markup is built only from constant strings and numbers.
const SYMBOL_KIT = (function () {
  const fx = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Palette (CSS variables, defined on :host in render/styles.js).
  const INK = "var(--hd-ink2)";
  const LN = "var(--hd-ink)";
  const BD = "var(--hd-body)";
  const BD2 = "var(--hd-body2)";
  const WH = "var(--hd-white)";
  const K = {
    gray: "var(--hd-k-gray)",
    green: "var(--hd-k-green)",
    red: "var(--hd-k-red)",
    blue: "var(--hd-k-blue)",
    yellow: "var(--hd-k-yellow)",
    orange: "var(--hd-k-orange)",
    dhw: "var(--hd-k-dhw)",
    chw: "var(--hd-k-chw)",
    tank: "var(--hd-k-tank)",
    teal: "var(--hd-k-teal)",
    solar: "var(--hd-k-solar)",
    water: "var(--hd-k-water)",
    lcd: "var(--hd-k-lcd)",
    body2: BD2,
    white: WH,
  };
  // State-coloured part: follows the look of the symbol, else its own default.
  const act = (def) => "var(--hd-act, " + def + ")";

  const swOf = (w, h) => fx(clamp(Math.min(w, h) * 0.035, 1.2, 3));
  const poly = (a) => a.map((p, i) => (i ? "L" : "M") + fx(p[0]) + " " + fx(p[1])).join("") + "Z";
  const at = (x, y, m) => '<g transform="translate(' + fx(x) + " " + fx(y) + ')">' + m + "</g>";
  const box = (w, h, fill, rx) => {
    const s = swOf(w, h);
    return `<rect x="${fx(s / 2)}" y="${fx(s / 2)}" width="${fx(w - s)}" height="${fx(h - s)}" rx="${fx(rx == null ? Math.min(w, h) * 0.06 : rx)}" fill="${fill}" stroke="${LN}" stroke-width="${s}"/>`;
  };
  const ring = (w, h, fill) => {
    const s = swOf(w, h);
    return `<ellipse cx="${fx(w / 2)}" cy="${fx(h / 2)}" rx="${fx(w / 2 - s / 2)}" ry="${fx(h / 2 - s / 2)}" fill="${fill}" stroke="${LN}" stroke-width="${s}"/>`;
  };
  // Constant glyph text only (never user input); escaped anyway.
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const vtxt = (s, cx, cy, fs, bold, mono, col) =>
    `<text x="${fx(cx)}" y="${fx(cy + fs * 0.35)}" font-family="${mono ? "monospace" : "sans-serif"}" font-weight="${bold ? 700 : 400}" font-size="${fx(fs)}" text-anchor="middle" fill="${col || INK}">${esc(s)}</text>`;
  // Pipe stub from a port to the body, in the stub colour (--hd-stub) (drawn below the body).
  const stub = (d, w) => `<path d="${d}" fill="none" stroke="var(--hd-stub)" stroke-width="${fx(w || 2)}" stroke-linecap="butt"/>`;
  const flame = (cx, by, fw, fh) =>
    `M${fx(cx)} ${fx(by - fh)}C${fx(cx + fw * 0.6)} ${fx(by - fh * 0.5)} ${fx(cx + fw * 0.5)} ${fx(by)} ${fx(cx)} ${fx(by)}C${fx(cx - fw * 0.5)} ${fx(by)} ${fx(cx - fw * 0.6)} ${fx(by - fh * 0.5)} ${fx(cx)} ${fx(by - fh)}Z`;

  // Bodies -------------------------------------------------------------------
  function fanR(w, h, c) {
    const cx = w / 2, cy = h / 2, rx = w / 2, ry = h / 2, s = swOf(w, h);
    return ring(w, h, BD) + `<path d="${poly([[cx - rx * 0.55, cy - ry * 0.74], [cx + rx * 0.8, cy - ry * 0.3], [cx + rx * 0.8, cy + ry * 0.3], [cx - rx * 0.55, cy + ry * 0.74]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
  }
  function pumpR(w, h, c) {
    const cx = w / 2, cy = h / 2, rx = (w / 2) * 0.84, ry = (h / 2) * 0.84, s = swOf(w, h);
    return ring(w, h, BD) + `<path d="${poly([[cx + rx, cy], [cx + rx * Math.cos(2.094), cy - ry * Math.sin(2.094)], [cx + rx * Math.cos(4.189), cy - ry * Math.sin(4.189)]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
  }
  function axial(w, h, c) {
    const s = swOf(w, h), cx = w / 2, cy = h / 2;
    let blades = "";
    for (let i = 0; i < 4; i++) {
      blades += `<ellipse cx="0" cy="${fx(-h * 0.22)}" rx="${fx(w * 0.12)}" ry="${fx(h * 0.21)}" transform="rotate(${i * 90 + 45}) rotate(18 0 ${fx(-h * 0.22)})" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>`;
    }
    return ring(w, h, BD) + at(cx, cy, '<g class="hd-spin">' + blades + "</g>") +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(Math.min(w, h) * 0.09)}" fill="${LN}"/>`;
  }
  function damperV(w, h, c) {
    const s = swOf(w, h), cx = w / 2, cy = h / 2, bw = Math.max(2, Math.min(w * 0.26, h * 0.12));
    const d = `M${fx(cx - w * 0.16)} ${fx(h * 0.16)}L${fx(cx + w * 0.16)} ${fx(h * 0.84)}`;
    return box(w, h, BD) + `<path d="${d}" stroke="${c}" stroke-width="${fx(bw)}" stroke-linecap="round"/><path d="${d}" stroke="${LN}" stroke-width="${fx(s * 0.6)}" stroke-linecap="round" opacity=".35"/><circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(Math.max(2, bw * 0.55))}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>`;
  }
  function filter(w, h) {
    let z = "";
    const n = 6;
    for (let i = 0; i <= n; i++) z += (i ? "L" : "M") + fx(i % 2 ? w * 0.74 : w * 0.26) + " " + fx(h * 0.07 + (h * 0.86 * i) / n);
    return box(w, h, BD, 2) + `<path d="${z}" fill="none" stroke="${LN}" stroke-width="${fx(swOf(w, h) * 1.2)}" stroke-linejoin="round"/>`;
  }
  function coil(w, h, c, plus) {
    const s = swOf(w, h), m = Math.min(w, h) * 0.17, x = w * 0.7, y = h * 0.74;
    return box(w, h, BD, 2) + `<path d="${poly([[s / 2, h - s / 2], [s / 2, s / 2], [w - s / 2, s / 2]])}" fill="${c}"/><path d="M${fx(s / 2)} ${fx(h - s / 2)}L${fx(w - s / 2)} ${fx(s / 2)}" stroke="${LN}" stroke-width="${s}"/>${box(w, h, "none", 2)}<path d="M${fx(x - m / 2)} ${fx(y)}H${fx(x + m / 2)}${plus ? `M${fx(x)} ${fx(y - m / 2)}V${fx(y + m / 2)}` : ""}" stroke="${LN}" stroke-width="${fx(s * 1.3)}" stroke-linecap="round"/>`;
  }
  function plateHrv(w, h) {
    return box(w, h, BD, 2) + `<path d="M${fx(w * 0.04)} ${fx(h * 0.04)}L${fx(w * 0.96)} ${fx(h * 0.96)}M${fx(w * 0.96)} ${fx(h * 0.04)}L${fx(w * 0.04)} ${fx(h * 0.96)}" stroke="${LN}" stroke-width="${swOf(w, h)}"/>`;
  }
  function runaroundCoil(w, h, c) {
    const s = swOf(w, h), n = 6, x0 = w * 0.16, xl = w * 0.34, xr = w * 0.8, y0 = h * 0.12, st = (h * 0.64) / (n - 1);
    let z = `M${fx(x0)} ${fx(h)}V${fx(y0)}H${fx(xr)}`;
    for (let i = 1; i < n; i++) z += `V${fx(y0 + st * i)}H${fx(i % 2 ? xl : xr)}`;
    z += `V${fx(h)}`;
    return box(w, h * 0.92, BD, 2) + `<path d="${z}" fill="none" stroke="${c}" stroke-width="${fx(s * 1.8)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  function runaroundSystem(w, h, c) {
    const s = swOf(w, h), hc = h * 0.38, x0 = w * 0.16, x1 = w * 0.8, y0 = hc, y1 = h - hc, cy = h / 2, r = Math.min(w * 0.17, (y1 - y0) * 0.3);
    return `<path d="M${fx(x0)} ${fx(y0)}V${fx(y1)}M${fx(x1)} ${fx(y0)}V${fx(y1)}" stroke="${c}" stroke-width="${fx(s * 1.8)}"/>` +
      runaroundCoil(w, hc, c) + `<g transform="translate(0 ${fx(h)}) scale(1 -1)">${runaroundCoil(w, hc, c)}</g>` +
      `<circle cx="${fx(x1)}" cy="${fx(cy)}" r="${fx(r)}" fill="${BD}" stroke="${LN}" stroke-width="${s}"/><path d="${poly([[x1, cy + r * 0.84], [x1 - r * 0.73, cy - r * 0.42], [x1 + r * 0.73, cy - r * 0.42]])}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.8)}" stroke-linejoin="round"/>`;
  }
  function wheel(w, h, c) {
    const s = swOf(w, h);
    return box(w, h, BD, 2) + `<ellipse cx="${fx(w / 2)}" cy="${fx(h / 2)}" rx="${fx(w * 0.34)}" ry="${fx(h * 0.42)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/><path d="M${fx(w / 2)} ${fx(h * 0.08)}V${fx(h * 0.92)}" stroke="${LN}" stroke-width="${s}"/><circle cx="${fx(w / 2)}" cy="${fx(h / 2)}" r="${fx(Math.min(w, h) * 0.07)}" fill="${LN}"/>`;
  }
  function humidifier(w, h) {
    const s = swOf(w, h);
    return box(w, h, BD, 2) + `<rect x="${fx(s)}" y="${fx(h * 0.8)}" width="${fx(w - 2 * s)}" height="${fx(h * 0.2 - s)}" fill="${K.water}"/><path d="M${fx(w * 0.28)} ${fx(h * 0.12)}V${fx(h * 0.62)}" stroke="${LN}" stroke-width="${fx(s * 1.3)}" stroke-linecap="round"/>` +
      [0.22, 0.36, 0.5].map((y) => `<circle cx="${fx(w * 0.52)}" cy="${fx(h * y)}" r="${fx(Math.min(w, h) * 0.05)}" fill="${K.blue}"/><circle cx="${fx(w * 0.72)}" cy="${fx(h * (y + 0.06))}" r="${fx(Math.min(w, h) * 0.04)}" fill="${K.blue}"/>`).join("");
  }
  function silencer(w, h) {
    return box(w, h, BD, 2) + [0.2, 0.5, 0.8].map((p) => `<rect x="${fx(w * p - w * 0.08)}" y="${fx(h * 0.12)}" width="${fx(w * 0.16)}" height="${fx(h * 0.76)}" rx="${fx(w * 0.04)}" fill="${BD2}" stroke="${LN}" stroke-width="${fx(swOf(w, h) * 0.8)}"/>`).join("");
  }
  function vav(w, h, c) {
    const s = swOf(w, h), bw = Math.max(2, Math.min(w, h) * 0.16);
    return box(w, h, BD) + `<path d="M${fx(w * 0.3)} ${fx(h * 0.78)}L${fx(w * 0.7)} ${fx(h * 0.22)}" stroke="${c}" stroke-width="${fx(bw)}" stroke-linecap="round"/><circle cx="${fx(w / 2)}" cy="${fx(h / 2)}" r="${fx(bw * 0.55)}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>`;
  }
  function diffuser(w, h, c) {
    const s = swOf(w, h);
    return `<rect x="${fx(w * 0.32)}" y="${fx(s / 2)}" width="${fx(w * 0.36)}" height="${fx(h * 0.26)}" fill="${BD}" stroke="${LN}" stroke-width="${s}"/><path d="${poly([[w * 0.32, h * 0.26], [w * 0.68, h * 0.26], [w * 0.94, h * 0.52], [w * 0.06, h * 0.52]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/><path d="M${fx(w * 0.3)} ${fx(h * 0.64)}L${fx(w * 0.12)} ${fx(h * 0.92)}M${fx(w * 0.7)} ${fx(h * 0.64)}L${fx(w * 0.88)} ${fx(h * 0.92)}M${fx(w * 0.5)} ${fx(h * 0.64)}V${fx(h * 0.94)}" stroke="${LN}" stroke-width="${s}" stroke-linecap="round"/>`;
  }
  function acIndoor(w, h, c) {
    const s = swOf(w, h);
    return box(w, h, BD, Math.min(w, h) * 0.3) + `<rect x="${fx(w * 0.1)}" y="${fx(h * 0.62)}" width="${fx(w * 0.8)}" height="${fx(h * 0.13)}" rx="${fx(h * 0.06)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.7)}"/><circle cx="${fx(w * 0.86)}" cy="${fx(h * 0.3)}" r="${fx(Math.min(w, h) * 0.06)}" fill="${c}"/>`;
  }
  // Small fan grille (outdoor units, chillers); the blades spin when running.
  function fanG(cx, cy, r, c, s) {
    let blades = "";
    for (let i = 0; i < 3; i++) {
      blades += `<ellipse cx="0" cy="${fx(-r * 0.45)}" rx="${fx(r * 0.24)}" ry="${fx(r * 0.42)}" transform="rotate(${i * 120}) rotate(22 0 ${fx(-r * 0.45)})" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.6)}"/>`;
    }
    return `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${BD2}" stroke="${LN}" stroke-width="${s}"/>` +
      at(cx, cy, '<g class="hd-spin">' + blades + "</g>") +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.14)}" fill="${LN}"/>`;
  }
  function vArr(x, y1, y2, c, s) {
    const d = y2 < y1 ? -1 : 1, L = Math.abs(y2 - y1), hh = L * 0.34, hw = hh * 0.75;
    return `<path d="M${fx(x)} ${fx(y1)}V${fx(y2 - d * hh * 0.6)}" stroke="${c}" stroke-width="${fx(s * 1.6)}" stroke-linecap="round"/><path d="${poly([[x, y2], [x - hw, y2 - d * hh], [x + hw, y2 - d * hh]])}" fill="${c}" stroke="${c}" stroke-width="${fx(s * 0.6)}" stroke-linejoin="round"/>`;
  }
  function flake(cx, cy, r, c, s) {
    let o = "";
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      o += `<path d="M${fx(cx - dx)} ${fx(cy - dy)}L${fx(cx + dx)} ${fx(cy + dy)}" stroke="${c}" stroke-width="${fx(s * 1.5)}" stroke-linecap="round"/>`;
      for (const k of [-1, 1]) {
        const ex = cx + k * dx * 0.62, ey = cy + k * dy * 0.62, b = r * 0.3;
        for (const q of [-1, 1]) {
          const aa = a + (k < 0 ? Math.PI : 0) + (q > 0 ? 2.4 : -2.4);
          o += `<path d="M${fx(ex)} ${fx(ey)}L${fx(ex + Math.cos(aa) * b)} ${fx(ey + Math.sin(aa) * b)}" stroke="${c}" stroke-width="${fx(s * 1.2)}" stroke-linecap="round"/>`;
        }
      }
    }
    return o;
  }
  function outdoorUnit(w, h, c) {
    const s = swOf(w, h), r = Math.min(h * 0.34, w * 0.27);
    return box(w, h * 0.9, BD) + `<path d="M${fx(w * 0.1)} ${fx(h * 0.9)}V${fx(h)}M${fx(w * 0.9)} ${fx(h * 0.9)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.6)}"/>` +
      fanG(w * 0.38, h * 0.45, r, c, s) + [0.74, 0.8, 0.86].map((x) => `<path d="M${fx(w * x)} ${fx(h * 0.16)}V${fx(h * 0.74)}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>`).join("");
  }
  function heatPumpOutdoor(w, h, c) {
    const s = swOf(w, h), r = Math.min(h * 0.34, w * 0.25);
    return box(w, h * 0.9, BD) + `<path d="M${fx(w * 0.1)} ${fx(h * 0.9)}V${fx(h)}M${fx(w * 0.9)} ${fx(h * 0.9)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.6)}"/>` +
      fanG(w * 0.33, h * 0.45, r, c, s) + vArr(w * 0.72, h * 0.72, h * 0.18, K.red, s) + vArr(w * 0.86, h * 0.18, h * 0.72, K.blue, s);
  }
  function heatPumpIndoor(w, h, c) {
    const s = swOf(w, h), sx = w * 0.2, sw2 = w * 0.6;
    return box(w, h * 0.92, BD) + `<rect x="${fx(sx)}" y="${fx(h * 0.08)}" width="${fx(sw2)}" height="${fx(h * 0.13)}" rx="${fx(h * 0.02)}" fill="${LN}"/><circle cx="${fx(sx + sw2 * 0.82)}" cy="${fx(h * 0.145)}" r="${fx(Math.min(w, h) * 0.04)}" fill="${c}"/>` +
      vArr(w * 0.38, h * 0.74, h * 0.32, K.red, s) + vArr(w * 0.62, h * 0.32, h * 0.74, K.blue, s) +
      `<path d="M${fx(w * 0.25)} ${fx(h * 0.92)}V${fx(h)}M${fx(w * 0.5)} ${fx(h * 0.92)}V${fx(h)}M${fx(w * 0.75)} ${fx(h * 0.92)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.6)}"/>`;
  }
  function chiller(w, h, c) {
    const s = swOf(w, h), r = Math.min(h * 0.3, w * 0.13);
    return box(w, h * 0.88, BD) + `<path d="M${fx(w * 0.08)} ${fx(h * 0.88)}V${fx(h)}M${fx(w * 0.92)} ${fx(h * 0.88)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.6)}"/>` +
      fanG(w * 0.2, h * 0.44, r, c, s) + fanG(w * 0.48, h * 0.44, r, c, s) +
      `<path d="M${fx(w * 0.66)} ${fx(h * 0.1)}V${fx(h * 0.78)}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>` + flake(w * 0.82, h * 0.44, Math.min(h * 0.26, w * 0.12), K.blue, s);
  }
  function dryCooler(w, h, c) {
    const s = swOf(w, h), r = Math.min(h * 0.34, w * 0.13);
    return box(w, h * 0.9, BD) + `<path d="M${fx(w * 0.06)} ${fx(h * 0.9)}V${fx(h)}M${fx(w * 0.94)} ${fx(h * 0.9)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.6)}"/>` +
      [0.2, 0.5, 0.8].map((x) => fanG(w * x, h * 0.45, r, c, s)).join("");
  }
  function coolingTower(w, h, c) {
    const s = swOf(w, h);
    return `<path d="M${fx(w * 0.06)} ${fx(h * 0.9)}Q${fx(w * 0.26)} ${fx(h * 0.52)} ${fx(w * 0.2)} ${fx(h * 0.2)}H${fx(w * 0.8)}Q${fx(w * 0.74)} ${fx(h * 0.52)} ${fx(w * 0.94)} ${fx(h * 0.9)}Z" fill="${BD}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/><rect x="${fx(w * 0.04)}" y="${fx(h * 0.86)}" width="${fx(w * 0.92)}" height="${fx(h * 0.14 - s / 2)}" rx="2" fill="${K.water}" stroke="${LN}" stroke-width="${s}"/>` +
      [0.45, 0.56, 0.67].map((y) => `<path d="M${fx(w * 0.3)} ${fx(h * y)}H${fx(w * 0.7)}" stroke="${LN}" stroke-width="${fx(s * 0.7)}" stroke-dasharray="${fx(s * 2)} ${fx(s * 1.4)}"/>`).join("") +
      `<ellipse cx="${fx(w / 2)}" cy="${fx(h * 0.12)}" rx="${fx(w * 0.3)}" ry="${fx(h * 0.08)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/>`;
  }
  function boiler(w, h, c) {
    const s = swOf(w, h);
    return box(w, h, BD) + `<path d="M${fx(s)} ${fx(h * 0.2)}H${fx(w - s)}" stroke="${LN}" stroke-width="${s}"/><circle cx="${fx(w * 0.22)}" cy="${fx(h * 0.1)}" r="${fx(Math.min(w, h) * 0.04)}" fill="${LN}"/><path d="${flame(w / 2, h * 0.86, w * 0.5, h * 0.5)}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/><path d="${flame(w / 2, h * 0.86, w * 0.24, h * 0.26)}" fill="${WH}" fill-opacity=".55"/>`;
  }
  function tank(w, h, c) {
    const s = swOf(w, h), r = Math.min(w, h) / 2 - s / 2;
    return `<rect x="${fx(s / 2)}" y="${fx(s / 2)}" width="${fx(w - s)}" height="${fx(h - s)}" rx="${fx(r)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/><rect x="${fx(w * 0.18)}" y="${fx(r * 0.7)}" width="${fx(w * 0.1)}" height="${fx(Math.max(0, h - r * 1.4))}" rx="${fx(w * 0.05)}" fill="${WH}" opacity=".3"/>`;
  }
  function expansion(w, h, c) {
    const s = swOf(w, h), H = h * 0.84;
    return tank(w, H, c) + `<path d="M${fx(s)} ${fx(H * 0.5)}H${fx(w - s)}" stroke="${LN}" stroke-width="${s}"/><path d="M${fx(w / 2)} ${fx(H)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.8)}"/>`;
  }
  function separator(w, h, c) {
    const s = swOf(w, h);
    return [0.22, 0.78].map((y) => `<path d="M0 ${fx(h * y)}H${fx(w)}" stroke="${LN}" stroke-width="${fx(s * 2)}"/>`).join("") +
      `<rect x="${fx(w * 0.25)}" y="${fx(s / 2)}" width="${fx(w * 0.5)}" height="${fx(h - s)}" rx="${fx(w * 0.25)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/>`;
  }
  function airVent(w, h) {
    const s = swOf(w, h);
    return `<path d="M${fx(w / 2)} ${fx(h * 0.6)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.8)}"/><rect x="${fx(w * 0.14)}" y="${fx(h * 0.16)}" width="${fx(w * 0.72)}" height="${fx(h * 0.46)}" rx="${fx(w * 0.14)}" fill="${BD}" stroke="${LN}" stroke-width="${s}"/><rect x="${fx(w * 0.34)}" y="${fx(s / 2)}" width="${fx(w * 0.32)}" height="${fx(h * 0.16)}" fill="${BD2}" stroke="${LN}" stroke-width="${s}"/>`;
  }
  // Radiator columns; legs=false leaves out the bottom connections.
  function radiator(w, h, c, legs) {
    const s = swOf(w, h), n = 9, cw = (w * 0.88) / n, ch = legs ? h * 0.8 : h - s;
    let o = legs ? `<path d="M${fx(w * 0.1)} ${fx(h * 0.8)}V${fx(h)}M${fx(w * 0.9)} ${fx(h * 0.8)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 1.8)}"/>` : "";
    for (let i = 0; i < n; i++) {
      o += `<rect x="${fx(w * 0.06 + i * cw + cw * 0.12)}" y="${fx(s / 2)}" width="${fx(cw * 0.76)}" height="${fx(ch)}" rx="${fx(cw * 0.3)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/>`;
    }
    return o;
  }
  function fanCoil(w, h, c) {
    const s = swOf(w, h), x0 = w * 0.08, x1 = w * 0.38, y0 = h * 0.14, y1 = h * 0.86, cx = w * 0.68, cy = h / 2, r = h * 0.34;
    return box(w, h, BD) + `<path d="${poly([[x0, y1], [x0, y0], [x1, y0]])}" fill="${K.red}"/><path d="${poly([[x0, y1], [x1, y0], [x1, y1]])}" fill="${K.blue}"/><rect x="${fx(x0)}" y="${fx(y0)}" width="${fx(x1 - x0)}" height="${fx(y1 - y0)}" fill="none" stroke="${LN}" stroke-width="${s}"/><circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/><path d="${poly([[cx - r * 0.55, cy - r * 0.74], [cx + r * 0.8, cy - r * 0.3], [cx + r * 0.8, cy + r * 0.3], [cx - r * 0.55, cy + r * 0.74]])}" fill="${c}" stroke="${LN}" stroke-width="${fx(s * 0.8)}" stroke-linejoin="round"/>`;
  }
  function plateHx(w, h) {
    const s = swOf(w, h), t = Math.min(w, h) * 0.3;
    return box(w, h, BD, 2) + [0.3, 0.42, 0.54, 0.66].map((x) => `<path d="M${fx(w * x)} ${fx(h * 0.08)}V${fx(h * 0.92)}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>`).join("") +
      `<path d="${poly([[s, s], [s + t, s], [s, s + t]])}" fill="${K.red}"/><path d="${poly([[w - s, h - s], [w - s - t, h - s], [w - s, h - s - t]])}" fill="${K.blue}"/>`;
  }
  function solarPanel(w, h) {
    const s = swOf(w, h), A = [w * 0.22, s], B = [w - s, s], C = [w * 0.78, h - s], D = [s, h - s];
    const L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    let o = `<path d="${poly([A, B, C, D])}" fill="${act(K.solar)}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
    for (const t of [0.25, 0.5, 0.75]) {
      const p = L(A, B, t), q = L(D, C, t);
      o += `<path d="M${fx(p[0])} ${fx(p[1])}L${fx(q[0])} ${fx(q[1])}" stroke="${WH}" stroke-opacity=".55" stroke-width="${fx(s * 0.8)}"/>`;
    }
    const p = L(A, D, 0.5), q = L(B, C, 0.5);
    return o + `<path d="M${fx(p[0])} ${fx(p[1])}L${fx(q[0])} ${fx(q[1])}" stroke="${WH}" stroke-opacity=".55" stroke-width="${fx(s * 0.8)}"/>`;
  }

  // Valves (horizontal flow, centre on the pipe) and fittings.
  const bowH = (cx, cy, b, a, cl, cr, s) =>
    `<path d="${poly([[cx - b, cy - a], [cx - b, cy + a], [cx, cy]])}" fill="${cl}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/><path d="${poly([[cx + b, cy - a], [cx + b, cy + a], [cx, cy]])}" fill="${cr}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
  function valve2(w, h, c) {
    const s = swOf(w, h), cx = w / 2, cy = h / 2, a = Math.min(w * 0.42, h * 0.3), t = h * 0.08, b = h * 0.92;
    return `<path d="${poly([[cx - a, t], [cx + a, t], [cx, cy]])}${poly([[cx - a, b], [cx + a, b], [cx, cy]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
  }
  function arrow(x1, y1, x2, y2, c, s) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, hh = Math.max(s * 3, L * 0.22), hw = hh * 0.5;
    return `<path d="M${fx(x1)} ${fx(y1)}L${fx(x2 - ux * hh * 0.7)} ${fx(y2 - uy * hh * 0.7)}" stroke="${c}" stroke-width="${fx(s)}" stroke-linecap="round"/><path d="${poly([[x2, y2], [x2 - ux * hh - uy * hw, y2 - uy * hh + ux * hw], [x2 - ux * hh + uy * hw, y2 - uy * hh - ux * hw]])}" fill="${c}"/>`;
  }
  const actuator = (w, h, s) =>
    `<path d="M${fx(w / 2)} ${fx(h * 0.24)}V${fx(h / 2)}" stroke="${LN}" stroke-width="${fx(s * 1.4)}"/><rect x="${fx(w * 0.2)}" y="${fx(s / 2)}" width="${fx(w * 0.6)}" height="${fx(h * 0.24)}" rx="2" fill="${BD}" stroke="${LN}" stroke-width="${s}"/>` +
    vtxt("M", w / 2, h * 0.125, Math.min(h * 0.17, w * 0.34), true);
  function motorValve2(w, h, c) {
    const s = swOf(w, h);
    return actuator(w, h, s) + bowH(w / 2, h / 2, w * 0.42, Math.min(h * 0.2, w * 0.3), c, c, s);
  }
  function motorValve3(w, h, c) {
    const s = swOf(w, h), b = w * 0.42, a = Math.min(h * 0.2, w * 0.3);
    return actuator(w, h, s) + `<path d="${poly([[w / 2 - a, h / 2 + b], [w / 2 + a, h / 2 + b], [w / 2, h / 2]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>` + bowH(w / 2, h / 2, b, a, c, c, s);
  }
  function valve3(w, h, c) {
    const s = swOf(w, h), cx = w * 0.64, cy = h / 2, a = Math.min(w * 0.3, h * 0.3);
    return `<path d="${poly([[w * 0.06, cy - a], [w * 0.06, cy + a], [cx, cy]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/><g transform="translate(${fx(cx - w * 0.32)} 0)">${valve2(w * 0.64, h, c)}</g>`;
  }
  function ballValve(w, h, c) {
    const s = swOf(w, h);
    return bowH(w / 2, h / 2, w * 0.44, h * 0.42, c, c, s) + `<circle cx="${fx(w / 2)}" cy="${fx(h / 2)}" r="${fx(Math.min(w, h) * 0.17)}" fill="${LN}"/>`;
  }
  function checkValve(w, h, c) {
    return bowH(w / 2, h / 2, w * 0.44, h * 0.42, c, WH, swOf(w, h));
  }
  function balancingValve(w, h, c) {
    const s = swOf(w, h);
    return bowH(w / 2, h / 2, w * 0.44, h * 0.36, c, c, s) + arrow(w * 0.18, h * 0.94, w * 0.84, h * 0.06, LN, s);
  }
  function thermostaticValve(w, h, c) {
    const s = swOf(w, h);
    return `<path d="M${fx(w / 2)} ${fx(h * 0.4)}V${fx(h / 2)}" stroke="${LN}" stroke-width="${fx(s * 1.4)}"/><rect x="${fx(w * 0.22)}" y="${fx(s / 2)}" width="${fx(w * 0.56)}" height="${fx(h * 0.4)}" rx="${fx(w * 0.12)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/>` +
      [0.13, 0.22, 0.31].map((y) => `<path d="M${fx(w * 0.3)} ${fx(h * y)}H${fx(w * 0.7)}" stroke="${LN}" stroke-width="${fx(s * 0.6)}"/>`).join("") +
      bowH(w / 2, h * 0.72, w * 0.44, h * 0.2, BD2, BD2, s);
  }
  function safetyValve(w, h, c) {
    const s = swOf(w, h), cx = w * 0.42, cy = h * 0.62, a = w * 0.26;
    let z = `M${fx(cx)} ${fx(cy)}`;
    for (let i = 1; i <= 6; i++) z += `L${fx(cx + (i % 2 ? w * 0.14 : -w * 0.14))} ${fx(cy - ((cy - h * 0.1) * i) / 6.5)}`;
    return `<path d="${z}" fill="none" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/><path d="M${fx(cx - w * 0.16)} ${fx(h * 0.06)}H${fx(cx + w * 0.16)}" stroke="${LN}" stroke-width="${fx(s * 1.4)}" stroke-linecap="round"/><path d="${poly([[cx - a, h - s / 2], [cx + a, h - s / 2], [cx, cy]])}${poly([[w - s / 2, cy - a], [w - s / 2, cy + a], [cx, cy]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/>`;
  }
  function strainer(w, h, c) {
    const s = swOf(w, h), cy = h / 2, dx = 0.6, dy = 0.8, nx = -0.8, ny = 0.6, L = h * 0.44, t = h * 0.11, P0 = [w * 0.4, cy], P1 = [P0[0] + dx * L, P0[1] + dy * L];
    return `<path d="${poly([[P0[0] + nx * t, P0[1] + ny * t], [P1[0] + nx * t, P1[1] + ny * t], [P1[0] - nx * t, P1[1] - ny * t], [P0[0] - nx * t, P0[1] - ny * t]])}" fill="${c}" stroke="${LN}" stroke-width="${s}" stroke-linejoin="round"/><path d="M${fx(P1[0] + nx * t * 1.5)} ${fx(P1[1] + ny * t * 1.5)}L${fx(P1[0] - nx * t * 1.5)} ${fx(P1[1] - ny * t * 1.5)}" stroke="${LN}" stroke-width="${fx(s * 1.6)}" stroke-linecap="round"/><path d="M${fx(P0[0] + dx * L * 0.3)} ${fx(P0[1] + dy * L * 0.3)}L${fx(P0[0] + dx * L * 0.9)} ${fx(P0[1] + dy * L * 0.9)}" stroke="${LN}" stroke-width="${fx(s * 0.7)}" stroke-dasharray="${fx(s * 1.5)} ${fx(s * 1.2)}"/><rect x="${fx(w * 0.06)}" y="${fx(cy - h * 0.14)}" width="${fx(w * 0.88)}" height="${fx(h * 0.28)}" rx="${fx(h * 0.06)}" fill="${c}" stroke="${LN}" stroke-width="${s}"/>`;
  }

  // Meters and field devices.
  function heatMeter(w, h) {
    const s = swOf(w, h);
    return box(w, h, BD, Math.min(w, h) * 0.12) + `<rect x="${fx(w * 0.14)}" y="${fx(h * 0.14)}" width="${fx(w * 0.72)}" height="${fx(h * 0.34)}" rx="2" fill="${K.lcd}" stroke="${LN}" stroke-width="${fx(s * 0.8)}"/>` +
      vtxt("kWh", w / 2, h * 0.31, Math.min(h * 0.22, w * 0.18), true, true) + arrow(w * 0.18, h * 0.72, w * 0.82, h * 0.72, LN, s);
  }
  function waterMeter(w, h) {
    const s = swOf(w, h);
    return ring(w, h, WH) + vtxt("m³", w / 2, h * 0.36, Math.min(w, h) * 0.24, true) + arrow(w * 0.2, h * 0.64, w * 0.8, h * 0.64, LN, s);
  }
  function dial(w, h, u) {
    const s = swOf(w, h), r = w / 2 - s / 2, cx = w / 2, cy = w / 2;
    let o = `<path d="M${fx(cx)} ${fx(w)}V${fx(h)}" stroke="${LN}" stroke-width="${fx(s * 2)}"/><circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>`;
    for (let i = 0; i <= 4; i++) {
      const a = ((225 - i * 67.5) * Math.PI) / 180;
      o += `<path d="M${fx(cx + Math.cos(a) * r * 0.62)} ${fx(cy - Math.sin(a) * r * 0.62)}L${fx(cx + Math.cos(a) * r * 0.82)} ${fx(cy - Math.sin(a) * r * 0.82)}" stroke="${LN}" stroke-width="${fx(s * 0.7)}"/>`;
    }
    const a = (50 * Math.PI) / 180;
    return o + `<path d="M${fx(cx)} ${fx(cy)}L${fx(cx + Math.cos(a) * r * 0.7)} ${fx(cy - Math.sin(a) * r * 0.7)}" stroke="${K.red}" stroke-width="${fx(s * 1.1)}" stroke-linecap="round"/><circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.1)}" fill="${LN}"/>` +
      vtxt(u, cx, cy + r * 0.5, r * 0.36, true);
  }
  function lettered(w, h, fill, s0, round) {
    const shape = round ? ring(w, h, fill) : box(w, h, fill, 2);
    const fs = Math.min(h * 0.5, (w * 0.86) / Math.max(1, String(s0).length * 0.64));
    return shape + vtxt(s0, w / 2, h / 2, fs, true);
  }
  function dpSensor(w, h) {
    const s = swOf(w, h), bw = Math.min(w * 0.56, 40), bh = Math.min(h * 0.46, 24), x0 = (w - bw) / 2;
    return `<path d="M${fx(x0)} ${fx(bh / 2)}H${fx(s)}V${fx(h)}M${fx(x0 + bw)} ${fx(bh / 2)}H${fx(w - s)}V${fx(h)}" fill="none" stroke="${LN}" stroke-width="${s}"/><rect x="${fx(x0)}" y="${fx(s / 2)}" width="${fx(bw)}" height="${fx(bh)}" rx="3" fill="${WH}" stroke="${LN}" stroke-width="${s}"/>` +
      vtxt("dP", w / 2, bh / 2 + s / 2, Math.min(bh * 0.6, (bw * 0.86) / 1.24), true);
  }
  function serviceSwitch(w, h, c) {
    const s = Math.min(w, h);
    return `<rect x="0.5" y="0.5" width="${fx(w - 1)}" height="${fx(h - 1)}" rx="${fx(s * 0.22)}" fill="${c}" stroke="${LN}" stroke-width="1"/><path d="M${fx(w * 0.16)} ${fx(h * 0.66)}H${fx(w * 0.36)}L${fx(w * 0.7)} ${fx(h * 0.34)}M${fx(w * 0.64)} ${fx(h * 0.66)}H${fx(w * 0.84)}" fill="none" stroke="${INK}" stroke-width="${fx(Math.max(1.4, s * 0.1))}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${fx(w * 0.36)}" cy="${fx(h * 0.66)}" r="${fx(s * 0.06)}" fill="${INK}"/>`;
  }

  // Mode tile: colour of the current mode, and all glyphs centred on (0,0). The
  // stylesheet shows the glyph of data-mode; without it (palette, display
  // picture) the neutral "0 I A" sign is seen, which claims no mode.
  const MODE_FILL = act("var(--hd-mode, var(--hd-mode-neutral))");
  // x, y, w, h, rx: the coloured face. A theme or look colour can be light, so the
  // stylesheet darkens the face under the white glyph whenever a look applies.
  function modeFace(x, y, w, h, rx) {
    const r = `x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`;
    return `<rect ${r} fill="${MODE_FILL}"/><rect class="mg-shade" display="none" ${r} fill="var(--hd-mode-shade)" fill-opacity=".3"/>`;
  }
  function modeGlyphs() {
    const g = (name, m) => `<g class="mg-${name}"${name === "none" ? "" : ' display="none"'}>${m}</g>`;
    const line = (d, sw) => `<path d="${d}" fill="none" stroke="${WH}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const hand = at(-5, 1, line("M-4.4 1V-5.6M-1.4 1V-8.2M1.6 1V-7.7M4.6 1V-5M-4.5 5L-8 0.2", 2.5) +
      `<path d="M-5.6 0H5.8V5Q5.8 8 2.8 8H-2.6Q-5.6 8 -5.6 5Z" fill="${WH}"/>`);
    return g("none", vtxt("0", -9, 0, 12, true, false, WH) + vtxt("I", 0, 0, 12, true, false, WH) + vtxt("A", 9, 0, 12, true, false, WH)) +
      g("manual_off", hand + vtxt("0", 9, 0, 17, true, false, WH)) +
      g("manual_on", hand + line("M9 -5.5V5.5M6.8 -5.5H11.2M6.8 5.5H11.2", 2.2)) +
      g("auto", vtxt("A", 0, 0, 25, true, false, WH)) +
      g("delayed", `<circle cx="0" cy="0" r="11" fill="none" stroke="${WH}" stroke-width="2.6"/>` + line("M0 -6.2V0L4.6 3", 2.6)) +
      g("protected", line("M0 -12L9.6 -8.4V-0.5C9.6 6 5.6 10 0 12.2C-5.6 10 -9.6 6 -9.6 -0.5V-8.4Z", 2.6) + line("M-4.2 0L-1.2 3.3L4.6 -3.4", 2.6)) +
      g("unknown", vtxt("?", 0, 0, 25, true, false, WH));
  }

  // Presentation attributes do not reliably accept var(): move every colour
  // that is a CSS variable into a style attribute.
  function paint(markup) {
    return markup.replace(/<([a-zA-Z]+)((?:\s[^<>]*?)?)(\/?)>/g, (all, tag, attrs, close) => {
      let style = "";
      const rest = attrs.replace(/\s(fill|stroke)="(var\([^"]*\))"/g, (m, k, v) => {
        style += k + ":" + v + ";";
        return "";
      });
      return style ? "<" + tag + rest + ' style="' + style + '"' + close + ">" : all;
    });
  }

  return Object.freeze({
    fx, clamp, swOf, poly, at, box, ring, vtxt, stub, flame, act, paint, modeGlyphs, modeFace,
    INK, LN, BD, BD2, WH, K,
    fanR, pumpR, axial, damperV, filter, coil, plateHrv, runaroundCoil, runaroundSystem, wheel,
    humidifier, silencer, vav, diffuser, acIndoor, fanG, outdoorUnit, heatPumpOutdoor, heatPumpIndoor,
    chiller, dryCooler, coolingTower, boiler, tank, expansion, separator, airVent, radiator, fanCoil,
    plateHx, solarPanel, bowH, valve2, valve3, arrow, motorValve2, motorValve3, ballValve, checkValve,
    balancingValve, thermostaticValve, safetyValve, strainer, heatMeter, waterMeter, dial, lettered,
    dpSensor, serviceSwitch,
  });
})();
