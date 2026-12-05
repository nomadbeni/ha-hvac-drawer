// Alarm evaluation (pure functions, no DOM, no storage).
//
// An entity is "in alarm" when
//   - it is unavailable / unknown / missing and the source has alarm_unavailable: true
//     or an alarm_when condition with "unavailable: true" matches, or
//   - the source has alarm_when conditions and any of them matches, or
//   - (no alarm_when) it is a binary_sensor with a problem-like device_class and state "on".
// alarm_when replaces the default condition, it does not extend it.
//
// Acknowledgements are a Map entityId -> token. A token identifies one alarm
// occurrence (state + last_changed); when the alarm clears and comes back, the
// token differs and the alarm is unacknowledged again.

const ALARM_MAX_ENTITIES = 100;
const ALARM_MAX_CONDITIONS = 20;

function alarmDefault(stateObj, entityId) {
  if (!stateObj || typeof stateObj !== "object") return false;
  const domain = ruleDomain(stateObj.entity_id || entityId);
  const attrs = stateObj.attributes && typeof stateObj.attributes === "object" ? stateObj.attributes : {};
  return domain === "binary_sensor" && RULE_PROBLEM_CLASSES.indexOf(attrs.device_class) >= 0 && stateObj.state === "on";
}

// cond: { alarm_when: [when, ...], alarm_unavailable: boolean } (may be null).
function alarmActive(entityId, states, cond) {
  if (typeof entityId !== "string" || !entityId) return false;
  const stateObj = ruleState(states, entityId);
  const list = cond && Array.isArray(cond.alarm_when) ? cond.alarm_when : [];
  if (isUnavailable(stateObj)) {
    if (cond && cond.alarm_unavailable) return true;
    // Only conditions that explicitly ask for unavailability apply here; a plain
    // state_not: "on" must not turn every outage into an alarm.
    return list.some((w) => w && w.unavailable === true && matchWhen(w, entityId, states));
  }
  if (list.length) return list.some((w) => matchWhen(w, entityId, states));
  return alarmDefault(stateObj, entityId);
}

function alarmToken(stateObj) {
  if (!stateObj || typeof stateObj !== "object") return "missing";
  const changed = typeof stateObj.last_changed === "string" ? stateObj.last_changed.slice(0, 64) : "";
  return String(stateObj.state).slice(0, 255) + "|" + changed;
}

function alarmIsAcked(acks, entityId, stateObj) {
  return !!acks && typeof acks.get === "function" && acks.get(entityId) === alarmToken(stateObj);
}

function alarmStatus(count, unacked) {
  return !count ? "none" : unacked ? "active" : "acked";
}

// Bell view: alarms of the bell's own entities.
function computeBellView(bell, states, acks) {
  const alarms = [];
  for (const entity of bell && Array.isArray(bell.entities) ? bell.entities : []) {
    if (!alarmActive(entity, states, bell)) continue;
    const stateObj = ruleState(states, entity);
    alarms.push({ entity, acked: alarmIsAcked(acks, entity, stateObj), unavailable: isUnavailable(stateObj) });
  }
  const unacked = alarms.filter((a) => !a.acked).length;
  return { alarms, count: alarms.length, unacked, status: alarmStatus(alarms.length, unacked) };
}

// Symbol's own alarm: "none" | "active" | "acked".
function computeSymbolAlarm(sym, states, acks) {
  const cond = sym && sym.alarm ? sym.alarm : null;
  if (!cond || !cond.entity || !alarmActive(cond.entity, states, cond)) return "none";
  return alarmIsAcked(acks, cond.entity, ruleState(states, cond.entity)) ? "acked" : "active";
}

// Every active alarm of a card, one entry per entity, in config order (bells
// first, then symbols). bellId limits the list to one bell. Each entry lists the
// element ids that raised it.
function collectAlarms(config, states, acks, bellId) {
  const byEntity = new Map();
  const add = (entity, cond, sourceId) => {
    if (!alarmActive(entity, states, cond)) return;
    let entry = byEntity.get(entity);
    if (!entry) {
      const stateObj = ruleState(states, entity);
      entry = { entity, acked: alarmIsAcked(acks, entity, stateObj), unavailable: isUnavailable(stateObj), sources: [] };
      byEntity.set(entity, entry);
    }
    if (entry.sources.indexOf(sourceId) < 0) entry.sources.push(sourceId);
  };
  if (!config || typeof config !== "object") return [];
  for (const b of config.bells || []) {
    if (bellId && b.id !== bellId) continue;
    for (const e of b.entities || []) add(e, b, b.id);
  }
  if (!bellId) {
    for (const s of config.symbols || []) {
      if (s.alarm && s.alarm.entity) add(s.alarm.entity, s.alarm, s.id);
    }
  }
  return Array.from(byEntity.values());
}

// Entity ids that can raise an alarm anywhere on the card (for update checks).
function alarmEntities(config) {
  const out = new Set();
  const addWhen = (cond) => {
    for (const w of cond && Array.isArray(cond.alarm_when) ? cond.alarm_when : []) {
      if (w && typeof w.entity === "string") out.add(w.entity);
    }
  };
  if (!config || typeof config !== "object") return out;
  for (const b of config.bells || []) {
    for (const e of b.entities || []) out.add(e);
    addWhen(b);
  }
  for (const s of config.symbols || []) {
    if (s.alarm && s.alarm.entity) {
      out.add(s.alarm.entity);
      addWhen(s.alarm);
    }
  }
  return out;
}
