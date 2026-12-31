import test from "node:test";
import assert from "node:assert/strict";
import { load, readSource } from "./load.mjs";

const M = load();

// actions.js touches the DOM only inside its functions, so it can be run with a fake host.
const actRun = new Function(readSource("actions.js") + "\nreturn actRun;")();

function fired(cfg, kind) {
  const events = [];
  const ctx = {
    host: { dispatchEvent: (ev) => events.push(ev) },
    getHass: () => ({ config: { version: "2026.1.0" }, states: {} }),
    getLang: () => "en",
    getOptions: () => ({}),
  };
  actRun(ctx, cfg, kind);
  assert.equal(events.length, 1);
  return events[0].detail;
}

test("actions: hass-action carries the entity override of the triggered action (#81)", () => {
  const cfg = {
    entity: "switch.a",
    tap_action: { action: "toggle", entity: "switch.b" },
    hold_action: { action: "toggle" },
  };
  assert.equal(fired(cfg, "tap").config.entity, "switch.b");
  assert.equal(fired(cfg, "hold").config.entity, "switch.a");
});

test("actions: hass-action entity override on an element without its own entity (#81)", () => {
  assert.equal(fired({ tap_action: { action: "toggle", entity: "switch.b" } }, "tap").config.entity, "switch.b");
});

test("actions: a perform-action domain may contain digits (#87)", () => {
  const errors = [];
  const out = M.normalizeAction({ action: "perform-action", perform_action: "elkm1.speak_word" }, { action: "none" }, (c) => errors.push(c));
  assert.deepStrictEqual(out, { action: "perform-action", perform_action: "elkm1.speak_word" });
  assert.deepStrictEqual(errors, []);
});
