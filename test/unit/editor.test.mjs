import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./load.mjs";

const U = load();
const plain = (v) => JSON.parse(JSON.stringify(v));

test("edPrepare: clone, unique ids, drops non-objects, keeps unknown keys", () => {
  const raw = {
    type: "custom:hvac-drawer-card",
    my_key: { a: 1 },
    symbols: [{ type: "pump", x: 1, y: 2 }, { id: "s1", type: "pump", x: 3, y: 4 }, 5, { id: "s1", type: "fan", x: 0, y: 0 }],
    pipes: "nope"
  };
  const doc = U.edPrepare(raw);
  assert.notEqual(doc, raw);
  assert.equal(doc.schema, 1);
  assert.deepEqual(doc.my_key, { a: 1 });
  const ids = doc.symbols.map((s) => s.id);
  assert.equal(new Set(ids).size, 3);
  assert.ok(ids.includes("s1"));
  assert.deepEqual(doc.pipes, []);
  assert.equal(raw.symbols[0].id, undefined, "input untouched");
});

test("edPrepare drops __proto__ keys", () => {
  const raw = JSON.parse('{"symbols":[{"type":"pump","x":1,"y":1,"__proto__":{"polluted":1}}]}');
  const doc = U.edPrepare(raw);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(doc.symbols[0], "__proto__"), false);
});

test("edSnap and edOrtho", () => {
  assert.equal(U.edSnap(14, 10), 10);
  assert.equal(U.edSnap(15, 10), 20);
  assert.equal(U.edSnap(3.333, 0), 3.33);
  assert.deepEqual(U.edOrtho([0, 0], [50, 10]), [50, 0]);
  assert.deepEqual(U.edOrtho([0, 0], [5, -40]), [0, -40]);
});

test("edRoute adds one elbow", () => {
  assert.deepEqual(U.edRoute([0, 0], [100, 0], true), [[100, 0]]);
  assert.deepEqual(U.edRoute([0, 0], [100, 50], true), [[100, 0], [100, 50]]);
  assert.deepEqual(U.edRoute([0, 0], [100, 50], false), [[0, 50], [100, 50]]);
});

test("edSimplify removes duplicates and straight middles", () => {
  assert.deepEqual(U.edSimplify([[0, 0], [0, 0], [10, 0], [20, 0], [20, 10]]), [[0, 0], [20, 0], [20, 10]]);
});

test("ports follow rotation, mirror and scale", () => {
  const base = { type: "pump", x: 100, y: 50 };
  const p = (o) => plain(U.edPortsWorld(Object.assign({}, base, o)));
  assert.deepEqual(p({}), [{ name: "in", x: 80, y: 50 }, { name: "out", x: 120, y: 50 }]);
  assert.deepEqual(p({ rotation: 90 }), [{ name: "in", x: 100, y: 30 }, { name: "out", x: 100, y: 70 }]);
  assert.deepEqual(p({ mirror: true }), [{ name: "in", x: 120, y: 50 }, { name: "out", x: 80, y: 50 }]);
  assert.deepEqual(p({ scale: 2 }), [{ name: "in", x: 60, y: 50 }, { name: "out", x: 140, y: 50 }]);
  // valve_3way_mix B port is at the bottom (0, 20); 270 degrees puts it on the right.
  const v = plain(U.edPortsWorld({ type: "valve_3way_mix", x: 0, y: 0, rotation: 270 }));
  assert.deepEqual(v.find((q) => q.name === "B"), { name: "B", x: 20, y: 0 });
  // Arbitrary degree rotation (45 deg): pump out port (20, 0) -> (14.14, 14.14).
  const p45 = p({ rotation: 45 });
  assert.deepEqual(p45.find((q) => q.name === "out"), { name: "out", x: 114.14, y: 64.14 });
  assert.deepEqual(p({ rotation: -45 }).find((q) => q.name === "out"), { name: "out", x: 114.14, y: 35.86 });
  const b45 = U.edBounds("symbol", { type: "pump", x: 0, y: 0, rotation: 45 });
  assert.equal(b45.x2, 28.28);
  assert.equal(b45.y2, 28.28);
});

test("manifold ports follow the circuit count", () => {
  const xs = (params) => plain(U.edPortsWorld({ type: "manifold", x: 0, y: 0, params })).filter((p) => p.name.startsWith("flow")).map((p) => p.x);
  assert.deepEqual(xs(undefined), [-18, -6, 6, 18]);
  assert.deepEqual(xs({ circuits: 3 }), [-12, 0, 12]);
  assert.equal(xs({ circuits: 8 }).length, 8);
});

test("edSetManifold: pipes stay on their branch, other params are kept", () => {
  const doc = U.edPrepare({
    symbols: [{ id: "m", type: "manifold", x: 100, y: 100, params: { other: 1 } }],
    pipes: [
      { id: "two", points: [[82, 60], [82, 10]] }, // flow1, straight
      { id: "elbow", points: [[200, 20], [94, 20], [94, 60]] }, // ends on flow2
      { id: "gone", points: [[118, 140], [118, 200]] }, // ret4
      { id: "supply", points: [[0, 90], [40, 90]] },
      { id: "free", points: [[83.5, 60], [83.5, 0]] },
      { id: "both", points: [[82, 140], [82, 160], [94, 160], [94, 140]] } // ret1 to ret2
    ]
  });
  const pts = () => Object.fromEntries(plain(doc.pipes).map((p) => [p.id, p.points]));
  const old = pts();
  U.edSetManifold(doc, { kind: "symbol", id: "m" }, { circuits: 3 });
  assert.deepEqual(plain(doc.symbols[0].params), { other: 1, circuits: 3 });
  const now = pts();
  assert.deepEqual(now.two, [[88, 60], [88, 35], [82, 35], [82, 10]]);
  assert.deepEqual(now.elbow, [[200, 20], [100, 20], [100, 60]]);
  assert.deepEqual(now.both, [[88, 140], [88, 160], [100, 160], [100, 140]]);
  for (const id of ["gone", "supply", "free"]) assert.deepEqual(now[id], old[id], id);
});

test("same-side manifold: size, ports, main side", () => {
  const el = (params, o) => Object.assign({ type: "manifold", x: 0, y: 0, params: Object.assign({ layout: "same_side" }, params) }, o);
  const ports = (e) => Object.fromEntries(plain(U.edPortsWorld(e)).map((p) => [p.name, [p.x, p.y]]));
  const p = ports(el({ circuits: 2 }));
  assert.deepEqual(p, { supply: [-120, -10], return: [-120, 30], flow1: [-100, -40], ret1: [-20, -40], flow2: [20, -40], ret2: [100, -40] });
  assert.deepEqual(ports(el({ circuits: 2, side: "right" })).supply, [120, -10]);
  assert.equal(Object.keys(ports(el({ circuits: 99 }))).length, 2 + 32);
  assert.deepEqual(plain(U.edBounds("symbol", el({ circuits: 16 }))), { x1: -960, y1: -40, x2: 960, y2: 40 });
  assert.equal(U.manifoldCircuits({ circuits: 16 }), 8, "the old layout keeps its limit");
  // A radiator above the circuit meets both branches with its own ports.
  assert.deepEqual(plain(U.edPortsWorld({ type: "radiator", x: -60, y: -40 })).map((q) => [q.x, q.y]), [p.flow1, p.ret1]);
});

test("same-side manifold: existing branches stay when the count or side changes", () => {
  for (const o of [{}, { rotation: 90 }, { mirror: true, scale: 1.5 }]) {
    const doc = U.edPrepare({ symbols: [Object.assign({ id: "m", type: "manifold", x: 500, y: 300, params: { layout: "same_side", circuits: 3, side: "right" } }, o)] });
    const ref = { kind: "symbol", id: "m" };
    const at = (name) => plain(U.edPortsWorld(doc.symbols[0])).find((p) => p.name === name);
    const main = at("supply");
    doc.pipes = [{ id: "main", points: [[main.x, main.y], [main.x + 7, main.y + 9], [900, 900]] }];
    const old = [at("flow1"), at("ret3")];
    U.edSetManifold(doc, ref, { circuits: 16 });
    assert.deepEqual([at("flow1"), at("ret3")], old);
    assert.deepEqual(plain(doc.pipes[0].points[0]), [at("supply").x, at("supply").y], "main pipe follows");
    U.edSetManifold(doc, ref, { side: null });
    assert.deepEqual([at("flow1"), at("ret3")], old);
    assert.deepEqual(plain(doc.symbols[0].params), { layout: "same_side", circuits: 16 });
  }
});

test("edSnapPoint prefers a port within the radius", () => {
  const doc = U.edPrepare({ symbols: [{ id: "s1", type: "pump", x: 100, y: 50 }] });
  const a = U.edSnapPoint(doc, 117, 53, 10, 8);
  assert.equal(a.x, 120);
  assert.equal(a.y, 50);
  assert.equal(a.port.name, "out");
  const b = U.edSnapPoint(doc, 147, 53, 10, 8);
  assert.deepEqual([b.x, b.y, b.port], [150, 50, null]);
  const c = U.edSnapPoint(doc, 117, 53, 10, 8, new Set(["symbol:s1"]));
  assert.equal(c.port, null);
});

test("sensor probe handle, origin, snapping and transforms", () => {
  assert.equal(U.edHasProbeHandle({ type: "temp_sensor" }), true);
  assert.equal(U.edHasProbeHandle({ type: "co2_sensor" }), true);
  assert.equal(U.edHasProbeHandle({ type: "thermostat" }), true);
  assert.equal(U.edHasProbeHandle({ type: "pump" }), false);
  assert.equal(U.edHasProbeHandle({ type: "pump", probe: [10, 20] }), true);
  // temp_sensor has tap at (0, 16)
  assert.deepEqual(plain(U.edSymbolProbeOrigin({ type: "temp_sensor", x: 100, y: 50 })), [100, 66]);
  assert.deepEqual(plain(U.edSymbolProbeOrigin({ type: "temp_sensor", x: 100, y: 50, rotation: 90 })), [84, 50]);

  const doc = U.edPrepare({
    pipes: [{ id: "p1", points: [[0, 200], [300, 200]] }],
    symbols: [
      { id: "s1", type: "temp_sensor", x: 150, y: 120, probe: [150, 200] },
      { id: "b1", type: "boiler_gas", x: 400, y: 200 }
    ]
  });
  const ex = new Set(["symbol:s1"]);
  // Snaps onto pipe segment
  const onPipe = U.edSnapProbe(doc, 148, 206, 10, 12, ex);
  assert.deepEqual(plain(onPipe), { x: 148, y: 200, target: "pipe" });
  // Snaps onto boiler edge
  const onSym = U.edSnapProbe(doc, 355, 200, 10, 12, ex);
  assert.equal(onSym.target, "symbol");
  assert.equal(onSym.x, 360);
  // Falls back to grid when far from pipes and symbols
  const onGrid = U.edSnapProbe(doc, 53, 47, 10, 12, ex);
  assert.deepEqual(plain(onGrid), { x: 50, y: 50, target: null });

  // Moving symbol moves probe along
  U.edMove(doc, [{ kind: "symbol", id: "s1" }], 20, -10, true);
  assert.deepEqual(plain(doc.symbols[0].probe), [170, 190]);

  // Scaled & mirrored sensor probe origin
  assert.deepEqual(plain(U.edSymbolProbeOrigin({ type: "temp_sensor", x: 100, y: 50, scale: 2, mirror: true })), [100, 82]);
  assert.deepEqual(plain(U.edSymbolProbeOrigin({ type: "temp_sensor", x: 100, y: 50, scale: 2, mirror: true, rotation: 90 })), [68, 50]);

  // Multi-element rotation & mirroring transform probe coordinates around pivot
  const grp = U.edPrepare({
    symbols: [
      { id: "s1", type: "temp_sensor", x: 100, y: 100, probe: [100, 140] },
      { id: "v1", type: "valve_2way", x: 200, y: 100 }
    ]
  });
  const refs = [{ kind: "symbol", id: "s1" }, { kind: "symbol", id: "v1" }];
  const pivot = U.edPivot(grp, refs, 10);
  const pxBefore = grp.symbols[0].probe.slice();
  U.edRotate(grp, refs, 10);
  assert.deepEqual(plain(grp.symbols[0].probe), [
    U.edRound(pivot[0] - (pxBefore[1] - pivot[1])),
    U.edRound(pivot[1] + (pxBefore[0] - pivot[0]))
  ]);
  const pAfterRot = grp.symbols[0].probe.slice();
  const pivot2 = U.edPivot(grp, refs, 10);
  U.edMirror(grp, refs, 10);
  assert.deepEqual(plain(grp.symbols[0].probe), [U.edRound(2 * pivot2[0] - pAfterRot[0]), pAfterRot[1]]);

  // Undo / redo preserves and restores probe changes
  const h = U.edHistory();
  U.edRecord(h, doc);
  delete doc.symbols[0].probe;
  assert.equal(doc.symbols[0].probe, undefined);
  const undone = U.edUndo(h, doc);
  assert.deepEqual(plain(undone.symbols[0].probe), [170, 190]);
  const redone = U.edRedo(h, undone);
  assert.equal(redone.symbols[0].probe, undefined);
});

test("edSnapProbe snaps to rotated symbol OBB contour, not AABB corner", () => {
  // chiller is 120x60 (hw=60, hh=30), rotated 45 deg around (200, 200).
  const doc = U.edPrepare({
    symbols: [
      { id: "s1", type: "temp_sensor", x: 50, y: 50 },
      { id: "c1", type: "chiller", x: 200, y: 200, rotation: 45 }
    ]
  });
  const ex = new Set(["symbol:s1"]);
  const rad = (45 * Math.PI) / 180;
  const c = Math.cos(rad), sn = Math.sin(rad);
  const wptRaw = (lx, ly) => [200 + lx * c - ly * sn, 200 + lx * sn + ly * c];
  const wpt = (lx, ly) => wptRaw(lx, ly).map(U.edRound);

  // Point in the empty top-right corner of the axis-aligned bounding box
  // (AABB is [136.36, 263.64]^2, so (260, 140) is inside AABB but ~54.85 px outside OBB).
  const emptyCorner = U.edSnapProbe(doc, 260, 140, 10, 12, ex);
  assert.deepEqual(plain(emptyCorner), { x: 260, y: 140, target: null });

  // Point 5 px outside the true rotated top edge (local (0, -35) -> snaps to local (0, -30)).
  const outsideEdge = wptRaw(0, -35);
  const expEdge = wpt(0, -30);
  const snapOut = U.edSnapProbe(doc, outsideEdge[0], outsideEdge[1], 10, 12, ex);
  assert.deepEqual(plain(snapOut), { x: expEdge[0], y: expEdge[1], target: "symbol" });

  // Point 4 px inside the true rotated top edge (local (10, -26) -> snaps to local (10, -30)).
  const insideEdge = wptRaw(10, -26);
  const expInsideEdge = wpt(10, -30);
  const snapIn = U.edSnapProbe(doc, insideEdge[0], insideEdge[1], 10, 12, ex);
  assert.deepEqual(plain(snapIn), { x: expInsideEdge[0], y: expInsideEdge[1], target: "symbol" });

  // Point near the centre inside the rotated symbol snaps to (200, 200).
  const snapCentre = U.edSnapProbe(doc, 203, 198, 10, 12, ex);
  assert.deepEqual(plain(snapCentre), { x: 200, y: 200, target: "symbol" });

  // Scaled rotated symbol (scale: 1.5 -> hw=90, hh=45) snaps to scaled OBB edge.
  doc.symbols[1].scale = 1.5;
  const scaledOut = wptRaw(0, -50);
  const expScaled = wpt(0, -45);
  const snapScaled = U.edSnapProbe(doc, scaledOut[0], scaledOut[1], 10, 12, ex);
  assert.deepEqual(plain(snapScaled), { x: expScaled[0], y: expScaled[1], target: "symbol" });

  // 90 deg rotated chiller (scale 1 -> half-extents 30 along X, 60 along Y) matches axis-aligned edges.
  doc.symbols[1].scale = 1;
  doc.symbols[1].rotation = 90;
  const snap90 = U.edSnapProbe(doc, 235, 210, 10, 12, ex);
  assert.deepEqual(plain(snap90), { x: 230, y: 210, target: "symbol" });
});

test("edMove moves elements and connected pipe ends keep right angles", () => {
  const doc = U.edPrepare({
    symbols: [{ id: "s1", type: "pump", x: 100, y: 50 }],
    pipes: [
      { id: "p1", points: [[0, 50], [80, 50]] },
      { id: "p2", points: [[120, 50], [200, 50], [200, 150]] },
      { id: "p3", points: [[0, 0], [10, 0]] }
    ]
  });
  U.edMove(doc, [{ kind: "symbol", id: "s1" }], 0, 20, true);
  assert.deepEqual([doc.symbols[0].x, doc.symbols[0].y], [100, 70]);
  // two-point pipe: dog-leg added, still orthogonal
  assert.deepEqual(doc.pipes[0].points, [[0, 50], [40, 50], [40, 70], [80, 70]]);
  // three-point pipe: neighbour follows on the same axis
  assert.deepEqual(doc.pipes[1].points, [[120, 70], [200, 70], [200, 150]]);
  assert.deepEqual(doc.pipes[2].points, [[0, 0], [10, 0]]);
  U.edMove(doc, [{ kind: "pipe", id: "p3" }], 5, 5, true);
  assert.deepEqual(doc.pipes[2].points, [[5, 5], [15, 5]]);
});

test("edRotate and edMirror", () => {
  const doc = U.edPrepare({ symbols: [{ id: "s1", type: "pump", x: 0, y: 0 }] });
  const r = [{ kind: "symbol", id: "s1" }];
  U.edRotate(doc, r, 10);
  assert.equal(doc.symbols[0].rotation, 90);
  U.edRotate(doc, r, 10);
  U.edRotate(doc, r, 10);
  U.edRotate(doc, r, 10);
  assert.equal(doc.symbols[0].rotation, undefined, "0 is removed");
  U.edRotate(doc, r, 10);
  U.edMirror(doc, r, 10);
  assert.equal(doc.symbols[0].mirror, true);
  assert.equal(doc.symbols[0].rotation, 270);

  const g = U.edPrepare({
    symbols: [{ id: "a", type: "pump", x: 0, y: 0 }],
    labels: [{ id: "l", x: 100, y: 0, anchor: "start" }]
  });
  const refs = [{ kind: "symbol", id: "a" }, { kind: "label", id: "l" }];
  U.edMirror(g, refs, 10);
  assert.ok(g.symbols[0].x > g.labels[0].x, "positions swapped");
  assert.equal(g.labels[0].anchor, "end");
});

test("edResize, edSetField, edRename, edDelete", () => {
  const doc = U.edPrepare({ symbols: [{ id: "s1", type: "pump", x: 0, y: 0 }], texts: [{ id: "t1", x: 0, y: 0, text: "a" }] });
  const s = { kind: "symbol", id: "s1" };
  U.edResize(doc, [s, { kind: "text", id: "t1" }], 2);
  assert.equal(doc.symbols[0].scale, 2);
  assert.equal(doc.texts[0].size, 32);
  assert.equal(U.edSetField(doc, s, "entity", "switch.a"), true);
  assert.equal(doc.symbols[0].entity, "switch.a");
  U.edSetField(doc, s, "entity", "");
  assert.equal("entity" in doc.symbols[0], false);
  assert.equal(U.edSetField(doc, s, "__proto__", { x: 1 }), false);
  assert.equal(U.edSetField(doc, s, "id", "zz"), false);
  assert.equal(U.edRename(doc, s, "bad id"), false);
  assert.equal(U.edRename(doc, s, "pump_1"), true);
  assert.equal(doc.symbols[0].id, "pump_1");
  U.edDelete(doc, [{ kind: "symbol", id: "pump_1" }]);
  assert.equal(doc.symbols.length, 0);
  assert.equal(doc.texts.length, 1);
});

test("edCopy / edPaste: new ids, offset, independent copies", () => {
  const doc = U.edPrepare({ symbols: [{ id: "s1", type: "pump", x: 10, y: 10, params: { n: 1 } }] });
  const clip = U.edCopy(doc, [{ kind: "symbol", id: "s1" }]);
  const refs = U.edPaste(doc, clip, 20, 20);
  assert.equal(refs.length, 1);
  assert.notEqual(refs[0].id, "s1");
  const copy = U.edFind(doc, refs[0]);
  assert.deepEqual([copy.x, copy.y], [30, 30]);
  copy.params.n = 2;
  assert.equal(doc.symbols[0].params.n, 1);
  assert.deepEqual(U.edPaste(doc, null, 0, 0), []);
});

test("history: undo / redo", () => {
  const h = U.edHistory();
  let doc = U.edPrepare({ symbols: [] });
  U.edRecord(h, doc);
  U.edAdd(doc, "symbol", { type: "pump", x: 1, y: 1 });
  doc = U.edUndo(h, doc);
  assert.equal(doc.symbols.length, 0);
  doc = U.edRedo(h, doc);
  assert.equal(doc.symbols.length, 1);
  assert.equal(U.edRedo(h, doc), null);
  for (let i = 0; i < 150; i++) {
    U.edRecord(h, doc);
    U.edAdd(doc, "text", { x: i, y: 0, text: "x" });
  }
  assert.equal(h.past.length, 100);
});

test("palette: every symbol type exactly once, search by localized name", () => {
  const groups = U.edPaletteGroups("hu", "");
  const all = groups.flatMap((g) => g.types);
  assert.deepEqual(all.slice().sort(), U.SYMBOL_TYPES());
  assert.equal(groups.find((g) => g.cat === "other"), undefined, "every type has a category");
  const hit = U.edPaletteGroups("hu", "szivattyu").flatMap((g) => g.types);
  assert.ok(hit.includes("pump"));
  assert.ok(!hit.includes("radiator"));
  assert.deepEqual(U.edPaletteGroups("en", "zzzz"), []);
});

test("edHitRect", () => {
  const doc = U.edPrepare({ symbols: [{ id: "a", type: "pump", x: 0, y: 0 }, { id: "b", type: "pump", x: 300, y: 300 }] });
  const hit = U.edHitRect(doc, { x1: -50, y1: -50, x2: 50, y2: 50 });
  assert.deepEqual(plain(hit), [{ kind: "symbol", id: "a" }]);
});

// ---- YAML ----

test("yamlDump / yamlParse round trip", () => {
  const cfg = {
    type: "custom:hvac-drawer-card",
    schema: 1,
    title: "Kazánkör: fő",
    canvas: { width: 800, height: 450 },
    options: { animations: false },
    pipes: [{ id: "p1", medium: "supply", points: [[0, 0], [100.5, 0]] }],
    symbols: [
      {
        id: "s1", type: "pump", x: 10, y: 20, entity: "switch.kazan_kor1_szivattyu",
        name: "on", tap_action: { action: "toggle", confirmation: { text: "Sure? #1" } },
        state_rules: [{ when: { state: ["on", "heat"] }, look: "running" }, { when: {}, look: "stopped" }]
      }
    ],
    texts: [{ id: "t1", x: 1, y: 2, text: "Line1\nLine2 'q' \"d\"" }, { id: "t2", x: 0, y: 0, text: "123" }],
    empty_list: [],
    empty_obj: {},
    n: null
  };
  const text = U.yamlDump(cfg);
  const r = U.yamlParse(text);
  assert.equal(r.ok, true, JSON.stringify(r) + "\n" + text);
  assert.deepEqual(plain(r.value), cfg);
});

test("yamlParse: HA style YAML", () => {
  const text = [
    "# comment",
    "type: custom:hvac-drawer-card",
    "title: 'It''s mine'   # trailing",
    "canvas: {width: 400, height: 200}",
    "symbols:",
    "- id: s1",
    "  type: pump",
    "  x: 10",
    "  y: -2.5e1",
    "  state_rules:",
    "    - when:",
    "        state: on",
    "      look: running",
    "pipes:",
    "  - points:",
    "      - [0, 0]",
    "      - [10,",
    "         0]",
    "texts:",
    "  - text: |",
    "      a",
    "      b",
    "    x: 1",
    "    y: 1",
    "  - text: >-",
    "      folded",
    "      line",
    "    x: 2",
    "    y: 2"
  ].join("\n");
  const r = U.yamlParse(text);
  assert.equal(r.ok, true, JSON.stringify(r));
  const v = r.value;
  assert.equal(v.title, "It's mine");
  assert.deepEqual(plain(v.canvas), { width: 400, height: 200 });
  assert.equal(v.symbols[0].y, -25);
  assert.equal(v.symbols[0].state_rules[0].when.state, "on");
  assert.deepEqual(plain(v.pipes[0].points), [[0, 0], [10, 0]]);
  assert.equal(v.texts[0].text, "a\nb\n");
  assert.equal(v.texts[1].text, "folded line");
});

test("yamlParse rejects unsafe or unsupported input", () => {
  const bad = (s, code) => {
    const r = U.yamlParse(s);
    assert.equal(r.ok, false, s);
    assert.equal(r.code, code, s + " -> " + JSON.stringify(r));
  };
  bad("a: &x [1]\nb: *x", "yaml_unsupported");
  bad("a: !!python/object 1", "yaml_unsupported");
  bad("a: 1\n---\nb: 2", "yaml_multi_doc");
  bad("a: 1\na: 2", "yaml_dup_key");
  bad("a:\n\tb: 1", "yaml_tab");
  bad("a: [1, 2", "yaml_syntax");
  bad("", "import_empty");
  const deep = "a: " + "[".repeat(100) + "]".repeat(100);
  bad(deep, "yaml_too_big");
});

test("yamlParse drops __proto__ keys", () => {
  const r = U.yamlParse("__proto__:\n  polluted: 1\nok: 1\nx: {__proto__: 1}");
  assert.equal(r.ok, true);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(Object.keys(r.value), ["ok", "x"]);
  assert.deepEqual(Object.keys(r.value.x), []);
});

test("edImportText: JSON, YAML, size limit, not an object, validation errors", () => {
  const j = U.edImportText('{"symbols":[{"type":"pump","x":1,"y":2}]}');
  assert.equal(j.ok, true);
  assert.equal(j.format, "json");
  const y = U.edImportText("symbols:\n  - type: pump\n    x: 1\n    y: oops\n");
  assert.equal(y.ok, true);
  assert.equal(y.format, "yaml");
  assert.deepEqual(y.errors.map((e) => e.code), ["bad_coord"]);
  assert.equal(U.edImportText("- 1\n- 2").code, "import_not_object");
  assert.equal(U.edImportText("   ").code, "import_empty");
  const big = "a: " + "x".repeat(600 * 1024);
  assert.equal(U.edImportText(big).code, "import_too_big");
  // Surrogate-pair emojis count as 4 UTF-8 bytes each (not 6): 8 + 131070 * 4 = 524288 B fits, 131071 exceeds.
  const exactEmoji = '{"a":"' + "🔥".repeat(131070) + '"}';
  assert.equal(U.edImportText(exactEmoji).ok, true);
  const overEmoji = '{"a":"' + "🔥".repeat(131071) + '"}';
  assert.equal(U.edImportText(overEmoji).code, "import_too_big");
});

test("edExportText: YAML and JSON, empty lists dropped", () => {
  const doc = U.edPrepare({ type: "custom:hvac-drawer-card", symbols: [{ type: "pump", x: 1, y: 2 }], pipes: [] });
  const y = U.edExportText(doc, "yaml");
  assert.ok(!/pipes/.test(y));
  assert.deepEqual(plain(U.yamlParse(y).value), plain(U.edOutput(doc)));
  const j = JSON.parse(U.edExportText(doc, "json"));
  assert.equal(j.symbols[0].type, "pump");
});

test("EDITOR_TEMPLATES and edApplyTemplate: valid configs, orthogonal pipes, preserves options and returns independent clones", () => {
  assert.equal(U.EDITOR_TEMPLATES.length, 3);
  const ids = U.EDITOR_TEMPLATES.map((tpl) => tpl.id);
  assert.deepEqual(ids, ["boiler_loop", "heat_pump_loop", "ahu_basic"]);
  const validTypes = new Set(U.SYMBOL_TYPES());

  for (const tpl of U.EDITOR_TEMPLATES) {
    assert.ok(U.t("hu", tpl.labelKey) !== tpl.labelKey, "hu label for " + tpl.id);
    assert.ok(U.t("en", tpl.labelKey) !== tpl.labelKey, "en label for " + tpl.id);
    const applied = U.edApplyTemplate({ type: "custom:hvac-drawer-card", schema: 1 }, tpl.id);
    const res = U.normalizeConfig(applied);
    assert.deepEqual(res.errors, [], tpl.id + " should normalize with 0 errors");
    assert.ok(applied.symbols.length >= 6, tpl.id + " has symbols");
    assert.ok(applied.pipes.length >= 6, tpl.id + " has pipes");
    for (const sym of applied.symbols) {
      assert.ok(validTypes.has(sym.type), tpl.id + ": valid symbol type " + sym.type);
    }
    for (const pipe of applied.pipes) {
      for (let i = 0; i + 1 < pipe.points.length; i++) {
        const [x1, y1] = pipe.points[i];
        const [x2, y2] = pipe.points[i + 1];
        assert.ok(x1 === x2 || y1 === y2, `${tpl.id} pipe ${pipe.id} segment ${i} must be orthogonal`);
      }
    }
  }

  assert.equal(U.edApplyTemplate({}, "nonexistent"), null);

  const orig = {
    type: "custom:hvac-drawer-card",
    schema: 1,
    grid_options: { columns: 12, rows: 6 },
    visibility: [{ condition: "user", users: ["u1"] }],
    options: { animations: false, symbol_style: "modern" },
    custom_symbols: [{ id: "my_box", label: "Box", size: [40, 40], svg: "<rect x='0' y='0' width='40' height='40'/>" }],
    symbols: [{ id: "old", type: "pump", x: 10, y: 10 }],
    bells: [{ id: "b1", x: 20, y: 20, entities: ["binary_sensor.test_fault"] }]
  };
  const a = U.edApplyTemplate(orig, "boiler_loop");
  const b = U.edApplyTemplate(orig, "boiler_loop");
  assert.equal(a.type, "custom:hvac-drawer-card");
  assert.equal(a.schema, 1);
  assert.deepEqual(plain(a.grid_options), { columns: 12, rows: 6 }, "preserves unknown Lovelace root keys");
  assert.deepEqual(plain(a.visibility), [{ condition: "user", users: ["u1"] }]);
  assert.deepEqual(plain(a.options), { animations: false, symbol_style: "modern" });
  assert.equal(a.custom_symbols.length, 1);
  assert.equal(a.bells, undefined, "old bells cleared");
  assert.ok(a.symbols.some((s) => s.id === "boiler"));
  a.symbols[0].x = 9999;
  a.options.animations = true;
  a.grid_options.columns = 6;
  assert.notEqual(b.symbols[0].x, 9999, "independent symbol clone");
  assert.equal(orig.options.animations, false, "original options untouched");
  assert.equal(orig.grid_options.columns, 12, "original root keys untouched");
});

// An SVG of roughly `size` characters that the sanitiser accepts.
function bigSvg(size) {
  const rect = '<rect x="2" y="2" width="56" height="76" fill="active"/>';
  return '<svg viewBox="0 0 60 80">' + rect.repeat(Math.ceil(size / rect.length)) + "</svg>";
}

function svgConfig(svg) {
  return {
    type: "custom:hvac-drawer-card",
    custom_symbols: [{ id: "big", svg }],
    symbols: [{ id: "s1", type: "custom_big", x: 100, y: 100 }],
  };
}

test("editor: a custom SVG between 5000 and 32768 bytes survives edit, export and import (#80)", () => {
  for (const size of [7500, 20000]) {
    const svg = bigSvg(size);
    assert.ok(svg.length > 5000 && svg.length < 32768);
    assert.deepStrictEqual(U.normalizeConfig(svgConfig(svg)).errors, []);
    const doc = U.edPrepare(svgConfig(svg));
    assert.equal(doc.custom_symbols[0].svg, svg);
    assert.equal(U.edOutput(doc).custom_symbols[0].svg, svg);
    for (const format of ["yaml", "json"]) {
      const r = U.edImportText(U.edExportText(doc, format));
      assert.equal(r.ok, true);
      assert.equal(r.config.custom_symbols[0].svg, svg, format);
      assert.deepStrictEqual(r.errors, []);
    }
  }
});

test("editor: an SVG over the limit is kept and reported, not cut (#80)", () => {
  const svg = bigSvg(40000);
  const r = U.edImportText(U.edExportText(U.edPrepare(svgConfig(svg)), "yaml"));
  assert.equal(r.config.custom_symbols[0].svg, svg);
  assert.ok(r.errors.some((e) => e.code === "bad_svg"));
});

test("editor: long lists and large objects are not cut (#80)", () => {
  const extra = Object.fromEntries(Array.from({ length: 250 }, (_, i) => ["k" + i, i]));
  const list = Array.from({ length: 1200 }, (_, i) => i);
  const out = U.edOutput(U.edPrepare({ extra, list }));
  assert.equal(Object.keys(out.extra).length, 250);
  assert.equal(out.list.length, 1200);
});

test("editor: given ids are reserved before missing ones are assigned, like the card (#86)", () => {
  const raw = {
    symbols: [
      { type: "fan", x: 1, y: 1 },
      { id: "s1", type: "pump", x: 2, y: 2 },
      { id: "s1", type: "pump", x: 3, y: 3 },
      { type: "fan", x: 4, y: 4 },
    ],
  };
  const card = U.normalizeConfig(raw).config.symbols.map((s) => s.id);
  assert.deepStrictEqual(card, ["s2", "s1", "s3", "s4"]);
  assert.deepStrictEqual(U.edPrepare(raw).symbols.map((s) => s.id), card);
});

test("edBounds: a pipe with a very large number of points (PR #91 review)", () => {
  const points = Array.from({ length: 200000 }, (_, i) => [i % 1000, i % 500]);
  assert.deepStrictEqual(U.edBounds("pipe", { points }), { x1: 0, y1: 0, x2: 999, y2: 499 });
});
