// User-supplied SVG symbols (M4). The SVG text is NEVER inserted as given:
// a small XML subset parser builds a tree, every element and attribute is
// checked against an allow-list, and the markup is re-serialised from the
// checked values only. Anything not on the list is dropped (and reported).
// No DOM is used, so this runs (and is unit-tested) in node.

const CUSTOM_MAX_BYTES = 32768;
const CUSTOM_MAX_NODES = 400;
const CUSTOM_MAX_DEPTH = 12;
const CUSTOM_MAX_TEXT = 40;
const CUSTOM_MAX_SYMBOLS = 30;
const CUSTOM_PREFIX = "custom_";
const CUSTOM_ID_RE = /^[a-z0-9_]{1,40}$/;

const CUSTOM_ELEMENTS = ["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan"];

const CUSTOM_NUM_RE = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?(?:px)?$/;
const CUSTOM_COLOR_RES = [
  /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,
  /^(?:rgb|rgba|hsl|hsla)\(\s*[-0-9.,%\s/]{1,60}\)$/,
  /^[a-zA-Z]{3,20}$/,
];
const CUSTOM_VAR_RE = /^var\(--hd-[a-z0-9-]{1,30}\)$/;
// Keywords of the card palette, usable instead of colours.
const CUSTOM_KEYWORDS = {
  active: "var(--hd-act, var(--hd-k-gray))",
  ink: "var(--hd-ink)",
  text: "var(--hd-ink2)",
  body: "var(--hd-body)",
  body2: "var(--hd-body2)",
  white: "var(--hd-white)",
  stub: "var(--hd-stub)",
};
const CUSTOM_NUM_ATTRS = ["x", "y", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2", "width", "height", "stroke-width", "font-size", "stroke-miterlimit"];
const CUSTOM_UNIT_ATTRS = ["opacity", "fill-opacity", "stroke-opacity"];
const CUSTOM_ENUMS = {
  "stroke-linecap": ["butt", "round", "square"],
  "stroke-linejoin": ["miter", "round", "bevel"],
  "fill-rule": ["nonzero", "evenodd"],
  "text-anchor": ["start", "middle", "end"],
  "font-weight": ["normal", "bold", "400", "500", "600", "700"],
  "font-family": ["sans-serif", "serif", "monospace"],
};

function customNum(v) {
  const s = String(v).trim();
  if (!CUSTOM_NUM_RE.test(s)) return null;
  const n = parseFloat(s);
  return Number.isFinite(n) && Math.abs(n) <= 100000 ? Math.round(n * 1000) / 1000 : null;
}

function customPaint(v) {
  const s = String(v).trim();
  if (s === "none") return "none";
  if (s === "currentColor") return CUSTOM_KEYWORDS.active;
  if (Object.prototype.hasOwnProperty.call(CUSTOM_KEYWORDS, s)) return CUSTOM_KEYWORDS[s];
  if (s === "var(--hd-act)") return CUSTOM_KEYWORDS.active;
  if (CUSTOM_VAR_RE.test(s)) return s;
  for (const re of CUSTOM_COLOR_RES) if (re.test(s)) return s;
  return null;
}

// Validates one attribute; returns { style: "fill:...", paint: [name, val] } | { attr: [name, value] } | null.
function customAttr(el, name, raw) {
  const v = String(raw);
  if (v.length > 4000) return null;
  if (name === "fill" || name === "stroke") {
    const c = customPaint(v);
    return c === null ? null : { style: name + ":" + c, paint: [name, c] };
  }
  if (CUSTOM_NUM_ATTRS.indexOf(name) >= 0) {
    const n = customNum(v);
    return n === null ? null : { attr: [name, String(n)] };
  }
  if (CUSTOM_UNIT_ATTRS.indexOf(name) >= 0) {
    const n = customNum(v);
    return n === null ? null : { attr: [name, String(Math.max(0, Math.min(1, n)))] };
  }
  if (Object.prototype.hasOwnProperty.call(CUSTOM_ENUMS, name)) {
    const s = v.trim();
    return CUSTOM_ENUMS[name].indexOf(s) >= 0 ? { attr: [name, s] } : null;
  }
  if (name === "d") return /^[MmLlHhVvCcSsQqTtAaZz0-9eE+\-.,\s]*$/.test(v) ? { attr: [name, v.trim()] } : null;
  if (name === "points") return v.length <= 2000 && /^[0-9eE+\-.,\s]*$/.test(v) ? { attr: [name, v.trim()] } : null;
  if (name === "stroke-dasharray") return /^[0-9.,\s]{1,80}$/.test(v) ? { attr: [name, v.trim()] } : null;
  if (name === "transform") {
    return v.length <= 200 && /^(?:\s*(?:translate|scale|rotate|skewX|skewY|matrix)\s*\(\s*[-+0-9.eE,\s]*\)\s*,?)*\s*$/.test(v)
      ? { attr: [name, v.trim()] }
      : null;
  }
  // Only the card's own spin hook is allowed as a class.
  if (name === "class") return v.trim() === "hd-spin" ? { attr: [name, "hd-spin"] } : null;
  return null;
}

const CUSTOM_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function customDecode(s) {
  return s.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z]{2,6});/g, (m, e) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return cp >= 32 && cp < 0xd800 ? String.fromCharCode(cp) : "";
    }
    return Object.prototype.hasOwnProperty.call(CUSTOM_ENTITIES, e) ? CUSTOM_ENTITIES[e] : "";
  });
}

function customEsc(s) {
  return String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
}

function customByteLength(s) {
  if (typeof TextEncoder === "function") return new TextEncoder().encode(s).length;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

// Tokenises and builds { name, attrs, children } (text nodes: strings).
// Returns { error } or { root, removed }.
function customParse(text) {
  let s = String(text);
  if (customByteLength(s) > CUSTOM_MAX_BYTES) return { error: "too_big" };
  s = s.replace(/^\uFEFF/, "");
  if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[/i.test(s)) return { error: "forbidden_construct" };
  s = s.replace(/^\s*<\?xml[^>]*\?>/, "").replace(/<!--[\s\S]*?-->/g, "");
  if (/<\?/.test(s) || s.indexOf("<!") >= 0) return { error: "forbidden_construct" };
  const removed = [];
  const note = (n) => {
    if (removed.indexOf(n) < 0 && removed.length < 20) removed.push(n);
  };
  const stack = [];
  let root = null;
  let skip = 0; // depth inside a dropped element
  let nodes = 0;
  const tagRe = /<(\/?)([A-Za-z][-A-Za-z0-9_:.]*)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y;
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    const chunk = s.slice(i, lt < 0 ? s.length : lt);
    if (chunk.trim() && stack.length && !skip) {
      const top = stack[stack.length - 1];
      if (top.name === "text" || top.name === "tspan") top.children.push(customDecode(chunk));
    } else if (chunk.trim() && !stack.length) return { error: "bad_xml" };
    if (lt < 0) break;
    tagRe.lastIndex = lt;
    const m = tagRe.exec(s);
    if (!m) return { error: "bad_xml" };
    i = tagRe.lastIndex;
    const closing = m[1] === "/";
    const name = m[2];
    const selfClose = m[4] === "/";
    if (closing) {
      if (skip) {
        skip--;
        continue;
      }
      const top = stack.pop();
      if (!top || top.name !== name) return { error: "bad_xml" };
      continue;
    }
    if (skip || CUSTOM_ELEMENTS.indexOf(name) < 0 || (!stack.length && name !== "svg") || (stack.length && name === "svg")) {
      if (!stack.length && !root && name !== "svg") return { error: "no_svg" };
      note(name);
      if (!selfClose) skip++;
      continue;
    }
    if (++nodes > CUSTOM_MAX_NODES) return { error: "too_many_nodes" };
    if (stack.length >= CUSTOM_MAX_DEPTH) return { error: "too_deep" };
    const attrs = [];
    const seen = Object.create(null);
    const attrRe = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let a;
    while ((a = attrRe.exec(m[3]))) {
      const an = a[1];
      if (seen[an]) return { error: "bad_xml" };
      seen[an] = true;
      attrs.push([an, customDecode(a[2] !== undefined ? a[2] : a[3])]);
    }
    const el = { name, attrs, children: [] };
    if (stack.length) stack[stack.length - 1].children.push(el);
    else if (root) return { error: "bad_xml" };
    else root = el;
    if (!selfClose) stack.push(el);
  }
  if (stack.length || skip) return { error: "bad_xml" };
  if (!root) return { error: "no_svg" };
  return { root, removed };
}

function customSerialize(el, removed, svgRootAttrs) {
  const asSvg = !!svgRootAttrs;
  const style = [];
  const attrs = svgRootAttrs && el.name === "svg" ? svgRootAttrs.slice() : [];
  for (const [n, v] of el.attrs) {
    if (el.name === "svg" && (n === "viewBox" || n === "width" || n === "height" || n === "xmlns")) continue;
    const r = customAttr(el, n, v);
    if (!r) {
      const harmless = n === "version" || n === "id" || n === "xml:space" || n.indexOf("xmlns") === 0;
      if (removed && !(el.name === "svg" && harmless) && removed.indexOf("@" + n) < 0 && removed.length < 20) removed.push("@" + n);
      continue;
    }
    if (r.style) {
      if (asSvg) {
        const pv = r.paint[1] === CUSTOM_KEYWORDS.active ? "active" : r.paint[1];
        attrs.push(r.paint[0] + '="' + customEsc(pv) + '"');
      } else style.push(r.style);
    } else attrs.push(r.attr[0] + '="' + customEsc(r.attr[1]) + '"');
  }
  const tag = el.name === "svg" ? (asSvg ? "svg" : "g") : el.name;
  const open = "<" + tag + (attrs.length ? " " + attrs.join(" ") : "") + (style.length ? ' style="' + style.join(";") + '"' : "");
  const inner = el.children
    .map((c) => (typeof c === "string" ? customEsc(c.trim().replace(/\s+/g, " ").slice(0, CUSTOM_MAX_TEXT)) : customSerialize(c, removed, asSvg ? [] : null)))
    .join("");
  return inner ? open + ">" + inner + "</" + tag + ">" : open + "/>";
}

// Sanitises SVG text. Options: { width, height } override the size.
// Returns { ok:true, size:[w,h], markup, cleanSvg, removed:[...] } or { ok:false, code }.
// `markup` is centred on (0,0) like every built-in symbol drawing;
// `cleanSvg` is a canonical standalone <svg> built only from checked values.
function sanitizeSvg(text, opts) {
  if (typeof text !== "string" || !text.trim()) return { ok: false, code: "empty" };
  const p = customParse(text);
  if (p.error) return { ok: false, code: p.error };
  const root = p.root;
  const get = (n) => {
    const a = root.attrs.find((x) => x[0] === n);
    return a ? a[1] : null;
  };
  let vb = [0, 0, 0, 0];
  const vbRaw = get("viewBox");
  if (vbRaw !== null) {
    const parts = vbRaw.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every((x) => Number.isFinite(x) && Math.abs(x) <= 100000) && parts[2] > 0 && parts[3] > 0) vb = parts;
    else return { ok: false, code: "bad_viewbox" };
  }
  const o = opts || {};
  let w = o.width !== undefined && o.width !== null ? toNumber(o.width) : customNum(get("width") || "");
  let h = o.height !== undefined && o.height !== null ? toNumber(o.height) : customNum(get("height") || "");
  if (vb[2] === 0 && (w === null || h === null)) return { ok: false, code: "no_size" };
  if (w === null) w = h !== null && vb[3] ? (h * vb[2]) / vb[3] : vb[2];
  if (h === null) h = w && vb[2] ? (w * vb[3]) / vb[2] : vb[3];
  if (!(w >= 4 && w <= 400 && h >= 4 && h <= 400)) return { ok: false, code: "bad_size" };
  if (vb[2] === 0) vb = [0, 0, w, h];
  const removed = p.removed.slice();
  const body = customSerialize(root, removed, null);
  const fx = (n) => String(Math.round(n * 1000) / 1000);
  const sw = Math.round(w * 100) / 100;
  const sh = Math.round(h * 100) / 100;
  const cleanSvg = customSerialize(root, null, [
    'xmlns="http://www.w3.org/2000/svg"',
    'viewBox="' + vb.map(fx).join(" ") + '"',
    'width="' + fx(sw) + '"',
    'height="' + fx(sh) + '"',
  ]);
  if (customByteLength(cleanSvg) > CUSTOM_MAX_BYTES) return { ok: false, code: "too_big" };
  const tf =
    "translate(" + fx(-w / 2) + " " + fx(-h / 2) + ") scale(" + fx(w / vb[2]) + " " + fx(h / vb[3]) + ") translate(" + fx(-vb[0]) + " " + fx(-vb[1]) + ")";
  // Default fill follows the card ink so drawings stay visible on dark themes.
  const markup = '<g transform="' + tf + '" style="fill:var(--hd-ink)"><g' + body.slice(2);
  return { ok: true, size: [sw, sh], markup: markup + "</g>", cleanSvg, removed };
}

function customPorts(errors, path, raw) {
  const out = [];
  if (raw === undefined || raw === null) return out;
  if (!Array.isArray(raw)) {
    cfgErr(errors, path, "bad_list", { field: "ports" });
    return out;
  }
  if (raw.length > 8) cfgErr(errors, path, "too_many", { max: 8 });
  const used = Object.create(null);
  raw.slice(0, 8).forEach((p, i) => {
    const x = isPlainObject(p) ? toNumber(p.x) : null;
    const y = isPlainObject(p) ? toNumber(p.y) : null;
    const ok = isPlainObject(p) && typeof p.name === "string" && /^[a-z0-9_]{1,16}$/.test(p.name) && !used[p.name] &&
      x !== null && y !== null && Math.abs(x) <= 500 && Math.abs(y) <= 500;
    if (!ok) return cfgErr(errors, path + "[" + i + "]", "bad_value", { field: "ports" });
    if (p.dir !== undefined && ["n", "e", "s", "w"].indexOf(p.dir) < 0) {
      cfgErr(errors, path + "[" + i + "].dir", "bad_value", { field: "dir" });
    }
    used[p.name] = true;
    out.push({ name: p.name, x: x, y: y, dir: ["n", "e", "s", "w"].indexOf(p.dir) >= 0 ? p.dir : "e" });
  });
  return out;
}

// Normalises the `custom_symbols` list. Returns a null-prototype map
// type -> def ({size, ports, position, draw, label, custom:true}).
function normalizeCustomSymbols(errors, raw) {
  const defs = Object.create(null);
  if (raw === undefined || raw === null) return defs;
  if (!Array.isArray(raw)) {
    cfgErr(errors, "custom_symbols", "bad_list", { field: "custom_symbols" });
    return defs;
  }
  if (raw.length > CUSTOM_MAX_SYMBOLS) cfgErr(errors, "custom_symbols", "too_many", { max: CUSTOM_MAX_SYMBOLS });
  raw.slice(0, CUSTOM_MAX_SYMBOLS).forEach((it, i) => {
    const path = "custom_symbols[" + i + "]";
    if (!isPlainObject(it)) return cfgErr(errors, path, "bad_element");
    if (typeof it.id !== "string" || !CUSTOM_ID_RE.test(it.id)) return cfgErr(errors, path + ".id", "bad_custom_id");
    const type = CUSTOM_PREFIX + it.id;
    if (defs[type]) return cfgErr(errors, path + ".id", "dup_id", { id: it.id });
    const r = sanitizeSvg(it.svg, { width: it.width, height: it.height });
    if (!r.ok) return cfgErr(errors, path + ".svg", "bad_svg", { reason: r.code });
    if (r.removed.length) cfgErr(errors, path + ".svg", "svg_removed", { items: r.removed.join(", ") });
    const markup = r.markup;
    defs[type] = Object.freeze({
      size: r.size,
      ports: customPorts(errors, path + ".ports", it.ports),
      position: it.position === true,
      label: typeof it.name === "string" ? it.name.slice(0, 60) : it.id,
      custom: true,
      draw: () => markup,
    });
  });
  return defs;
}
