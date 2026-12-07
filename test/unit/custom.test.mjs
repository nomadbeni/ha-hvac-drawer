import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const san = (s, o) => U.sanitizeSvg(s, o);

const GOOD = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80" version="1.1">
  <!-- comment -->
  <rect x="2" y="2" width="56" height="76" rx="4" fill="#eee" stroke="ink" stroke-width="2"/>
  <g transform="translate(30 40)"><g class="hd-spin"><path d="M0 0 L10 0 L0 10Z" fill="active"/></g></g>
  <text x="30" y="40" font-size="10" text-anchor="middle" fill="text">Kazán &amp; co</text>
</svg>`;

test("valid SVG is rebuilt, centred and sized", () => {
  const r = san(GOOD);
  assert.equal(r.ok, true);
  assert.deepEqual([...r.size], [60, 80]);
  assert.ok(r.markup.startsWith('<g transform="translate(-30 -40) scale(1 1) translate(0 0)"'));
  assert.ok(r.markup.includes("rect") && r.markup.includes("path"));
  assert.ok(r.markup.includes("var(--hd-act, var(--hd-k-gray))"));
  assert.ok(r.markup.includes("fill:var(--hd-ink)"));
  assert.ok(r.markup.includes('class="hd-spin"'));
  assert.ok(r.markup.includes("Kazán &#38; co"));
  assert.deepEqual([...r.removed], []);
});

test("size override scales the viewBox", () => {
  const r = san(GOOD, { width: 30, height: 40 });
  assert.equal(r.ok, true);
  assert.deepEqual([...r.size], [30, 40]);
  assert.ok(r.markup.includes("scale(0.5 0.5)"));
});

test("dangerous elements are dropped with their subtree", () => {
  const bad = [
    '<script>alert(1)</script>',
    '<foreignObject><div onclick="x()">hi</div></foreignObject>',
    '<image href="http://evil.example/x.png"/>',
    '<use href="#a"/>',
    '<a href="javascript:alert(1)"><rect width="5" height="5"/></a>',
    '<style>rect{fill:url(http://evil.example)}</style>',
    '<animate attributeName="x" to="9"/>',
    '<set attributeName="href" to="javascript:x"/>',
    '<iframe src="x"></iframe>',
    '<defs><linearGradient id="g"/></defs>',
    '<SCRIPT>alert(1)</SCRIPT>',
  ];
  for (const b of bad) {
    const r = san('<svg viewBox="0 0 40 40">' + b + '<circle cx="20" cy="20" r="10"/></svg>');
    assert.equal(r.ok, true, b);
    assert.ok(!/script|foreignObject|image|<use|<a[ >]|style>|animate|<set|iframe|defs|gradient|alert|evil|javascript|href/i.test(r.markup), b + " -> " + r.markup);
    assert.ok(r.markup.includes("circle"), b);
    assert.ok(r.removed.length >= 1, b);
  }
});

test("dangerous attributes are dropped", () => {
  const attrs = [
    'onload="alert(1)"', 'onclick="alert(1)"', 'onmouseover="x"', 'href="javascript:x"', 'xlink:href="http://e.example"',
    'style="fill:url(http://e.example)"', 'fill="url(#g)"', 'stroke="url(http://e.example/x)"', 'fill="javascript:alert(1)"',
    'id="a"', 'filter="url(#f)"', 'clip-path="url(#c)"', 'transform="translate(1 2) foo(3)"', 'rx="5;evil"',
    'fill="red;background:url(x)"', 'class="evil"', 'data-x="1"', 'fill="var(--other)"', 'fill="var(--hd-x, red)"',
  ];
  for (const a of attrs) {
    const r = san('<svg viewBox="0 0 40 40"><rect x="1" y="1" width="9" height="9" ' + a + '/></svg>');
    assert.equal(r.ok, true, a);
    const name = a.split("=")[0];
    assert.ok(!/on[a-z]+=|href|url\(|javascript|evil|data-x|filter|clip-path|id=|--other/i.test(r.markup), a + " -> " + r.markup);
    assert.ok(r.removed.indexOf("@" + name) >= 0, a + " not reported: " + r.removed);
  }
});

test("hostile documents are rejected", () => {
  const bad = [
    "", "   ", "not xml", "<svg", "<svg></g>", "<svg><g></svg>",
    '<!DOCTYPE svg [<!ENTITY x "y">]><svg viewBox="0 0 1 1"/>',
    '<svg viewBox="0 0 10 10"><![CDATA[x]]></svg>',
    '<?php echo 1 ?><svg viewBox="0 0 10 10"/>',
    '<html><svg viewBox="0 0 10 10"/></html>',
    '<svg viewBox="0 0 10 10"/><svg viewBox="0 0 10 10"/>',
    '<svg viewBox="0 0 10 10"><rect width=5/></svg>',
    '<svg viewBox="0 0 10 10"><rect a="1" a="2"/></svg>',
    '<svg viewBox="0 0 -1 10"/>',
    '<svg viewBox="0 0 9999999 10"/>',
    '<svg viewBox="0 0 10 10"><script>if (a<b) x()</script></svg>',
    '<svg viewBox="0 0 10000 10000"><rect/></svg>',
    "x".repeat(40000),
  ];
  for (const b of bad) {
    const r = san(b);
    assert.equal(r.ok, false, String(b).slice(0, 60));
    assert.equal(typeof r.code, "string");
  }
  assert.equal(san(null).ok, false);
  assert.equal(san({}).ok, false);
});

test("limits: nodes, depth, text", () => {
  const many = '<svg viewBox="0 0 10 10">' + '<rect width="1" height="1"/>'.repeat(500) + "</svg>";
  assert.equal(san(many).code, "too_many_nodes");
  const deep = '<svg viewBox="0 0 10 10">' + "<g>".repeat(20) + "</g>".repeat(20) + "</svg>";
  assert.equal(san(deep).code, "too_deep");
  const long = san('<svg viewBox="0 0 50 50"><text x="1" y="1">' + "a".repeat(200) + "</text></svg>");
  assert.ok(long.ok && !long.markup.includes("a".repeat(41)));
});

test("entities in text and attributes cannot build markup", () => {
  const r = san('<svg viewBox="0 0 40 40"><text x="1" y="1">&lt;script&gt;alert(1)&lt;/script&gt; &#60;b&#62; &bogus;</text></svg>');
  assert.equal(r.ok, true);
  assert.ok(!r.markup.includes("<script") && !r.markup.includes("<b>"));
  assert.ok(r.markup.includes("&#60;script&#62;"));
  const r2 = san('<svg viewBox="0 0 40 40"><rect width="5" height="5" fill="&#35;f00&quot; onload=&quot;x"/></svg>');
  assert.equal(r2.ok, true);
  assert.ok(!/onload/.test(r2.markup));
});

test("output uses only allow-listed tags and attributes (fuzz)", () => {
  const tags = ["rect", "circle", "path", "g", "text", "script", "image", "use", "foreignObject"];
  const atts = ['fill="red"', 'onclick="x"', 'href="x"', 'd="M0 0L5 5"', 'style="x"', 'transform="rotate(5)"', 'width="3"'];
  let seed = 7;
  const rnd = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n);
  for (let k = 0; k < 300; k++) {
    let s = '<svg viewBox="0 0 50 50">';
    for (let j = 0; j < 6; j++) {
      const t = tags[rnd(tags.length)];
      s += "<" + t + " " + atts[rnd(atts.length)] + " " + atts[rnd(atts.length)] + "/>";
    }
    const r = san(s + "</svg>");
    if (!r.ok) continue;
    for (const m of r.markup.matchAll(/<\/?([a-zA-Z]+)/g)) assert.ok(U.CUSTOM_ELEMENTS.includes(m[1]) || m[1] === "g", m[1]);
    assert.ok(!/\son[a-z]+=|href|<script|<image|<use|foreignObject|url\(/i.test(r.markup), r.markup);
  }
});

test("normalizeCustomSymbols: ids, errors, ports, scope", () => {
  const errors = [];
  const defs = U.normalizeCustomSymbols(errors, [
    { id: "boiler_x", name: "Saját kazán", svg: GOOD, ports: [{ name: "in", x: -30, y: 0, dir: "w" }, { name: "Bad Name", x: 1, y: 1 }] },
    { id: "boiler_x", svg: GOOD },
    { id: "Bad-Id", svg: GOOD },
    { id: "nosvg", svg: "<svg" },
    { id: "dirty", svg: '<svg viewBox="0 0 20 20"><script>x()</script><rect width="9" height="9" onclick="x()"/></svg>' },
    "nope",
  ]);
  assert.deepEqual(Object.keys(defs).sort(), ["custom_boiler_x", "custom_dirty"]);
  const d = defs.custom_boiler_x;
  assert.deepEqual([...d.size], [60, 80]);
  assert.equal(d.ports.length, 1);
  assert.equal(d.label, "Saját kazán");
  const codes = errors.map((e) => e.code);
  for (const c of ["dup_id", "bad_custom_id", "bad_svg", "svg_removed", "bad_element", "bad_value"]) assert.ok(codes.includes(c), c);
  assert.equal(U.symbolDef("custom_boiler_x"), null, "no scope, no custom symbol");
  const prev = U.useCustomSymbols(defs);
  assert.equal(U.symbolDef("custom_boiler_x"), d);
  assert.equal(U.symbolDef("pump").size[0] > 0, true);
  assert.deepEqual([...U.CUSTOM_TYPES()], ["custom_boiler_x", "custom_dirty"]);
  U.useCustomSymbols(prev);
  assert.equal(U.symbolDef("custom_boiler_x"), null);
  assert.equal(U.symbolDef("__proto__"), null);
});

test("normalizeConfig carries custom symbols and never throws", () => {
  const r = U.normalizeConfig({ custom_symbols: [{ id: "a1", svg: GOOD }], symbols: [{ type: "custom_a1", x: 5, y: 5 }] });
  assert.deepEqual(Object.keys(r.config.customDefs), ["custom_a1"]);
  assert.equal(r.config.symbols.length, 1);
  for (const v of [5, "x", {}, [null], [[]], [{ id: 5 }], [{ id: "x", svg: 5 }]]) {
    const q = U.normalizeConfig({ custom_symbols: v });
    assert.ok(q.config);
    assert.ok(!q.fatal);
  }
  const proto = U.normalizeConfig({ custom_symbols: [{ id: "__proto__", svg: GOOD }, { id: "constructor", svg: GOOD }] });
  assert.equal(Object.getPrototypeOf(proto.config.customDefs), null);
});

test("cleanSvg strips hostile parts and round-trips cleanly (H1)", () => {
  const dirty = '<svg viewBox="0 0 60 80" onload="x()"><script>alert(1)</script><foreignObject><div>x</div></foreignObject>' +
    '<rect x="2" y="2" width="56" height="76" fill="active" stroke="ink" onclick="x()" style="fill:url(http://evil.invalid)"/>' +
    '<text x="10" y="20">A &amp; B</text></svg>';
  const r1 = san(dirty);
  assert.equal(r1.ok, true);
  assert.ok(r1.removed.length >= 4);
  assert.equal(typeof r1.cleanSvg, "string");
  assert.ok(!/script|foreignObject|onload|onclick|evil\.invalid|url\(|style=/i.test(r1.cleanSvg), r1.cleanSvg);
  const r2 = san(r1.cleanSvg);
  assert.equal(r2.ok, true);
  assert.deepEqual([...r2.removed], []);
  assert.deepEqual([...r2.size], [...r1.size]);
  assert.equal(r2.markup, r1.markup);
  assert.equal(r2.cleanSvg, r1.cleanSvg);
  // Also check GOOD round-trips identically
  const g1 = san(GOOD);
  const g2 = san(g1.cleanSvg);
  assert.equal(g2.ok, true);
  assert.deepEqual([...g2.removed], []);
  assert.equal(g2.markup, g1.markup);
});

test("CUSTOM_MAX_BYTES measures UTF-8 byte length, not JS string length (H2)", () => {
  // 3-byte UTF-8 character ('€'): 12000 chars = 36000 bytes (> 32768), but length 12000 (< 32768)
  const overBytes = '<svg viewBox="0 0 40 40"><!-- ' + "€".repeat(12000) + ' --><rect width="10" height="10"/></svg>';
  assert.ok(overBytes.length < 32768);
  assert.equal(san(overBytes).ok, false);
  assert.equal(san(overBytes).code, "too_big");
  // Under 32768 UTF-8 bytes: 10000 * 3 = 30000 bytes + small wrapper < 32768
  const underBytes = '<svg viewBox="0 0 40 40"><!-- ' + "€".repeat(10000) + ' --><rect width="10" height="10"/></svg>';
  assert.equal(san(underBytes).ok, true);
});

test("customPorts: >8 ports reports too_many and invalid dir reports bad_value", () => {
  const errs = [];
  const ports = Array.from({ length: 10 }, (_, i) => ({ name: "p" + i, x: i, y: 0, dir: i === 0 ? "invalid" : "n" }));
  const defs = U.normalizeCustomSymbols(errs, [{ id: "many_ports", svg: GOOD, ports }]);
  const d = defs.custom_many_ports;
  assert.equal(d.ports.length, 8);
  assert.equal(d.ports[0].dir, "e");
  assert.equal(d.ports[1].dir, "n");
  assert.ok(errs.some((e) => e.path === "custom_symbols[0].ports" && e.code === "too_many" && e.params && e.params.max === 8));
  assert.ok(errs.some((e) => e.path.startsWith("custom_symbols[0].ports[0]") && e.code === "bad_value" && e.params && e.params.field === "dir"));
});
