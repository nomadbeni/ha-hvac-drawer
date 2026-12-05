// Pure Tessera compact schematic exporter (M5, hvac-tessera-v1).
// Converts a card configuration into a compact, deterministic wire string and
// entity slot map (e1..e12) that fits within Tessera's Plugin API 0.31
// OPTIONS_BYTES (1280 B) limit for native LVGL rendering on ESP32 screens.
// Zero DOM access; independently unit-tested under node.

const TESSERA_FORMAT = "hvac-tessera-v1";
const TESSERA_MAX_ENTITIES = 12;
const TESSERA_MAX_OPTION_BYTES = 1280;

const TESSERA_MEDIUM_CODE = Object.freeze({
  supply: "s",
  return: "r",
  dhw: "d",
  dhw_circ: "c",
  cold: "w",
  gas: "g",
  refrigerant: "f",
  air_supply: "a",
  air_extract: "e",
  generic: "n",
});

// Maps every built-in symbol type to a compact 2-letter LVGL drawing category.
// Custom or unknown symbols map to "cu".
const TESSERA_SYMBOL_KIND = Object.freeze({
  boiler_gas: "bo",
  district_heating_station: "bo",
  heat_pump_monoblock: "hp",
  heat_pump_indoor: "hp",
  compressor: "hp",
  electric_heater: "eh",
  heating_coil: "eh",
  pv_panel: "pv",
  solar_collector: "pv",
  dhw_tank: "tk",
  buffer_tank: "tk",
  chilled_water_tank: "tk",
  expansion_vessel: "tk",
  hydraulic_separator: "tk",
  water_softener: "tk",
  pump: "pu",
  motor: "pu",
  valve_2way: "v2",
  valve_2way_motor: "v2",
  valve_balancing: "v2",
  valve_bypass: "v2",
  valve_check: "v2",
  valve_safety: "v2",
  valve_thermostatic: "v2",
  air_vent: "v2",
  strainer: "v2",
  valve_3way: "v3",
  valve_3way_mix: "v3",
  radiator: "ra",
  fan_coil: "ra",
  floor_heating: "fh",
  manifold: "mf",
  fan: "fn",
  fan_axial: "fn",
  ahu_frame: "fn",
  air_diffuser: "fn",
  silencer: "fn",
  damper: "dm",
  fire_damper: "dm",
  vav_box: "dm",
  chiller: "ch",
  cooling_tower: "ch",
  dry_cooler: "ch",
  cooling_coil: "ch",
  ac_indoor: "ch",
  ac_outdoor: "ch",
  vrf_indoor: "ch",
  humidifier: "ch",
  plate_heat_exchanger: "hx",
  heat_recovery_plate: "hx",
  heat_recovery_wheel: "hx",
  runaround_coil: "hx",
  runaround_system: "hx",
  filter: "fl",
  temp_sensor: "sn",
  thermometer: "sn",
  pressure_sensor: "sn",
  dp_sensor: "sn",
  flow_switch: "sn",
  duct_temp_sensor: "sn",
  duct_humidity_sensor: "sn",
  duct_pressure_sensor: "sn",
  controller: "ct",
  thermostat: "ct",
  service_switch: "ct",
  heat_meter: "mt",
  water_meter: "mt",
  gas_meter: "mt",
  electricity_meter: "mt",
});

function tesseraUtf8Bytes(s) {
  if (typeof s !== "string") return 0;
  if (typeof TextEncoder === "function") return new TextEncoder().encode(s).length;
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

function tesseraNormCoord(val, span) {
  const s = span > 0 ? span : 100;
  const n = Math.round(((toNumber(val) || 0) / s) * 100);
  return clamp(n, 0, 100);
}

function tesseraRotStep(deg) {
  const r = Math.round((toNumber(deg) || 0) / 90);
  return ((r % 4) + 4) % 4;
}

function tesseraSanitizeUnit(raw) {
  if (typeof raw !== "string") return "";
  // Strip wire delimiters and control characters; keep short readable suffix.
  const cleaned = raw.replace(/[;,:.\-+\r\n\t\x00-\x1f]/g, "").trim();
  return cleaned.slice(0, 6);
}

function tesseraActionCode(sym) {
  const tap = sym && sym.tap_action && typeof sym.tap_action === "object" ? sym.tap_action.action : null;
  if (tap === "toggle") return "t";
  if (tap === "perform-action" || tap === "call-service") return "p";
  if (tap === "none") return "n";
  // Default interactive hint for controllable domains when no explicit action set.
  if (typeof sym.entity === "string") {
    const dom = sym.entity.split(".")[0];
    if (dom === "switch" || dom === "fan" || dom === "light" || dom === "input_boolean") return "t";
  }
  return "n";
}

function tesseraSymbolKind(type) {
  if (typeof type !== "string") return "cu";
  return Object.prototype.hasOwnProperty.call(TESSERA_SYMBOL_KIND, type) ? TESSERA_SYMBOL_KIND[type] : "cu";
}

function tesseraIdxChar(idx) {
  return idx >= 0 && idx < 36 ? idx.toString(36) : "";
}

function tesseraSimplifyNormPoints(pts) {
  const out = [];
  for (const p of pts) {
    if (out.length && out[out.length - 1][0] === p[0] && out[out.length - 1][1] === p[1]) continue;
    out.push(p);
  }
  if (out.length < 3) return out;
  const reduced = [out[0]];
  for (let i = 1; i < out.length - 1; i++) {
    const a = reduced[reduced.length - 1];
    const b = out[i];
    const c = out[i + 1];
    const sameX = a[0] === b[0] && b[0] === c[0];
    const sameY = a[1] === b[1] && b[1] === c[1];
    if (!sameX && !sameY) reduced.push(b);
  }
  reduced.push(out[out.length - 1]);
  return reduced;
}

function tesseraBuildOptionsObj(title, schema, entities) {
  const opts = {};
  if (title) opts.title = title;
  opts.schema = schema;
  for (const e of entities) opts[e.slot] = e.entity;
  return opts;
}

function tesseraSerialize(pipes, symbols, labels, bells, includeFlow) {
  const parts = ["v1"];
  for (const p of pipes) {
    const pts = p.pts.map((q) => q[0] + "." + q[1]).join("-");
    let rec = "P:" + p.med + "," + pts;
    if (includeFlow && p.flowIdx >= 0) rec += "," + tesseraIdxChar(p.flowIdx);
    parts.push(rec);
  }
  for (const s of symbols) {
    let rec = "S:" + s.kind + "," + s.x + "," + s.y + "," + s.rot;
    const hasE = s.eIdx >= 0;
    const hasA = s.alarmIdx >= 0;
    const hasAct = hasE && s.act !== "n";
    if (hasE || hasA) {
      rec += "," + (hasE ? tesseraIdxChar(s.eIdx) : "");
      if (hasAct || hasA) {
        rec += "," + (hasE ? s.act : "n");
        if (hasA) rec += "," + tesseraIdxChar(s.alarmIdx);
      }
    }
    parts.push(rec);
  }
  for (const l of labels) {
    let rec = "L:" + l.x + "," + l.y + "," + tesseraIdxChar(l.eIdx);
    const hasUnit = l.unit.length > 0;
    const hasPrec = l.prec !== null;
    if (hasPrec || hasUnit) {
      rec += "," + (hasPrec ? String(l.prec) : "");
      if (hasUnit) rec += "," + l.unit;
    }
    parts.push(rec);
  }
  for (const b of bells) {
    parts.push("B:" + b.x + "," + b.y + "," + b.eIdxs.map(tesseraIdxChar).join("+"));
  }
  return parts.join(";");
}

// Export a raw or normalized card config into the compact Tessera plugin payload.
function edExportTessera(rawConfig) {
  const norm = normalizeConfig(rawConfig || {});
  const cfg = norm.config;
  const W = cfg.canvas.width || 1200;
  const H = cfg.canvas.height || 700;
  const title = typeof cfg.title === "string" ? cfg.title.trim().slice(0, 32) : "";

  const entities = [];
  const entityMap = Object.create(null);
  const omittedEntities = [];
  const omittedSet = Object.create(null);

  const registerEntity = (entityId, role, name) => {
    if (typeof entityId !== "string" || !entityId) return -1;
    if (Object.prototype.hasOwnProperty.call(entityMap, entityId)) return entityMap[entityId];
    if (entities.length >= TESSERA_MAX_ENTITIES) {
      if (!omittedSet[entityId]) {
        omittedSet[entityId] = true;
        omittedEntities.push(entityId);
      }
      return -1;
    }
    const idx = entities.length;
    entityMap[entityId] = idx;
    entities.push({
      index: idx,
      slot: "e" + (idx + 1),
      entity: entityId,
      role,
      name: typeof name === "string" && name ? name : entityId,
    });
    return idx;
  };

  // Priority 1: interactive symbols (toggle / perform-action).
  for (const s of cfg.symbols) {
    if (s.entity && tesseraActionCode(s) !== "n") registerEntity(s.entity, "symbol", s.name || s.id);
  }
  // Priority 2: alarm entities (bells and symbol alarms).
  for (const b of cfg.bells) {
    for (const eid of b.entities) registerEntity(eid, "alarm", b.name || b.id);
  }
  for (const s of cfg.symbols) {
    if (s.alarm && s.alarm.entity) registerEntity(s.alarm.entity, "alarm", s.name || s.id);
  }
  // Priority 3: remaining symbols.
  for (const s of cfg.symbols) {
    if (s.entity) registerEntity(s.entity, "symbol", s.name || s.id);
  }
  // Priority 4: labels.
  for (const l of cfg.labels) {
    if (l.entity) registerEntity(l.entity, "label", l.id);
  }
  // Priority 5: pipe flow sensors.
  for (const p of cfg.pipes) {
    if (p.flow) registerEntity(p.flow, "flow", p.id);
  }

  let customCount = 0;
  const pipes = [];
  for (const p of cfg.pipes) {
    const rawPts = (p.points || []).map((pt) => [tesseraNormCoord(pt[0], W), tesseraNormCoord(pt[1], H)]);
    const pts = tesseraSimplifyNormPoints(rawPts);
    if (pts.length < 2) continue;
    const med = Object.prototype.hasOwnProperty.call(TESSERA_MEDIUM_CODE, p.medium) ? TESSERA_MEDIUM_CODE[p.medium] : "n";
    const flowIdx = p.flow && Object.prototype.hasOwnProperty.call(entityMap, p.flow) ? entityMap[p.flow] : -1;
    pipes.push({ med, pts, flowIdx });
  }

  const symbols = [];
  for (const s of cfg.symbols) {
    const kind = tesseraSymbolKind(s.type);
    if (kind === "cu") customCount++;
    const eIdx = s.entity && Object.prototype.hasOwnProperty.call(entityMap, s.entity) ? entityMap[s.entity] : -1;
    const alarmIdx = s.alarm && s.alarm.entity && Object.prototype.hasOwnProperty.call(entityMap, s.alarm.entity) ? entityMap[s.alarm.entity] : -1;
    symbols.push({
      kind,
      x: tesseraNormCoord(s.x, W),
      y: tesseraNormCoord(s.y, H),
      rot: tesseraRotStep(s.rotation),
      eIdx,
      act: tesseraActionCode(s),
      alarmIdx,
    });
  }

  const labels = [];
  for (const l of cfg.labels) {
    const eIdx = l.entity && Object.prototype.hasOwnProperty.call(entityMap, l.entity) ? entityMap[l.entity] : -1;
    if (eIdx < 0) continue;
    const prec = typeof l.precision === "number" && Number.isFinite(l.precision) ? clamp(Math.round(l.precision), 0, 4) : null;
    labels.push({
      x: tesseraNormCoord(l.x, W),
      y: tesseraNormCoord(l.y, H),
      eIdx,
      prec,
      unit: tesseraSanitizeUnit(l.suffix),
    });
  }

  const bells = [];
  for (const b of cfg.bells) {
    const idxs = [];
    for (const eid of b.entities) {
      if (Object.prototype.hasOwnProperty.call(entityMap, eid) && idxs.indexOf(entityMap[eid]) < 0) {
        idxs.push(entityMap[eid]);
      }
    }
    if (!idxs.length) continue;
    bells.push({
      x: tesseraNormCoord(b.x, W),
      y: tesseraNormCoord(b.y, H),
      eIdxs: idxs,
    });
  }

  const warnings = [];
  if (omittedEntities.length) {
    warnings.push({ code: "entity_limit", max: TESSERA_MAX_ENTITIES, count: omittedEntities.length, entities: omittedEntities });
  }
  if (customCount > 0) {
    warnings.push({ code: "custom_simplified", count: customCount });
  }

  let curPipes = pipes;
  let curSymbols = symbols;
  let curLabels = labels;
  let includeFlow = true;
  let pruned = 0;

  const measure = () => {
    const schema = tesseraSerialize(curPipes, curSymbols, curLabels, bells, includeFlow);
    const options = tesseraBuildOptionsObj(title, schema, entities);
    const totalOptionBytes = tesseraUtf8Bytes(JSON.stringify(options));
    return { schema, options, schemaBytes: tesseraUtf8Bytes(schema), totalOptionBytes };
  };

  let res = measure();
  if (res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES && includeFlow) {
    includeFlow = false;
    res = measure();
  }
  if (res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES && curPipes.length) {
    // Drop decorative (non-flow) pipes from the end until within budget.
    const nextPipes = curPipes.slice();
    while (nextPipes.length && res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES) {
      nextPipes.pop();
      pruned++;
      curPipes = nextPipes;
      res = measure();
    }
  }
  if (res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES && curLabels.length) {
    const nextLabels = curLabels.slice();
    while (nextLabels.length && res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES) {
      nextLabels.pop();
      pruned++;
      curLabels = nextLabels;
      res = measure();
    }
  }
  if (res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES && curSymbols.length) {
    const nextSymbols = curSymbols.slice();
    while (nextSymbols.length && res.totalOptionBytes > TESSERA_MAX_OPTION_BYTES) {
      const dropAt = nextSymbols.findIndex((s) => s.eIdx < 0 && s.alarmIdx < 0);
      if (dropAt < 0) break;
      nextSymbols.splice(dropAt, 1);
      pruned++;
      curSymbols = nextSymbols;
      res = measure();
    }
  }

  if (pruned > 0) {
    warnings.push({ code: "pruned", count: pruned });
  }
  const fits = res.totalOptionBytes <= TESSERA_MAX_OPTION_BYTES;
  if (!fits) {
    warnings.push({ code: "over_budget", bytes: res.totalOptionBytes, max: TESSERA_MAX_OPTION_BYTES });
  }

  const payload = {
    format: TESSERA_FORMAT,
    title,
    schema: res.schema,
    entities: entities.map((e) => ({ slot: e.slot, entity: e.entity, role: e.role, name: e.name })),
    options: res.options,
    bytes: {
      schemaBytes: res.schemaBytes,
      totalOptionBytes: res.totalOptionBytes,
      maxOptionBytes: TESSERA_MAX_OPTION_BYTES,
      fits,
    },
    warnings,
  };
  return payload;
}

// Parse a hvac-tessera-v1 wire string back into structured records (for tests & verification).
function edParseTessera(schema) {
  if (typeof schema !== "string" || !schema) return { ok: false, error: "empty" };
  const recs = schema.split(";");
  if (recs[0] !== "v1") return { ok: false, error: "bad_version" };
  const pipes = [];
  const symbols = [];
  const labels = [];
  const bells = [];
  const parseIdx = (s) => {
    if (!s) return -1;
    if (!/^[0-9a-b]$/.test(s)) return -2;
    return parseInt(s, 36);
  };
  for (let i = 1; i < recs.length; i++) {
    const r = recs[i];
    if (!r) continue;
    const tag = r.slice(0, 2);
    const body = r.slice(2);
    if (tag === "P:") {
      const f = body.split(",");
      if (f.length < 2 || f.length > 3) return { ok: false, error: "bad_pipe" };
      const pts = f[1].split("-").map((pair) => {
        const xy = pair.split(".");
        return [Number(xy[0]), Number(xy[1])];
      });
      if (pts.length < 2 || pts.some((p) => !Number.isInteger(p[0]) || !Number.isInteger(p[1]))) return { ok: false, error: "bad_pipe_pts" };
      const flowIdx = f.length === 3 ? parseIdx(f[2]) : -1;
      if (flowIdx === -2) return { ok: false, error: "bad_idx" };
      pipes.push({ med: f[0], pts, flowIdx });
    } else if (tag === "S:") {
      const f = body.split(",");
      if (f.length < 4 || f.length > 7) return { ok: false, error: "bad_symbol" };
      const x = Number(f[1]);
      const y = Number(f[2]);
      const rot = Number(f[3]);
      if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(rot)) return { ok: false, error: "bad_symbol_num" };
      const eIdx = f.length >= 5 ? parseIdx(f[4]) : -1;
      const act = f.length >= 6 && f[5] ? f[5] : "n";
      const alarmIdx = f.length >= 7 ? parseIdx(f[6]) : -1;
      if (eIdx === -2 || alarmIdx === -2) return { ok: false, error: "bad_idx" };
      symbols.push({ kind: f[0], x, y, rot, eIdx, act, alarmIdx });
    } else if (tag === "L:") {
      const f = body.split(",");
      if (f.length < 3 || f.length > 5) return { ok: false, error: "bad_label" };
      const x = Number(f[0]);
      const y = Number(f[1]);
      const eIdx = parseIdx(f[2]);
      if (!Number.isInteger(x) || !Number.isInteger(y) || eIdx < 0) return { ok: false, error: "bad_label_val" };
      const prec = f.length >= 4 && f[3] !== "" ? Number(f[3]) : null;
      const unit = f.length >= 5 ? f[4] : "";
      labels.push({ x, y, eIdx, prec, unit });
    } else if (tag === "B:") {
      const f = body.split(",");
      if (f.length !== 3) return { ok: false, error: "bad_bell" };
      const x = Number(f[0]);
      const y = Number(f[1]);
      const eIdxs = f[2].split("+").map(parseIdx);
      if (!Number.isInteger(x) || !Number.isInteger(y) || !eIdxs.length || eIdxs.some((k) => k < 0)) return { ok: false, error: "bad_bell_val" };
      bells.push({ x, y, eIdxs });
    } else {
      return { ok: false, error: "unknown_record" };
    }
  }
  return { ok: true, version: 1, pipes, symbols, labels, bells };
}
