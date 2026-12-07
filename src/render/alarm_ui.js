// Alarm UI: acknowledgement store (browser session), header summary bell and
// the in-card list of active alarms. All text goes through textContent.

const ACK_STORAGE_KEY = "hvac-drawer-acks";
const ACK_EVENT = "hvac-drawer-ack-changed";
const ACK_MAX = 500;
// Shared by every card on the page; sessionStorage keeps it for the browser
// session (tab). Without sessionStorage it lives only in memory.
const ACK_STATE = { map: null };

function ackMap() {
  if (ACK_STATE.map) return ACK_STATE.map;
  const map = new Map();
  try {
    const raw = window.sessionStorage ? window.sessionStorage.getItem(ACK_STORAGE_KEY) : null;
    const data = raw && raw.length < 200000 ? JSON.parse(raw) : null;
    if (isPlainObject(data)) {
      for (const k of Object.keys(data).slice(0, ACK_MAX)) {
        if (isEntityId(k) && typeof data[k] === "string" && data[k].length <= 400) map.set(k, data[k]);
      }
    }
  } catch (e) {
    // Storage blocked or corrupt: start empty.
  }
  ACK_STATE.map = map;
  return map;
}

function ackSave() {
  const map = ackMap();
  while (map.size > ACK_MAX) map.delete(map.keys().next().value);
  try {
    if (window.sessionStorage) {
      const obj = {};
      for (const [k, v] of map) obj[k] = v;
      window.sessionStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(obj));
    }
  } catch (e) {
    // Storage full or blocked: the acknowledgement stays in memory only.
  }
  window.dispatchEvent(new CustomEvent(ACK_EVENT));
}

// Acknowledges the current occurrence of each alarm (user gesture only).
function ackEntities(entityIds, states) {
  const map = ackMap();
  for (const id of entityIds) {
    if (!isEntityId(id)) continue;
    map.delete(id);
    map.set(id, alarmToken(ruleState(states, id)));
  }
  ackSave();
}

function alarmSvgIcon() {
  const svg = svgEl("svg", "sum-icon", { viewBox: "-12 -12 24 24", width: 22, height: 22, "aria-hidden": "true", focusable: "false" });
  svg.appendChild(svgEl("path", "bell-glyph", {
    d: "M0 -11 C1.2 -11 2 -10.3 2 -9.3 C5.3 -8.4 7.2 -5.6 7.2 -1.8 V3 L9.6 6.2 V7.6 H-9.6 V6.2 L-7.2 3 V-1.8 C-7.2 -5.6 -5.3 -8.4 -2 -9.3 C-2 -10.3 -1.2 -11 0 -11 Z",
  }));
  svg.appendChild(svgEl("path", "bell-clapper", { d: "M-2.8 9.4 A2.8 2.8 0 0 0 2.8 9.4 Z" }));
  return svg;
}

function alarmButton(cls, text, label) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  if (label) b.setAttribute("aria-label", label);
  return b;
}

// Header summary bell. Returns { node, update(entries, lang) }.
function alarmBuildSummary(onOpen) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sum-bell";
  btn.setAttribute("data-status", "none");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "hd-alarm-list");
  btn.appendChild(alarmSvgIcon());
  const count = document.createElement("span");
  count.className = "sum-count";
  count.setAttribute("aria-hidden", "true");
  btn.appendChild(count);
  const ack = document.createElement("span");
  ack.className = "sum-ack";
  ack.textContent = "\u2713";
  ack.setAttribute("aria-hidden", "true");
  btn.appendChild(ack);
  btn.addEventListener("click", () => onOpen(btn));
  return {
    node: btn,
    setExpanded(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    },
    update(entries, lang) {
      const unacked = entries.filter((e) => !e.acked).length;
      const status = alarmStatus(entries.length, unacked);
      if (btn.getAttribute("data-status") !== status) btn.setAttribute("data-status", status);
      const text = entries.length > 99 ? "99+" : String(entries.length);
      if (count.textContent !== text) count.textContent = text;
      let label = t(lang, "alarm.summary") + ": ";
      if (status === "none") label += t(lang, "alarm.none");
      else label += t(lang, "alarm.count", { n: entries.length }) + ", " + (unacked ? t(lang, "alarm.unacked", { n: unacked }) : t(lang, "alarm.all_acked"));
      if (btn.getAttribute("aria-label") !== label) btn.setAttribute("aria-label", label);
      btn.title = label;
    },
  };
}

// Display name of an alarm entry: friendly_name, else the entity id.
function alarmEntryName(entry, states) {
  const so = ruleState(states, entry.entity);
  const n = so && so.attributes ? so.attributes.friendly_name : null;
  return typeof n === "string" && n ? n : entry.entity;
}

// In-card list of active alarms. ctx: { title, entries, hass, lang, onMoreInfo(entity),
// onAck(entities), onClose() }. Rebuilt on every change (the list is short).
function alarmRenderList(panel, ctx) {
  const lang = ctx.lang;
  const states = ctx.hass && ctx.hass.states ? ctx.hass.states : {};
  const rows = ctx.entries.map((entry) => {
    const name = alarmEntryName(entry, states);
    const status = entry.unavailable ? t(lang, "state.unavailable") : svgStateText(ruleState(states, entry.entity), ctx.hass, lang);
    return { entry, name, status };
  });
  const sig = JSON.stringify([
    lang,
    ctx.title,
    rows.map((r) => [r.entry.entity, r.entry.acked ? 1 : 0, r.entry.unavailable ? 1 : 0, r.name, r.status]),
  ]);
  if (panel.firstChild && panel._hdSig === sig) return;
  const focusedKey = panel.contains(panel.getRootNode().activeElement) ? panel.getRootNode().activeElement.getAttribute("data-key") : null;
  while (panel.firstChild) panel.removeChild(panel.firstChild);
  panel.className = "alarm-list";
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", ctx.title);
  const head = document.createElement("div");
  head.className = "al-head";
  const title = document.createElement("div");
  title.className = "al-title";
  title.textContent = ctx.title;
  head.appendChild(title);
  const unackedIds = ctx.entries.filter((e) => !e.acked).map((e) => e.entity);
  if (unackedIds.length > 1) {
    const all = alarmButton("al-ack-all", t(lang, "alarm.ack_all"));
    all.setAttribute("data-key", "ack-all");
    all.addEventListener("click", () => ctx.onAck(unackedIds));
    head.appendChild(all);
  }
  const close = alarmButton("al-close", "\u00d7", t(lang, "alarm.close"));
  close.setAttribute("data-key", "close");
  close.addEventListener("click", () => ctx.onClose());
  head.appendChild(close);
  panel.appendChild(head);
  if (!rows.length) {
    const empty = document.createElement("div");
    empty.className = "al-empty";
    empty.textContent = t(lang, "alarm.none");
    panel.appendChild(empty);
  } else {
    const ul = document.createElement("ul");
    for (const row of rows) {
      const entry = row.entry;
      const name = row.name;
      const status = row.status;
      const li = document.createElement("li");
      li.setAttribute("data-entity", entry.entity);
      li.setAttribute("data-status", entry.acked ? "acked" : "active");
      const mark = document.createElement("span");
      mark.className = "al-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = entry.acked ? "\u2713" : "!";
      li.appendChild(mark);
      const flag = t(lang, entry.acked ? "alarm.acked" : "alarm.active");
      const info = alarmButton("al-name", "");
      info.setAttribute("data-key", "info:" + entry.entity);
      const strong = document.createElement("span");
      strong.className = "al-entity";
      strong.textContent = name;
      const sub = document.createElement("span");
      sub.className = "al-sub";
      sub.textContent = status + " \u00b7 " + flag;
      info.appendChild(strong);
      info.appendChild(sub);
      info.setAttribute("aria-label", name + ": " + status + ", " + flag);
      info.addEventListener("click", () => ctx.onMoreInfo(entry.entity));
      li.appendChild(info);
      if (!entry.acked) {
        const ack = alarmButton("al-ack", t(lang, "alarm.ack"), t(lang, "alarm.ack") + ": " + name);
        ack.setAttribute("data-key", "ack:" + entry.entity);
        ack.addEventListener("click", () => ctx.onAck([entry.entity]));
        li.appendChild(ack);
      }
      ul.appendChild(li);
    }
    panel.appendChild(ul);
  }
  const note = document.createElement("div");
  note.className = "al-note";
  note.textContent = t(lang, "alarm.session_note");
  panel.appendChild(note);
  panel._hdSig = sig;
  // Keep keyboard focus on the same control (or a sensible neighbour) after a rebuild.
  if (focusedKey) {
    const same = Array.from(panel.querySelectorAll("[data-key]")).find((el) => el.getAttribute("data-key") === focusedKey);
    const target = same || panel.querySelector(".al-name") || close;
    target.focus();
  }
}
