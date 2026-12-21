// Pure sparkline cache, fetch planning, response application, and live point updates (no DOM).

const SPARK_THROTTLE_MS = 60000;

function sparkKey(cfg) {
  if (!cfg || !cfg.entity || !cfg.sparkline) return "";
  return cfg.entity + "|" + (cfg.attribute || "") + "|" + cfg.sparkline.hours;
}

const SparkStore = class SparkStore {
  constructor(throttleMs = SPARK_THROTTLE_MS) {
    this._throttleMs =
      typeof throttleMs === "number" && Number.isFinite(throttleMs) && throttleMs >= 0
        ? throttleMs
        : SPARK_THROTTLE_MS;
    this._cache = new Map();
    this.gen = 0;
  }

  clear() {
    this.gen++;
    this._cache.clear();
  }

  invalidate() {
    this.gen++;
  }

  get(cfg) {
    const key = sparkKey(cfg);
    return key ? this._cache.get(key) : undefined;
  }

  // Plans a history/history_during_period WS request for labels whose cached
  // entry is missing or older than the throttle window. Returns null if none are due.
  planFetch(labels, now = Date.now()) {
    if (!Array.isArray(labels) || !labels.length) return null;
    const ts = Number.isFinite(now) ? now : Date.now();
    const due = [];
    const dueKeys = new Map();
    for (const l of labels) {
      if (!l || !l.sparkline || !l.entity) continue;
      const key = sparkKey(l);
      if (!dueKeys.has(key)) {
        const cached = this._cache.get(key);
        if (cached && cached.fetchedAt > 0 && ts - cached.fetchedAt < this._throttleMs) continue;
        dueKeys.set(key, l);
      }
      due.push(l);
    }
    if (!due.length) return null;

    let maxHours = 1;
    let anyHasAttribute = false;
    const entitySet = new Set();
    const uniqueEntities = [];
    for (const [key, l] of dueKeys) {
      const cached = this._cache.get(key);
      const windowMs = l.sparkline.hours * 3600000;
      this._cache.set(key, {
        points: cached ? cached.points : [],
        fetchedAt: ts,
        startMs: ts - windowMs,
        endMs: ts,
      });
      if (l.sparkline.hours > maxHours) maxHours = l.sparkline.hours;
      if (l.attribute) anyHasAttribute = true;
      if (!entitySet.has(l.entity)) {
        entitySet.add(l.entity);
        uniqueEntities.push(l.entity);
      }
    }

    return {
      gen: this.gen,
      now: ts,
      due,
      request: {
        type: "history/history_during_period",
        start_time: new Date(ts - maxHours * 3600000).toISOString(),
        end_time: new Date(ts).toISOString(),
        entity_ids: uniqueEntities,
        minimal_response: !anyHasAttribute,
        no_attributes: !anyHasAttribute,
        significant_changes_only: false,
      },
    };
  }

  // Applies a WS history response to the cache if the plan generation is still current.
  // Returns an array of { label, entry } pairs to repaint, or null if stale.
  applyResponse(plan, res, now) {
    if (!plan || plan.gen !== this.gen) return null;
    const ts = Number.isFinite(now) ? now : plan.now;
    const updated = new Map();
    const out = [];
    for (const l of plan.due) {
      const key = sparkKey(l);
      if (!key) continue;
      let entry = updated.get(key);
      if (!entry) {
        const list = res && typeof res === "object" && Array.isArray(res[l.entity]) ? res[l.entity] : [];
        const startMs = ts - l.sparkline.hours * 3600000;
        const points = sparklineExtract(list, startMs, ts, l.attribute);
        entry = { points, fetchedAt: ts, startMs, endMs: ts };
        this._cache.set(key, entry);
        updated.set(key, entry);
      }
      out.push({ label: l, entry });
    }
    return out;
  }

  // Appends a live state reading to the cached series, pruning points older than the window.
  // Uses seenKeys (when provided) to avoid appending duplicate points for labels sharing a key.
  appendLive(labelCfg, stateObj, now = Date.now(), seenKeys = null) {
    if (!labelCfg || !labelCfg.sparkline || !labelCfg.entity) return null;
    if (!stateObj || isUnavailable(stateObj)) return null;
    const raw = labelCfg.attribute
      ? stateObj.attributes && typeof stateObj.attributes === "object"
        ? stateObj.attributes[labelCfg.attribute]
        : undefined
      : stateObj.state;
    if (raw === undefined || raw === null || typeof raw === "boolean") return null;
    const num = toNumber(raw);
    if (num === null) return null;

    const key = sparkKey(labelCfg);
    let entry = this._cache.get(key);
    if (!seenKeys || !seenKeys.has(key)) {
      if (seenKeys) seenKeys.add(key);
      const ts = Number.isFinite(now) ? now : Date.now();
      const windowMs = labelCfg.sparkline.hours * 3600000;
      const cutoff = ts - windowMs;
      if (!entry) {
        entry = { points: [], fetchedAt: 0, startMs: cutoff, endMs: ts };
        this._cache.set(key, entry);
      }
      const pruned = entry.points.filter((p) => p && p.t >= cutoff);
      pruned.push({ t: ts, v: num });
      entry.points = pruned;
      entry.startMs = cutoff;
      entry.endMs = ts;
    }
    return entry || null;
  }
};
