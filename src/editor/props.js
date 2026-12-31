// Property panel of the drawing studio. Everything is built with
// createElement / textContent / value; no markup strings.
// S is the studio: { doc, sel, lang, cfg, problems, setField(ref, key, value, rebuild),
// apply(fn, rebuild), select(refs), rename(ref, id) }.

const ED_ACTION_KEYS = ["tap_action", "hold_action", "double_tap_action"];
const ED_COND_KEYS = ["state", "state_not", "above", "below", "unavailable"];

function edNode(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function edLabelled(text, control, check, key, hint) {
  const wrap = edNode("label", "fld" + (check ? " chk" : ""));
  if (key) control.setAttribute("data-f", key);
  if (check) {
    wrap.appendChild(control);
    wrap.appendChild(edNode("span", "", text));
  } else {
    wrap.appendChild(edNode("span", "", text));
    wrap.appendChild(control);
  }
  if (hint) {
    const hid = "ed-fh-" + String(key || "field").replace(/[^a-zA-Z0-9_-]/g, "_");
    const h = edNode("div", "fld-help", hint);
    h.id = hid;
    control.setAttribute("aria-describedby", hid);
    wrap.appendChild(h);
  }
  return wrap;
}

// Text / number / entity input. onCommit(value) returns false to mark it invalid.
function edTextField(text, value, onCommit, opts) {
  const o = opts || {};
  const input = edNode(o.multiline ? "textarea" : "input");
  if (!o.multiline) input.type = o.type || "text";
  if (o.list) input.setAttribute("list", o.list);
  if (o.placeholder) input.placeholder = o.placeholder;
  if (o.step) input.step = o.step;
  if (o.multiline) input.rows = o.rows || 3;
  input.autocomplete = "off";
  input.spellcheck = false;
  input.value = value === undefined || value === null ? "" : String(value);
  input.addEventListener("change", () => {
    const ok = onCommit(input.value);
    input.setAttribute("aria-invalid", ok === false ? "true" : "false");
  });
  return edLabelled(text, input, false, o.key || text, o.hint);
}

function edCheckField(text, checked, onChange, key, hint) {
  const input = edNode("input");
  input.type = "checkbox";
  input.checked = !!checked;
  input.addEventListener("change", () => onChange(input.checked));
  return edLabelled(text, input, true, key || text, hint);
}

function edSelectField(text, value, options, onChange, key, hint) {
  const sel = edNode("select");
  for (const [v, label] of options) {
    const o = edNode("option", "", label);
    o.value = v;
    sel.appendChild(o);
  }
  sel.value = value;
  sel.addEventListener("change", () => onChange(sel.value));
  return edLabelled(text, sel, false, key || text, hint);
}

function edNumOrNull(v) {
  return String(v).trim() === "" ? null : toNumber(v);
}

// Entity field: valid entity id or empty (removes the key).
function edEntityField(S, text, value, onValue, key, hint) {
  return edTextField(text, value, (v) => {
    const s = v.trim();
    if (s && !isEntityId(s)) return false;
    onValue(s || null);
    return true;
  }, { list: "ed-entities", placeholder: "domain.object_id", key, hint });
}

function edNumField(S, ref, key, text, el, step, hint) {
  return edTextField(text, el[key], (v) => {
    const n = edNumOrNull(v);
    if (String(v).trim() !== "" && n === null) return false;
    S.setField(ref, key, n, false);
    return true;
  }, { type: "number", step: step || "any", key, hint });
}

function edStrField(S, ref, key, text, el, multiline, hint) {
  return edTextField(text, el[key], (v) => {
    S.setField(ref, key, v, false);
    return true;
  }, { multiline, key, hint });
}

function edIdField(S, ref) {
  return edTextField(t(S.lang, "ed.f.id"), ref.id, (v) => S.rename(ref, v.trim()), { key: "id" });
}

function edXY(S, ref, el) {
  const pair = edNode("div", "pair");
  pair.appendChild(edNumField(S, ref, "x", t(S.lang, "ed.f.x"), el));
  pair.appendChild(edNumField(S, ref, "y", t(S.lang, "ed.f.y"), el));
  return pair;
}

// ---- actions ----

function edActionBox(S, ref, el, key, kind) {
  const L = S.lang;
  const box = edNode("div", "box");
  const cur = isPlainObject(el[key]) ? el[key] : null;
  // alarm-list is valid on every element (CONFIG.md 15): a bell opens its own list, others the whole card's.
  const names = ["none", "more-info", "toggle", "perform-action", "navigate", "url", "alarm-list"];
  const opts = [["", t(L, "ed.act.default")]].concat(names.map((n) => [n, t(L, "ed.act." + n)]));
  let value = cur && typeof cur.action === "string" ? (cur.action === "call-service" ? "perform-action" : cur.action) : "";
  if (value && names.indexOf(value) < 0) opts.push([value, value]);
  box.appendChild(edSelectField(t(L, "ed.f." + key), value, opts, (v) => {
    if (!v) S.setField(ref, key, null, true);
    else {
      const next = { action: v };
      if (cur && cur.confirmation) next.confirmation = cur.confirmation;
      S.setField(ref, key, next, true);
    }
  }, key, key === "tap_action" ? t(L, "ed.fhelp.tap_action") : null));
  if (!cur || !value || value === "none") return box;
  const setSub = (sub, v) => {
    S.apply(() => {
      const a = edFind(S.doc, ref)[key];
      if (v === null || v === "") delete a[sub];
      else a[sub] = v;
    }, false);
  };
  if (value === "perform-action") {
    box.appendChild(edTextField(t(L, "ed.f.perform_action"), cur.perform_action || cur.service || "", (v) => {
      const s = v.trim();
      if (s && !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(s)) return false;
      S.apply(() => {
        const a = edFind(S.doc, ref)[key];
        delete a.service;
        if (cur.action === "call-service") a.action = "perform-action";
        if (s) a.perform_action = s;
        else delete a.perform_action;
      }, false);
      return true;
    }, { key: key + ".perform_action", placeholder: "light.turn_on" }));
    const data = cur.data !== undefined ? cur.data : cur.service_data;
    box.appendChild(edTextField(t(L, "ed.f.data"), data === undefined ? "" : JSON.stringify(data), (v) => {
      const s = v.trim();
      let obj = null;
      if (s) {
        try {
          obj = JSON.parse(s);
        } catch (e) {
          return false;
        }
        if (!isPlainObject(obj)) return false;
      }
      S.apply(() => {
        const a = edFind(S.doc, ref)[key];
        delete a.service_data;
        if (obj) a.data = safeClone(obj);
        else delete a.data;
      }, false);
      return true;
    }, { key: key + ".data", placeholder: '{"brightness_pct": 50}' }));
  } else if (value === "navigate") {
    box.appendChild(edTextField(t(L, "ed.f.navigation_path"), cur.navigation_path || "", (v) => {
      const s = v.trim();
      if (s && (s[0] !== "/" || s[1] === "/")) return false;
      setSub("navigation_path", s);
      return true;
    }, { key: key + ".navigation_path" }));
  } else if (value === "url") {
    box.appendChild(edTextField(t(L, "ed.f.url_path"), cur.url_path || "", (v) => {
      const s = v.trim();
      if (s && !/^https?:\/\/[^\s]+$/i.test(s)) return false;
      setSub("url_path", s);
      return true;
    }, { key: key + ".url_path" }));
  }
  if (value !== "alarm-list") {
    box.appendChild(edCheckField(t(L, "ed.f.confirmation"), !!cur.confirmation, (on) => {
      setSub("confirmation", on ? (isPlainObject(cur.confirmation) ? cur.confirmation : true) : null);
    }, key + ".confirmation"));
  }
  return box;
}

// ---- state rules ----

function edRulePrimary(when) {
  if (!isPlainObject(when)) return "always";
  for (const k of ED_COND_KEYS) if (when[k] !== undefined) return k;
  return "always";
}

function edRuleValueText(when, k) {
  if (!isPlainObject(when) || when[k] === undefined) return "";
  return Array.isArray(when[k]) ? when[k].join(", ") : String(when[k]);
}

function edRuleValue(k, text) {
  if (k === "unavailable") return true;
  if (k === "above" || k === "below") return toNumber(text);
  const list = String(text).split(",").map((s) => s.trim()).filter((s) => s !== "");
  if (!list.length) return null;
  return list.length === 1 ? list[0] : list;
}

function edRulesBox(S, ref, el) {
  const L = S.lang;
  const box = edNode("div", "box");
  box.appendChild(edNode("div", "cap", t(L, "ed.rules")));
  const rHelp = edNode("div", "fld-help", t(L, "ed.fhelp.state_rules"));
  rHelp.id = "ed-fh-state_rules";
  box.appendChild(rHelp);
  const rules = Array.isArray(el.state_rules) ? el.state_rules : [];
  if (!rules.length) box.appendChild(edNode("div", "ed-muted", t(L, "ed.rule_auto")));
  const edit = (fn) => S.apply(() => {
    const e = edFind(S.doc, ref);
    if (!Array.isArray(e.state_rules)) e.state_rules = [];
    fn(e.state_rules);
    if (!e.state_rules.length) delete e.state_rules;
  }, true);
  rules.forEach((r, i) => {
    if (!isPlainObject(r)) return;
    const row = edNode("div", "rule");
    const prim = edRulePrimary(r.when);
    const condOpts = ED_COND_KEYS.concat(["always"]).map((k) => [k, t(L, "ed.cond." + k)]);
    const cond = edSelectField("#" + (i + 1), prim, condOpts, (k) => {
      edit((list) => {
        const w = isPlainObject(list[i].when) ? list[i].when : {};
        const old = edRuleValueText(w, prim);
        if (prim !== "always") delete w[prim];
        if (k !== "always") {
          const v = edRuleValue(k, k === "above" || k === "below" ? (toNumber(old) === null ? "0" : old) : old || "on");
          w[k] = v === null ? (k === "above" || k === "below" ? 0 : "on") : v;
        }
        list[i].when = w;
      });
    }, "rule" + i + ".cond");
    row.appendChild(cond);
    if (prim !== "always" && prim !== "unavailable") {
      row.appendChild(edTextField(t(L, "ed.rule_value"), edRuleValueText(r.when, prim), (v) => {
        const val = edRuleValue(prim, v);
        if (val === null) return false;
        S.apply(() => {
          edFind(S.doc, ref).state_rules[i].when[prim] = val;
        }, false);
        return true;
      }, { key: "rule" + i + ".value", type: prim === "above" || prim === "below" ? "number" : "text" }));
    } else {
      row.appendChild(edNode("span"));
    }
    const looks = LOOKS.map((l) => [l, t(L, "look." + l)]);
    row.appendChild(edSelectField(t(L, "ed.rule_look"), typeof r.look === "string" ? r.look : "running", looks, (v) => {
      S.apply(() => {
        edFind(S.doc, ref).state_rules[i].look = v;
      }, false);
    }, "rule" + i + ".look"));
    const extra = isPlainObject(r.when) ? Object.keys(r.when).filter((k) => k !== prim) : [];
    if (extra.length) row.appendChild(edNode("div", "more", t(L, "ed.rule_more") + ": " + extra.join(", ")));
    const btns = edNode("div", "btns");
    const mk = (label, txt, fn, disabled) => {
      const b = edNode("button", "ed-btn", txt);
      b.type = "button";
      b.title = label;
      b.setAttribute("aria-label", label + " #" + (i + 1));
      b.disabled = !!disabled;
      b.addEventListener("click", fn);
      btns.appendChild(b);
    };
    mk(t(L, "ed.rule_up"), "↑", () => edit((list) => list.splice(i - 1, 0, list.splice(i, 1)[0])), i === 0);
    mk(t(L, "ed.rule_down"), "↓", () => edit((list) => list.splice(i + 1, 0, list.splice(i, 1)[0])), i === rules.length - 1);
    mk(t(L, "ed.rule_del"), "✕", () => edit((list) => list.splice(i, 1)));
    row.appendChild(btns);
    box.appendChild(row);
  });
  const add = edNode("button", "ed-btn", "+ " + t(L, "ed.rule_add"));
  add.type = "button";
  add.setAttribute("data-f", "rule_add");
  add.setAttribute("aria-describedby", "ed-fh-state_rules");
  add.addEventListener("click", () => edit((list) => list.push({ when: { state: "on" }, look: "running" })));
  box.appendChild(add);
  return box;
}

// ---- operating modes (mode_tile) ----

function edModesBox(S, ref, el) {
  const L = S.lang;
  const box = edNode("div", "box");
  box.appendChild(edNode("div", "cap", t(L, "ed.f.modes")));
  box.appendChild(edNode("div", "fld-help", t(L, "ed.fhelp.modes")));
  const current = (e) => (isPlainObject(e.modes) ? e.modes : cfgModes([], "", null));
  const cur = current(el);
  for (const m of SYMBOL_MODES) {
    const states = cur[m] === undefined || cur[m] === null ? null : cfgStateList(cur[m]);
    box.appendChild(edTextField(t(L, "mode." + m), states === null ? "" : edRuleValueText({ state: states }, "state"), (v) => {
      const val = edRuleValue("state", v);
      S.apply(() => {
        const e = edFind(S.doc, ref);
        const next = Object.assign({}, current(e));
        if (val === null) delete next[m];
        else next[m] = val;
        e.modes = next;
      }, false);
      return true;
    }, { key: "modes." + m }));
  }
  return box;
}

// ---- manifold ----

function edManifoldFields(S, ref, el, out) {
  const L = S.lang;
  const same = manifoldSameSide(el.params);
  const set = (patch, rebuild) => S.apply(() => edSetManifold(S.doc, ref, patch), rebuild);
  out.appendChild(edSelectField(t(L, "ed.f.mf_layout"), same ? "same_side" : "", [["same_side", t(L, "ed.mf.same_side")], ["", t(L, "ed.mf.both_sides")]],
    (v) => set({ layout: v || null }, true), "params.layout", t(L, "ed.fhelp.mf_layout")));
  const counts = [];
  for (let n = MANIFOLD_CIRCUITS.min; n <= manifoldMaxCircuits(el.params); n++) counts.push([String(n), String(n)]);
  // Rebuilt: a same-side manifold is re-centred, the x / y fields change.
  out.appendChild(edSelectField(t(L, "ed.f.circuits"), String(manifoldCircuits(el.params)), counts,
    (v) => set({ circuits: Number(v) }, true), "params.circuits", t(L, "ed.fhelp.circuits")));
  if (!same) return;
  out.appendChild(edSelectField(t(L, "ed.f.mf_side"), el.params.side === "right" ? "right" : "left", [["left", t(L, "ed.mf.left")], ["right", t(L, "ed.mf.right")]],
    (v) => set({ side: v === "right" ? "right" : null }, false), "params.side", t(L, "ed.fhelp.mf_side")));
}

// ---- per kind ----

function edSymbolProps(S, ref, el, out) {
  const L = S.lang;
  const types = SYMBOL_TYPES().concat(CUSTOM_TYPES()).map((ty) => [ty, edSymbolLabel(L, ty)]).sort((a, b) => a[1].localeCompare(b[1]));
  if (types.every((o) => o[0] !== el.type)) types.unshift([String(el.type), String(el.type)]);
  out.appendChild(edSelectField(t(L, "ed.f.type"), String(el.type), types, (v) => S.apply(() => {
    edSetField(S.doc, ref, "type", v);
    const e = edFind(S.doc, ref);
    const init = (symbolDef(v) || {}).initParams;
    if (init && !e.params) e.params = safeClone(init);
  }, true), "type"));
  out.appendChild(edStrField(S, ref, "name", t(L, "ed.f.name"), el));
  out.appendChild(edEntityField(S, t(L, "ed.f.entity"), el.entity, (v) => S.setField(ref, "entity", v, false), "entity", t(L, "ed.fhelp.sym_entity")));
  out.appendChild(edStrField(S, ref, "attribute", t(L, "ed.f.attribute"), el, false, t(L, "ed.fhelp.attribute")));
  if (el.type === "mode_tile") out.appendChild(edModesBox(S, ref, el));
  if (el.type === "manifold") edManifoldFields(S, ref, el, out);
  out.appendChild(edXY(S, ref, el));
  const pair = edNode("div", "pair");
  const upright = el.type === "mode_tile"; // never turned, see cfgSymbol
  if (!upright) pair.appendChild(edTextField(t(L, "ed.f.rotation"), edSymRotation(el), (v) => {
    const n = edNumOrNull(v);
    if (String(v).trim() !== "" && n === null) return false;
    const m = n === null ? 0 : edRound(((n % 360) + 360) % 360);
    const rot = m >= 360 ? 0 : m;
    S.setField(ref, "rotation", rot === 0 ? null : rot, false);
    return true;
  }, { type: "number", step: "1", key: "rotation", placeholder: "0", hint: t(L, "ed.fhelp.rotation") }));
  pair.appendChild(edNumField(S, ref, "scale", t(L, "ed.f.scale"), el, "0.1"));
  out.appendChild(pair);
  if (!upright) out.appendChild(edCheckField(t(L, "ed.f.mirror"), el.mirror === true, (on) => S.setField(ref, "mirror", on ? true : null, false), "mirror"));
  if (edHasProbeHandle(el)) {
    const pbox = edNode("div", "box");
    pbox.appendChild(edNode("div", "cap", t(L, "ed.f.probe")));
    const pHelp = edNode("div", "fld-help", t(L, "ed.fhelp.probe"));
    pHelp.id = "ed-fh-probe";
    pbox.appendChild(pHelp);
    const has = Array.isArray(el.probe) && el.probe.length >= 2;
    const pp = edNode("div", "pair");
    const setCoord = (idx) => (v) => {
      const n = edNumOrNull(v);
      if (String(v).trim() !== "" && n === null) return false;
      S.apply(() => {
        const e = edFind(S.doc, ref);
        if (n === null) {
          delete e.probe;
        } else {
          const base = Array.isArray(e.probe) && e.probe.length >= 2 ? e.probe.slice(0, 2) : edSymbolProbeOrigin(e);
          base[idx] = edRound(n);
          e.probe = base;
        }
      }, true);
      return true;
    };
    pp.appendChild(edTextField(t(L, "ed.f.probe_x"), has ? el.probe[0] : "", setCoord(0), { type: "number", step: "any", key: "probe.x" }));
    pp.appendChild(edTextField(t(L, "ed.f.probe_y"), has ? el.probe[1] : "", setCoord(1), { type: "number", step: "any", key: "probe.y" }));
    pbox.appendChild(pp);
    if (has) {
      const clr = edNode("button", "ed-btn", t(L, "ed.f.probe_clear"));
      clr.type = "button";
      clr.setAttribute("data-f", "probe.clear");
      clr.addEventListener("click", () => S.setField(ref, "probe", null, true));
      pbox.appendChild(clr);
    }
    out.appendChild(pbox);
  }
  const alarmEntity = typeof el.alarm === "string" ? el.alarm : isPlainObject(el.alarm) ? el.alarm.entity : "";
  if (edShowsField(el, "alarm")) out.appendChild(edEntityField(S, t(L, "ed.f.alarm"), alarmEntity, (v) => {
    S.apply(() => {
      const e = edFind(S.doc, ref);
      if (!v) delete e.alarm;
      else if (isPlainObject(e.alarm)) e.alarm.entity = v;
      else e.alarm = v;
    }, false);
  }, "alarm", t(L, "ed.fhelp.alarm")));
  if (edShowsField(el, "manual")) out.appendChild(edEntityField(S, t(L, "ed.f.manual"), isPlainObject(el.manual) ? el.manual.entity : "", (v) => {
    S.setField(ref, "manual", v ? Object.assign({}, isPlainObject(el.manual) ? el.manual : {}, { entity: v }) : null, false);
  }, "manual", t(L, "ed.fhelp.manual")));
  const def = symbolDef(el.type);
  if ((def && def.position) || el.position) {
    const box = edNode("div", "box");
    const pos = isPlainObject(el.position) ? el.position : null;
    box.appendChild(edCheckField(t(L, "ed.f.position"), !!pos, (on) => S.setField(ref, "position", on ? { min: 0, max: 100 } : null, true), "position", t(L, "ed.fhelp.position")));
    if (pos) {
      const pp = edNode("div", "pair");
      const setPos = (k) => (v) => {
        const n = edNumOrNull(v);
        if (String(v).trim() !== "" && n === null) return false;
        S.apply(() => {
          const p = edFind(S.doc, ref).position;
          if (n === null) delete p[k];
          else p[k] = n;
        }, false);
        return true;
      };
      pp.appendChild(edTextField(t(L, "ed.f.pos_min"), pos.min, setPos("min"), { type: "number", key: "position.min" }));
      pp.appendChild(edTextField(t(L, "ed.f.pos_max"), pos.max, setPos("max"), { type: "number", key: "position.max" }));
      box.appendChild(pp);
    }
    out.appendChild(box);
  }
  for (const k of ED_ACTION_KEYS) out.appendChild(edActionBox(S, ref, el, k, "symbol"));
  out.appendChild(edRulesBox(S, ref, el));
}

function edPipeProps(S, ref, el, out) {
  const L = S.lang;
  const media = SVG_MEDIA.map((m) => [m, t(L, "ed.medium." + m) + " (" + m + ")"]);
  out.appendChild(edSelectField(t(L, "ed.f.medium"), SVG_MEDIA.indexOf(el.medium) >= 0 ? el.medium : "generic", media, (v) => {
    S.setField(ref, "medium", v, false);
    S.lastMedium = v;
  }, "medium", t(L, "ed.fhelp.medium")));
  out.appendChild(edNumField(S, ref, "width", t(L, "ed.f.width"), el));
  out.appendChild(edTextField(t(L, "ed.f.color"), el.color, (v) => {
    const s = v.trim();
    if (s) {
      const errs = [];
      if (cfgColor(errs, "", s) === null) return false;
    }
    S.setField(ref, "color", s || null, false);
    return true;
  }, { key: "color", placeholder: "#e53935" }));
  out.appendChild(edEntityField(S, t(L, "ed.f.flow"), el.flow, (v) => S.setField(ref, "flow", v, false), "flow", t(L, "ed.fhelp.flow")));
  out.appendChild(edCheckField(t(L, "ed.f.dashed"), el.dashed === true, (on) => S.setField(ref, "dashed", on ? true : null, false), "dashed"));
  out.appendChild(edNode("div", "ed-muted", t(L, "ed.f.points", { n: Array.isArray(el.points) ? el.points.length : 0 })));
}

function edAnchorField(S, ref, el, def) {
  const L = S.lang;
  const opts = ["start", "middle", "end"].map((a) => [a, t(L, "ed.anchor." + a)]);
  return edSelectField(t(L, "ed.f.anchor"), el.anchor || def, opts, (v) => S.setField(ref, "anchor", v === def ? null : v, false), "anchor");
}

function edLabelProps(S, ref, el, out) {
  const L = S.lang;
  out.appendChild(edEntityField(S, t(L, "ed.f.entity"), el.entity, (v) => S.setField(ref, "entity", v, false), "entity", t(L, "ed.fhelp.lbl_entity")));
  out.appendChild(edStrField(S, ref, "attribute", t(L, "ed.f.attribute"), el, false, t(L, "ed.fhelp.attribute")));
  out.appendChild(edXY(S, ref, el));
  const pair = edNode("div", "pair");
  pair.appendChild(edStrField(S, ref, "prefix", t(L, "ed.f.prefix"), el));
  pair.appendChild(edStrField(S, ref, "suffix", t(L, "ed.f.suffix"), el, false, t(L, "ed.fhelp.suffix")));
  out.appendChild(pair);
  const pair2 = edNode("div", "pair");
  pair2.appendChild(edNumField(S, ref, "precision", t(L, "ed.f.precision"), el, "1", t(L, "ed.fhelp.precision")));
  pair2.appendChild(edNumField(S, ref, "size", t(L, "ed.f.size"), el));
  out.appendChild(pair2);
  out.appendChild(edAnchorField(S, ref, el, "middle"));
  const spBox = edNode("div", "box");
  const spObj = isPlainObject(el.sparkline) ? el.sparkline : null;
  const spOn = el.sparkline === true || (spObj !== null && spObj.enabled !== false);
  spBox.appendChild(edCheckField(t(L, "ed.f.sparkline"), spOn, (on) => {
    S.setField(ref, "sparkline", on ? true : null, true);
  }, "sparkline", t(L, "ed.fhelp.sparkline")));
  if (spOn) {
    const spPair = edNode("div", "pair");
    const curHours = spObj && spObj.hours !== undefined ? spObj.hours : 24;
    const curPos = spObj && typeof spObj.position === "string" ? spObj.position : "right";
    spPair.appendChild(edTextField(t(L, "ed.f.sparkline_hours"), curHours, (v) => {
      const n = edNumOrNull(v);
      if (n === null || n < 1 || n > 168) return false;
      S.apply(() => {
        const e = edFind(S.doc, ref);
        const cur = isPlainObject(e.sparkline) ? Object.assign({}, e.sparkline) : {};
        cur.hours = Math.round(n);
        e.sparkline = cur;
      }, false);
      return true;
    }, { type: "number", step: "1", key: "sparkline.hours" }));
    const posOpts = ["right", "left", "below", "above"].map((p) => [p, t(L, "ed.spark_pos." + p)]);
    spPair.appendChild(edSelectField(t(L, "ed.f.sparkline_pos"), posOpts.some((o) => o[0] === curPos) ? curPos : "right", posOpts, (v) => {
      S.apply(() => {
        const e = edFind(S.doc, ref);
        const cur = isPlainObject(e.sparkline) ? Object.assign({}, e.sparkline) : {};
        cur.position = v;
        e.sparkline = cur;
      }, false);
    }, "sparkline.position"));
    spBox.appendChild(spPair);
  }
  out.appendChild(spBox);
  for (const k of ED_ACTION_KEYS) out.appendChild(edActionBox(S, ref, el, k, "label"));
  out.appendChild(edRulesBox(S, ref, el));
}

function edTextProps(S, ref, el, out) {
  const L = S.lang;
  out.appendChild(edStrField(S, ref, "text", t(L, "ed.f.text"), el, true));
  out.appendChild(edXY(S, ref, el));
  out.appendChild(edNumField(S, ref, "size", t(L, "ed.f.size"), el));
  out.appendChild(edAnchorField(S, ref, el, "start"));
  out.appendChild(edCheckField(t(L, "ed.f.bold"), el.weight === "bold", (on) => S.setField(ref, "weight", on ? "bold" : null, false), "weight"));
  for (const k of ED_ACTION_KEYS) out.appendChild(edActionBox(S, ref, el, k, "text"));
}

function edBellProps(S, ref, el, out) {
  const L = S.lang;
  out.appendChild(edStrField(S, ref, "name", t(L, "ed.f.name"), el));
  const list = Array.isArray(el.entities) ? el.entities : el.entity ? [el.entity] : [];
  out.appendChild(edTextField(t(L, "ed.f.entities"), list.join("\n"), (v) => {
    const ents = v.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    if (ents.some((e) => !isEntityId(e))) return false;
    S.apply(() => {
      const e = edFind(S.doc, ref);
      delete e.entity;
      e.entities = ents;
    }, false);
    return true;
  }, { multiline: true, rows: 4, key: "entities", list: "ed-entities", hint: t(L, "ed.fhelp.bell_entities") }));
  out.appendChild(edXY(S, ref, el));
  out.appendChild(edNumField(S, ref, "scale", t(L, "ed.f.scale"), el, "0.1"));
  out.appendChild(edCheckField(t(L, "ed.f.alarm_unavailable"), el.alarm_unavailable === true, (on) => S.setField(ref, "alarm_unavailable", on ? true : null, false), "alarm_unavailable", t(L, "ed.fhelp.alarm_unavailable")));
  for (const k of ED_ACTION_KEYS) out.appendChild(edActionBox(S, ref, el, k, "bell"));
}

// ---- panel ----

function edCanvasProps(S, out) {
  const L = S.lang;
  const doc = S.doc;
  const box = edNode("div", "box");
  box.appendChild(edNode("div", "cap", t(L, "ed.canvas")));
  const setRoot = (fn) => S.apply(() => fn(S.doc), false);
  box.appendChild(edTextField(t(L, "ed.f.title"), doc.title, (v) => {
    setRoot((d) => {
      if (v.trim()) d.title = v;
      else delete d.title;
    });
    return true;
  }, { key: "title" }));
  const cv = isPlainObject(doc.canvas) ? doc.canvas : {};
  const setCv = (k, min, max) => (v) => {
    const n = edNumOrNull(v);
    if (String(v).trim() !== "" && (n === null || n < min || n > max)) return false;
    setRoot((d) => {
      if (!isPlainObject(d.canvas)) d.canvas = {};
      if (n === null) delete d.canvas[k];
      else d.canvas[k] = n;
    });
    S.fitSoon();
    return true;
  };
  const pair = edNode("div", "pair");
  pair.appendChild(edTextField(t(L, "ed.f.cv_width"), cv.width, setCv("width", 10, 10000), { type: "number", key: "canvas.width", placeholder: "800" }));
  pair.appendChild(edTextField(t(L, "ed.f.cv_height"), cv.height, setCv("height", 10, 10000), { type: "number", key: "canvas.height", placeholder: "450" }));
  box.appendChild(pair);
  const pair2 = edNode("div", "pair");
  pair2.appendChild(edTextField(t(L, "ed.f.grid"), cv.grid, setCv("grid", 1, 200), { type: "number", key: "canvas.grid", placeholder: "10", hint: t(L, "ed.fhelp.grid") }));
  pair2.appendChild(edSelectField(t(L, "ed.f.background"), cv.background === "card" ? "card" : "none", [["none", t(L, "ed.bg.none")], ["card", t(L, "ed.bg.card")]], (v) => {
    setRoot((d) => {
      if (!isPlainObject(d.canvas)) d.canvas = {};
      if (v === "none") delete d.canvas.background;
      else d.canvas.background = v;
    });
  }, "canvas.background"));
  box.appendChild(pair2);
  const op = isPlainObject(doc.options) ? doc.options : {};
  const curStyle = SYMBOL_STYLES.indexOf(op.symbol_style) >= 0 ? op.symbol_style : "flat";
  box.appendChild(edSelectField(t(L, "ed.opt.symbol_style"), curStyle, [["flat", t(L, "ed.style.flat")], ["modern", t(L, "ed.style.modern")], ["illustrated", t(L, "ed.style.illustrated")]], (v) => {
    setRoot((d) => {
      if (!isPlainObject(d.options)) d.options = {};
      if (v === "flat") delete d.options.symbol_style;
      else d.options.symbol_style = v;
      if (!Object.keys(d.options).length) delete d.options;
    });
  }, "options.symbol_style", t(L, "ed.fhelp.symbol_style")));
  const defs = { animations: true, show_unavailable: true, alarm_blink: true, alarm_summary: false };
  const optHints = { animations: "ed.fhelp.animations", alarm_summary: "ed.fhelp.alarm_summary" };
  for (const k of Object.keys(defs)) {
    const cur = typeof op[k] === "boolean" ? op[k] : defs[k];
    box.appendChild(edCheckField(t(L, "ed.opt." + k), cur, (on) => {
      setRoot((d) => {
        if (!isPlainObject(d.options)) d.options = {};
        if (on === defs[k]) delete d.options[k];
        else d.options[k] = on;
        if (!Object.keys(d.options).length) delete d.options;
      });
    }, "options." + k, optHints[k] ? t(L, optHints[k]) : null));
  }
  out.appendChild(box);
}

function edElementName(S, r) {
  const el = edFind(S.doc, r);
  if (!el) return r.id;
  if (r.kind === "symbol") return el.name || t(S.lang, "sym." + el.type);
  if (r.kind === "text") return String(el.text || "").slice(0, 40);
  if (r.kind === "label" || r.kind === "pipe") return el.entity || el.flow || el.medium || "";
  if (r.kind === "bell") return el.name || "";
  return "";
}

function edElementList(S, refs, out) {
  const list = edNode("div", "el-list");
  for (const r of refs.slice(0, 500)) {
    const b = edNode("button", "el-item");
    b.type = "button";
    b.appendChild(document.createTextNode(t(S.lang, "ed.kind." + r.kind) + " · " + r.id + " "));
    b.appendChild(edNode("small", "", edElementName(S, r)));
    b.addEventListener("click", () => S.select([r], true));
    list.appendChild(b);
  }
  out.appendChild(list);
}

function edBuildProps(S, out) {
  while (out.firstChild) out.removeChild(out.firstChild);
  const L = S.lang;
  out.appendChild(edNode("h3", "", t(L, "ed.props")));
  const sel = S.sel.filter((r) => edFind(S.doc, r));
  if (S.problems.length) {
    out.appendChild(edNode("div", "cap", t(L, "ed.problems", { n: S.problems.length })));
    const ul = edNode("ul", "probs");
    for (const e of S.problems.slice(0, 30)) ul.appendChild(edNode("li", "", (e.path || "(root)") + ": " + t(L, "err." + e.code, e.params)));
    out.appendChild(ul);
  }
  if (!sel.length) {
    edCanvasProps(S, out);
    const all = edAllRefs(S.doc);
    out.appendChild(edNode("h3", "", t(L, "ed.elements", { n: all.length })));
    edElementList(S, all, out);
    return;
  }
  if (sel.length > 1) {
    out.appendChild(edNode("div", "cap", t(L, "ed.multi_selected", { n: sel.length })));
    edElementList(S, sel, out);
    return;
  }
  const ref = sel[0];
  const el = edFind(S.doc, ref);
  out.appendChild(edNode("div", "cap", t(L, "ed.kind." + ref.kind)));
  out.appendChild(edIdField(S, ref));
  if (ref.kind === "symbol") edSymbolProps(S, ref, el, out);
  else if (ref.kind === "pipe") edPipeProps(S, ref, el, out);
  else if (ref.kind === "label") edLabelProps(S, ref, el, out);
  else if (ref.kind === "text") edTextProps(S, ref, el, out);
  else if (ref.kind === "bell") edBellProps(S, ref, el, out);
}
