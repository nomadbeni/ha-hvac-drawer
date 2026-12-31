// Gesture handling (tap / hold / double tap / keyboard) and action execution.
// Services are only ever called as a result of a user gesture.

const ACT_HOLD_MS = 500;
const ACT_DOUBLE_MS = 250;
const ACT_MOVE_PX = 12;

function actVersionAtLeast(version, major, minor) {
  const m = /^(\d+)\.(\d+)/.exec(typeof version === "string" ? version : "");
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a > major || (a === major && b >= minor);
}

// "hass": always fire hass-action; "internal": own implementation; "auto": by HA version.
function actUseHassEvent(hass, options) {
  const mode = options && options.action_handler;
  if (mode === "hass") return true;
  if (mode === "internal") return false;
  return !!(hass && hass.config && actVersionAtLeast(hass.config.version, 2023, 7));
}

function actDescribe(action, entity) {
  return action.action + (action.perform_action ? " " + action.perform_action : "") + (entity ? " (" + entity + ")" : "");
}

// Returns true when the action may proceed (confirmation accepted or not needed).
function actConfirmed(action, entity, hass, lang) {
  const conf = action.confirmation;
  if (!conf) return true;
  if (conf && typeof conf === "object" && Array.isArray(conf.exemptions) && hass && hass.user) {
    if (conf.exemptions.some((ex) => ex && ex.user === hass.user.id)) return true;
  }
  const text = conf && typeof conf === "object" && conf.text ? conf.text : t(lang, "confirm.default", { action: actDescribe(action, entity) });
  try {
    return window.confirm(text);
  } catch (e) {
    return false;
  }
}

function actFire(host, name, detail) {
  host.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }));
}

function actCallService(hass, domain, service, data, target, onError) {
  const report = (err) => {
    if (typeof onError === "function") onError(domain + "." + service, err);
  };
  try {
    const r = hass.callService(domain, service, data || {}, target);
    if (r && typeof r.catch === "function") r.catch((err) => report(err));
  } catch (e) {
    report(e);
  }
}

// Executes the action `kind` ("tap" | "hold" | "double_tap") of an element config.
function actRun(ctx, cfg, kind) {
  const action = cfg[kind + "_action"];
  if (!action || action.action === "none") return;
  // The card's own action: handled here in every mode, Home Assistant does not know it.
  if (action.action === "alarm-list") {
    if (!actConfirmed(action, action.entity || cfg.entity || null, ctx.getHass(), ctx.getLang())) return;
    if (typeof ctx.openAlarmList === "function") ctx.openAlarmList(cfg);
    return;
  }
  const hass = ctx.getHass();
  if (!hass) return;
  const entity = action.entity || cfg.entity || null;
  const host = ctx.host;
  if (actUseHassEvent(hass, ctx.getOptions())) {
    actFire(host, "hass-action", {
      config: {
        // Home Assistant toggles config.entity and ignores the action's own entity.
        entity: entity || undefined,
        tap_action: cfg.tap_action,
        hold_action: cfg.hold_action,
        double_tap_action: cfg.double_tap_action,
      },
      action: kind,
    });
    return;
  }
  if (!actConfirmed(action, entity, hass, ctx.getLang())) return;
  switch (action.action) {
    case "more-info":
      if (entity) actFire(host, "hass-more-info", { entityId: entity });
      break;
    case "toggle":
      if (entity) {
        const stateObj = hass.states && Object.prototype.hasOwnProperty.call(hass.states, entity) ? hass.states[entity] : null;
        const call = resolveToggleService(entity, stateObj);
        if (call) actCallService(hass, call.domain, call.service, { entity_id: entity }, undefined, ctx.onServiceError);
      }
      break;
    case "perform-action": {
      const parts = String(action.perform_action).split(".");
      let target = action.target;
      if (!target && entity && !(action.data && action.data.entity_id)) target = { entity_id: entity };
      actCallService(hass, parts[0], parts.slice(1).join("."), action.data, target, ctx.onServiceError);
      break;
    }
    case "navigate":
      window.history.pushState(null, "", action.navigation_path);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
      break;
    case "url":
      window.open(action.url_path, "_blank", "noopener");
      break;
    case "fire-dom-event":
      actFire(host, "ll-custom", action);
      break;
    default:
      break;
  }
}

// Attaches pointer and keyboard handlers to an interactive SVG node.
function actAttach(node, cfg, ctx) {
  const hasDouble = cfg.double_tap_action && cfg.double_tap_action.action !== "none";
  const hasHold = cfg.hold_action && cfg.hold_action.action !== "none";
  let holdTimer = null;
  let tapTimer = null;
  let held = false;
  let startX = 0;
  let startY = 0;
  let down = false;
  const clearHold = () => {
    if (holdTimer !== null) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  };
  const clearTap = () => {
    if (tapTimer !== null) {
      clearTimeout(tapTimer);
      tapTimer = null;
    }
  };
  node.addEventListener("pointerdown", (ev) => {
    if (ev.button !== undefined && ev.button !== 0) return;
    down = true;
    held = false;
    startX = ev.clientX;
    startY = ev.clientY;
    clearHold();
    if (hasHold) {
      holdTimer = setTimeout(() => {
        holdTimer = null;
        held = true;
        clearTap();
        actRun(ctx, cfg, "hold");
      }, ACT_HOLD_MS);
    }
  });
  node.addEventListener("pointermove", (ev) => {
    if (!down || holdTimer === null) return;
    if (Math.abs(ev.clientX - startX) > ACT_MOVE_PX || Math.abs(ev.clientY - startY) > ACT_MOVE_PX) clearHold();
  });
  node.addEventListener("pointerup", (ev) => {
    if (!down) return;
    down = false;
    clearHold();
    if (held) {
      held = false;
      return;
    }
    if (ev.button !== undefined && ev.button !== 0) return;
    if (Math.abs(ev.clientX - startX) > ACT_MOVE_PX || Math.abs(ev.clientY - startY) > ACT_MOVE_PX) return;
    if (!hasDouble) {
      actRun(ctx, cfg, "tap");
    } else if (tapTimer !== null) {
      clearTap();
      actRun(ctx, cfg, "double_tap");
    } else {
      tapTimer = setTimeout(() => {
        tapTimer = null;
        actRun(ctx, cfg, "tap");
      }, ACT_DOUBLE_MS);
    }
  });
  const cancel = () => {
    down = false;
    held = false;
    clearHold();
  };
  node.addEventListener("pointercancel", cancel);
  node.addEventListener("pointerleave", cancel);
  node.addEventListener("contextmenu", (ev) => {
    if (hasHold) ev.preventDefault();
  });
  node.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" && ev.key !== " " && ev.key !== "Spacebar") return;
    if (ev.metaKey) return;
    if (ev.shiftKey && !ev.altKey && !ev.ctrlKey) {
      ev.preventDefault();
      if (!ev.repeat && hasHold) actRun(ctx, cfg, "hold");
    } else if (ev.altKey && !ev.shiftKey && !ev.ctrlKey) {
      ev.preventDefault();
      if (!ev.repeat && hasDouble) actRun(ctx, cfg, "double_tap");
    } else if (!ev.shiftKey && !ev.altKey && !ev.ctrlKey) {
      ev.preventDefault();
      if (!ev.repeat) actRun(ctx, cfg, "tap");
    }
  });
}
