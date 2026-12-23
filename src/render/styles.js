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
  --hd-c-warning: var(--hd-warning-color, var(--warning-color, #c76b00));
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
  /* operating modes of the mode tile */
  --hd-mode-neutral: var(--hd-symbol-mode-neutral, #5d6875);
  --hd-mode-shade: #000000;
  --hd-mode-manual_off: var(--hd-symbol-mode-manual-off, #6b7280);
  --hd-mode-manual_on: var(--hd-symbol-mode-manual-on, #2e7d32);
  --hd-mode-auto: var(--hd-symbol-mode-auto, #2374c6);
  --hd-mode-delayed: var(--hd-symbol-mode-delayed, #b45f00);
  --hd-mode-protected: var(--hd-symbol-mode-protected, #7a4fc0);
  /* modern 2.5D HMI symbol palette (overridable by HA theme) */
  --hd-m-hi: var(--hd-symbol-m-hi, #eef3f8);
  --hd-m-mid: var(--hd-symbol-m-mid, #c7d0da);
  --hd-m-lo: var(--hd-symbol-m-lo, #94a1b0);
  --hd-m-rim: var(--hd-symbol-m-rim, #525f6d);
  --hd-m-dark: var(--hd-symbol-m-dark, #252d38);
  --hd-m-dark2: var(--hd-symbol-m-dark2, #161b22);
  --hd-m-hot: var(--hd-symbol-m-hot, #ef4444);
  --hd-m-warm: var(--hd-symbol-m-warm, #f97316);
  --hd-m-amber: var(--hd-symbol-m-amber, #fbbf24);
  --hd-m-cool: var(--hd-symbol-m-cool, #3b82f6);
  --hd-m-cyan: var(--hd-symbol-m-cyan, #06b6d4);
  /* illustrated symbol palette (overridable by HA theme) */
  --hd-i-line: var(--hd-symbol-i-line, #4a5058);
  --hd-i-body: var(--hd-symbol-i-body, #eef0f2);
  --hd-i-hi: var(--hd-symbol-i-hi, #ffffff);
  --hd-i-shade: var(--hd-symbol-i-shade, #c9ced4);
  --hd-i-shade2: var(--hd-symbol-i-shade2, #8e959d);
  --hd-i-dark: var(--hd-symbol-i-dark, #3a3f45);
  --hd-i-metal: var(--hd-symbol-i-metal, #c4c9cf);
  --hd-i-hot: var(--hd-symbol-i-hot, #e53935);
  --hd-i-mix: var(--hd-symbol-i-mix, #8e44ad);
  --hd-i-cold: var(--hd-symbol-i-cold, #2c56d8);
  --hd-i-green: var(--hd-symbol-i-green, #2fa84f);
  --hd-i-shadow: var(--hd-symbol-i-shadow, #1d232a);
  --hd-i-text: var(--hd-symbol-i-text, #2f343a);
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
.head { display: flex; align-items: center; gap: 8px; padding: 12px 16px 0; }
.head .title { flex: 1 1 auto; min-width: 0; padding: 0; }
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

/* sensor mounting probe */
.sym-probe { pointer-events: none; }
.probe-line {
  stroke: var(--hd-ink);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-dasharray: 3 2;
}
.probe-dot {
  fill: var(--hd-ink);
  stroke: var(--hd-white);
  stroke-width: 1.4;
}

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
.sym.act, .lbl.act, .txt.act, .bell.act { cursor: pointer; }
.sym.act, .lbl.act, .txt.act, .bell.act { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.bell { outline: none; }
.hit { fill: transparent; stroke: none; }
.focus { display: none; fill: none; stroke: var(--hd-focus); stroke-width: 2.5; stroke-dasharray: 6 3; pointer-events: none; }
.sym:focus-visible .focus, .bell:focus-visible .focus { display: inline; }
.lbl:focus-visible, .txt:focus-visible { outline: 2px solid var(--hd-focus); outline-offset: 2px; }
.sym:hover .hit { fill: var(--hd-focus); fill-opacity: 0.07; }

/* mode tile: one glyph per operating mode, the neutral "0 I A" sign without a value */
.sym[data-mode]:not([data-mode="none"]) .mg-none { display: none; }
.sym[data-mode="manual_off"] .mg-manual_off { display: inline; }
.sym[data-mode="manual_on"] .mg-manual_on { display: inline; }
.sym[data-mode="auto"] .mg-auto { display: inline; }
.sym[data-mode="delayed"] .mg-delayed { display: inline; }
.sym[data-mode="protected"] .mg-protected { display: inline; }
.sym[data-mode="unknown"] .mg-unknown { display: inline; }
.sym[data-mode]:not([data-look="none"]) .mg-shade { display: inline; }
.sym[data-mode="manual_off"] { --hd-mode: var(--hd-mode-manual_off); }
.sym[data-mode="manual_on"] { --hd-mode: var(--hd-mode-manual_on); }
.sym[data-mode="auto"] { --hd-mode: var(--hd-mode-auto); }
.sym[data-mode="delayed"] { --hd-mode: var(--hd-mode-delayed); }
.sym[data-mode="protected"] { --hd-mode: var(--hd-mode-protected); }

/* overlays (never rotated) */
.ovl > * { display: none; }
.sym[data-fault="1"] .ov-badge-fault { display: inline; }
.sym[data-unavail="1"] .ov-badge-unavail, .sym[data-unavail="1"] .ov-outline { display: inline; }
.sym[data-manual="1"] .ov-badge-manual { display: inline; }
.sym[data-pos="1"] .ov-pos { display: inline; }
.ov-badge circle { stroke: var(--hd-fill); stroke-width: 1.5; }
.ov-badge text { font: 700 12px sans-serif; fill: #ffffff; text-anchor: middle; stroke: none; }
.sym:not([data-alarm="none"]) .ov-badge-fault { display: inline; }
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

/* label sparkline (trend mini-chart from HA history) */
.lbl-spark {
  --hd-spark-color: var(--hd-spark-custom, var(--primary-color, #03a9f4));
  pointer-events: auto;
}
.lbl-spark[data-look="running"], .lbl-spark[data-look="open"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-running)); }
.lbl-spark[data-look="fault"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-fault)); }
.lbl-spark[data-look="warning"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-warning)); }
.lbl-spark[data-look="heating"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-heating)); }
.lbl-spark[data-look="cooling"], .lbl-spark[data-look="defrost"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-cooling)); }
.lbl-spark[data-look="manual"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-manual)); }
.lbl-spark[data-look="unavailable"] { --hd-spark-color: var(--hd-spark-custom, var(--hd-c-unavailable)); opacity: 0.6; }
.lbl-spark .spark-area {
  fill: var(--hd-spark-color);
  fill-opacity: 0.16;
  stroke: none;
}
.lbl-spark .spark-line {
  fill: none;
  stroke: var(--hd-spark-color);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.lbl-spark .spark-dot {
  fill: var(--hd-spark-color);
  stroke: var(--hd-fill);
  stroke-width: 0.8;
}
.lbl-spark[data-has="0"] .spark-dot { display: none; }

/* alarm bells: none = dim outline, active = red + count (+ blink), acked = red + count + check mark */
.bell-glyph { fill: none; stroke: var(--hd-c-stopped); stroke-width: 1.6; stroke-linejoin: round; opacity: 0.55; }
.bell-clapper { fill: var(--hd-c-stopped); opacity: 0.55; }
.bell[data-status="active"] .bell-glyph, .bell[data-status="acked"] .bell-glyph { fill: var(--hd-c-fault); stroke: var(--hd-c-fault); opacity: 1; }
.bell[data-status="active"] .bell-clapper, .bell[data-status="acked"] .bell-clapper { fill: var(--hd-c-fault); opacity: 1; }
.bell-count, .bell-ack { display: none; }
.bell:not([data-status="none"]) .bell-count { display: inline; }
.bell[data-status="acked"] .bell-ack { display: inline; }
.bell-count circle { fill: var(--hd-c-fault); stroke: var(--hd-fill); stroke-width: 1.5; }
.bell-count text { font: 700 9px sans-serif; fill: #ffffff; text-anchor: middle; }
.bell-ack circle { fill: var(--hd-c-stopped); stroke: var(--hd-fill); stroke-width: 1.5; }
.bell-ack path { fill: none; stroke: #ffffff; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.bell:hover .hit { fill: var(--hd-focus); fill-opacity: 0.07; }

/* header summary bell */
.sum-bell {
  flex: 0 0 auto; display: inline-flex; align-items: center; gap: 3px; min-height: 36px; min-width: 36px;
  padding: 4px 8px; border: 1px solid var(--divider-color, #e0e0e0); border-radius: 18px;
  background: transparent; color: var(--hd-c-stopped); font: 700 13px sans-serif; cursor: pointer;
}
.sum-bell:focus-visible { outline: 2px solid var(--hd-focus); outline-offset: 2px; }
.sum-bell[data-status="none"] .sum-count, .sum-ack { display: none; }
.sum-bell[data-status="acked"] .sum-ack { display: inline; }
.sum-bell:not([data-status="none"]) { color: var(--hd-c-fault); border-color: var(--hd-c-fault); }
.sum-bell[data-status="none"] .bell-glyph, .sum-bell[data-status="none"] .bell-clapper { opacity: 0.55; }
.sum-bell:not([data-status="none"]) .bell-glyph { fill: var(--hd-c-fault); stroke: var(--hd-c-fault); opacity: 1; }
.sum-bell:not([data-status="none"]) .bell-clapper { fill: var(--hd-c-fault); opacity: 1; }

/* in-card alarm list */
.alarm-list {
  margin: 8px; padding: 8px 10px; border: 1px solid var(--hd-c-fault); border-left-width: 5px; border-radius: 6px;
  background: var(--hd-fill); color: var(--primary-text-color, #212121); font-size: 14px; line-height: 1.35;
}
.alarm-list[hidden] { display: none; }
.al-head { display: flex; align-items: center; gap: 8px; }
.al-title { flex: 1 1 auto; min-width: 0; font-weight: 700; overflow-wrap: anywhere; }
.alarm-list button {
  font: inherit; color: inherit; background: transparent; cursor: pointer; min-height: 36px;
  border: 1px solid var(--divider-color, #e0e0e0); border-radius: 6px; padding: 4px 10px;
}
.alarm-list button:focus-visible { outline: 2px solid var(--hd-focus); outline-offset: 1px; }
.al-close { min-width: 36px; font-size: 18px !important; line-height: 1; }
.alarm-list ul { list-style: none; margin: 6px 0 0; padding: 0; }
.alarm-list li { display: flex; align-items: center; gap: 8px; padding: 4px 0; border-top: 1px solid var(--divider-color, #e0e0e0); }
.al-mark {
  flex: 0 0 auto; width: 20px; height: 20px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  font: 700 12px sans-serif; color: #ffffff; background: var(--hd-c-fault);
}
.alarm-list li[data-status="acked"] .al-mark { background: var(--hd-c-stopped); }
.alarm-list .al-name { flex: 1 1 auto; min-width: 0; text-align: start; border-color: transparent; display: flex; flex-direction: column; }
.al-entity { font-weight: 600; overflow-wrap: anywhere; }
.al-sub { font-size: 12px; color: var(--secondary-text-color, #727272); overflow-wrap: anywhere; }
.al-empty, .al-note { padding: 6px 0 0; font-size: 12px; color: var(--secondary-text-color, #727272); }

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

/* action service error banner */
.action-err {
  margin: 8px;
  padding: 8px 12px;
  border: 1px solid var(--error-color, #db4437);
  border-left-width: 5px;
  border-radius: 6px;
  background: var(--card-background-color, #ffffff);
  color: var(--primary-text-color, #212121);
  font-size: 13px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.action-err[hidden] { display: none; }

/* animation: only with motion allowed and not disabled by options.animations */
@keyframes hd-spin { to { transform: rotate(360deg); } }
@keyframes hd-flow { to { stroke-dashoffset: -32; } }
@keyframes hd-blink { 50% { opacity: 0.25; } }
@media (prefers-reduced-motion: no-preference) {
  .card.blink .bell[data-status="active"] .bell-art,
  .card.blink .sym[data-alarm="active"] .ov-badge-fault,
  .card.blink .sum-bell[data-status="active"] .sum-icon { animation: hd-blink 1s steps(1, end) infinite; }
  .card:not(.no-anim) .sym[data-on="1"] .hd-spin { animation: hd-spin 1.2s linear infinite; }
  .card:not(.no-anim) .flow.on { animation: hd-flow 1.2s linear infinite; }
}
`;
