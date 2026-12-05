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

function symbolDef(type) {
  return typeof type === "string" && Object.prototype.hasOwnProperty.call(SYMBOLS, type) ? SYMBOLS[type] : null;
}

function SYMBOL_TYPES() {
  return Object.keys(SYMBOLS).sort();
}
