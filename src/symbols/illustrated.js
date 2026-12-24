// Illustrated symbol style for all 92 built-in symbols: soft, lightly shaded
// light bodies with rounded corners and a gentle drop shadow, round pumps with
// a chevron, round "T"/"P" probes, metal storage cylinders with inspection
// flanges and red-to-blue heat exchanger coils, as in a hand-drawn building
// services schematic. Own drawing, no copied artwork.
// Pure static SVG markup, CSS custom properties only (no literal colours, no
// url() references): soft gradients are imitated with stacked translucent
// bands. Sizes and ports are those of the base definitions, so switching
// between styles never moves a pipe.
(function () {
  const k = SYMBOL_KIT;
  const { fx, poly, at, vtxt, flame, act, paint } = k;

  // Palette (defined on :host in render/styles.js, overridable by the theme
  // with --hd-symbol-i-*).
  const LN = "var(--hd-i-line)";
  const BODY = "var(--hd-i-body)";
  const HI = "var(--hd-i-hi)";
  const SH = "var(--hd-i-shade)";
  const SH2 = "var(--hd-i-shade2)";
  const DK = "var(--hd-i-dark)";
  const MET = "var(--hd-i-metal)";
  const HOT = "var(--hd-i-hot)";
  const MIX = "var(--hd-i-mix)";
  const COLD = "var(--hd-i-cold)";
  const GRN = "var(--hd-i-green)";
  const SHD = "var(--hd-i-shadow)";
  const TXT = "var(--hd-i-text)";
  const STUB = "var(--hd-stub)";
  const STEM = STUB; // thin connections outside bodies: visible on light and dark cards
  const SOLAR = "var(--hd-k-solar)";
  const WATER = "var(--hd-k-water)";
  const LCD = "var(--hd-k-lcd)";
  const YEL = "var(--hd-k-yellow)";

  const regI = (type, fn) => registerSymbolStyle("illustrated", type, (p) => paint(fn(p || {})));

  // ---- primitives (centred coordinates, like the base definitions) ----

  // Pipe stub (drawn first, under the body).
  const stub = (d, w) => `<path d="${d}" fill="none" stroke="${STUB}" stroke-width="${fx(w || 2.6)}" stroke-linecap="butt"/>`;

  // Soft drop shadow of a rounded rectangle.
  const shadowRect = (x, y, w, h, rx, ry) =>
    `<rect x="${fx(x + 1.2)}" y="${fx(y + 1.6)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(rx)}"${ry != null ? ` ry="${fx(ry)}"` : ""} fill="${SHD}" fill-opacity=".22"/>`;

  // Light appliance body: shadow, body, left highlight, right shade, outline.
  function panel(x, y, w, h, rx, fill, sw) {
    const r = rx == null ? Math.min(w, h) * 0.12 : rx;
    const s = sw || 1.3;
    const i = s * 0.9;
    const ri = Math.max(0, Math.min(r * 0.8, (w * 0.2) / 2));
    return (
      shadowRect(x, y, w, h, r) +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" fill="${fill || BODY}"/>` +
      `<rect x="${fx(x + i)}" y="${fx(y + i)}" width="${fx(w * 0.42)}" height="${fx(h - 2 * i)}" rx="${fx(Math.min(r * 0.8, w * 0.21))}" fill="${HI}" fill-opacity=".55"/>` +
      `<rect x="${fx(x + w * 0.8)}" y="${fx(y + i)}" width="${fx(w * 0.2 - i)}" height="${fx(h - 2 * i)}" rx="${fx(ri)}" fill="${SH}" fill-opacity=".5"/>` +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" fill="none" stroke="${LN}" stroke-width="${fx(s)}"/>`
    );
  }

  // Thin outlined rectangle without shading (inner parts).
  const rectO = (x, y, w, h, rx, fill, sw, op) =>
    `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(rx || 0)}" fill="${fill || BODY}"${op != null ? ` fill-opacity="${op}"` : ""} stroke="${LN}" stroke-width="${fx(sw || 1)}"/>`;

  // Translucent state tint: invisible until a state colour applies.
  const tintRect = (x, y, w, h, rx, op) =>
    `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(rx || 0)}" fill="${act(BODY)}" fill-opacity="${op || 0.3}"/>`;

  // Recessed status indicator bar: discreet when neutral, clearly visible in any active/alarm state.
  function statusBar(x, y, w, h) {
    const r = Math.min(w, h) / 2;
    const pad = Math.min(1, Math.min(w, h) * 0.22);
    return (
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" fill="${DK}" stroke="${LN}" stroke-width=".9"/>` +
      `<rect x="${fx(x + pad)}" y="${fx(y + pad)}" width="${fx(Math.max(1, w - 2 * pad))}" height="${fx(Math.max(1, h - 2 * pad))}" rx="${fx(Math.max(0.5, r - pad * 0.7))}" fill="${act(SH2)}"/>`
    );
  }

  // Thin wrap-around status band for cylindrical vessels.
  const statusRing = (x, y, w, h) =>
    `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(h * 0.35)}" fill="${act(SH2)}" stroke="${LN}" stroke-width=".9"/>`;

  // Vertical cylinder with domed ends (storage tanks, vessels).
  function cylV(x, y, w, h, ry, fill, opt) {
    const o = opt || {};
    const r = Math.min(ry, h / 2);
    const base = fill || MET;
    const band = (fx0, fx1, col, op) =>
      `<rect x="${fx(x + w * fx0)}" y="${fx(y + r * 0.35)}" width="${fx(w * (fx1 - fx0))}" height="${fx(h - r * 0.7)}" rx="${fx((w * (fx1 - fx0)) / 2)}" ry="${fx(r * 0.8)}" fill="${col}" fill-opacity="${op}"/>`;
    return (
      (o.noShadow ? "" : shadowRect(x, y, w, h, w / 2, r)) +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(w / 2)}" ry="${fx(r)}" fill="${base}"/>` +
      band(0.08, 0.46, HI, 0.45) +
      band(0.16, 0.32, HI, 0.55) +
      band(0.66, 0.96, SH2, 0.28) +
      band(0.8, 0.94, SH2, 0.32) +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(w / 2)}" ry="${fx(r)}" fill="none" stroke="${LN}" stroke-width="${fx(o.sw || 1.4)}"/>`
    );
  }

  // Horizontal cylinder with domed ends.
  function cylH(x, y, w, h, rx, fill) {
    const r = Math.min(rx, w / 2);
    const band = (fy0, fy1, col, op) =>
      `<rect x="${fx(x + r * 0.35)}" y="${fx(y + h * fy0)}" width="${fx(w - r * 0.7)}" height="${fx(h * (fy1 - fy0))}" rx="${fx(r * 0.8)}" ry="${fx((h * (fy1 - fy0)) / 2)}" fill="${col}" fill-opacity="${op}"/>`;
    return (
      shadowRect(x, y, w, h, r, h / 2) +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" ry="${fx(h / 2)}" fill="${fill || MET}"/>` +
      band(0.08, 0.46, HI, 0.45) +
      band(0.16, 0.32, HI, 0.55) +
      band(0.66, 0.96, SH2, 0.28) +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" ry="${fx(h / 2)}" fill="none" stroke="${LN}" stroke-width="1.4"/>`
    );
  }

  // Shaded disc (pump housing, sensor head, meter dial).
  function disc(cx, cy, r, fill, sw) {
    const s = sw || 1.3;
    return (
      `<circle cx="${fx(cx + 1)}" cy="${fx(cy + 1.4)}" r="${fx(r)}" fill="${SHD}" fill-opacity=".22"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${fill || BODY}"/>` +
      `<path d="M${fx(cx - r * 0.72)} ${fx(cy - r * 0.1)}A${fx(r * 0.74)} ${fx(r * 0.74)} 0 0 1 ${fx(cx + r * 0.1)} ${fx(cy - r * 0.72)}" fill="none" stroke="${HI}" stroke-width="${fx(Math.max(1, r * 0.22))}" stroke-linecap="round" stroke-opacity=".85"/>` +
      `<path d="M${fx(cx + r * 0.78)} ${fx(cy + r * 0.05)}A${fx(r * 0.8)} ${fx(r * 0.8)} 0 0 1 ${fx(cx + r * 0.05)} ${fx(cy + r * 0.78)}" fill="none" stroke="${SH}" stroke-width="${fx(Math.max(1, r * 0.18))}" stroke-linecap="round" stroke-opacity=".8"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="none" stroke="${LN}" stroke-width="${fx(s)}"/>`
    );
  }

  // Disc with a state tint inside (invisible without a state colour).
  const tintDisc = (cx, cy, r, op) => `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${act(BODY)}" fill-opacity="${op || 0.3}"/>`;

  // Open chevron ">" pointing right (pump flow direction), centred.
  const chevron = (cx, cy, r, c, w) =>
    `<path d="M${fx(cx - r * 0.35)} ${fx(cy - r * 0.62)}L${fx(cx + r * 0.42)} ${fx(cy)}L${fx(cx - r * 0.35)} ${fx(cy + r * 0.62)}" fill="none" stroke="${c}" stroke-width="${fx(w || Math.max(1.6, r * 0.17))}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Round pump: shaded housing, state tint, chevron.
  const pumpHead = (cx, cy, r, rot) => {
    const inner = disc(0, 0, r) + tintDisc(0, 0, r * 0.82, 0.35) + chevron(0, 0, r, act(LN));
    return `<g transform="translate(${fx(cx)} ${fx(cy)})${rot ? ` rotate(${rot})` : ""}">${inner}</g>`;
  };

  // Round probe with a letter and a stem down to the pipe (y1).
  function probe(cx, cy, r, letter, y1, fs) {
    return (
      `<path d="M${fx(cx)} ${fx(cy + r)}V${fx(y1)}" stroke="${STEM}" stroke-width="1.3"/>` +
      disc(cx, cy, r) +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r - 0.9)}" fill="none" stroke="${act(LN)}" stroke-width="1.1" stroke-opacity=".9"/>` +
      vtxt(letter, cx, cy, fs || r * 1.05, true, false, TXT)
    );
  }

  // Valve body: two outlined triangles meeting at (cx, cy), horizontal.
  function bowtie(cx, cy, hw, hh, fill) {
    const f = fill || act(BODY);
    return (
      `<path d="${poly([[cx - hw, cy - hh], [cx, cy], [cx - hw, cy + hh]])}" fill="${f}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="${poly([[cx + hw, cy - hh], [cx, cy], [cx + hw, cy + hh]])}" fill="${f}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M${fx(cx - hw + 1.4)} ${fx(cy - hh * 0.45)}L${fx(cx - hw * 0.45)} ${fx(cy - hh * 0.2)}" stroke="${HI}" stroke-width="1.1" stroke-linecap="round" stroke-opacity=".8"/>`
    );
  }
  // One valve triangle with its tip at (cx, cy), base towards angle deg (0 = right).
  function wedge(cx, cy, len, half, deg, fill) {
    const a = (deg * Math.PI) / 180;
    const bx = cx + Math.cos(a) * len, by = cy + Math.sin(a) * len;
    const px = -Math.sin(a) * half, py = Math.cos(a) * half;
    return `<path d="${poly([[cx, cy], [bx + px, by + py], [bx - px, by - py]])}" fill="${fill || act(BODY)}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>`;
  }

  // Actuator head "M" on a stem from (cx, y0) up to the head centre (cx, cy).
  const actuator = (cx, cy, r, y0, letter) =>
    `<path d="M${fx(cx)} ${fx(y0)}V${fx(cy + r)}" stroke="${STEM}" stroke-width="1.3"/>` +
    disc(cx, cy, r) +
    vtxt(letter || "M", cx, cy, r * 1.1, true, false, TXT);

  // Small handwheel (manual valve).
  const handwheel = (cx, y0, y1, hw) =>
    `<path d="M${fx(cx)} ${fx(y0)}V${fx(y1)}" stroke="${STEM}" stroke-width="1.3"/>` +
    `<rect x="${fx(cx - hw)}" y="${fx(y1 - 1.6)}" width="${fx(hw * 2)}" height="3.2" rx="1.6" fill="${SH}" stroke="${LN}" stroke-width="1"/>`;

  // Spring (zigzag) from y0 up to y1 at cx.
  function spring(cx, y0, y1, hw, n) {
    const m = n || 4;
    const st = (y1 - y0) / (m * 2);
    let d = `M${fx(cx)} ${fx(y0)}`;
    for (let i = 1; i < m * 2; i++) d += `L${fx(cx + (i % 2 ? hw : -hw))} ${fx(y0 + st * i)}`;
    d += `L${fx(cx)} ${fx(y1)}`;
    return `<path d="${d}" fill="none" stroke="${STEM}" stroke-width="1.2" stroke-linejoin="round"/>`;
  }

  // Serpentine heat exchanger coil, colour graded from top (hot) to bottom
  // (cold) like a heated coil; d is a list of points.
  function coilGraded(pts, w, cols) {
    const c = cols || [HOT, MIX, COLD];
    let out = `<path d="${pts.map((p, i) => (i ? "L" : "M") + fx(p[0]) + " " + fx(p[1])).join("")}" fill="none" stroke="${LN}" stroke-width="${fx(w + 1.6)}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const col = c[Math.min(c.length - 1, Math.floor((i / n) * c.length))];
      out += `<path d="M${fx(pts[i][0])} ${fx(pts[i][1])}L${fx(pts[i + 1][0])} ${fx(pts[i + 1][1])}" stroke="${col}" stroke-width="${fx(w)}" stroke-linecap="round"/>`;
    }
    return out;
  }
  // Single-colour coil with dark outline.
  const coilPath = (d, w, c) =>
    `<path d="${d}" fill="none" stroke="${LN}" stroke-width="${fx(w + 1.6)}" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${fx(w)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  // Vertical serpentine (columns) for duct coils.
  function serpV(x0, x1, y0, y1, cols) {
    const st = (x1 - x0) / (cols - 1);
    let d = `M${fx(x0)} ${fx(y1)}`;
    for (let i = 0; i < cols; i++) {
      const x = x0 + st * i;
      const up = i % 2 === 0;
      d += `L${fx(x)} ${fx(up ? y0 + st / 2 : y1 - st / 2)}`;
      if (i < cols - 1) d += `A${fx(st / 2)} ${fx(st / 2)} 0 0 ${up ? 1 : 0} ${fx(x + st)} ${fx(up ? y0 + st / 2 : y1 - st / 2)}`;
    }
    return d;
  }

  // Lightning bolt glyph in a small box (electric heating element).
  function boltBox(x, y, w, h, c) {
    const cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h);
    return (
      panel(x, y, w, h, Math.min(w, h) * 0.18) +
      `<path d="${poly([[cx + s * 0.12, cy - s * 0.38], [cx - s * 0.22, cy + s * 0.06], [cx - s * 0.02, cy + s * 0.06], [cx - s * 0.12, cy + s * 0.38], [cx + s * 0.22, cy - s * 0.08], [cx + s * 0.02, cy - s * 0.08]])}" fill="${c || TXT}" stroke="${LN}" stroke-width=".6" stroke-linejoin="round"/>`
    );
  }

  // Spinning fan wheel (outdoor units, fans): ring, five blades, hub.
  function fanWheel(cx, cy, r, c) {
    let blades = "";
    for (let i = 0; i < 5; i++) {
      blades += `<path d="M0 ${fx(-r * 0.16)}C${fx(r * 0.36)} ${fx(-r * 0.3)} ${fx(r * 0.42)} ${fx(-r * 0.72)} ${fx(r * 0.12)} ${fx(-r * 0.8)}C${fx(-r * 0.16)} ${fx(-r * 0.62)} ${fx(-r * 0.2)} ${fx(-r * 0.32)} 0 ${fx(-r * 0.16)}Z" transform="rotate(${i * 72})" fill="${c}" stroke="${LN}" stroke-width=".8" stroke-linejoin="round"/>`;
    }
    return (
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${SH}" stroke="${LN}" stroke-width="1.3"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.88)}" fill="${BODY}" stroke="${SH2}" stroke-width=".8"/>` +
      at(cx, cy, `<g class="hd-spin">${blades}</g>`) +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.18)}" fill="${SH2}" stroke="${LN}" stroke-width=".9"/>`
    );
  }

  // Horizontal grille lines.
  function grille(x, y, w, h, n, col) {
    let d = "";
    for (let i = 0; i < n; i++) {
      const yy = y + (h * (i + 0.5)) / n;
      d += `M${fx(x)} ${fx(yy)}H${fx(x + w)}`;
    }
    return `<path d="${d}" stroke="${col || SH2}" stroke-width="1.3" stroke-linecap="round"/>`;
  }

  // Small dark control display with a state-coloured screen and two buttons.
  function display(x, y, w, h) {
    return (
      rectO(x, y, w, h, Math.min(w, h) * 0.15, DK, 1) +
      `<rect x="${fx(x + w * 0.18)}" y="${fx(y + h * 0.14)}" width="${fx(w * 0.64)}" height="${fx(h * 0.42)}" rx="1" fill="${act(LCD)}"/>` +
      `<circle cx="${fx(x + w * 0.34)}" cy="${fx(y + h * 0.76)}" r="${fx(Math.max(0.8, h * 0.08))}" fill="${HOT}"/>` +
      `<circle cx="${fx(x + w * 0.66)}" cy="${fx(y + h * 0.76)}" r="${fx(Math.max(0.8, h * 0.08))}" fill="${BODY}"/>`
    );
  }

  // Inspection flange with bolt circle.
  function flangeRing(cx, cy, r) {
    let bolts = "";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      bolts += `<circle cx="${fx(cx + Math.cos(a) * r * 0.78)}" cy="${fx(cy + Math.sin(a) * r * 0.78)}" r="${fx(Math.max(0.7, r * 0.08))}" fill="${LN}"/>`;
    }
    return (
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${SH}" stroke="${LN}" stroke-width="1.3"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.6)}" fill="${MET}" stroke="${LN}" stroke-width="1.1"/>` +
      `<circle cx="${fx(cx - r * 0.12)}" cy="${fx(cy - r * 0.12)}" r="${fx(r * 0.32)}" fill="${HI}" fill-opacity=".5"/>` +
      bolts
    );
  }

  // Damper blade (rounded bar) through (cx, cy) at angle deg, with pivot.
  const blade = (cx, cy, len, deg, c) =>
    `<g transform="translate(${fx(cx)} ${fx(cy)}) rotate(${fx(deg)})">` +
    `<rect x="${fx(-len / 2)}" y="-2.2" width="${fx(len)}" height="4.4" rx="2.2" fill="${c}" stroke="${LN}" stroke-width="1"/></g>` +
    `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="1.8" fill="${BODY}" stroke="${LN}" stroke-width="1"/>`;

  // Snowflake glyph.
  function snow(cx, cy, r, c) {
    let d = "";
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      d += `M${fx(cx - Math.cos(a) * r)} ${fx(cy - Math.sin(a) * r)}L${fx(cx + Math.cos(a) * r)} ${fx(cy + Math.sin(a) * r)}`;
    }
    return `<path d="${d}" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`;
  }

  // Water droplet.
  const drop = (cx, cy, r, c) =>
    `<path d="M${fx(cx)} ${fx(cy - r * 1.6)}C${fx(cx + r * 0.6)} ${fx(cy - r * 0.6)} ${fx(cx + r)} ${fx(cy - r * 0.2)} ${fx(cx + r)} ${fx(cy + r * 0.2)}A${fx(r)} ${fx(r)} 0 0 1 ${fx(cx - r)} ${fx(cy + r * 0.2)}C${fx(cx - r)} ${fx(cy - r * 0.2)} ${fx(cx - r * 0.6)} ${fx(cy - r * 0.6)} ${fx(cx)} ${fx(cy - r * 1.6)}Z" fill="${c}" stroke="${LN}" stroke-width=".6"/>`;

  // Small room/duct sensor head with text and a stem to the tap point.
  function sensorBox(text, y1, opt) {
    const o = opt || {};
    const top = o.top == null ? -15 : o.top;
    const h = o.h || 20;
    let out = `<path d="M0 ${fx(top + h)}V${fx(y1)}" stroke="${STEM}" stroke-width="1.3"/>`;
    if (o.plate) out += rectO(-8, y1 - 4.5, 16, 3, 1, SH, 1);
    out +=
      panel(-11, top, 22, h, 4.5) +
      tintRect(-9.5, top + 1.5, 19, h - 3, 3.5, 0.3) +
      vtxt(text, 0, top + h / 2, o.fs || 8, true, false, TXT);
    return out;
  }

  // ==========================================================================
  // SET 1: hydraulic heating
  // ==========================================================================

  regI("pump", () => stub("M-20 0H-16M16 0H20") + pumpHead(0, 0, 17));

  regI("valve_2way", () => stub("M-20 0H-15.5M15.5 0H20") + handwheel(0, 0, -14, 7) + bowtie(0, 0, 15.5, 10));

  regI("valve_2way_motor", () => stub("M-20 0H-15.5M15.5 0H20") + actuator(0, -15, 8, 0) + bowtie(0, 0, 15.5, 10));

  regI("valve_3way_mix", () =>
    stub("M-20 0H-12M12 0H20M0 12V20") +
    actuator(0, -12, 7, 0) +
    wedge(0, 0, 13, 8, 180) + wedge(0, 0, 13, 8, 0) + wedge(0, 0, 13, 8, 90) +
    `<circle cx="0" cy="0" r="1.8" fill="${LN}"/>`);

  regI("valve_check", () =>
    stub("M-20 0H-11M11 0H20") +
    disc(0, 0, 12) + tintDisc(0, 0, 9.5, 0.35) +
    `<path d="${poly([[-5.5, -6], [4.5, 0], [-5.5, 6]])}" fill="${SH2}" stroke="${LN}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M6 -6.5V6.5" stroke="${LN}" stroke-width="1.6" stroke-linecap="round"/>`);

  regI("valve_bypass", () =>
    stub("M-20 0H-12M12 0H20") +
    `<path d="M0 0V-6" stroke="${STEM}" stroke-width="1.3"/>` + spring(0, -6, -17, 3.5, 3) +
    `<rect x="-5" y="-19" width="10" height="2.6" rx="1.2" fill="${SH}" stroke="${LN}" stroke-width="1"/>` +
    bowtie(0, 0, 13, 8) +
    `<path d="M-9 9L9 -9" stroke="${LN}" stroke-width="1.1"/><path d="${poly([[9, -9], [4.6, -8], [8, -4.6]])}" fill="${LN}"/>`);

  regI("expansion_vessel", () =>
    stub("M0 17V20") +
    cylV(-15, -19, 30, 34, 12, act(HOT)) +
    `<path d="M-14.6 -1H14.6" stroke="${LN}" stroke-width="1.3"/>` +
    rectO(-3.5, 14, 7, 3.5, 1, SH, 1));

  regI("electric_heater", () =>
    boltBox(-19, -11, 14, 22) +
    coilPath("M-5 -7H13A3.5 3.5 0 0 1 13 0H-1A3.5 3.5 0 0 0 -1 7H17", 3.6, act(HOT)));

  regI("pv_panel", () => {
    const A = [-10, -15], B = [18, -15], C = [10, 9], D = [-18, 9];
    let cells = "";
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      cells += `M${fx(A[0] + (B[0] - A[0]) * t)} ${fx(A[1])}L${fx(D[0] + (C[0] - D[0]) * t)} ${fx(D[1])}`;
    }
    cells += `M${fx((A[0] + D[0]) / 2)} ${fx((A[1] + D[1]) / 2)}L${fx((B[0] + C[0]) / 2)} ${fx((B[1] + C[1]) / 2)}`;
    return (
      `<path d="M0 9V16M-8 17H8" stroke="${SH2}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="${poly([[A[0] + 1.2, A[1] + 1.6], [B[0] + 1.2, B[1] + 1.6], [C[0] + 1.2, C[1] + 1.6], [D[0] + 1.2, D[1] + 1.6]])}" fill="${SHD}" fill-opacity=".22"/>` +
      `<path d="${poly([A, B, C, D])}" fill="${act(SOLAR)}" stroke="${LN}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<path d="${poly([A, [2, -15], [-8, 9], D])}" fill="${HI}" fill-opacity=".18"/>` +
      `<path d="${cells}" stroke="${HI}" stroke-opacity=".6" stroke-width=".9"/>`
    );
  });

  regI("radiator", () => {
    const ribs = (x0, y0, w, h, n) => {
      let d = "";
      for (let i = 0; i < n; i++) {
        const x = x0 + 4 + ((w - 8) * (i + 0.5)) / n;
        d += `<rect x="${fx(x - 1.6)}" y="${fx(y0 + 4)}" width="3.2" height="${fx(h - 8)}" rx="1.6" fill="${BODY}" stroke="${SH2}" stroke-width=".9"/>`;
      }
      return d;
    };
    return (
      stub("M-40 0H-31M27 0H40") +
      panel(-25, -17, 56, 28, 4, BODY, 1.1) +
      panel(-29, -14, 56, 28, 4, BODY, 1.1) +
      panel(-33, -11, 60, 30, 4) +
      tintRect(-31.5, -9.5, 57, 27, 3, 0.35) +
      ribs(-33, -11, 60, 30, 10)
    );
  });

  regI("floor_heating", () => {
    const d = "M-40 -10H24A3.3 3.3 0 0 1 24 -3.4H-22A3.3 3.3 0 0 0 -22 3.4H24A3.3 3.3 0 0 1 24 10H-40";
    return stub("M-40 -10H-32M-40 10H-32") + panel(-32, -18, 68, 36, 4) + rectO(-28, -15, 60, 30, 2.5, SH, 0.8, 0.45) + coilPath(d, 2.4, act(HOT));
  });

  // Manifold: numbered circuits (exactly n text elements).
  const manifoldSame = (m) => {
    const branch = (x, y, c) =>
      `<rect x="${fx(x - 4)}" y="${m.top}" width="8" height="${y - m.top}" fill="${MET}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="${fx(x - 1.5)}" y="${m.top}" width="3" height="${y - m.top}" fill="${c}"/>`;
    const px = m.right ? m.half : -m.half;
    const bar = (y, [x0, x1], c) => {
      const a = m.right ? x0 : x0 + 4;
      const w = x1 - x0 - 4;
      return stub(`M${px} ${y}H${m.right ? px - 8 : px + 8}`) + cylH(a, y - 6, w, 12, 4, MET) + `<rect x="${fx(a + 4)}" y="${y - 1.5}" width="${fx(w - 8)}" height="3" rx="1.5" fill="${c}"/>`;
    };
    return (
      m.flow.map((x) => branch(x, m.ySupply, HOT)).join("") + bar(m.ySupply, m.supply, act(HOT)) +
      m.back.map((x) => branch(x, m.yReturn, COLD)).join("") + bar(m.yReturn, m.ret, COLD) +
      m.mid.map((x, i) => vtxt(String(i + 1), x, -28, 10, true, false, "var(--hd-stroke)")).join("")
    );
  };

  regI("manifold", (params) => {
    if (manifoldSameSide(params)) return manifoldSame(manifoldRow(params));
    const n = manifoldCircuits(params);
    const xs = [];
    for (let i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * 12);
    const right = xs[n - 1] + 9;
    let out = stub("M-60 -10H-54M-60 10H-54");
    for (let i = 0; i < n; i++) out += stub(`M${fx(xs[i])} -14V-40M${fx(xs[i])} 14V40`, 2.2);
    out += cylH(-56, -15, right + 56, 10, 4, MET) + cylH(-56, 5, right + 56, 10, 4, MET);
    out += `<rect x="-52" y="-11" width="${fx(right + 48)}" height="2" rx="1" fill="${act(HOT)}"/>`;
    out += `<rect x="-52" y="9" width="${fx(right + 48)}" height="2" rx="1" fill="${COLD}"/>`;
    for (let i = 0; i < n; i++) {
      out +=
        `<rect x="${fx(xs[i] - 2.6)}" y="-22" width="5.2" height="6" rx="1" fill="${SH}" stroke="${LN}" stroke-width=".8"/>` +
        `<rect x="${fx(xs[i] - 2.6)}" y="16" width="5.2" height="6" rx="1" fill="${SH}" stroke="${LN}" stroke-width=".8"/>` +
        vtxt(String(i + 1), xs[i] + 4.5, -29, 6.5, true, false, "var(--hd-stroke)"); // on the card background
    }
    return out;
  });

  regI("thermostat", () =>
    panel(-15, -16, 30, 32, 6) +
    `<circle cx="0" cy="-1" r="10" fill="${BODY}" stroke="${SH2}" stroke-width="1.1"/>` +
    `<path d="M-6.4 6.7A9.3 9.3 0 1 1 6.4 6.7" fill="none" stroke="${act(SH)}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="${flame(0, 4, 7, 10)}" fill="${act(SH2)}"/>` +
    `<rect x="-6" y="11" width="12" height="2" rx="1" fill="${SH}"/>`);

  regI("temp_sensor", () => probe(0, -5, 9.5, "T", 16));
  regI("pressure_sensor", () => probe(0, -5, 9.5, "P", 16));
  regI("flow_switch", () => probe(0, -5, 9.5, "FS", 16, 7.5));

  regI("controller", () =>
    panel(-17, -16, 34, 32, 4) +
    display(-11, -11, 22, 14) +
    `<circle cx="-7" cy="9" r="2.2" fill="${act(GRN)}" stroke="${LN}" stroke-width=".8"/>` +
    `<rect x="-1" y="7.4" width="11" height="3.2" rx="1.6" fill="${SH}" stroke="${LN}" stroke-width=".7"/>`);

  // Wall-hung gas boiler: tall light cabinet, vertical shade band, flame window, display.
  regI("boiler_gas", () =>
    stub("M26 -20H40M26 20H40M-14 34V40") +
    panel(-26, -36, 52, 70, 5) +
    `<rect x="-7" y="-34.5" width="9" height="67" fill="${SH}" fill-opacity=".45"/>` +
    statusBar(-16, -31.5, 32, 5) +
    `<circle cx="0" cy="-12" r="9.5" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
    `<circle cx="0" cy="-12" r="7.6" fill="${act(DK)}" fill-opacity=".25"/>` +
    `<path d="${flame(0, -6.5, 10, 13)}" fill="${act(SH2)}"/>` +
    display(-8, 14, 16, 12));

  regI("heat_pump_monoblock", () =>
    `<rect x="-50" y="34" width="12" height="4.5" rx="1.5" fill="${SH2}" stroke="${LN}" stroke-width="1"/>` +
    `<rect x="32" y="34" width="12" height="4.5" rx="1.5" fill="${SH2}" stroke="${LN}" stroke-width="1"/>` +
    stub("M52 -12H60M52 12H60") +
    panel(-56, -36, 108, 70, 7) +
    statusBar(-44, -31.5, 74, 5) +
    fanWheel(-31, -1, 21, act(SH2)) +
    fanWheel(13, -1, 21, act(SH2)) +
    `<path d="M38 -28V28" stroke="${SH}" stroke-width="1.2"/>` +
    grille(41, -27, 8, 20, 4) +
    `<rect x="41" y="18" width="8" height="5" rx="1" fill="${SH}" stroke="${LN}" stroke-width=".8"/>`);

  // DHW cylinder: enamelled capsule with graded coil, red top to blue bottom.
  regI("dhw_tank", () => {
    const pts = [[-40, -4], [10, -4], [12, -1.4], [10, 1.4], [-12, 1.4], [-14, 4.6], [-12, 7.6], [10, 7.6], [12, 10.4], [10, 13.4], [-12, 13.4], [-14, 16.4], [-12, 20], [-40, 20]];
    return (
      stub("M0 -60V-50M-12 60V50M-40 -4H-26M-40 20H-26") +
      cylV(-26, -52, 52, 104, 18, BODY) +
      tintRect(-21, -40, 42, 26, 8, 0.42) +
      statusRing(-25.5, -34, 51, 5) +
      `<path d="M-6 -38H6" stroke="${SH2}" stroke-width="1" stroke-linecap="round"/>` +
      coilGraded(pts.slice(0, 7), 3) + coilGraded(pts.slice(6), 3, [MIX, COLD])
    );
  });

  // Buffer tank: metal cylinder with inspection flange, temperature tint.
  regI("buffer_tank", () =>
    stub("M-40 -30H-28M-40 30H-28M28 -30H40M28 30H40") +
    `<rect x="-22" y="52" width="44" height="5" rx="1.5" fill="${SH2}" stroke="${LN}" stroke-width="1"/>` +
    cylV(-28, -56, 56, 110, 20, MET) +
    tintRect(-22, -46, 44, 40, 10, 0.42) +
    statusRing(-27.5, -36, 55, 5) +
    flangeRing(0, 22, 12));

  // ==========================================================================
  // SET 2: air handling, cooling, heat exchangers, fittings, meters
  // ==========================================================================

  regI("fan", () =>
    stub("M-30 0H-22M22 0H30", 6) +
    fanWheel(0, 0, 22, act(SH2)) +
    `<path d="M22 -9H28V9H22" fill="${BODY}" stroke="${LN}" stroke-width="1.1"/>`);

  regI("fan_axial", () =>
    stub("M-30 0H-25M25 0H30", 6) +
    panel(-25, -25, 50, 50, 5) +
    fanWheel(0, 0, 20, act(SH2)));

  regI("damper", () => stub("M-15 0H-12M12 0H15", 6) + panel(-12, -38, 24, 76, 3) + blade(0, 0, 54, -62, act(SH2)));

  regI("fire_damper", () =>
    stub("M-15 0H-12M12 0H15", 6) +
    panel(-12, -38, 24, 76, 3) +
    `<rect x="-10.6" y="-36.6" width="21.2" height="7" rx="2" fill="${HOT}" fill-opacity=".85"/>` +
    `<rect x="-10.6" y="29.6" width="21.2" height="7" rx="2" fill="${HOT}" fill-opacity=".85"/>` +
    blade(0, 0, 50, -62, act(SH2)));

  regI("filter", () => {
    let d = "";
    for (let i = 0; i <= 8; i++) d += (i ? "L" : "M") + fx(i % 2 ? 6 : -6) + " " + fx(-33 + (66 * i) / 8);
    return stub("M-15 0H-12M12 0H15", 6) + panel(-12, -38, 24, 76, 3) + `<path d="${d}" fill="none" stroke="${act(SH2)}" stroke-width="1.8" stroke-linejoin="round"/>`;
  });

  const ductCoil = (c, sign) =>
    stub("M-20 0H-16M16 0H20", 6) +
    panel(-16, -38, 32, 76, 3) +
    coilPath(serpV(-9, 9, -31, 22, 4), 2.4, c) +
    `<path d="M-4 30H4${sign ? "M0 26V34" : ""}" stroke="${LN}" stroke-width="1.8" stroke-linecap="round"/>`;
  regI("heating_coil", () => ductCoil(act(HOT), true));
  regI("cooling_coil", () => ductCoil(act(COLD), false));

  regI("heat_recovery_plate", () =>
    stub("M-40 0H-34M34 0H40M0 -40V-34M0 34V40", 6) +
    panel(-34, -34, 68, 68, 4) +
    `<path d="M-32 -32L32 32M32 -32L-32 32" stroke="${SH2}" stroke-width="1.2"/>` +
    `<path d="${poly([[0, -16], [16, 0], [0, 16], [-16, 0]])}" fill="${act(SH)}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>`);

  regI("heat_recovery_wheel", () =>
    stub("M-20 -20H-16M16 -20H20M-20 20H-16M16 20H20", 6) +
    panel(-16, -38, 32, 76, 3) +
    `<ellipse cx="0" cy="0" rx="11" ry="30" fill="${act(SH)}" stroke="${LN}" stroke-width="1.2"/>` +
    `<path d="M0 -30V30M-9.5 -15H9.5M-9.5 15H9.5" stroke="${SH2}" stroke-width="1"/>` +
    `<circle cx="0" cy="0" r="2.6" fill="${LN}"/>`);

  regI("runaround_coil", () =>
    stub("M-13.6 32V40M-6.4 32V40", 2.4) +
    panel(-16, -38, 32, 70, 3) +
    coilPath("M-13.6 40V-30H10V-22H-2V-14H10V-6H-2V2H10V10H-2V18H10V25H-6.4V40", 1.8, act(HOT)));

  regI("runaround_system", () => {
    const coil = (y0) => panel(-16, y0, 32, 40, 3) + coilPath(`M-10 ${y0 + 6}H10V${y0 + 13}H-10V${y0 + 20}H10V${y0 + 27}H-10V${y0 + 34}H10`, 1.6, act(HOT));
    return (
      coilPath("M-10 -30V30M10 -30V30", 1.8, act(HOT)) +
      coil(-70) + coil(30) +
      pumpHead(10, 0, 8.5, 90)
    );
  });

  regI("humidifier", () =>
    stub("M-20 0H-16M16 0H20", 6) +
    panel(-16, -38, 32, 76, 3) +
    `<rect x="-14.6" y="24" width="29.2" height="12.6" rx="2" fill="${WATER}"/>` +
    `<path d="M-8 -32V12" stroke="${LN}" stroke-width="1.8" stroke-linecap="round"/>` +
    [-24, -12, 0].map((y) => drop(1, y, 2.2, act(COLD)) + drop(8, y + 6, 1.8, act(COLD))).join(""));

  regI("silencer", () =>
    stub("M-20 0H-16M16 0H20", 6) +
    panel(-16, -38, 32, 76, 3) +
    [-9, 0, 9].map((x) => `<rect x="${x - 3}" y="-31" width="6" height="62" rx="3" fill="${act(SH)}" stroke="${LN}" stroke-width=".9"/>`).join(""));

  regI("vav_box", () =>
    stub("M-30 0H-26M26 0H30", 6) +
    panel(-26, -16, 52, 32, 4) +
    blade(-4, 2, 22, -45, act(SH2)) +
    `<path d="M-4 2V-13" stroke="${LN}" stroke-width="1"/>` +
    rectO(4, -13, 16, 9, 2, SH, 1) + vtxt("VAV", 12, -8.5, 5.5, true, false, TXT));

  regI("air_diffuser", () =>
    stub("M0 -15V-12", 6) +
    rectO(-7, -12, 14, 7, 1, SH, 1.1) +
    `<path d="${poly([[-7, -5], [7, -5], [17, 4], [-17, 4]])}" fill="${act(BODY)}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="M-6 8L-12 14M0 8V15M6 8L12 14" stroke="${SH2}" stroke-width="1.4" stroke-linecap="round"/>`);

  regI("ac_indoor", () =>
    panel(-38, -13, 76, 24, 9) +
    `<rect x="-30" y="3" width="60" height="4" rx="2" fill="${act(SH)}" stroke="${LN}" stroke-width=".8"/>` +
    statusBar(6, -8.5, 24, 4.5));

  regI("ac_outdoor", () =>
    `<rect x="-32" y="26" width="10" height="4" rx="1.4" fill="${SH2}"/><rect x="22" y="26" width="10" height="4" rx="1.4" fill="${SH2}"/>` +
    panel(-38, -27, 76, 54, 6) +
    fanWheel(-10, 0, 20, act(SH2)) +
    `<path d="M16 -22V22" stroke="${SH}" stroke-width="1.1"/>` + grille(20, -20, 12, 22, 5) +
    statusBar(19, 12, 14, 5.5));

  regI("chiller", () =>
    stub("M56 -12H60M56 12H60") +
    panel(-58, -27, 114, 54, 5) +
    fanWheel(-36, -2, 17, act(SH2)) + fanWheel(-2, -2, 17, act(SH2)) +
    statusBar(-48, 18.5, 62, 4.8) +
    `<path d="M22 -23V23" stroke="${SH}" stroke-width="1.1"/>` +
    display(28, -18, 20, 14) + grille(27, 4, 22, 16, 4));

  // Indoor heat pump unit: tall light cabinet with shade band and display.
  regI("heat_pump_indoor", () =>
    stub("M-12.5 34V40M0 34V40M12.5 34V40") +
    panel(-22, -38, 44, 72, 4) +
    `<rect x="-6" y="-36.6" width="8" height="69.2" fill="${SH}" fill-opacity=".45"/>` +
    statusBar(-14, -29, 28, 5.5) +
    display(-7, 12, 14, 12));

  // Plate heat exchanger: rounded box with a zigzag line.
  regI("plate_heat_exchanger", () =>
    stub("M-20 -25H-14M-20 25H-14M14 25H20M14 -25H20") +
    panel(-14, -33, 28, 66, 5) +
    `<rect x="-12.6" y="-31.6" width="12.6" height="63.2" rx="3.5" fill="${HOT}" fill-opacity=".12"/>` +
    `<rect x="0" y="-31.6" width="12.6" height="63.2" rx="3.5" fill="${COLD}" fill-opacity=".12"/>` +
    `<path d="M-7 -26L7 -13L-7 0L7 13L-7 26" fill="none" stroke="${act(LN)}" stroke-width="1.8" stroke-linejoin="round"/>`);

  regI("solar_collector", () => {
    let tubes = "";
    for (let i = 0; i < 9; i++) tubes += `<rect x="${fx(-31 + i * 7)}" y="-17" width="4.6" height="30" rx="2.3" fill="${act(SOLAR)}" stroke="${LN}" stroke-width=".6"/>`;
    return (
      `<path d="M-30 18L-36 24M30 18L36 24" stroke="${SH2}" stroke-width="2" stroke-linecap="round"/>` +
      panel(-38, -22, 76, 40, 3) + tubes +
      `<rect x="-36" y="-20.6" width="72" height="3" rx="1.5" fill="${SH}" stroke="${LN}" stroke-width=".7"/>`
    );
  });

  regI("cooling_tower", () =>
    shadowRect(-22, -30, 44, 66, 3) +
    `<path d="M-18 -30H18L22 36H-22Z" fill="${BODY}" stroke="${LN}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M-14 -28H-4L-6 34H-18Z" fill="${HI}" fill-opacity=".5"/>` +
    `<path d="M10 -28H17L20.5 34H12Z" fill="${SH}" fill-opacity=".5"/>` +
    `<ellipse cx="0" cy="-32" rx="18" ry="5" fill="${SH}" stroke="${LN}" stroke-width="1.2"/>` +
    at(0, -32, `<g transform="scale(1 .28)">${fanWheel(0, 0, 15, act(SH2))}</g>`) +
    statusBar(-13, -22, 26, 5) +
    [-10, 0, 10].map((x) => drop(x, 6, 2, act(COLD)) + drop(x + 4, 18, 1.8, act(COLD))).join("") +
    grille(-18, 28, 36, 6, 2));

  regI("dry_cooler", () =>
    `<rect x="-52" y="20" width="8" height="4" rx="1.4" fill="${SH2}"/><rect x="44" y="20" width="8" height="4" rx="1.4" fill="${SH2}"/>` +
    panel(-58, -22, 116, 42, 5) +
    [-36, 0, 36].map((x) => fanWheel(x, -2.5, 15, act(SH2))).join("") +
    statusBar(-44, 14.2, 88, 4.2));

  regI("fan_coil", () =>
    panel(-38, -17, 76, 34, 5) +
    grille(-32, -13, 40, 8, 3) +
    fanWheel(-12, 6, 8, act(SH2)) +
    coilPath("M10 -10V10M16 -10V10M22 -10V10M28 -10V10", 1.6, act(COLD)));

  regI("chilled_water_tank", () =>
    stub("M-40 -30H-28M-40 30H-28M28 -30H40M28 30H40") +
    `<rect x="-22" y="52" width="44" height="5" rx="1.5" fill="${SH2}" stroke="${LN}" stroke-width="1"/>` +
    cylV(-28, -56, 56, 110, 20, MET) +
    `<rect x="-24" y="-44" width="48" height="88" rx="10" fill="${act(COLD)}" fill-opacity=".38"/>` +
    statusRing(-27.5, -36, 55, 5) +
    snow(0, -20, 8, act(COLD)) + flangeRing(0, 22, 11));

  regI("hydraulic_separator", () =>
    stub("M-20 -28H-10M-20 28H-10M10 -28H20M10 28H20") +
    `<path d="M0 -50V-44M0 44V50" stroke="${STEM}" stroke-width="1.3"/>` +
    rectO(-3, -50, 6, 4, 1, SH, 1) +
    cylV(-10, -45, 20, 90, 7, MET) +
    tintRect(-7, -36, 14, 72, 5, 0.3) +
    `<path d="M-5 -18H5M-5 -6H5M-5 6H5M-5 18H5" stroke="${SH2}" stroke-width="1" stroke-linecap="round"/>`);

  regI("air_vent", () =>
    stub("M0 12V15") +
    cylV(-9, -10, 18, 22, 5, MET, { sw: 1.2 }) +
    `<rect x="-3.5" y="-15" width="7" height="5.5" rx="1" fill="${act(SH)}" stroke="${LN}" stroke-width="1"/>`);

  regI("valve_3way", () =>
    stub("M5.6 -20V-12M5.6 12V20M-20 0H-7") +
    wedge(5.6, 0, 13, 8, -90) + wedge(5.6, 0, 13, 8, 90) + wedge(5.6, 0, 13, 8, 180) +
    `<circle cx="5.6" cy="0" r="1.8" fill="${LN}"/>`);

  regI("valve_balancing", () =>
    stub("M-20 0H-15M15 0H20") +
    handwheel(0, 0, -13, 6) +
    bowtie(0, 0, 15, 9) +
    `<path d="M-12 11L12 -11" stroke="${LN}" stroke-width="1.2"/><path d="${poly([[12, -11], [6.6, -10], [10.4, -5.8]])}" fill="${LN}"/>`);

  regI("valve_thermostatic", () =>
    stub("M-15 8.8H-11M11 8.8H15") +
    `<path d="M0 8.8V3" stroke="${STEM}" stroke-width="1.3"/>` +
    cylV(-6, -19, 12, 22, 5, BODY, { sw: 1.2 }) +
    `<path d="M-6 -12H6M-6 -7H6M-6 -2H6" stroke="${SH2}" stroke-width=".9"/>` +
    bowtie(0, 8.8, 11, 6.5));

  regI("valve_safety", () =>
    stub("M-2.4 20V15M15 4.8H9") +
    `<path d="M-2.4 4.8V-4" stroke="${STEM}" stroke-width="1.3"/>` + spring(-2.4, -4, -15, 3.2, 3) +
    `<rect x="-7.4" y="-18" width="10" height="2.6" rx="1.2" fill="${SH}" stroke="${LN}" stroke-width="1"/>` +
    wedge(-2.4, 4.8, 11, 6.5, 90) + wedge(-2.4, 4.8, 11, 6.5, 0, act(HOT)));

  regI("strainer", () =>
    stub("M-20 0H-15M15 0H20") +
    bowtie(0, 0, 15, 9, BODY) +
    `<path d="M0 0L8 14" stroke="${STEM}" stroke-width="1.3"/>` +
    `<g transform="translate(9 15) rotate(-30)">${rectO(-4, -3, 8, 8, 2, act(SH), 1.1)}<path d="M-2.5 -1H2.5M-2.5 1.5H2.5M-2.5 4H2.5" stroke="${LN}" stroke-width=".6"/></g>`);

  regI("heat_meter", () =>
    stub("M-25 7.9H-17M17 7.9H25") +
    cylH(-17, 2.4, 34, 11, 4, MET) +
    `<path d="M0 2.4V-2" stroke="${STEM}" stroke-width="1.3"/>` +
    panel(-15, -17, 30, 15, 3) + display(-10, -15.5, 20, 12));

  regI("water_meter", () =>
    stub("M-15 4.2H-12M12 4.2H15") +
    disc(0, 4.2, 12.5) + tintDisc(0, 4.2, 9.5, 0.3) +
    `<circle cx="0" cy="4.2" r="7.8" fill="none" stroke="${SH2}" stroke-width=".9"/>` +
    `<path d="M0 4.2L4.6 -1.2" stroke="${HOT}" stroke-width="1.6" stroke-linecap="round"/><circle cx="0" cy="4.2" r="1.5" fill="${LN}"/>`);

  regI("thermometer", () => {
    let ticks = "";
    for (let i = 0; i <= 4; i++) {
      const a = ((210 - i * 60) * Math.PI) / 180;
      ticks += `M${fx(Math.cos(a) * 5.6)} ${fx(-6 - Math.sin(a) * 5.6)}L${fx(Math.cos(a) * 7.4)} ${fx(-6 - Math.sin(a) * 7.4)}`;
    }
    return (
      `<path d="M0 3V17" stroke="${STEM}" stroke-width="1.6"/>` +
      disc(0, -6, 10) +
      `<path d="${ticks}" stroke="${LN}" stroke-width=".9"/>` +
      `<path d="M0 -6L4.4 -10.4" stroke="${act(HOT)}" stroke-width="1.5" stroke-linecap="round"/><circle cx="0" cy="-6" r="1.3" fill="${LN}"/>`
    );
  });

  regI("motor", () => disc(0, 0, 11) + tintDisc(0, 0, 9, 0.35) + vtxt("M", 0, 0, 11, true, false, TXT));

  regI("dp_sensor", () =>
    `<path d="M-23.6 20V8H-14M23.6 20V8H14" fill="none" stroke="${STEM}" stroke-width="1.3"/>` +
    panel(-15, -16, 30, 26, 4) + tintRect(-13.5, -14.5, 27, 23, 3, 0.3) +
    vtxt("ΔP", 0, -3, 10, true, false, TXT));

  regI("service_switch", () =>
    panel(-11, -11, 22, 22, 4) + tintRect(-9.6, -9.6, 19.2, 19.2, 3, 0.4) +
    `<path d="M-7 4H-3L4 -4M3 4H7" fill="none" stroke="${LN}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-3" cy="4" r="1.3" fill="${LN}"/>`);

  // ==========================================================================
  // SET 3
  // ==========================================================================

  regI("ahu_frame", () =>
    stub("M-100 0H-98M98 0H100", 6) +
    `<rect x="-98" y="-43" width="196" height="86" rx="6" fill="${SH}" fill-opacity=".12" stroke="${LN}" stroke-width="1.3" stroke-dasharray="6 4"/>` +
    `<path d="M-90 -39H90" stroke="${HI}" stroke-width="2" stroke-linecap="round" stroke-opacity=".6"/>`);

  regI("duct_temp_sensor", () => sensorBox("T", 17, { plate: true, top: -14 }));
  regI("duct_humidity_sensor", () => sensorBox("rH", 17, { plate: true, top: -14, fs: 7.5 }));
  regI("duct_pressure_sensor", () => sensorBox("P", 17, { plate: true, top: -14 }));

  regI("compressor", () =>
    stub("M-20 0H-14M0 -20V-14") +
    disc(0, 0, 14) + tintDisc(0, 0, 11.5, 0.35) +
    `<path d="${poly([[-9, -6], [9, -3], [9, 3], [-9, 6]])}" fill="${SH}" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/>`);

  regI("vrf_indoor", () =>
    stub("M-10 14V20M10 14V20") +
    panel(-28, -16, 56, 30, 4) +
    `<rect x="-22" y="-11" width="44" height="3" rx="1.5" fill="${act(SH)}" stroke="${LN}" stroke-width=".7"/>` +
    `<rect x="-22" y="6" width="44" height="3" rx="1.5" fill="${act(SH)}" stroke="${LN}" stroke-width=".7"/>` +
    fanWheel(0, -1, 6, act(SH2)));

  regI("district_heating_station", () =>
    stub("M-50 -20H-42M-50 20H-42M42 -20H50M42 20H50") +
    panel(-42, -36, 84, 72, 5) +
    rectO(-30, -28, 18, 50, 3, BODY, 1) +
    `<rect x="-29" y="-27" width="8" height="48" rx="2" fill="${HOT}" fill-opacity=".15"/><rect x="-21" y="-27" width="8" height="48" rx="2" fill="${COLD}" fill-opacity=".15"/>` +
    `<path d="M-25 -22L-17 -12L-25 -2L-17 8L-25 18" fill="none" stroke="${LN}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M-12 -20H6M-12 20H34" stroke="${SH2}" stroke-width="2"/>` +
    pumpHead(18, -20, 8) +
    display(8, 2, 22, 14) +
    statusBar(-32, 25, 64, 5.2));

  regI("water_softener", () =>
    stub("M-10 -35V-27M10 -35V-27") +
    panel(-15, -28, 30, 11, 3) +
    `<circle cx="9" cy="-22.5" r="2" fill="${act(GRN)}"/>` +
    cylV(-12, -17, 24, 50, 9, BODY) +
    `<rect x="-8" y="-4" width="16" height="30" rx="6" fill="${act(SH)}" fill-opacity=".45"/>` +
    [[-4, 2], [3, 6], [-3, 12], [4, 17], [-2, 22]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.4" fill="${SH2}"/>`).join(""));

  regI("gas_meter", () =>
    stub("M-20 0H-15M15 0H20") +
    panel(-15, -17, 30, 33, 4) +
    rectO(-10, -11, 20, 8, 1.5, DK, 1) +
    [-7.5, -2.5, 2.5, 7.5].map((x) => `<rect x="${fx(x - 2)}" y="-10" width="4" height="6" rx=".6" fill="${BODY}"/>`).join("") +
    `<rect x="-10" y="2" width="20" height="9" rx="2" fill="${act(YEL)}" fill-opacity=".8" stroke="${LN}" stroke-width=".8"/>`);

  regI("electricity_meter", () =>
    panel(-15, -15, 30, 30, 4) +
    rectO(-10, -10, 20, 9, 1.5, DK, 1) +
    `<rect x="-8.5" y="-8.6" width="17" height="6.2" rx="1" fill="${act(LCD)}"/>` +
    vtxt("kWh", 0, 6, 6.5, true, false, TXT));

  // ==========================================================================
  // SET 4
  // ==========================================================================

  regI("valve_4way", () =>
    stub("M-20 0H-12M12 0H20M0 -20V-12M0 12V20") +
    wedge(0, 0, 13, 7.5, 0) + wedge(0, 0, 13, 7.5, 90) + wedge(0, 0, 13, 7.5, 180) + wedge(0, 0, 13, 7.5, 270) +
    `<circle cx="0" cy="0" r="4" fill="${BODY}" stroke="${LN}" stroke-width="1.1"/>`);

  regI("valve_ball", () =>
    stub("M-20 0H-15M15 0H20") +
    `<path d="M0 0V-12" stroke="${STEM}" stroke-width="1.3"/><rect x="-1" y="-15.5" width="16" height="3.6" rx="1.8" fill="${HOT}" stroke="${LN}" stroke-width=".9"/>` +
    bowtie(0, 0, 15, 9, BODY) +
    `<circle cx="0" cy="0" r="5.4" fill="${act(SH)}" stroke="${LN}" stroke-width="1.1"/>`);

  regI("valve_butterfly", () =>
    stub("M-20 0H-10M10 0H20") +
    rectO(-11, -14, 4, 28, 1.5, SH, 1) + rectO(7, -14, 4, 28, 1.5, SH, 1) +
    `<path d="M-7 0H7" stroke="${SH2}" stroke-width="5"/>` +
    `<ellipse cx="0" cy="0" rx="3" ry="12" transform="rotate(30)" fill="${act(SH)}" stroke="${LN}" stroke-width="1.1"/>` +
    `<circle cx="0" cy="0" r="1.4" fill="${LN}"/>`);

  regI("valve_solenoid", () =>
    stub("M-20 8H-15M15 8H20") +
    `<path d="M0 8V-4" stroke="${STEM}" stroke-width="1.3"/>` +
    panel(-10, -24, 20, 20, 3) +
    `<path d="M-7 -20H7M-7 -16.5H7M-7 -13H7M-7 -9.5H7" stroke="${act(SH2)}" stroke-width="1.6"/>` +
    bowtie(0, 8, 15, 9.5));

  regI("valve_pressure_reducing", () =>
    stub("M-20 6H-12M12 6H20") +
    `<path d="M0 6V-6" stroke="${STEM}" stroke-width="1.3"/>` + spring(0, -10, -20, 3, 3) +
    `<path d="M-10 -6A10 5 0 0 1 10 -6Z" fill="${SH}" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/>` +
    bowtie(0, 6, 13, 8) +
    `<path d="M-10 15L10 -3" stroke="${LN}" stroke-width="1.1"/><path d="${poly([[10, -3], [5.6, -2.2], [8.6, 1.4]])}" fill="${LN}"/>`);

  // Separator vessel; y: height of the side connections, top: vent port at
  // the top (air separator), else drain port at the bottom (dirt separator).
  const vessel = (inner, y, top) =>
    stub(`M-20 ${y}H-12M12 ${y}H20` + (top ? "M0 -35V-30" : "M0 26V35")) +
    cylV(-12, -30, 24, 56, 10, MET) + inner;
  regI("dirt_separator", () =>
    vessel(
      tintRect(-9, -22, 18, 40, 6, 0.42) +
      statusRing(-11.5, -20, 23, 4) +
      [[-4, 14], [2, 17], [5, 12], [-1, 10], [-6, 18]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.4" fill="${SH2}"/>`).join("") +
      `<path d="M-5 -2H5" stroke="${SH2}" stroke-width="1" stroke-dasharray="2 1.5"/>`, -10) +
    bowtie(0, 31, 4, 3, SH));
  regI("air_separator", () =>
    vessel(
      tintRect(-9, -22, 18, 40, 6, 0.42) +
      statusRing(-11.5, 13, 23, 3.8) +
      [[-4, -14, 2], [3, -18, 1.5], [4, -9, 1.8], [-2, -4, 1.3], [-5, -22, 1.2]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${HI}" stroke="${SH2}" stroke-width=".7"/>`).join(""),
      10, true) +
    rectO(-3, -35, 6, 5, 1, SH, 1));

  regI("pump_double", () =>
    stub("M-30 0H-24M24 0H30") +
    shadowRect(-24, -7, 48, 14, 4) +
    rectO(-24, -7, 48, 14, 4, SH, 1.1) +
    pumpHead(-12, 0, 11) + pumpHead(12, 0, 11));

  regI("shell_tube_hx", () =>
    stub("M-45 -10H-36M-45 10H-36M36 -10H45M36 10H45") +
    cylH(-36, -16, 72, 32, 10, MET) +
    `<path d="M-30 -8H30M-30 -3H30M-30 2H30M-30 7H30" stroke="${act(SH2)}" stroke-width="1.4" stroke-linecap="round"/>` +
    `<path d="M-24 -16V16M24 -16V16" stroke="${LN}" stroke-width="1.1"/>`);

  // Solid fuel / pellet boiler: light masonry-like body with firebox window.
  regI("boiler_solid", () =>
    stub("M20 -40V-32M-20 34V40") +
    `<rect x="12" y="-38" width="16" height="6" rx="1.5" fill="${SH}" stroke="${LN}" stroke-width="1"/>` +
    panel(-32, -32, 64, 66, 5) +
    `<rect x="-30.6" y="-30.6" width="61.2" height="8" rx="3" fill="${SH}" fill-opacity=".55"/>` +
    statusBar(-20, -29, 40, 4.8) +
    rectO(-20, -16, 40, 28, 3, SH, 1.2) +
    `<rect x="-16" y="-12" width="32" height="20" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    `<rect x="-14" y="-10" width="28" height="16" rx="1.5" fill="${act(DK)}" fill-opacity=".25"/>` +
    `<path d="${flame(-4, 6, 9, 13)}" fill="${act(SH2)}"/><path d="${flame(5, 6, 7, 9)}" fill="${act(SH2)}"/>` +
    `<path d="M-13 -8L-9 -4" stroke="${HI}" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".6"/>` +
    rectO(-14, 18, 28, 9, 2, SH, 1) + `<path d="M-10 22.5H10" stroke="${SH2}" stroke-width="1.2"/>`);

  regI("damper_motor", () =>
    stub("M-17 8H-12M12 8H17", 6) +
    `<path d="M0 -32V-28" stroke="${STEM}" stroke-width="1.3"/>` +
    panel(-12, -28, 24, 72, 3) + blade(0, 8, 48, -62, act(SH2)) +
    panel(-11, -47, 22, 15, 3) + vtxt("M", 0, -39.5, 9, true, false, TXT));

  regI("electric_duct_heater", () =>
    stub("M-20 0H-16M16 0H20", 6) +
    panel(-16, -38, 32, 76, 3) +
    coilPath(serpV(-9, 9, -18, 30, 4), 2.4, act(HOT)) +
    boltBox(-7, -34, 14, 12));

  regI("dehumidifier", () =>
    stub("M-20 0H-16M16 0H20", 6) + stub("M0 34V40") +
    panel(-16, -38, 32, 76, 3) +
    coilPath(serpV(-9, 9, -32, 8, 4), 2.2, act(COLD)) +
    drop(-4, 18, 1.8, COLD) + drop(4, 22, 1.6, COLD) +
    `<rect x="-13" y="27" width="26" height="7" rx="1.5" fill="${WATER}" stroke="${LN}" stroke-width=".8"/>`);

  regI("droplet_eliminator", () => {
    let d = "";
    [-7, 0, 7].forEach((x) => {
      d += `M${x - 2} -32`;
      for (let i = 1; i <= 8; i++) d += `L${x + (i % 2 ? 2 : -2)} ${fx(-32 + i * 8)}`;
    });
    return stub("M-18 0H-14M14 0H18", 6) + panel(-14, -38, 28, 76, 3) + `<path d="${d}" fill="none" stroke="${act(SH2)}" stroke-width="1.6" stroke-linejoin="round"/>`;
  });

  regI("mixing_box", () =>
    stub("M-35 0H-29M29 0H35M0 -35V-29", 6) +
    panel(-29, -29, 58, 58, 4) +
    blade(-20, 4, 26, -62, act(SH2)) + blade(0, -20, 26, 28, act(SH2)) +
    `<path d="M4 6H20" stroke="${SH2}" stroke-width="1.6" stroke-linecap="round"/><path d="${poly([[22, 6], [17, 3], [17, 9]])}" fill="${SH2}"/>`);

  regI("co2_sensor", () => sensorBox("CO₂", 17, { fs: 7 }));
  regI("humidity_sensor", () => sensorBox("%", 17, { fs: 9 }));

  regI("level_sensor", () =>
    `<path d="M0 3V19" stroke="${STEM}" stroke-width="1.3"/>` +
    disc(0, -8, 10) + tintDisc(0, -8, 8, 0.3) +
    `<path d="M-6 -6Q-3 -8.5 0 -6T6 -6M-6 -2Q-3 -4.5 0 -2T6 -2" fill="none" stroke="${COLD}" stroke-width="1.2"/>` +
    vtxt("L", 0, -12.5, 6.5, true, false, TXT) +
    rectO(-2.5, 12, 5, 4, 1.2, SH, 1));

  regI("flow_meter", () =>
    stub("M-20 0H-15M15 0H20") +
    cylH(-15, -5, 30, 10, 4, MET) +
    `<path d="M0 -5V-8" stroke="${STEM}" stroke-width="1.3"/>` +
    panel(-11, -17, 22, 10, 2.5) +
    `<rect x="-8" y="-15" width="16" height="6" rx="1" fill="${act(LCD)}" stroke="${LN}" stroke-width=".7"/>` +
    `<path d="M-6 0H5" stroke="${COLD}" stroke-width="1.3"/><path d="${poly([[7, 0], [3.5, -2.2], [3.5, 2.2]])}" fill="${COLD}"/>`);

  regI("frost_thermostat", () =>
    `<path d="M0 3V12Q0 16 -4 16H-10" fill="none" stroke="${STEM}" stroke-width="1.2"/>` +
    `<path d="M0 18V12" stroke="${STEM}" stroke-width="1.2"/>` +
    panel(-12, -16, 24, 19, 4) + tintRect(-10.6, -14.6, 21.2, 16.2, 3, 0.35) +
    snow(0, -6.5, 6.5, COLD));

  // ==========================================================================
  // SET 5: domestic heating additions
  // ==========================================================================

  // Fireplace with water jacket: chimney, shaded hood with vent grille,
  // mantel, firebox window with flame, ledge and arched log store.
  regI("fireplace_water", () =>
    stub("M28 -10H40M28 10H40") +
    panel(-6, -50, 12, 8, 1.5) +
    shadowRect(-28, -42, 56, 20, 2) +
    `<path d="M-17 -42H17L28 -22H-28Z" fill="${BODY}" stroke="${LN}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M-15 -40.6H-2L-9 -23.4H-24Z" fill="${HI}" fill-opacity=".6"/>` +
    `<path d="M10 -40.6H15.6L25.6 -23.4H17Z" fill="${SH}" fill-opacity=".5"/>` +
    rectO(-8, -38, 16, 9, 1.5, SH, 1) + grille(-6, -37, 12, 7, 3, SH2) +
    panel(-34, -22, 68, 6, 1.5) +
    panel(-28, -16, 56, 44, 2) +
    `<rect x="-21" y="-11" width="42" height="31" rx="2.5" fill="${SH}" stroke="${LN}" stroke-width="1.2"/>` +
    `<rect x="-17.5" y="-7.5" width="35" height="24" rx="1.5" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    `<rect x="-16" y="-6" width="32" height="21" rx="1" fill="${act(DK)}" fill-opacity=".25"/>` +
    `<path d="${flame(-3, 15, 12, 17)}" fill="${act(SH2)}"/><path d="${flame(6, 15, 8, 11)}" fill="${act(SH2)}"/>` +
    `<path d="M-14 -4L-9 1" stroke="${HI}" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".6"/>` +
    statusBar(-18, 21.5, 36, 4.5) +
    panel(-34, 28, 68, 6, 1.5) +
    panel(-29, 34, 58, 15, 1.5) +
    `<path d="M-10 49V42A10 6 0 0 1 10 42V49Z" fill="${SH2}" fill-opacity=".7" stroke="${LN}" stroke-width="1"/>`);

  // Water tap: supply from the right, chrome body, handle, spout and a drop.
  regI("water_tap", () =>
    stub("M4 0H15") +
    `<path d="M-6 0H-10Q-12 0 -12 2V7" fill="none" stroke="${LN}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M-6 0H-10Q-12 0 -12 2V7" fill="none" stroke="${MET}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M0 -4V-9" stroke="${STEM}" stroke-width="1.6"/>` +
    `<rect x="-5" y="-11" width="10" height="3" rx="1.5" fill="${act(SH)}" stroke="${LN}" stroke-width=".9"/>` +
    cylH(-6, -5, 13, 10, 3, MET) +
    drop(-12, 12, 2, act(COLD)));

  // Operating mode tile: soft key with the glyph of the current mode.
  regI("mode_tile", () =>
    panel(-19, -19, 37.5, 37.5, 6) +
    k.modeFace(-16, -16, 31.5, 31.5, 4.5) +
    `<rect x="-16" y="-16" width="31.5" height="31.5" rx="4.5" fill="none" stroke="${LN}" stroke-width=".8"/>` +
    k.modeGlyphs());
})();
