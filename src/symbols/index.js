// Symbol registry. Symbols are original SVG drawings (static markup only).
// A def: { size:[w,h], ports:[{name,x,y,dir}], position:boolean, draw(params) -> markup string }.
const SYMBOLS = Object.create(null);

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

function SYMBOL_TYPES() {
  return Object.keys(SYMBOLS).sort();
}

// Types defined by the active custom scope (sorted).
function CUSTOM_TYPES() {
  return CUSTOM_SCOPE ? Object.keys(CUSTOM_SCOPE).sort() : [];
}
