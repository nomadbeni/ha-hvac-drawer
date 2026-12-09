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
