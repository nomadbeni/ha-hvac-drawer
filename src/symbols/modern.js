// Modern 2.5D layered HMI symbol style for all 92 built-in symbols.
// Pure static SVG markup using CSS custom properties only (no literal hex
// colours, no url() refs), keeping the exact sizes and ports of the base
// definitions so switching between "flat" and "modern" never shifts pipes.
(function () {
  const k = SYMBOL_KIT;
  const { fx, clamp, swOf, poly, at, vtxt, flame, act, paint, INK, LN, WH, K } = k;

  // Modern 2.5D palette tokens (defined on :host in render/styles.js).
  const HI = "var(--hd-m-hi)";
  const MID = "var(--hd-m-mid)";
  const LO = "var(--hd-m-lo)";
  const RIM = "var(--hd-m-rim)";
  const DK = "var(--hd-m-dark)";
  const DK2 = "var(--hd-m-dark2)";
  const HOT = "var(--hd-m-hot)";
  const WARM = "var(--hd-m-warm)";
  const AMB = "var(--hd-m-amber)";
  const COOL = "var(--hd-m-cool)";
  const CYAN = "var(--hd-m-cyan)";

  const regM = (type, fn) => registerSymbolStyle("modern", type, (p) => paint(fn(p || {})));

  // ---- 2.5D layered primitives ----

  // Beveled metallic rounded cabinet/box in local 0..w, 0..h.
  function mBox(w, h, rx, fill) {
    const s = swOf(w, h);
    const r = fx(rx == null ? Math.min(w, h) * 0.12 : rx);
    const base = fill || MID;
    const bandH = Math.max(2, h * 0.24);
    const botH = Math.max(2, h * 0.18);
    return (
      `<rect x="${fx(s / 2)}" y="${fx(s / 2)}" width="${fx(w - s)}" height="${fx(h - s)}" rx="${r}" fill="${base}" stroke="${LN}" stroke-width="${s}"/>` +
      `<rect x="${fx(s * 1.1)}" y="${fx(s * 1.1)}" width="${fx(Math.max(0, w - s * 2.2))}" height="${fx(bandH)}" rx="${fx(Math.max(1, r * 0.7))}" fill="${HI}" fill-opacity=".62"/>` +
      `<rect x="${fx(s * 1.1)}" y="${fx(h - botH - s * 1.1)}" width="${fx(Math.max(0, w - s * 2.2))}" height="${fx(botH)}" rx="${fx(Math.max(1, r * 0.6))}" fill="${LO}" fill-opacity=".48"/>` +
      `<rect x="${fx(s / 2)}" y="${fx(s / 2)}" width="${fx(w - s)}" height="${fx(h - s)}" rx="${r}" fill="none" stroke="${LN}" stroke-width="${s}"/>`
    );
  }

  // Beveled metallic circular housing with recessed dark interior.
  function mRing(cx, cy, r, s, dark) {
    const sw = s || 1.4;
    const ri = Math.max(1, r * 0.76);
    let out =
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${MID}" stroke="${LN}" stroke-width="${fx(sw)}"/>` +
      `<path d="M${fx(cx - r * 0.72)} ${fx(cy - r * 0.36)}A${fx(r * 0.82)} ${fx(r * 0.82)} 0 0 1 ${fx(cx + r * 0.72)} ${fx(cy - r * 0.36)}" fill="none" stroke="${HI}" stroke-width="${fx(Math.max(1.2, r * 0.14))}" stroke-linecap="round" stroke-opacity=".75"/>` +
      `<path d="M${fx(cx - r * 0.68)} ${fx(cy + r * 0.42)}A${fx(r * 0.8)} ${fx(r * 0.8)} 0 0 0 ${fx(cx + r * 0.68)} ${fx(cy + r * 0.42)}" fill="none" stroke="${LO}" stroke-width="${fx(Math.max(1.2, r * 0.12))}" stroke-linecap="round" stroke-opacity=".65"/>`;
    if (dark) {
      out +=
        `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(ri)}" fill="${DK}" stroke="${RIM}" stroke-width="${fx(sw * 0.7)}"/>` +
        `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(ri * 0.88)}" fill="${DK2}" fill-opacity=".55"/>`;
    }
    return out;
  }

  // Horizontal flanged pipe collar at x (dir: -1 left, +1 right), centred at cy.
  function flangeH(x, cy, dir, pipeH, len) {
    const h = pipeH || 8;
    const L = len || 6;
    const fw = Math.max(2.4, L * 0.42);
    const fh = h + 4;
    const x0 = dir < 0 ? x : x - L;
    const fx0 = dir < 0 ? x + 0.6 : x - fw - 0.6;
    return (
      `<rect x="${fx(x0)}" y="${fx(cy - h / 2)}" width="${fx(L)}" height="${fx(h)}" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="${fx(x0 + 0.5)}" y="${fx(cy - h / 2 + 0.8)}" width="${fx(Math.max(0, L - 1))}" height="${fx(h * 0.32)}" fill="${HI}" fill-opacity=".7"/>` +
      `<rect x="${fx(fx0)}" y="${fx(cy - fh / 2)}" width="${fx(fw)}" height="${fx(fh)}" rx="1" fill="${HI}" stroke="${LN}" stroke-width="1"/>`
    );
  }

  // Vertical flanged pipe collar at y (dir: -1 top, +1 bottom), centred at cx.
  function flangeV(cx, y, dir, pipeW, len) {
    const w = pipeW || 8;
    const L = len || 6;
    const fh = Math.max(2.4, L * 0.42);
    const fw = w + 4;
    const y0 = dir < 0 ? y : y - L;
    const fy0 = dir < 0 ? y + 0.6 : y - fh - 0.6;
    return (
      `<rect x="${fx(cx - w / 2)}" y="${fx(y0)}" width="${fx(w)}" height="${fx(L)}" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="${fx(cx - w / 2 + 0.8)}" y="${fx(y0 + 0.5)}" width="${fx(w * 0.32)}" height="${fx(Math.max(0, L - 1))}" fill="${HI}" fill-opacity=".7"/>` +
      `<rect x="${fx(cx - fw / 2)}" y="${fx(fy0)}" width="${fx(fw)}" height="${fx(fh)}" rx="1" fill="${HI}" stroke="${LN}" stroke-width="1"/>`
    );
  }

  // Curved 6-blade impeller centred at (0, 0) for spinning inside a dark chamber.
  function impeller(r, c, blades) {
    const n = blades || 6;
    let out = "";
    for (let i = 0; i < n; i++) {
      const deg = (i * 360) / n;
      out += `<path d="M0 ${fx(-r * 0.24)}Q${fx(r * 0.46)} ${fx(-r * 0.32)} ${fx(r * 0.78)} ${fx(-r * 0.72)}Q${fx(r * 0.88)} ${fx(-r * 0.3)} ${fx(r * 0.28)} ${fx(-r * 0.08)}Z" transform="rotate(${fx(deg)})" fill="${c}" fill-opacity=".92" stroke="${LN}" stroke-width=".6" stroke-linejoin="round"/>`;
    }
    return out;
  }

  // Glowing active status LED pill bar.
  function ledBar(x, y, w, h, c) {
    const r = fx(h / 2);
    return (
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${r}" fill="${DK}" stroke="${LN}" stroke-width=".8"/>` +
      `<rect x="${fx(x + 1)}" y="${fx(y + 0.9)}" width="${fx(Math.max(1, w - 2))}" height="${fx(Math.max(1, h - 1.8))}" rx="${fx(r * 0.8)}" fill="${c}" fill-opacity=".35"/>` +
      `<rect x="${fx(x + 1.4)}" y="${fx(y + 1.2)}" width="${fx(Math.max(1, w - 2.8))}" height="${fx(Math.max(0.8, h - 2.4))}" rx="${fx(r * 0.7)}" fill="${c}"/>`
    );
  }

  // Recessed modern fan grille with spinning blades and glowing outer ring.
  function mFanGrille(cx, cy, r, c, s) {
    const sw = s || 1.3;
    return (
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="${DK}" stroke="${LN}" stroke-width="${fx(sw)}"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.91)}" fill="none" stroke="${c}" stroke-width="${fx(Math.max(1.2, r * 0.14))}" stroke-opacity=".28"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.86)}" fill="none" stroke="${c}" stroke-width="${fx(Math.max(0.8, sw * 0.75))}"/>` +
      at(cx, cy, '<g class="hd-spin">' + impeller(r * 0.82, c, 6) + "</g>") +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.54)}" fill="none" stroke="${HI}" stroke-width=".55" stroke-opacity=".32"/>` +
      `<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.27)}" fill="${MID}" stroke="${LN}" stroke-width="${fx(sw * 0.8)}"/>` +
      `<circle cx="${fx(cx - r * 0.06)}" cy="${fx(cy - r * 0.06)}" r="${fx(r * 0.11)}" fill="${HI}" fill-opacity=".65"/>`
    );
  }

  // Modern rounded motorized valve actuator head centred on cx, spanning y0..y0+ah.
  function mActuator(cx, y0, aw, ah, c) {
    const x0 = cx - aw / 2;
    return (
      `<rect x="${fx(cx - 2)}" y="${fx(y0 + ah - 1)}" width="4" height="7" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      at(x0, y0, mBox(aw, ah, Math.min(4, ah * 0.28), MID)) +
      ledBar(x0 + aw * 0.16, y0 + ah * 0.24, aw * 0.68, Math.max(2.6, ah * 0.2), c) +
      `<rect x="${fx(x0 + aw * 0.16)}" y="${fx(y0 + ah * 0.6)}" width="${fx(aw * 0.68)}" height="${fx(Math.max(2.2, ah * 0.18))}" rx="1.2" fill="${DK}" stroke="${LN}" stroke-width=".7"/>` +
      `<rect x="${fx(x0 + aw * 0.18)}" y="${fx(y0 + ah * 0.62)}" width="${fx(aw * 0.42)}" height="${fx(Math.max(1.4, ah * 0.14))}" rx=".8" fill="${c}"/>`
    );
  }

  // Modern vertical insulated storage tank with cutaway thermal core.
  function mTankShell(x, y, w, h, mode, c) {
    const r = Math.min(w * 0.36, 14);
    const ix = x + w * 0.16;
    const iy = y + h * 0.12;
    const iw = w * 0.68;
    const ih = h * 0.76;
    const ir = Math.min(iw * 0.32, 8);
    let core = "";
    if (mode === "strat") {
      // Smooth multi-band thermal stratification inside cutaway window.
      core =
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih)}" rx="${fx(ir)}" fill="${COOL}"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih * 0.74)}" rx="${fx(ir)}" fill="${AMB}"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih * 0.54)}" rx="${fx(ir)}" fill="${WARM}"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih * 0.3)}" rx="${fx(ir)}" fill="${HOT}"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih)}" rx="${fx(ir)}" fill="${c}" fill-opacity=".28"/>`;
    } else if (mode === "chilled") {
      core =
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih)}" rx="${fx(ir)}" fill="${COOL}"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih * 0.48)}" rx="${fx(ir)}" fill="${CYAN}" fill-opacity=".75"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih)}" rx="${fx(ir)}" fill="${c}" fill-opacity=".28"/>`;
    } else {
      core =
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih)}" rx="${fx(ir)}" fill="${c}"/>` +
        `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih * 0.35)}" rx="${fx(ir)}" fill="${HI}" fill-opacity=".22"/>`;
    }
    return (
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" fill="${MID}" stroke="${LN}" stroke-width="1.5"/>` +
      `<rect x="${fx(x + 2)}" y="${fx(y + 2)}" width="${fx(w * 0.28)}" height="${fx(h - 4)}" rx="${fx(r * 0.6)}" fill="${HI}" fill-opacity=".55"/>` +
      `<rect x="${fx(x + w * 0.72)}" y="${fx(y + 2)}" width="${fx(w * 0.25)}" height="${fx(h - 4)}" rx="${fx(r * 0.6)}" fill="${LO}" fill-opacity=".45"/>` +
      `<path d="M${fx(x + 2)} ${fx(y + r * 0.9)}H${fx(x + w - 2)}M${fx(x + 2)} ${fx(y + h - r * 0.9)}H${fx(x + w - 2)}" stroke="${RIM}" stroke-width=".9" stroke-opacity=".6"/>` +
      core +
      `<rect x="${fx(ix + 2)}" y="${fx(iy + 3)}" width="${fx(iw * 0.16)}" height="${fx(Math.max(4, ih - 6))}" rx="${fx(iw * 0.08)}" fill="${WH}" fill-opacity=".28"/>` +
      `<rect x="${fx(ix)}" y="${fx(iy)}" width="${fx(iw)}" height="${fx(ih)}" rx="${fx(ir)}" fill="none" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(r)}" fill="none" stroke="${LN}" stroke-width="1.5"/>`
    );
  }

  // ==========================================================================
  // SET 1: Hydraulic heating (21 symbols)
  // ==========================================================================

  regM("pump", () => {
    const c = act(K.green);
    return (
      flangeH(-20, 0, -1, 8, 6) +
      flangeH(20, 0, 1, 8, 6) +
      mRing(0, 0, 14.5, 1.4, true) +
      `<circle cx="0" cy="0" r="10.8" fill="none" stroke="${c}" stroke-width="2.2" stroke-opacity=".3"/>` +
      `<circle cx="0" cy="0" r="10.2" fill="none" stroke="${c}" stroke-width="1.1"/>` +
      `<g class="hd-spin">${impeller(9.4, c, 6)}</g>` +
      `<circle cx="0" cy="0" r="3.4" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      `<circle cx="-.8" cy="-.8" r="1.2" fill="${HI}" fill-opacity=".75"/>` +
      `<path d="M15 -2 L17.4 0 L15 2" fill="none" stroke="${LN}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  regM("valve_2way", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 9, 7) +
      flangeH(20, 0, 1, 9, 7) +
      `<circle cx="0" cy="0" r="9.5" fill="${MID}" stroke="${LN}" stroke-width="1.3"/>` +
      `<path d="M-7 -4 A7.5 7.5 0 0 1 7 -4" fill="none" stroke="${HI}" stroke-width="1.8" stroke-linecap="round" stroke-opacity=".7"/>` +
      `<rect x="-14" y="-2.8" width="28" height="5.6" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width=".9"/>` +
      `<rect x="-12.5" y="-1.4" width="25" height="2.8" rx="1.4" fill="${c}"/>` +
      `<circle cx="0" cy="0" r="3.2" fill="${MID}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("valve_2way_motor", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 8, 7) +
      flangeH(20, 0, 1, 8, 7) +
      `<circle cx="0" cy="0" r="8.2" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="-14" y="-2.2" width="28" height="4.4" rx="2" fill="${DK}" stroke="${LN}" stroke-width=".8"/>` +
      `<rect x="-12.5" y="-1.2" width="25" height="2.4" rx="1.2" fill="${c}"/>` +
      mActuator(0, -19.5, 22, 11, c)
    );
  });

  regM("valve_3way_mix", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 8, 7) +
      flangeH(20, 0, 1, 8, 7) +
      flangeV(0, 20, 1, 8, 8) +
      `<circle cx="0" cy="0" r="8" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<path d="M-13 0 H13 M0 0 V14" fill="none" stroke="${DK}" stroke-width="4.6" stroke-linecap="round"/>` +
      `<path d="M-12 0 H12 M0 0 V13" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>` +
      mActuator(0, -19.5, 22, 11, c)
    );
  });

  regM("valve_check", () => {
    const c = act(K.gray);
    return (
      flangeH(-20, 0, -1, 9, 7) +
      flangeH(20, 0, 1, 9, 7) +
      mRing(0, 0, 10, 1.3, true) +
      `<path d="M-5 -5.5 L5.5 0 L-5 5.5 Z" fill="${c}" stroke="${LN}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M5.8 -5.8 V5.8" stroke="${HI}" stroke-width="1.6" stroke-linecap="round"/>`
    );
  });

  regM("valve_bypass", () => {
    const c = act(K.gray);
    return (
      flangeH(-20, 0, -1, 8, 7) +
      flangeH(20, 0, 1, 8, 7) +
      `<circle cx="0" cy="0" r="8" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="-12" y="-1.8" width="24" height="3.6" rx="1.6" fill="${c}" stroke="${LN}" stroke-width=".8"/>` +
      `<rect x="-7" y="-18" width="14" height="11.5" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="M0 -6.8 V-8 L-4 -9.6 L4 -11.4 L-4 -13.2 L4 -15 L0 -16.4" fill="none" stroke="${HI}" stroke-width="1.3" stroke-linejoin="round"/>` +
      `<rect x="-8" y="-19.5" width="16" height="3" rx="1.2" fill="${MID}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("expansion_vessel", () => {
    const c = act(K.red);
    return (
      flangeV(0, 20, 1, 6, 7) +
      `<rect x="-12" y="-19" width="24" height="32" rx="11" fill="${c}" stroke="${LN}" stroke-width="1.4"/>` +
      `<rect x="-8.5" y="-15" width="4.5" height="24" rx="2.2" fill="${WH}" fill-opacity=".35"/>` +
      `<rect x="4.5" y="-15" width="4.5" height="24" rx="2.2" fill="${DK}" fill-opacity=".2"/>` +
      `<path d="M-11.5 -3 H11.5" stroke="${LN}" stroke-width="1.5"/>` +
      `<path d="M-11.5 -1.6 H11.5" stroke="${HI}" stroke-width=".8" stroke-opacity=".6"/>`
    );
  });

  regM("electric_heater", () => {
    const c = act(K.red);
    return (
      at(-16, -13, mBox(32, 26, 4, MID)) +
      `<rect x="-12.5" y="-9" width="25" height="18" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-10 0 H-7.5 L-5.2 -5.5 L-1.8 5.5 L1.8 -5.5 L5.2 5.5 L7.5 0 H10" fill="none" stroke="${c}" stroke-width="4.2" stroke-opacity=".28" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M-10 0 H-7.5 L-5.2 -5.5 L-1.8 5.5 L1.8 -5.5 L5.2 5.5 L7.5 0 H10" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  regM("pv_panel", () => {
    const A = [-10, -14], B = [18, -14], C = [10, 10], D = [-18, 10];
    return (
      `<path d="M0 10 V17 M-8 17 H8" stroke="${RIM}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="${poly([A, B, C, D])}" fill="${act(K.solar)}" stroke="${LN}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="${poly([A, [4, -14], [-4, 10], D])}" fill="${HI}" fill-opacity=".16"/>` +
      `<path d="M-3 -14 L-11 10 M4 -14 L-4 10 M11 -14 L3 10 M-14 -2 H14" stroke="${HI}" stroke-opacity=".6" stroke-width="1"/>` +
      `<path d="${poly([A, B, C, D])}" fill="none" stroke="${LN}" stroke-width="1.5" stroke-linejoin="round"/>`
    );
  });

  regM("radiator", () => {
    const c = act(K.orange);
    let ribs = "";
    for (let i = 0; i < 8; i++) {
      const x = -28 + i * 7.2;
      ribs +=
        `<rect x="${fx(x)}" y="-14" width="5.4" height="28" rx="2.4" fill="${MID}" stroke="${LN}" stroke-width="1.1"/>` +
        `<rect x="${fx(x + 1)}" y="-11.5" width="1.6" height="23" rx=".8" fill="${HI}" fill-opacity=".7"/>` +
        `<rect x="${fx(x + 3.1)}" y="-10" width="1.2" height="20" rx=".6" fill="${c}" fill-opacity=".85"/>`;
    }
    return (
      flangeH(-40, 0, -1, 7, 10) +
      flangeH(40, 0, 1, 7, 10) +
      `<rect x="-31" y="-11" width="62" height="22" rx="3" fill="${DK}" fill-opacity=".2"/>` +
      ribs
    );
  });

  regM("floor_heating", () => {
    const c = act(K.red);
    return (
      at(-32, -17, mBox(64, 34, 4, MID)) +
      `<rect x="-28" y="-13.5" width="56" height="27" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-40 -10 H22 V-3.3 H-22 V3.3 H22 V10 H-40" fill="none" stroke="${c}" stroke-width="4.4" stroke-opacity=".28" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M-40 -10 H22 V-3.3 H-22 V3.3 H22 V10 H-40" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    );
  });

  regM("thermostat", () => {
    const c = act(K.orange);
    return (
      at(-15, -16, mBox(30, 32, 6, MID)) +
      `<circle cx="0" cy="0" r="10.5" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
      `<circle cx="0" cy="0" r="8.6" fill="none" stroke="${c}" stroke-width="1.8" stroke-opacity=".35"/>` +
      `<circle cx="0" cy="0" r="8" fill="none" stroke="${c}" stroke-width="1"/>` +
      `<path d="${flame(0, 5.5, 8.5, 11.5)}" fill="${c}"/>` +
      `<path d="${flame(0, 5.5, 4, 6)}" fill="${WH}" fill-opacity=".5"/>`
    );
  });

  regM("temp_sensor", () => {
    const c = act(CYAN);
    return (
      flangeV(0, 16, 1, 5, 9) +
      mRing(0, -7, 11.5, 1.3, true) +
      `<circle cx="0" cy="-7" r="8.2" fill="none" stroke="${c}" stroke-width="1.4"/>` +
      vtxt("T", 0, -7, 10, true, false, HI)
    );
  });

  regM("pressure_sensor", () => {
    const r = 11.5;
    let ticks = "";
    for (let i = 0; i <= 4; i++) {
      const a = ((225 - i * 67.5) * Math.PI) / 180;
      ticks += `<path d="M${fx(Math.cos(a) * r * 0.56)} ${fx(-6 - Math.sin(a) * r * 0.56)}L${fx(Math.cos(a) * r * 0.76)} ${fx(-6 - Math.sin(a) * r * 0.76)}" stroke="${HI}" stroke-width="1"/>`;
    }
    return (
      flangeV(0, 16, 1, 5, 9) +
      mRing(0, -6, r, 1.3, true) +
      ticks +
      `<path d="M0 -6 L5.2 -11.6" stroke="${HOT}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<circle cx="0" cy="-6" r="1.8" fill="${HI}"/>` +
      vtxt("bar", 0, -0.5, 5, true, false, HI)
    );
  });

  regM("flow_switch", () => {
    const c = act(K.green);
    return (
      flangeV(0, 16, 1, 5, 9) +
      mRing(0, -7, 11.5, 1.3, true) +
      `<circle cx="0" cy="-7" r="8.2" fill="none" stroke="${c}" stroke-width="1.5"/>` +
      vtxt("FS", 0, -7, 8, true, false, HI)
    );
  });

  regM("controller", () => {
    const c = act(K.green);
    return (
      at(-17, -14, mBox(34, 28, 4, MID)) +
      `<rect x="-12.5" y="-9.5" width="25" height="12" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      vtxt("DDC", 0, -3.5, 6.5, true, true, CYAN) +
      ledBar(-12, 5.5, 11, 3.6, c) +
      `<circle cx="5" cy="7.3" r="1.5" fill="${DK}" stroke="${LN}" stroke-width=".7"/>` +
      `<circle cx="10" cy="7.3" r="1.5" fill="${DK}" stroke="${LN}" stroke-width=".7"/>`
    );
  });

  regM("boiler_gas", () => {
    const c = act(K.orange);
    return (
      flangeH(40, -20, 1, 8, 12) +
      flangeH(40, 20, 1, 8, 12) +
      flangeV(-14, 40, 1, 7, 8) +
      `<rect x="-8" y="-39" width="16" height="8" rx="1.5" fill="${MID}" stroke="${LN}" stroke-width="1.3"/>` +
      `<rect x="-6" y="-38" width="5" height="6" fill="${HI}" fill-opacity=".6"/>` +
      at(-28, -32, mBox(56, 66, 7, MID)) +
      `<rect x="-18" y="-17" width="36" height="26" rx="4.5" fill="${DK}" stroke="${LN}" stroke-width="1.4"/>` +
      `<rect x="-16" y="-15" width="32" height="22" rx="3.2" fill="${DK2}" fill-opacity=".6"/>` +
      `<circle cx="0" cy="-3" r="11" fill="${c}" fill-opacity=".2"/>` +
      `<path d="${flame(0, 6.5, 16, 20)}" fill="${c}"/>` +
      `<path d="${flame(0, 6.5, 7.5, 10)}" fill="${WH}" fill-opacity=".55"/>` +
      `<path d="M-26 14 H26" stroke="${RIM}" stroke-width="1" stroke-opacity=".55"/>` +
      ledBar(-18, 19, 36, 5.5, c)
    );
  });

  regM("heat_pump_monoblock", () => {
    const c = act(K.orange);
    return (
      `<rect x="-48" y="34" width="14" height="5" rx="1.5" fill="${RIM}" stroke="${LN}" stroke-width="1.1"/>` +
      `<rect x="34" y="34" width="14" height="5" rx="1.5" fill="${RIM}" stroke="${LN}" stroke-width="1.1"/>` +
      flangeH(60, -12, 1, 7, 10) +
      flangeH(60, 12, 1, 7, 10) +
      at(-58, -38, mBox(108, 73, 6, MID)) +
      mFanGrille(-18, -1.5, 27, c, 1.5) +
      `<rect x="17" y="-29" width="26" height="55" rx="3.5" fill="${HI}" fill-opacity=".38" stroke="${RIM}" stroke-width="1"/>` +
      `<rect x="21" y="-23" width="14" height="5" rx="1.5" fill="${RIM}" fill-opacity=".5"/>` +
      ledBar(37, -23, 3.6, 22, c) +
      [4, 9, 14, 19].map((y) => `<path d="M21 ${y} H39" stroke="${RIM}" stroke-width="1.8" stroke-linecap="round"/>`).join("")
    );
  });

  regM("dhw_tank", () => {
    const c = act(K.dhw);
    return (
      flangeV(0, -60, -1, 8, 9) +
      flangeV(-12, 60, 1, 8, 9) +
      flangeH(-40, -4, -1, 7, 14) +
      flangeH(-40, 20, -1, 7, 14) +
      mTankShell(-26, -54, 52, 108, "strat", c) +
      ledBar(-15, -49, 30, 5.5, c) +
      `<path d="M-26 -4 H-14 L14 1.5 L-14 7 L14 12.5 L-14 18 L14 23 H-26" fill="none" stroke="${DK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M-26 -4 H-14 L14 1.5 L-14 7 L14 12.5 L-14 18 L14 23 H-26" fill="none" stroke="${HI}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M-12 31 H10 C13 31 13 35.5 10 35.5 H-12" fill="none" stroke="${c}" stroke-width="4.5" stroke-opacity=".35" stroke-linecap="round"/>` +
      `<path d="M-12 31 H10 C13 31 13 35.5 10 35.5 H-12" fill="none" stroke="${WARM}" stroke-width="2" stroke-linecap="round"/>`
    );
  });

  regM("buffer_tank", () => {
    const c = act(K.tank);
    return (
      flangeH(-40, -30, -1, 8, 14) +
      flangeH(-40, 30, -1, 8, 14) +
      flangeH(40, -30, 1, 8, 14) +
      flangeH(40, 30, 1, 8, 14) +
      mTankShell(-26, -54, 52, 108, "strat", c) +
      ledBar(-15, -49, 30, 5.5, c)
    );
  });

  const manifoldSame = (m) => {
    const branch = (x, y, c) =>
      `<rect x="${fx(x - 4)}" y="${m.top}" width="8" height="${y - m.top}" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="${fx(x - 3)}" y="${m.top}" width="2" height="${y - m.top}" fill="${HI}" fill-opacity=".7"/>` +
      `<rect x="${fx(x - 0.6)}" y="${m.top}" width="2.6" height="${y - m.top}" fill="${c}"/>` +
      `<rect x="${fx(x - 6)}" y="${m.top + 0.6}" width="12" height="4" rx="1" fill="${HI}" stroke="${LN}" stroke-width="1"/>`;
    const px = m.right ? m.half : -m.half;
    const bar = (y, [x0, x1], c) => {
      const a = m.right ? x0 : x0 + 4;
      const w = x1 - x0 - 4;
      return (
        flangeH(px, y, m.right ? 1 : -1, 9, 7) +
        `<rect x="${fx(a)}" y="${y - 6}" width="${fx(w)}" height="12" rx="4.5" fill="${MID}" stroke="${LN}" stroke-width="1.3"/>` +
        `<rect x="${fx(a + 2)}" y="${fx(y - 4.4)}" width="${fx(w - 4)}" height="3" rx="1.5" fill="${HI}" fill-opacity=".7"/>` +
        `<rect x="${fx(a + 3)}" y="${fx(y + 0.6)}" width="${fx(w - 6)}" height="3" rx="1.5" fill="${c}"/>`
      );
    };
    return (
      m.flow.map((x) => branch(x, m.ySupply, HOT)).join("") + bar(m.ySupply, m.supply, act(HOT)) +
      m.back.map((x) => branch(x, m.yReturn, COOL)).join("") + bar(m.yReturn, m.ret, COOL) +
      m.mid.map((x, i) => `<circle cx="${fx(x)}" cy="-28" r="7" fill="${DK}" stroke="${LN}" stroke-width=".8"/>` + vtxt(String(i + 1), x, -28, 9, true, false, HI)).join("")
    );
  };

  regM("manifold", (params) => {
    if (manifoldSameSide(params)) return manifoldSame(manifoldRow(params));
    const n = manifoldCircuits(params);
    const xs = [];
    for (let i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * 12);
    const right = xs[n - 1] + 9;
    const w = right + 56;
    let out = flangeH(-60, -10, -1, 8, 6) + flangeH(-60, 10, -1, 8, 6);
    for (let i = 0; i < n; i++) {
      out += flangeV(xs[i], -40, -1, 4.5, 25) + flangeV(xs[i], 40, 1, 4.5, 25);
    }
    const bar = (y, col) =>
      `<rect x="-56" y="${y}" width="${fx(w)}" height="10" rx="4.5" fill="${MID}" stroke="${LN}" stroke-width="1.3"/>` +
      `<rect x="-54" y="${fx(y + 1.4)}" width="${fx(w - 4)}" height="2.6" rx="1.3" fill="${HI}" fill-opacity=".7"/>` +
      `<rect x="-52" y="${fx(y + 5.6)}" width="${fx(w - 8)}" height="2" rx="1" fill="${col}" fill-opacity=".85"/>`;
    out += bar(-15, act(HOT)) + bar(5, COOL);
    for (let i = 0; i < n; i++) {
      out +=
        `<circle cx="${fx(xs[i])}" cy="-26" r="4.2" fill="${DK}" stroke="${LN}" stroke-width=".8"/>` +
        vtxt(String(i + 1), xs[i], -26, 6, true, false, HI);
    }
    return out;
  });

  // ==========================================================================
  // SET 2: Air handling, cooling, heat exchangers, fittings, meters (37 symbols)
  // ==========================================================================

  regM("fan", () => {
    const c = act(K.green);
    return (
      flangeH(-30, 0, -1, 14, 7) +
      flangeH(30, 0, 1, 14, 7) +
      mRing(0, 0, 23, 1.6, true) +
      `<circle cx="0" cy="0" r="16.5" fill="none" stroke="${c}" stroke-width="2.6" stroke-opacity=".28"/>` +
      `<circle cx="0" cy="0" r="15.8" fill="none" stroke="${c}" stroke-width="1.2"/>` +
      `<g class="hd-spin">${impeller(14.5, c, 6)}</g>` +
      `<circle cx="0" cy="0" r="5" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<path d="M23.5 -3 L27 0 L23.5 3" fill="none" stroke="${LN}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  regM("fan_axial", () => {
    const c = act(K.green);
    return (
      flangeH(-30, 0, -1, 16, 6) +
      flangeH(30, 0, 1, 16, 6) +
      mFanGrille(0, 0, 24, c, 1.6)
    );
  });

  regM("damper", () => {
    const c = act(K.teal);
    let blades = "";
    for (const y of [-22, 0, 22]) {
      blades +=
        `<path d="M-7 ${fx(y - 9)}L7 ${fx(y + 9)}" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/>` +
        `<path d="M-7 ${fx(y - 9)}L7 ${fx(y + 9)}" stroke="${HI}" stroke-width="1" stroke-linecap="round" stroke-opacity=".55"/>` +
        `<circle cx="0" cy="${y}" r="2.6" fill="${MID}" stroke="${LN}" stroke-width="1"/>`;
    }
    return (
      at(-15, -40, mBox(30, 80, 3, MID)) +
      `<rect x="-10.5" y="-35" width="21" height="70" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      blades
    );
  });

  regM("filter", () => {
    let z = "";
    for (let i = 0; i <= 8; i++) z += (i ? "L" : "M") + fx(i % 2 ? 7 : -7) + " " + fx(-33 + (66 * i) / 8);
    return (
      at(-15, -40, mBox(30, 80, 3, MID)) +
      `<rect x="-10.5" y="-35" width="21" height="70" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="${z}" fill="none" stroke="${HI}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`
    );
  });

  const mCoil = (c, plus) =>
    at(-20, -40, mBox(40, 80, 3, MID)) +
    `<rect x="-15" y="-35" width="30" height="70" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    `<path d="${poly([[-14, 34], [-14, -34], [14, -34]])}" fill="${c}" fill-opacity=".82"/>` +
    `<path d="M-14 34 L14 -34" stroke="${HI}" stroke-width="1.4"/>` +
    `<circle cx="8" cy="22" r="6" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
    `<path d="M5 22 H11${plus ? " M8 19 V25" : ""}" stroke="${LN}" stroke-width="1.6" stroke-linecap="round"/>`;

  regM("heating_coil", () => mCoil(act(K.red), true));
  regM("cooling_coil", () => mCoil(act(K.blue), false));

  regM("heat_recovery_plate", () =>
    at(-40, -40, mBox(80, 80, 4, MID)) +
    `<rect x="-34" y="-34" width="68" height="68" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
    `<path d="${poly([[0, -30], [30, 0], [0, 30], [-30, 0]])}" fill="${MID}" fill-opacity=".22" stroke="${HI}" stroke-width="1.2"/>` +
    `<path d="M-32 -32 L32 32" stroke="${WARM}" stroke-width="2.2" stroke-opacity=".85"/>` +
    `<path d="M32 -32 L-32 32" stroke="${CYAN}" stroke-width="2.2" stroke-opacity=".85"/>` +
    `<circle cx="0" cy="0" r="6" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>`
  );

  regM("heat_recovery_wheel", () => {
    const c = act(K.teal);
    return (
      at(-20, -40, mBox(40, 80, 3, MID)) +
      `<rect x="-15" y="-35" width="30" height="70" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<ellipse cx="0" cy="0" rx="12" ry="31" fill="${c}" fill-opacity=".75" stroke="${LN}" stroke-width="1.2"/>` +
      `<ellipse cx="0" cy="0" rx="7" ry="20" fill="none" stroke="${HI}" stroke-width="1" stroke-opacity=".5"/>` +
      `<path d="M0 -31 V31 M-11 0 H11" stroke="${LN}" stroke-width="1.1"/>` +
      `<circle cx="0" cy="0" r="3" fill="${MID}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("runaround_coil", () => {
    const c = act(K.teal);
    let z = "M-13 40 V-30 H12";
    for (let i = 1; i < 6; i++) z += `V${fx(-30 + i * 11)}H${i % 2 ? -6 : 12}`;
    z += "V40";
    return (
      at(-20, -40, mBox(40, 72, 3, MID)) +
      `<rect x="-15" y="-35" width="30" height="62" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="${z}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
    );
  });

  regM("runaround_system", () => {
    const c = act(K.teal);
    return (
      `<path d="M-12 -18 V18 M12 -18 V18" stroke="${c}" stroke-width="3"/>` +
      at(-20, -70, mBox(40, 52, 3, MID)) +
      `<rect x="-15" y="-65" width="30" height="42" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-11 -22 V-59 H11 V-49 H-6 V-39 H11 V-22" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>` +
      at(-20, 18, mBox(40, 52, 3, MID)) +
      `<rect x="-15" y="23" width="30" height="42" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-11 22 V59 H11 V49 H-6 V39 H11 V22" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>` +
      mRing(12, 0, 8, 1.1, true) +
      `<circle cx="12" cy="0" r="4.5" fill="${c}"/>`
    );
  });

  regM("humidifier", () =>
    at(-20, -40, mBox(40, 80, 3, MID)) +
    `<rect x="-15" y="-35" width="30" height="70" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    `<rect x="-14" y="20" width="28" height="14" rx="1.5" fill="${CYAN}" fill-opacity=".8"/>` +
    `<path d="M-7 -30 V12" stroke="${HI}" stroke-width="2.2" stroke-linecap="round"/>` +
    [-20, -8, 4].map((y) => `<circle cx="2" cy="${y}" r="2.2" fill="${CYAN}"/><circle cx="9" cy="${y + 4}" r="1.6" fill="${HI}" fill-opacity=".8"/>`).join("")
  );

  regM("silencer", () =>
    at(-20, -40, mBox(40, 80, 3, MID)) +
    `<rect x="-15" y="-35" width="30" height="70" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    [-10, 0, 10].map((x) => `<rect x="${fx(x - 3)}" y="-30" width="6" height="60" rx="2.5" fill="${MID}" stroke="${LN}" stroke-width="1"/><rect x="${fx(x - 1.5)}" y="-27" width="1.6" height="54" rx=".8" fill="${HI}" fill-opacity=".6"/>`).join("")
  );

  regM("vav_box", () => {
    const c = act(K.teal);
    return (
      at(-30, -20, mBox(60, 40, 4, MID)) +
      `<rect x="-24" y="-14" width="48" height="28" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-12 10 L12 -10" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M-12 10 L12 -10" stroke="${HI}" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".5"/>` +
      `<circle cx="0" cy="0" r="4" fill="${MID}" stroke="${LN}" stroke-width="1.1"/>`
    );
  });

  regM("air_diffuser", () => {
    const c = act(CYAN);
    return (
      flangeV(0, -15, -1, 12, 7) +
      `<path d="${poly([[-10, -8], [10, -8], [18, 2], [-18, 2]])}" fill="${MID}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M-14 0 H14" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M-8 5 L-14 13 M0 5 V14 M8 5 L14 13" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`
    );
  });

  regM("ac_indoor", () => {
    const c = act(CYAN);
    return (
      at(-40, -15, mBox(80, 30, 7, MID)) +
      `<rect x="-33" y="2" width="66" height="6.5" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="-30" y="4.2" width="60" height="2.2" rx="1" fill="${c}"/>` +
      ledBar(16, -9, 15, 3.6, c)
    );
  });

  regM("ac_outdoor", () => {
    const c = act(CYAN);
    return (
      `<rect x="-34" y="25" width="11" height="4.5" rx="1.2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="23" y="25" width="11" height="4.5" rx="1.2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>` +
      at(-39, -29, mBox(78, 55, 5, MID)) +
      mFanGrille(-11, -1.5, 20, c, 1.3) +
      `<rect x="15" y="-22" width="18" height="41" rx="2.5" fill="${HI}" fill-opacity=".35" stroke="${RIM}" stroke-width=".9"/>` +
      ledBar(27, -18, 3, 15, c) +
      [3, 8, 13].map((y) => `<path d="M18 ${y} H30" stroke="${RIM}" stroke-width="1.5" stroke-linecap="round"/>`).join("")
    );
  });

  regM("chiller", () => {
    const c = act(K.blue);
    return (
      `<rect x="-50" y="24" width="12" height="5" rx="1.2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="38" y="24" width="12" height="5" rx="1.2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>` +
      flangeH(60, -12, 1, 7, 8) +
      flangeH(60, 12, 1, 7, 8) +
      at(-58, -29, mBox(110, 54, 5, MID)) +
      mFanGrille(-36, -2, 17, c, 1.3) +
      mFanGrille(0, -2, 17, c, 1.3) +
      `<rect x="22" y="-22" width="24" height="40" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="M34 -12 V8 M25 -7 L43 3 M43 -7 L25 3" stroke="${CYAN}" stroke-width="1.8" stroke-linecap="round"/>` +
      ledBar(26, 11, 16, 3.2, c)
    );
  });

  regM("heat_pump_indoor", () => {
    const c = act(K.green);
    return (
      flangeV(-12.5, 40, 1, 5, 7) +
      flangeV(0, 40, 1, 5, 7) +
      flangeV(12.5, 40, 1, 5, 7) +
      at(-24, -39, mBox(48, 73, 6, MID)) +
      `<rect x="-16" y="-31" width="32" height="11" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      ledBar(-14, -28.2, 28, 5.4, c) +
      `<rect x="-16" y="-14" width="32" height="38" rx="3" fill="${DK}" fill-opacity=".16" stroke="${RIM}" stroke-width=".9"/>` +
      `<path d="M-6 17 V-7 M-10 -3 L-6 -8 L-2 -3" fill="none" stroke="${HOT}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M6 -7 V17 M2 13 L6 18 L10 13" fill="none" stroke="${COOL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  regM("plate_heat_exchanger", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, -25, -1, 6, 6) +
      flangeH(-20, 25, -1, 6, 6) +
      flangeH(20, -25, 1, 6, 6) +
      flangeH(20, 25, 1, 6, 6) +
      at(-15, -34, mBox(30, 68, 3, MID)) +
      [-8, -3, 2, 7].map((x) => `<path d="M${x} -29 V29" stroke="${RIM}" stroke-width="1.4"/>`).join("") +
      `<rect x="-13" y="-31" width="11" height="10" rx="2" fill="${HOT}" fill-opacity=".85"/>` +
      `<rect x="2" y="21" width="11" height="10" rx="2" fill="${COOL}" fill-opacity=".85"/>` +
      ledBar(-11, -3, 22, 6, c)
    );
  });

  regM("solar_collector", () => {
    const A = [-22, -24], B = [38, -24], C = [22, 24], D = [-38, 24];
    return (
      `<path d="${poly([A, B, C, D])}" fill="${K.solar}" stroke="${LN}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="${poly([A, [6, -24], [-10, 24], D])}" fill="${HI}" fill-opacity=".16"/>` +
      [-14, -2, 10, 22].map((x) => `<path d="M${x} -23 L${x - 15} 23" stroke="${HI}" stroke-opacity=".55" stroke-width="1.2"/>`).join("") +
      `<path d="M-30 0 H30" stroke="${HI}" stroke-opacity=".45" stroke-width="1"/>` +
      `<path d="${poly([A, B, C, D])}" fill="none" stroke="${LN}" stroke-width="1.6" stroke-linejoin="round"/>`
    );
  });

  regM("cooling_tower", () => {
    const c = act(CYAN);
    return (
      `<path d="M-26 32 Q-14 2 -18 -24 H18 Q14 2 26 32 Z" fill="${MID}" stroke="${LN}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="M-20 26 Q-12 2 -14 -20 H-4 Q-6 2 -10 26 Z" fill="${HI}" fill-opacity=".45"/>` +
      `<rect x="-28" y="28" width="56" height="11" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="-25" y="30.5" width="50" height="6" rx="1.5" fill="${CYAN}" fill-opacity=".85"/>` +
      ledBar(-12, -18, 24, 5, c) +
      [-4, 4, 12].map((y) => `<path d="M-12 ${y} H12" stroke="${RIM}" stroke-width="1.3" stroke-dasharray="4 2.5"/>`).join("") +
      `<ellipse cx="0" cy="-29" rx="18" ry="5.5" fill="${DK}" stroke="${LN}" stroke-width="1.3"/>` +
      `<ellipse cx="0" cy="-29" rx="13" ry="3.2" fill="${c}"/>`
    );
  });

  regM("dry_cooler", () => {
    const c = act(K.blue);
    return (
      `<rect x="-52" y="20" width="12" height="4.5" rx="1.2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>` +
      `<rect x="40" y="20" width="12" height="4.5" rx="1.2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>` +
      at(-59, -24, mBox(118, 45, 5, MID)) +
      [-36, 0, 36].map((x) => mFanGrille(x, -1.5, 15.5, c, 1.2)).join("")
    );
  });

  regM("fan_coil", () => {
    const c = act(CYAN);
    return (
      at(-39, -19, mBox(78, 38, 5, MID)) +
      `<rect x="-32" y="-12" width="22" height="24" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="${poly([[-30, 10], [-30, -10], [-12, -10]])}" fill="${HOT}" fill-opacity=".85"/>` +
      `<path d="${poly([[-30, 10], [-12, -10], [-12, 10]])}" fill="${COOL}" fill-opacity=".85"/>` +
      mFanGrille(15, 0, 14, c, 1.2)
    );
  });

  regM("chilled_water_tank", () => {
    const c = act(K.chw);
    return (
      flangeH(-40, -30, -1, 8, 14) +
      flangeH(-40, 30, -1, 8, 14) +
      flangeH(40, -30, 1, 8, 14) +
      flangeH(40, 30, 1, 8, 14) +
      mTankShell(-26, -54, 52, 108, "chilled", c) +
      ledBar(-15, -49, 30, 5.5, c)
    );
  });

  regM("hydraulic_separator", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, -28, -1, 7, 10) +
      flangeH(-20, 28, -1, 7, 10) +
      flangeH(20, -28, 1, 7, 10) +
      flangeH(20, 28, 1, 7, 10) +
      mTankShell(-11, -48, 22, 96, "strat", c)
    );
  });

  regM("air_vent", () =>
    flangeV(0, 15, 1, 5, 7) +
    at(-7.5, -10, mBox(15, 19, 3, MID)) +
    `<rect x="-3.5" y="-14.5" width="7" height="5" rx="1.2" fill="${HI}" stroke="${LN}" stroke-width="1"/>`
  );

  regM("valve_3way", () => {
    const c = act(K.teal);
    return (
      flangeV(5.6, -20, -1, 7, 8) +
      flangeV(5.6, 20, 1, 7, 8) +
      flangeH(-20, 0, -1, 7, 12) +
      `<circle cx="5.6" cy="0" r="8.5" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<path d="M5.6 -13 V13 M-13 0 H5.6" fill="none" stroke="${DK}" stroke-width="4.4" stroke-linecap="round"/>` +
      `<path d="M5.6 -12 V12 M-12 0 H5.6" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`
    );
  });

  regM("valve_balancing", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 8, 7) +
      flangeH(20, 0, 1, 8, 7) +
      `<circle cx="0" cy="0" r="8.5" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="-12" y="-2" width="24" height="4" rx="1.8" fill="${DK}" stroke="${LN}" stroke-width=".8"/>` +
      `<rect x="-10.5" y="-1" width="21" height="2" rx="1" fill="${c}"/>` +
      `<path d="M-9 11 L9 -11 M4 -11 H9 V-6" fill="none" stroke="${LN}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  regM("valve_thermostatic", () => {
    const c = act(K.orange);
    return (
      flangeH(-15, 8.8, -1, 7, 6) +
      flangeH(15, 8.8, 1, 7, 6) +
      `<circle cx="0" cy="8.8" r="6.5" fill="${MID}" stroke="${LN}" stroke-width="1.1"/>` +
      `<rect x="-2" y="-4" width="4" height="7" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      at(-8.5, -19.5, mBox(17, 16, 3.5, MID)) +
      ledBar(-5.5, -16, 11, 3.2, c) +
      [-10, -7].map((y) => `<path d="M-5 ${y} H5" stroke="${RIM}" stroke-width="1.1"/>`).join("")
    );
  });

  regM("valve_safety", () => {
    const c = act(K.red);
    return (
      flangeV(-2.4, 20, 1, 7, 8) +
      flangeH(15, 4.8, 1, 7, 8) +
      `<circle cx="-2.4" cy="4.8" r="7" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="-8" y="-16" width="11.2" height="14" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="M-2.4 -3 L-5.5 -6 L0.7 -9 L-5.5 -12 L0.7 -14.5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<rect x="-9.5" y="-19" width="14.2" height="3.5" rx="1.4" fill="${c}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("strainer", () => {
    const c = act(K.gray);
    return (
      flangeH(-20, 0, -1, 8, 7) +
      flangeH(20, 0, 1, 8, 7) +
      `<path d="M-2 3 L7 15 L12 11 L3 -1 Z" fill="${MID}" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M1 3 L8 12" stroke="${c}" stroke-width="1.4" stroke-dasharray="2 1.5"/>` +
      `<path d="M5.5 16.5 L13.5 10.5" stroke="${LN}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="-14" y="-5" width="28" height="10" rx="3" fill="${MID}" stroke="${LN}" stroke-width="1.2"/>` +
      `<rect x="-12" y="-3.2" width="24" height="2.6" rx="1.2" fill="${HI}" fill-opacity=".65"/>`
    );
  });

  regM("heat_meter", () =>
    flangeH(-25, 7.9, -1, 6, 6) +
    flangeH(25, 7.9, 1, 6, 6) +
    at(-21, -17, mBox(42, 34, 4.5, MID)) +
    `<rect x="-16" y="-12" width="32" height="13" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    vtxt("kWh", 0, -5.5, 7, true, true, CYAN) +
    `<path d="M-12 8 H10 M6 5 L11 8 L6 11" fill="none" stroke="${LN}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`
  );

  regM("water_meter", () =>
    flangeH(-15, 4.2, -1, 6, 4) +
    flangeH(15, 4.2, 1, 6, 4) +
    mRing(0, 0, 13, 1.3, true) +
    vtxt("m³", 0, -2, 7.5, true, false, HI) +
    `<path d="M-7 5.5 H6 M3.5 3.5 L7 5.5 L3.5 7.5" fill="none" stroke="${CYAN}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`
  );

  regM("thermometer", () => {
    const r = 10.5;
    return (
      flangeV(0, 17, 1, 4.5, 8) +
      mRing(0, -5, r, 1.2, true) +
      `<path d="M0 -5 L4.5 -10" stroke="${HOT}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<circle cx="0" cy="-5" r="1.5" fill="${HI}"/>` +
      vtxt("°C", 0, 0.5, 5.2, true, false, HI)
    );
  });

  regM("motor", () => {
    const c = act(K.green);
    return (
      mRing(0, 0, 11.2, 1.2, true) +
      `<circle cx="0" cy="0" r="8" fill="none" stroke="${c}" stroke-width="1.6"/>` +
      vtxt("M", 0, 0, 10, true, false, HI)
    );
  });

  regM("dp_sensor", () =>
    `<path d="M-14 -7 H-23.6 V20 M14 -7 H23.6 V20" fill="none" stroke="${RIM}" stroke-width="2"/>` +
    at(-15, -19, mBox(30, 22, 4, MID)) +
    `<rect x="-11.5" y="-15.5" width="23" height="15" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
    vtxt("dP", 0, -8, 8.5, true, false, CYAN)
  );

  regM("service_switch", () => {
    const c = act(K.red);
    return (
      at(-11.5, -11.5, mBox(23, 23, 4.5, MID)) +
      `<rect x="-8.5" y="-8.5" width="17" height="17" rx="3" fill="${DK}" stroke="${c}" stroke-width="1.5"/>` +
      `<path d="M-6 3 H-2.5 L4.5 -3.5 M3 3 H6" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<circle cx="-2.5" cy="3" r="1.3" fill="${HI}"/>`
    );
  });

  // ==========================================================================
  // SET 3: Air-handling frame, fire damper, duct sensors, HVAC/utility (11 symbols)
  // ==========================================================================

  regM("ahu_frame", () =>
    `<rect x="-98.5" y="-43.5" width="197" height="87" rx="6" fill="${MID}" fill-opacity=".08" stroke="${RIM}" stroke-width="1.8" stroke-dasharray="9 5"/>` +
    `<path d="M-98.5 -32 V-43.5 H-87 M87 -43.5 H98.5 V-32 M-98.5 32 V43.5 H-87 M87 43.5 H98.5 V32" fill="none" stroke="${LN}" stroke-width="2.2" stroke-linecap="round"/>`
  );

  regM("fire_damper", () => {
    const c = act(K.teal);
    return (
      at(-15, -40, mBox(30, 80, 3, MID)) +
      `<rect x="-10.5" y="-35" width="21" height="58" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-7 -24 L7 -6 M-7 2 L7 20" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/>` +
      `<circle cx="0" cy="31" r="6.5" fill="${DK}" stroke="${HOT}" stroke-width="1.3"/>` +
      `<path d="${flame(0, 34.5, 6.2, 8.2)}" fill="${HOT}"/>`
    );
  });

  const mDuctSensor = (type, letter) =>
    regM(type, () => {
      const c = act(CYAN);
      return (
        flangeV(0, 17, 1, 4.5, 8) +
        mRing(0, -5, 10.8, 1.2, true) +
        `<circle cx="0" cy="-5" r="7.8" fill="none" stroke="${c}" stroke-width="1.4"/>` +
        vtxt(letter, 0, -5, 9, true, false, HI)
      );
    });
  mDuctSensor("duct_temp_sensor", "T");
  mDuctSensor("duct_humidity_sensor", "H");
  mDuctSensor("duct_pressure_sensor", "P");

  regM("compressor", () => {
    const c = act(K.green);
    return (
      flangeH(-20, 0, -1, 7, 5) +
      flangeV(0, -20, -1, 7, 5) +
      mRing(0, 0, 15, 1.4, true) +
      `<circle cx="0" cy="0" r="10.8" fill="none" stroke="${c}" stroke-width="2" stroke-opacity=".28"/>` +
      `<path d="M-6 -9 L10 -3 V3 L-6 9 Z" fill="${c}" stroke="${LN}" stroke-width="1.1" stroke-linejoin="round"/>` +
      `<circle cx="-1" cy="0" r="2.6" fill="${MID}" stroke="${LN}" stroke-width=".9"/>`
    );
  });

  regM("vrf_indoor", () => {
    const c = act(CYAN);
    return (
      flangeV(-10, 20, 1, 5, 5) +
      flangeV(10, 20, 1, 5, 5) +
      at(-29, -19, mBox(58, 35, 5, MID)) +
      `<rect x="-22" y="-14" width="44" height="3.2" rx="1.5" fill="${DK}"/>` +
      `<rect x="-22" y="7.8" width="44" height="3.2" rx="1.5" fill="${DK}"/>` +
      `<rect x="-25" y="-9" width="3.2" height="15" rx="1.5" fill="${DK}"/>` +
      `<rect x="21.8" y="-9" width="3.2" height="15" rx="1.5" fill="${DK}"/>` +
      `<circle cx="0" cy="-1.5" r="8.5" fill="${DK}" stroke="${c}" stroke-width="1.6"/>` +
      vtxt("VRF", 0, -1.5, 6.2, true, false, HI)
    );
  });

  regM("district_heating_station", () => {
    const c = act(K.red);
    return (
      flangeH(-50, -20, -1, 8, 10) +
      flangeH(-50, 20, -1, 8, 10) +
      flangeH(50, -20, 1, 8, 10) +
      flangeH(50, 20, 1, 8, 10) +
      at(-42, -38, mBox(84, 76, 6, MID)) +
      ledBar(-34, -31, 68, 6.5, c) +
      `<rect x="-15" y="-18" width="30" height="38" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
      [-8, -3, 2, 7].map((x) => `<path d="M${x} -14 V16" stroke="${HI}" stroke-width="1.2" stroke-opacity=".65"/>`).join("") +
      `<rect x="-13" y="-16" width="9" height="8" rx="1.5" fill="${HOT}"/>` +
      `<rect x="4" y="10" width="9" height="8" rx="1.5" fill="${COOL}"/>` +
      vtxt("DH", 0, 30, 9.5, true, true, INK)
    );
  });

  regM("water_softener", () => {
    const c = act(K.blue);
    return (
      flangeV(-10, -35, -1, 5, 7) +
      flangeV(10, -35, -1, 5, 7) +
      at(-14, -30, mBox(28, 10, 2.5, RIM)) +
      mTankShell(-18, -22, 36, 56, "chilled", c) +
      vtxt("Na", 0, 8, 12, true, false, HI)
    );
  });

  regM("gas_meter", () => {
    const c = act(K.yellow);
    return (
      flangeH(-20, 0, -1, 6, 4) +
      flangeH(20, 0, 1, 6, 4) +
      at(-17, -17, mBox(34, 34, 5, MID)) +
      ledBar(-13, -13, 26, 7, c) +
      vtxt("G", 0, -9.5, 5.8, true, false, DK) +
      `<rect x="-13" y="-2" width="26" height="14" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      vtxt("m³", 0, 5.5, 9, true, true, HI)
    );
  });

  regM("electricity_meter", () => {
    const c = act(K.yellow);
    return (
      mRing(0, 0, 16, 1.4, true) +
      `<circle cx="0" cy="0" r="11.5" fill="none" stroke="${c}" stroke-width="1.6" stroke-opacity=".4"/>` +
      `<path d="${poly([[2, -10.5], [-6.5, 1.5], [-0.5, 1.5], [-2.5, 10.5], [6.5, -1.5], [0.5, -1.5]])}" fill="${c}" stroke="${LN}" stroke-width=".9" stroke-linejoin="round"/>`
    );
  });

  // ==========================================================================
  // SET 4: Standard DIN / EN ISO 14617 / DIN 1946 / VDI 3814 (20 symbols)
  // ==========================================================================

  regM("valve_4way", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 8, 6) +
      flangeH(20, 0, 1, 8, 6) +
      flangeV(0, -20, -1, 8, 6) +
      flangeV(0, 20, 1, 8, 6) +
      mRing(0, 0, 12, 1.3, true) +
      `<path d="M-9 0 H9 M0 -9 V9" stroke="${c}" stroke-width="3" stroke-linecap="round"/>` +
      `<circle cx="0" cy="0" r="3.4" fill="${MID}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("valve_ball", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 8, 6) +
      flangeH(20, 0, 1, 8, 6) +
      mRing(0, 0, 11, 1.3, true) +
      `<circle cx="0" cy="0" r="6.2" fill="${c}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="M-5.5 0 H5.5" stroke="${DK}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="-2" cy="-2" r="1.4" fill="${HI}" fill-opacity=".65"/>`
    );
  });

  regM("valve_butterfly", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 0, -1, 10, 5) +
      flangeH(20, 0, 1, 10, 5) +
      at(-14, -15, mBox(28, 30, 4, MID)) +
      `<rect x="-10" y="-11" width="20" height="22" rx="2.5" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-7 -8 L7 8" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>` +
      `<circle cx="0" cy="0" r="3" fill="${HI}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("valve_solenoid", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 8, -1, 8, 6) +
      flangeH(20, 8, 1, 8, 6) +
      `<rect x="-2" y="-7" width="4" height="10" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      at(-10, -24, mBox(20, 18, 3, MID)) +
      ledBar(-7, -21, 14, 4, c) +
      `<path d="M-5 -10 L5 -15" stroke="${LN}" stroke-width="1.4" stroke-linecap="round"/>` +
      mRing(0, 8, 9.5, 1.2, true) +
      `<rect x="-6.5" y="6.2" width="13" height="3.6" rx="1.6" fill="${c}"/>`
    );
  });

  regM("valve_pressure_reducing", () => {
    const c = act(K.teal);
    return (
      flangeH(-20, 6, -1, 8, 6) +
      flangeH(20, 6, 1, 8, 6) +
      `<rect x="-2" y="-10" width="4" height="12" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-11 -9 A11 11 0 0 1 11 -9 Z" fill="${MID}" stroke="${LN}" stroke-width="1.3"/>` +
      `<path d="M-7 -12 A8 8 0 0 1 7 -12" fill="none" stroke="${HI}" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".75"/>` +
      `<path d="M11 -12 H16 V6" fill="none" stroke="${LN}" stroke-width="1" stroke-dasharray="2.5 1.8"/>` +
      mRing(0, 6, 9.5, 1.2, true) +
      `<rect x="-6.5" y="4.2" width="13" height="3.6" rx="1.6" fill="${c}"/>`
    );
  });

  regM("dirt_separator", () => {
    const c = act(K.gray);
    return (
      flangeH(-20, -10, -1, 7, 5) +
      flangeH(20, -10, 1, 7, 5) +
      flangeV(0, 35, 1, 6, 6) +
      at(-15, -31, mBox(30, 60, 10, MID)) +
      `<rect x="-10" y="-23" width="20" height="44" rx="5" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="M-8 -12 L8 2" stroke="${HI}" stroke-width="1.4" stroke-dasharray="2.5 2"/>` +
      `<path d="M-8 10 H8 L0 19 Z" fill="${c}" stroke="${LN}" stroke-width=".9"/>`
    );
  });

  regM("air_separator", () => {
    const c = act(CYAN);
    return (
      flangeH(-20, 10, -1, 7, 5) +
      flangeH(20, 10, 1, 7, 5) +
      flangeV(0, -35, -1, 6, 6) +
      at(-8, -30, mBox(16, 8, 2, RIM)) +
      at(-15, -23, mBox(30, 56, 10, MID)) +
      `<rect x="-10" y="-16" width="20" height="42" rx="5" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<circle cx="-3" cy="8" r="2.2" fill="${c}"/>` +
      `<circle cx="3.5" cy="-1" r="2.8" fill="${c}"/>` +
      `<circle cx="-1" cy="-9.5" r="3.2" fill="${c}"/>`
    );
  });

  regM("pump_double", () => {
    const c = act(K.green);
    const head = (cx) =>
      mRing(cx, 0, 12.5, 1.3, true) +
      `<circle cx="${cx}" cy="0" r="9.2" fill="none" stroke="${c}" stroke-width="1.4" stroke-opacity=".4"/>` +
      at(cx, 0, `<g class="hd-spin">${impeller(8, c, 6)}</g>`) +
      `<circle cx="${cx}" cy="0" r="2.8" fill="${MID}" stroke="${LN}" stroke-width=".9"/>`;
    return (
      flangeH(-30, 0, -1, 8, 5) +
      flangeH(30, 0, 1, 8, 5) +
      at(-26, -17, mBox(52, 34, 15, MID)) +
      head(-11.5) + head(11.5)
    );
  });

  regM("shell_tube_hx", () => {
    const c = act(WARM);
    return (
      flangeH(-45, -10, -1, 7, 6) +
      flangeH(-45, 10, -1, 7, 6) +
      flangeH(45, -10, 1, 7, 6) +
      flangeH(45, 10, 1, 7, 6) +
      at(-40, -21, mBox(80, 42, 18, MID)) +
      `<rect x="-32" y="-14" width="64" height="28" rx="11" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
      `<path d="M-30 -7 H18 C27 -7 27 7 18 7 H-30" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>` +
      `<path d="M-20 -14 V14 M20 -14 V14" stroke="${RIM}" stroke-width="1.4"/>`
    );
  });

  regM("boiler_solid", () => {
    const c = act(WARM);
    return (
      flangeV(20, -40, -1, 8, 6) +
      flangeV(-20, 40, 1, 8, 6) +
      at(-37, -36, mBox(74, 72, 6, MID)) +
      ledBar(-28, -30, 56, 5.5, c) +
      `<rect x="-26" y="-20" width="52" height="36" rx="4" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
      `<path d="${flame(0, 10, 22, 24)}" fill="${c}" stroke="${LN}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M-21 12 H21" stroke="${HI}" stroke-width="2" stroke-dasharray="5 3"/>` +
      `<rect x="-22" y="21" width="44" height="9" rx="2" fill="${RIM}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("damper_motor", () => {
    const c = act(K.teal);
    return (
      mActuator(0, -47, 24, 17, c) +
      at(-16, -28, mBox(32, 75, 3, MID)) +
      `<rect x="-11" y="-22" width="22" height="63" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-5 -16 L5 34" stroke="${c}" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="0" cy="9" r="3.4" fill="${HI}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("electric_duct_heater", () => {
    const c = act(HOT);
    return (
      at(-19, -39, mBox(38, 78, 3, MID)) +
      `<rect x="-14" y="-33" width="28" height="48" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="M-8 -28 L8 -20 L-8 -12 L8 -4 L-8 4 L8 11" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="${poly([[2, 18], [-6, 28], [0, 28], [-2, 36], [6, 26], [0, 26]])}" fill="${K.yellow}" stroke="${LN}" stroke-width=".9" stroke-linejoin="round"/>`
    );
  });

  regM("dehumidifier", () => {
    const c = act(COOL);
    return (
      flangeV(0, 40, 1, 6, 5) +
      at(-19, -39, mBox(38, 75, 3, MID)) +
      `<rect x="-14" y="-33" width="28" height="44" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      `<path d="${poly([[-12, 9], [-12, -31], [12, -31]])}" fill="${c}" fill-opacity=".85" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M0 14 C6 22 6 31 0 31 C-6 31 -6 22 0 14 Z" fill="${CYAN}" stroke="${LN}" stroke-width="1"/>`
    );
  });

  regM("droplet_eliminator", () => {
    const zig = (dx) => {
      let d = "";
      for (let i = 0; i <= 5; i++) d += (i ? "L" : "M") + fx(dx + (i % 2 ? 5.5 : 0)) + " " + fx(-31 + (62 * i) / 5);
      return `<path d="${d}" fill="none" stroke="${HI}" stroke-width="2" stroke-linejoin="round"/>`;
    };
    return (
      at(-17, -39, mBox(34, 78, 3, MID)) +
      `<rect x="-12" y="-33" width="24" height="66" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1.1"/>` +
      zig(-9) + zig(2)
    );
  });

  regM("mixing_box", () => {
    const c = act(K.teal);
    return (
      at(-34, -34, mBox(68, 68, 5, MID)) +
      `<rect x="-27" y="-27" width="54" height="54" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.2"/>` +
      `<path d="M-23 -14 L-15 16" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>` +
      `<circle cx="-19" cy="1" r="2.8" fill="${HI}" stroke="${LN}" stroke-width=".9"/>` +
      `<path d="M-14 -21 L16 -15" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>` +
      `<circle cx="1" cy="-18" r="2.8" fill="${HI}" stroke="${LN}" stroke-width=".9"/>` +
      `<path d="M-4 6 H20 M13 0 L20 6 L13 12" fill="none" stroke="${HI}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  });

  const mProbe = (type, label, h) =>
    regM(type, () => {
      const c = act(CYAN);
      const hh = h || 34;
      return (
        `<rect x="-2" y="${fx(12 - hh / 2)}" width="4" height="${fx(hh - 12)}" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
        mRing(0, 12 - hh / 2, 11.5, 1.3, true) +
        `<circle cx="0" cy="${fx(12 - hh / 2)}" r="8.2" fill="none" stroke="${c}" stroke-width="1.4" stroke-opacity=".55"/>` +
        vtxt(label, 0, 12 - hh / 2, label.length > 2 ? 6.6 : 9.2, true, false, HI)
      );
    });

  mProbe("co2_sensor", "CO₂", 34);
  mProbe("humidity_sensor", "%", 34);

  regM("level_sensor", () => {
    const c = act(CYAN);
    return (
      `<rect x="-2" y="-7" width="4" height="26" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M-5 10 H5 M-5 15 H5" stroke="${HI}" stroke-width="1.6" stroke-linecap="round"/>` +
      mRing(0, -7, 11.5, 1.3, true) +
      `<circle cx="0" cy="-7" r="8.2" fill="none" stroke="${c}" stroke-width="1.4" stroke-opacity=".55"/>` +
      vtxt("L", 0, -7, 9.2, true, false, HI)
    );
  });

  regM("flow_meter", () => {
    const c = act(CYAN);
    return (
      flangeH(-20, 0, -1, 7, 5) +
      flangeH(20, 0, 1, 7, 5) +
      `<rect x="-15" y="-3" width="30" height="6" fill="${MID}" stroke="${LN}" stroke-width="1"/>` +
      mRing(0, 0, 12.5, 1.3, true) +
      `<circle cx="0" cy="0" r="9" fill="none" stroke="${c}" stroke-width="1.5" stroke-opacity=".55"/>` +
      vtxt("F", 0, 0, 9.5, true, false, HI)
    );
  });

  regM("frost_thermostat", () => {
    const c = act(CYAN);
    return (
      `<path d="M0 9 V18" stroke="${LN}" stroke-width="2" stroke-dasharray="2.5 1.5"/>` +
      at(-14, -17, mBox(28, 26, 4, MID)) +
      `<rect x="-10" y="-13" width="20" height="18" rx="2" fill="${DK}" stroke="${LN}" stroke-width="1"/>` +
      `<path d="M0 -10 V2 M-6 -4 H6 M-4.2 -8.2 L4.2 0.2 M4.2 -8.2 L-4.2 0.2" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`
    );
  });

  // ==========================================================================
  // SET 5: domestic heating additions
  // ==========================================================================

  regM("fireplace_water", () => {
    const c = act(K.orange);
    return (
      flangeH(40, -10, 1, 7, 10) +
      flangeH(40, 10, 1, 7, 10) +
      `<rect x="-6" y="-48" width="12" height="10" fill="${MID}" stroke="${LN}" stroke-width="1.3"/>` +
      `<path d="M-16 -38H16L26 -14H-26Z" fill="${MID}" stroke="${LN}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<path d="M-14 -36H-2L-8 -16H-23Z" fill="${HI}" fill-opacity=".45"/>` +
      `<rect x="-34" y="-14" width="68" height="7" rx="2" fill="${HI}" stroke="${LN}" stroke-width="1.3"/>` +
      at(-28, -7, mBox(56, 44, 3, MID)) +
      `<rect x="-21" y="-2" width="42" height="30" rx="3" fill="${DK}" stroke="${LN}" stroke-width="1.3"/>` +
      `<circle cx="0" cy="16" r="12" fill="${c}" fill-opacity=".2"/>` +
      `<path d="${flame(0, 25, 20, 22)}" fill="${c}"/>` +
      `<path d="${flame(0, 25, 9, 11)}" fill="${WH}" fill-opacity=".55"/>` +
      `<rect x="-34" y="37" width="68" height="10" rx="2" fill="${HI}" stroke="${LN}" stroke-width="1.3"/>` +
      ledBar(-18, 41, 36, 3, c)
    );
  });

  regM("water_tap", () => {
    const c = act(K.blue);
    return (
      flangeH(15, 0, 1, 6, 6) +
      `<path d="M-6 0H-10Q-12 0 -12 2V7" fill="none" stroke="${LN}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M-6 0H-10Q-12 0 -12 2V7" fill="none" stroke="${MID}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M0 -4V-8.5" stroke="var(--hd-stub)" stroke-width="1.8"/>` +
      `<rect x="-5" y="-11" width="10" height="3" rx="1.5" fill="${HI}" stroke="${LN}" stroke-width=".9"/>` +
      at(-6, -5, mBox(13, 10, 3, MID)) +
      ledBar(-4, -1.5, 9, 3, c) +
      `<circle cx="-12" cy="11.5" r="1.8" fill="${CYAN}"/>`
    );
  });

  regM("mode_tile", () =>
    at(-20, -20, mBox(40, 40, 6, MID)) +
    k.modeFace(-16, -16, 32, 32, 4) +
    `<rect x="-16" y="-16" width="32" height="32" rx="4" fill="none" stroke="${DK}" stroke-width="1.6"/>` +
    `<rect x="-14.6" y="-14.6" width="29.2" height="9" rx="3" fill="${HI}" fill-opacity=".16"/>` +
    k.modeGlyphs()
  );
})();
