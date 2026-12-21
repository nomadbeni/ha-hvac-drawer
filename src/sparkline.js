// Sparkline data extraction and SVG path geometry (pure, no DOM).

const SPARK_MAX_POINTS = 120;
const SPARK_BUCKETS = 58;
const SPARK_PAD = 1.5;

function sparkRound(n) {
  return Math.round(n * 100) / 100;
}

function sparkTimeMs(entry) {
  const raw =
    entry.lu !== undefined
      ? entry.lu
      : entry.lc !== undefined
        ? entry.lc
        : entry.last_updated !== undefined
          ? entry.last_updated
          : entry.last_changed;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === "string" && raw) {
    const n = toNumber(raw);
    if (n !== null) return n < 1e12 ? n * 1000 : n;
    const ms = Date.parse(raw);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

// Extracts sorted { t, v } points clamped/anchored to [startMs, endMs] from
// a Home Assistant history/history_during_timestamp list for one entity.
function sparklineExtract(historyList, startMs, endMs, attribute) {
  if (!Array.isArray(historyList) || !Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return [];
  }
  const attr = typeof attribute === "string" && attribute ? attribute : null;
  const rawPts = [];
  for (const entry of historyList) {
    if (!entry || typeof entry !== "object") continue;
    const t = sparkTimeMs(entry);
    if (t === null) continue;
    let raw;
    if (attr) {
      const attrs =
        (entry.a && typeof entry.a === "object" ? entry.a : null) ||
        (entry.attributes && typeof entry.attributes === "object" ? entry.attributes : null);
      raw = attrs ? attrs[attr] : undefined;
    } else {
      raw = entry.s !== undefined ? entry.s : entry.state;
    }
    if (raw === undefined || raw === null || typeof raw === "boolean" || raw === "unavailable" || raw === "unknown") {
      continue;
    }
    const v = toNumber(raw);
    if (v === null) continue;
    rawPts.push({ t, v });
  }
  if (!rawPts.length) return [];
  rawPts.sort((a, b) => a.t - b.t);

  let anchor = null;
  const inside = [];
  for (const p of rawPts) {
    if (p.t <= startMs) anchor = p;
    else if (p.t <= endMs) inside.push(p);
  }
  const out = [];
  if (anchor !== null) out.push({ t: startMs, v: anchor.v });
  for (const p of inside) out.push(p);
  if (out.length > 0 && out[out.length - 1].t < endMs) {
    out.push({ t: endMs, v: out[out.length - 1].v });
  }
  return out;
}

// Min/max bucket downsampling so SVG path stays <= SPARK_MAX_POINTS while
// preserving endpoints and column extrema in chronological order.
function sparkDownsample(points, startMs, spanX, width) {
  const n = points.length;
  if (n <= SPARK_MAX_POINTS) return points;
  const buckets = clamp(Math.floor(width), 16, SPARK_BUCKETS);
  const minIdx = new Array(buckets).fill(-1);
  const maxIdx = new Array(buckets).fill(-1);
  for (let i = 1; i < n - 1; i++) {
    const p = points[i];
    const b = clamp(Math.floor(((p.t - startMs) / spanX) * buckets), 0, buckets - 1);
    if (minIdx[b] < 0 || p.v < points[minIdx[b]].v) minIdx[b] = i;
    if (maxIdx[b] < 0 || p.v > points[maxIdx[b]].v) maxIdx[b] = i;
  }
  const out = [points[0]];
  for (let b = 0; b < buckets; b++) {
    const lo = minIdx[b];
    const hi = maxIdx[b];
    if (lo < 0) continue;
    if (lo === hi) out.push(points[lo]);
    else if (lo < hi) out.push(points[lo], points[hi]);
    else out.push(points[hi], points[lo]);
  }
  out.push(points[n - 1]);
  return out;
}

// Pure geometry returning { line, area, last, min, max }.
function sparklineBuildPaths(points, startMs, endMs, width, height) {
  const empty = { line: "", area: "", last: null, min: null, max: null };
  if (
    !Array.isArray(points) ||
    points.length === 0 ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    !(width > 0) ||
    !(height > 0)
  ) {
    return empty;
  }
  const valid = [];
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    if (!p || typeof p.t !== "number" || !Number.isFinite(p.t) || typeof p.v !== "number" || !Number.isFinite(p.v)) {
      continue;
    }
    valid.push(p);
    if (p.v < min) min = p.v;
    if (p.v > max) max = p.v;
  }
  if (!valid.length) return empty;

  const pad = SPARK_PAD;
  const base = sparkRound(height - pad);
  if (valid.length === 1) {
    const x0 = sparkRound(pad);
    const x1 = sparkRound(width - pad);
    const y = sparkRound(height / 2);
    const line = "M" + x0 + " " + y + " L" + x1 + " " + y;
    const area = line + " L" + x1 + " " + base + " L" + x0 + " " + base + " Z";
    return { line, area, last: [x1, y], min, max };
  }

  const sMs = Number.isFinite(startMs) ? startMs : valid[0].t;
  const eMs = Number.isFinite(endMs) ? endMs : valid[valid.length - 1].t;
  const spanX = Math.max(1, eMs - sMs);
  const sampled = valid.length > SPARK_MAX_POINTS ? sparkDownsample(valid, sMs, spanX, width) : valid;
  const plotW = Math.max(0, width - 2 * pad);
  const plotH = Math.max(0, height - 2 * pad);
  const flat = min === max;
  const midY = sparkRound(height / 2);

  const coords = new Array(sampled.length);
  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    const x = sparkRound(pad + clamp((p.t - sMs) / spanX, 0, 1) * plotW);
    const y = flat ? midY : sparkRound(height - pad - ((p.v - min) / (max - min)) * plotH);
    coords[i] = [x, y];
  }
  let line = "M" + coords[0][0] + " " + coords[0][1];
  for (let i = 1; i < coords.length; i++) {
    line += " L" + coords[i][0] + " " + coords[i][1];
  }
  const x0 = coords[0][0];
  const last = coords[coords.length - 1];
  const area = line + " L" + last[0] + " " + base + " L" + x0 + " " + base + " Z";
  return { line, area, last, min, max };
}
