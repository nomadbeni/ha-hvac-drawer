// "Send to display" panel of the drawing editor: name, size, true preview, warnings
// and the send button. Contract: docs/DISPLAY.md. Nothing is sent before the click;
// everything goes through hass.callWS.

// The running or last finished sending. Kept outside the panel (like the clipboard), so
// closing the panel or the studio neither loses the result nor allows a second one meanwhile.
let ED_SEND_JOB = null;
const SEND_PATIENCE = 120000; // ms; a lost answer does not block forever

function edSendRunning() {
  return !!ED_SEND_JOB && !ED_SEND_JOB.done && Date.now() - ED_SEND_JOB.at < SEND_PATIENCE;
}

// Name of the drawing: no control characters, at most 60 characters, whole emoji only.
function edSendName(v) {
  const text = String(v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").replace(/[\ud800-\udfff]/gu, "").trim();
  const signs = typeof Intl === "object" && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(text), (s) => s.segment) : Array.from(text);
  let out = "";
  let n = 0;
  for (const s of signs) {
    n += Array.from(s).length;
    if (n > DISPLAY_LIMITS.name) break;
    out += s;
  }
  return out.trim();
}

const SEND_PRESETS = [[1228, 685]];

// Decimal sign of the user's number format.
function edSendDecimal(hass) {
  return formatNumber(1.5, 1, numberLocale(hass), false).indexOf(",") >= 0 ? "," : ".";
}

// Display precision of the entity registry, used where a label sets none.
function edSendPrecisions(cfg, hass) {
  const out = {};
  const reg = hass && hass.entities && typeof hass.entities === "object" ? hass.entities : {};
  for (const l of cfg.labels) {
    const e = l.entity && Object.prototype.hasOwnProperty.call(reg, l.entity) ? reg[l.entity] : null;
    if (e && Number.isInteger(e.display_precision)) out[l.entity] = e.display_precision;
  }
  return out;
}

// Copies text; on plain http (no clipboard API) with a selected, hidden text field.
function edCopyText(text, root) {
  const old = () => {
    const ta = edNode("textarea", "ed-copy");
    ta.value = text;
    ta.readOnly = true;
    root.appendChild(ta);
    const focus = root.getRootNode ? root.getRootNode().activeElement : null;
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    ta.remove();
    if (focus && focus.focus) focus.focus();
    return ok;
  };
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    return navigator.clipboard.writeText(text).then(() => true, old);
  }
  return Promise.resolve(old());
}

// State of the integration: { ok, code, info, detail }.
async function edSendCheck(hass) {
  if (!hass || typeof hass.callWS !== "function") return { ok: false, code: "missing" };
  if (hass.user && hass.user.is_admin === false) return { ok: false, code: "not_admin" };
  let info;
  try {
    info = await hass.callWS({ type: "hvac_drawer/info" });
  } catch (e) {
    const code = e && e.code;
    if (code === "unknown_command") return { ok: false, code: "missing" };
    if (code === "unauthorized") return { ok: false, code: "not_admin" };
    return { ok: false, code: "info_failed", detail: String((e && e.message) || code || "").slice(0, 300) };
  }
  const fmt = info && typeof info === "object" ? toNumber(info.fmt) : null;
  if (fmt === null || fmt < DISPLAY_FMT) return { ok: false, code: "too_old", info };
  if (fmt > DISPLAY_FMT) return { ok: false, code: "card_old", info };
  return { ok: true, code: "ok", info };
}

function edSendWarnNames(cfg, ids, lang) {
  const out = [];
  for (const id of ids) {
    if (id === "-") continue;
    const s = cfg.symbols.find((x) => x.id === id);
    const l = cfg.labels.find((x) => x.id === id);
    const x = cfg.texts.find((q) => q.id === id);
    const name = s ? s.name || t(lang, "sym." + s.type) : l ? l.entity || (l.prefix + (l.suffix || "")).trim() : x ? "„" + x.text.slice(0, 24) + "”" : id;
    if (name.indexOf("sym.") === 0) out.push(id);
    else out.push(name);
  }
  return out.slice(0, 6).join(", ") + (out.length > 6 ? " …" : "");
}

class EdSendPanel {
  constructor(studio) {
    this.s = studio;
    this.lang = studio.lang;
    this.cfg = normalizeConfig(studio.doc || {}).config;
    this.name = edSendName(this.cfg.title || "") || "HVAC";
    this.size = SEND_PRESETS[0].slice();
    this.custom = false;
    this.check = null;
    this.pics = null;
    this.plan = null;
    this.turn = 0;
    this._build();
  }

  t(key, params) {
    return t(this.lang, "ed.send." + key, params);
  }

  _build() {
    const el = (this.el = edNode("div", "io send"));
    el.id = "ed-send-panel";
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", this.t("title"));
    el.appendChild(edNode("h3", "", this.t("title")));
    el.appendChild(edNode("div", "ed-muted", this.t("intro")));
    this.infoEl = edNode("div", "send-info", this.t("checking"));
    this.infoEl.setAttribute("role", "status");
    el.appendChild(this.infoEl);
    const row = edNode("div", "send-fields");
    const nameF = edTextField(this.t("name"), this.name, (v) => {
      const ok = this._setName(v);
      this.nameEl.value = this.name;
      return ok;
    }, { key: "send.name" });
    this.nameEl = nameF.querySelector("input");
    this.nameEl.addEventListener("input", () => this._setName(this.nameEl.value));
    row.appendChild(nameF);
    const opts = SEND_PRESETS.map((p) => [p.join("x"), p.join(" × ") + " px"]).concat([["custom", this.t("size_custom")]]);
    const sizeF = edSelectField(this.t("size"), SEND_PRESETS[0].join("x"), opts, (v) => {
      this.custom = v === "custom";
      this.customEl.hidden = !this.custom;
      if (!this.custom) this._setSize(v.split("x").map(Number));
    }, "send.size", this.t("size_hint"));
    row.appendChild(sizeF);
    this.sizeSel = sizeF.querySelector("select");
    this.customEl = edNode("div", "pair");
    this.customEl.hidden = true;
    const num = (i, key) => {
      const f = edTextField(this.t(key), this.size[i], (v) => {
        const n = toNumber(v);
        const next = this.size.slice();
        next[i] = n === null ? 0 : Math.round(n);
        return this._setSize(next, i);
      }, { type: "number", key: "send." + key, step: "1" });
      const input = f.querySelector("input");
      // Redraw shortly after typing stops, without waiting for the field to be left.
      input.addEventListener("input", () => {
        clearTimeout(this.typing);
        this.typing = setTimeout(() => {
          if (!this.closed && input.value !== "") input.dispatchEvent(new Event("change"));
        }, 400);
      });
      input.min = DISPLAY_LIMITS.min;
      input.max = DISPLAY_LIMITS.max;
      this.customEl.appendChild(f);
      return input;
    };
    this.numEls = [num(0, "width"), num(1, "height")];
    row.appendChild(this.customEl);
    el.appendChild(row);
    this.slugEl = edNode("div", "ed-muted send-slug");
    el.appendChild(this.slugEl);
    const btns = edNode("div", "row");
    const mk = (label, fn, cls) => {
      const b = edNode("button", "ed-btn" + (cls ? " " + cls : ""), label);
      b.type = "button";
      b.addEventListener("click", fn);
      btns.appendChild(b);
      return b;
    };
    this.sendBtn = mk(this.t("send"), () => this._send(), "primary send-go");
    this.retryBtn = mk(this.t("retry"), () => this._check(), "send-retry");
    this.retryBtn.hidden = true;
    mk(t(this.lang, "ed.io.close"), () => this.s._closeIo());
    el.appendChild(btns);
    this.msgEl = edNode("div", "msg");
    this.msgEl.setAttribute("role", "status");
    el.appendChild(this.msgEl);
    this.warnEl = edNode("div", "send-warns");
    el.appendChild(this.warnEl);
    const head = edNode("div", "row");
    head.appendChild(edNode("b", "", this.t("preview")));
    head.appendChild(edCheckField(this.t("full_size"), false, (v) => this.prevEl.classList.toggle("full", v), "send.full"));
    el.appendChild(head);
    this.prevEl = edNode("div", "send-prev");
    el.appendChild(this.prevEl);
    el.appendChild(edNode("div", "ed-muted", this.t("preview_note")));
    this._setName(this.name);
  }

  start() {
    this.nameEl.focus();
    this._check();
    this._showJob();
    return this._draw();
  }

  stop() {
    clearTimeout(this.typing);
    this.turn++;
    this.closed = true;
  }

  _known() {
    const list = this.check && this.check.info && Array.isArray(this.check.info.schematics) ? this.check.info.schematics : [];
    return list.filter((x) => x && typeof x === "object");
  }

  _setName(v) {
    this.name = edSendName(v);
    this.slug = displaySlug(this.name);
    this._sync();
    return this.name.length > 0;
  }

  _setSize(size, field) {
    clearTimeout(this.typing);
    // Leaving the field commits the same size again: no redraw, or the click on "Send" is lost.
    if (size[0] === this.size[0] && size[1] === this.size[1]) return field === undefined || (size[field] >= DISPLAY_LIMITS.min && size[field] <= DISPLAY_LIMITS.max);
    this.size = size;
    const bad = size.map((n) => !(n >= DISPLAY_LIMITS.min && n <= DISPLAY_LIMITS.max));
    this.sizeOk = !bad[0] && !bad[1];
    this.numEls.forEach((n, i) => {
      n.value = String(size[i]);
      n.setAttribute("aria-invalid", bad[i] ? "true" : "false");
    });
    this._say("");
    this._draw();
    return field === undefined ? true : !bad[field];
  }

  _say(text, err) {
    this.msgEl.textContent = text;
    this.msgEl.className = "msg" + (err ? " err" : "");
  }

  // Reason why sending is not possible now (i18n key), or null.
  _block() {
    if (!this.check) return "checking";
    if (!this.check.ok) return this.check.code;
    if (!this.name) return "no_name";
    if (this.sizeOk === false) return "bad_size";
    const known = this._known();
    if (known.length >= DISPLAY_LIMITS.drawings && !known.some((x) => x.slug === this.slug)) return "full";
    if (this.failed) return this.failed;
    if (!this.pics || !this.plan) return "drawing";
    if (this.pics.dark.bytes > DISPLAY_LIMITS.png || this.pics.light.bytes > DISPLAY_LIMITS.png) return "png_big";
    return null;
  }

  _sync() {
    if (!this.sendBtn) return;
    const why = this._block();
    this.sendBtn.disabled = !!why || edSendRunning();
    const p = { min: DISPLAY_LIMITS.min, max: DISPLAY_LIMITS.max, n: DISPLAY_LIMITS.drawings, version: (this.check && this.check.info && String(this.check.info.version || "?").slice(0, 20)) || "?", detail: (this.check && this.check.detail) || "" };
    if (why === "too_long") Object.assign(p, { bytes: this.failedWith.bytes, max: this.failedWith.max });
    const wait = why === "checking" || why === "drawing";
    this.infoEl.textContent = this.t(why || "ready", p);
    this.infoEl.className = "send-info" + (why && !wait ? " err" : why ? "" : " ok");
    this.infoEl.setAttribute("data-code", why || "ready");
    this.retryBtn.hidden = !(this.check && !this.check.ok);
    const old = this._known().find((x) => x.slug === this.slug);
    this.slugEl.textContent = this.t("slug", { slug: this.slug }) + " " + (old ? this.t("overwrite", { name: String(old.name || old.slug).slice(0, 60) }) : this.check && this.check.ok ? this.t("new") : "");
  }

  async _check() {
    this.check = null;
    this._sync();
    const r = await edSendCheck(this.s.hass);
    if (this.closed) return;
    this.check = r;
    // The first picture is drawn while the integration answers: again if it takes fewer elements.
    if (this._maxSlots() !== this.drawnFor && this.sizeOk !== false) this._draw();
    this._sync();
  }

  _maxSlots() {
    const n = this.check && this.check.ok ? toNumber(this.check.info.max_slots) : null;
    return n === null ? DISPLAY_LIMITS.slots : clamp(Math.floor(n), 1, DISPLAY_LIMITS.slots);
  }

  async _draw() {
    const turn = ++this.turn;
    this.pics = null;
    this.plan = null;
    this.failed = null;
    this.prevEl.textContent = "";
    this.warnEl.textContent = "";
    this._sync();
    if (this.sizeOk === false) return;
    const hass = this.s.hass;
    const wanted = () => turn === this.turn && !this.closed;
    this.drawnFor = this._maxSlots();
    try {
      const plan = await displayCompileSliced(this.cfg, {
        width: this.size[0], height: this.size[1], decimal: edSendDecimal(hass), states: (hass && hass.states) || {},
        precisions: edSendPrecisions(this.cfg, hass), measure: dspCanvasMeasure(), maxSlots: this.drawnFor,
      }, dspPause(wanted));
      if (!plan || !wanted()) return;
      if (!plan.ok) {
        const why = plan.warnings.find((w) => w.code === "too_many_bytes");
        this.failed = why ? "too_long" : "empty";
        this.failedWith = why;
        this._sync();
        return;
      }
      const pics = await displayRender(plan, this.el, wanted);
      if (!pics || !wanted()) return;
      this.plan = plan;
      this.pics = pics;
      this._showPreview();
      this._showWarnings();
    } catch (e) {
      if (!wanted()) return;
      this.failed = "draw_failed";
    }
    this._sync();
  }

  _showPreview() {
    const states = (this.s.hass && this.s.hass.states) || {};
    for (const look of ["dark", "light"]) {
      const pic = this.pics[look];
      const fig = edNode("figure", "send-fig");
      fig.setAttribute("data-look", look);
      const box = edNode("div", "send-pic");
      box.style.setProperty("--send-w", pic.width + "px");
      const img = edNode("img");
      img.alt = this.t("alt_" + look);
      img.width = pic.width;
      img.height = pic.height;
      img.src = displayTinted(this.plan, this.pics, look, states);
      box.appendChild(img);
      box.appendChild(displayPreview(this.plan, look, states));
      fig.appendChild(box);
      fig.appendChild(edNode("figcaption", "", this.t(look) + " · " + pic.width + " × " + pic.height + " px · " + Math.ceil(pic.bytes / 1024) + " KiB"));
      this.prevEl.appendChild(fig);
    }
  }

  _showWarnings() {
    const list = this.plan.warnings.slice();
    for (const look of ["dark", "light"]) {
      const ids = this.pics[look].faint;
      if (ids.length) list.push({ code: "faint_" + look, count: ids.length, ids });
    }
    if (this.pics.open.length) list.push({ code: "pipe_open", count: this.pics.open.length, ids: this.pics.open });
    this.warnEl.appendChild(edNode("div", "send-sum", this.t("summary", { slots: this.plan.slots.length, taps: this.plan.taps.length, bytes: this.plan.bytes, max: DISPLAY_MAX_BYTES })));
    if (!list.length) {
      this.warnEl.appendChild(edNode("div", "ed-muted", this.t("no_warnings")));
      return;
    }
    this.warnEl.appendChild(edNode("b", "", this.t("warnings", { n: list.length })));
    const ul = edNode("ul");
    for (const w of list) {
      const names = edSendWarnNames(this.cfg, w.ids, this.lang);
      const li = edNode("li", "", this.t("w_" + w.code, w) + (names ? " (" + names + ")" : ""));
      li.setAttribute("data-code", w.code);
      ul.appendChild(li);
    }
    this.warnEl.appendChild(ul);
  }

  async _send() {
    if (edSendRunning() || this._block()) return;
    const hass = this.s.hass;
    const { plan, pics } = this;
    const job = (ED_SEND_JOB = { name: this.name, bytes: plan.bytes, at: Date.now(), done: false, res: null, err: null });
    // No answer in time: the open panel lets the user try again (a late answer is still shown).
    job.timer = setTimeout(() => {
      if (job.late) job.late();
    }, SEND_PATIENCE + 50);
    this._sync();
    this._showJob();
    try {
      const tint = pics.mask ? { colors: { dark: pics.dark.colors, light: pics.light.colors }, tint_dark: pics.dark.tint.base64, tint_light: pics.light.tint.base64, tint_mask: pics.mask.base64 } : {};
      job.res = await hass.callWS(Object.assign(tint, {
        type: "hvac_drawer/publish", fmt: DISPLAY_FMT, slug: this.slug, name: this.name, width: plan.width, height: plan.height,
        decimal: plan.decimal, png_dark: pics.dark.base64, png_light: pics.light.base64, slots: plan.slots, taps: plan.taps,
      }));
    } catch (e) {
      job.err = e || {};
    }
    clearTimeout(job.timer);
    job.done = true;
    if (job.tell) job.tell();
  }

  // Shows the running or the not yet seen finished sending, also one started before reopening.
  _showJob() {
    const job = ED_SEND_JOB;
    if (!job) return;
    if (!job.done) {
      if (edSendRunning()) this._say(this.t("sending", { name: job.name }));
      job.tell = () => {
        if (!this.closed && ED_SEND_JOB === job) this._showJob();
      };
      job.late = () => {
        if (this.closed || ED_SEND_JOB !== job) return;
        this._say(job.name + ": " + this.t("no_answer"), true);
        this._sync();
      };
      return;
    }
    ED_SEND_JOB = null;
    this._showResult(job);
  }

  async _showResult(job) {
    const { res, err } = job;
    if (err) {
      const code = ["invalid_format", "too_big", "bad_picture", "unauthorized", "unknown_command"].indexOf(err.code) >= 0 ? err.code : "other";
      const detail = String(err.message || err.code || "").slice(0, 400);
      this._say(job.name + ": " + this.t("err_" + code) + (detail ? " " + this.t("detail", { detail }) : ""), true);
      this._sync();
      return;
    }
    const entity = res && typeof res.entity_id === "string" ? res.entity_id : "";
    if (!entity) {
      this._say(this.t("err_other"), true);
      this._sync();
      return;
    }
    this._say("");
    this.msgEl.classList.add("ok");
    this.msgEl.appendChild(edNode("div", "", this.t("done", { name: job.name, bytes: toNumber(res.bytes) || job.bytes, max: toNumber(res.max_bytes) || DISPLAY_MAX_BYTES })));
    const line = edNode("div", "row");
    line.appendChild(edNode("span", "", this.t("choose")));
    line.appendChild(edNode("code", "send-entity", entity));
    const copy = edNode("button", "ed-btn", this.t("copy_entity"));
    copy.type = "button";
    copy.addEventListener("click", () => edCopyText(entity, this.el).then((ok) => {
      copy.textContent = ok ? t(this.lang, "ed.io.copied") : this.t("copy_entity");
    }));
    line.appendChild(copy);
    this.msgEl.appendChild(line);
    this._sync();
    const check = await edSendCheck(this.s.hass);
    if (this.closed) return;
    this.check = check;
    this._sync();
  }
}
