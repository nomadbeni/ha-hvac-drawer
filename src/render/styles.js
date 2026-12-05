// Card stylesheet. Colours come from Home Assistant theme variables with fallbacks.
// Animations live only inside a no-preference media query and only without .no-anim.

const CARD_CSS = `
:host {
  display: block;
  max-width: 100%;
  --hd-stroke: var(--primary-text-color, #212121);
  --hd-fill: var(--card-background-color, #ffffff);
  --hd-c-running: var(--hd-running-color, var(--success-color, #2e7d32));
  --hd-c-stopped: var(--hd-stopped-color, var(--secondary-text-color, #727272));
  --hd-c-fault: var(--hd-fault-color, var(--error-color, #db4437));
  --hd-c-warning: var(--hd-warning-color, var(--warning-color, #e68a00));
  --hd-c-manual: var(--hd-manual-color, var(--info-color, #039be5));
  --hd-c-unavailable: var(--hd-unavailable-color, var(--disabled-text-color, #9e9e9e));
  --hd-c-open: var(--hd-open-color, var(--success-color, #2e7d32));
  --hd-c-closed: var(--hd-closed-color, var(--secondary-text-color, #727272));
  --hd-c-heating: var(--hd-heating-color, var(--state-climate-heat-color, #ef6c00));
  --hd-c-cooling: var(--hd-cooling-color, var(--state-climate-cool-color, #1e88e5));
  --hd-c-idle: var(--hd-idle-color, var(--secondary-text-color, #727272));
  --hd-c-off: var(--hd-off-color, var(--disabled-text-color, #9e9e9e));
  --hd-focus: var(--primary-color, #03a9f4);
  /* symbol palette: light body and dark outline in every theme (SCADA look) */
  --hd-ink: var(--hd-symbol-ink, #3b4550);
  --hd-ink2: var(--hd-symbol-text, #1f2937);
  /* port stubs sit on the card background, not on the light body: a mid tone
     readable on light and dark themes (about 3.7:1 on white, 4.6:1 on #1c1c1c) */
  --hd-stub: var(--hd-symbol-stub, #7a8794);
  --hd-body: var(--hd-symbol-body, #eef1f4);
  --hd-body2: var(--hd-symbol-body2, #d3d9e0);
  --hd-white: var(--hd-symbol-white, #ffffff);
  /* default colours of the state-coloured part when no state rule applies */
  --hd-k-gray: #98a2ad;
  --hd-k-green: #2bb04a;
  --hd-k-red: #e0393e;
  --hd-k-blue: #2f7fe0;
  --hd-k-yellow: #f2b705;
  --hd-k-orange: #f2711c;
  --hd-k-dhw: #d9473f;
  --hd-k-chw: #2f6fd6;
  --hd-k-tank: #c3cad2;
  --hd-k-teal: #1f9e8a;
  --hd-k-solar: #2d4f86;
  --hd-k-water: #7fb6f0;
  --hd-k-lcd: #d4e7cf;
}
* { box-sizing: border-box; }
.card {
  display: block;
  position: relative;
  overflow: hidden;
  max-width: 100%;
  color: var(--primary-text-color, #212121);
}
div.card {
  background: var(--ha-card-background, var(--card-background-color, #ffffff));
  border-radius: var(--ha-card-border-radius, 12px);
  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
  box-shadow: var(--ha-card-box-shadow, none);
}
.title {
  padding: 12px 16px 0;
  font-size: var(--ha-card-header-font-size, 20px);
  line-height: 1.3;
  color: var(--ha-card-header-color, var(--primary-text-color, #212121));
  overflow-wrap: anywhere;
}
svg.canvas {
  display: block;
  width: 100%;
  height: auto;
  max-width: 100%;
  user-select: none;
  -webkit-user-select: none;
}
.bg { fill: var(--ha-card-background, var(--card-background-color, #ffffff)); }

/* pipes */
.pipe {
  fill: none;
  stroke: var(--hd-medium-generic, var(--secondary-text-color, #727272));
  stroke-linejoin: round;
  stroke-linecap: butt;
}
.pipe[data-medium="supply"] { stroke: var(--hd-medium-supply, #e53935); }
.pipe[data-medium="return"] { stroke: var(--hd-medium-return, #1e88e5); }
.pipe[data-medium="dhw"] { stroke: var(--hd-medium-dhw, #fb8c00); }
.pipe[data-medium="dhw_circ"] { stroke: var(--hd-medium-dhw_circ, #fb8c00); }
.pipe[data-medium="cold"] { stroke: var(--hd-medium-cold, #43a047); }
.pipe[data-medium="gas"] { stroke: var(--hd-medium-gas, #fdd835); }
.pipe[data-medium="refrigerant"] { stroke: var(--hd-medium-refrigerant, #8e24aa); }
.pipe[data-medium="air_supply"] { stroke: var(--hd-medium-air_supply, #26a69a); }
.pipe[data-medium="air_extract"] { stroke: var(--hd-medium-air_extract, #8d6e63); }
.pipe.dashed { stroke-dasharray: 10 6; }
.pipe.unavail { opacity: 0.45; }
.flow {
  fill: none;
  stroke: var(--hd-fill);
  stroke-opacity: 0.7;
  stroke-linejoin: round;
  stroke-dasharray: 3 13;
  stroke-linecap: round;
  display: none;
}
.flow.on { display: inline; }

/* symbols */
.sym { color: var(--hd-stroke); outline: none; }
.sym[data-look="running"] { color: var(--hd-c-running); }
.sym[data-look="stopped"] { color: var(--hd-c-stopped); }
.sym[data-look="fault"] { color: var(--hd-c-fault); }
.sym[data-look="warning"] { color: var(--hd-c-warning); }
.sym[data-look="manual"] { color: var(--hd-c-manual); }
.sym[data-look="unavailable"] { color: var(--hd-c-unavailable); }
.sym[data-look="open"] { color: var(--hd-c-open); }
.sym[data-look="closed"] { color: var(--hd-c-closed); }
.sym[data-look="heating"] { color: var(--hd-c-heating); }
.sym[data-look="cooling"], .sym[data-look="defrost"] { color: var(--hd-c-cooling); }
.sym[data-look="idle"] { color: var(--hd-c-idle); }
.sym[data-look="off"] { color: var(--hd-c-off); }
/* the state colour fills the active part; without a look the symbol keeps its own colour */
.sym:not([data-look="none"]) { --hd-act: currentColor; }
.sym .hd-spin { transform-box: view-box; transform-origin: 0 0; }
.sym.act, .lbl.act, .txt.act { cursor: pointer; }
.sym.act, .lbl.act, .txt.act { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.hit { fill: transparent; stroke: none; }
.focus { display: none; fill: none; stroke: var(--hd-focus); stroke-width: 2.5; stroke-dasharray: 6 3; pointer-events: none; }
.sym:focus-visible .focus { display: inline; }
.lbl:focus-visible, .txt:focus-visible { outline: 2px solid var(--hd-focus); outline-offset: 2px; }
.sym:hover .hit { fill: var(--hd-focus); fill-opacity: 0.07; }

/* overlays (never rotated) */
.ovl > * { display: none; }
.sym[data-fault="1"] .ov-badge-fault { display: inline; }
.sym[data-unavail="1"] .ov-badge-unavail, .sym[data-unavail="1"] .ov-outline { display: inline; }
.sym[data-manual="1"] .ov-badge-manual { display: inline; }
.sym[data-pos="1"] .ov-pos { display: inline; }
.ov-badge circle { stroke: var(--hd-fill); stroke-width: 1.5; }
.ov-badge text { font: 700 12px sans-serif; fill: #ffffff; text-anchor: middle; stroke: none; }
.ov-badge-fault circle { fill: var(--hd-c-fault); }
.sym[data-look="warning"] .ov-badge-fault circle { fill: var(--hd-c-warning); }
.ov-badge-unavail circle { fill: var(--hd-c-unavailable); }
.ov-badge-manual circle { fill: var(--hd-c-manual); }
.ov-badge-manual path { fill: none; stroke: #ffffff; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.ov-outline { fill: none; stroke: var(--hd-c-unavailable); stroke-width: 1.5; stroke-dasharray: 4 3; }
.ov-pos-track { fill: var(--hd-fill); stroke: var(--hd-stroke); stroke-width: 1; }
.ov-pos-bar { fill: var(--hd-c-open); }
.ov-pos text { font: 600 9px sans-serif; fill: var(--primary-text-color, #212121); text-anchor: middle; stroke: var(--hd-fill); stroke-width: 2.5px; paint-order: stroke; stroke-linejoin: round; }

/* labels and texts */
.lbl, .txt {
  fill: var(--primary-text-color, #212121);
  stroke: var(--hd-fill);
  stroke-width: 3px;
  paint-order: stroke;
  stroke-linejoin: round;
  font-family: var(--paper-font-body1_-_font-family, var(--ha-font-family-body, sans-serif));
}
.lbl[data-look="running"], .lbl[data-look="open"] { fill: var(--hd-c-running); }
.lbl[data-look="fault"] { fill: var(--hd-c-fault); font-weight: 700; text-decoration: underline; }
.lbl[data-look="warning"] { fill: var(--hd-c-warning); font-weight: 700; text-decoration: underline; }
.lbl[data-look="heating"] { fill: var(--hd-c-heating); }
.lbl[data-look="cooling"], .lbl[data-look="defrost"] { fill: var(--hd-c-cooling); }
.lbl[data-look="manual"] { fill: var(--hd-c-manual); }
.lbl[data-look="unavailable"] { fill: var(--hd-c-unavailable); font-style: italic; }
.lbl[data-look="stopped"], .lbl[data-look="idle"], .lbl[data-look="off"], .lbl[data-look="closed"] { fill: var(--hd-c-stopped); }

/* error panel */
.errors {
  margin: 8px;
  padding: 10px 12px;
  border: 1px solid var(--hd-c-fault);
  border-left-width: 5px;
  border-radius: 6px;
  background: var(--hd-fill);
  color: var(--primary-text-color, #212121);
  font-size: 13px;
  line-height: 1.4;
}
.errors .err-title { font-weight: 700; color: var(--hd-c-fault); }
.errors ul { margin: 6px 0; padding-left: 18px; }
.errors li { overflow-wrap: anywhere; }
.errors code { font-family: monospace; font-size: 12px; }
.errors .ai { margin-top: 6px; font-size: 11px; color: var(--secondary-text-color, #727272); }

/* animation: only with motion allowed and not disabled by options.animations */
@keyframes hd-spin { to { transform: rotate(360deg); } }
@keyframes hd-flow { to { stroke-dashoffset: -32; } }
@media (prefers-reduced-motion: no-preference) {
  .card:not(.no-anim) .sym[data-on="1"] .hd-spin { animation: hd-spin 1.2s linear infinite; }
  .card:not(.no-anim) .flow.on { animation: hd-flow 1.2s linear infinite; }
}
`;
