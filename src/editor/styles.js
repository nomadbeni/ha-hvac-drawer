// Editor stylesheet (card editor panel and the full-screen drawing studio).
// Colours from HA theme variables with fallbacks; the studio also loads
// CARD_CSS so the drawing looks exactly like the card.

const EDITOR_CSS = `
:host { display: block; }
.ed-panel { display: flex; flex-direction: column; gap: 10px; padding: 4px 0; color: var(--primary-text-color, #212121); }
.ed-panel .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ed-btn {
  font: inherit; font-size: 14px; min-height: 36px; padding: 6px 12px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--divider-color, #c8c8c8); background: var(--card-background-color, #fff); color: inherit;
}
.ed-btn.primary { background: var(--primary-color, #03a9f4); border-color: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
.ed-btn:disabled { opacity: 0.45; cursor: default; }
.ed-btn:focus-visible, .ed-ico:focus-visible, .pal-item:focus-visible, .el-item:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
.ed-muted { color: var(--secondary-text-color, #727272); font-size: 13px; }
.ed-ai { color: var(--secondary-text-color, #727272); font-size: 12px; }

dialog.studio {
  position: fixed; inset: 0; width: 100vw; height: 100vh; max-width: 100vw; max-height: 100vh; margin: 0; padding: 0; border: 0;
  background: var(--primary-background-color, #fafafa); color: var(--primary-text-color, #212121); font-family: var(--paper-font-body1_-_font-family, sans-serif);
}
dialog.studio::backdrop { background: rgba(0, 0, 0, 0.4); }
.studio-fallback { position: fixed; inset: 0; z-index: 10000; }
.st { display: grid; grid-template-rows: auto 1fr auto; height: 100%; min-height: 0; }
.st-bar {
  display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 6px 8px;
  border-bottom: 1px solid var(--divider-color, #e0e0e0); background: var(--card-background-color, #fff);
}
.st-bar .grp { display: flex; flex-wrap: wrap; max-width: 100%; gap: 2px; align-items: center; padding-right: 6px; margin-right: 2px; border-right: 1px solid var(--divider-color, #e0e0e0); }
.st-bar .grp:last-child { border-right: 0; }
.st-bar .spacer { flex: 1 1 auto; }
.st-title { font-weight: 700; font-size: 15px; margin-right: 8px; white-space: nowrap; }
.ed-ico {
  min-width: 36px; height: 36px; padding: 0 6px; border-radius: 8px; border: 1px solid transparent; cursor: pointer;
  background: transparent; color: inherit; display: inline-flex; align-items: center; justify-content: center; gap: 4px; font: inherit; font-size: 13px;
}
.ed-ico svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ed-ico:hover { background: rgba(127, 127, 127, 0.14); }
.ed-ico[aria-pressed="true"], .ed-ico[aria-expanded="true"] { background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
.ed-ico:disabled { opacity: 0.35; cursor: default; }
.ed-tpl-sel {
  font: inherit; font-size: 13px; height: 36px; max-width: 170px; padding: 0 8px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--divider-color, #c8c8c8); background: var(--card-background-color, #fff); color: inherit;
}
.ed-tpl-sel:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
.st-main { display: grid; grid-template-columns: 220px 1fr 300px; min-height: 0; position: relative; }
.st-side { overflow: auto; min-height: 0; background: var(--card-background-color, #fff); padding: 8px; }
.st-pal { border-right: 1px solid var(--divider-color, #e0e0e0); }
.st-props { border-left: 1px solid var(--divider-color, #e0e0e0); }
.st-side h3 { font-size: 13px; margin: 10px 0 4px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--secondary-text-color, #727272); }
.st-side h3:first-child { margin-top: 0; }
.pal-search { width: 100%; }
.pal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(58px, 1fr)); gap: 4px; }
.pal-item {
  display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 2px; border-radius: 8px; cursor: grab;
  border: 1px solid var(--divider-color, #e0e0e0); background: transparent; color: inherit; font: inherit; font-size: 10px; line-height: 1.15;
  text-align: center; touch-action: none; user-select: none; -webkit-user-select: none;
}
.pal-wrap { position: relative; display: contents; }
.pal-wrap .pal-item { width: 100%; }
.pal-import { margin: 6px 0; display: flex; flex-direction: column; gap: 4px; }
.pal-import button, .pal-rm { cursor: pointer; }
.pal-rm { position: absolute; margin: 2px; width: 20px; height: 20px; padding: 0; line-height: 1; border-radius: 50%; border: 1px solid var(--divider-color, #ccc); background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121); font-size: 14px; }
.pal-grid > .pal-wrap { display: block; position: relative; }
.pal-rm { top: 0; right: 0; }
.pal-item svg { width: 44px; height: 36px; pointer-events: none; }
.pal-item span { overflow: hidden; text-overflow: ellipsis; max-width: 100%; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.pal-ghost { position: fixed; z-index: 10; pointer-events: none; opacity: 0.85; width: 48px; height: 48px; transform: translate(-50%, -50%); }
.st-view { overflow: auto; min-height: 0; position: relative; background: var(--lovelace-background, var(--primary-background-color, #f2f2f2)); }
.st-view:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: -2px; }
.st-canvas { display: block; margin: 16px; background: var(--card-background-color, #fff); box-shadow: 0 0 0 1px var(--divider-color, #d0d0d0); touch-action: none; user-select: none; -webkit-user-select: none; }
.st-canvas .ed-grid-dot { fill: var(--divider-color, #c8c8c8); }
.st-canvas .sym, .st-canvas .lbl, .st-canvas .txt, .st-canvas .bell, .st-canvas .pipe-grp { cursor: move; }
.st-canvas.tool-pipe, .st-canvas.tool-pipe * , .st-canvas.tool-place, .st-canvas.tool-place * { cursor: crosshair; }
.ed-hit { fill: none; stroke: transparent; pointer-events: stroke; }
.ed-ph { fill: var(--secondary-text-color, #727272); font-style: italic; }
.ed-sel { fill: none; stroke: var(--primary-color, #03a9f4); stroke-dasharray: 5 3; pointer-events: none; }
.ed-band { fill: rgba(3, 169, 244, 0.08); stroke: var(--primary-color, #03a9f4); stroke-dasharray: 4 3; pointer-events: none; }
.ed-vtx { fill: var(--card-background-color, #fff); stroke: var(--primary-color, #03a9f4); cursor: move; }
.ed-probe { fill: var(--warning-color, #e68a00); stroke: var(--card-background-color, #fff); cursor: crosshair; }
.ed-probe.hot { fill: var(--success-color, #2e7d32); }
.ed-port { fill: var(--card-background-color, #fff); stroke: #2e7d32; pointer-events: none; }
.ed-port.hot { fill: #2e7d32; }
.ed-draft { fill: none; stroke: var(--primary-color, #03a9f4); stroke-dasharray: 6 4; pointer-events: none; }
.st-foot {
  display: flex; flex-wrap: wrap; gap: 4px 16px; padding: 4px 10px; font-size: 12px; color: var(--secondary-text-color, #727272);
  border-top: 1px solid var(--divider-color, #e0e0e0); background: var(--card-background-color, #fff);
}
.st-foot .hint { flex: 1 1 300px; }
.fld { display: flex; flex-direction: column; gap: 2px; margin: 0 0 8px; font-size: 12px; color: var(--secondary-text-color, #727272); }
.fld.chk { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--primary-text-color, #212121); font-size: 13px; }
.fld input:not([type="checkbox"]), .fld select, .fld textarea, .pal-search, .rule select, .rule input, .io textarea, .io select {
  font: inherit; font-size: 14px; min-height: 34px; padding: 4px 6px; border-radius: 6px; width: 100%;
  border: 1px solid var(--divider-color, #c8c8c8); background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121);
}
.fld input[aria-invalid="true"], .fld textarea[aria-invalid="true"] { border-color: var(--error-color, #db4437); }
.fld input[type="checkbox"] { width: 18px; height: 18px; }
.fld-err { color: var(--error-color, #db4437); font-size: 12px; }
.fld-help { font-size: 11px; line-height: 1.35; color: var(--secondary-text-color, #727272); margin-top: 2px; }
.fld.chk .fld-help { flex: 1 0 100%; padding-left: 24px; margin-top: 0; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.box { border: 1px solid var(--divider-color, #e0e0e0); border-radius: 8px; padding: 6px 8px; margin: 0 0 8px; }
.box > .cap { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
.rule { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 6px 0; border-bottom: 1px dashed var(--divider-color, #e0e0e0); }
.rule .btns { grid-column: 1 / -1; display: flex; gap: 4px; justify-content: flex-end; }
.rule .more { grid-column: 1 / -1; font-size: 11px; color: var(--secondary-text-color, #727272); }
.el-list { display: flex; flex-direction: column; gap: 2px; }
.el-item { text-align: left; font: inherit; font-size: 13px; padding: 6px 8px; border-radius: 6px; border: 0; background: transparent; color: inherit; cursor: pointer; }
.el-item:hover { background: rgba(127, 127, 127, 0.14); }
.el-item small { color: var(--secondary-text-color, #727272); }
.probs { color: var(--error-color, #db4437); font-size: 12px; padding-left: 16px; margin: 0 0 8px; }
.io { position: absolute; inset: 0; z-index: 5; background: var(--card-background-color, #fff); padding: 12px; overflow: auto; display: flex; flex-direction: column; gap: 8px; }
.io textarea { flex: 1 1 auto; min-height: 200px; font-family: monospace; font-size: 13px; white-space: pre; }
.io .msg { font-size: 13px; }
.io .msg.err { color: var(--error-color, #db4437); }
.ed-copy { position: fixed; left: -9999px; top: 0; width: 10px; height: 10px; opacity: 0; }
.io-ts-old { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--warning-color, #c76b00); }
.send .send-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 4px 12px; align-items: start; }
.send .pair[hidden], .send button[hidden], .ed-btn[hidden], .ed-ico[hidden] { display: none; }
.send-presets { display: flex; flex-wrap: wrap; gap: 6px; margin: 2px 0; }
.send-preset[aria-pressed="true"] { background: var(--primary-color, #03a9f4); border-color: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
.send-preset[aria-pressed="true"]::before { content: "✓ "; }
.send-preset.tile { font-weight: 700; }
.send-size strong { white-space: nowrap; }
.send-diff { padding: 6px 10px; border-radius: 6px; border: 1px dashed var(--divider-color, #d0d0d0); font-size: 14px; overflow-wrap: anywhere; }
.send-diff[hidden] { display: none; }
.send-info { padding: 8px 10px; border-radius: 6px; border: 1px solid var(--divider-color, #d0d0d0); font-size: 14px; overflow-wrap: anywhere; }
.send-info.err { border-color: var(--error-color, #db4437); border-left-width: 5px; }
.send-info.ok { border-color: var(--success-color, #2e7d32); border-left-width: 5px; }
.send .msg { overflow-wrap: anywhere; }
.send .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.send h3 { margin: 4px 0; }
.send .msg.ok { padding: 8px 10px; border-radius: 6px; border: 1px solid var(--success-color, #2e7d32); border-left-width: 5px; }
.send-entity { font-weight: 700; user-select: all; -webkit-user-select: all; }
.send-warns { font-size: 13px; overflow-wrap: anywhere; }
.send-warns ul { margin: 4px 0 0; padding-left: 18px; }
.send-warns li { margin: 2px 0; }
.send-prev { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 12px; }
.send-fig { margin: 0; min-width: 0; font-size: 12px; color: var(--secondary-text-color, #727272); }
.send-pic { position: relative; border: 1px solid var(--divider-color, #d0d0d0); border-radius: 6px; overflow: hidden; max-width: var(--send-w); }
.send-pic img { display: block; width: 100%; height: auto; }
.send-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.send-prev.full { grid-template-columns: 1fr; overflow-x: auto; }
.send-prev.full .send-pic { width: var(--send-w); max-width: none; }
.io-tessera { display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
.io-tessera[hidden] { display: none; }
.io-ts-budget { padding: 6px 8px; border-radius: 6px; border: 1px solid var(--divider-color, #d0d0d0); background: var(--lovelace-background, rgba(127, 127, 127, 0.08)); font-weight: 500; }
.io-ts-budget.over { border-color: var(--error-color, #db4437); color: var(--error-color, #db4437); }
.io-ts-list { margin: 4px 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 4px 12px; }
.io-ts-list li { display: flex; gap: 6px; align-items: baseline; min-width: 0; overflow-wrap: anywhere; }
.io-ts-slot { font-family: monospace; font-weight: 700; min-width: 28px; color: var(--primary-color, #03a9f4); }
.io-ts-prev svg { display: block; max-width: 100%; height: auto; background: var(--card-background-color, #fff); border: 1px solid var(--divider-color, #d0d0d0); border-radius: 6px; }
.io-ts-prev .pv-pipe { fill: none; stroke: var(--primary-text-color, #212121); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; opacity: 0.7; }
.io-ts-prev .pv-sym { fill: var(--secondary-background-color, #eee); stroke: var(--primary-text-color, #212121); stroke-width: 1.2; }
.io-ts-prev .pv-tap { stroke: var(--primary-color, #03a9f4); stroke-width: 2; stroke-dasharray: 3 2; }
.io-ts-prev .pv-txt { fill: var(--primary-text-color, #212121); font-size: 8px; text-anchor: middle; dominant-baseline: central; }
.io-ts-prev .pv-lbl { fill: var(--primary-text-color, #212121); font-size: 9px; font-family: monospace; }
.io-ts-prev .pv-bell { fill: var(--warning-color, #ffa600); stroke: var(--primary-text-color, #212121); stroke-width: 1; }
.io-ts-prev .pv-ghost { fill: none; stroke: var(--secondary-text-color, #727272); stroke-width: 1.2; stroke-dasharray: 4 2; opacity: 0.55; }
.io-ts-prev .pv-gpipe { stroke-width: 2; stroke-linecap: round; }
.io-ts-prev .pv-gtxt { fill: var(--secondary-text-color, #727272); stroke: none; stroke-dasharray: none; font-size: 9px; font-family: monospace; }
.io-ts-prev .pv-gx { fill: none; stroke: var(--error-color, #db4437); stroke-width: 1.5; opacity: 0.8; }
.io-ts-prev .pv-frame { fill: none; stroke: var(--divider-color, #999); stroke-dasharray: 2 3; }
.io-ts-omitted { color: var(--error-color, #db4437); font-size: 12px; }
.io-ts-warns { margin: 0; padding-left: 18px; color: var(--error-color, #db4437); font-size: 12px; }
.help { position: absolute; inset: 0; z-index: 5; background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121); padding: 12px 16px; overflow: auto; box-sizing: border-box; }
.help-inner { max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
.help-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid var(--divider-color, #e0e0e0); padding-bottom: 6px; }
.help-head h3 { margin: 0; font-size: 16px; }
.help-close { font-size: 20px; line-height: 1; }
.help-tips { margin: 4px 0 0; padding-left: 18px; font-size: 13px; line-height: 1.45; }
.help-tips li { margin: 4px 0; }
.help-keys { display: grid; grid-template-columns: auto 1fr; gap: 6px 12px; margin: 6px 0 0; font-size: 13px; align-items: baseline; }
.help-keys dt { margin: 0; min-width: 0; }
.help-keys dd { margin: 0; color: var(--secondary-text-color, #727272); min-width: 0; overflow-wrap: anywhere; }
.help kbd {
  display: inline-block; padding: 1px 5px; font-family: monospace; font-size: 12px; border-radius: 4px;
  border: 1px solid var(--divider-color, #c8c8c8); background: var(--lovelace-background, rgba(127, 127, 127, 0.14)); color: var(--primary-text-color, #212121);
}
.help-link { display: inline-block; color: var(--primary-color, #03a9f4); font-size: 14px; font-weight: 500; text-decoration: underline; margin: 4px 0; overflow-wrap: anywhere; }
.help-link:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; border-radius: 4px; }
.help-ai { padding-top: 8px; border-top: 1px solid var(--divider-color, #e0e0e0); }
@media (max-width: 520px) {
  .help { padding: 10px 12px; }
  .help-keys { grid-template-columns: 1fr; gap: 2px; }
  .help-keys dd { margin-bottom: 6px; }
}
.st-toggle { display: none; }
@media (max-width: 900px) {
  .st-main { grid-template-columns: 1fr; }
  .st-toggle { display: inline-flex; }
  .st-pal, .st-props { position: absolute; top: 0; bottom: 0; z-index: 4; width: min(320px, 88vw); box-shadow: 0 0 12px rgba(0, 0, 0, 0.3); }
  .st-pal { left: 0; }
  .st-props { right: 0; }
  .st-side[data-open="0"] { display: none; }
  .st-title { display: none; }
}
@media (min-width: 901px) {
  .st-side[data-open="0"] { display: block; }
}
`;
