// Number and label formatting (pure; uses Intl only).

function numberLocale(hass) {
  const loc = hass && hass.locale;
  if (!loc || typeof loc !== "object") return undefined;
  switch (loc.number_format) {
    case "language":
      return typeof loc.language === "string" ? loc.language : undefined;
    case "comma_decimal":
      return "en-US";
    case "decimal_comma":
      return "de-DE";
    case "space_comma":
      return "fr-FR";
    case "quote_decimal":
      return "de-CH";
    case "none":
      return "en-US";
    default:
      return undefined;
  }
}

const FORMAT_NUM_CACHE = new Map();
const FORMAT_NUM_CACHE_MAX = 32;

function formatNumber(value, precision, locale, grouping = true) {
  const n = toNumber(value);
  if (n === null) return String(value);
  const g = !!grouping;
  const p = toNumber(precision);
  const d = p !== null ? clamp(Math.round(p), 0, 6) : -1;
  const key = (locale || "") + "|" + d + "|" + (g ? "1" : "0");
  let nf = FORMAT_NUM_CACHE.get(key);
  if (!nf) {
    const opts = { useGrouping: g };
    if (d >= 0) {
      opts.minimumFractionDigits = d;
      opts.maximumFractionDigits = d;
    }
    try {
      nf = new Intl.NumberFormat(locale, opts);
    } catch (e) {
      try {
        nf = new Intl.NumberFormat(undefined, opts);
      } catch (e2) {
        return String(n);
      }
    }
    if (FORMAT_NUM_CACHE.size >= FORMAT_NUM_CACHE_MAX) FORMAT_NUM_CACHE.delete(FORMAT_NUM_CACHE.keys().next().value);
    FORMAT_NUM_CACHE.set(key, nf);
  }
  try {
    return nf.format(n);
  } catch (e) {
    return String(n);
  }
}

function formatPlain(v) {
  if (v !== null && typeof v === "object") {
    try {
      return JSON.stringify(v);
    } catch (e) {
      return "";
    }
  }
  return String(v);
}

function formatCall(fn, ctx, stateObj, arg) {
  if (typeof fn !== "function") return null;
  try {
    const r = fn.call(ctx, stateObj, arg);
    return r === undefined || r === null ? null : String(r);
  } catch (e) {
    return null;
  }
}

// Text of a label. num(raw, precision) formats a number; stateText() and
// attrText(attribute) return the formatter's own text or null (then the raw
// value is used). Shared by the card and the display export.
function formatLabelWith(label, stateObj, num, stateText, attrText) {
  if (!stateObj || typeof stateObj !== "object") return "?";
  if (stateObj.state === "unavailable" || stateObj.state === "unknown") return "—";
  const prefix = (label && label.prefix) || "";
  const attrs = stateObj.attributes && typeof stateObj.attributes === "object" ? stateObj.attributes : {};
  const attr = label && label.attribute ? label.attribute : null;
  const raw = attr ? attrs[attr] : stateObj.state;
  const precision = label ? label.precision : null;
  const suffix = label && typeof label.suffix === "string" ? label.suffix : null;
  let text;
  if (precision !== null && precision !== undefined && toNumber(raw) !== null) {
    const unit = suffix !== null ? suffix : attr ? "" : attrs.unit_of_measurement;
    text = num(raw, precision);
    if (unit) text += " " + unit;
  } else if (attr) {
    text = attrText(attr, raw);
    if (text === null) text = raw === undefined || raw === null ? "?" : formatPlain(raw);
    if (suffix) text += " " + suffix;
  } else {
    text = stateText();
    if (text === null) {
      const unit = suffix !== null ? suffix : attrs.unit_of_measurement;
      text = String(stateObj.state) + (unit ? " " + unit : "");
    }
  }
  return prefix + text;
}

function formatLabel(label, stateObj, hass, lang) {
  const grouping = !(hass && hass.locale && hass.locale.number_format === "none");
  return formatLabelWith(
    label,
    stateObj,
    (raw, precision) => formatNumber(raw, precision, numberLocale(hass), grouping),
    () => formatCall(hass && hass.formatEntityState, hass, stateObj),
    (attr) => formatCall(hass && hass.formatEntityAttributeValue, hass, stateObj, attr)
  );
}
