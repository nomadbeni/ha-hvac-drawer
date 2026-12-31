// Display export, part 2 (pure): turns a normalized card configuration and a target
// size into the published description (slots, taps) and the plan of the two
// background pictures (src/display/picture.js draws them). Contract: docs/DISPLAY.md.
// Anything that is left out, moved far or not readable is reported in `warnings`.

const DISPLAY_LIMITS = { min: 200, max: 1280, slots: 120, taps: 40, tap: 48, name: 60, slug: 24, png: 1048576, tint: 262144, drawings: 20 };
const DISPLAY_FONT = [14, 18, 24];
// Sizes of the live elements on the display, in picture pixels.
const DISPLAY_LINE = [18, 22, 30];
const DISPLAY_MARK = 13;
const DISPLAY_ARROW = 10;
const DISPLAY_LEAD = 18;
const DISPLAY_MARGIN = 14;
// Domains the display may toggle (docs/DISPLAY.md, taps); the integration refuses others.
const DISPLAY_TOGGLE_DOMAINS = ["switch", "input_boolean", "light", "fan", "valve", "cover", "climate", "water_heater", "humidifier"];
const DISPLAY_SELECT_DOMAINS = ["select", "input_select"];
const DISPLAY_NUMBER_DOMAINS = ["number", "input_number"];
const DISPLAY_LOOK_DOMAINS = ["switch", "input_boolean", "fan", "light", "binary_sensor", "valve", "cover", "climate", "water_heater"];

function displaySlug(name) {
  const s = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, DISPLAY_LIMITS.slug)
    .replace(/_+$/, "");
  return s || "hvac";
}

// ---- small geometry ----

function dspHit(a, b, g) {
  return a.x0 < b.x1 + g && a.x1 > b.x0 - g && a.y0 < b.y1 + g && a.y1 > b.y0 - g;
}

function dspOverlap(a, b) {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h : 0;
}

function dspGap(a, b) {
  return Math.hypot(Math.max(a.x0 - b.x1, b.x0 - a.x1, 0), Math.max(a.y0 - b.y1, b.y0 - a.y1, 0));
}

function dspAround(x, y, w, h) {
  return { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
}

function dspInside(b, W, H, m) {
  return b.x0 >= m && b.y0 >= m && b.x1 <= W - m && b.y1 <= H - m;
}

// Grid of boxes, so that a place is only compared with what lies near it.
// Every box may carry its own gap `g` (at most DSP_REACH).
const DSP_CELL = 32;
const DSP_REACH = 6;

class DspIndex {
  constructor(list) {
    this.cells = new Map();
    this.stamp = 0;
    this.seen = new Map();
    for (const o of list || []) this.add(o);
  }

  add(o) {
    const x1 = Math.floor(o.x1 / DSP_CELL);
    const y1 = Math.floor(o.y1 / DSP_CELL);
    for (let x = Math.floor(o.x0 / DSP_CELL); x <= x1; x++) {
      for (let y = Math.floor(o.y0 / DSP_CELL); y <= y1; y++) {
        const key = x * 4096 + y;
        const cell = this.cells.get(key);
        if (cell) cell.push(o);
        else this.cells.set(key, [o]);
      }
    }
  }

  // Whether fn answers true for a box within `reach` of b (fn may see a box twice).
  some(b, reach, fn) {
    const x1 = Math.floor((b.x1 + reach) / DSP_CELL);
    const y1 = Math.floor((b.y1 + reach) / DSP_CELL);
    for (let x = Math.floor((b.x0 - reach) / DSP_CELL); x <= x1; x++) {
      for (let y = Math.floor((b.y0 - reach) / DSP_CELL); y <= y1; y++) {
        const cell = this.cells.get(x * 4096 + y);
        if (cell) for (const o of cell) if (fn(o)) return true;
      }
    }
    return false;
  }

  hit(b) {
    return this.some(b, DSP_REACH, (o) => dspHit(b, o, o.g));
  }

  // Sum of fn over the boxes that overlap b, each box once.
  sum(b, fn) {
    let n = 0;
    const stamp = ++this.stamp;
    this.some(b, 0, (o) => {
      if (this.seen.get(o) === stamp) return false;
      this.seen.set(o, stamp);
      n += fn(o, dspOverlap(b, o));
      return false;
    });
    return n;
  }
}

// Boxes that cover a segment of the given width; a slanted one is cut into pieces.
function dspSegBoxes(a, b, w) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const n = Math.abs(dx) < 1 || Math.abs(dy) < 1 ? 1 : Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = [a[0] + (dx * i) / n, a[1] + (dy * i) / n];
    const q = [a[0] + (dx * (i + 1)) / n, a[1] + (dy * (i + 1)) / n];
    out.push({ x0: Math.min(p[0], q[0]) - w / 2, x1: Math.max(p[0], q[0]) + w / 2, y0: Math.min(p[1], q[1]) - w / 2, y1: Math.max(p[1], q[1]) + w / 2 });
  }
  return out;
}

// Distance of a point from the drawing area of a symbol, measured in its own (turned) frame.
function dspFromSymbol(s, q) {
  const rad = (-s.rotation * Math.PI) / 180;
  const dx = q[0] - s.x;
  const dy = q[1] - s.y;
  const size = symbolSize(s.type, s.params);
  const x = Math.abs(dx * Math.cos(rad) - dy * Math.sin(rad)) - (size[0] * s.scale) / 2;
  const y = Math.abs(dx * Math.sin(rad) + dy * Math.cos(rad)) - (size[1] * s.scale) / 2;
  return Math.hypot(Math.max(0, x), Math.max(0, y));
}

// Whether a point of the drawing lies on the line of a pipe.
function dspOnPipe(p, q) {
  for (let i = 1; i < p.points.length; i++) {
    const a = p.points[i - 1];
    const dx = p.points[i][0] - a[0];
    const dy = p.points[i][1] - a[1];
    const at = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    if (Math.hypot(a[0] + dx * at - q[0], a[1] + dy * at - q[1]) < 1.5) return true;
  }
  return false;
}

// Whether the look of a symbol can change (it has a state mark on the display).
function dspHasLook(e) {
  return e.state_rules.length > 0 || !!e.manual || !!e.alarm || (!!e.entity && e.type !== "mode_tile" && DISPLAY_LOOK_DOMAINS.indexOf(ruleDomain(e.entity)) >= 0);
}

function dspMeasure(text, px, bold) {
  let n = 0;
  for (const ch of String(text)) n += /[iljt.,:;|' ]/.test(ch) ? 0.3 : /[mwMW@%—]/.test(ch) ? 0.9 : 0.57;
  return n * px * (bold ? 1.06 : 1);
}

// ---- values ----

// Width to keep free for a value: today's text, with room for a second digit, a
// minus sign (temperatures) and every option the entity lists.
function dspReserve(slot, states, decimal, measure, size) {
  const px = DISPLAY_FONT[size];
  const obj = ruleState(states, slot.entity);
  const w = (s) => measure(displayWireText(s), px, false);
  let best = 0;
  if (isUnavailable(obj)) {
    const p = slot.precision === undefined ? 1 : slot.precision;
    const unit = typeof slot.suffix === "string" ? slot.suffix : (obj && obj.attributes && obj.attributes.unit_of_measurement) || "°C";
    best = w("-88" + (p ? decimal + "8".repeat(p) : "") + (unit ? " " + unit : ""));
  } else {
    const text = displayText(slot, obj, decimal);
    best = w(text);
    const num = /^(-?)(\d+)(.*)$/.exec(text);
    if (num) best = Math.max(best, w((num[1] || (/°/.test(num[3]) ? "-" : "")) + "8".repeat(Math.max(2, num[2].length)) + num[3].replace(/\d/g, "8")));
    else {
      best = Math.max(best, measure("nnnnnn", px, false));
      const options = !slot.attribute && obj.attributes && Array.isArray(obj.attributes.options) ? obj.attributes.options : [];
      for (const o of options.slice(0, 50)) best = Math.max(best, w(String(o)));
    }
  }
  // State marks stand in front of the text.
  return Math.ceil(best * 1.04) + 2 + (slot.rules ? DISPLAY_LEAD : 0);
}

function dspSlotRules(el) {
  return Array.isArray(el.state_rules) && el.state_rules.length ? { rules: safeClone(el.state_rules, 10) } : {};
}

function dspValueSlot(label, precisions) {
  const s = { k: "V", entity: label.entity };
  if (label.attribute) s.attribute = label.attribute;
  const hint = !label.attribute && precisions ? precisions[label.entity] : null;
  if (label.precision !== null && label.precision !== undefined) s.precision = label.precision;
  else if (Number.isInteger(hint) && hint >= 0 && hint <= 6) s.precision = hint;
  if (typeof label.suffix === "string") s.suffix = label.suffix;
  return Object.assign(s, dspSlotRules(label));
}

// ---- main ----

// Work limits of the search for free places, counted in places looked at. Beyond the
// first one only the simplest layout is made, beyond the second one only near places
// are tried. Counted, not timed: the same drawing always gives the same picture.
const DISPLAY_WORK = { simple: 600000, near: 900000 };

// cfg: normalizeConfig().config. opts: { width, height, decimal, states, precisions,
// measure(text, px, bold), maxSlots, tapKinds, fmt (the one that will be sent) }.
function displayCompile(cfg, opts) {
  const prev = useCustomSymbols(cfg.customDefs);
  try {
    const run = dspCompile(cfg, opts);
    for (;;) {
      const step = run.next();
      if (step.done) return step.value;
    }
  } finally {
    useCustomSymbols(prev);
  }
}

// The same in short slices: `pause` gives the page back its turn and answers false when
// the result is not wanted any more (then null is returned).
async function displayCompileSliced(cfg, opts, pause) {
  const run = dspCompile(cfg, opts);
  for (;;) {
    let step;
    const until = Date.now() + 20;
    const prev = useCustomSymbols(cfg.customDefs);
    try {
      do step = run.next();
      while (!step.done && Date.now() < until);
    } finally {
      useCustomSymbols(prev);
    }
    if (step.done) return step.value;
    if (!(await pause())) return null;
  }
}

// A generator: every `yield` is a place where the work may be interrupted.
function* dspCompile(cfg, opts) {
  const W = opts.width;
  const H = opts.height;
  const decimal = opts.decimal === "," ? "," : ".";
  const states = opts.states || {};
  const widths = new Map();
  const measure = (text, px, bold) => {
    const key = px + (bold ? "b" : "n") + text;
    let w = widths.get(key);
    if (w === undefined) widths.set(key, (w = (opts.measure || dspMeasure)(text, px, bold)));
    return w;
  };
  const maxSlots = Math.min(DISPLAY_LIMITS.slots, opts.maxSlots || DISPLAY_LIMITS.slots);
  const warnings = [];
  const warn = (code, ids, params) => {
    if (ids.length) warnings.push(Object.assign({ code, count: ids.length, ids: ids.slice(0, 20) }, params || {}));
  };

  // ---- content box and scale
  const known = cfg.symbols.filter((s) => symbolDef(s.type));
  warn("unknown_symbol", cfg.symbols.filter((s) => !symbolDef(s.type)).map((s) => s.id));
  const sbox = (s) => {
    const b = edBounds("symbol", s);
    return { x0: b.x1, y0: b.y1, x1: b.x2, y1: b.y2 };
  };
  const labelSample = (l) => (l.entity ? (l.prefix || "") + displayWireText(displayText(dspValueSlot(l, opts.precisions), ruleState(states, l.entity), decimal)) : (l.prefix || "") + (l.suffix || ""));
  const textBox = (el, text, isLabel) => {
    const w = measure(text, el.size, el.weight === "bold");
    const x0 = el.anchor === "start" ? el.x : el.anchor === "end" ? el.x - w : el.x - w / 2;
    const yc = isLabel ? el.y : el.y - el.size * 0.35;
    return { x0, x1: x0 + w, y0: yc - el.size * 0.6, y1: yc + el.size * 0.6 };
  };
  const words = [];
  for (const x of cfg.texts) if (x.text.trim()) words.push({ el: x, text: x.text.replace(/\s+/g, " ").trim(), box: textBox(x, x.text, false) });
  for (const l of cfg.labels) {
    const text = labelSample(l);
    if (l.entity || text.trim()) words.push({ el: l, text, label: true, box: textBox(l, text, true) });
  }
  const boxes = known.map(sbox).concat(words.map((w) => w.box));
  for (const p of cfg.pipes) for (let i = 1; i < p.points.length; i++) boxes.push(...dspSegBoxes(p.points[i - 1], p.points[i], p.width));
  for (const b of cfg.bells) boxes.push(dspAround(b.x, b.y, 30 * b.scale, 30 * b.scale));
  for (const s of known) if (s.probe) boxes.push(dspAround(s.probe[0], s.probe[1], 8, 8));
  if (!boxes.length) return { ok: false, width: W, height: H, decimal, warnings: [{ code: "empty", count: 1, ids: [] }], slots: [], taps: [], art: null };
  const c = {
    x0: Math.min(...boxes.map((b) => b.x0)), y0: Math.min(...boxes.map((b) => b.y0)),
    x1: Math.max(...boxes.map((b) => b.x1)), y1: Math.max(...boxes.map((b) => b.y1)),
  };
  const m = DISPLAY_MARGIN;
  const k = Math.min((W - 2 * m) / Math.max(1, c.x1 - c.x0), (H - 2 * m) / Math.max(1, c.y1 - c.y0), 3);
  const ox = W / 2 - (k * (c.x0 + c.x1)) / 2;
  const oy = H / 2 - (k * (c.y0 + c.y1)) / 2;
  const X = (v) => Math.round(v * k + ox);
  const Y = (v) => Math.round(v * k + oy);
  const bx = (b) => ({ x0: b.x0 * k + ox, x1: b.x1 * k + ox, y0: b.y0 * k + oy, y1: b.y1 * k + oy });
  if (k < 0.6) warn("small_scale", ["-"], { percent: Math.round(k * 100) });

  // ---- symbols
  const syms = known.map((s) => {
    const ports = symbolPorts(s.type, s.params).map((p) => {
      const at = edLocalToWorld(s, p.x, p.y);
      const n = edLocalToWorld(Object.assign({}, s, { x: 0, y: 0, scale: 1 }), p.dir === "w" ? -1 : p.dir === "e" ? 1 : 0, p.dir === "n" ? -1 : p.dir === "s" ? 1 : 0);
      return { name: p.name, x: at[0], y: at[1], n: p.dir ? [-n[0], -n[1]] : null };
    });
    return { id: s.id, cfg: s, x: X(s.x), y: Y(s.y), scale: s.scale * k, box: bx(sbox(s)), raw: sbox(s), ports, frame: false };
  });
  // A frame holds other symbols: only its outline is an obstacle.
  for (const s of syms) {
    s.frame = syms.some((o) => o !== s && o.cfg.x > s.raw.x0 && o.cfg.x < s.raw.x1 && o.cfg.y > s.raw.y0 && o.cfg.y < s.raw.y1 && (s.raw.x1 - s.raw.x0) * (s.raw.y1 - s.raw.y0) > 4 * (o.raw.x1 - o.raw.x0) * (o.raw.y1 - o.raw.y0));
  }
  const solidBoxes = [];
  for (const s of syms) {
    const b = s.box;
    if (!s.frame) solidBoxes.push(Object.assign({ kind: "symbol", sym: s }, b));
    else {
      solidBoxes.push({ kind: "symbol", sym: s, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y0 + 4 }, { kind: "symbol", sym: s, x0: b.x0, x1: b.x1, y0: b.y1 - 4, y1: b.y1 });
      solidBoxes.push({ kind: "symbol", sym: s, x0: b.x0, x1: b.x0 + 4, y0: b.y0, y1: b.y1 }, { kind: "symbol", sym: s, x0: b.x1 - 4, x1: b.x1, y0: b.y0, y1: b.y1 });
    }
  }

  // ---- pipes
  const pipes = cfg.pipes.map((p) => {
    const pts = [];
    for (const q of p.points) {
      const v = [X(q[0]), Y(q[1])];
      if (!pts.length || pts[pts.length - 1][0] !== v[0] || pts[pts.length - 1][1] !== v[1]) pts.push(v);
    }
    const ends = [p.points[0], p.points[p.points.length - 1]].map((q) => {
      let best = null;
      for (const s of syms) {
        for (const t of s.ports) {
          const d = Math.hypot(t.x - q[0], t.y - q[1]);
          if (d <= 6 && (!best || d < best.d)) best = { d, sym: s.id, n: t.n };
        }
      }
      if (best) return { sym: best.sym, n: best.n };
      // A corner or a branch made of two pipes belongs to the pipes, not to a symbol nearby.
      if (cfg.pipes.some((o) => o !== p && dspOnPipe(o, q))) return null;
      for (const s of syms) {
        const d = s.frame ? Infinity : dspFromSymbol(s.cfg, q);
        if (d <= 10 && (!best || d < best.d)) best = { d, sym: s.id };
      }
      return best ? { sym: best.sym, n: null } : null;
    });
    const medium = SVG_MEDIA_NAMES.indexOf(p.medium) >= 0 ? p.medium : "generic";
    return { id: p.id, pts, ends, medium, color: p.color, dashed: p.dashed || medium === "dhw_circ", flow: p.flow, want: p.width * k };
  }).filter((p) => p.pts.length > 1);
  const segs = [];
  for (const p of pipes) for (let i = 1; i < p.pts.length; i++) segs.push({ p, i, a: p.pts[i - 1], b: p.pts[i], hz: p.pts[i - 1][1] === p.pts[i][1], vt: p.pts[i - 1][0] === p.pts[i][0] });
  yield;
  // Pipes are as wide as on the card, but neighbours stay apart.
  let f = 1;
  for (const s of segs) {
    yield;
    for (const o of segs) {
      if (o.p === s.p) continue;
      const side = s.hz && o.hz ? 0 : s.vt && o.vt ? 1 : -1;
      if (side < 0) continue;
      const gap = Math.abs(s.a[1 - side] - o.a[1 - side]);
      const along = Math.min(Math.max(s.a[side], s.b[side]), Math.max(o.a[side], o.b[side])) - Math.max(Math.min(s.a[side], s.b[side]), Math.min(o.a[side], o.b[side]));
      if (gap > 2 && along > 4) f = Math.min(f, Math.max(0.7, (gap - 5) / ((s.p.want + o.p.want) / 2)));
    }
  }
  for (const p of pipes) p.width = clamp(Math.round(p.want * f), 4, 16);
  const pipeBoxes = segs.flatMap((s) => dspSegBoxes(s.a, s.b, s.p.width).map((b) => Object.assign(b, { kind: "pipe", pipe: s.p })));

  // ---- crossings: the level pipe goes over the upright one, in a bridge if there is room
  const arcs = [];
  const solidAt = new DspIndex(solidBoxes);
  const pipeAt = new DspIndex(pipeBoxes);
  const endAt = new DspIndex(segs.flatMap((s) => [s.a, s.b].map((q) => Object.assign(dspAround(q[0], q[1], 0, 0), { p: s.p, q }))));
  for (const h of segs.filter((s) => s.hz)) {
    yield;
    const y = h.a[1];
    const lo = Math.min(h.a[0], h.b[0]);
    const hi = Math.max(h.a[0], h.b[0]);
    const cross = segs
      .filter((v) => v.vt && v.a[0] > lo + 2 && v.a[0] < hi - 2 && Math.min(v.a[1], v.b[1]) < y - 2 && Math.max(v.a[1], v.b[1]) > y + 2)
      .filter((v) => !(h.p === v.p && Math.abs(h.i - v.i) < 2))
      .sort((a, b) => a.a[0] - b.a[0]);
    cross.forEach((v, i) => {
      const x = v.a[0];
      const r = Math.round((h.p.width + v.p.width) / 2 + 4);
      const g = h.p.width / 2;
      const near = [cross[i - 1], cross[i + 1]].some((o) => o && Math.abs(o.a[0] - x) < 2 * r + 3);
      const tee = endAt.some(dspAround(x, y, 0, 0), r + g + 4, (o) => o.p !== h.p && Math.abs(o.q[1] - y) < 2 && Math.abs(o.q[0] - x) < r + g + 4);
      const up = Math.min(v.a[1], v.b[1]);
      const box = { x0: x - r - g, x1: x + r + g, y0: y - r - g, y1: y + g };
      const room = !near && !tee && x - lo >= r + 4 && hi - x >= r + 4 && y - up >= r + g + 2 && !solidAt.some(box, 1, (b) => dspHit(box, b, 1)) && !pipeAt.some(box, 1, (b) => b.pipe !== h.p && b.pipe !== v.p && dspHit(box, b, 1));
      arcs.push({ x, y, r, over: h.p.id, under: v.p.id, seg: h.i, bridge: room, width: h.p.width, underWidth: v.p.width, box });
    });
  }

  const probes = syms.filter((s) => s.cfg.probe).map((s) => {
    const o = edSymbolProbeOrigin(s.cfg);
    return { sym: s.id, x1: X(o[0]), y1: Y(o[1]), x2: X(s.cfg.probe[0]), y2: Y(s.cfg.probe[1]) };
  });
  const base = solidBoxes.map((b) => Object.assign(b, { g: 5 }))
    .concat(pipeBoxes.map((b) => Object.assign(b, { g: 5 })))
    .concat(arcs.filter((a) => a.bridge).map((a) => Object.assign({ kind: "pipe", g: 5 }, a.box)))
    .concat(probes.flatMap((p) => dspSegBoxes([p.x1, p.y1], [p.x2, p.y2], 4).map((b) => Object.assign(b, { kind: "probe", g: 2 }))));

  // ---- bells, state marks, position bars
  const fixed = [];
  const wordsPx = words.map((w) => bx(w.box));
  const taken = new DspIndex(base);
  const occupy = (o) => {
    fixed.push(o);
    taken.add(o);
  };
  const work = { n: 0, limited: false };
  // Nearest free place. `more`: further boxes; `extra(box, room)`: extra cost, may stop
  // early when it exceeds `room`.
  const search = (want, w, h, radius, extra, more) => {
    let best = null;
    if (work.n > DISPLAY_WORK.near && radius > 100) {
      radius = 100;
      work.limited = true;
    }
    for (const [dx, dy, d] of dspOffsets(radius)) {
      if (best && d >= best.cost) break;
      const b = dspAround(want[0] + dx, want[1] + dy, w, h);
      if (!dspInside(b, W, H, 3)) continue;
      work.n++;
      if (taken.hit(b) || (more && more.hit(b))) continue;
      const cost = d + (extra ? extra(b, best ? best.cost - d : Infinity) : 0);
      if (best && cost >= best.cost) continue;
      best = { box: b, cost };
    }
    return best;
  };
  const bellOver = [];
  const bells = [];
  for (const b of cfg.bells) {
    yield;
    const want = [clamp(X(b.x), 20, W - 46), clamp(Y(b.y), 20, H - 20)];
    const c0 = [want[0] + 13, want[1]];
    const hit = search(c0, 58, 30, 160) || { box: dspAround(c0[0], c0[1], 58, 30) };
    if (hit.cost === undefined) bellOver.push(b.id);
    occupy(Object.assign({ kind: "bell", g: 4 }, hit.box));
    const slot = { k: "A", x: Math.round(hit.box.x0 + 16), y: Math.round(hit.box.y0 + 15), entities: b.entities.slice() };
    if (b.alarm_when.length) slot.alarm_when = safeClone(b.alarm_when, 10);
    if (b.alarm_unavailable) slot.alarm_unavailable = true;
    bells.push({ id: b.id, slot });
  }
  warn("bell_over", bellOver);

  const marks = [];
  const bars = [];
  const noMark = [];
  const markOver = [];
  const barOver = [];
  const wordAt = new DspIndex(wordsPx);
  for (const s of syms) {
    yield;
    const e = s.cfg;
    if (!dspHasLook(e)) {
      if (e.entity && !cfg.labels.some((l) => l.entity === e.entity)) noMark.push(e.id);
    } else {
      const b = s.box;
      const r = DISPLAY_MARK;
      const inset = Math.min(4, (b.x1 - b.x0) / 8);
      const xs = [b.x1 - inset, b.x0 + inset];
      const ys = [b.y0 + inset, b.y1 - inset];
      const cand = [[xs[0], ys[0], 0], [xs[1], ys[0], 4], [xs[0], ys[1], 6], [xs[1], ys[1], 8]];
      for (const d of [r + 2, r + 10]) cand.push([b.x1 + d - 4, b.y0 - d + 4, d], [b.x0 - d + 4, b.y0 - d + 4, d + 2], [(b.x0 + b.x1) / 2, b.y0 - d, d + 4], [b.x1 + d - 4, b.y1 + d - 4, d + 5], [b.x0 - d + 4, b.y1 + d - 4, d + 6], [(b.x0 + b.x1) / 2, b.y1 + d, d + 7], [b.x1 + d, (b.y0 + b.y1) / 2, d + 6], [b.x0 - d, (b.y0 + b.y1) / 2, d + 7]);
      let best = null;
      for (const [cx, cy, c0] of cand) {
        const x = clamp(cx, r + 1, W - r - 1);
        const y = clamp(cy, r + 1, H - r - 1);
        const q = dspAround(x, y, 2 * r, 2 * r);
        const over = taken.sum(q, (o, area) => (o.sym === s ? 0 : area * (o.kind === "pipe" ? 1 : 2)));
        const cost = c0 + over * 2 + (50 * dspOverlap(q, b)) / Math.max(1, (b.x1 - b.x0) * (b.y1 - b.y0)) + wordAt.sum(q, (o, area) => (area ? 6 : 0));
        if (!best || cost < best.cost) best = { x, y, q, cost, over };
      }
      if (best.over > 40) markOver.push(e.id);
      occupy(Object.assign({ kind: "mark", g: 3 }, best.q));
      const slot = { k: "M", x: Math.round(best.x), y: Math.round(best.y) };
      if (e.entity) slot.entity = e.entity;
      Object.assign(slot, dspSlotRules(e));
      if (e.manual) slot.manual = { entity: e.manual.entity };
      if (e.alarm) slot.alarm = safeClone(e.alarm, 10);
      marks.push({ id: e.id, slot });
    }
    const dom = ruleDomain(e.entity);
    const obj = ruleState(states, e.entity);
    const auto = RULE_POSITION_TYPES.indexOf(e.type) >= 0 && ["valve", "cover", "sensor", "number", "input_number"].indexOf(dom) >= 0;
    const empty = !e.position && !isUnavailable(obj) && computeSymbolView(e, states, null).position === null;
    if (e.entity && (e.position || auto) && !empty) {
      const w = Math.round(clamp(s.box.x1 - s.box.x0, 40, 72));
      const c0 = [(s.box.x0 + s.box.x1) / 2, s.box.y1 + 12];
      const own = (b) => 0.6 * dspGap(b, s.box);
      const hit = search(c0, w, 10, 120, own) || { box: dspAround(clamp(c0[0], w / 2 + 3, W - w / 2 - 3), clamp(c0[1], 8, H - 8), w, 10) };
      if (hit.cost === undefined) barOver.push(e.id);
      occupy(Object.assign({ kind: "bar", g: 4 }, hit.box));
      const pos = e.position || { min: 0, max: 100 };
      const position = { min: pos.min, max: pos.max };
      if (pos.attribute) position.attribute = pos.attribute;
      bars.push({ id: e.id, slot: { k: "P", x: Math.round(hit.box.x0), y: Math.round(hit.box.y0 + 1), w, entity: e.entity, position } });
    }
  }
  warn("mark_skipped", noMark);
  warn("mark_over", markOver);
  warn("bar_over", barOver);

  // ---- a description that is too long whatever the layout: say so at once
  const least = bells.map((b) => b.slot)
    .concat(cfg.labels.filter((l) => l.entity).map(() => ({ k: "V", x: 0, y: 0, w: 0, size: 0, align: "l" })), marks.map((m) => m.slot), bars.map((b) => b.slot))
    .slice(0, maxSlots);
  const fmt = opts.fmt === undefined ? DISPLAY_FMT : opts.fmt;
  const leastBytes = displayWorstBytes(W, H, least, [], false, fmt);
  if (leastBytes > DISPLAY_MAX_BYTES) {
    return { ok: false, width: W, height: H, decimal, warnings: [{ code: "too_many_bytes", count: 1, ids: [], bytes: leastBytes, max: DISPLAY_MAX_BYTES }], slots: [], taps: [], art: null };
  }

  // ---- captions and values: what stands together on the drawing stays together
  const groups = yield* dspGroups(words, syms, pipeBoxes, k, bx);
  let chosen = null;
  const layEnv = { W, H, k, measure, states, decimal, precisions: opts.precisions, syms, taken, search, work, symAt: new DspIndex(syms.filter((s) => !s.frame).map((s) => Object.assign({ s }, s.box))) };
  // Better layouts are only looked for while the work limit allows it.
  const spent = () => {
    if (work.n > DISPLAY_WORK.simple) work.limited = true;
    return work.limited;
  };
  for (const bump of [1, 0, -1]) {
    if (chosen && spent()) break;
    const run = yield* dspLayout(groups, groups.map(() => ({ bump, narrow: false })), layEnv);
    if (!chosen) chosen = run;
    else if (run.over.length < chosen.over.length || (run.over.length === chosen.over.length && chosen.cost > run.cost * 1.3 + 12 * groups.length)) chosen = run;
    if (bump === 0 && !chosen.over.length) break;
  }
  // A value far from its place, or next to a foreign symbol, would be read wrongly.
  // Such a group tries a narrow form (one item per row), then smaller letters.
  const strays = (run) => run.groups.filter((g) => g.stray).length;
  const tries = [[0, true], [-1, false], [-1, true], [-2, false], [-2, true]];
  for (let turn = 0; turn < 3 && strays(chosen); turn++) {
    const from = chosen;
    for (const [down, narrow] of tries) {
      if (spent()) break;
      const forms = from.forms.map((q, i) => (from.groups[i].plate && from.groups[i].stray ? { bump: q.bump + down, narrow } : q));
      const run = yield* dspLayout(groups, forms, layEnv);
      if (run.over.length <= chosen.over.length && strays(run) < strays(chosen)) chosen = run;
      if (!strays(chosen)) break;
    }
    if (chosen === from) break;
  }
  if (work.limited) warn("search_limited", ["-"]);
  const texts = [];
  const plates = [];
  const values = [];
  for (const g of chosen.groups) {
    // As on the card, a value has no box; only one that had to go over something gets it.
    if (g.plate && chosen.over.indexOf(g) >= 0) plates.push({ x: Math.round(g.box.x0), y: Math.round(g.box.y0), w: Math.round(g.box.x1 - g.box.x0), h: Math.round(g.box.y1 - g.box.y0) });
    let y = g.box.y0 + g.pad[1];
    for (const row of g.rows) {
      const free = g.w - row.w;
      let x = g.box.x0 + g.pad[0] + (g.align === "l" ? 0 : g.align === "r" ? free : free / 2);
      for (const cell of row.cells) {
        const base0 = y + row.h / 2 + cell.px * 0.35;
        if (cell.fixed) {
          texts.push({ id: cell.word.el.id, x: Math.round(x), y: Math.round(base0), text: cell.fixed, px: cell.px, bold: cell.bold, muted: true, w: cell.fw });
          x += cell.fw;
        }
        if (cell.slot) {
          const align = cell.fixed ? "l" : row.cells.length > 1 ? "l" : g.align;
          cell.slot.x = Math.round(x);
          cell.slot.y = Math.round(y + (row.h - DISPLAY_LINE[cell.slot.size]) / 2 + 1);
          cell.slot.w = cell.vw;
          cell.slot.align = align;
          values.push({ id: cell.word.el.id, slot: cell.slot, word: cell.word, box: { x0: x, x1: x + cell.vw, y0: y, y1: y + row.h } });
          x += cell.vw;
        }
        x += row.gap;
      }
      y += row.h;
    }
  }
  const idsOf = (g) => Array.from(new Set(g.rows.flatMap((r) => r.cells.map((q) => q.word.el.id))));
  warn("text_shortened", chosen.cut);
  warn("text_over", chosen.over.flatMap(idsOf));
  warn("text_moved", chosen.groups.filter((g) => g.moved > 60 && chosen.over.indexOf(g) < 0).flatMap(idsOf));
  const long = [];
  const raw = [];
  for (const v of values) {
    const obj = ruleState(states, v.slot.entity);
    if (isUnavailable(obj)) continue;
    if (displayBytes(displayText(v.slot, obj, decimal)) > DISPLAY_TEXT_BYTES) long.push(v.id);
    if (!v.slot.attribute && /^[a-z][a-z_]*$/.test(String(obj.state))) raw.push(v.id);
  }
  warn("value_long", long);
  warn("value_raw", raw);

  // ---- flow arrows on free straight runs
  const busy = fixed.concat(chosen.groups.map((g) => Object.assign({ kind: "group", g: 2 }, g.box)), solidBoxes, arcs.map((a) => Object.assign({ kind: "arc", g: 3 }, a.bridge ? a.box : dspAround(a.x, a.y, a.underWidth + 6, a.width + 6))));
  const busyAt = new DspIndex(busy);
  const flows = [];
  const second = [];
  const flowSlant = [];
  const flowNone = [];
  for (const p of pipes) {
    if (!p.flow) continue;
    yield;
    const runs = segs.filter((s) => s.p === p).map((s) => ({ s, len: Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) })).sort((a, b) => b.len - a.len);
    const total = runs.reduce((n, r) => n + r.len, 0);
    const put = [];
    for (const strict of [true, false]) {
      if (put.length) break;
      for (const r of runs) {
        if (put.length >= 2 || r.len < 2 * DISPLAY_ARROW + 4 || (put.length && (r.len < 130 || total < 0.5 * W))) break;
        const spot = dspFlowSpot(r, p, busyAt, pipeAt, strict);
        if (!spot || put.some((q) => Math.hypot(q.x - spot.x, q.y - spot.y) < 130)) continue;
        put.push(spot);
      }
    }
    if (!put.length) {
      flowNone.push(p.id);
      continue;
    }
    if (put.some((q) => q.slant)) flowSlant.push(p.id);
    put.forEach((q, i) => {
      busyAt.add(Object.assign({ kind: "flow", g: 4 }, dspAround(q.x, q.y, 2 * DISPLAY_ARROW, 2 * DISPLAY_ARROW)));
      (i ? second : flows).push({ id: p.id, slot: { k: "F", x: q.x, y: q.y, dir: q.dir, entity: p.flow } });
    });
  }
  warn("flow_slant", flowSlant);
  warn("flow_none", flowNone);

  // ---- tap areas
  const tapKinds = Array.isArray(opts.tapKinds) ? opts.tapKinds : null;
  const tapKindOk = (kind) => !tapKinds || tapKinds.indexOf(kind) >= 0;
  const taps = [];
  const tapIds = [];
  const tapDomain = [];
  const tapKindLeft = [];
  const otherActions = [];
  const confirmText = []; // own question or per-user exemptions: the display only knows yes/no
  const addTap = (el, box) => {
    const act = el.tap_action;
    const more = [el.hold_action, el.double_tap_action].some((a) => a && ["none", "more-info"].indexOf(a.action) < 0);
    const dom = el.entity ? ruleDomain(el.entity) : "";
    const autoTap = !act || act.action === "more-info";
    const autoKind =
      el.entity && autoTap
        ? DISPLAY_SELECT_DOMAINS.indexOf(dom) >= 0
          ? "select"
          : DISPLAY_NUMBER_DOMAINS.indexOf(dom) >= 0
            ? "number"
            : null
        : null;
    if (autoKind) {
      if (more) otherActions.push(el.id);
      if (!tapKindOk(autoKind)) {
        tapKindLeft.push(el.id);
        return;
      }
      const entity = el.entity;
      const size = (a, b, max) => {
        const n = Math.min(max, Math.max(DISPLAY_LIMITS.tap, Math.ceil(b - a)));
        return [Math.round(clamp((a + b) / 2 - n / 2, 0, max - n)), n];
      };
      const [x, w] = size(box.x0, box.x1, W);
      const [y, h] = size(box.y0, box.y1, H);
      const stObj = states && states[entity];
      const fn = stObj && stObj.attributes && typeof stObj.attributes.friendly_name === "string" ? stObj.attributes.friendly_name : "";
      const tapName = displayCleanName(el.name || fn || "", DISPLAY_NAME_BYTES, false);
      const tapEntry = { x, y, w, h, entity, confirm: false, kind: autoKind };
      if (tapName) tapEntry.name = tapName;
      taps.push(tapEntry);
      tapIds.push(el.id);
      return;
    }
    if (more || (act && ["none", "more-info", "toggle", "alarm-list"].indexOf(act.action) < 0)) otherActions.push(el.id);
    if (!act || act.action !== "toggle") return;
    const entity = act.entity || el.entity;
    if (!entity || DISPLAY_TOGGLE_DOMAINS.indexOf(ruleDomain(entity)) < 0) return tapDomain.push(el.id);
    if (!tapKindOk("toggle")) return tapKindLeft.push(el.id);
    const size = (a, b, max) => {
      const n = Math.min(max, Math.max(DISPLAY_LIMITS.tap, Math.ceil(b - a)));
      return [Math.round(clamp((a + b) / 2 - n / 2, 0, max - n)), n];
    };
    const [x, w] = size(box.x0, box.x1, W);
    const [y, h] = size(box.y0, box.y1, H);
    const stObj = states && states[entity];
    const fn = stObj && stObj.attributes && typeof stObj.attributes.friendly_name === "string" ? stObj.attributes.friendly_name : "";
    const tapName = displayCleanName(el.name || fn || "", DISPLAY_NAME_BYTES, false);
    const tapEntry = { x, y, w, h, entity, confirm: !!act.confirmation };
    if (tapName) tapEntry.name = tapName;
    taps.push(tapEntry);
    tapIds.push(el.id);
    if (act.confirmation && typeof act.confirmation === "object") confirmText.push(el.id);
  };
  for (const s of syms) addTap(s.cfg, s.box);
  // (In the narrow form one label has two cells: its prefix and its value.)
  for (const g of chosen.groups) for (const word of new Set(g.rows.flatMap((r) => r.cells.map((c) => c.word)))) {
    const val = values.find((q) => q.word === word);
    addTap(word.el, val ? val.box : g.box);
  }
  for (const b of cfg.bells) addTap(b, dspAround(X(b.x), Y(b.y), 30, 30));
  warn("tap_domain", tapDomain);
  warn("tap_kind_left", tapKindLeft);
  warn("actions_omitted", otherActions);
  warn("confirm_text", confirmText);
  const tapOver = new Set();
  const tapBox = (q) => ({ x0: q.x, y0: q.y, x1: q.x + q.w, y1: q.y + q.h });
  taps.forEach((a, i) => taps.forEach((b, j) => {
    if (i < j && a.entity !== b.entity && dspOverlap(tapBox(a), tapBox(b))) tapOver.add(tapIds[i]).add(tapIds[j]);
  }));
  warn("tap_over", Array.from(tapOver));
  warn("tap_limit", tapIds.slice(DISPLAY_LIMITS.taps), { max: DISPLAY_LIMITS.taps });
  taps.length = Math.min(taps.length, DISPLAY_LIMITS.taps);

  // ---- limits: second arrows go first, then arrows, bars, marks; values and bells last
  const order = bells.concat(values, marks, bars, flows);
  let all = order.concat(second);
  const estimate = (tint, list = taps) => displayWorstBytes(W, H, all.map((e) => e.slot), list, tint, fmt);
  // Arrows and colours are decided without the tap names: those are left out before them.
  const unnamed = taps.map((q) => Object.assign({}, q, { name: undefined }));
  const bytes = () => estimate(false, unnamed);
  if (all.length > maxSlots || bytes() > DISPLAY_MAX_BYTES) {
    all = order;
    warn("flow_second", second.map((e) => e.id));
  }
  warn("slot_limit", all.slice(maxSlots).map((e) => e.id), { max: maxSlots });
  all = all.slice(0, maxSlots);
  // The state colours need a little room in the description; without it the marks remain.
  let tinted = all.some((e) => e.slot.k === "M");
  if (tinted && estimate(true, unnamed) > DISPLAY_MAX_BYTES) {
    tinted = false;
    warn("tint_left", ["-"]);
  }
  // Carry fmt 3 metadata on V (trend from sparkline if present) and A (names up to 12).
  for (const e of values) {
    if (e.word && e.word.el && e.word.el.sparkline) e.slot.trend = true;
  }
  for (const e of bells) {
    const ents = (e.slot.entities || []).slice(0, DISPLAY_MAX_ALARM_NAMES);
    const names = ents.map((eid) => {
      const stObj = states && states[eid];
      const fn = stObj && stObj.attributes && typeof stObj.attributes.friendly_name === "string" ? stObj.attributes.friendly_name : "";
      return displayCleanName(fn || eid.split(".")[1] || eid, DISPLAY_NAME_BYTES, true);
    });
    if (names.length) e.slot.names = names;
  }
  // Drop order for optional fmt 3 extras when exceeding DISPLAY_MAX_BYTES: an/a -> t -> tn.
  if (estimate(tinted) > DISPLAY_MAX_BYTES && all.some((e) => e.slot.k === "A" && e.slot.names)) {
    const ids = [];
    for (const e of all) {
      if (e.slot.k === "A" && e.slot.names) {
        delete e.slot.names;
        ids.push(e.id);
      }
    }
    warn("alarm_names_dropped", ids);
  }
  if (estimate(tinted) > DISPLAY_MAX_BYTES && all.some((e) => e.slot.k === "V" && e.slot.trend)) {
    const ids = [];
    for (const e of all) {
      if (e.slot.k === "V" && e.slot.trend) {
        delete e.slot.trend;
        ids.push(e.id);
      }
    }
    warn("trend_dropped", ids);
  }
  if (estimate(tinted) > DISPLAY_MAX_BYTES && taps.some((q) => q.name)) {
    const ids = [];
    for (let i = 0; i < taps.length; i++) {
      if (taps[i].name) {
        delete taps[i].name;
        ids.push(tapIds[i] || "-");
      }
    }
    warn("tap_names_dropped", ids);
  }
  const worst = estimate(tinted);
  if (worst > DISPLAY_MAX_BYTES) warn("too_many_bytes", ["-"], { bytes: worst, max: DISPLAY_MAX_BYTES });
  if (cfg.options.show_unavailable === false) warn("unavailable_shown", ["-"]);
  warn("sparkline_left", cfg.labels.filter((l) => l.sparkline).map((l) => l.id));
  const inPic = (v, max) => Math.round(clamp(v, 0, max));
  const slots = all.map((e) => {
    const s = e.slot;
    const out = { k: s.k, x: inPic(s.x, W), y: inPic(s.y, H) };
    // The width ends within the picture too, not only the left edge.
    if (s.w !== undefined) out.w = inPic(s.w, W - out.x);
    for (const key of ["size", "align", "dir", "entity", "attribute", "precision", "suffix", "rules", "manual", "alarm", "position", "entities", "alarm_when", "alarm_unavailable", "trend", "names"]) {
      if (s[key] !== undefined) out[key] = s[key];
    }
    return out;
  });
  return {
    ok: true, width: W, height: H, decimal, scale: k, slots, slotIds: all.map((e) => e.id), taps, tinted, bytes: worst, warnings,
    art: {
      symbols: syms.map((s) => ({ id: s.id, cfg: s.cfg, x: s.x, y: s.y, scale: s.scale, box: s.box, frame: s.frame, live: dspHasLook(s.cfg), slot: all.findIndex((e) => e.slot.k === "M" && e.id === s.id) })),
      pipes: pipes.map((p) => ({ id: p.id, pts: p.pts, ends: p.ends, medium: p.medium, color: p.color, dashed: p.dashed, width: p.width })),
      arcs, probes, plates, texts, style: cfg.options.symbol_style, customDefs: cfg.customDefs,
    },
  };
}

// Media with an own colour (same list as SVG_MEDIA in render/svg.js, which is not pure).
const SVG_MEDIA_NAMES = ["supply", "return", "dhw", "dhw_circ", "cold", "gas", "refrigerant", "air_supply", "air_extract", "generic"];

const DSP_OFFSETS = new Map();

// Offsets around the wanted place, nearest first: fine near, coarse farther away.
function dspOffsets(radius) {
  let out = DSP_OFFSETS.get(radius);
  if (out) return out;
  out = [];
  for (let x = -radius; x <= radius; x += 4) {
    for (let y = -radius; y <= radius; y += 4) {
      const d = Math.hypot(x, y);
      if (d > radius || (d > 48 && (x % 8 || y % 8))) continue;
      out.push([x, y, d]);
    }
  }
  out.sort((a, b) => a[2] - b[2]);
  DSP_OFFSETS.set(radius, out);
  return out;
}

function dspFlowSpot(run, p, busyAt, pipeAt, strict) {
  const { a, b } = run.s;
  const slant = !run.s.hz && !run.s.vt;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "e" : "w") : dy > 0 ? "s" : "n";
  const steps = Math.max(1, Math.floor(run.len / 4));
  let best = null;
  for (let i = 0; i <= steps; i++) {
    const t0 = i / steps;
    const along = t0 * run.len;
    if (Math.min(along, run.len - along) < DISPLAY_ARROW + 2) continue;
    const x = Math.round(a[0] + dx * t0);
    const y = Math.round(a[1] + dy * t0);
    const box = dspAround(x, y, 2 * DISPLAY_ARROW, 2 * DISPLAY_ARROW);
    if (busyAt.some(box, 5, (o) => dspHit(box, o, strict ? 5 : 0))) continue;
    if (strict && pipeAt.some(box, 2, (o) => o.pipe !== p && dspHit(box, o, 2))) continue;
    const cost = Math.abs(along - run.len / 2);
    if (!best || cost < best.cost) best = { x, y, dir, slant, cost };
  }
  return best;
}

// ---- groups ----

function* dspGroups(words, syms, pipeBoxes, k, bx) {
  const items = words.map((w) => ({ w, b: w.box, size: w.el.size, yc: (w.box.y0 + w.box.y1) / 2 }));
  const pipeAt = new DspIndex(pipeBoxes);
  const symAt = new DspIndex(syms.filter((s) => !s.frame).map((s) => s.box));
  const barrier = (a, b) => {
    const p = bx({ x0: Math.min((a.x0 + a.x1) / 2, (b.x0 + b.x1) / 2) - 1, x1: Math.max((a.x0 + a.x1) / 2, (b.x0 + b.x1) / 2) + 1, y0: Math.min(a.y1, b.y1) - 1, y1: Math.max(a.y0, b.y0) + 1 });
    const q = bx({ x0: Math.min(a.x1, b.x1) - 1, x1: Math.max(a.x0, b.x0) + 1, y0: Math.min(a.y0, b.y0) + 2, y1: Math.max(a.y1, b.y1) - 2 });
    const zone = p.y1 > p.y0 ? p : q;
    return pipeAt.some(zone, 0, (o) => dspHit(o, zone, 0)) || symAt.some(zone, 0, (o) => dspHit(o, zone, -2) && !(dspHit(o, bx(a), -2) && dspHit(o, bx(b), -2)));
  };
  const parent = items.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const links = [];
  const pair = (a, i, b, j) => {
    const lh = Math.max(a.size, b.size);
    const gx = Math.max(a.b.x0 - b.b.x1, b.b.x0 - a.b.x1);
    const gy = Math.max(a.b.y0 - b.b.y1, b.b.y0 - a.b.y1);
    const level = Math.abs(a.yc - b.yc) < 0.5 * lh && gx < 1.5 * lh;
    const lined = Math.min(Math.abs(a.b.x0 - b.b.x0), Math.abs(a.b.x1 - b.b.x1), Math.abs(a.b.x0 + a.b.x1 - b.b.x0 - b.b.x1) / 2) < lh;
    const shared = -gx > 0.3 * Math.min(a.b.x1 - a.b.x0, b.b.x1 - b.b.x0);
    const stacked = !level && gx < 0 && (lined || shared) && gy < 0.7 * lh;
    if ((level || stacked) && !barrier(a.b, b.b)) links.push([Math.max(gx, gy), i, j]);
  };
  for (let i = 0; i < items.length; i++) {
    yield;
    for (let j = i + 1; j < items.length; j++) pair(items[i], i, items[j], j);
  }
  links.sort((a, b) => a[0] - b[0]);
  const count = items.map(() => 1);
  for (const [, i, j] of links) {
    const a = find(i);
    const b = find(j);
    if (a === b || count[a] + count[b] > 8) continue;
    parent[b] = a;
    count[a] += count[b];
  }
  const map = new Map();
  items.forEach((it, i) => {
    const r = find(i);
    if (!map.has(r)) map.set(r, []);
    map.get(r).push(it);
  });
  return Array.from(map.values()).map((list) => {
    list.sort((a, b) => a.yc - b.yc || a.b.x0 - b.b.x0);
    const rows = [];
    for (const it of list) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row[0].yc - it.yc) < 0.5 * Math.max(row[0].size, it.size)) row.push(it);
      else rows.push([it]);
    }
    for (const r of rows) r.sort((a, b) => a.b.x0 - b.b.x0);
    const box = { x0: Math.min(...list.map((i) => i.b.x0)), x1: Math.max(...list.map((i) => i.b.x1)), y0: Math.min(...list.map((i) => i.b.y0)), y1: Math.max(...list.map((i) => i.b.y1)) };
    const votes = { start: 0, middle: 0, end: 0 };
    for (const i of list) votes[i.w.el.anchor]++;
    const align = votes.middle >= votes.start && votes.middle >= votes.end ? "c" : votes.start >= votes.end ? "l" : "r";
    const at = bx(box);
    let own = null;
    for (const s of syms) {
      const d = s.frame ? Infinity : dspGap(at, s.box);
      if (d < 60 * Math.max(1, k) && (!own || d < own.d)) own = { s, d };
    }
    return { rows, box: at, align, own: own && own.s, value: list.some((i) => i.w.label && i.w.el.entity) };
  });
}

function dspFontSize(px, bump) {
  const n = px >= 21 ? 2 : px >= 16 ? 1 : 0;
  return clamp(n + bump, 0, 2);
}

// Lays every group out in one size step and looks for free places.
// forms: size step and narrow form of every group.
function* dspLayout(groups, forms, env) {
  const { W, H, k, measure, states, decimal, symAt, taken, search, work } = env;
  const cut = [];
  const build = (g, gi) => {
    const { bump, narrow } = forms[gi];
    const rows = g.rows.flatMap((items) => {
      const cells = items.map((it) => {
        const el = it.w.el;
        const px = el.size * k;
        if (it.w.label && el.entity) {
          const slot = dspValueSlot(el, env.precisions);
          slot.size = dspFontSize(px, bump);
          const cell = { word: it.w, slot, px: DISPLAY_FONT[slot.size], bold: false, fixed: "", fw: 0, vw: dspReserve(slot, states, decimal, measure, slot.size) };
          // A prefix never changes: it belongs to the picture and saves room in the value.
          if (el.prefix && el.prefix.trim()) {
            cell.fixed = el.prefix.trim();
            cell.px = Math.min(18, DISPLAY_FONT[slot.size]);
            cell.fw = Math.ceil(measure(cell.fixed, cell.px, false)) + Math.round(cell.px * 0.35);
          }
          return cell;
        }
        const size = g.value ? clamp(Math.round(px), 14, 18) : clamp(Math.round(px), 14, 30);
        let text = it.w.text;
        const bold = el.weight === "bold" || !!g.value;
        const max = W - 40;
        if (measure(text, size, bold) > max) {
          cut.push(el.id);
          while (text.length > 1 && measure(text + "…", size, bold) > max) text = text.slice(0, -1);
          text = text.trim() + "…";
        }
        return { word: it.w, slot: null, px: size, bold, fixed: text, fw: Math.ceil(measure(text, size, bold)) + 1, vw: 0 };
      });
      const gap = 10;
      const row = (list) => ({ cells: list, gap, w: list.reduce((n, c) => n + c.fw + c.vw, 0) + gap * (list.length - 1), h: Math.max(...list.map((c) => (c.slot ? DISPLAY_LINE[c.slot.size] : Math.round(c.px * 1.25)))) });
      if (!narrow) return [row(cells)];
      return cells.flatMap((c) => (c.slot && c.fixed ? [Object.assign({}, c, { slot: null, vw: 0 }), Object.assign({}, c, { fixed: "", fw: 0 })] : [c])).map((c) => row([c]));
    });
    const pad = g.value ? [9, 5] : [1, 1];
    const w = Math.max(...rows.map((r) => r.w));
    const h = rows.reduce((n, r) => n + r.h, 0);
    const want = [(g.box.x0 + g.box.x1) / 2, (g.box.y0 + g.box.y1) / 2];
    if (g.align === "l") want[0] = g.box.x0 + w / 2;
    else if (g.align === "r") want[0] = g.box.x1 - w / 2;
    const bw = w + 2 * pad[0];
    const bh = h + 2 * pad[1];
    const origin = [clamp(want[0], bw / 2 + 3, Math.max(bw / 2 + 3, W - bw / 2 - 3)), clamp(want[1], bh / 2 + 3, Math.max(bh / 2 + 3, H - bh / 2 - 3))];
    return { rows, w, h, pad, bw, bh, origin, align: g.align, plate: g.value, own: g.own };
  };
  const built = [];
  for (let i = 0; i < groups.length; i++) {
    yield;
    built.push(build(groups[i], i));
  }
  // A symbol nearer to the box than the group's own one.
  const foreign = (g, b, d) => d > 4 && symAt.some(b, d - 4, (o) => o.s !== g.own && dspGap(b, o) + 4 < d);
  const extra = (g) => (b, room) => {
    if (!g.own) return 0;
    const d = dspGap(b, g.own.box);
    const c = 0.8 * Math.max(0, d - 12);
    if (c >= room) return c;
    // A caption must not look as if it belonged to the neighbour.
    return foreign(g, b, d) ? c + 40 : c;
  };
  const first = [];
  for (const g of built) {
    yield;
    first.push(search(g.origin, g.bw, g.bh, 300, extra(g)));
  }
  const orders = [
    built.map((_, i) => i).sort((a, b) => (first[b] ? first[b].cost : 1e6) - (first[a] ? first[a].cost : 1e6)),
    built.map((_, i) => i).sort((a, b) => (first[a] ? first[a].cost : 1e6) - (first[b] ? first[b].cost : 1e6)),
    built.map((_, i) => i).sort((a, b) => built[b].bw * built[b].bh - built[a].bw * built[a].bh),
  ];
  let best = null;
  for (const ord of orders) {
    if (best && work.n > DISPLAY_WORK.simple) {
      work.limited = true;
      break;
    }
    const put = new DspIndex();
    const at = [];
    const fails = [];
    let cost = 0;
    for (const i of ord) {
      yield;
      const g = built[i];
      // Without a free place among the fixed things there is none among the groups either.
      const hit = first[i] && search(g.origin, g.bw, g.bh, 300, extra(g), put);
      if (!hit) {
        fails.push(i);
        continue;
      }
      cost += hit.cost;
      at[i] = hit.box;
      put.add(Object.assign({ kind: "group", g: 6 }, hit.box));
    }
    if (!best || fails.length < best.fails.length || (fails.length === best.fails.length && cost < best.cost)) best = { at, fails, cost, put };
  }
  // No free place: the least bad one, reported as a warning.
  for (const i of best.fails) {
    yield;
    const g = built[i];
    let low = null;
    for (const [dx, dy, d] of dspOffsets(work.n > DISPLAY_WORK.near ? 64 : 160)) {
      const b = dspAround(g.origin[0] + dx, g.origin[1] + dy, g.bw, g.bh);
      if (!dspInside(b, W, H, 0) && d > 0) continue;
      if (low && d >= low.c) break;
      work.n++;
      const weigh = (o, area) => area * (o.kind === "group" ? 4 : 0.5);
      const c = d + taken.sum(b, weigh) + best.put.sum(b, weigh);
      if (!low || c < low.c) low = { c, b };
    }
    best.at[i] = low.b;
    best.put.add(Object.assign({ kind: "group", g: 6 }, low.b));
  }
  built.forEach((g, i) => {
    g.box = best.at[i];
    g.moved = Math.hypot((g.box.x0 + g.box.x1) / 2 - g.origin[0], (g.box.y0 + g.box.y1) / 2 - g.origin[1]);
    const gap = g.own ? dspGap(g.box, g.own.box) : 0;
    g.stray = g.moved > 120 || (g.moved > 60 && !!g.own && foreign(g, g.box, gap));
  });
  return { groups: built, over: best.fails.map((i) => built[i]), cost: best.cost, cut, forms };
}
