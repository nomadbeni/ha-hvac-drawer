// Pure sparkline cache, fetch planning, response application, and live point updates (no DOM).

const SPARK_THROTTLE_MS = 60000;
const SPARK_REFRESH_MS = 15 * 60 * 1000;

function sparkKey(cfg) {
  if (!cfg || !cfg.entity || !cfg.sparkline) return "";
  return cfg.entity + "|" + (cfg.attribute || "") + "|" + cfg.sparkline.hours;
}

// Merges incremental history points covering [fetchStartMs, endMs] into cached points,
// preserving a left-edge anchor at windowStart, dropping stale points < windowStart,
// replacing live/older points in [fetchStartMs, endMs] when authoritative history is
// present, and extending the last known value to endMs when incremental history is empty.
function sparkMergePoints(existingPoints, incomingPoints, windowStart, fetchStartMs, endMs) {
  const prev = Array.isArray(existingPoints) ? existingPoints : [];
  const next = Array.isArray(incomingPoints) ? incomingPoints : [];
  const hasIncoming = next.length > 0;
  const incomingStartsAtFetch = hasIncoming && next[0].t === fetchStartMs;

  let anchor = null;
  const kept = [];
  for (const p of prev) {
    if (!p || typeof p.t !== "number" || !Number.isFinite(p.t) || typeof p.v !== "number" || !Number.isFinite(p.v)) {
      continue;
    }
    if (p.t > endMs) continue;
    if (hasIncoming) {
      if (p.t > fetchStartMs) continue;
      if (p.t === fetchStartMs && incomingStartsAtFetch) continue;
    }
    if (p.t <= windowStart) {
      anchor = p;
    } else {
      kept.push(p);
    }
  }

  const out = [];
  const pushPoint = (pt) => {
    if (out.length && out[out.length - 1].t === pt.t) {
      out[out.length - 1] = pt;
    } else {
      out.push(pt);
    }
  };

  if (anchor !== null) pushPoint({ t: windowStart, v: anchor.v });
  for (const p of kept) pushPoint(p);
  for (const p of next) {
    if (p.t >= windowStart && p.t <= endMs) pushPoint(p);
  }
  if (out.length > 0 && out[out.length - 1].t < endMs) {
    pushPoint({ t: endMs, v: out[out.length - 1].v });
  }
  return out;
}

const SparkStore = class SparkStore {
  constructor(throttleMs = SPARK_THROTTLE_MS, refreshMs = SPARK_REFRESH_MS) {
    this._throttleMs =
      typeof throttleMs === "number" && Number.isFinite(throttleMs) && throttleMs >= 0
        ? throttleMs
        : SPARK_THROTTLE_MS;
    this._refreshMs =
      typeof refreshMs === "number" && Number.isFinite(refreshMs) && refreshMs >= 0
        ? refreshMs
        : SPARK_REFRESH_MS;
    this._cache = new Map();
    this.gen = 0;
  }

  clear() {
    this.gen++;
    this._cache.clear();
  }

  invalidate() {
    this.gen++;
    // Reset in-flight fetch timestamps so reconnect retries immediately without
    // discarding cached points or forcing refetches of already-settled series.
    for (const entry of this._cache.values()) {
      if (!entry) continue;
      entry.fetchedAt = entry.loaded ? entry.lastSyncMs : 0;
    }
  }

  get(cfg) {
    const key = sparkKey(cfg);
    return key ? this._cache.get(key) : undefined;
  }

  // Plans a history/history_during_period WS request for labels whose cached
  // entry is due: unloaded entries respect _throttleMs (60s) and fetch the full
  // window; loaded entries wait _refreshMs (15m) and fetch incrementally from
  // lastSyncMs (falling back to full window if the gap >= windowMs).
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
        if (cached && cached.fetchedAt > 0) {
          const minInterval = cached.loaded ? this._refreshMs : this._throttleMs;
          if (ts - cached.fetchedAt < minInterval) continue;
        }
        dueKeys.set(key, l);
      }
      due.push(l);
    }
    if (!due.length) return null;

    let minFetchStartMs = Infinity;
    let anyHasAttribute = false;
    const entitySet = new Set();
    const uniqueEntities = [];
    const sinceByKey = new Map();
    const incrementalKeys = new Set();
    for (const [key, l] of dueKeys) {
      const cached = this._cache.get(key);
      const windowMs = l.sparkline.hours * 3600000;
      const windowStart = ts - windowMs;
      const isIncremental = Boolean(
        cached && cached.loaded && cached.lastSyncMs > windowStart && cached.lastSyncMs <= ts
      );
      const fetchStartMs = isIncremental ? cached.lastSyncMs : windowStart;
      sinceByKey.set(key, fetchStartMs);
      if (isIncremental) incrementalKeys.add(key);
      if (fetchStartMs < minFetchStartMs) minFetchStartMs = fetchStartMs;

      this._cache.set(key, {
        points: cached ? cached.points : [],
        fetchedAt: ts,
        fullFetchedAt: cached ? cached.fullFetchedAt : 0,
        lastSyncMs: cached ? cached.lastSyncMs : 0,
        loaded: cached ? cached.loaded : false,
        startMs: cached && cached.loaded ? cached.startMs : windowStart,
        endMs: cached && cached.loaded ? cached.endMs : ts,
      });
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
      sinceByKey,
      incrementalKeys,
      request: {
        type: "history/history_during_period",
        start_time: new Date(minFetchStartMs).toISOString(),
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
        const windowStart = ts - l.sparkline.hours * 3600000;
        const prev = this._cache.get(key);
        const plannedSince = plan.sinceByKey && plan.sinceByKey.has(key) ? plan.sinceByKey.get(key) : windowStart;
        const isIncremental = Boolean(
          plan.incrementalKeys &&
            plan.incrementalKeys.has(key) &&
            prev &&
            prev.loaded &&
            plannedSince > windowStart &&
            plannedSince <= ts
        );
        let points;
        if (isIncremental) {
          const incoming = sparklineExtract(list, plannedSince, ts, l.attribute);
          points = sparkMergePoints(prev.points, incoming, windowStart, plannedSince, ts);
        } else {
          points = sparklineExtract(list, windowStart, ts, l.attribute);
        }
        entry = {
          points,
          fetchedAt: ts,
          fullFetchedAt: isIncremental && prev.fullFetchedAt > 0 ? prev.fullFetchedAt : ts,
          lastSyncMs: ts,
          loaded: true,
          startMs: windowStart,
          endMs: ts,
        };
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
    const raw = labelRawValue(labelCfg, stateObj);
    if (raw === null || typeof raw === "boolean") return null;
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
        entry = {
          points: [],
          fetchedAt: 0,
          fullFetchedAt: 0,
          lastSyncMs: 0,
          loaded: false,
          startMs: cutoff,
          endMs: ts,
        };
        this._cache.set(key, entry);
      }
      let anchor = null;
      const pruned = [];
      for (const p of entry.points) {
        if (!p || typeof p.t !== "number" || !Number.isFinite(p.t) || typeof p.v !== "number" || !Number.isFinite(p.v)) {
          continue;
        }
        if (p.t <= cutoff) {
          anchor = p;
        } else {
          pruned.push(p);
        }
      }
      if (anchor !== null) {
        pruned.unshift({ t: cutoff, v: anchor.v });
      }
      if (pruned.length && pruned[pruned.length - 1].t === ts) {
        pruned[pruned.length - 1] = { t: ts, v: num };
      } else {
        pruned.push({ t: ts, v: num });
      }
      entry.points = pruned;
      entry.startMs = cutoff;
      entry.endMs = ts;
    }
    return entry || null;
  }
};
