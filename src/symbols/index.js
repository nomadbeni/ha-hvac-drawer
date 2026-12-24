// Symbol registry. Symbols are original SVG drawings (static markup only).
// A def: { size:[w,h], ports:[{name,x,y,dir}], position:boolean, draw(params) -> markup string }.
const SYMBOLS = Object.create(null);
const SYMBOL_STYLES = ["flat", "modern", "illustrated"];
const SYMBOL_STYLE_DRAWS = Object.create(null);

function registerSymbol(type, def) {
  if (typeof type !== "string" || !/^[a-z0-9_]+$/.test(type)) return;
  if (!def || typeof def.draw !== "function") return;
  SYMBOLS[type] = Object.freeze({
    size: def.size,
    ports: def.ports || [],
    position: def.position === true,
    draw: def.draw,
    portsFor: def.portsFor, // optional: ports depending on params, see symbolPorts
    sizeFor: def.sizeFor, // optional: size depending on params, see symbolSize
    initParams: def.initParams, // optional: params of a newly added symbol
    previewParams: def.previewParams, // optional: params of the palette picture
  });
}

// Registers an alternate visual style drawing for a built-in symbol type.
// Sizes, ports and parameters stay identical to the base symbol definition.
function registerSymbolStyle(style, type, drawFn) {
  if (typeof style !== "string" || SYMBOL_STYLES.indexOf(style) < 0 || style === "flat") return;
  if (typeof type !== "string" || !/^[a-z0-9_]+$/.test(type)) return;
  if (typeof drawFn !== "function") return;
  if (!SYMBOL_STYLE_DRAWS[style]) SYMBOL_STYLE_DRAWS[style] = Object.create(null);
  SYMBOL_STYLE_DRAWS[style][type] = drawFn;
}

// Custom (user SVG) symbols are per card configuration: whoever builds or
// edits a drawing activates its definitions around the work and restores the
// previous scope afterwards (see useCustomSymbols).
let CUSTOM_SCOPE = null;

function useCustomSymbols(defs) {
  const prev = CUSTOM_SCOPE;
  CUSTOM_SCOPE = defs || null;
  return prev;
}

function symbolDef(type) {
  if (typeof type !== "string") return null;
  if (CUSTOM_SCOPE && Object.prototype.hasOwnProperty.call(CUSTOM_SCOPE, type)) return CUSTOM_SCOPE[type];
  return Object.prototype.hasOwnProperty.call(SYMBOLS, type) ? SYMBOLS[type] : null;
}

// Connection ports of a symbol with its own params (the manifold's follow the
// circuit count). Use this instead of def.ports wherever an element is at hand.
function symbolPorts(type, params) {
  const def = symbolDef(type);
  if (!def || !Array.isArray(def.ports)) return [];
  return typeof def.portsFor === "function" ? def.portsFor(params) : def.ports;
}

// Drawing size of a symbol with its own params (a same-side manifold grows with
// the circuit count). Use this instead of def.size wherever an element is at hand.
function symbolSize(type, params) {
  const def = symbolDef(type);
  if (!def || !Array.isArray(def.size)) return [40, 40];
  return typeof def.sizeFor === "function" ? def.sizeFor(params) : def.size;
}

// Manifold layouts. Without params.layout: branches on both sides (flow up, return
// down), 2..8 circuits; kept as it is for existing drawings. "same_side": every branch
// points up, 2..16 circuits, room for a fan coil between flow and return.
const MANIFOLD_CIRCUITS = Object.freeze({ min: 2, max: 8, maxSameSide: 16, def: 4 });

function manifoldSameSide(params) {
  return !!params && params.layout === "same_side";
}

function manifoldMaxCircuits(params) {
  return manifoldSameSide(params) ? MANIFOLD_CIRCUITS.maxSameSide : MANIFOLD_CIRCUITS.max;
}

// Circuit count: params.circuits rounded and clamped to the range of the layout, else 4.
function manifoldCircuits(params) {
  const n = toNumber(params && params.circuits);
  return n === null ? MANIFOLD_CIRCUITS.def : clamp(Math.round(n), MANIFOLD_CIRCUITS.min, manifoldMaxCircuits(params));
}

// Geometry of the same-side manifold, shared by the three styles. A circuit is 120 wide:
// flow, 80 (the width of a fan coil or radiator), return, 40 to the next flow.
// side: where the main pipes connect. supply / ret: [x0, x1] of the headers.
function manifoldRow(params) {
  const n = manifoldCircuits(params);
  const half = n * 60;
  const right = params.side === "right";
  const mid = [];
  for (let i = 0; i < n; i++) mid.push((i - (n - 1) / 2) * 120);
  const flow = mid.map((x) => x - 40);
  const back = mid.map((x) => x + 40);
  const span = (xs) => (right ? [xs[0] - 8, half] : [-half, xs[n - 1] + 8]);
  return { n, half, right, mid, flow, back, top: -40, ySupply: -10, yReturn: 30, supply: span(flow), ret: span(back) };
}

// Returns static SVG markup for a symbol type in the requested style, falling
// back to the base ("flat") drawing when the style has no override or for
// custom user symbols.
function symbolDraw(type, params, style) {
  const def = symbolDef(type);
  if (!def) return "";
  if (style && style !== "flat" && !(CUSTOM_SCOPE && Object.prototype.hasOwnProperty.call(CUSTOM_SCOPE, type))) {
    const map = SYMBOL_STYLE_DRAWS[style];
    if (map && Object.prototype.hasOwnProperty.call(map, type)) {
      return map[type](params || {});
    }
  }
  return def.draw(params || {});
}

function SYMBOL_TYPES() {
  return Object.keys(SYMBOLS).sort();
}

// Types defined by the active custom scope (sorted).
function CUSTOM_TYPES() {
  return CUSTOM_SCOPE ? Object.keys(CUSTOM_SCOPE).sort() : [];
}
