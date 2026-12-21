// Display export, part 3 (browser): draws the two background pictures from the plan
// of displayCompile() and the preview of the live layer. Symbols come from the card's
// own drawings; the SVG carries its own styles and no outside reference, so the canvas
// is never tainted and nothing is requested from the network.

const DSP_THEME = {
  dark: { bg: "#1A1A1A", plate: "#2A2A2A", line: "#393939", ink: "#DADADA", muted: "#A6A6A6", stub: "#7a8794", generic: "#8A939C" },
  light: { bg: "#FFFFFF", plate: "#EEEEEE", line: "#DDDDDD", ink: "#1B1B1B", muted: "#565656", stub: "#7a8794", generic: "#727272" },
};
const DSP_MEDIA = {
  supply: "#e53935", return: "#1e88e5", dhw: "#fb8c00", dhw_circ: "#fb8c00", cold: "#43a047", gas: "#fdd835",
  refrigerant: "#8e24aa", air_supply: "#26a69a", air_extract: "#8d6e63",
};
const DSP_FONT = "Roboto, \"Noto Sans\", Arial, sans-serif";

// Styles of the picture: the card's own variables with the display's colours, so fixed
// colours are those of the card. The integration colours the state-coloured part of the
// p-tint symbols (dspTintOf). In a p-live symbol, which it cannot colour, that part is
// neutral: only the live mark shows the state.
function dspPictureCss(look) {
  const c = DSP_THEME[look];
  const m = /:host \{([\s\S]*?)\n\}/.exec(CARD_CSS);
  return ".hd-pic {" + (m ? m[1].replace(/\/\*[\s\S]*?\*\//g, "") : "") +
    "\n--primary-text-color: " + c.ink + "; --secondary-text-color: #98a2ad; --card-background-color: " + c.bg + ";" +
    " --hd-stub: " + c.stub + "; color: " + c.ink + "; }\n" +
    ".hd-pic .p-live { --hd-act: #98a2ad; color: #98a2ad; }\n" +
    ".hd-pic .hit, .hd-pic .focus, .hd-pic .ovl { display: none; }";
}

function dspTinted(plan, s) {
  return plan.tinted && s.live && s.slot >= 0;
}

function dspBuildSvg(plan, look, colors) {
  const art = plan.art;
  const c = DSP_THEME[look];
  const svg = svgEl("svg", "hd-pic", { width: plan.width, height: plan.height, viewBox: "0 0 " + plan.width + " " + plan.height });
  const style = svgEl("style");
  style.textContent = dspPictureCss(look);
  svg.appendChild(style);
  svg.appendChild(svgEl("rect", "", { x: 0, y: 0, width: plan.width, height: plan.height, fill: c.bg }));
  // A frame (air handling unit) stays behind the pipes that run through it.
  const frames = svgEl("g", "p-symbols");
  const pipes = svgEl("g", "p-pipes", { fill: "none", "stroke-linejoin": "round" });
  const symbols = svgEl("g", "p-symbols");
  const prev = useCustomSymbols(art.customDefs);
  try {
    for (const s of art.symbols) {
      const item = svgBuildSymbol(Object.assign({}, s.cfg, { x: s.x, y: s.y, scale: 1 }), symbolDef(s.cfg.type), art.style);
      const node = item.node.querySelector(".art");
      node.setAttribute("transform", "translate(" + s.x + " " + s.y + ") rotate(" + svgNum(s.cfg.rotation) + ") scale(" + (s.cfg.mirror ? -s.scale : s.scale) + " " + s.scale + ")");
      const g = svgEl("g", !s.live ? "" : dspTinted(plan, s) ? "p-tint" : "p-live", { "data-id": s.id });
      g.appendChild(node);
      (s.frame ? frames : symbols).appendChild(g);
    }
  } finally {
    useCustomSymbols(prev);
  }
  svg.appendChild(frames);
  svg.appendChild(pipes);
  svg.appendChild(symbols);
  for (const p of art.probes) {
    svg.appendChild(svgEl("line", "", { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, stroke: c.muted, "stroke-width": 2, "stroke-dasharray": "4 3" }));
    svg.appendChild(svgEl("circle", "", { cx: p.x2, cy: p.y2, r: 4.5, fill: c.muted, stroke: c.bg, "stroke-width": 1.5 }));
  }
  for (const b of art.plates) svg.appendChild(svgEl("rect", "", { x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: 8, fill: c.plate, stroke: c.line }));
  const color = (p) => colors[p.id] || DSP_MEDIA[p.medium] || c.generic;
  return { svg, pipes, color };
}

// Letters inside a symbol (T, P, M ...) stay readable when the symbol is mirrored or upside
// down: each text turns around the middle of its own box. Needs the drawing in the page.
function dspUprightTexts(plan, svg) {
  const cfgs = new Map(plan.art.symbols.map((s) => [s.id, s.cfg]));
  for (const g of svg.querySelectorAll(".p-symbols > g")) {
    const cfg = cfgs.get(g.getAttribute("data-id"));
    const turn = cfg.rotation === 180;
    if (!cfg.mirror && !turn) continue;
    for (const node of g.querySelectorAll("text")) {
      const own = node.getAttribute("transform") || "";
      const b = node.getBBox();
      if (own || !(b.width > 0)) continue;
      const x = b.x + b.width / 2;
      const y = b.y + b.height / 2;
      const parts = ["translate(" + svgNum(x) + " " + svgNum(y) + ")"];
      if (turn) parts.push("rotate(180)");
      if (cfg.mirror) parts.push("scale(-1 1)");
      parts.push("translate(" + svgNum(-x) + " " + svgNum(-y) + ")");
      node.setAttribute("transform", parts.join(" "));
    }
  }
}

// Answers whether a picture point lies on the painted part of a symbol.
function dspSolidTest(svg, group) {
  const inv = svg.getScreenCTM().inverse();
  const list = [];
  for (const e of group.querySelectorAll("*")) {
    if (typeof e.isPointInFill !== "function" || e.closest("defs, clipPath, mask, pattern")) continue;
    const st = getComputedStyle(e);
    const o = Number(st.opacity);
    const ctm = e.getScreenCTM();
    if (!ctm || st.display === "none") continue;
    list.push({ e, m: inv.multiply(ctm).inverse(), fill: st.fill !== "none" && o * Number(st.fillOpacity) >= 0.5, stroke: st.stroke !== "none" && o * Number(st.strokeOpacity) >= 0.5 });
  }
  return (x, y) => list.some((q) => {
    const p = new DOMPoint(x, y).matrixTransform(q.m);
    return (q.fill && q.e.isPointInFill(p)) || (q.stroke && q.e.isPointInStroke(p));
  });
}

// Runs every pipe end on to the casing of its symbol. The thin connection stub of the
// drawing is cut out there, so the pipe arrives in full width. A pipe stops where half of
// its width has met the casing: it never runs over a part of the symbol.
// Returns { open, cuts }: the open ends and the parts to cut away (dspCut).
async function dspConnect(plan, svg, pause) {
  const open = [];
  const groups = new Map();
  for (const g of svg.querySelectorAll(".p-symbols > g")) groups.set(g.getAttribute("data-id"), g);
  const cuts = new Map();
  const tests = new Map();
  const symOf = new Map(plan.art.symbols.map((s) => [s.id, s]));
  for (const p of plan.art.pipes) {
    if (!(await pause())) return null;
    p.draw = p.pts.map((q) => q.slice());
    p.ends.forEach((end, e) => {
      if (!end || !groups.has(end.sym)) return;
      const sym = symOf.get(end.sym);
      if (!tests.has(end.sym)) tests.set(end.sym, dspSolidTest(svg, groups.get(end.sym)));
      const solid = tests.get(end.sym);
      const v = p.draw[e ? p.draw.length - 1 : 0];
      const u = p.draw[e ? p.draw.length - 2 : 1];
      const len = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      const along = [(v[0] - u[0]) / len, (v[1] - u[1]) / len];
      const limit = Math.max(16, 20 * sym.scale);
      const ways = end.n ? [end.n, along] : [along];
      const met = (n, z, w) => solid(v[0] + n[0] * z - n[1] * w, v[1] + n[1] * z + n[0] * w);
      const march = (n, half) => {
        for (let z = 0; z <= limit; z += 0.5) if (half.every((w) => met(n, z, w))) return z;
        return -1;
      };
      // Full width, unless half of it is already stopped well before that. (On a round
      // casing the rest follows within a few pixels.)
      const stop = (n, half) => {
        for (let z = 0; z <= limit; z += 0.5) {
          if (half.reduce((c, w) => c + (met(n, z, w) ? 1 : 0), 0) * 2 < half.length) continue;
          for (let q = z; q <= z + p.width / 2 + 1; q += 0.5) if (half.every((w) => met(n, q, w))) return q;
          return z;
        }
        return -1;
      };
      const h = p.width * 0.38;
      let hit = null;
      for (const half of [[-h, -h / 2, 0, h / 2, h], [0]]) {
        for (const n of ways) {
          const z = stop(n, half);
          if (z >= 0 && !hit) hit = { n, z, wide: half.length > 1 };
        }
        if (hit) break;
      }
      if (!hit) {
        open.push(p.id);
        return;
      }
      if (hit.z <= 0.5 && hit.wide && hit.n[0] * along[0] + hit.n[1] * along[1] < 0.9) {
        // The pipe turns at the port: moving its end would slant the last run.
        const to = [v[0] + hit.n[0] * 1.5, v[1] + hit.n[1] * 1.5];
        if (e) p.draw.push(to);
        else p.draw.unshift(to);
        end.reach = true;
        return;
      }
      if (hit.z <= 0.5 && hit.wide) {
        v[0] += hit.n[0] * 1.5;
        v[1] += hit.n[1] * 1.5;
        end.reach = true;
        return;
      }
      const to = [v[0] + hit.n[0] * (hit.z + 1.5), v[1] + hit.n[1] * (hit.z + 1.5)];
      if (hit.wide) {
        const w = p.width / 2 - 0.3;
        const s = [-hit.n[1] * w, hit.n[0] * w];
        const a = [v[0] - hit.n[0] * 3, v[1] - hit.n[1] * 3];
        // On a round casing only the part in front of the curve is cut away.
        // (A stub that is wide on one side starts at the port itself: cut it off fully.)
        const sides = [-h, h].map((q) => march(hit.n, [q]));
        const depth = Math.min(...sides) > 1 ? Math.min(...sides) : hit.z;
        const b = [v[0] + hit.n[0] * depth, v[1] + hit.n[1] * depth];
        if (!cuts.has(end.sym)) cuts.set(end.sym, []);
        cuts.get(end.sym).push([[a[0] + s[0], a[1] + s[1]], [b[0] + s[0], b[1] + s[1]], [b[0] - s[0], b[1] - s[1]], [a[0] - s[0], a[1] - s[1]]]);
      }
      if (e) p.draw.push(to);
      else p.draw.unshift(to);
      end.reach = true;
    });
  }
  return { open, cuts };
}

function dspCut(plan, svg, cuts) {
  const groups = new Map();
  for (const g of svg.querySelectorAll(".p-symbols > g")) groups.set(g.getAttribute("data-id"), g);
  let n = 0;
  for (const [id, list] of cuts) {
    const clip = svgEl("clipPath", "", { id: "hd-cut-" + n });
    const poly = (a) => a.map((q, i) => (i ? "L" : "M") + svgNum(q[0]) + " " + svgNum(q[1])).join("") + "Z";
    clip.appendChild(svgEl("path", "", { "clip-rule": "evenodd", d: "M-9 -9H" + (plan.width + 9) + "V" + (plan.height + 9) + "H-9Z" + list.map(poly).join("") }));
    svg.insertBefore(clip, svg.firstChild);
    groups.get(id).setAttribute("clip-path", "url(#hd-cut-" + n + ")");
    n++;
  }
}

// Path of a pipe with its bridges; width, joints and the background gap under a crossing.
function dspDrawPipes(plan, layer, color, bg) {
  const num = (v) => svgNum(v);
  const arcs = plan.art.arcs;
  const byId = new Map(plan.art.pipes.map((p) => [p.id, p]));
  const same = (a, b) => Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[1] - b[1]) < 1.5;
  for (const p of plan.art.pipes) {
    let d = "M" + num(p.draw[0][0]) + " " + num(p.draw[0][1]);
    for (let i = 1; i < p.draw.length; i++) {
      const a = p.draw[i - 1];
      const b = p.draw[i];
      if (a[1] === b[1]) {
        const dir = b[0] > a[0] ? 1 : -1;
        const on = arcs.filter((c) => c.bridge && c.over === p.id && c.y === a[1] && (c.x - a[0]) * dir > 0 && (b[0] - c.x) * dir > 0).sort((c, e) => (c.x - e.x) * dir);
        for (const c of on) d += "L" + num(c.x - dir * c.r) + " " + num(c.y) + "A" + c.r + " " + c.r + " 0 0 " + (dir > 0 ? 1 : 0) + " " + num(c.x + dir * c.r) + " " + num(c.y);
      }
      d += "L" + num(b[0]) + " " + num(b[1]);
    }
    const path = svgEl("path", "p-pipe", { "data-id": p.id, d, stroke: color(p), "stroke-width": p.width });
    layer.appendChild(path);
    if (p.dashed) {
      path.setAttribute("stroke-dasharray", num(p.width * 1.7) + " " + num(p.width));
      // A dashed pipe must not end in a gap: its ends at a symbol are solid.
      p.ends.forEach((end, e) => {
        if (!end || !end.reach) return;
        const list = e ? p.draw.slice().reverse() : p.draw;
        let left = p.width * 2.2;
        let ds = "M" + num(list[0][0]) + " " + num(list[0][1]);
        for (let i = 1; i < list.length && left > 0; i++) {
          const len = Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]) || 1;
          const t0 = Math.min(1, left / len);
          ds += "L" + num(list[i - 1][0] + (list[i][0] - list[i - 1][0]) * t0) + " " + num(list[i - 1][1] + (list[i][1] - list[i - 1][1]) * t0);
          left -= len;
        }
        layer.appendChild(svgEl("path", "p-end", { d: ds, stroke: color(p), "stroke-width": p.width }));
      });
    }
    // Two pipes of one colour that meet at their ends get a full corner.
    for (const v of [p.pts[0], p.pts[p.pts.length - 1]]) {
      if (plan.art.pipes.some((o) => o !== p && color(o) === color(p) && [o.pts[0], o.pts[o.pts.length - 1]].some((u) => same(u, v)))) {
        layer.appendChild(svgEl("circle", "", { cx: v[0], cy: v[1], r: p.width / 2, fill: color(p) }));
      }
    }
  }
  for (const c of arcs) {
    const p = byId.get(c.over);
    if (c.bridge) {
      const at = (deg) => [c.x - c.r * Math.cos((deg * Math.PI) / 180), c.y - c.r * Math.sin((deg * Math.PI) / 180)];
      const [a, b] = [at(42), at(138)];
      layer.appendChild(svgEl("path", "", { d: "M" + num(a[0]) + " " + num(a[1]) + "A" + c.r + " " + c.r + " 0 0 1 " + num(b[0]) + " " + num(b[1]), stroke: bg, "stroke-width": c.width + 7 }));
      layer.appendChild(svgEl("path", "p-arc", { d: "M" + (c.x - c.r - 2) + " " + c.y + "H" + (c.x - c.r) + "A" + c.r + " " + c.r + " 0 0 1 " + (c.x + c.r) + " " + c.y + "H" + (c.x + c.r + 2), stroke: color(p), "stroke-width": c.width }));
    } else {
      const w = c.underWidth / 2;
      layer.appendChild(svgEl("path", "", { d: "M" + (c.x - w) + " " + c.y + "H" + (c.x + w), stroke: bg, "stroke-width": c.width + 6 }));
      layer.appendChild(svgEl("path", "p-over", { d: "M" + (c.x - w - 3) + " " + c.y + "H" + (c.x + w + 3), stroke: color(p), "stroke-width": c.width }));
    }
  }
}

// Contrast of a pipe's own colour against the picture below which it is reported.
const DSP_CONTRAST = 2;

// The theme variables of the card with the colours of one picture.
function dspThemeVars(look) {
  const c = DSP_THEME[look];
  return {
    "--primary-text-color": c.ink, "--secondary-text-color": c.muted, "--disabled-text-color": c.muted, "--divider-color": c.line,
    "--primary-background-color": c.bg, "--secondary-background-color": c.plate, "--card-background-color": c.bg, "--ha-card-background": c.bg,
  };
}

// Resolves the pipes' own colours (names, var()) for one picture. Returns { colors, faint }:
// faint = ids of the pipes that can hardly be seen on its background.
function dspColors(plan, host, look) {
  const colors = {};
  const faint = [];
  const probe = document.createElement("span");
  const vars = dspThemeVars(look);
  for (const k of Object.keys(vars)) probe.style.setProperty(k, vars[k]);
  host.appendChild(probe);
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const light = (fill) => {
    ctx.fillStyle = DSP_THEME[look].bg;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 1, 1);
    const q = Array.from(ctx.getImageData(0, 0, 1, 1).data).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4)));
    return 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2] + 0.05;
  };
  const back = light(DSP_THEME[look].bg);
  for (const p of plan.art.pipes) {
    if (!p.color) continue;
    probe.style.color = "";
    probe.style.color = p.color;
    const name = /^var\((--[\w-]+)\)$/.exec(p.color);
    const c = name && !getComputedStyle(probe).getPropertyValue(name[1]).trim() ? "" : getComputedStyle(probe).color;
    if (!probe.style.color || !/^(rgb|color|hsl|#|lab|lch|oklab|oklch)/.test(c)) continue;
    colors[p.id] = c;
    const own = light(c);
    if (Math.max(own, back) / Math.min(own, back) < DSP_CONTRAST) faint.push(p.id);
  }
  probe.remove();
  return { colors, faint };
}

function dspCanvasMeasure() {
  const ctx = document.createElement("canvas").getContext("2d");
  return (text, px, bold) => {
    ctx.font = (bold ? "700 " : "400 ") + px + "px " + DSP_FONT;
    return ctx.measureText(text).width;
  };
}

// Characters that XML does not allow; a drawing with one would not load as a picture.
const DSP_NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

// Gives the page its turn when the last one is over 20 ms old; false = not wanted any more.
function dspPause(wanted) {
  let last = Date.now();
  return async () => {
    if (Date.now() - last > 20) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = Date.now();
    }
    return !wanted || wanted();
  };
}

// Colour of every state character in the user's theme, as #rrggbb.
function dspStateColors(svg, look) {
  const out = {};
  const probe = svgEl("g");
  svg.appendChild(probe);
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  for (const name of Object.keys(DISPLAY_LOOK_CHARS)) {
    probe.style.color = "var(--hd-c-" + (name === "defrost" ? "cooling" : name) + ")";
    ctx.fillStyle = DSP_THEME[look].bg;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.fillRect(0, 0, 1, 1);
    out[DISPLAY_LOOK_CHARS[name]] = "#" + Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3).map((v) => (v < 16 ? "0" : "") + v.toString(16)).join("");
  }
  probe.remove();
  return out;
}

async function dspRaster(plan, source) {
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error("picture"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
  });
  const canvas = document.createElement("canvas");
  canvas.width = plan.width;
  canvas.height = plan.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, plan.width, plan.height);
  return { canvas, ctx };
}

function dspDrawTexts(plan, ctx, look) {
  for (const x of plan.art.texts) {
    ctx.font = (x.bold ? "700 " : "400 ") + x.px + "px " + DSP_FONT;
    ctx.fillStyle = DSP_THEME[look].muted;
    ctx.fillText(x.text, x.x, x.y);
  }
}

function dspPng(canvas) {
  const url = canvas.toDataURL("image/png");
  const base64 = url.slice(url.indexOf(",") + 1);
  return { url, base64, bytes: (base64.length / 4) * 3 - /=*$/.exec(base64)[0].length };
}

// The number of the symbol's slot + 1 at every picture point; in an overlap the smaller
// symbol wins (a fan inside an air handling unit).
function dspTintLabels(plan) {
  const out = new Uint8Array(plan.width * plan.height);
  const area = (b) => (b.x1 - b.x0) * (b.y1 - b.y0);
  for (const s of plan.art.symbols.filter((q) => dspTinted(plan, q)).sort((a, b) => area(b.box) - area(a.box))) {
    const x0 = Math.max(0, Math.floor(s.box.x0) - 3);
    const x1 = Math.min(plan.width, Math.ceil(s.box.x1) + 3);
    for (let y = Math.max(0, Math.floor(s.box.y0) - 3); y < Math.min(plan.height, Math.ceil(s.box.y1) + 3); y++) out.fill(s.slot + 1, y * plan.width + x0, y * plan.width + x1);
  }
  return out;
}

// The state-coloured part of a picture, from the same drawing with a black and a white state
// colour: `tint` (the black one) and `mask` (what the white one adds, and whose it is).
// The colours of a drawing only add up, so any state colour follows from these two.
async function dspTintOf(plan, source, labels, look) {
  const withMask = look === "dark";
  const draw = async (color) => {
    const out = await dspRaster(plan, source.replace("</style>", ".hd-pic .p-tint { --hd-act: " + color + "; color: " + color + "; }</style>"));
    // A label that found no free place may cover a symbol: no state colour over it.
    dspDrawTexts(plan, out.ctx, look);
    return out;
  };
  const black = await draw("#000000");
  const white = await draw("#ffffff");
  const size = [0, 0, plan.width, plan.height];
  const k = black.ctx.getImageData(...size);
  const w = white.ctx.getImageData(...size);
  for (let i = 0, n = 0; n < labels.length; i += 4, n++) {
    const level = labels[n] ? Math.max(0, w.data[i] - k.data[i], w.data[i + 1] - k.data[i + 1], w.data[i + 2] - k.data[i + 2]) : 0;
    if (!level) k.data[i] = k.data[i + 1] = k.data[i + 2] = 0;
    w.data[i] = level;
    w.data[i + 1] = level ? labels[n] : 0;
    w.data[i + 2] = 0;
  }
  black.ctx.putImageData(k, 0, 0);
  if (withMask) white.ctx.putImageData(w, 0, 0);
  return { tint: Object.assign(dspPng(black.canvas), { data: k.data }), mask: withMask ? Object.assign(dspPng(white.canvas), { data: w.data }) : null };
}

// The picture as the integration gives it to the display in the current states (preview).
function displayTinted(plan, pics, look, states) {
  const pic = pics[look];
  if (!pics.mask) return pic.url;
  const paint = plan.slots.map((s) => {
    const c = s.k === "M" ? pic.colors[displayBody(s, states)] : null;
    return c ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null;
  });
  const canvas = document.createElement("canvas");
  canvas.width = plan.width;
  canvas.height = plan.height;
  const ctx = canvas.getContext("2d");
  const out = new ImageData(new Uint8ClampedArray(pic.data), plan.width, plan.height);
  const mask = pics.mask.data;
  for (let i = 0; i < mask.length; i += 4) {
    const c = mask[i + 1] ? paint[mask[i + 1] - 1] : null;
    if (c) for (let q = 0; q < 3; q++) out.data[i + q] = displayTint(pic.tint.data[i + q], mask[i], c[q]);
  }
  ctx.putImageData(out, 0, 0);
  return canvas.toDataURL("image/png");
}

// Draws one picture. Returns { look, url, base64, bytes, width, height }, null when stopped.
// `ends`: result of dspConnect from the other picture (the geometry is the same).
async function dspRenderOne(plan, look, host, ends, pause, labels) {
  const { colors, faint } = dspColors(plan, host, look);
  const { svg, pipes, color } = dspBuildSvg(plan, look, colors);
  if (!(await pause())) return null;
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:fixed;left:-20000px;top:0;width:" + plan.width + "px;height:" + plan.height + "px;pointer-events:none;";
  const root = box.attachShadow({ mode: "open" });
  root.appendChild(svg);
  host.appendChild(box);
  let states = null;
  try {
    states = dspStateColors(svg, look);
    dspUprightTexts(plan, svg);
    if (!ends) ends = await dspConnect(plan, svg, pause);
    if (!ends) return null;
    dspCut(plan, svg, ends.cuts);
    dspDrawPipes(plan, pipes, color, DSP_THEME[look].bg);
  } finally {
    box.remove();
  }
  if (!(await pause())) return null;
  const source = new XMLSerializer().serializeToString(svg).replace(DSP_NOT_XML, "");
  const { canvas, ctx } = await dspRaster(plan, source);
  dspDrawTexts(plan, ctx, look);
  const pic = Object.assign(dspPng(canvas), { look, width: plan.width, height: plan.height, faint, ends });
  if (!labels) return pic;
  if (!(await pause())) return null;
  const { tint, mask } = await dspTintOf(plan, source, labels, look);
  return Object.assign(pic, { tint, mask, colors: states, data: ctx.getImageData(0, 0, plan.width, plan.height).data });
}

// Both pictures: { dark, light, open, mask }; `mask` is null without state colours, which
// are left out (plan.tinted) when they would be too large to send. `wanted`: answers false when the result is not
// needed any more (then null is returned).
async function displayRender(plan, host, wanted) {
  const pause = dspPause(wanted);
  const labels = plan.tinted ? dspTintLabels(plan) : null;
  const dark = await dspRenderOne(plan, "dark", host, null, pause, labels);
  const light = dark && (await dspRenderOne(plan, "light", host, dark.ends, pause, labels));
  if (light && labels && [dark.tint, light.tint, dark.mask].some((p) => p.bytes > DISPLAY_LIMITS.tint)) {
    plan.tinted = false;
    plan.warnings.push({ code: "tint_left", count: 1, ids: ["-"] });
    return displayRender(plan, host, wanted);
  }
  return light && { dark, light, open: dark.ends.open, mask: dark.mask || null };
}

// ---- preview of the live layer ----

const DSP_TONE = { r: "#4CAF50", o: "#4CAF50", f: "#F44336", w: "#FFC107", m: "#039be5", h: "#FB8C00", c: "#1e88e5", d: "#1e88e5", u: "#787878", x: "#787878", z: "#787878", i: "#787878", 0: "#787878" };
const DSP_GLYPH = { r: "▶", x: "■", f: "!", w: "!", m: "M", u: "?", h: "H", c: "C", d: "D", i: "–", 0: "○", o: "O", z: "Z" };

// Sample live layer over a picture, with the current states.
function displayPreview(plan, look, states) {
  const c = DSP_THEME[look];
  const svg = svgEl("svg", "dsp-live", { viewBox: "0 0 " + plan.width + " " + plan.height, "aria-hidden": "true" });
  const text = (x, y, px, fill, s, anchor, bold) => svgText("text", "", s, { x, y: svgNum(y + px * 0.35), "font-size": px, "font-weight": bold ? 700 : 400, "font-family": DSP_FONT, fill, "text-anchor": anchor });
  const mark = (x, y, r, st) => {
    const g = svgEl("g", "dsp-mark", { "data-state": st });
    g.appendChild(svgEl("circle", "", { cx: x, cy: y, r, fill: DSP_TONE[st] || c.muted, stroke: c.bg, "stroke-width": 1.5 }));
    g.appendChild(text(x, y, r * 1.2, st === "w" ? "#1B1B1B" : "#FFFFFF", DSP_GLYPH[st] || "", "middle", true));
    return g;
  };
  for (const s of plan.slots) {
    const v = displayEval(s, states, plan.decimal);
    if (s.k === "V") {
      const px = DISPLAY_FONT[s.size];
      const y = s.y + DISPLAY_LINE[s.size] / 2 - 1;
      const lead = v.state === "-" ? 0 : DISPLAY_LEAD;
      const label = displayWireText(v.text);
      const node = text(s.align === "l" ? s.x + lead : s.align === "r" ? s.x + s.w : s.x + (s.w + lead) / 2, y, px, c.ink, label, s.align === "l" ? "start" : s.align === "r" ? "end" : "middle", false);
      svg.appendChild(node);
      if (lead) {
        const w = dspCanvasMeasure()(label, px, false);
        svg.appendChild(mark(s.align === "l" ? s.x + 7 : (s.align === "r" ? s.x + s.w - w : s.x + (s.w + lead - w) / 2) - 11, y, 7, v.state));
      }
    } else if (s.k === "M") {
      const keep = !plan.tinted || v.state === "m" || v.state === "f" || v.state === "w" || v.state === "u";
      if (keep && v.state !== "-") svg.appendChild(mark(s.x, s.y, 12, v.state));
    } else if (s.k === "P") {
      svg.appendChild(svgEl("rect", "", { x: s.x, y: s.y, width: s.w, height: 8, rx: 4, fill: c.line, stroke: c.muted }));
      if (v.text) svg.appendChild(svgEl("rect", "", { x: s.x, y: s.y, width: svgNum((s.w * Number(v.text)) / 100), height: 8, rx: 4, fill: "#0A93D2" }));
    } else if (s.k === "F") {
      if (v.state === "r") {
        const turn = { e: 0, s: 90, w: 180, n: 270 }[s.dir];
        svg.appendChild(svgEl("path", "dsp-flow", { d: "M9 0L-7 -9V9Z", transform: "translate(" + s.x + " " + s.y + ") rotate(" + turn + ")", fill: "#FFFFFF", stroke: "#1B1B1B", "stroke-width": 2 }));
      }
    } else if (s.k === "A") {
      const on = v.state === "f";
      const g = svgEl("g", "", { transform: "translate(" + s.x + " " + s.y + ")", fill: on ? "#F44336" : c.muted });
      g.appendChild(svgEl("path", "", { d: "M0 -11C1.2 -11 2 -10.3 2 -9.3C5.3 -8.4 7.2 -5.6 7.2 -1.8V3L9.6 6.2V7.6H-9.6V6.2L-7.2 3V-1.8C-7.2 -5.6 -5.3 -8.4 -2 -9.3C-2 -10.3 -1.2 -11 0 -11ZM-2.8 9.4A2.8 2.8 0 0 0 2.8 9.4Z" }));
      svg.appendChild(g);
      if (on) svg.appendChild(text(s.x + 16, s.y, 18, "#F44336", v.text, "start", true));
    }
  }
  return svg;
}
