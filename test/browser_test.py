#!/usr/bin/env python3
"""Browser tests (Playwright for Python, headless Chromium).

Serves the repository root over http://127.0.0.1:<random port>, loads
test/harness.html and test/gallery.html with a mock hass object and checks
rendering, actions, diff updates, error handling and the no-network rule.

Usage: python3 test/browser_test.py [--update-screenshots]
Exit code is non-zero when any check fails.
"""
import base64
import functools
import importlib.util
import http.server
import os
import struct
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPDATE = "--update-screenshots" in sys.argv
VIEWPORTS = [(390, 800), (768, 1024), (1366, 900)]
THEMES = ["light", "dark"]

failures = []
checks = 0


def check(cond, msg):
    global checks
    checks += 1
    if not cond:
        failures.append(msg)
        print("  FAIL: " + msg)


def _opt_png(path):
    """Best-effort 256-colour PNG compression for full-page gallery screenshots."""
    code = (
        "import sys; from PIL import Image; p=sys.argv[1]; "
        "Image.open(p).convert('RGB')"
        ".quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)"
        ".save(p, format='PNG', optimize=True)"
    )
    try:
        from PIL import Image
        im = Image.open(path).convert("RGB")
        q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        q.save(path, format="PNG", optimize=True)
    except Exception:
        try:
            import subprocess
            subprocess.run(["python3", "-c", code, path], check=False, capture_output=True)
        except Exception:
            pass


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(Handler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


class Page:
    """A page with console / network recording."""

    def __init__(self, browser, base, viewport, **ctx_opts):
        self.ctx = browser.new_context(viewport={"width": viewport[0], "height": viewport[1]}, **ctx_opts)
        self.page = self.ctx.new_page()
        self.base = base
        self.errors = []
        self.warnings = []
        self.requests = []
        self.dialogs = []
        self.dialog_accept = False
        self.page.on("console", self._on_console)
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.page.on("request", lambda r: self.requests.append(r.url))
        self.page.on("dialog", self._on_dialog)

    def _on_console(self, m):
        if m.type == "error":
            self.errors.append("console: " + m.text)
        elif m.type == "warning":
            self.warnings.append(m.text)

    def _on_dialog(self, d):
        self.dialogs.append(d.message)
        d.accept() if self.dialog_accept else d.dismiss()

    def open(self, path, **params):
        q = "&".join("%s=%s" % kv for kv in params.items())
        self.page.goto("%s/test/%s%s" % (self.base, path, ("?" + q) if q else ""))
        self.page.wait_for_function("window.harness && window.harness.ready || window.galleryReady")
        self.page.wait_for_selector("hvac-drawer-card svg.canvas, hvac-drawer-card .errors")

    def js(self, expr, arg=None):
        return self.page.evaluate(expr, arg)

    def log(self):
        return self.js("window.harness.log")

    def clear_log(self):
        self.js("window.harness.clearLog()")

    def stats(self):
        return self.js("(() => { const s = window.harness.card._stats; return { full: s.full, partial: s.partial, lastUpdated: s.lastUpdated.slice() }; })()")

    def close(self):
        self.ctx.close()


def sym(page, sid):
    return page.page.locator('hvac-drawer-card .sym[data-id="%s"]' % sid)


def count(page, sel):
    return page.page.locator("hvac-drawer-card " + sel).count()


def hybrid_counts(page):
    return page.js("""() => { const c = window.harness.config; return {
      pipes: c.pipes.length, symbols: c.symbols.length, labels: c.labels.length, texts: c.texts.length }; }""")


def test_render_matrix(browser, base):
    for vw, vh in VIEWPORTS:
        for theme in THEMES:
            name = "render %dpx %s" % (vw, theme)
            print(name)
            p = Page(browser, base, (vw, vh))
            p.open("harness.html", fixture="hybrid", theme=theme)
            exp = hybrid_counts(p)
            check(count(p, ".pipe") == exp["pipes"], name + ": pipe count")
            check(count(p, ".sym") == exp["symbols"], name + ": symbol count")
            check(count(p, ".lbl") == exp["labels"], name + ": label count")
            check(count(p, ".txt") == exp["texts"], name + ": text count")
            overflow = p.js("document.documentElement.scrollWidth > window.innerWidth")
            check(not overflow, name + ": horizontal overflow")
            host_w = p.js("window.harness.card.getBoundingClientRect().width")
            check(host_w <= vw, name + ": card wider than viewport")
            check(not p.errors, name + ": console/page errors: %s" % p.errors)
            # No network after load: record, interact, compare.
            n = len(p.requests)
            sym(p, "k1").click()
            p.page.keyboard.press("Tab")
            p.js("window.harness.setState('switch.kazan_kor1_szivattyu', 'off')")
            check(len(p.requests) == n, name + ": network requests after load")
            outside = [u for u in p.requests if not u.startswith(base + "/") and not u.startswith("data:")]
            check(not outside, name + ": requests outside harness: %s" % outside)
            allowed = ("/test/harness.html", "/dist/ha-hvac-drawer.js", "/test/fixtures/hybrid.js")
            odd = [u for u in p.requests if u.startswith(base) and u[len(base):].split("?")[0] not in allowed]
            check(not odd, name + ": unexpected requests: %s" % odd)
            p.close()


def test_formatter_swap(browser, base):
    # Home Assistant first hands out a raw formatter and replaces it later (#83)
    name = "formatter swap"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", ver="new")
    texts = p.js("""() => {
      const card = window.harness.card;
      const states = { 'sensor.t': { entity_id: 'sensor.t', state: '21.456', attributes: { unit_of_measurement: 'C' } } };
      const hass = Object.assign({}, window.harness.hass, { states,
        formatEntityState: (s) => s.state, formatEntityAttributeValue: (s, a) => String(s.attributes[a]) });
      card.setConfig({ type: 'custom:hvac-drawer-card', schema: 1, canvas: { width: 400, height: 200 },
        labels: [{ id: 'l_state', x: 100, y: 50, entity: 'sensor.t' },
          { id: 'l_attr', x: 100, y: 100, entity: 'sensor.t', attribute: 'unit_of_measurement' }] });
      card.hass = hass;
      const read = () => ['l_state', 'l_attr'].map((id) => card.shadowRoot.querySelector('.lbl[data-id="' + id + '"] tspan').textContent);
      const out = [read()];
      card.hass = Object.assign({}, hass, { formatEntityState: (s) => '21.5 C' });
      out.push(read());
      card.hass = Object.assign({}, card.hass, { formatEntityAttributeValue: () => 'deg' });
      out.push(read());
      return out;
    }""")
    check(texts == [["21.456", "C"], ["21.5 C", "C"], ["21.5 C", "deg"]], name + ": labels follow the formatter, got %s" % texts)
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_ack_reattach(browser, base):
    # An alarm acknowledged while the card was off the page stays acknowledged (#84)
    name = "ack after reattach"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="alarms", ver="new")
    p.js("window.harness.setState('binary_sensor.kazan_hiba', 'on')")
    p.js("window.harness.setState('binary_sensor.gaz_szivargas', 'on')")
    out = p.js("""() => {
      const a = window.harness.card;
      const b = document.createElement('hvac-drawer-card');
      b.setConfig(JSON.parse(JSON.stringify(window.harness.config)));
      b.hass = window.harness.hass;
      document.body.appendChild(b);
      const status = (c) => c.shadowRoot.querySelector('.bell[data-id="b_boiler"]').getAttribute('data-status');
      const out = [status(b)];
      b.remove();
      a.shadowRoot.querySelector('.bell[data-id="b_boiler"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      a.shadowRoot.querySelector('.alarm-list .al-ack-all').click();
      out.push(status(a), status(b));
      document.body.appendChild(b);
      out.push(status(b));
      return out;
    }""")
    check(out == ["active", "acked", "active", "acked"], name + ": got %s" % out)
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_actions_new(browser, base):
    print("actions (hass-action path)")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", ver="new")
    p.clear_log()
    sym(p, "k1").click()
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-action", "click -> exactly one hass-action, got %s" % log)
    if log:
        d = log[0]["detail"]
        check(d["action"] == "tap", "hass-action action == tap")
        check(d["config"]["entity"] == "switch.kazan_kor1_szivattyu", "hass-action entity")
        check(d["config"]["tap_action"]["action"] == "toggle", "hass-action tap_action toggle")
    check(not [e for e in log if e["type"] == "callService"], "no callService in hass mode")
    # keyboard
    p.clear_log()
    sym(p, "k1").focus()
    p.page.keyboard.press("Enter")
    check([e["type"] for e in p.log()] == ["hass-action"], "Enter -> hass-action")
    p.clear_log()
    p.page.keyboard.press(" ")
    check([e["type"] for e in p.log()] == ["hass-action"], "Space -> hass-action")
    # hold
    p.clear_log()
    box = sym(p, "k1").bounding_box()
    p.page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    p.page.mouse.down()
    p.page.wait_for_timeout(650)
    p.page.mouse.up()
    p.page.wait_for_timeout(100)
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-action" and log[0]["detail"]["action"] == "hold",
          "hold -> one hass-action(hold), got %s" % log)
    # a text with action none must not be interactive
    check(p.page.locator('hvac-drawer-card .txt[data-id="t_dhw"]').get_attribute("role") is None, "none action text not a button")
    # a11y attributes
    k1 = sym(p, "k1")
    check(k1.get_attribute("role") == "button" and k1.get_attribute("tabindex") == "0", "pump role/tabindex")
    check("Pump K1" in (k1.get_attribute("aria-label") or ""), "pump aria-label has name")
    check(not p.errors, "actions(new): errors %s" % p.errors)
    p.close()


def test_actions_old(browser, base):
    print("actions (internal fallback path)")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", ver="old")
    st0 = p.stats()
    check(st0["full"] == 1, "one full render at start, got %s" % st0)
    p.js("window.__other = window.harness.card.shadowRoot.querySelector('.sym[data-id=\"hp\"]')")
    p.clear_log()
    sym(p, "k1").click()
    log = p.log()
    calls = [e for e in log if e["type"] == "callService"]
    check(len(calls) == 1 and calls[0]["detail"]["service"] == "toggle" and calls[0]["detail"]["domain"] == "homeassistant"
          and calls[0]["detail"]["data"]["entity_id"] == "switch.kazan_kor1_szivattyu", "click -> homeassistant.toggle, got %s" % log)
    check(not [e for e in log if e["type"] == "hass-action"], "no hass-action on old version")
    st1 = p.stats()
    check(st1["full"] == 1, "no full re-render after state change: %s" % st1)
    check(st1["partial"] == st0["partial"] + 1, "one partial update: %s" % st1)
    check(st1["lastUpdated"] == ["k1"], "only k1 updated, got %s" % st1["lastUpdated"])
    check(sym(p, "k1").get_attribute("data-look") == "stopped", "k1 look is stopped after toggle")
    same = p.js("window.__other === window.harness.card.shadowRoot.querySelector('.sym[data-id=\"hp\"]')")
    check(same, "other elements keep their DOM nodes")
    # unrelated entity does not trigger anything
    p.js("window.harness.setState('sensor.not_in_drawing', '1')")
    check(p.stats()["partial"] == st1["partial"], "untracked entity: no update")
    # hold -> more-info
    p.clear_log()
    box = sym(p, "k1").bounding_box()
    p.page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    p.page.mouse.down()
    p.page.wait_for_timeout(650)
    p.page.mouse.up()
    p.page.wait_for_timeout(100)
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-more-info" and log[0]["detail"]["entityId"] == "switch.kazan_kor1_szivattyu",
          "hold -> hass-more-info, got %s" % log)
    # keyboard: Enter -> tap_action, Shift+Enter -> hold_action, Alt+Enter -> double_tap_action
    p.clear_log()
    sym(p, "k1").focus()
    p.page.keyboard.press("Enter")
    check([e["type"] for e in p.log()][:1] == ["callService"], "Enter -> callService")
    p.clear_log()
    p.page.keyboard.press("Shift+Enter")
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-more-info" and log[0]["detail"]["entityId"] == "switch.kazan_kor1_szivattyu",
          "Shift+Enter -> hold_action (hass-more-info), got %s" % log)
    p.js("""() => { const c = window.harness.card; const cfg = JSON.parse(JSON.stringify(window.harness.config));
      cfg.symbols.find(s => s.id === 'k1').double_tap_action = { action: 'more-info' };
      c.setConfig(cfg); c.hass = window.harness.hass; }""")
    p.clear_log()
    sym(p, "k1").focus()
    p.page.keyboard.press("Alt+Enter")
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-more-info" and log[0]["detail"]["entityId"] == "switch.kazan_kor1_szivattyu",
          "Alt+Enter -> double_tap_action (hass-more-info), got %s" % log)
    # confirmation (internal mode): k2 has confirmation: true
    p.clear_log()
    p.dialog_accept = False
    sym(p, "k2").click()
    check(len(p.dialogs) == 1, "confirmation dialog shown")
    check(not [e for e in p.log() if e["type"] == "callService"], "dismissed confirmation -> no service call")
    p.dialog_accept = True
    sym(p, "k2").click()
    check(len([e for e in p.log() if e["type"] == "callService"]) == 1, "accepted confirmation -> service call")
    # language change -> full render
    before = p.stats()["full"]
    p.js("window.harness.setLang('hu')")
    check(p.stats()["full"] == before + 1, "language change -> full re-render")
    check("jár" in (sym(p, "k1").get_attribute("aria-label") or "") or "áll" in (sym(p, "k1").get_attribute("aria-label") or ""),
          "hu aria-label: %s" % sym(p, "k1").get_attribute("aria-label"))
    check(not p.errors, "actions(old): errors %s" % p.errors)
    p.close()

    # rejected callService in internal mode -> visible alert + event, zero console errors
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", handler="internal")
    p.js("""() => {
      window.__actionErrs = [];
      document.addEventListener('hvac-drawer-action-error', (e) => window.__actionErrs.push(e.detail));
      const nextHass = Object.assign({}, window.harness.hass, {
        callService: () => Promise.reject(new Error('Service failed'))
      });
      window.harness.hass = nextHass;
      window.harness.card.hass = nextHass;
    }""")
    sym(p, "k1").click()
    err_alert = p.page.locator('hvac-drawer-card .action-err[role="alert"]')
    try:
        err_alert.wait_for(state="visible", timeout=1000)
    except Exception:
        pass
    check(err_alert.is_visible(), "rejected callService shows .action-err[role='alert']")
    err_txt = (err_alert.text_content() or "") if err_alert.count() else ""
    check("homeassistant.toggle" in err_txt and "Service failed" in err_txt,
          "action-err includes service and message, got %r" % err_txt)
    errs = p.js("window.__actionErrs")
    check(len(errs) == 1, "hvac-drawer-action-error fired once, got %s" % errs)
    check(not p.errors, "actions(internal rejected callService): errors %s" % p.errors)
    p.close()

    # hass-action carries the action's entity override (#81)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", ver="new")
    p.js("""() => window.harness.card.setConfig({
      type: 'custom:hvac-drawer-card', schema: 1, canvas: { width: 600, height: 200 },
      symbols: [
        { id: 't_over', type: 'pump', x: 100, y: 100, entity: 'switch.kazan_kor1_szivattyu',
          tap_action: { action: 'toggle', entity: 'switch.kazan_kor2_szivattyu' } },
        { id: 't_bare', type: 'pump', x: 300, y: 100, tap_action: { action: 'toggle', entity: 'switch.kazan_kor2_szivattyu' } },
      ],
    })""")
    for sid in ("t_over", "t_bare"):
        p.clear_log()
        sym(p, sid).click()
        log = p.log()
        check(len(log) == 1 and log[0]["type"] == "hass-action"
              and log[0]["detail"]["config"]["entity"] == "switch.kazan_kor2_szivattyu",
              "%s: hass-action entity is the override, got %s" % (sid, log))
    check(not p.errors, "actions(entity override): errors %s" % p.errors)
    p.close()

    # domain-aware toggle in internal mode (lock, cover, valve, climate, switch)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", handler="internal")
    p.js("""() => {
      const cfg = {
        type: 'custom:hvac-drawer-card',
        schema: 1,
        canvas: { width: 600, height: 200 },
        options: { action_handler: 'internal' },
        symbols: [
          { id: 't_lock', type: 'service_switch', x: 60, y: 100, entity: 'lock.gephaz_ajto', tap_action: { action: 'toggle' } },
          { id: 't_cover', type: 'damper', x: 160, y: 100, entity: 'cover.nappali_redony', tap_action: { action: 'toggle' } },
          { id: 't_valve', type: 'valve_2way_motor', x: 260, y: 100, entity: 'valve.kor1_keverszelep', tap_action: { action: 'toggle' } },
          { id: 't_climate', type: 'thermostat', x: 360, y: 100, entity: 'climate.nappali_termosztat', tap_action: { action: 'toggle' } },
          { id: 't_switch', type: 'pump', x: 460, y: 100, entity: 'switch.kazan_kor1_szivattyu', tap_action: { action: 'toggle' } },
          { id: 't_missing', type: 'service_switch', x: 540, y: 100, entity: 'lock.nincs_ilyen_entitas', tap_action: { action: 'toggle' } },
        ],
      };
      window.harness.card.setConfig(cfg);
      window.harness.setState('lock.gephaz_ajto', 'locked');
      window.harness.setState('cover.nappali_redony', 'open');
      window.harness.setState('valve.kor1_keverszelep', 'closed');
      window.harness.setState('climate.nappali_termosztat', 'off');
      window.harness.setState('switch.kazan_kor1_szivattyu', 'on');
    }""")
    cases = [
        ("t_lock", "lock.gephaz_ajto", "locked", "lock", "unlock"),
        ("t_lock", "lock.gephaz_ajto", "unlocked", "lock", "lock"),
        ("t_cover", "cover.nappali_redony", "open", "cover", "close_cover"),
        ("t_cover", "cover.nappali_redony", "closed", "cover", "open_cover"),
        ("t_valve", "valve.kor1_keverszelep", "open", "valve", "close_valve"),
        ("t_valve", "valve.kor1_keverszelep", "closed", "valve", "open_valve"),
        ("t_climate", "climate.nappali_termosztat", "off", "climate", "turn_on"),
        ("t_climate", "climate.nappali_termosztat", "heat", "climate", "turn_off"),
        ("t_switch", "switch.kazan_kor1_szivattyu", "on", "homeassistant", "toggle"),
    ]
    for sid, eid, st, exp_dom, exp_srv in cases:
        p.js("([eid, st]) => window.harness.setState(eid, st)", [eid, st])
        p.clear_log()
        sym(p, sid).click()
        calls = [e["detail"] for e in p.log() if e["type"] == "callService"]
        check(
            len(calls) == 1
            and calls[0]["domain"] == exp_dom
            and calls[0]["service"] == exp_srv
            and calls[0]["data"].get("entity_id") == eid,
            "internal toggle %s (%s) -> %s.%s, got %s" % (eid, st, exp_dom, exp_srv, calls),
        )
    p.clear_log()
    sym(p, "t_missing").click()
    missing_calls = [e["detail"] for e in p.log() if e["type"] == "callService"]
    check(len(missing_calls) == 0, "internal toggle missing entity -> no service call, got %s" % missing_calls)
    check(not p.errors, "actions(internal domain-aware toggle): errors %s" % p.errors)
    p.close()


def visible(p, sid, cls):
    return p.js("""([sid, cls]) => {
      const el = window.harness.card.shadowRoot.querySelector('.sym[data-id="' + sid + '"] ' + cls);
      return !!el && getComputedStyle(el).display !== 'none'; }""", [sid, cls])


def test_states(browser, base):
    print("states and overlays")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid")
    check(not visible(p, "k1", ".ov-badge-unavail"), "no ? badge when available")
    p.js("window.harness.setState('switch.kazan_kor1_szivattyu', 'unavailable')")
    check(visible(p, "k1", ".ov-badge-unavail"), "unavailable shows ? badge")
    check(visible(p, "k1", ".ov-outline"), "unavailable shows dashed outline")
    check(sym(p, "k1").get_attribute("data-look") == "unavailable", "look unavailable")
    check("unavailable" in (sym(p, "k1").get_attribute("aria-label") or ""), "aria-label mentions unavailable")
    p.js("window.harness.setState('switch.kazan_kor1_szivattyu', 'on')")
    check(not visible(p, "k1", ".ov-badge-unavail"), "? badge gone again")
    check(not visible(p, "hp", ".ov-badge-fault"), "no fault badge initially")
    p.js("window.harness.setState('binary_sensor.hoszivattyu_hiba', 'on')")
    check(visible(p, "hp", ".ov-badge-fault"), "fault shows ! badge")
    check(sym(p, "hp").get_attribute("data-look") == "fault", "hp look fault")
    p.js("window.harness.setState('input_boolean.kazan_kor1_kezi', 'on')")
    check(visible(p, "k1", ".ov-badge-manual"), "manual shows hand badge")
    check(visible(p, "mix", ".ov-pos"), "position bar visible on mixing valve")
    check("60%" in p.js("window.harness.card.shadowRoot.querySelector('.sym[data-id=\"mix\"] .ov-pos text').textContent"),
          "position text 60%")
    p.js("window.harness.setState('valve.kor1_keverszelep', 'open', {current_position: 50, friendly_name: 'Mixing valve'})")
    check("50%" in p.js("window.harness.card.shadowRoot.querySelector('.sym[data-id=\"mix\"] .ov-pos text').textContent"),
          "position text 50% after update")
    # flow overlay on while the flow sensor is on
    check(p.js("window.harness.card.shadowRoot.querySelector('.pipe-grp[data-id=\"p_hp_sup\"] .flow').classList.contains('on')"),
          "flow overlay on")
    check(p.js("getComputedStyle(window.harness.card.shadowRoot.querySelector('.pipe[data-medium=\"dhw_circ\"]')).strokeDasharray") != "none",
          "dhw_circ is dashed")
    # label text is formatted
    txt = p.js("window.harness.card.shadowRoot.querySelector('.lbl[data-id=\"l_buf_top\"]').textContent")
    check("52.3" in txt and "°C" in txt, "label formatted: %r" % txt)
    check(not p.errors, "states: errors %s" % p.errors)
    p.close()


def test_motion(browser, base):
    print("animation switches")
    sel = "window.harness.card.shadowRoot.querySelector('.sym[data-id=\"hp\"] .hd-spin')"
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid")
    name = p.js("getComputedStyle(%s).animationName" % sel)
    check(name != "none", "fan animates by default (got %s)" % name)
    p.close()
    p = Page(browser, base, (1366, 900), reduced_motion="reduce")
    p.open("harness.html", fixture="hybrid")
    check(p.js("getComputedStyle(%s).animationName" % sel) == "none", "reduced motion -> fan not animated")
    check(p.js("getComputedStyle(window.harness.card.shadowRoot.querySelector('.flow.on')).animationName") == "none",
          "reduced motion -> flow not animated")
    p.close()
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", anim="0")
    check(p.js("getComputedStyle(%s).animationName" % sel) == "none", "options.animations=false -> fan not animated")
    p.close()


def test_broken(browser, base):
    print("broken configuration")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="broken")
    text = p.js("window.harness.card.shadowRoot.querySelector('.errors').textContent")
    # bad_pos (raw index 1) is dropped first; the unknown type must keep its raw index 2
    check("symbols[2].type" in text, "error panel names symbols[2].type: %r" % text)
    check("symbols[1].type" not in text, "unknown_type path not shifted by dropped elements")
    check("symbols[1]" in text, "error panel names symbols[1]")
    check("labels[0]" in text, "error panel names labels[0]")
    check("pump_xyz" in text, "unknown type is named")
    check(" MI " not in text and " AI" not in text, "no AI notice in the error panel")
    check(count(p, ".sym") == 1, "only the valid symbol is drawn")
    check(count(p, ".pipe") == 1 and count(p, ".txt") == 1, "rest of the drawing renders")
    check(not p.errors, "broken: console errors %s" % p.errors)
    p.close()
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid")
    res = p.js("""() => { const c = document.createElement('hvac-drawer-card'); document.body.appendChild(c);
      c.setConfig('nonsense'); c.hass = window.harness.hass;
      return { errors: !!c.shadowRoot.querySelector('.errors'), svg: !!c.shadowRoot.querySelector('svg') }; }""")
    check(res["errors"] and not res["svg"], "fatal config shows only the error panel")
    stub = p.js("""() => { const C = customElements.get('hvac-drawer-card'); const c = document.createElement('hvac-drawer-card');
      document.body.appendChild(c); c.setConfig(C.getStubConfig()); c.hass = window.harness.hass;
      return { svg: !!c.shadowRoot.querySelector('svg'), err: !!c.shadowRoot.querySelector('.errors'),
               size: c.getCardSize(), grid: c.getGridOptions(),
               card: window.customCards.some(x => x.type === 'hvac-drawer-card') }; }""")
    check(stub["svg"] and not stub["err"], "stub config renders cleanly")
    check(stub["card"], "customCards entry")
    check(stub["grid"]["columns"] == 12 and stub["grid"]["min_columns"] == 4, "grid options")
    check(not p.errors, "stub: console errors %s" % p.errors)
    # more than 50 errors: the panel lists 50 and says how many are hidden
    more = p.js("""() => { const c = document.createElement('hvac-drawer-card'); document.body.appendChild(c);
      const symbols = []; for (let i = 0; i < 60; i++) symbols.push({ type: 'nope_' + i, x: 10, y: 10 });
      c.setConfig({ type: 'custom:hvac-drawer-card', symbols }); c.hass = window.harness.hass;
      const p = c.shadowRoot.querySelector('.errors');
      return { items: p.querySelectorAll('li').length, more: (p.querySelector('.err-more') || {}).textContent || '' }; }""")
    check(more["items"] == 51 and "10" in more["more"], "error panel: 50 items + '10 more' line, got %s" % more)
    check(not p.errors, "error panel: console errors %s" % p.errors)
    p.close()


def test_show_unavailable(browser, base):
    print("show_unavailable: false")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid")
    root = "window.harness.card.shadowRoot"
    p.js("window.harness.setState('sensor.puffer_felso_homerseklet', 'unavailable')")
    check(p.js(root + ".querySelector('.lbl[data-id=\"l_buf_top\"]').getAttribute('data-look')") == "unavailable",
          "default: unavailable label look")
    p.js("window.harness.setState('binary_sensor.kazan_kor1_aramlas', 'unavailable')")
    check(p.js(root + ".querySelector('.pipe-grp[data-id=\"p_hp_sup\"] .pipe').classList.contains('unavail')"),
          "default: unavailable pipe dimmed")
    p.close()
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", unavail="0")
    p.js("window.harness.setState('sensor.puffer_felso_homerseklet', 'unavailable')")
    p.js("window.harness.setState('binary_sensor.kazan_kor1_aramlas', 'unavailable')")
    p.js("window.harness.setState('switch.kazan_kor1_szivattyu', 'unavailable')")
    check(p.js(root + ".querySelector('.lbl[data-id=\"l_buf_top\"]').getAttribute('data-look')") == "none",
          "show_unavailable=false: label has no unavailable look")
    check(not p.js(root + ".querySelector('.pipe-grp[data-id=\"p_hp_sup\"] .pipe').classList.contains('unavail')"),
          "show_unavailable=false: pipe not dimmed")
    check(sym(p, "k1").get_attribute("data-unavail") == "0", "show_unavailable=false: symbol not marked")
    check(not p.errors, "show_unavailable: errors %s" % p.errors)
    p.close()


def test_double_tap(browser, base):
    print("double tap")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", ver="new")
    p.js("""() => { const c = window.harness.card; const cfg = JSON.parse(JSON.stringify(window.harness.config));
      const k1 = cfg.symbols.find(s => s.id === 'k1');
      k1.double_tap_action = { action: 'more-info' };
      c.setConfig(cfg); c.hass = window.harness.hass; }""")
    p.clear_log()
    sym(p, "k1").dblclick()
    p.page.wait_for_timeout(400)
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-action" and log[0]["detail"]["action"] == "double_tap",
          "double tap -> one hass-action(double_tap), got %s" % log)
    p.clear_log()
    sym(p, "k1").click()
    check(p.log() == [], "single tap waits for a possible second tap")
    p.page.wait_for_timeout(400)
    log = p.log()
    check(len(log) == 1 and log[0]["detail"]["action"] == "tap", "single tap -> tap after the window, got %s" % log)
    check(not p.errors, "double tap: errors %s" % p.errors)
    p.close()


def test_gallery(browser, base):
    for theme in THEMES:
        name = "gallery " + theme
        print(name)
        p = Page(browser, base, (1366, 900))
        p.open("gallery.html", theme=theme)
        p.page.wait_for_timeout(200)
        n_cards = p.js("document.querySelectorAll('hvac-drawer-card').length")
        n_types = p.js("window.galleryTypes")
        check(n_cards == n_types == 92, name + ": 92 cards, got %d/%d" % (n_cards, n_types))
        n_sym = p.js("[...document.querySelectorAll('hvac-drawer-card')].reduce((a, c) => a + c.shadowRoot.querySelectorAll('.sym').length, 0)")
        check(n_sym == n_cards * 10, name + ": %d symbols, got %d" % (n_cards * 10, n_sym))
        check(not p.js("document.documentElement.scrollWidth > window.innerWidth"), name + ": horizontal overflow")
        check(not p.errors, name + ": errors %s" % p.errors)
        if UPDATE:
            out = os.path.join(ROOT, "docs", "img", "symbols", "gallery-%s.png" % theme)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            p.page.screenshot(path=out, full_page=True)
            _opt_png(out)
            print("  wrote " + os.path.relpath(out, ROOT))
        p.close()


def sr(p, expr):
    """Evaluate a querySelector-based expression inside the card's shadow root."""
    return p.js("(() => { const r = window.harness.card.shadowRoot; return (%s); })()" % expr)


def bell(p, bid):
    return p.page.locator('hvac-drawer-card .bell[data-id="%s"]' % bid)


def anim_of(p, sel):
    """animation-name of the first match; a missing element is a failed check."""
    name = p.js("(sel) => { const el = window.harness.card.shadowRoot.querySelector(sel); return el ? getComputedStyle(el).animationName : null; }", sel)
    check(name is not None, "element not found for animation check: " + sel)
    return name


def test_alarms(browser, base):
    for vw, vh in VIEWPORTS:
        for theme in THEMES:
            name = "alarms %dpx %s" % (vw, theme)
            print(name)
            p = Page(browser, base, (vw, vh))
            p.open("harness.html", fixture="alarms", theme=theme)
            check(bell(p, "b_boiler").get_attribute("data-status") == "none", name + ": bell starts with no alarm")
            check(bell(p, "b_net").get_attribute("data-status") == "none", name + ": link bell no alarm")
            check(sr(p, "r.querySelector('.sum-bell').getAttribute('data-status')") == "none", name + ": summary none")
            check(bell(p, "b_boiler").get_attribute("role") == "button", name + ": bell is a button")
            n = len(p.requests)
            p.js("window.harness.setState('binary_sensor.kazan_hiba', 'on')")
            check(bell(p, "b_boiler").get_attribute("data-status") == "active", name + ": bell active")
            check(sr(p, "r.querySelector('.bell[data-id=\"b_boiler\"] .bell-count text').textContent") == "1", name + ": count 1")
            check(sym(p, "boiler").get_attribute("data-alarm") == "active", name + ": symbol alarm active")
            check(sym(p, "boiler").get_attribute("data-look") == "fault", name + ": symbol look fault")
            check(visible(p, "boiler", ".ov-badge-fault"), name + ": symbol ! badge")
            check("alarm" in (sym(p, "boiler").get_attribute("aria-label") or ""), name + ": symbol aria mentions alarm")
            check(sr(p, "r.querySelector('.sum-bell .sum-count').textContent") == "1", name + ": summary count 1")
            bell(p, "b_boiler").click()
            check(sr(p, "!r.querySelector('.alarm-list').hidden"), name + ": list opens on bell tap")
            check(sr(p, "r.querySelectorAll('.alarm-list li').length") == 1, name + ": one alarm listed")
            check(not p.js("document.documentElement.scrollWidth > window.innerWidth"), name + ": horizontal overflow")
            if UPDATE and vw == 768:
                out = os.path.join(ROOT, "docs", "img", "example-alarms-%s.png" % theme)
                p.page.mouse.move(0, 0)
                p.page.locator("hvac-drawer-card").screenshot(path=out, animations="disabled")
                print("  wrote " + os.path.relpath(out, ROOT))
            check(len(p.requests) == n, name + ": no network requests")
            check(not p.errors, name + ": errors %s" % p.errors)
            p.close()

    print("alarm list, acknowledge, summary")
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="alarms", ver="new")
    p.js("window.harness.setState('binary_sensor.kazan_hiba', 'on')")
    p.js("window.harness.setState('binary_sensor.gaz_szivargas', 'on')")
    p.js("window.harness.setState('sensor.futes_nyomas', '0.5')")
    check(sym(p, "k1").get_attribute("data-alarm") == "active", "pressure condition (below) raises the pump alarm")
    check(bell(p, "b_boiler").get_attribute("data-status") == "active", "bell active with 2")
    check(sr(p, "r.querySelector('.bell[data-id=\"b_boiler\"] .bell-count text').textContent") == "2", "count 2")
    check(sr(p, "r.querySelector('.sum-bell .sum-count').textContent") == "3", "summary counts bells + symbol alarms (3)")
    # bell tap in hass-action mode: no hass-action, list opens, focus in list
    p.clear_log()
    bell(p, "b_boiler").click()
    check(not [e for e in p.log() if e["type"] == "hass-action"], "alarm-list is handled by the card, not sent to HA")
    check(sr(p, "r.querySelectorAll('.alarm-list li').length") == 2, "bell list shows its own 2 alarms")
    check(sr(p, "r.activeElement && r.activeElement.classList.contains('al-name')"), "focus moves into the list")
    check(sr(p, "r.querySelector('.alarm-list .al-ack-all') !== null"), "acknowledge-all button with 2 unacked")
    # unrelated entity and other-bell updates preserve DOM nodes and focus
    p.js("window.__alNode = window.harness.card.shadowRoot.querySelector('.alarm-list li'); window.__alFocus = window.harness.card.shadowRoot.activeElement;")
    p.js("window.harness.setState('sensor.not_in_drawing', '123')")
    p.js("window.harness.setState('binary_sensor.vezerlo_online', 'off')")
    check(sr(p, "r.querySelector('.alarm-list li') === window.__alNode"), "alarm list preserves DOM nodes when open list is unchanged")
    check(sr(p, "r.activeElement === window.__alFocus"), "alarm list preserves focus when open list is unchanged")
    p.js("window.harness.setState('binary_sensor.vezerlo_online', 'on')")
    # list item -> more-info
    p.clear_log()
    p.page.locator('hvac-drawer-card .alarm-list li[data-entity="binary_sensor.gaz_szivargas"] .al-name').click()
    log = p.log()
    check(len(log) == 1 and log[0]["type"] == "hass-more-info" and log[0]["detail"]["entityId"] == "binary_sensor.gaz_szivargas",
          "list item -> hass-more-info, got %s" % log)
    # acknowledge one
    p.page.locator('hvac-drawer-card .alarm-list li[data-entity="binary_sensor.kazan_hiba"] .al-ack').click()
    check(sym(p, "boiler").get_attribute("data-alarm") == "acked", "symbol acked after list ack")
    check(bell(p, "b_boiler").get_attribute("data-status") == "active", "bell still active (1 unacked)")
    check(sr(p, "r.querySelector('.alarm-list li[data-entity=\"binary_sensor.kazan_hiba\"]').getAttribute('data-status')") == "acked",
          "list row shows acknowledged")
    check(not p.log() or all(e["type"] != "callService" for e in p.log()), "acknowledging calls no service")
    # acknowledge all
    p.page.locator('hvac-drawer-card .alarm-list li[data-entity="binary_sensor.gaz_szivargas"] .al-ack').click()
    check(bell(p, "b_boiler").get_attribute("data-status") == "acked", "bell acked")
    check(sr(p, "getComputedStyle(r.querySelector('.bell[data-id=\"b_boiler\"] .bell-ack')).display") != "none", "acked bell shows check mark")
    check(anim_of(p, ".bell[data-id=b_boiler] .bell-art") == "none", "acked bell does not blink")
    check(sr(p, "r.querySelector('.sum-bell').getAttribute('data-status')") == "active", "summary still active (pump alarm)")
    # Escape closes and returns focus to the bell
    p.page.keyboard.press("Escape")
    check(sr(p, "r.querySelector('.alarm-list').hidden"), "Escape closes the list")
    check(sr(p, "r.activeElement && r.activeElement.getAttribute('data-id')") == "b_boiler", "focus back on the bell")
    # keyboard on bell
    p.page.keyboard.press("Enter")
    check(sr(p, "!r.querySelector('.alarm-list').hidden"), "Enter on bell opens the list")
    p.page.locator("hvac-drawer-card .alarm-list .al-close").click()
    check(sr(p, "r.querySelector('.alarm-list').hidden"), "close button closes the list")
    # summary list shows all
    p.page.locator("hvac-drawer-card .sum-bell").click()
    check(sr(p, "r.querySelectorAll('.alarm-list li').length") == 3, "summary list shows all 3 alarms")
    p.page.locator('hvac-drawer-card .alarm-list li[data-entity="sensor.futes_nyomas"] .al-ack').click()
    check(sr(p, "r.querySelector('.sum-bell').getAttribute('data-status')") == "acked", "summary acked")
    # live update of the open list
    p.js("window.harness.setState('binary_sensor.kazan_kor1_szivattyu_hiba', 'on')")
    check(sr(p, "r.querySelectorAll('.alarm-list li').length") == 4, "open list updates live")
    # acknowledgement survives a reload (browser session)
    p.page.reload()
    p.page.wait_for_function("window.harness && window.harness.ready")
    p.js("window.harness.setState('binary_sensor.kazan_hiba', 'on')")
    # setState gives a new last_changed -> a new occurrence: unacknowledged again
    check(sym(p, "boiler").get_attribute("data-alarm") == "active", "new occurrence is not acknowledged")
    p.js("window.harness.setState('binary_sensor.kazan_hiba', 'off')")
    check(sym(p, "boiler").get_attribute("data-alarm") == "none", "alarm clears")
    stored = p.js("JSON.parse(sessionStorage.getItem('hvac-drawer-acks') || '{}')")
    check("binary_sensor.gaz_szivargas" in stored, "acks kept in sessionStorage across reload")
    # a symbol with the same id as a bell opens the whole-card list, not the bell's
    sym(p, "b_net").click()
    check(sr(p, "r.querySelector('.alarm-list .al-title').textContent") == "Active alarms",
          "symbol sharing a bell id opens the card list, got %r" % sr(p, "r.querySelector('.alarm-list .al-title') && r.querySelector('.alarm-list .al-title').textContent"))
    p.page.keyboard.press("Escape")
    # alarm_unavailable and alarm_when on the link bell
    p.js("window.harness.setState('binary_sensor.vezerlo_online', 'unavailable')")
    check(bell(p, "b_net").get_attribute("data-status") == "active", "alarm_unavailable: unavailable raises alarm")
    p.js("window.harness.setState('binary_sensor.vezerlo_online', 'on')")
    check(bell(p, "b_net").get_attribute("data-status") == "none", "link back: no alarm")
    p.js("window.harness.setState('binary_sensor.vezerlo_online', 'off')")
    check(bell(p, "b_net").get_attribute("data-status") == "active", "alarm_when state off raises alarm")
    # alarm-list with confirmation (canceled vs confirmed)
    p.js("""() => { const c = window.harness.card; const cfg = JSON.parse(JSON.stringify(window.harness.config));
      cfg.symbols.find(s => s.id === 'b_net').tap_action = { action: 'alarm-list', confirmation: true };
      c.setConfig(cfg); c.hass = window.harness.hass; }""")
    p.dialogs.clear()
    p.dialog_accept = False
    sym(p, "b_net").click()
    check(len(p.dialogs) == 1, "alarm-list confirmation dialog shown")
    check(sr(p, "r.querySelector('.alarm-list').hidden"), "canceled confirmation keeps alarm list closed")
    p.dialog_accept = True
    sym(p, "b_net").click()
    check(len(p.dialogs) == 2, "alarm-list confirmation dialog shown again")
    check(sr(p, "!r.querySelector('.alarm-list').hidden"), "confirmed alarm-list opens the list")
    p.page.keyboard.press("Escape")
    check(not p.errors, "alarm list: errors %s" % p.errors)
    p.close()

    print("alarm blinking switches")
    sel = ".bell[data-id=b_boiler] .bell-art"
    for opts, expect, label in (({}, True, "default"), ({"blink": "0"}, False, "alarm_blink=false")):
        p = Page(browser, base, (1366, 900))
        p.open("harness.html", fixture="alarms", **opts)
        p.js("window.harness.setState('binary_sensor.kazan_hiba', 'on')")
        a = anim_of(p, sel)
        check((a != "none") == expect, "%s: bell blink %s (got %s)" % (label, expect, a))
        p.close()
    p = Page(browser, base, (1366, 900), reduced_motion="reduce")
    p.open("harness.html", fixture="alarms")
    p.js("window.harness.setState('binary_sensor.kazan_hiba', 'on')")
    check(anim_of(p, sel) == "none", "reduced motion: bell does not blink")
    check(bell(p, "b_boiler").get_attribute("data-status") == "active", "reduced motion: still shown as active")
    p.close()


# ---- M3 editor ----

STUDIO = "window.harness.editor._studio"


def ed_doc(p):
    return p.js("JSON.parse(JSON.stringify(%s.doc))" % STUDIO)


def ed_count(p, key):
    return p.js("(%s.doc.%s || []).length" % (STUDIO, key))


def ed_open(p):
    p.page.locator("hvac-drawer-card-editor .open-studio").click()
    p.page.wait_for_selector("hvac-drawer-card-editor dialog.studio svg.st-canvas .ed-scene g.symbols")


def ed_node_center(p, kind_layer, eid):
    box = p.page.locator('hvac-drawer-card-editor .ed-scene g.%s [data-id="%s"]' % (kind_layer, eid)).first.bounding_box()
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


def ed_canvas_point(p, x, y):
    """Client coordinates of a drawing point (canvas units)."""
    return p.js("""([x, y]) => { const s = %s; const r = s.svg.getBoundingClientRect();
      return [r.left + x * s.zoom, r.top + y * s.zoom]; }""" % STUDIO, [x, y])


def test_editor(browser, base):
    for vw, vh in [(390, 800), (1366, 900)]:
        for theme in THEMES:
            name = "editor %dpx %s" % (vw, theme)
            print(name)
            p = Page(browser, base, (vw, vh))
            p.open("harness.html", fixture="hybrid", theme=theme, editor="1", lang="hu")
            check(p.js("typeof customElements.get('hvac-drawer-card').getConfigElement") == "function", name + ": getConfigElement")
            check(p.page.locator("hvac-drawer-card-editor .ed-ai").count() == 0, name + ": no AI notice in the editor")
            n_req = len(p.requests)
            ed_open(p)
            check(p.js("%s.shell.open === true" % STUDIO), name + ": studio dialog open (modal)")
            exp = hybrid_counts(p)
            check(p.page.locator("hvac-drawer-card-editor .ed-scene .sym").count() == exp["symbols"], name + ": symbols drawn in the studio")
            overflow = p.js("document.documentElement.scrollWidth > window.innerWidth")
            check(not overflow, name + ": horizontal overflow")
            pal = p.page.locator("hvac-drawer-card-editor .pal-item").count()
            check(pal == p.js("document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelectorAll('.pal-item').length") and pal >= 58, name + ": palette has every symbol (%d)" % pal)
            if vw < 900:
                check(not p.page.locator("hvac-drawer-card-editor .st-pal").is_visible(), name + ": palette folded on phone")
                p.page.locator("hvac-drawer-card-editor .st-toggle").first.click()
                check(p.page.locator("hvac-drawer-card-editor .st-pal").is_visible(), name + ": palette opens")
            search = p.page.locator("hvac-drawer-card-editor .pal-search")
            search.fill("szivattyu")
            hits = p.page.locator("hvac-drawer-card-editor .pal-item").count()
            check(0 < hits < 10, name + ": palette search (%d hits)" % hits)
            before = ed_count(p, "symbols")
            p.page.locator('hvac-drawer-card-editor .pal-item[data-type="pump"]').click()
            check(ed_count(p, "symbols") == before + 1, name + ": palette click adds a symbol")
            added = p.js("%s.sel[0]" % STUDIO)
            check(added and added["kind"] == "symbol", name + ": new symbol selected")
            p.page.keyboard.press("Control+z")
            check(ed_count(p, "symbols") == before, name + ": undo")
            p.page.keyboard.press("Control+y")
            check(ed_count(p, "symbols") == before + 1, name + ": redo")
            check(not p.errors, name + ": console errors: %s" % p.errors)
            check(len(p.requests) == n_req, name + ": no network requests in the editor")
            p.close()

    name = "editor interactions"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.dialog_accept = True
    p.open("harness.html", fixture="hybrid", editor="1")
    ed_open(p)
    p.clear_log()
    # select + drag with grid snap; the connected pipe end follows
    doc = ed_doc(p)
    k1 = [s for s in doc["symbols"] if s["id"] == "k1"][0]
    cx, cy = ed_node_center(p, "symbols", "k1")
    p.page.mouse.move(cx, cy)
    p.page.mouse.down()
    p.page.mouse.move(cx + 20, cy + 33, steps=5)
    p.page.mouse.up()
    doc = ed_doc(p)
    k1b = [s for s in doc["symbols"] if s["id"] == "k1"][0]
    check(k1b["x"] != k1["x"] or k1b["y"] != k1["y"], name + ": drag moves the symbol")
    check(k1b["x"] % 10 == 0 and k1b["y"] % 10 == 0, name + ": drag snaps to the grid (%s, %s)" % (k1b["x"], k1b["y"]))
    check(p.js("%s.sel.length" % STUDIO) == 1, name + ": dragged symbol selected")
    # rotate, mirror, copy/paste, delete with the keyboard
    p.page.keyboard.press("r")
    check([s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0].get("rotation") == 90, name + ": R rotates")
    # arbitrary degree rotation via property panel input
    rot_inp = p.page.locator('hvac-drawer-card-editor .st-props input[data-f="rotation"]')
    check(rot_inp.get_attribute("type") == "number", name + ": rotation field is numeric degree input")
    rot_inp.fill("45")
    rot_inp.press("Tab")
    check([s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0].get("rotation") == 45, name + ": arbitrary degree rotation (45) saved")
    rot_inp.fill("90")
    rot_inp.press("Tab")
    p.page.locator("hvac-drawer-card-editor .st-canvas").click(position={"x": 10, "y": 10})
    cx, cy = ed_node_center(p, "symbols", "k1")
    p.page.mouse.click(cx, cy)
    p.page.keyboard.press("m")
    check([s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0].get("mirror") is True, name + ": M mirrors")
    n = ed_count(p, "symbols")
    p.page.keyboard.press("Control+c")
    p.page.keyboard.press("Control+v")
    check(ed_count(p, "symbols") == n + 1, name + ": copy / paste")
    p.page.keyboard.press("Delete")
    check(ed_count(p, "symbols") == n, name + ": Delete removes the pasted copy")
    p.page.keyboard.press("ArrowRight")
    # rubber band selection on empty space
    x1, y1 = ed_canvas_point(p, 5, 5)
    x2, y2 = ed_canvas_point(p, 300, 300)
    p.page.mouse.move(x1, y1)
    p.page.mouse.down()
    p.page.mouse.move(x2, y2, steps=5)
    p.page.mouse.up()
    check(p.js("%s.sel.length" % STUDIO) >= 3, name + ": selection box selects several elements")
    p.page.keyboard.press("Escape")
    check(p.js("%s.sel.length" % STUDIO) == 0, name + ": Escape clears the selection")
    # pipe tool: right angles, snaps to a port and finishes there
    n_pipes = ed_count(p, "pipes")
    p.page.keyboard.press("p")
    a = ed_canvas_point(p, 1000, 560)
    b = ed_canvas_point(p, 1063, 497)
    p.page.mouse.click(*a)
    p.page.mouse.click(*b)
    p.page.mouse.dblclick(*b)
    doc = ed_doc(p)
    check(len(doc["pipes"]) == n_pipes + 1, name + ": pipe tool adds a pipe")
    pts = doc["pipes"][-1]["points"]
    ortho = all(pts[i][0] == pts[i + 1][0] or pts[i][1] == pts[i + 1][1] for i in range(len(pts) - 1))
    check(ortho and len(pts) >= 2, name + ": pipe has right angles only: %s" % pts)
    # property panel: entity field
    p.page.keyboard.press("Escape")
    cx, cy = ed_node_center(p, "symbols", "k1")
    p.page.mouse.click(cx, cy)
    ent = p.page.locator('hvac-drawer-card-editor .st-props input[data-f="entity"]')
    ent.fill("switch.uj_szivattyu")
    ent.press("Tab")
    check([s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0].get("entity") == "switch.uj_szivattyu", name + ": entity field")
    ent.fill("not an entity")
    ent.press("Tab")
    check(ent.get_attribute("aria-invalid") == "true", name + ": invalid entity marked")
    check([s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0].get("entity") == "switch.uj_szivattyu", name + ": invalid entity not stored")
    # actions and state rules
    p.page.locator('hvac-drawer-card-editor .st-props select[data-f="tap_action"]').select_option("navigate")
    nav = p.page.locator('hvac-drawer-card-editor .st-props input[data-f="tap_action.navigation_path"]')
    nav.fill("/lovelace/kazan")
    nav.press("Tab")
    k1c = [s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0]
    check(k1c.get("tap_action") == {"action": "navigate", "navigation_path": "/lovelace/kazan"}, name + ": tap action: %s" % k1c.get("tap_action"))
    p.page.locator('hvac-drawer-card-editor .st-props button[data-f="rule_add"]').click()
    k1c = [s for s in ed_doc(p)["symbols"] if s["id"] == "k1"][0]
    check(k1c.get("state_rules", [])[-1:] == [{"when": {"state": "on"}, "look": "running"}], name + ": add state rule")
    # id rename: duplicate refused
    idf = p.page.locator('hvac-drawer-card-editor .st-props input[data-f="id"]')
    idf.fill("k2")
    idf.press("Tab")
    check(idf.get_attribute("aria-invalid") == "true", name + ": duplicate id refused")
    # import / export
    p.page.locator('hvac-drawer-card-editor button[aria-label="Import / export"]').click()
    ta = p.page.locator("hvac-drawer-card-editor .io textarea")
    check("symbols:" in ta.input_value(), name + ": YAML export")
    ta.fill("a: &x [1]\nb: *x\n")
    p.page.locator("hvac-drawer-card-editor .io button.primary").click()
    check("line 1" in p.page.locator("hvac-drawer-card-editor .io .msg").text_content(), name + ": alias rejected with line number")
    ta.fill("type: custom:hvac-drawer-card\nsymbols:\n  - id: only\n    type: pump\n    x: 100\n    y: 100\n")
    p.page.locator("hvac-drawer-card-editor .io button.primary").click()
    doc = ed_doc(p)
    check([s["id"] for s in doc.get("symbols", [])] == ["only"], name + ": YAML import replaces the drawing")
    check(any("Importing replaces" in d for d in p.dialogs), name + ": import asks for confirmation")
    p.page.keyboard.press("Escape")
    check(p.page.locator("hvac-drawer-card-editor .io").count() == 0, name + ": Escape closes import / export")
    p.page.keyboard.press("Control+z")
    check(ed_count(p, "symbols") > 1, name + ": import can be undone")
    # Templates: apply one-click schematic template and undo restores previous drawing
    before_tpl = ed_doc(p)
    tpl_sel = p.page.locator('hvac-drawer-card-editor select[data-act="templates"]')
    check(tpl_sel.count() == 1, name + ": template selector present")
    tpl_sel.select_option("boiler_loop")
    tpl_doc = ed_doc(p)
    tpl_ids = [s["id"] for s in tpl_doc.get("symbols", [])]
    check("boiler" in tpl_ids and "rad" in tpl_ids, name + ": boiler_loop template applied: %s" % tpl_ids)
    check(tpl_sel.input_value() == "", name + ": template selector resets after apply")
    p.page.keyboard.press("Control+z")
    check([s["id"] for s in ed_doc(p).get("symbols", [])] == [s["id"] for s in before_tpl.get("symbols", [])],
          name + ": template can be undone")
    # no service calls or actions while editing
    acts = [e for e in p.log() if e["type"] in ("callService", "hass-action", "hass-more-info")]
    check(not acts, name + ": no actions while editing: %s" % acts)
    # Done -> config-changed -> card re-renders
    p.page.locator("hvac-drawer-card-editor .st-bar .ed-btn.primary").click()
    changed = [e for e in p.log() if e["type"] == "config-changed"]
    check(len(changed) == 1, name + ": Done fires config-changed once")
    cfg = p.js("window.harness.lastConfig")
    check(cfg and cfg.get("type") == "custom:hvac-drawer-card", name + ": type kept")
    k1d = [s for s in cfg["symbols"] if s["id"] == "k1"][0]
    check(k1d.get("entity") == "switch.uj_szivattyu", name + ": change reaches the card config")
    check(p.page.locator('hvac-drawer-card .sym[data-id="k1"]').count() == 1, name + ": card re-rendered")
    check(p.js("!window.harness.editor._studio"), name + ": studio closed")
    # Cancel with changes asks first
    ed_open(p)
    p.dialogs.clear()
    p.page.keyboard.press("Delete")  # nothing selected: no change
    p.page.locator('hvac-drawer-card-editor .pal-item[data-type="pump"]').click()
    p.dialog_accept = False
    p.page.locator("hvac-drawer-card-editor .st-bar .ed-btn:not(.primary)").click()
    check(p.dialogs and p.js("!!window.harness.editor._studio"), name + ": Cancel asks, dismiss keeps the studio")
    p.dialog_accept = True
    p.page.locator("hvac-drawer-card-editor .st-bar .ed-btn:not(.primary)").click()
    check(p.js("!window.harness.editor._studio"), name + ": Cancel closes")
    check(len([e for e in p.log() if e["type"] == "config-changed"]) == 1, name + ": Cancel does not change the config")
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()

    # Pipe snapping to a port (fresh page)
    name = "editor pipe to port"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1")
    ed_open(p)
    p.page.keyboard.press("p")
    check(p.page.locator("hvac-drawer-card-editor .ed-port").count() > 20, name + ": ports shown in the pipe tool")
    # k1 is a pump at its configured place: find its out port from the drawn port markers near it
    target = p.js("""() => { const st = %s; const s = st.doc.symbols.find(x => x.id === 'k1');
        const rot = s.rotation || 0; return { x: s.x, y: s.y, rot }; }""" % STUDIO)
    start = ed_canvas_point(p, target["x"] - 100, target["y"] + 100)
    near = ed_canvas_point(p, target["x"] - 19, target["y"] + 2)  # close to the "in" port (-20, 0)
    n_pipes = ed_count(p, "pipes")
    p.page.mouse.click(*start)
    p.page.mouse.move(*near)
    check(p.page.locator("hvac-drawer-card-editor .ed-port.hot").count() == 1, name + ": port highlighted")
    p.page.mouse.click(*near)
    doc = ed_doc(p)
    check(len(doc["pipes"]) == n_pipes + 1, name + ": clicking a port finishes the pipe")
    pts = doc["pipes"][-1]["points"]
    check(pts[-1] == [target["x"] - 20, target["y"]], name + ": pipe ends exactly on the port: %s" % pts)
    ortho = all(pts[i][0] == pts[i + 1][0] or pts[i][1] == pts[i + 1][1] for i in range(len(pts) - 1))
    check(ortho, name + ": right angles to the port: %s" % pts)
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_editor_big_svg(browser, base):
    # A custom SVG over 5000 characters survives the dialog panel and the studio (#80)
    name = "editor big svg"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1")
    lengths = p.js("""() => {
      const svg = '<svg viewBox="0 0 60 80">' + '<rect x="2" y="2" width="56" height="76" fill="active"/>'.repeat(130) + '</svg>';
      const ed = document.createElement('hvac-drawer-card-editor');
      const out = [];
      ed.addEventListener('config-changed', (e) => out.push(e.detail.config.custom_symbols[0].svg.length));
      document.body.appendChild(ed);
      ed.setConfig({ type: 'custom:hvac-drawer-card', custom_symbols: [{ id: 'big', svg }],
        symbols: [{ id: 's1', type: 'custom_big', x: 100, y: 100 }] });
      const sel = ed.shadowRoot.querySelector('select');
      sel.value = 'modern';
      sel.dispatchEvent(new Event('change'));
      ed.openStudio();
      ed._studio._done();
      return [svg.length].concat(out);
    }""")
    check(len(lengths) == 3 and lengths[0] > 5000 and lengths[1] == lengths[0] and lengths[2] == lengths[0],
          name + ": svg kept, got %s" % lengths)
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_studio_formatter_swap(browser, base):
    # The open studio follows a replaced formatter too (#83)
    name = "studio formatter swap"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1")
    texts = p.js("""async () => {
      const states = { 'sensor.t': { entity_id: 'sensor.t', state: '21.456', attributes: {} } };
      const hass = Object.assign({}, window.harness.hass, { states, formatEntityState: (s) => s.state });
      const ed = document.createElement('hvac-drawer-card-editor');
      document.body.appendChild(ed);
      ed.setConfig({ type: 'custom:hvac-drawer-card', labels: [{ id: 'l1', x: 100, y: 50, entity: 'sensor.t' }] });
      ed.hass = hass;
      ed.openStudio();
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const read = () => ed.shadowRoot.querySelector('.ed-scene .lbl[data-id="l1"] tspan').textContent;
      await frame();
      const out = [read()];
      ed.hass = Object.assign({}, hass, { formatEntityState: () => '21.5 C' });
      await frame();
      out.push(read());
      return out;
    }""")
    check(texts == ["21.456", "21.5 C"], name + ": label follows the formatter, got %s" % texts)
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_editor_touch(browser, base):
    # Touch (tablet): tap selects, one finger on empty space pans, multi-select toggle
    name = "editor touch"
    print(name)
    p = Page(browser, base, (768, 1024), has_touch=True, is_mobile=True)
    p.open("harness.html", fixture="hybrid", editor="1")
    ed_open(p)
    cx, cy = ed_node_center(p, "symbols", "k1")
    p.page.touchscreen.tap(cx, cy)
    check(p.js("%s.sel.map(r => r.id).join()" % STUDIO) == "k1", name + ": tap selects")
    for _ in range(4):
        p.page.locator('hvac-drawer-card-editor button[aria-label="Zoom in"]').click()
    sl = p.js("%s.view.scrollLeft" % STUDIO)
    ex, ey = ed_canvas_point(p, 600, 40)
    p.js("""([x, y]) => { const svg = %s.svg; const o = { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, composed: true, button: 0 };
        svg.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientX: x, clientY: y }, o)));
        svg.dispatchEvent(new PointerEvent('pointermove', Object.assign({ clientX: x - 120, clientY: y }, o)));
        svg.dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientX: x - 120, clientY: y }, o))); }""" % STUDIO, [ex, ey])
    check(p.js("%s.view.scrollLeft" % STUDIO) > sl, name + ": one-finger drag on empty space pans")
    check(p.js("%s.sel.length" % STUDIO) == 1, name + ": panning keeps the selection")
    p.page.locator('hvac-drawer-card-editor button[aria-label="Multi-select"]').click()
    p.page.locator('hvac-drawer-card-editor button[aria-label="Fit drawing"]').click()
    cx, cy = ed_node_center(p, "symbols", "k2")
    p.page.touchscreen.tap(cx, cy)
    check(p.js("%s.sel.length" % STUDIO) == 2, name + ": multi-select adds with a tap")
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_editor_review_fixes(browser, base):
    # Regression checks for docs/reviews/0.3.0-2026-12-05.md findings 1-3.
    name = "editor review fixes"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1")
    p.js("""() => { const c = JSON.parse(JSON.stringify(window.harness.config));
        c.symbols.push({ id: "ghost", type: "no_such_type", x: 10, y: 10 });
        window.harness.editor.setConfig(c); }""")
    ed_open(p)
    probs = lambda: p.js("%s.problems.map(e => e.code)" % STUDIO)
    check("unknown_type" in probs(), name + ": unknown_type listed on open")
    p.page.locator('hvac-drawer-card-editor .pal-item[data-type="pump"]').click()
    check("unknown_type" in probs(), name + ": unknown_type kept after an edit (finding 1)")
    p.page.keyboard.press("Control+z")
    check("unknown_type" in probs(), name + ": unknown_type kept after undo")
    # finding 2: alarm-list selectable on a symbol
    cx, cy = ed_node_center(p, "symbols", "k1")
    p.page.mouse.click(cx, cy)
    opts = p.page.locator('hvac-drawer-card-editor .st-props select[data-f="tap_action"] option').evaluate_all("o => o.map(x => x.value)")
    check("alarm-list" in opts, name + ": alarm-list offered on a symbol (finding 2)")
    # finding 3a: manual entity change re-renders the live preview
    p.js("%s.items.get('symbol:k1').node.setAttribute('data-test-mark', '1')" % STUDIO)
    p.js("window.harness.setState('input_boolean.kazan_kor1_kezi', 'on')")
    p.page.wait_for_timeout(100)
    check(p.js("!%s.items.get('symbol:k1').node.hasAttribute('data-test-mark')" % STUDIO), name + ": manual entity change redraws (finding 3a)")
    check(p.js("%s.items.get('symbol:k1').node.getAttribute('data-manual')" % STUDIO) == "1", name + ": manual mark shown live")
    # finding 3b: pointercancel during a palette drag removes the ghost and adds nothing
    n = ed_count(p, "symbols")
    item = p.page.locator('hvac-drawer-card-editor .pal-item[data-type="pump"]')
    item.scroll_into_view_if_needed()
    box = item.bounding_box()
    x, y = box["x"] + 10, box["y"] + 10
    p.page.mouse.move(x, y)
    p.page.mouse.down()
    p.page.mouse.move(x + 300, y, steps=4)
    check(p.page.locator("hvac-drawer-card-editor .pal-ghost").count() == 1, name + ": ghost shown while dragging")
    p.js("window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, clientX: 600, clientY: 300 }))")
    check(p.page.locator("hvac-drawer-card-editor .pal-ghost").count() == 0, name + ": pointercancel removes the ghost (finding 3b)")
    p.page.mouse.up()
    check(ed_count(p, "symbols") == n, name + ": cancelled drag adds nothing")
    # successful drag from the palette onto the canvas
    tx, ty = ed_canvas_point(p, 700, 560)
    p.page.mouse.move(x, y)
    p.page.mouse.down()
    p.page.mouse.move(tx, ty, steps=6)
    p.page.mouse.up()
    new = p.js("%s.doc.symbols[%s.doc.symbols.length - 1]" % (STUDIO, STUDIO))
    check(ed_count(p, "symbols") == n + 1 and new["type"] == "pump" and new["x"] == 700 and new["y"] == 560,
          name + ": drag from the palette drops on the snapped point: %s" % new)
    check(p.page.locator("hvac-drawer-card-editor .pal-ghost").count() == 0, name + ": ghost removed after drop")
    # issue #67: alarm_when { unavailable: false } warns in card and editor without blocking save
    p.js("""() => { const c = JSON.parse(JSON.stringify(window.harness.config));
        c.bells = [{ id: "b_warn", x: 60, y: 60, entities: ["sensor.puffer_felso_homerseklet"], alarm_when: { unavailable: false } }];
        window.harness.card.setConfig(c);
        window.harness.card.hass = window.harness.hass;
        window.harness.editor._studio.doc.bells = c.bells;
        window.harness.editor._studio._render(true); }""")
    card_err = p.js("(window.harness.card.shadowRoot.querySelector('.errors') || {}).textContent || ''")
    check("Warning:" in card_err and "bells[0].alarm_when" in card_err, name + ": card shows alarm_always_available warning: %r" % card_err)
    check(bell(p, "b_warn").get_attribute("data-status") == "active", name + ": alarm_when { unavailable: false } still evaluates as active")
    check("alarm_always_available" in probs(), name + ": editor studio problems includes alarm_always_available")
    ed_probs_txt = p.js("(document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelector('.probs') || {}).textContent || ''")
    check("Warning:" in ed_probs_txt and "bells[0].alarm_when" in ed_probs_txt, name + ": editor .probs renders warning: %r" % ed_probs_txt)
    p.clear_log()
    p.page.locator("hvac-drawer-card-editor dialog.studio .ed-btn.primary").click()
    check(any(e["type"] == "config-changed" for e in p.log()), name + ": warning does not block editor Done/save")
    ed_panel_err = p.js("(document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelector('.fld-err') || {}).textContent || ''")
    check(bool(ed_panel_err), name + ": editor summary panel shows problem count for warning")
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


CUSTOM_RECT = '<svg viewBox="0 0 40 30"><rect x="1" y="1" width="38" height="28" fill="active" stroke="ink" stroke-width="2"/></svg>'
CUSTOM_EVIL = ('<svg viewBox="0 0 40 30" onload="window.__pwned=1"><script>window.__pwned=2</script>'
               '<foreignObject><div onclick="window.__pwned=3">x</div></foreignObject><image href="http://evil.invalid/a.png"/>'
               '<rect width="10" height="10" onclick="window.__pwned=4" fill="url(http://evil.invalid/g)"/>'
               '<circle cx="20" cy="15" r="6" fill="#ff0000" style="background:url(http://evil.invalid/s)"/></svg>')


def test_custom_symbols(browser, base):
    name = "custom symbols"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid")
    res = p.js("""([rect, evil]) => {
      const mk = (cfg) => { const c = document.createElement('hvac-drawer-card'); document.body.appendChild(c);
        c.setConfig(cfg); c.hass = window.harness.hass; return c; };
      const a = mk({ custom_symbols: [{ id: 'dup', svg: rect }], symbols: [
        { id: 'c1', type: 'custom_dup', x: 50, y: 50, entity: 'switch.kazan_kor1_szivattyu' }, { id: 'u1', type: 'custom_missing', x: 90, y: 50 }] });
      const b = mk({ custom_symbols: [{ id: 'dup', svg: evil }], symbols: [{ id: 'c1', type: 'custom_dup', x: 50, y: 50 }] });
      const q = (c, sel) => c.shadowRoot.querySelectorAll(sel).length;
      const html = (c) => c.shadowRoot.querySelector('svg').outerHTML;
      return { aRect: q(a, '.sym[data-type="custom_dup"] .art rect'), aCircle: q(a, '.sym .art circle'),
        bRect: q(b, '.sym .art rect'), bCircle: q(b, '.sym .art circle'),
        aErr: (a.shadowRoot.querySelector('.errors') || {}).textContent || '',
        bErr: (b.shadowRoot.querySelector('.errors') || {}).textContent || '',
        bHtml: html(b), look: a.shadowRoot.querySelector('.sym[data-id="c1"]').getAttribute('data-look'),
        aSyms: q(a, '.sym'), pwned: window.__pwned || 0 }; }""", [CUSTOM_RECT, CUSTOM_EVIL])
    check(res["aRect"] == 1 and res["aCircle"] == 0, name + ": card A keeps its own drawing: %s" % res)
    check(res["bCircle"] == 1 and res["bRect"] == 1, name + ": card B has its own drawing (same id, no leak): %s" % res)
    check("custom_missing" in res["aErr"], name + ": unknown custom type reported")
    check(res["aSyms"] == 1, name + ": unknown type is not drawn")
    check("evil" not in res["bHtml"] and "script" not in res["bHtml"].lower() and "foreignObject" not in res["bHtml"]
          and "onclick" not in res["bHtml"] and "onload" not in res["bHtml"] and "<image" not in res["bHtml"]
          and "url(" not in res["bHtml"], name + ": hostile SVG is cleaned in the DOM")
    check("script" in res["bErr"] and "foreignObject" in res["bErr"], name + ": removed parts reported: %r" % res["bErr"])
    check(res["pwned"] == 0, name + ": no injected script ran")
    check(res["look"] in ("running", "stopped"), name + ": custom symbol follows the entity state (%s)" % res["look"])
    check(not [r for r in p.requests if "evil.invalid" in r], name + ": no request to external hosts")
    check(not p.errors, name + ": console errors %s" % p.errors)
    p.close()


def test_editor_tessera_export(browser, base):
    name = "editor tessera export"
    print(name)
    for width, theme, lang in [(1366, "light", "hu"), (390, "dark", "en")]:
        tag = "%s (%dpx %s %s)" % (name, width, theme, lang)
        p = Page(browser, base, (width, 860))
        p.open("harness.html", fixture="hybrid", theme=theme, editor="1", lang=lang)
        ed_open(p)
        io_label = "Import / export" if lang == "hu" else "Import / export"
        p.page.locator('hvac-drawer-card-editor button[aria-label="%s"]' % io_label).click()
        sel = p.page.locator('hvac-drawer-card-editor .io select[data-f="io.format"]')
        sel.select_option("tessera")
        ta = p.page.locator("hvac-drawer-card-editor .io textarea")
        val = ta.input_value()
        check(val.startswith("v3;r="), tag + ": compact schema starts with v3;r= (got %r)" % val[:30])
        lines = val.splitlines()
        check(1 <= len(lines) <= 16 and all(0 < len(x) <= 64 for x in lines),
              tag + ": schema shown as 1..16 chunks of <= 64 characters (%d)" % len(lines))
        check(ta.evaluate("el => el.readOnly") is True, tag + ": textarea is readOnly in tessera mode")
        panel = p.page.locator("hvac-drawer-card-editor .io-tessera")
        check(panel.is_visible(), tag + ": tessera info panel visible")
        budget_txt = panel.locator(".io-ts-budget").text_content()
        check("/ 1280 B" in budget_txt, tag + ": byte budget shown: %r" % budget_txt)
        slots = panel.locator(".io-ts-slot").all_text_contents()
        check(len(slots) >= 1 and slots[0] == "e1", tag + ": entity slots listed: %s" % slots[:4])
        # live preview (#27): SVG in the assumed tile size, size selector, tappable/omitted info
        prev = panel.locator(".io-ts-prev")
        check(prev.is_visible(), tag + ": preview visible")
        svg = prev.locator("svg")
        check(svg.get_attribute("viewBox") == "0 0 248 248", tag + ": 2x2 preview viewBox (%s)" % svg.get_attribute("viewBox"))
        check(prev.locator("polyline.pv-pipe").count() >= 1 and prev.locator("g.pv-symbol").count() >= 1,
              tag + ": preview draws pipes and symbols")
        prev.locator('select[data-f="io.tessera_preview_size"]').select_option("4x3")
        check(panel.locator(".io-ts-prev svg").get_attribute("viewBox") == "0 0 504 376", tag + ": 4x3 preview viewBox")
        panel.locator('.io-ts-prev select[data-f="io.tessera_preview_size"]').select_option("full")
        check(panel.locator(".io-ts-prev svg").get_attribute("viewBox") == "0 0 480 320", tag + ": full preview viewBox")
        check(panel.locator(".io-ts-prev svg").evaluate("el => el.getBoundingClientRect().width") > 50, tag + ": preview has size")
        stroke = panel.locator(".io-ts-prev polyline.pv-pipe").first.evaluate("el => getComputedStyle(el).stroke")
        check(stroke and stroke != "none", tag + ": preview pipe stroke themed (%s)" % stroke)
        # ghost layer of omitted elements (#27): toggle default on, dashed + cross mark, legend, themed
        ghosts = panel.locator(".io-ts-prev g.pv-ghosts")
        check(ghosts.count() == 1, tag + ": ghost layer shown by default")
        check(ghosts.locator(".pv-ghost").count() >= 1 and ghosts.locator(".pv-gx, .pv-gtxt").count() >= 1,
              tag + ": omitted elements drawn as ghosts with a cross mark")
        check(panel.locator(".io-ts-prev .io-ts-legend").count() == 1, tag + ": ghost legend shown")
        gd = ghosts.locator(".pv-ghost").first.evaluate("el => getComputedStyle(el).strokeDasharray")
        check(gd and gd != "none", tag + ": ghost outline dashed (%s)" % gd)
        tg = panel.locator('.io-ts-prev input[type=checkbox]')
        check(tg.is_checked(), tag + ": omitted toggle default on")
        tg.uncheck()
        check(panel.locator(".io-ts-prev g.pv-ghosts").count() == 0, tag + ": toggle off hides ghost layer")
        check(panel.locator(".io-ts-prev .io-ts-legend").count() == 0, tag + ": toggle off hides legend")
        panel.locator('.io-ts-prev input[type=checkbox]').check()
        check(panel.locator(".io-ts-prev g.pv-ghosts").count() == 1, tag + ": toggle on restores ghost layer")
        # Switching back to YAML hides tessera panel and unlocks textarea
        sel.select_option("yaml")
        check(not panel.is_visible(), tag + ": tessera panel hidden in yaml mode")
        check(ta.evaluate("el => el.readOnly") is False, tag + ": textarea writable in yaml mode")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        check(not [r for r in p.requests if not r.startswith(base)], tag + ": no external requests")
        p.close()

    # editor: import, palette, use, remove, undo
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1")
    ed_open(p)
    pal0 = p.page.locator("hvac-drawer-card-editor .pal-item").count()
    fi = p.page.locator("hvac-drawer-card-editor .pal-import input[type=file]")
    fi.set_input_files({"name": "Saját Kazán.svg", "mimeType": "image/svg+xml", "buffer": CUSTOM_EVIL.encode()})
    p.page.wait_for_selector('hvac-drawer-card-editor .pal-item[data-type="custom_sajat_kazan"]')
    doc = ed_doc(p)
    check(len(doc.get("custom_symbols", [])) == 1 and doc["custom_symbols"][0]["id"] == "sajat_kazan", name + ": editor stored the symbol: %s" % doc.get("custom_symbols"))
    stored_svg = doc["custom_symbols"][0]["svg"]
    check("script" not in stored_svg.lower() and "foreignObject" not in stored_svg and "onclick" not in stored_svg
          and "onload" not in stored_svg and "evil.invalid" not in stored_svg and "url(" not in stored_svg,
          name + ": stored SVG in config is already cleaned (H1): %r" % stored_svg)
    check(p.page.locator("hvac-drawer-card-editor .pal-item").count() == pal0 + 1, name + ": palette shows the new symbol")
    msg = p.page.locator("hvac-drawer-card-editor .pal-import .ed-muted").first.text_content()
    check("script" in msg, name + ": import message lists removed parts: %r" % msg)
    p.page.locator('hvac-drawer-card-editor .pal-item[data-type="custom_sajat_kazan"]').click()
    n = ed_count(p, "symbols")
    check(ed_doc(p)["symbols"][-1]["type"] == "custom_sajat_kazan", name + ": click adds the custom symbol")
    check(p.page.locator('hvac-drawer-card-editor .ed-scene g.symbols [data-type="custom_sajat_kazan"]').count() == 1, name + ": drawn on the editor canvas")
    p.page.locator('hvac-drawer-card-editor .pal-rm').click()
    check(len(p.dialogs) == 1 and len(ed_doc(p).get("custom_symbols", [])) == 1, name + ": removal blocked while in use")
    p.page.keyboard.press("Control+z")
    check(ed_count(p, "symbols") == n - 1, name + ": undo removes the placed symbol")
    p.page.locator('hvac-drawer-card-editor .pal-rm').click()
    check("custom_symbols" not in ed_doc(p) and p.page.locator('hvac-drawer-card-editor .pal-item[data-type="custom_sajat_kazan"]').count() == 0,
          name + ": unused custom symbol removed")
    p.page.keyboard.press("Control+z")
    check(len(ed_doc(p).get("custom_symbols", [])) == 1, name + ": undo restores the custom symbol")
    fi.set_input_files({"name": "bad.svg", "mimeType": "image/svg+xml", "buffer": b"<svg><g>"})
    p.page.wait_for_timeout(200)
    check(len(ed_doc(p).get("custom_symbols", [])) == 1, name + ": malformed SVG is refused")
    check(p.js("window.__pwned || 0") == 0, name + ": no injected script ran in the editor")
    check(not [r for r in p.requests if "evil.invalid" in r], name + ": editor made no external request")
    check(not p.errors, name + ": editor console errors %s" % p.errors)
    p.close()


def test_editor_help(browser, base):
    guide_url = "https://github.com/nomadbeni/ha-hvac-drawer/blob/main/docs/GUIDE.md"
    for vw, vh in [(390, 800), (1366, 900)]:
        for theme in THEMES:
            lang = "hu" if theme == "light" else "en"
            name = "editor help %dpx %s %s" % (vw, theme, lang)
            print(name)
            p = Page(browser, base, (vw, vh))
            p.open("harness.html", fixture="hybrid", theme=theme, editor="1", lang=lang)
            n_req = len(p.requests)
            ed_open(p)
            btn = p.page.locator('hvac-drawer-card-editor button[data-act="help"]')
            check(btn.count() == 1, name + ": help button present")
            lbl = btn.get_attribute("aria-label") or ""
            check(("Súgó" if lang == "hu" else "Help") in lbl, name + ": help button aria-label: %r" % lbl)
            check(btn.get_attribute("aria-expanded") == "false", name + ": aria-expanded starts false")
            check(btn.get_attribute("aria-controls") == "ed-help-panel", name + ": aria-controls")
            # Click opens help
            btn.click()
            panel = p.page.locator("hvac-drawer-card-editor #ed-help-panel.help")
            check(panel.count() == 1 and panel.is_visible(), name + ": help panel opens on click")
            check(btn.get_attribute("aria-expanded") == "true", name + ": aria-expanded true when open")
            check(p.js("window.harness.editor.shadowRoot.activeElement && window.harness.editor.shadowRoot.activeElement.getAttribute('data-act') === 'help_close'"),
                  name + ": focus moves to close button")
            # Content checks: shortcuts, external link
            check(panel.locator("kbd").count() >= 10, name + ": shortcuts with kbd tags")
            link = panel.locator("a.help-link")
            check(link.count() == 1, name + ": guide link present")
            check(link.get_attribute("href") == guide_url, name + ": guide link href")
            check(link.get_attribute("target") == "_blank", name + ": guide link target=_blank")
            check(link.get_attribute("rel") == "noopener noreferrer", name + ": guide link rel")
            check(panel.locator(".ed-ai").count() == 0, name + ": no AI notice in the help panel")
            # No horizontal overflow in document or help panel
            check(not p.js("document.documentElement.scrollWidth > window.innerWidth"), name + ": no document horizontal overflow")
            check(not p.js("(() => { const h = window.harness.editor.shadowRoot.querySelector('#ed-help-panel'); return h.scrollWidth > h.clientWidth + 1; })()"),
                  name + ": no help panel horizontal overflow")
            # Canvas shortcuts blocked while help is open
            p.page.keyboard.press("p")
            check(p.js("%s.tool === 'select'" % STUDIO), name + ": canvas shortcut blocked while help open")
            # Close via close button restores focus to ? button
            panel.locator('button[data-act="help_close"]').click()
            check(panel.count() == 0, name + ": close button closes help")
            check(btn.get_attribute("aria-expanded") == "false", name + ": aria-expanded false after close")
            check(p.js("window.harness.editor.shadowRoot.activeElement && window.harness.editor.shadowRoot.activeElement.getAttribute('data-act') === 'help'"),
                  name + ": focus restored to help button")
            # Keyboard on ? button: Enter opens, Escape closes
            p.page.keyboard.press("Enter")
            check(panel.count() == 1, name + ": Enter on help button opens help")
            p.page.keyboard.press("Escape")
            check(panel.count() == 0, name + ": Escape closes help")
            check(p.js("window.harness.editor.shadowRoot.activeElement && window.harness.editor.shadowRoot.activeElement.getAttribute('data-act') === 'help'"),
                  name + ": Escape restores focus to help button")
            # Space on ? button opens, F1 closes, ? opens and closes
            p.page.keyboard.press(" ")
            check(panel.count() == 1, name + ": Space on help button opens help")
            p.page.keyboard.press("F1")
            check(panel.count() == 0, name + ": F1 closes help")
            p.page.keyboard.press("?")
            check(panel.count() == 1, name + ": ? opens help")
            p.page.keyboard.press("?")
            check(panel.count() == 0, name + ": ? closes help")
            # Interaction with io overlay
            p.page.keyboard.press("F1")
            check(panel.count() == 1, name + ": F1 opens help")
            p.page.locator('hvac-drawer-card-editor .st-bar button[aria-label="%s"]' % ("Import / export")).click()
            check(panel.count() == 0 and p.page.locator("hvac-drawer-card-editor .io").count() == 1, name + ": opening io closes help")
            btn.click()
            check(panel.count() == 1 and p.page.locator("hvac-drawer-card-editor .io").count() == 0, name + ": opening help closes io")
            p.page.keyboard.press("Escape")
            check(len(p.requests) == n_req, name + ": no network requests")
            check(not p.errors, name + ": console errors: %s" % p.errors)
            p.close()

    # Field-level help checks across canvas, symbol, pipe, label, bell
    name = "editor field-level help"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1", lang="en")
    ed_open(p)

    def check_fhelp(data_f, desc):
        ok = p.js("""(f) => {
          const r = window.harness.editor.shadowRoot;
          const ctl = r.querySelector('.st-props [data-f="' + f + '"]');
          if (!ctl) return false;
          const id = ctl.getAttribute('aria-describedby');
          if (!id) return false;
          const h = r.getElementById(id);
          return !!h && h.classList.contains('fld-help') && h.textContent.trim().length > 0;
        }""", data_f)
        check(ok, "%s: %s (%s) has .fld-help linked via aria-describedby" % (name, desc, data_f))

    # Canvas / options (nothing selected)
    for f in ("canvas.grid", "options.animations", "options.alarm_summary"):
        check_fhelp(f, "canvas")
    # Symbol (mix has position support)
    p.js("%s.select([{kind: 'symbol', id: 'mix'}], false)" % STUDIO)
    for f in ("entity", "attribute", "alarm", "manual", "position", "tap_action", "rule_add"):
        check_fhelp(f, "symbol")
    # Pipe
    p.js("%s.select([{kind: 'pipe', id: %s.doc.pipes[0].id}], false)" % (STUDIO, STUDIO))
    for f in ("medium", "flow"):
        check_fhelp(f, "pipe")
    # Label
    p.js("%s.select([{kind: 'label', id: %s.doc.labels[0].id}], false)" % (STUDIO, STUDIO))
    for f in ("entity", "attribute", "precision", "suffix"):
        check_fhelp(f, "label")
    # Bell (add one via model)
    p.js("(() => { const st = %s; const ref = st._apply(() => {}); const b = { id: 'b_test', x: 50, y: 50, entities: ['binary_sensor.kazan_hiba'] }; st.doc.bells = [b]; st.select([{kind: 'bell', id: 'b_test'}], false); })()" % STUDIO)
    for f in ("entities", "alarm_unavailable"):
        check_fhelp(f, "bell")
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_performance_stress(browser, base):
    name = "performance 142 elements (768px, 4x CPU throttle)"
    print(name)
    p = Page(browser, base, (768, 1024))
    p.open("harness.html", fixture="stress", theme="light", lang="hu")
    cdp = p.ctx.new_cdp_session(p.page)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    try:
        # Verify all 142 elements rendered
        counts = p.js("""() => ({
          pipes: document.querySelector('hvac-drawer-card').shadowRoot.querySelectorAll('.pipe').length,
          symbols: document.querySelector('hvac-drawer-card').shadowRoot.querySelectorAll('.sym').length,
          labels: document.querySelector('hvac-drawer-card').shadowRoot.querySelectorAll('.lbl').length,
          texts: document.querySelector('hvac-drawer-card').shadowRoot.querySelectorAll('.txt').length,
          bells: document.querySelector('hvac-drawer-card').shadowRoot.querySelectorAll('.bell').length
        })""")
        total = sum(counts.values())
        check(total == 142, name + ": total elements == 142, got %d (%s)" % (total, counts))
        overflow = p.js("document.documentElement.scrollWidth > window.innerWidth")
        check(not overflow, name + ": horizontal overflow")

        # Measure fresh initial render of 142 elements under 4x CPU throttle
        init_ms = p.js("""() => {
          const H = window.harness;
          const host = document.getElementById('host');
          const t0 = performance.now();
          const card = document.createElement('hvac-drawer-card');
          host.replaceChildren(card);
          card.setConfig(H.config);
          card.hass = H.hass;
          // Force layout/style flush to measure real render cost
          card.getBoundingClientRect();
          const dt = performance.now() - t0;
          H.card = card;
          return dt;
        }""")

        # 30 unrelated entity updates: must trigger 0 full and 0 partial updates
        unrelated = p.js("""() => {
          const H = window.harness;
          const times = [];
          for (let i = 0; i < 30; i++) {
            const t0 = performance.now();
            H.setState('sensor.unrelated_' + i, String(100 + i));
            times.push(performance.now() - t0);
          }
          const s = H.card._stats;
          return { full: s.full, partial: s.partial, mean: times.reduce((a, b) => a + b, 0) / times.length };
        }""")
        check(unrelated["full"] == 1, name + ": unrelated updates caused no full render (%d)" % unrelated["full"])
        check(unrelated["partial"] == 0, name + ": unrelated updates caused 0 partial renders (%d)" % unrelated["partial"])

        # 60 simulated 1s ticks, each mutating 5 tracked entities (and an alarm every 10th tick)
        req_before = len(p.requests)
        ticks = p.js("""() => {
          const H = window.harness;
          const times = [];
          let maxUpdated = 0;
          for (let tick = 0; tick < 60; tick++) {
            const states = Object.assign({}, H.hass.states);
            const now = '2026-01-01T00:01:' + String(tick).padStart(2, '0') + 'Z';
            const l1 = 'sensor.stress_homerseklet_' + (tick % 36);
            const l2 = 'sensor.stress_homerseklet_' + ((tick + 18) % 36);
            const sw = 'switch.stress_eszkoz_' + ((tick * 3) % 50);
            const fl = 'binary_sensor.stress_aramlas_' + (tick % 12);
            const vl = 'valve.stress_szelep_' + ((tick % 15) * 3 + 1);
            states[l1] = Object.assign({}, states[l1], { state: (25 + (tick % 35) + 0.3).toFixed(1), last_changed: now });
            states[l2] = Object.assign({}, states[l2], { state: (40 + (tick % 20) + 0.7).toFixed(1), last_changed: now });
            if (states[sw]) states[sw] = Object.assign({}, states[sw], { state: states[sw].state === 'on' ? 'off' : 'on', last_changed: now });
            states[fl] = Object.assign({}, states[fl], { state: states[fl].state === 'on' ? 'off' : 'on', last_changed: now });
            if (states[vl]) states[vl] = Object.assign({}, states[vl], {
              state: tick % 2 ? 'open' : 'closed',
              attributes: Object.assign({}, states[vl].attributes, { current_position: (tick * 13) % 101 }),
              last_changed: now
            });
            if (tick % 10 === 0) {
              const al = 'binary_sensor.stress_riasztas_' + ((tick / 10) % 6);
              states[al] = Object.assign({}, states[al], { state: states[al].state === 'on' ? 'off' : 'on', last_changed: now });
            }
            H.hass = Object.assign({}, H.hass, { states: states });
            const t0 = performance.now();
            H.card.hass = H.hass;
            times.push(performance.now() - t0);
            if (H.card._stats.lastUpdated.length > maxUpdated) maxUpdated = H.card._stats.lastUpdated.length;
          }
          times.sort((a, b) => a - b);
          const mean = times.reduce((a, b) => a + b, 0) / times.length;
          const p95 = times[Math.min(times.length - 1, Math.floor(times.length * 0.95))];
          const max = times[times.length - 1];
          const s = H.card._stats;
          return { full: s.full, partial: s.partial, maxUpdated, mean, p95, max };
        }""")
        print("  perf (4x throttle, 142 el): init=%.1fms, unrelated_mean=%.3fms, tick_mean=%.2fms, p95=%.2fms, max=%.2fms, max_updated=%d" % (
            init_ms, unrelated["mean"], ticks["mean"], ticks["p95"], ticks["max"], ticks["maxUpdated"]
        ))
        check(ticks["full"] == 1, name + ": 60 ticks caused 0 extra full renders (%d)" % ticks["full"])
        check(ticks["partial"] == 60, name + ": 60 ticks caused 60 partial renders (%d)" % ticks["partial"])
        check(ticks["maxUpdated"] <= 8, name + ": diff only touched changed elements (max %d <= 8)" % ticks["maxUpdated"])
        check(init_ms < 500.0, name + ": initial 142-element render < 500ms under 4x throttle (got %.1fms)" % init_ms)
        check(ticks["mean"] < 16.0, name + ": mean 1s tick < 16ms frame budget under 4x throttle (got %.2fms)" % ticks["mean"])
        check(ticks["p95"] < 32.0, name + ": p95 1s tick < 32ms under 4x throttle (got %.2fms)" % ticks["p95"])
        check(len(p.requests) == req_before, name + ": 0 network requests during ticks")
        check(not p.errors, name + ": console errors: %s" % p.errors)
    finally:
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
        p.close()


def test_accessibility(browser, base):
    name = "accessibility audit (card, alarms, editor)"
    print(name)
    # 1. Card + alarms fixture
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="alarms", theme="light", lang="hu")
    a11y_card = p.js("""() => {
      const r = window.harness.card.shadowRoot;
      const title = r.querySelector('.title');
      const pipes = r.querySelector('g.pipes');
      const btns = Array.from(r.querySelectorAll('svg [role="button"]'));
      const badBtns = btns.filter((el) => el.getAttribute('tabindex') !== '0' || !(el.getAttribute('aria-label') || '').trim());
      const symArtHidden = Array.from(r.querySelectorAll('.sym .art, .sym .ovl, .bell .bell-art')).every((el) => el.getAttribute('aria-hidden') === 'true');
      const sum = r.querySelector('.sum-bell');
      const sumCountHidden = sum && sum.querySelector('.sum-count') && sum.querySelector('.sum-count').getAttribute('aria-hidden') === 'true';
      return {
        titleRole: title ? title.getAttribute('role') : null,
        titleLevel: title ? title.getAttribute('aria-level') : null,
        pipesHidden: pipes ? pipes.getAttribute('aria-hidden') : null,
        btnCount: btns.length,
        badBtns: badBtns.length,
        symArtHidden,
        sumControls: sum ? sum.getAttribute('aria-controls') : null,
        sumExpandedInit: sum ? sum.getAttribute('aria-expanded') : null,
        sumCountHidden: !!sumCountHidden,
        panelId: r.querySelector('#hd-alarm-list') ? 'hd-alarm-list' : null,
      };
    }""")
    check(a11y_card["titleRole"] == "heading" and a11y_card["titleLevel"] == "2", name + ": card title has heading role level 2")
    check(a11y_card["pipesHidden"] == "true", name + ": pipes layer aria-hidden=true")
    check(a11y_card["btnCount"] >= 4 and a11y_card["badBtns"] == 0, name + ": all interactive SVG buttons have tabindex=0 & aria-label")
    check(a11y_card["symArtHidden"], name + ": decorative symbol/bell sublayers have aria-hidden=true")
    check(a11y_card["sumControls"] == "hd-alarm-list" and a11y_card["panelId"] == "hd-alarm-list", name + ": summary bell aria-controls matches alarm panel id")
    check(a11y_card["sumExpandedInit"] == "false" and a11y_card["sumCountHidden"], name + ": summary bell aria-expanded=false and count aria-hidden=true")

    # Open alarm list via summary bell -> aria-expanded=true, Escape -> aria-expanded=false & focus returns
    p.page.locator("hvac-drawer-card .sum-bell").click()
    check(p.js("window.harness.card.shadowRoot.querySelector('.sum-bell').getAttribute('aria-expanded')") == "true", name + ": summary bell aria-expanded=true when open")
    p.page.keyboard.press("Escape")
    check(p.js("window.harness.card.shadowRoot.querySelector('.sum-bell').getAttribute('aria-expanded')") == "false", name + ": summary bell aria-expanded=false after Escape")
    check(p.js("window.harness.card.shadowRoot.activeElement === window.harness.card.shadowRoot.querySelector('.sum-bell')"), name + ": focus returns to summary bell after Escape")
    check(not p.errors, name + ": card console errors: %s" % p.errors)
    p.close()

    # 2. Editor studio accessibility
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", theme="dark", lang="en", editor="1")
    ed_open(p)
    a11y_ed = p.js("""() => {
      const r = window.harness.editor.shadowRoot;
      const bar = r.querySelector('.st-bar');
      const view = r.querySelector('.st-view');
      const status = r.querySelector('.status');
      const icos = Array.from(r.querySelectorAll('.st-bar .ed-ico'));
      const missingLabel = icos.filter((b) => !(b.getAttribute('aria-label') || '').trim()).length;
      const ioBtn = window.harness.editor._studio.b.io;
      return {
        barRole: bar ? bar.getAttribute('role') : null,
        barLabel: bar ? !!(bar.getAttribute('aria-label') || '').trim() : false,
        viewRole: view ? view.getAttribute('role') : null,
        viewLabel: view ? !!(view.getAttribute('aria-label') || '').trim() : false,
        statusLive: status ? status.getAttribute('aria-live') : null,
        icoCount: icos.length,
        missingLabel,
        ioExpandedInit: ioBtn ? ioBtn.getAttribute('aria-expanded') : null,
        ioControls: ioBtn ? ioBtn.getAttribute('aria-controls') : null,
      };
    }""")
    check(a11y_ed["barRole"] == "toolbar" and a11y_ed["barLabel"], name + ": editor toolbar role and aria-label")
    check(a11y_ed["viewRole"] == "region" and a11y_ed["viewLabel"], name + ": editor canvas view role=region and aria-label")
    check(a11y_ed["statusLive"] == "polite", name + ": editor status aria-live=polite")
    check(a11y_ed["icoCount"] >= 15 and a11y_ed["missingLabel"] == 0, name + ": every editor icon button has aria-label")
    check(a11y_ed["ioExpandedInit"] == "false" and a11y_ed["ioControls"] == "ed-io-panel", name + ": editor IO button aria-expanded and aria-controls")
    # Toggle IO panel and verify aria-expanded
    p.js("window.harness.editor._studio._openIo()")
    check(p.js("window.harness.editor._studio.b.io.getAttribute('aria-expanded')") == "true", name + ": IO button aria-expanded=true when open")
    p.js("window.harness.editor._studio._closeIo()")
    check(p.js("window.harness.editor._studio.b.io.getAttribute('aria-expanded')") == "false", name + ": IO button aria-expanded=false when closed")
    check(not p.errors, name + ": editor console errors: %s" % p.errors)
    p.close()

    # 3. Fallback modal dialog (no HTMLDialogElement.showModal): focus trap & focus restore
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", theme="light", lang="hu", editor="1")
    p.js("""() => {
      const orig = HTMLDialogElement.prototype.showModal;
      window.__origShowModal = orig;
      HTMLDialogElement.prototype.showModal = undefined;
      const ext = document.createElement('button');
      ext.id = 'ext-opener';
      ext.textContent = 'External opener';
      ext.addEventListener('click', () => window.harness.editor.openStudio());
      document.body.appendChild(ext);
    }""")
    # Open via external button so we can test both focus trap and exact opener restoration
    p.page.locator("#ext-opener").focus()
    p.page.locator("#ext-opener").click()
    fb = p.js("""() => {
      const st = window.harness.editor._studio;
      const sh = st && st.shell;
      return {
        isFallback: !!(sh && sh.tagName === 'DIV' && sh.classList.contains('studio-fallback')),
        role: sh ? sh.getAttribute('role') : null,
        modal: sh ? sh.getAttribute('aria-modal') : null,
        focusInside: !!(sh && sh.contains(st._activeEl())),
      };
    }""")
    check(fb["isFallback"] and fb["role"] == "dialog" and fb["modal"] == "true", name + ": fallback dialog rendered with role=dialog aria-modal=true")
    check(fb["focusInside"], name + ": fallback dialog moves initial focus inside")
    # Focus last focusable -> Tab must wrap to first focusable inside fallback dialog
    p.js("""() => {
      const st = window.harness.editor._studio;
      const list = st._focusables();
      list[list.length - 1].focus();
    }""")
    p.page.keyboard.press("Tab")
    check(p.js("(() => { const st = window.harness.editor._studio; const list = st._focusables(); return st._activeEl() === list[0]; })()"),
          name + ": fallback dialog Tab wraps from last to first focusable")
    # Shift+Tab from first -> must wrap to last focusable inside fallback dialog
    p.page.keyboard.press("Shift+Tab")
    check(p.js("(() => { const st = window.harness.editor._studio; const list = st._focusables(); return st._activeEl() === list[list.length - 1]; })()"),
          name + ": fallback dialog Shift+Tab wraps from first to last focusable")
    # External focus attempt while open -> pulled back inside fallback dialog
    p.js("document.getElementById('ext-opener').focus()")
    check(p.js("(() => { const st = window.harness.editor._studio; return st.shell.contains(st._activeEl()); })()"),
          name + ": fallback dialog guards against focus escaping outside")
    # Close fallback dialog -> focus returns to external opener
    p.js("window.harness.editor._studio.close()")
    check(p.js("document.activeElement === document.getElementById('ext-opener')"),
          name + ": fallback dialog restores focus to external opener on close")
    # Open via editor's own button and close -> focus returns to .open-studio
    p.page.locator("hvac-drawer-card-editor .open-studio").click()
    check(p.js("!!(window.harness.editor._studio && !window.harness.editor._studio._native)"),
          name + ": fallback dialog opens from editor button")
    p.js("window.harness.editor._studio.close()")
    check(p.js("window.harness.editor.shadowRoot.activeElement === window.harness.editor.shadowRoot.querySelector('.open-studio')"),
          name + ": fallback dialog restores focus to editor button on close")
    check(not p.errors, name + ": fallback dialog console errors: %s" % p.errors)
    p.close()


def test_symbol_style(browser, base):
    # 1. Gallery in modern style: light and dark, all 92 symbols render without errors and pump spins.
    for theme in THEMES:
        name = "gallery-modern-" + theme
        p = Page(browser, base, (1366, 900))
        p.open("gallery.html", theme=theme, style="modern")
        p.page.wait_for_function("window.galleryReady === true", timeout=15000)
        info = p.page.evaluate(
            """() => {
            const cards = Array.from(document.querySelectorAll('hvac-drawer-card'));
            const syms = cards.reduce((a, c) => a + c.shadowRoot.querySelectorAll('.sym').length, 0);
            const pumpCard = cards.find((c) => c.shadowRoot.querySelector('[data-type="pump"]'));
            const pumpSpin = pumpCard ? !!pumpCard.shadowRoot.querySelector('[data-type="pump"] .hd-spin') : false;
            return { count: cards.length, syms, pumpSpin,
              overflow: document.documentElement.scrollWidth > window.innerWidth };
        }"""
        )
        check(info["count"] == 92, name + ": renders all 92 symbols")
        check(info["syms"] == 920, name + ": renders all 920 symbol states, got %d" % info["syms"])
        check(info["pumpSpin"], name + ": modern pump includes spinning impeller (.hd-spin)")
        check(not info["overflow"], name + ": no horizontal overflow")
        check(not p.errors, name + ": no console/page errors: %s" % (p.errors,))
        ext = [u for u in p.requests if not u.startswith(base)]
        check(not ext, name + ": no external requests: %s" % (ext,))
        if UPDATE:
            out = os.path.join(ROOT, "docs", "img", "symbols", "gallery-modern-%s.png" % theme)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            p.page.screenshot(path=out, full_page=True)
            _opt_png(out)
            print("  wrote " + os.path.relpath(out, ROOT))
        p.close()

    # 1b. Gallery in illustrated style: light and dark, phone and desktop width.
    for theme in THEMES:
        for vp in ((390, 844), (1366, 900)):
            name = "gallery-illustrated-%s-%d" % (theme, vp[0])
            p = Page(browser, base, vp)
            p.open("gallery.html", theme=theme, style="illustrated")
            p.page.wait_for_function("window.galleryReady === true", timeout=15000)
            info = p.page.evaluate(
                """() => {
                const cards = Array.from(document.querySelectorAll('hvac-drawer-card'));
                let illustrated = 0, syms = 0;
                for (const c of cards) {
                  for (const s of c.shadowRoot.querySelectorAll('.sym')) {
                    syms++;
                    if (s.innerHTML.indexOf('--hd-i-') >= 0) illustrated++;
                  }
                }
                const hp = cards.find((c) => c.shadowRoot.querySelector('[data-type="heat_pump_monoblock"]'));
                const fanSpin = hp ? !!hp.shadowRoot.querySelector('[data-type="heat_pump_monoblock"] .hd-spin') : false;
                return { count: cards.length, syms, illustrated, fanSpin,
                  overflow: document.documentElement.scrollWidth > window.innerWidth };
            }"""
            )
            check(info["count"] == 92, name + ": renders all 92 symbols")
            check(info["syms"] == 920 and info["illustrated"] == info["syms"], name + ": every symbol uses the illustrated drawing (%d/%d)" % (info["illustrated"], info["syms"]))
            check(info["fanSpin"], name + ": heat pump fans spin (.hd-spin)")
            check(not info["overflow"], name + ": no horizontal overflow")
            check(not p.errors, name + ": no console/page errors: %s" % (p.errors,))
            ext = [u for u in p.requests if not u.startswith(base)]
            check(not ext, name + ": no external requests: %s" % (ext,))
            if UPDATE and vp[0] == 1366:
                out = os.path.join(ROOT, "docs", "img", "symbols", "gallery-illustrated-%s.png" % theme)
                p.page.screenshot(path=out, full_page=True)
                _opt_png(out)
                print("  wrote " + os.path.relpath(out, ROOT))
            p.close()

    # 2. Editor quick panel + studio style switcher updates card and palette live.
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", theme="light", editor="1", lang="hu")
    quick_sel = p.page.evaluate(
        """() => {
        const ed = document.querySelector('hvac-drawer-card-editor');
        const s = ed.shadowRoot.querySelector('select[data-f="options.symbol_style"]');
        if (!s) return null;
        s.value = 'modern';
        s.dispatchEvent(new Event('change', { bubbles: true }));
        return { val: s.value };
    }"""
    )
    check(quick_sel is not None and quick_sel["val"] == "modern", "editor panel has symbol_style select")
    ed_open(p)
    st_info = p.page.evaluate(
        """() => {
        const ed = document.querySelector('hvac-drawer-card-editor');
        const sel = ed.shadowRoot.querySelector('.st-props select[data-f="options.symbol_style"]');
        const palPumpModern = !!ed.shadowRoot.querySelector('.pal-item[data-type="pump"] .hd-spin');
        const canvasPumpModern = !!ed.shadowRoot.querySelector('.ed-scene [data-type="pump"] .hd-spin');
        const hasIllustrated = !!(sel && Array.from(sel.options).some((o) => o.value === 'illustrated'));
        let palPumpIll = false, canvasPumpIll = false;
        if (sel && hasIllustrated) {
          sel.value = 'illustrated';
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          const s2 = ed.shadowRoot.querySelector('.st-props select[data-f="options.symbol_style"]') || sel;
          const pal = ed.shadowRoot.querySelector('.pal-item[data-type="pump"]');
          const cv = ed.shadowRoot.querySelector('.ed-scene [data-type="pump"]');
          palPumpIll = !!pal && pal.innerHTML.indexOf('--hd-i-') >= 0;
          canvasPumpIll = !!cv && cv.innerHTML.indexOf('--hd-i-') >= 0;
          s2.value = 'flat';
          s2.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (sel) {
          sel.value = 'flat';
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const palPumpFlat = !ed.shadowRoot.querySelector('.pal-item[data-type="pump"] .hd-spin');
        const canvasPumpFlat = !ed.shadowRoot.querySelector('.ed-scene [data-type="pump"] .hd-spin');
        return { hasSel: !!sel, palPumpModern, canvasPumpModern, palPumpFlat, canvasPumpFlat, hasIllustrated, palPumpIll, canvasPumpIll };
    }"""
    )
    check(st_info["hasSel"], "studio card props has options.symbol_style select")
    check(st_info["palPumpModern"] and st_info["canvasPumpModern"], "studio palette and canvas render modern style")
    check(st_info["hasIllustrated"], "studio style select offers illustrated")
    check(st_info["palPumpIll"] and st_info["canvasPumpIll"], "studio palette and canvas render illustrated style")
    check(st_info["palPumpFlat"] and st_info["canvasPumpFlat"], "switching back to flat updates palette and canvas")
    check(not p.errors, "editor-symbol-style: no console/page errors: %s" % (p.errors,))
    ext = [u for u in p.requests if not u.startswith(base)]
    check(not ext, "editor-symbol-style: no external requests: %s" % (ext,))
    p.close()


def screenshots(browser, base):
    for theme in THEMES:
        p = Page(browser, base, (1200, 900))
        p.open("harness.html", fixture="hybrid", theme=theme)
        out = os.path.join(ROOT, "docs", "img", "example-hybrid-%s.png" % theme)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        p.page.locator("hvac-drawer-card").screenshot(path=out)
        print("wrote " + os.path.relpath(out, ROOT))
        p.close()
    for theme in THEMES:
        p = Page(browser, base, (1366, 800))
        p.open("harness.html", fixture="hybrid", theme=theme, editor="1", lang="hu")
        ed_open(p)
        cx, cy = ed_node_center(p, "symbols", "k1")
        p.page.mouse.click(cx, cy)
        out = os.path.join(ROOT, "docs", "img", "editor-%s.png" % theme)
        p.page.screenshot(path=out)
        print("wrote " + os.path.relpath(out, ROOT))
        p.close()


MODE_TILE_SETUP = """(style) => {
  const E = 'sensor.szivattyu_uzemmod_';
  const vals = ['0', '1', '2', '3', '4', '99', 'unavailable'];
  const names = ['Kézi ki', 'Kézi be', 'Automata', 'Késleltetett', 'Védett', 'Ismeretlen', 'Nem elérhető'];
  const card = window.harness.card;
  const states = Object.assign({}, window.harness.hass.states);
  vals.forEach((v, i) => { states[E + i] = { entity_id: E + i, state: v, attributes: {}, last_changed: '2026-01-01T00:00:00Z' }; });
  card.setConfig({ type: 'custom:hvac-drawer-card', schema: 1, options: { symbol_style: style, animations: false },
    canvas: { width: 700, height: 100 },
    symbols: vals.map((v, i) => ({ id: 'm' + i, type: 'mode_tile', x: 50 + i * 100, y: 40, scale: 1.4, name: 'Szivattyú', entity: E + i,
      modes: { manual_off: '0', manual_on: '1', auto: '2', delayed: '3', protected: '4' } })),
    texts: names.map((n, i) => ({ id: 't' + i, x: 50 + i * 100, y: 90, size: 13, anchor: 'middle', text: n })) });
  card.hass = Object.assign({}, window.harness.hass, { states });
}"""


# Contrast of the white glyph with the face, for every mode and every look.
MODE_TILE_CONTRAST = """() => {
  const rgb = (s) => s.match(/[0-9.]+/g).slice(0, 3).map(Number);
  const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const low = [];
  for (const s of window.harness.card.shadowRoot.querySelectorAll('.sym')) {
    const old = s.getAttribute('data-look');
    const shade = s.querySelector('.mg-shade');
    for (const look of ['none', 'running', 'stopped', 'fault', 'warning', 'manual', 'unavailable', 'open', 'closed', 'heating', 'cooling', 'defrost', 'idle', 'off']) {
      s.setAttribute('data-look', look);
      let c = rgb(getComputedStyle(shade.previousElementSibling).fill);
      const st = getComputedStyle(shade);
      if (st.display !== 'none') c = c.map((v) => v * (1 - Number(st.fillOpacity)));
      const k = 1.05 / (lum(c) + 0.05);
      if (k < 3) low.push([s.getAttribute('data-mode'), look, Math.round(k * 100) / 100]);
    }
    s.setAttribute('data-look', old);
  }
  return low;
}"""


def test_mode_tile(browser, base):
    glyphs = ["manual_off", "manual_on", "auto", "delayed", "protected", "unknown", "none"]
    for theme in THEMES:
        for vp in ((390, 800), (1366, 900)):
            for style in ("flat", "modern", "illustrated"):
                name = "mode tile %s %s %d" % (theme, style, vp[0])
                print(name)
                p = Page(browser, base, vp)
                p.open("harness.html", fixture="hybrid", theme=theme, lang="hu")
                p.js(MODE_TILE_SETUP, style)
                got = p.js("""() => [...window.harness.card.shadowRoot.querySelectorAll('.sym')].map((s) => ({
                  shown: [...s.querySelectorAll('.art g[class^="mg-"]')].filter((g) => getComputedStyle(g).display !== 'none').map((g) => g.getAttribute('class').slice(3)),
                  aria: s.getAttribute('aria-label') }))""")
                check([g["shown"] for g in got] == [[g] for g in glyphs], name + ": one glyph per mode: %s" % got)
                check(got[0]["aria"] == "Szivattyú: kézi ki" and "ismeretlen üzemmód" in got[5]["aria"], name + ": aria-label %s" % got)
                check(not p.js("document.documentElement.scrollWidth > window.innerWidth"), name + ": horizontal overflow")
                check(not p.errors, name + ": errors %s" % p.errors)
                low = p.js(MODE_TILE_CONTRAST)
                check(not low, name + ": glyph contrast below 3:1: %s" % low)
                if UPDATE and vp[0] == 1366:
                    out = os.path.join(ROOT, "docs", "img", "mode-tile-%s-%s.png" % (style, theme))
                    p.page.locator("#host").screenshot(path=out)
                    _opt_png(out)
                p.close()

    name = "mode tile editor"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", editor="1", lang="hu")
    ed_open(p)
    p.page.locator("hvac-drawer-card-editor .pal-search").fill("jelkocka")
    p.page.locator('hvac-drawer-card-editor .pal-item[data-type="mode_tile"]').click()
    fld = lambda m: p.page.locator('hvac-drawer-card-editor [data-f="modes.%s"]' % m)
    check(fld("auto").input_value() == "auto", name + ": default mapping is shown")
    fld("auto").fill("2, 3")
    fld("auto").dispatch_event("change")
    fld("protected").fill("")
    fld("protected").dispatch_event("change")
    modes = ed_doc(p)["symbols"][-1].get("modes")
    check(modes == {"manual_off": "manual_off", "manual_on": "manual_on", "auto": ["2", "3"], "delayed": "delayed"}, name + ": edited mapping %s" % modes)
    has = lambda k: p.page.locator('hvac-drawer-card-editor [data-f="%s"]' % k).count()
    check(has("entity") == 1 and has("manual") == 0 and has("alarm") == 0, name + ": no manual / alarm field on the tile")
    for typ, manual in (("pump", 1), ("filter", 0)):
        p.page.locator("hvac-drawer-card-editor .pal-search").fill(typ)
        p.page.locator('hvac-drawer-card-editor .pal-item[data-type="%s"]' % typ).click()
        check(has("manual") == manual and has("alarm") == 1, name + ": manual field on %s: %d" % (typ, has("manual")))
    check(not p.errors, name + ": errors %s" % p.errors)
    p.close()


MANIFOLD_SETUP = """(style) => {
  const counts = [2, 4, 6, 8];
  const card = window.harness.card;
  card.setConfig({ type: 'custom:hvac-drawer-card', schema: 1, options: { animations: false, symbol_style: style },
    canvas: { width: 700, height: 150 },
    symbols: counts.map((n, i) => ({ id: 'm' + i, type: 'manifold', x: 90 + i * 172, y: 65, scale: 1.3, params: { circuits: n } })),
    texts: counts.map((n, i) => ({ id: 't' + i, x: 90 + i * 172, y: 140, size: 13, anchor: 'middle', text: n + ' kör' })) });
}"""


# Contrast of the circuit numbers with the card background they stand on.
MANIFOLD_CONTRAST = """() => {
  const rgb = (s) => s.match(/[0-9.]+/g).slice(0, 3).map(Number);
  const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const root = window.harness.card.shadowRoot;
  const probe = root.querySelector('.sym').ownerDocument.createElement('div');
  probe.style.color = 'var(--hd-fill)';
  root.appendChild(probe);
  const bg = lum(rgb(getComputedStyle(probe).color));
  probe.remove();
  return [...root.querySelectorAll('.sym .art text')].map((t) => lum(rgb(getComputedStyle(t).fill)))
    .map((l) => (Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05));
}"""


# Five radiators over a same-side manifold, main connection on the right.
MANIFOLD_ROW_SETUP = """(style) => {
  const E = 'input_select.szelep_uzemmod_';
  const card = window.harness.card;
  const names = ['Hálószoba', 'Fürdőszoba', 'Közlekedő', 'Nappali', 'Lépcsőház'];
  const mid = names.map((n, i) => 70 + i * 120);
  const states = Object.assign({}, window.harness.hass.states);
  mid.forEach((x, i) => { states[E + i] = { entity_id: E + i, state: 'auto', attributes: {}, last_changed: '2026-01-01T00:00:00Z' }; });
  card.setConfig({ type: 'custom:hvac-drawer-card', schema: 1, options: { animations: false, symbol_style: style },
    canvas: { width: 680, height: 290 },
    pipes: mid.flatMap((x, i) => [{ id: 'f' + i, medium: 'supply', points: [[x - 40, 190], [x - 40, 55]] }, { id: 'r' + i, medium: 'return', points: [[x + 40, 190], [x + 40, 55]] }])
      .concat([{ id: 'ms', medium: 'supply', points: [[610, 220], [660, 220], [660, 290]] }, { id: 'mr', medium: 'return', points: [[610, 260], [630, 260], [630, 290]] }]),
    symbols: mid.flatMap((x, i) => [{ id: 'rad' + i, type: 'radiator', x, y: 55 }, { id: 'v' + i, type: 'valve_2way_motor', x: x - 40, y: 130, rotation: 270 },
      { id: 'a' + i, type: 'mode_tile', x: x + 8, y: 130, scale: 0.6, entity: E + i }])
      .concat([{ id: 'mf', type: 'manifold', x: 310, y: 230, params: { layout: 'same_side', circuits: 5, side: 'right' } }]),
    texts: names.map((n, i) => ({ id: 't' + i, x: mid[i], y: 20, size: 13, anchor: 'middle', text: n })) });
  card.hass = Object.assign({}, window.harness.hass, { states });
}"""


def test_manifold_circuits(browser, base):
    for theme in THEMES:
        for style in ("flat", "modern", "illustrated"):
            name = "manifold numbers %s %s" % (theme, style)
            p = Page(browser, base, (1366, 900))
            p.open("harness.html", fixture="hybrid", theme=theme, lang="hu")
            if style != "modern":  # modern: numbers on a dark disc of their own
                p.js(MANIFOLD_SETUP, style)
                got = p.js(MANIFOLD_CONTRAST)
                check(len(got) == 20 and min(got) >= 4.5, name + ": contrast %s" % min(got or [0]))
            p.js(MANIFOLD_ROW_SETUP, style)
            if style != "modern":
                got = p.js(MANIFOLD_CONTRAST)
                check(len(got) >= 5 and min(got[-5:]) >= 4.5, name + ": same-side contrast %s" % got[-5:])
            box = p.js("""() => { const s = window.harness.card.shadowRoot.querySelector('.sym[data-id="mf"]');
              const a = s.querySelector('.art').getBBox(), h = s.querySelector('.hit').getBBox();
              return [a.x - h.x, a.y - h.y, h.x + h.width - a.x - a.width, h.y + h.height - a.y - a.height, h.width]; }""")
            check(min(box) >= -0.01 and box[4] == 600, name + ": the drawing fills its own frame %s" % box)
            check(not p.errors, name + ": errors %s" % p.errors)
            if UPDATE:
                out = os.path.join(ROOT, "docs", "img", "manifold-%s-%s.png" % (style, theme))
                p.page.locator("#host").screenshot(path=out)
                _opt_png(out)
            p.close()
    for lang, vp in (("hu", (1366, 900)), ("en", (390, 800))):
        name = "manifold editor %s %d" % (lang, vp[0])
        print(name)
        p = Page(browser, base, (1366, 900))
        p.open("harness.html", fixture="hybrid", editor="1", lang=lang)
        ed_open(p)
        p.page.locator("hvac-drawer-card-editor .pal-search").fill("manifold")
        p.page.locator('hvac-drawer-card-editor .pal-item[data-type="manifold"]').click()
        p.page.set_viewport_size({"width": vp[0], "height": vp[1]})
        if vp[0] <= 900:
            p.page.locator("hvac-drawer-card-editor .st-toggle").last.click()  # the panel is folded on narrow screens
        fld = lambda k: p.page.locator('hvac-drawer-card-editor [data-f="params.%s"]' % k)
        sym = lambda: ed_doc(p)["symbols"][-1]
        art = p.page.locator('hvac-drawer-card-editor .sym[data-id="%s"] .art text' % sym()["id"])
        check(sym()["params"] == {"layout": "same_side"} and fld("circuits").input_value() == "4" and art.count() == 4, name + ": new manifold %s" % sym())
        x0 = sym()["x"]
        for n in (2, 11, 16):
            fld("circuits").select_option(str(n))
            check(sym()["params"] == {"layout": "same_side", "circuits": n} and art.count() == n, name + ": %d branches, got %d" % (n, art.count()))
            check(sym()["x"] == x0 + (n - 4) * 60, name + ": the first branch stays in place")
        fld("side").select_option("right")
        check(sym()["params"].get("side") == "right", name + ": main side")
        fld("layout").select_option("")
        check("layout" not in sym()["params"] and art.count() == 8 and fld("side").count() == 0, name + ": old layout, at most 8 circuits")
        check(fld("circuits").locator("option").count() == 7, name + ": choices of the old layout")
        check(not p.errors, name + ": errors %s" % p.errors)
        p.close()


def test_sensor_probe(browser, base):
    name = "sensor probe drag and render"
    print(name)
    p = Page(browser, base, (1366, 900))
    p.open("harness.html", fixture="hybrid", theme="light", editor="1", lang="hu")
    ed_open(p)
    # Add a temp_sensor via palette click so it appears centred and selected
    p.page.locator('hvac-drawer-card-editor .st-pal button[data-type="temp_sensor"]').click()
    sel_id = p.js("%s.sel[0] && %s.sel[0].id" % (STUDIO, STUDIO))
    check(bool(sel_id), name + ": temp_sensor added and selected")
    # Probe handle circle should be visible at the bottom of the sensor
    handle = p.page.locator('hvac-drawer-card-editor circle.ed-probe[data-probe="1"]')
    check(handle.count() == 1, name + ": probe handle rendered at bottom of sensor")
    box = handle.bounding_box()
    check(box is not None, name + ": probe handle has bounding box")
    hx = box["x"] + box["width"] / 2
    hy = box["y"] + box["height"] / 2
    # Drag probe dot inside the canvas (right and up)
    p.page.mouse.move(hx, hy)
    p.page.mouse.down()
    p.page.mouse.move(hx + 30, hy - 40, steps=6)
    p.page.mouse.up()
    sym = [s for s in ed_doc(p)["symbols"] if s["id"] == sel_id][0]
    check(isinstance(sym.get("probe"), list) and len(sym["probe"]) == 2, name + ": probe saved after drag")
    # Verify rendered probe line and dot live in dedicated g.probes layer ABOVE g.symbols
    probe_nodes = p.page.locator('hvac-drawer-card-editor g.probes g.sym-probe[data-for="%s"]' % sel_id)
    check(probe_nodes.count() == 1, name + ": sym-probe rendered in dedicated g.probes layer")
    layer_ok = p.js(
        """(() => {
        const kids = Array.from(%s.sceneG.children).map((el) => el.getAttribute('class'));
        return kids.indexOf('probes') > kids.indexOf('symbols');
    })()""" % STUDIO
    )
    check(layer_ok is True, name + ": g.probes layer sits above g.symbols")
    # Verify property panel fields show probe.x / probe.y and clear button
    check(p.page.locator('hvac-drawer-card-editor .st-props input[data-f="probe.x"]').count() == 1, name + ": probe.x field shown")
    # Double-click the probe handle to clear it
    box2 = handle.bounding_box()
    p.page.mouse.dblclick(box2["x"] + box2["width"] / 2, box2["y"] + box2["height"] / 2)
    sym2 = [s for s in ed_doc(p)["symbols"] if s["id"] == sel_id][0]
    check("probe" not in sym2, name + ": double-click clears probe")
    # Drag probe past the canvas edge: verify coordinates are clamped within canvas bounds
    box_edge = handle.bounding_box()
    p.page.mouse.move(box_edge["x"] + box_edge["width"] / 2, box_edge["y"] + box_edge["height"] / 2)
    p.page.mouse.down()
    p.page.mouse.move(box_edge["x"] + 2000, box_edge["y"] + 2000, steps=4)
    p.page.mouse.up()
    sym_clamped = [s for s in ed_doc(p)["symbols"] if s["id"] == sel_id][0]
    cv_w = ed_doc(p).get("canvas", {}).get("width", 1200)
    cv_h = ed_doc(p).get("canvas", {}).get("height", 700)
    check(0 <= sym_clamped["probe"][0] <= cv_w and 0 <= sym_clamped["probe"][1] <= cv_h, name + ": probe clamped within canvas bounds on out-of-bounds drag")
    check(not p.errors, name + ": no console errors: %s" % p.errors)
    p.close()


WS_MOCK = """(mode) => {
  const H = window.harness;
  window.__ws = [];
  window.__answerInfo = null;
  const known = [{ slug: 'tanmuhely_futes', name: 'Tanműhely fűtés', entity_id: 'image.tanmuhely_futes', width: 1228, height: 685, rev: '00000000' }];
  const fail = (code, message) => Promise.reject({ code, message });
  const slowInfo = mode.startsWith('slow_info_');
  const baseMode = slowInfo ? mode.slice(10) : mode;
  let infoCalls = 0;
  const callWS = (m) => {
    if (m.type === 'hvac_drawer/publish' && baseMode === 'slow') {
      window.__ws.push({ type: m.type, name: m.name });
      return new Promise((ok, no) => { window.__answer = (err) => (err ? no(err) : ok({ entity_id: 'image.' + m.slug, rev: '1a2b3c4d', bytes: 640, max_bytes: 2400 })); });
    }
    window.__ws.push(JSON.parse(JSON.stringify(m)));
    const isInfo = m.type === 'hvac_drawer/info';
    if (baseMode === 'unknown_command') return fail('unknown_command', 'Unknown command.');
    if (isInfo && baseMode === 'info_error') return fail('home_assistant_error', '<b>boom</b>');
    if (isInfo) {
      infoCalls++;
      const resp = {
        version: '0.3.0', fmt: baseMode === 'too_old' ? 1 : baseMode === 'old_fmt2' ? 2 : baseMode === 'card_old' ? 4 : 3, max_slots: baseMode === 'few_slots' ? 5 : 120,
        ...(baseMode === 'no_kinds' || baseMode === 'old_fmt2' ? {} : { tap_kinds: ['toggle', 'select', 'number'] }),
        schematics: baseMode === 'full' ? Array.from({ length: 20 }, (_, i) => ({ slug: 'x' + i, name: 'X' + i })) : baseMode === 'known' ? known : [],
      };
      // Call #1 is Studio._probeDisplayIntegration (unhides the Send toolbar button);
      // call #2 is EdSendPanel._check() — hold it so tests can resolve it after _draw() finishes (#73).
      if (slowInfo && infoCalls === 2) {
        return new Promise((ok) => { window.__answerInfo = (override) => ok(override || resp); });
      }
      return Promise.resolve(resp);
    }
    if (baseMode.startsWith('pub_')) return fail(baseMode.slice(4), 'slots[3].w <img src=x>');
    return Promise.resolve({ entity_id: 'image.' + m.slug, rev: '1a2b3c4d', bytes: 640, max_bytes: 2400 });
  };
  // The image entity of the drawing sent earlier ("known"): one value and one tap area, 1228 x 685.
  const image = { state: '2026-12-20T10:00:00+00:00', attributes: { fmt: 2, rev: '00000000', n: 1, d: ['1y4j1V0a0a1o2lT00001c1c0'] } };
  const states = baseMode === 'known' ? Object.assign({}, H.hass.states, { 'image.tanmuhely_futes': image }) : H.hass.states;
  H.hass = Object.assign({}, H.hass, { states, user: { id: 'user-1', name: 'Tester', is_admin: baseMode !== 'not_admin' } }, baseMode === 'no_callws' ? {} : { callWS });
  H.editor.hass = H.hass;
}"""
SEND = "hvac-drawer-card-editor .send"


def send_open(browser, base, mode, width=1366, theme="light", lang="hu", fixture="workshop"):
    p = Page(browser, base, (width, 860))
    with open(os.path.join(ROOT, "test", "fixtures", "display-workshop.js"), encoding="utf-8") as fh:
        p.page.add_init_script(fh.read())
    p.open("harness.html", fixture=fixture, theme=theme, editor="1", lang=lang)
    p.js(WS_MOCK, mode)
    ed_open(p)
    p.loaded = len(p.requests)
    p.page.locator('hvac-drawer-card-editor button[data-act="send"]').click()
    return p


def send_code(p, code):
    p.page.wait_for_selector(SEND + ' .send-info[data-code="%s"]' % code)


def png_size(b64):
    raw = base64.b64decode(b64, validate=True)
    assert raw[:8] == b"\x89PNG\r\n\x1a\n" and raw[12:16] == b"IHDR"
    return struct.unpack(">II", raw[16:24])


# Colours of the sent picture where every pipe meets its symbol: just before the end of
# the pipe and just behind it (the casing). Runs on the bytes that were really sent.
PIPE_ENDS = """async (key) => {
  const m = window.__ws.find((q) => q.type === 'hvac_drawer/publish');
  const plan = %s.sendPanel.plan;
  const img = new Image();
  img.src = 'data:image/png;base64,' + m[key];
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  const at = (a, b) => Array.from(x.getImageData(Math.round(a), Math.round(b), 1, 1).data);
  const bg = at(1, 1);
  const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 40;
  const out = { bg, size: [c.width, c.height], ends: 0, gaps: [] };
  for (const p of plan.art.pipes) {
    p.ends.forEach((e, i) => {
      if (!e) return;
      out.ends++;
      const list = i ? p.draw.slice().reverse() : p.draw;
      const [v, u] = [list[0], list.find((q) => Math.hypot(q[0] - list[0][0], q[1] - list[0][1]) > 8)];
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]);
      const n = [(v[0] - u[0]) / l, (v[1] - u[1]) / l];
      // The first two pixels after the colour of the pipe are the dark outline of the
      // casing, not the background (a light casing itself is close to a white background).
      const px = (z) => at(v[0] + n[0] * z, v[1] + n[1] * z);
      const pipe = px(-8);
      let z = -7;
      while (z <= 6 && !far(px(z), pipe)) z++;
      if (!far(pipe, bg) || z > 6 || !far(px(z), bg) || !far(px(z + 1), bg)) out.gaps.push(p.id + (i ? ' end' : ' start') + ' ' + z);
    });
  }
  return out;
}"""


def test_send_to_display(browser, base):
    name = "send to display"
    print(name)
    for width, theme, lang in [(1366, "light", "hu"), (1366, "dark", "en"), (390, "light", "en"), (390, "dark", "hu")]:
        tag = "%s (%dpx %s %s)" % (name, width, theme, lang)
        p = send_open(browser, base, "ok", width, theme, lang)
        send_code(p, "ready")
        panel = p.page.locator(SEND)
        check(panel.locator(".send-fig img").count() == 2 and panel.locator(".send-pic svg.dsp-live").count() == 2, tag + ": dark and light preview with live layer")
        box = panel.bounding_box()
        check(box["width"] <= width and panel.evaluate("el => el.scrollWidth <= el.clientWidth"), tag + ": no horizontal overflow")
        check(panel.locator(".send-go").bounding_box()["height"] >= 30 and panel.locator(".send-go").is_enabled(), tag + ": send button usable")
        check(set(p.js("window.__ws.map((m) => m.type)")) == {"hvac_drawer/info"}, tag + ": nothing is sent before the click")
        check(panel.locator(".dsp-live text", has_text="53,7 °C" if lang == "hu" else "53.7 °C").count() == 2, tag + ": live sample with the user's decimal sign")
        panel.locator(".send-go").click()
        ent = panel.locator(".send-entity")
        ent.wait_for()
        check(ent.text_content() == "image.tanmuhely_futes", tag + ": entity to choose is shown")
        m = p.js("window.__ws.find((q) => q.type === 'hvac_drawer/publish')")
        check(sorted(m) == sorted(["type", "fmt", "slug", "name", "width", "height", "decimal", "png_dark", "png_light", "slots", "taps", "colors", "tint_dark", "tint_light", "tint_mask"]), tag + ": fields of the message: %s" % sorted(m))
        check((m["fmt"], m["slug"], m["width"], m["height"], m["decimal"]) == (3, "tanmuhely_futes", 1228, 685, "," if lang == "hu" else "."), tag + ": header of the message")
        check(png_size(m["png_dark"]) == (1228, 685) and png_size(m["png_light"]) == (1228, 685), tag + ": exact pixel size of both pictures")
        check(m["png_dark"] != m["png_light"] and len(m["png_dark"]) < 1400000, tag + ": two different pictures below 1 MB")
        num_taps = [t for t in m["taps"] if t.get("kind") == "number"]
        sel_taps = [t for t in m["taps"] if t.get("kind") == "select"]
        tog_taps = [t for t in m["taps"] if not t.get("kind") or t.get("kind") == "toggle"]
        named_tog = [t for t in tog_taps if t["entity"] == "switch.muhely_szivattyu"]
        check(
            len(m["slots"]) >= 30
            and len(m["taps"]) == 6
            and len(tog_taps) == 2
            and len(sel_taps) == 1
            and len(num_taps) == 3,
            tag + ": slots and taps (2 toggle + 1 select + 3 number, got %d/%d/%d/%d)" % (len(m["taps"]), len(tog_taps), len(sel_taps), len(num_taps)),
        )
        check(
            len(named_tog) == 1 and named_tog[0].get("confirm") is True and named_tog[0].get("name") == "Műhely szivattyú",
            tag + ": confirmed toggle carries name on fmt 3: %s" % named_tog,
        )
        check(
            len(sel_taps) == 1 and sel_taps[0]["entity"] == "select.vezerlo_uzemmod" and sel_taps[0].get("name") == "Üzemmód",
            tag + ": select tap present with kind and name on fmt 3: %s" % sel_taps,
        )
        for key, want in (("png_dark", [26, 26, 26, 255]), ("png_light", [255, 255, 255, 255])):
            r = p.js(PIPE_ENDS % STUDIO, key)
            check(r["bg"] == want and r["size"] == [1228, 685], tag + ": %s background %s %s" % (key, r["bg"], r["size"]))
            check(r["ends"] == 24 and not r["gaps"], tag + ": %s every pipe reaches its symbol (%d ends): %s" % (key, r["ends"], r["gaps"]))
        check(not [x for x in p.requests[p.loaded:] if not x.startswith("data:")], tag + ": no network request: %s" % p.requests[p.loaded:][:3])
        check(not p.log(), tag + ": no service call or event: %s" % p.log())
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.page.keyboard.press("Escape")
        check(panel.count() == 0, tag + ": Escape closes the panel")
        p.close()

    # Helper matching docs/DISPLAY.md §5 `d` encoding, used to simulate a previously published entity.
    def pack_d(msg):
        def nn(v):
            chars = "0123456789abcdefghijklmnopqrstuvwxyz"
            v = int(round(v))
            return chars[v // 36] + chars[v % 36]
        is_v3 = msg["fmt"] >= 3
        d = ("2" if is_v3 else "1") + nn(msg["width"]) + nn(msg["height"])
        for s in msg["slots"]:
            d += s["k"] + nn(s["x"]) + nn(s["y"])
            if s["k"] == "V":
                d += nn(s["w"]) + str(s["size"]) + s["align"] + (("1" if s.get("trend") else "0") if is_v3 else "")
            elif s["k"] == "P":
                d += nn(s["w"])
            elif s["k"] == "F":
                d += s["dir"]
        for t in msg["taps"]:
            flag = "3" if t.get("kind") == "number" else "2" if t.get("kind") == "select" else "1" if t.get("confirm") else "0"
            d += "T" + nn(t["x"]) + nn(t["y"]) + nn(t["w"]) + nn(t["h"]) + flag
        return [d[i:i + 48] for i in range(0, len(d), 48)]

    # An fmt 3 integration from before #57 (no tap_kinds): fallback ["toggle", "select"] keeps
    # toggle (with name) + select, and drops only the 3 number tap areas (#57, K-1; #73; #74).
    tag = name + " (integration without tap_kinds)"
    p = send_open(browser, base, "no_kinds")
    send_code(p, "ready")
    panel = p.page.locator(SEND)
    warn = panel.locator('.send-warns li[data-code="tap_kind_left"]')
    check(warn.count() == 1 and warn.text_content().startswith("3 "), tag + ": warning names the 3 left out number tap areas")
    check(panel.locator('.send-warns li[data-code="old_integration"]').count() == 0, tag + ": no old_integration warning on fmt 3")
    check("3 érinthető terület" in panel.locator(".send-sum").text_content(), tag + ": summary counts the 3 kept taps (2 toggle + 1 select): %r" % panel.locator(".send-sum").text_content())
    panel.locator(".send-go").click()
    panel.locator(".send-entity").wait_for()
    m = p.js("window.__ws.find((q) => q.type === 'hvac_drawer/publish')")
    sel_taps = [t for t in m["taps"] if t.get("kind") == "select"]
    tog_taps = [t for t in m["taps"] if not t.get("kind") or t.get("kind") == "toggle"]
    named_tog = [t for t in tog_taps if t["entity"] == "switch.muhely_szivattyu"]
    check(
        m["fmt"] == 3
        and len(m["taps"]) == 3
        and len(tog_taps) == 2
        and len(sel_taps) == 1
        and sel_taps[0]["entity"] == "select.vezerlo_uzemmod"
        and len(named_tog) == 1
        and named_tog[0].get("name") == "Műhely szivattyú"
        and not [t for t in m["taps"] if t.get("kind") == "number"],
        tag + ": keeps 2 toggle (with name) + 1 select and drops number: %s" % m["taps"],
    )
    # Re-sending the same drawing to this integration must report no tap diff and layout=same (#74).
    p.js("""([d]) => {
      const H = window.harness;
      const oldCallWS = H.hass.callWS;
      const known = [{ slug: 'tanmuhely_futes', name: 'Tanműhely fűtés', entity_id: 'image.tanmuhely_futes', width: 1228, height: 685, rev: '1a2b3c4d' }];
      const img = { state: '2026-12-22T10:00:00+00:00', attributes: { fmt: 3, rev: '1a2b3c4d', d } };
      H.hass = Object.assign({}, H.hass, {
        states: Object.assign({}, H.hass.states, { 'image.tanmuhely_futes': img }),
        callWS: (msg) => msg.type === 'hvac_drawer/info'
          ? Promise.resolve({ version: '0.3.0', fmt: 3, max_slots: 120, schematics: known })
          : oldCallWS(msg),
      });
      H.editor.hass = H.hass;
    }""", [pack_d(m)])
    p.page.keyboard.press("Escape")
    p.page.locator('hvac-drawer-card-editor button[data-act="send"]').click()
    send_code(p, "ready")
    p.page.wait_for_selector(SEND + " .send-diff [data-layout=same]")
    check("nem változott" in panel.locator(".send-diff").text_content(), tag + ": re-send diff shows no change: %r" % panel.locator(".send-diff").text_content())
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()
    tag = name + " (integration with tap_kinds)"
    p = send_open(browser, base, "ok")
    send_code(p, "ready")
    check(p.page.locator(SEND + ' .send-warns li[data-code="tap_kind_left"]').count() == 0, tag + ": no tap kind warning")
    check(p.page.locator(SEND + ' .send-warns li[data-code="old_integration"]').count() == 0, tag + ": no old_integration warning on fmt 3")
    p.close()

    # An older fmt 2 integration (no tap_kinds): sends fmt 2, filters out select + number taps,
    # strips kind/name even from the named confirmed toggle (#57, K-7; #72; #73; #74).
    tag = name + " (old fmt 2 integration)"
    p = send_open(browser, base, "old_fmt2")
    send_code(p, "ready")
    panel = p.page.locator(SEND)
    warn = panel.locator('.send-warns li[data-code="tap_kind_left"]')
    check(warn.count() == 1 and warn.text_content().startswith("4 "), tag + ": warning names the 4 left out tap areas (1 select + 3 number): %r" % (warn.text_content() if warn.count() else None))
    old_warn = panel.locator('.send-warns li[data-code="old_integration"]')
    check(old_warn.count() == 1 and "fmt 2" in old_warn.text_content() and "Régebbi integráció" in old_warn.text_content(), tag + ": old_integration warning shown alongside tap_kind_left")
    check("2 érinthető terület" in panel.locator(".send-sum").text_content(), tag + ": summary counts only the 2 kept toggle taps: %r" % panel.locator(".send-sum").text_content())
    panel.locator(".send-go").click()
    panel.locator(".send-entity").wait_for()
    m = p.js("window.__ws.find((q) => q.type === 'hvac_drawer/publish')")
    check(
        m["fmt"] == 2
        and len(m["taps"]) == 2
        and sorted(t["entity"] for t in m["taps"]) == ["fan.legfuto", "switch.muhely_szivattyu"]
        and any(t["entity"] == "switch.muhely_szivattyu" and t.get("confirm") is True for t in m["taps"])
        and all("kind" not in t and "name" not in t for t in m["taps"]),
        tag + ": sends fmt 2 with only toggle taps and no kind/name: %s" % m["taps"],
    )
    # Re-sending the same drawing to this fmt 2 integration must also report layout=same (#74).
    p.js("""([d]) => {
      const H = window.harness;
      const oldCallWS = H.hass.callWS;
      const known = [{ slug: 'tanmuhely_futes', name: 'Tanműhely fűtés', entity_id: 'image.tanmuhely_futes', width: 1228, height: 685, rev: '1a2b3c4d' }];
      const img = { state: '2026-12-22T10:00:00+00:00', attributes: { fmt: 2, rev: '1a2b3c4d', d } };
      H.hass = Object.assign({}, H.hass, {
        states: Object.assign({}, H.hass.states, { 'image.tanmuhely_futes': img }),
        callWS: (msg) => msg.type === 'hvac_drawer/info'
          ? Promise.resolve({ version: '0.2.0', fmt: 2, max_slots: 120, schematics: known })
          : oldCallWS(msg),
      });
      H.editor.hass = H.hass;
    }""", [pack_d(m)])
    p.page.keyboard.press("Escape")
    p.page.locator('hvac-drawer-card-editor button[data-act="send"]').click()
    send_code(p, "ready")
    p.page.wait_for_selector(SEND + " .send-diff [data-layout=same]")
    check("nem változott" in panel.locator(".send-diff").text_content(), tag + ": re-send diff shows no change: %r" % panel.locator(".send-diff").text_content())
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()

    # Delayed async hvac_drawer/info arriving AFTER _draw() finishes generating the pictures (#73).
    for mode, want_fmt, want_left, want_taps, want_old in (
        ("slow_info_old_fmt2", 2, "4 ", 2, True),
        ("slow_info_no_kinds", 3, "3 ", 3, False),
    ):
        tag = "%s (%s)" % (name, mode)
        p = send_open(browser, base, mode)
        panel = p.page.locator(SEND)
        # Wait until _draw() has completely finished while hvac_drawer/info is still pending.
        p.page.wait_for_function("() => { const q = %s.sendPanel; return !!q && !!q.pics && !!q.plan && typeof window.__answerInfo === 'function'; }" % STUDIO)
        check(panel.locator(".send-fig img").count() == 2, tag + ": background pictures finished before info arrives")
        send_code(p, "checking")
        check(panel.locator(".send-go").is_disabled(), tag + ": send button disabled while info is pending")
        check(panel.locator('.send-warns li[data-code="tap_kind_left"]').count() == 0, tag + ": no tap_kind_left before info arrives")
        check(panel.locator('.send-warns li[data-code="old_integration"]').count() == 0, tag + ": no old_integration before info arrives")
        check("6 érinthető terület" in panel.locator(".send-sum").text_content(), tag + ": initial unrestricted summary counts all 6 taps: %r" % panel.locator(".send-sum").text_content())
        check(not p.js("window.__ws.some((q) => q.type === 'hvac_drawer/publish')"), tag + ": nothing published while info pending")
        # Release the delayed info response and verify _check() refreshes warnings, summary and payload.
        p.js("() => window.__answerInfo()")
        send_code(p, "ready")
        check(panel.locator(".send-go").is_enabled(), tag + ": send button enabled after delayed info")
        warn = panel.locator('.send-warns li[data-code="tap_kind_left"]')
        check(warn.count() == 1 and warn.text_content().startswith(want_left), tag + ": delayed tap_kind_left shows %r, got %r" % (want_left, warn.text_content() if warn.count() else None))
        check(panel.locator('.send-warns li[data-code="old_integration"]').count() == (1 if want_old else 0), tag + ": delayed old_integration=%s" % want_old)
        check(("%d érinthető terület" % want_taps) in panel.locator(".send-sum").text_content(), tag + ": summary refreshed to %d taps: %r" % (want_taps, panel.locator(".send-sum").text_content()))
        panel.locator(".send-go").click()
        panel.locator(".send-entity").wait_for()
        m = p.js("window.__ws.find((q) => q.type === 'hvac_drawer/publish')")
        check(m["fmt"] == want_fmt and len(m["taps"]) == want_taps, tag + ": delayed publish fmt=%d taps=%d, got %s" % (want_fmt, want_taps, m["taps"]))
        if want_fmt == 2:
            check(
                sorted(t["entity"] for t in m["taps"]) == ["fan.legfuto", "switch.muhely_szivattyu"]
                and all("kind" not in t and "name" not in t for t in m["taps"]),
                tag + ": delayed fmt 2 strips kind/name and drops select/number: %s" % m["taps"],
            )
        else:
            check(
                any(t.get("kind") == "select" and t["entity"] == "select.vezerlo_uzemmod" for t in m["taps"])
                and any(t["entity"] == "switch.muhely_szivattyu" and t.get("name") == "Műhely szivattyú" for t in m["taps"])
                and not [t for t in m["taps"] if t.get("kind") == "number"],
                tag + ": delayed no_kinds keeps toggle(name)+select and drops number: %s" % m["taps"],
            )
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.close()

    # Delayed async info when tapKinds and max_slots match the initial draw: refreshes without redrawing (#73).
    tag = name + " (slow_info_known no-redraw refresh)"
    p = send_open(browser, base, "slow_info_known")
    panel = p.page.locator(SEND)
    p.page.wait_for_function("() => { const q = %s.sendPanel; return !!q && !!q.pics && !!q.plan && typeof window.__answerInfo === 'function'; }" % STUDIO)
    turn_before = p.js("%s.sendPanel.turn" % STUDIO)
    send_code(p, "checking")
    check(panel.locator(".send-go").is_disabled() and not panel.locator(".send-diff").is_visible(), tag + ": disabled and no diff while info pending")
    p.js("() => window.__answerInfo()")
    send_code(p, "ready")
    check(p.js("%s.sendPanel.turn" % STUDIO) == turn_before, tag + ": no redundant redraw when capabilities match")
    check(panel.locator(".send-go").is_enabled() and panel.locator(".send-diff").is_visible(), tag + ": enabled and diff shown after delayed info")
    check(panel.locator('.send-warns li[data-code="tap_kind_left"]').count() == 0, tag + ": no tap_kind_left on full fmt 3")
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()

    # Post-publish re-check in _showResult() must redraw when tap_kinds or max_slots changes,
    # updating .send-sum, warnings and diff while keeping the publish result banner intact (R-1).
    tag = name + " (post-publish info capability change)"
    p = Page(browser, base, (1366, 860))
    with open(os.path.join(ROOT, "test", "fixtures", "display-workshop.js"), encoding="utf-8") as fh:
        p.page.add_init_script(fh.read())
    p.open("harness.html", fixture="workshop", theme="light", editor="1", lang="hu")
    p.js("""() => {
      const H = window.harness;
      window.__ws = [];
      window.__mockInfo = { version: '0.4.0', fmt: 3, max_slots: 120, tap_kinds: ['toggle', 'select', 'number'], schematics: [] };
      const callWS = (m) => {
        window.__ws.push(JSON.parse(JSON.stringify(m)));
        if (m.type === 'hvac_drawer/info') return Promise.resolve(window.__mockInfo);
        return Promise.resolve({ entity_id: 'image.' + m.slug, rev: '1a2b3c4d', bytes: 640, max_bytes: 2400 });
      };
      H.hass = Object.assign({}, H.hass, { user: { id: 'user-1', name: 'Tester', is_admin: true }, callWS });
      H.editor.hass = H.hass;
    }""")
    ed_open(p)
    p.page.locator('hvac-drawer-card-editor button[data-act="send"]').click()
    send_code(p, "ready")
    panel = p.page.locator(SEND)
    check("6 érinthető terület" in panel.locator(".send-sum").text_content(), tag + ": initial fmt 3 summary counts 6 taps")
    check(panel.locator('.send-warns li[data-code="tap_kind_left"]').count() == 0 and panel.locator('.send-warns li[data-code="old_integration"]').count() == 0, tag + ": no capability warnings initially")
    turn_before = p.js("%s.sendPanel.turn" % STUDIO)
    # Simulate the integration changing to fmt 2 (no tap_kinds) before the post-publish info re-check.
    p.js("""() => {
      window.__mockInfo = {
        version: '0.2.0', fmt: 2, max_slots: 120,
        schematics: [{ slug: 'tanmuhely_futes', name: 'Tanműhely fűtés', entity_id: 'image.tanmuhely_futes', width: 1228, height: 685, rev: '1a2b3c4d' }],
      };
    }""")
    panel.locator(".send-go").click()
    panel.locator(".send-entity").wait_for()
    p.page.wait_for_function("(t) => { const q = %s.sendPanel; return !!q && q.turn > t && !!q.pics && !!q.plan && q.plan.taps.length === 2; }" % STUDIO, arg=turn_before)
    send_code(p, "ready")
    check(panel.locator(".msg.ok").count() == 1 and panel.locator(".send-entity").text_content() == "image.tanmuhely_futes", tag + ": publish result banner stays intact after downgrade redraw")
    check("2 érinthető terület" in panel.locator(".send-sum").text_content(), tag + ": summary redrawn to 2 taps: %r" % panel.locator(".send-sum").text_content())
    warn = panel.locator('.send-warns li[data-code="tap_kind_left"]')
    check(warn.count() == 1 and warn.text_content().startswith("4 "), tag + ": tap_kind_left updated after post-publish redraw: %r" % (warn.text_content() if warn.count() else None))
    check(panel.locator('.send-warns li[data-code="old_integration"]').count() == 1, tag + ": old_integration shown after post-publish redraw")
    check("Felülírja" in panel.locator(".send-slug").text_content() and panel.locator(".send-diff").is_visible(), tag + ": slug and diff updated after post-publish redraw")
    check(panel.locator(".send-go").is_enabled(), tag + ": send button enabled after downgrade redraw")
    # Reverse: post-publish re-check upgrades back to full fmt 3 and narrows max_slots to 5.
    turn_mid = p.js("%s.sendPanel.turn" % STUDIO)
    p.js("""() => {
      window.__mockInfo = {
        version: '0.4.0', fmt: 3, max_slots: 5, tap_kinds: ['toggle', 'select', 'number'],
        schematics: [{ slug: 'tanmuhely_futes', name: 'Tanműhely fűtés', entity_id: 'image.tanmuhely_futes', width: 1228, height: 685, rev: '1a2b3c4d' }],
      };
    }""")
    panel.locator(".send-go").click()
    p.page.wait_for_function("(t) => { const q = %s.sendPanel; return !!q && q.turn > t && !!q.pics && !!q.plan && q.plan.taps.length === 6 && q.plan.slots.length === 5; }" % STUDIO, arg=turn_mid)
    send_code(p, "ready")
    pubs = p.js("window.__ws.filter((q) => q.type === 'hvac_drawer/publish')")
    check(len(pubs) == 2 and pubs[1]["fmt"] == 2 and len(pubs[1]["taps"]) == 2, tag + ": second publish used redrawn fmt 2 plan")
    check(panel.locator(".msg.ok").count() == 1 and panel.locator(".send-entity").text_content() == "image.tanmuhely_futes", tag + ": publish result banner stays intact after upgrade + max_slots redraw")
    check("5 élő elem" in panel.locator(".send-sum").text_content() and "6 érinthető terület" in panel.locator(".send-sum").text_content(), tag + ": summary updated to 5 slots and 6 taps: %r" % panel.locator(".send-sum").text_content())
    check(panel.locator('.send-warns li[data-code="tap_kind_left"]').count() == 0 and panel.locator('.send-warns li[data-code="old_integration"]').count() == 0, tag + ": downgrade warnings cleared after upgrade redraw")
    check(panel.locator('.send-warns li[data-code="slot_limit"]').count() == 1, tag + ": slot_limit shown after max_slots narrowed")
    check(panel.locator(".send-go").is_enabled(), tag + ": send button enabled after upgrade redraw")
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()

    # Standalone w_old_integration warning on fmt 2 when plan.warnings is empty, in HU and EN,
    # and live update when _check() changes fmt without changing tapKinds (#72).
    for lang, needle in (("hu", "Régebbi integráció"), ("en", "Older integration")):
        tag = "%s (old fmt 2 standalone %s)" % (name, lang)
        p = Page(browser, base, (1366, 860))
        p.open("harness.html", fixture="hybrid", theme="light", editor="1", lang=lang)
        p.js("""() => {
          const H = window.harness;
          const minimal = {
            type: 'custom:hvac-drawer-card',
            schema: 1,
            title: 'Simple',
            canvas: { width: 400, height: 240 },
            options: { animations: false },
            symbols: [
              { id: 'sw1', type: 'service_switch', x: 200, y: 120, entity: 'switch.kazan_kor1_szivattyu', tap_action: { action: 'toggle' } },
            ],
            pipes: [], labels: [], texts: [], bells: [],
          };
          H.editor.setConfig(minimal);
          window.__mockInfo = { version: '0.2.0', fmt: 2, max_slots: 120, schematics: [] };
          const callWS = (m) => {
            if (m.type === 'hvac_drawer/info') return Promise.resolve(window.__mockInfo);
            return Promise.resolve({ entity_id: 'image.' + m.slug, rev: '1a2b3c4d', bytes: 200, max_bytes: 2400 });
          };
          H.hass = Object.assign({}, H.hass, { user: { id: 'user-1', name: 'Tester', is_admin: true }, callWS });
          H.editor.hass = H.hass;
        }""")
        ed_open(p)
        p.page.locator('hvac-drawer-card-editor button[data-act="send"]').click()
        send_code(p, "ready")
        panel = p.page.locator(SEND)
        old_warn = panel.locator('.send-warns li[data-code="old_integration"]')
        check(
            old_warn.count() == 1
            and panel.locator(".send-warns li").count() == 1
            and needle in old_warn.text_content()
            and "fmt 2" in old_warn.text_content()
            and not old_warn.text_content().endswith(")"),
            tag + ": standalone old_integration warning shown: %r" % (old_warn.text_content() if old_warn.count() else None),
        )
        # Switching to fmt 3 with the same tapKinds (['toggle']) must drop old_integration without needing a redraw.
        p.js("""async () => {
          window.__mockInfo = { version: '0.3.0', fmt: 3, max_slots: 120, tap_kinds: ['toggle'], schematics: [] };
          await %s.sendPanel._check();
        }""" % STUDIO)
        check(panel.locator('.send-warns li[data-code="old_integration"]').count() == 0, tag + ": old_integration cleared on fmt 3 with same tapKinds")
        check(panel.locator(".send-warns li").count() == 0, tag + ": no warnings left on fmt 3")
        # Switching back to fmt 2 with the same tapKinds must restore old_integration without needing a redraw.
        p.js("""async () => {
          window.__mockInfo = { version: '0.2.0', fmt: 2, max_slots: 120, schematics: [] };
          await %s.sendPanel._check();
        }""" % STUDIO)
        check(panel.locator('.send-warns li[data-code="old_integration"]').count() == 1, tag + ": old_integration restored on fmt 2 with same tapKinds")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.close()

    for mode in ("no_callws", "unknown_command"):
        tag = "%s (%s)" % (name, mode)
        p = Page(browser, base, (1366, 860))
        with open(os.path.join(ROOT, "test", "fixtures", "display-workshop.js"), encoding="utf-8") as fh:
            p.page.add_init_script(fh.read())
        p.open("harness.html", fixture="workshop", theme="light", editor="1", lang="hu")
        p.js(WS_MOCK, mode)
        ed_open(p)
        p.page.wait_for_timeout(100)
        check(p.page.locator('hvac-drawer-card-editor button[data-act="send"]').is_hidden(), tag + ": send button hidden (#54)")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.close()

    for mode, code, words in [
        ("not_admin", "not_admin", "rendszergazda"),
        ("too_old", "too_old", "régi"), ("card_old", "card_old", "kártyát"), ("info_error", "info_failed", "<b>boom</b>"), ("full", "full", "20"),
    ]:
        tag = "%s (%s)" % (name, mode)
        p = send_open(browser, base, mode)
        p.page.wait_for_selector(SEND + " .send-fig img")
        send_code(p, code)
        panel = p.page.locator(SEND)
        check(words in panel.locator(".send-info").text_content(), tag + ": explained")
        check(panel.locator(".send-go").is_disabled(), tag + ": cannot send")
        check(panel.locator(".send-info b").count() == 0, tag + ": message shown as text")
        if code in ("missing", "too_old"):
            p.js(WS_MOCK, "ok")
            panel.locator(".send-retry").click()
            send_code(p, "ready")
            check(panel.locator(".send-go").is_enabled(), tag + ": works after checking again")
        check(not p.js("(window.__ws || []).some((m) => m.type !== 'hvac_drawer/info')"), tag + ": nothing sent")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.close()

    for code, words in [("invalid_format", "leírását"), ("too_big", "túl nagy"), ("bad_picture", "képet"), ("unauthorized", "rendszergazda"), ("home_assistant_error", "nem sikerült")]:
        tag = "%s (publish %s)" % (name, code)
        p = send_open(browser, base, "pub_" + code)
        send_code(p, "ready")
        panel = p.page.locator(SEND)
        panel.locator(".send-go").click()
        err = panel.locator(".msg.err")
        err.wait_for()
        p.page.wait_for_function("(el) => el.textContent.includes('slots[3].w')", arg=err.element_handle())
        check(words in err.text_content(), tag + ": explained: %r" % err.text_content())
        check(err.locator("img").count() == 0 and panel.locator(".send-go").is_enabled(), tag + ": text only, can be repeated")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.close()

    tag = name + " (name, size, slots)"
    p = send_open(browser, base, "known")
    send_code(p, "ready")
    panel = p.page.locator(SEND)
    check("Felülírja" in panel.locator(".send-slug").text_content(), tag + ": overwrite is announced")
    nm = panel.locator('input[data-f="send.name"]')
    nm.fill("")
    send_code(p, "no_name")
    nm.fill("Másik <kör>")
    send_code(p, "ready")
    check("masik_kor" in panel.locator(".send-slug").text_content() and "Új" in panel.locator(".send-slug").text_content(), tag + ": new identifier")
    wi, hi = panel.locator('input[data-f="send.width"]'), panel.locator('input[data-f="send.height"]')
    wi.fill("1400")
    wi.dispatch_event("change")
    send_code(p, "bad_size")
    check(panel.locator(".send-go").is_disabled() and wi.get_attribute("aria-invalid") == "true", tag + ": size over the limit refused")
    wi.fill("480")
    hi.fill("321")  # no "change" event: the picture follows the typing
    p.page.wait_for_function("() => { const q = %s.sendPanel; return q.pics && q.pics.dark.height === 321 && q.pics.dark.width === 480; }" % STUDIO)
    send_code(p, "ready")
    check(panel.locator('.send-warns li[data-code="small_scale"]').count() == 1, tag + ": warnings listed")
    panel.locator(".send-go").click()
    panel.locator(".send-entity").wait_for()
    m = p.js("window.__ws.find((q) => q.type === 'hvac_drawer/publish')")
    check(png_size(m["png_dark"]) == (480, 321) and png_size(m["png_light"]) == (480, 321) and (m["width"], m["height"]) == (480, 321), tag + ": custom size is exact")
    check(m["name"] == "Másik <kör>" and m["slug"] == "masik_kor", tag + ": name and slug")
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()

    # Copying without the clipboard API (plain http): one piece, one button.
    tag = name + " (old method copy)"
    p = Page(browser, base, (1366, 860))
    p.open("harness.html", fixture="hybrid", editor="1", lang="hu")
    ed_open(p)
    p.js("() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); window.__copied = null; document.addEventListener('copy', () => { let r = document; while (r.activeElement && r.activeElement.shadowRoot) r = r.activeElement.shadowRoot; window.__copied = r.activeElement && r.activeElement.value; }, true); }")
    p.page.locator('hvac-drawer-card-editor button[aria-label="Import / export"]').click()
    p.page.locator('hvac-drawer-card-editor .io select[data-f="io.format"]').select_option("tessera")
    check(p.page.locator("hvac-drawer-card-editor .io-ts-old").is_visible(), tag + ": marked as the older method")
    whole = p.page.locator("hvac-drawer-card-editor .io > textarea").input_value()
    p.page.locator("hvac-drawer-card-editor .io button", has_text="Teljes séma másolása egyben").click()
    p.page.wait_for_function("() => [...document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelectorAll('.io .msg')].some((m) => m.textContent)")
    check(p.js("window.__copied") == whole and len(whole.splitlines()) > 1, tag + ": whole schema copied in one piece")
    p.page.locator("hvac-drawer-card-editor .io-ts-old button").click()
    check(p.page.locator(SEND).count() == 1, tag + ": leads to the new panel")
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()


def source_page(browser):
    """Page with the card's sources outside their closure, for tests of single functions."""
    spec = importlib.util.spec_from_file_location("hd_build", os.path.join(ROOT, "tools", "build.py"))
    build = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(build)
    page = browser.new_context().new_page()
    page.set_content("<body></body>")
    page.add_script_tag(content="\n".join(build.read_src(f) for f in build.ORDER))
    page.evaluate("""() => { window.draw = async (raw, w, h) => {
      const { config } = normalizeConfig(raw);
      const plan = displayCompile(config, { width: w || 800, height: h || 480, decimal: ',', states: {} });
      const pics = await displayRender(plan, document.body);
      const at = {};
      for (const look of ['dark', 'light']) {
        const img = new Image(); img.src = pics[look].url; await img.decode();
        const c = document.createElement('canvas'); c.width = plan.width; c.height = plan.height;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        at[look] = (a, b) => Array.from(x.getImageData(Math.round(a), Math.round(b), 1, 1).data).slice(0, 3);
      }
      return { plan, pics, at };
    }; }""")
    return page


def test_send_pictures(browser):
    name = "send pictures"
    print(name)
    page = source_page(browser)
    # A pipe ends at the valve: the drawing of the valve is the same with and without pipes.
    lost = page.evaluate("""async () => {
      const bad = [];
      let n = 0;
      // Flanges and body 4 units beside the line of the ports, like an off-centre own drawing.
      const svgSym = "<svg viewBox='0 0 40 40'><rect x='0' y='20' width='7' height='8' fill='#ddd'/><rect x='33' y='20' width='7' height='8' fill='#ddd'/><circle cx='20' cy='24' r='8.2' fill='#ccc'/><rect x='6' y='21.8' width='28' height='4.4' fill='#777'/></svg>";
      const own = { id: 'offset', name: 'Offset', width: 40, height: 40, svg: svgSym, ports: [{ name: 'a', x: -20, y: 0, dir: 'w' }, { name: 'b', x: 20, y: 0, dir: 'e' }] };
      for (const type of ['valve_2way_motor', 'valve_bypass', 'valve_3way_mix', 'valve_2way', 'custom_offset']) for (const rotation of [0, 90, 180, 270]) {
        const sym = { id: 's', type, x: 100, y: 100, rotation };
        const base = { options: { symbol_style: 'modern' }, custom_symbols: [own], symbols: [sym], texts: [{ x: 0, y: 0, text: '.' }, { x: 200, y: 200, text: '.' }] };
        const turn = (x, y) => { const r = rotation * Math.PI / 180; return [100 + x * Math.cos(r) - y * Math.sin(r), 100 + x * Math.sin(r) + y * Math.cos(r)]; };
        const a = await draw(base);
        const b = await draw(Object.assign({}, base, { pipes: [{ id: 'p', points: [turn(-60, 0), turn(-20, 0)] }, { id: 'q', points: [turn(20, 0), turn(60, 0)] }] }));
        if (a.plan.scale !== b.plan.scale) { bad.push(type + ' scale'); continue; }
        const k = a.plan.scale, s = a.plan.art.symbols[0];
        if (!s) { bad.push(type + ' missing'); continue; }
        n++;
        let diff = 0;
        // The body between the flanges, over its whole height.
        for (let x = -11; x <= 11; x += 1) for (let y = -18; y <= 18; y += 1) {
          const q = turn(x, y).map((v) => (v - 100) * k);
          const u = a.at.dark(s.x + q[0], s.y + q[1]), v = b.at.dark(s.x + q[0], s.y + q[1]);
          const bg = Math.abs(u[0] - 26) + Math.abs(u[1] - 26) + Math.abs(u[2] - 26) < 30;
          if (!bg && Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) + Math.abs(u[2] - v[2]) > 60) diff++;
        }
        if (diff > 3) bad.push(type + ' ' + rotation + ': ' + diff);
      }
      return { bad, n };
    }""")
    check(lost["n"] == 20 and not lost["bad"], name + ": no pipe covers a valve: %s" % lost)
    # Drawing of the modern valves: the casing lies evenly around the line of the ports.
    off = page.evaluate("""async () => {
      const bad = [];
      for (const type of ['valve_2way_motor', 'valve_bypass', 'valve_3way_mix', 'valve_2way', 'valve_check']) {
        const { plan, at } = await draw({ options: { symbol_style: 'modern' }, symbols: [{ id: 's', type, x: 0, y: 0 }] }, 800, 800);
        const s = plan.art.symbols[0], k = plan.scale;
        for (const side of [-1, 1]) {
          const on = [];
          for (let y = -10; y <= 10; y += 0.25) { const c = at.dark(s.x + side * 18.4 * k, s.y + y * k); if (Math.abs(c[0] - 26) + Math.abs(c[1] - 26) + Math.abs(c[2] - 26) > 40) on.push(y); }
          if (!on.length || Math.abs(on[0] + on[on.length - 1]) > 0.8) bad.push(type + ' ' + on[0] + '..' + on[on.length - 1]);
        }
      }
      return bad;
    }""")
    check(not off, name + ": flanges of the modern valves lie on the ports: %s" % off)
    # Own colours of pipes follow the picture, not the theme of the page.
    col = page.evaluate("""async () => {
      const root = document.documentElement.style;
      root.setProperty('--primary-text-color', '#111111'); root.setProperty('--my-pipe', '#ff00aa');
      const pipe = (id, y, color) => ({ id, points: [[0, y], [200, y]], color });
      const { plan, pics, at } = await draw({ pipes: [pipe('ink', 0, 'var(--primary-text-color)'), pipe('white', 40, 'white'), pipe('black', 80, '#000'), pipe('own', 120, 'var(--my-pipe)'), pipe('none', 160, 'var(--no-such)')] });
      const px = {};
      for (const p of plan.art.pipes) px[p.id] = [at.dark(400, p.pts[0][1]), at.light(400, p.pts[0][1])];
      return { px, dark: pics.dark.faint, light: pics.light.faint };
    }""")
    check(col["px"]["ink"] == [[218, 218, 218], [27, 27, 27]], name + ": text colour of each picture: %s" % col["px"]["ink"])
    check(col["px"]["own"] == [[255, 0, 170], [255, 0, 170]] and col["px"]["none"][0] != [26, 26, 26], name + ": other variables: %s" % col["px"])
    check(col["dark"] == ["black"] and col["light"] == ["white"], name + ": low contrast is reported: %s %s" % (col["dark"], col["light"]))
    # Like on the card: fixed colours stay, a pipe that turns at the port stays upright.
    like = page.evaluate("""async () => {
      const { plan, at } = await draw({ options: { symbol_style: 'modern' },
        symbols: [{ id: 'hx', type: 'plate_heat_exchanger', x: 330, y: 135 }, { id: 'live', type: 'plate_heat_exchanger', x: 430, y: 135, entity: 'switch.hx' }, { id: 'k', type: 'fireplace_water', x: 80, y: 120 }],
        pipes: [{ id: 'a', medium: 'return', points: [[120, 130], [120, 160]] }, { id: 'b', medium: 'return', points: [[310, 160], [120, 160]] }] });
      const px = (id, x, y) => { const s = plan.art.symbols.find((q) => q.id === id); return at.dark(s.x + x * plan.scale, s.y + y * plan.scale); };
      const a = plan.art.pipes[0].draw, b = plan.art.pipes[1].draw;
      return { hot: px('hx', -10.5, -26), cool: px('hx', 10.5, 26), bar: px('hx', 0, 0), liveHot: px('live', -10.5, -26), liveBar: px('live', 0, 0),
        upright: a[a.length - 1][0] === a[a.length - 2][0], corner: b[b.length - 1][0] === a[a.length - 1][0] };
    }""")
    check(like["hot"][0] > like["hot"][2] + 80 and like["cool"][2] > like["cool"][0] + 80 and like["bar"][1] > like["bar"][0] + 60, name + ": fixed colours of a symbol stay: %s" % like)
    check(like["liveHot"] == like["hot"] and like["liveBar"] == like["bar"], name + ": without a state a live symbol has its own colours too: %s" % like)
    check(like["upright"] and like["corner"], name + ": pipe turns at the port without a slant or an extra piece: %s" % like)
    # The tinted picture is the same as the drawing made with that state colour.
    tint = page.evaluate("""async () => {
      const out = [];
      for (const symbol_style of ['flat', 'modern', 'illustrated']) {
        const raw = { options: { symbol_style }, symbols: [
          { id: 'sz', type: 'pump', x: 100, y: 100, entity: 'switch.a' }, { id: 'k', type: 'fireplace_water', x: 220, y: 100, rotation: 90, entity: 'switch.b', manual: { entity: 'input_boolean.m' } },
          { id: 'fix', type: 'pump', x: 100, y: 200 }, { id: 't', type: 'boiler_gas', x: 340, y: 120, entity: 'switch.c' }], pipes: [{ id: 'p', points: [[120, 100], [190, 100]] }] };
        const { plan, pics } = await draw(raw);
        const on = { state: 'on', attributes: {} }, off = { state: 'off', attributes: {} };
        const states = { 'switch.a': on, 'switch.b': off, 'switch.c': { state: 'odd', attributes: {} }, 'input_boolean.m': on };
        for (const look of ['dark', 'light']) {
          const paint = { sz: pics[look].colors.r, k: pics[look].colors.x };
          const { colors } = dspColors(plan, document.body, look);
          const { svg, pipes, color } = dspBuildSvg(plan, look, colors);
          document.body.appendChild(svg);
          dspCut(plan, svg, pics[look].ends.cuts);
          dspDrawPipes(plan, pipes, color, DSP_THEME[look].bg);
          for (const id of Object.keys(paint)) { const g = svg.querySelector('[data-id="' + id + '"]'); g.style.setProperty('--hd-act', paint[id]); g.style.color = paint[id]; }
          const want = (await dspRaster(plan, new XMLSerializer().serializeToString(svg))).ctx.getImageData(0, 0, plan.width, plan.height).data;
          svg.remove();
          const img = new Image(); img.src = displayTinted(plan, pics, look, states); await img.decode();
          const c = document.createElement('canvas'); c.width = plan.width; c.height = plan.height;
          const x = c.getContext('2d'); x.drawImage(img, 0, 0);
          const got = x.getImageData(0, 0, plan.width, plan.height).data;
          let worst = 0, changed = 0;
          for (let i = 0; i < got.length; i++) { worst = Math.max(worst, Math.abs(got[i] - want[i])); if (Math.abs(got[i] - pics[look].data[i]) > 20) changed++; }
          out.push([symbol_style, look, worst, changed > 200, pics.mask.bytes < 262144, /^#[0-9a-f]{6}$/.test(paint.sz), Object.keys(pics[look].colors).length]);
        }
      }
      return out;
    }""")
    check(len(tint) == 6 and all(q[2] <= 4 and q[3:] == [True, True, True, 13] for q in tint), name + ": state colours as drawn by the card: %s" % tint)
    # A label lying on a symbol stays whole when the symbol takes a state colour.
    over = page.evaluate("""async () => {
      const out = [];
      const { plan } = await draw({ options: { symbol_style: 'flat' }, symbols: [{ id: 'sz', type: 'pump', x: 100, y: 100, entity: 'switch.a' }], texts: [{ x: 200, y: 200, text: 'MMMM' }] });
      const states = { 'switch.a': { state: 'on', attributes: {} } };
      const b = plan.art.symbols[0].box, label = Object.assign({}, plan.art.texts[0], { x: b.x0, y: (b.y0 + b.y1) / 2 + 5 });
      const read = async (url) => {
        const img = new Image(); img.src = url; await img.decode();
        const c = document.createElement('canvas'); c.width = plan.width; c.height = plan.height;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x;
      };
      for (const look of ['dark', 'light']) {
        plan.art.texts = [];
        const bare = await displayRender(plan, document.body, () => true);
        const want = await read(displayTinted(plan, bare, look, states));
        const before = want.getImageData(0, 0, plan.width, plan.height).data;
        plan.art.texts = [label];
        dspDrawTexts(plan, want, look);
        const good = want.getImageData(0, 0, plan.width, plan.height).data;
        const pics = await displayRender(plan, document.body, () => true);
        const got = (await read(displayTinted(plan, pics, look, states))).getImageData(0, 0, plan.width, plan.height).data;
        let worst = 0, crossed = 0;
        for (let i = 0; i < got.length; i++) { worst = Math.max(worst, Math.abs(got[i] - good[i])); if (i % 4 === 0 && bare.mask.data[i] > 100 && Math.abs(good[i] - before[i]) > 20) crossed++; }
        out.push([look, worst, crossed]);
      }
      return out;
    }""")
    check(len(over) == 2 and all(q[1] <= 6 and q[2] > 10 for q in over), name + ": a label over a coloured symbol stays whole: %s" % over)
    # Text of an own symbol stays inside it, whatever its anchor, and control characters do no harm.
    own = page.evaluate("""async () => {
      const res = { out: [], upright: 0 };
      const svg = "<svg viewBox='0 0 100 40'><rect x='1' y='1' width='98' height='38' fill='none' stroke='#888'/><text x='6' y='26' font-size='16' fill='#888'>ABC\u0007DEF</text></svg>";
      const def = { id: 'felirat', name: 'F', width: 100, height: 40, svg };
      for (const [rotation, mirror] of [[0, false], [180, false], [0, true], [180, true]]) {
        const { config } = normalizeConfig({ custom_symbols: [def], symbols: [{ id: 's', type: 'custom_felirat', x: 100, y: 100, rotation, mirror }] });
        const plan = displayCompile(config, { width: 800, height: 480, decimal: ',', states: {} });
        const { svg: pic } = dspBuildSvg(plan, 'dark', {});
        document.body.appendChild(pic);
        dspUprightTexts(plan, pic);
        if (!/ABC\\u0007DEF/.test(pic.querySelector('text').textContent)) res.out.push('text');
        const t = pic.querySelector('text').getBoundingClientRect(), r = pic.querySelector('.p-symbols rect').getBoundingClientRect();
        const m = pic.querySelector('text').getScreenCTM();
        if (t.left < r.left - 1 || t.right > r.right + 1 || t.top < r.top - 1 || t.bottom > r.bottom + 1) res.out.push([rotation, mirror]);
        if (m.a > 0 && m.d > 0) res.upright++;
        pic.remove();
        const done = await displayRender(plan, document.body);
        res.bytes = done.dark.bytes;
      }
      return res;
    }""")
    check(own["out"] == [] and own["upright"] == 4 and own["bytes"] > 1000, name + ": text of an own symbol: %s" % own)
    page.close()


def test_send_budget_fmt(browser, base):
    # The byte budget follows the format of the integration (#82)
    name = "send budget by fmt"
    print(name)
    for fmt, dropped in [(3, 1), (2, 0)]:
        p = Page(browser, base, (1366, 900))
        p.open("harness.html", fixture="hybrid", editor="1")
        p.js("""(fmt) => {
          const H = window.harness;
          const labels = Array.from({ length: 87 }, (_, i) => ({ id: 'l' + i, x: 40 + (i % 10) * 125, y: 30 + Math.floor(i / 10) * 60, entity: 'sensor.a' + i }));
          const pipes = [0, 1, 2, 3].map((i) => ({ id: 'p' + i, points: [[20, 620 + i * 40], [640, 620 + i * 40], [640, 640 + i * 40], [1260, 640 + i * 40]], flow: 'switch.f' + i }));
          H.editor.setConfig({ type: 'custom:hvac-drawer-card', schema: 1, canvas: { width: 1280, height: 800 }, labels, pipes,
            symbols: [{ id: 'sz', type: 'pump', x: 1200, y: 760, entity: 'switch.sz' }] });
          const callWS = () => Promise.resolve({ version: '0.3.0', fmt, max_slots: 120, schematics: [] });
          H.hass = Object.assign({}, H.hass, { user: { id: 'user-1', name: 'Tester', is_admin: true }, callWS });
          H.editor.hass = H.hass;
        }""", fmt)
        ed_open(p)
        p.page.locator('hvac-drawer-card-editor button[data-act="send"]').click()
        send_code(p, "ready")
        got = p.page.locator(SEND + ' .send-warns li[data-code="flow_second"]').count()
        check(got == dropped, name + ": fmt %d, second arrows left out %d times" % (fmt, got))
        check(not p.errors, name + ": console errors: %s" % p.errors)
        p.close()


def test_send_large(browser, base):
    name = "send large"
    print(name)
    with open(os.path.join(ROOT, "test", "fixtures", "display-big.js"), encoding="utf-8") as fh:
        fixture = fh.read()
    for valued, code in [(50, "ready"), (125, "too_long")]:
        p = Page(browser, base, (1366, 860))
        p.page.add_init_script(fixture + "\nHD_FIXTURES.big500 = { config: HD_FIXTURES.big(500, %d), states: {} };" % valued)
        p.open("harness.html", fixture="big500", theme="light", editor="1", lang="hu")
        p.js(WS_MOCK, "ok")
        ed_open(p)
        p.js("() => new Promise((ok) => requestIdleCallback(() => ok(true), { timeout: 5000 }))")
        p.js("() => { window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: 'longtask' }); }")
        got = p.js("""(code) => new Promise((ok) => {
          const root = document.querySelector('hvac-drawer-card-editor').shadowRoot;
          const start = performance.now();
          const look = () => {
            const i = root.querySelector('.send-info');
            if (i && i.getAttribute('data-code') === code) setTimeout(() => ok({ total: Math.round(performance.now() - start), long: window.__long }), 100);
            else if (performance.now() - start > 60000) ok({ total: 60000, long: window.__long, code: i && i.getAttribute('data-code') });
            else setTimeout(look, 5);
          };
          root.querySelector('button[data-act="send"]').click();
          look();
        })""", code)
        got["total"] -= 100
        print("  500 elements, %d values: %d ms until '%s', blocks over 50 ms: %s" % (valued, got["total"], code, got["long"]))
        # Wide limits for slow machines.
        check(got["total"] < 6000, name + ": time %s" % got)
        check(max(got["long"] or [0]) < 300, name + ": longest block %s" % got["long"])
        if code == "ready":
            check(p.page.locator(SEND + ' li[data-code="search_limited"]').count() == 1, name + ": simplified search is reported")
        else:
            check("3179" in p.page.locator(SEND + " .send-info").text_content() and p.page.locator(SEND + " .send-go").is_disabled(), name + ": refused with the reason")
        check(not p.errors, name + ": console errors: %s" % p.errors)
        p.close()


def test_send_dialog_ux(browser, base):
    """Issue #41: quick sizes, value width forecast, difference to the drawing sent earlier."""
    name = "send dialog ux"
    print(name)
    for width, theme, lang in [(1366, "light", "hu"), (390, "dark", "en")]:
        tag = "%s (%dpx %s %s)" % (name, width, theme, lang)
        p = send_open(browser, base, "known", width, theme, lang)
        send_code(p, "ready")
        panel = p.page.locator(SEND)
        presets = panel.locator(".send-preset")
        check(presets.count() == 4, tag + ": four quick sizes")
        check([presets.nth(i).get_attribute("data-size") for i in range(4)] == ["1228x685", "480x480", "800x480", "1280x800"], tag + ": quick sizes in order")
        check(presets.nth(0).get_attribute("aria-pressed") == "true" and presets.nth(2).get_attribute("aria-pressed") == "false", tag + ": default size marked")
        check("1228 × 685" in panel.locator(".send-size strong").text_content(), tag + ": empty tile size highlighted in the help")
        check(panel.locator(".send-presets").get_attribute("role") == "group", tag + ": quick sizes are a group")
        box = panel.bounding_box()
        check(box["width"] <= width and panel.evaluate("el => el.scrollWidth <= el.clientWidth"), tag + ": no horizontal overflow")
        # Difference: the earlier drawing had 1 value and 1 tap area at the same size.
        diff = panel.locator(".send-diff")
        check(diff.is_visible(), tag + ": difference shown for an existing slug")
        words = ("érték", "kapcsoló", "Változás") if lang == "hu" else ("value", "switch", "Changes")
        txt = diff.text_content()
        check(all(w in txt for w in words) and "+1" in txt and "+12" in txt, tag + ": counts per kind: %r" % txt)
        check(("méret" if lang == "hu" else "size ") not in txt, tag + ": no size change yet")
        # A quick size fills the fields and redraws.
        presets.nth(2).click()
        p.page.wait_for_function("() => { const q = %s.sendPanel; return q.pics && q.pics.dark.width === 800 && q.pics.dark.height === 480; }" % STUDIO)
        send_code(p, "ready")
        check(panel.locator('input[data-f="send.width"]').input_value() == "800" and panel.locator('input[data-f="send.height"]').input_value() == "480", tag + ": quick size fills the fields")
        check(presets.nth(2).get_attribute("aria-pressed") == "true" and presets.nth(0).get_attribute("aria-pressed") == "false", tag + ": pressed quick size follows")
        check("1228 × 685 → 800 × 480" in diff.text_content(), tag + ": size change in the difference: %r" % diff.text_content())
        # Typing another size: no quick size pressed.
        wi = panel.locator('input[data-f="send.width"]')
        wi.fill("801")
        wi.dispatch_event("change")
        p.page.wait_for_function("() => { const q = %s.sendPanel; return q.pics && q.pics.dark.width === 801; }" % STUDIO)
        check(panel.locator('.send-preset[aria-pressed="true"]').count() == 0, tag + ": custom size presses none")
        presets.nth(0).click()
        p.page.wait_for_function("() => { const q = %s.sendPanel; return q.pics && q.pics.dark.width === 1228; }" % STUDIO)
        send_code(p, "ready")
        check(panel.locator('.send-warns li[data-code^="value_"]').count() == 0, tag + ": no value warning for the sample drawing")
        # A much wider value than at layout time: a warning, sending is not blocked.
        p.js("""() => { const H = window.harness; const states = Object.assign({}, H.hass.states, { 'sensor.tarolo_homerseklet': { state: '-12345.6', attributes: { unit_of_measurement: '°C' } } });
          H.hass = Object.assign({}, H.hass, { states }); H.editor.hass = H.hass; }""")
        p.page.wait_for_selector(SEND + ' .send-warns li[data-code^="value_"]')
        li = panel.locator('.send-warns li[data-code^="value_"]').first
        check(("-12345,6 °C" if lang == "hu" else "-12345.6 °C") in li.text_content() and "sensor.tarolo_homerseklet" in li.text_content(), tag + ": value warning names the value: %r" % li.text_content())
        check(panel.locator(".send-value-note").count() == 1 and "Roboto" in panel.locator(".send-value-note").text_content(), tag + ": the estimate is explained")
        check(panel.locator(".send-go").is_enabled(), tag + ": warning does not block sending")
        # A new name (new slug): nothing to compare.
        nm = panel.locator('input[data-f="send.name"]')
        nm.fill("Masik rajz")
        send_code(p, "ready")
        check(not diff.is_visible(), tag + ": no difference for a new slug")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        p.close()

    # The earlier drawing's image entity is missing: only the size and the name.
    tag = name + " (no attributes)"
    p = send_open(browser, base, "known")
    p.js("() => { const H = window.harness; const states = Object.assign({}, H.hass.states); delete states['image.tanmuhely_futes']; H.hass = Object.assign({}, H.hass, { states }); H.editor.hass = H.hass; }")
    send_code(p, "ready")
    p.page.wait_for_selector(SEND + " .send-diff [data-layout=unknown]")
    diff = p.page.locator(SEND + " .send-diff")
    check(diff.is_visible() and diff.locator("[data-layout=unknown]").count() == 1 and "csak a méret" in diff.text_content(), tag + ": limitation told: %r" % diff.text_content())
    check(not p.errors, tag + ": console errors: %s" % p.errors)
    p.close()


def test_send_panel_state(browser, base):
    name = "send panel state"
    print(name)
    p = send_open(browser, base, "few_slots")
    p.page.wait_for_function("() => { const q = %s.sendPanel; return q.plan && q.check && q.plan.slots.length === 5; }" % STUDIO, timeout=10000)
    send_code(p, "ready")
    check(p.page.locator(SEND + ' li[data-code="slot_limit"]').count() == 1, name + ": left out elements are listed")
    p.page.locator(SEND + " .send-go").click()
    p.page.locator(SEND + " .send-entity").wait_for()
    check(p.js("window.__ws.find((m) => m.type === 'hvac_drawer/publish').slots.length") == 5, name + ": limit of the integration is kept")
    p.close()

    p = send_open(browser, base, "slow")
    send_code(p, "ready")
    panel = p.page.locator(SEND)
    nm = panel.locator('input[data-f="send.name"]')
    family = "\U0001F468\u200d\U0001F469\u200d\U0001F467"
    for raw, want in [("a" * 59 + "\U0001F525" + "b", "a" * 59 + "\U0001F525"), ("a" * 60 + "\U0001F525", "a" * 60), ("a" * 57 + family, "a" * 57), ("x\u0007y\u0085z", "x y z")]:
        p.js("([v]) => { const i = document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelector('input[data-f=\"send.name\"]'); i.value = v; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }", [raw])
        got = p.js("%s.sendPanel.name" % STUDIO)
        check(got == want and nm.input_value() == want, name + ": name %r -> %r" % (raw, got))
    count = "window.__ws.filter((m) => m.type === 'hvac_drawer/publish').length"
    opener = p.page.locator('hvac-drawer-card-editor button[data-act="send"]')
    for err, words in [(None, "image.x_y_z"), ({"code": "too_big", "message": "x"}, "túl nagy")]:
        before = p.js(count)
        panel.locator(".send-go").click()
        check(p.js(count) == before + 1 and panel.locator(".send-go").is_disabled(), name + ": sending")
        p.page.keyboard.press("Escape")
        check(panel.count() == 0, name + ": closed while sending")
        opener.click()
        p.page.wait_for_function("() => { const q = %s.sendPanel; return q.pics && q.check; }" % STUDIO)
        check(panel.locator(".send-go").is_disabled() and "x y z" in panel.locator(".msg").text_content(), name + ": reopened: still sending, no second one")
        if err:
            p.page.keyboard.press("Escape")  # the answer arrives while the panel is closed
            p.js("(e) => window.__answer(e)", err)
            opener.click()
        else:
            p.js("() => window.__answer()")
        p.page.wait_for_function("(w) => document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelector('.send .msg').textContent.includes(w)", arg=words)
        send_code(p, "ready")
        check(p.js(count) == before + 1 and panel.locator(".send-go").is_enabled(), name + ": result shown after reopening, can send again")
        nm.fill("x y z")
    # The answer is lost while the panel stays open: the button comes back by itself.
    p.page.clock.install()
    panel.locator(".send-go").click()
    p.page.clock.run_for(119000)
    check(panel.locator(".send-go").is_disabled(), name + ": waits two minutes for the answer")
    p.page.clock.run_for(1500)
    check(panel.locator(".send-go").is_enabled() and "Két percen belül" in panel.locator(".msg").text_content(), name + ": can send again after a lost answer, without reopening")
    p.js("() => window.__answer()")
    p.page.wait_for_function("() => document.querySelector('hvac-drawer-card-editor').shadowRoot.querySelector('.send .msg').textContent.includes('image.x_y_z')")
    check(panel.locator(".send-go").is_enabled(), name + ": late answer is still shown")
    check(not p.errors, name + ": console errors: %s" % p.errors)
    p.close()


def test_sparkline(browser, base):
    name = "sparkline"
    print(name)
    for width, theme in ((390, "light"), (1366, "dark")):
        p = Page(browser, base, (width, 800))
        p.open("harness.html", theme=theme, lang="hu")
        info = p.js("""() => {
            const card = document.querySelector('hvac-drawer-card');
            let wsCalls = 0;
            const nowSec = Math.floor(Date.now() / 1000);
            const states = {
                'sensor.puffer_felso_homerseklet': {
                    entity_id: 'sensor.puffer_felso_homerseklet',
                    state: '58.4',
                    attributes: { friendly_name: 'Puffer felső', unit_of_measurement: '°C' },
                    last_changed: new Date().toISOString(),
                    last_updated: new Date().toISOString(),
                },
                'sensor.puffer_also_homerseklet': {
                    entity_id: 'sensor.puffer_also_homerseklet',
                    state: '42.0',
                    attributes: { friendly_name: 'Puffer alsó', unit_of_measurement: '°C' },
                    last_changed: new Date().toISOString(),
                    last_updated: new Date().toISOString(),
                },
            };
            card.setConfig({
                type: 'custom:hvac-drawer-card',
                schema: 1,
                canvas: { width: 400, height: 160 },
                labels: [
                    { id: 'l1', x: 160, y: 60, entity: 'sensor.puffer_felso_homerseklet', precision: 1, sparkline: true },
                    { id: 'l2', x: 160, y: 110, entity: 'sensor.puffer_also_homerseklet', precision: 1, sparkline: { hours: 12, width: 60, height: 18, position: 'below' } },
                ],
            });
            const makeHass = (st) => ({
                locale: { language: 'hu', number_format: 'comma_decimal' },
                states: st,
                callWS: (msg) => {
                    wsCalls++;
                    if (msg.type === 'history/history_during_period') {
                        return Promise.resolve({
                            'sensor.puffer_felso_homerseklet': [
                                { s: '50.0', lu: nowSec - 20 * 3600 },
                                { s: '54.2', lu: nowSec - 10 * 3600 },
                                { s: '58.4', lu: nowSec - 600 },
                            ],
                            'sensor.puffer_also_homerseklet': [
                                { s: '38.0', lu: nowSec - 10 * 3600 },
                                { s: '42.0', lu: nowSec - 600 },
                            ],
                        });
                    }
                    return Promise.resolve({});
                },
            });
            card.hass = makeHass(states);
            return new Promise((resolve) => setTimeout(() => {
                const sr = card.shadowRoot;
                const sp1 = sr.querySelector('.lbl-spark[data-for="l1"]');
                const sp2 = sr.querySelector('.lbl-spark[data-for="l2"]');
                const d1Before = sp1 ? sp1.querySelector('.spark-line').getAttribute('d') : '';
                const aria1 = sr.querySelector('.lbl[data-id="l1"]').getAttribute('aria-label') || '';
                const hidden1 = sp1 ? sp1.getAttribute('aria-hidden') : '';
                const has1 = sp1 ? sp1.getAttribute('data-has') : '';
                const has2 = sp2 ? sp2.getAttribute('data-has') : '';
                const wsAfterInit = wsCalls;
                const nextStates = Object.assign({}, states, {
                    'sensor.puffer_felso_homerseklet': Object.assign({}, states['sensor.puffer_felso_homerseklet'], { state: '65.0' }),
                });
                card.hass = makeHass(nextStates);
                const d1After = sp1 ? sp1.querySelector('.spark-line').getAttribute('d') : '';
                const wsAfterUpdate = wsCalls;
                const lastUpdated = (card._stats && card._stats.lastUpdated) || [];
                const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
                resolve({ d1Before, d1After, aria1, hidden1, has1, has2, wsAfterInit, wsAfterUpdate, lastUpdated, overflow });
            }, 80));
        }""")
        tag = "%s %dpx %s" % (name, width, theme)
        check(info["has1"] == "1" and info["has2"] == "1", tag + ": sparklines rendered")
        check(info["hidden1"] == "true", tag + ": sparkline aria-hidden")
        check("58,4" in info["aria1"] or "58.4" in info["aria1"], tag + ": label aria-label preserved")
        check(info["wsAfterInit"] == 1 and info["wsAfterUpdate"] == 1, tag + ": callWS throttled to 1 call (%s/%s)" % (info["wsAfterInit"], info["wsAfterUpdate"]))
        check(info["d1Before"] and info["d1After"] and info["d1Before"] != info["d1After"], tag + ": live update appends point")
        check(info["lastUpdated"] == ["l1"], tag + ": partial update touches only l1 (%s)" % info["lastUpdated"])
        check(not info["overflow"], tag + ": no horizontal overflow")
        check(not p.errors, tag + ": console errors: %s" % p.errors)
        ext = [u for u in p.requests if not u.startswith(base)]
        check(not ext, tag + ": external requests: %s" % ext)
        p.close()

    # callWS error must leave the card and label intact, emit console.warn ONCE per card
    # with the command and safe error code (never raw message/entity), set a localized tooltip,
    # and produce zero console errors.
    p = Page(browser, base, (1366, 800))
    p.open("harness.html", theme="light", lang="en")
    err_info = p.js("""() => {
        const card = document.createElement('hvac-drawer-card');
        document.body.appendChild(card);
        card.setConfig({
            type: 'custom:hvac-drawer-card',
            schema: 1,
            canvas: { width: 400, height: 160 },
            labels: [{ id: 'l1', x: 160, y: 60, entity: 'sensor.puffer_felso_homerseklet', sparkline: true }],
        });
        let wsCalls = 0;
        const states = {
            'sensor.puffer_felso_homerseklet': {
                entity_id: 'sensor.puffer_felso_homerseklet',
                state: '55.0',
                attributes: { friendly_name: 'Buffer top', unit_of_measurement: '°C' },
            },
        };
        const makeHass = () => ({
            locale: { language: 'en', number_format: 'language' },
            states,
            callWS: () => {
                wsCalls++;
                return Promise.reject({ code: 'unknown_command', message: 'secret_detail_should_not_log' });
            },
        });
        card.hass = makeHass();
        return new Promise((resolve) => setTimeout(() => {
            // Trigger a second WS error on the same card without calling setConfig.
            card._sparkStore._throttleMs = 0;
            card.hass = makeHass();
            setTimeout(() => {
                const sr = card.shadowRoot;
                const lbl = sr.querySelector('.lbl[data-id="l1"]');
                const sp = sr.querySelector('.lbl-spark[data-for="l1"]');
                const spTitle = sp ? sp.querySelector('title') : null;
                resolve({
                    text: lbl ? lbl.textContent : '',
                    has: sp ? sp.getAttribute('data-has') : '',
                    title: spTitle ? spTitle.textContent : '',
                    wsCalls,
                });
            }, 60);
        }, 60));
    }""")
    check("55" in err_info["text"], name + " ws error (en): label intact")
    check(err_info["has"] == "0", name + " ws error (en): no sparkline drawn")
    check(err_info["wsCalls"] == 2, name + " ws error (en): two failing WS calls occurred (%s)" % err_info["wsCalls"])
    check(err_info["title"] == "History unavailable", name + " ws error (en): sparkline title=%r" % err_info["title"])
    check(len(p.warnings) == 1, name + " ws error (en): exactly one console.warn per card, got %s" % p.warnings)
    if p.warnings:
        w = p.warnings[0]
        check("history/history_during_period" in w and "unknown_command" in w,
              name + " ws error (en): warning includes command and code, got %r" % w)
        check("secret_detail_should_not_log" not in w and "sensor.puffer_felso_homerseklet" not in w,
              name + " ws error (en): warning omits raw message and entity, got %r" % w)
    check(not p.errors, name + " ws error (en): no console errors: %s" % p.errors)
    p.close()

    # Hungarian localized tooltip + synchronous throw in callWS
    p = Page(browser, base, (1366, 800))
    p.open("harness.html", theme="light", lang="hu")
    err_hu = p.js("""() => {
        const card = document.createElement('hvac-drawer-card');
        document.body.appendChild(card);
        card.setConfig({
            type: 'custom:hvac-drawer-card',
            schema: 1,
            canvas: { width: 400, height: 160 },
            labels: [{ id: 'l1', x: 160, y: 60, entity: 'sensor.puffer_felso_homerseklet', sparkline: true }],
        });
        card.hass = {
            locale: { language: 'hu', number_format: 'comma_decimal' },
            states: {
                'sensor.puffer_felso_homerseklet': {
                    entity_id: 'sensor.puffer_felso_homerseklet',
                    state: '55.0',
                    attributes: { friendly_name: 'Puffer felső', unit_of_measurement: '°C' },
                },
            },
            callWS: () => { throw new TypeError('sync boom'); },
        };
        const sr = card.shadowRoot;
        const sp = sr.querySelector('.lbl-spark[data-for="l1"]');
        const spTitle = sp ? sp.querySelector('title') : null;
        return {
            has: sp ? sp.getAttribute('data-has') : '',
            title: spTitle ? spTitle.textContent : '',
        };
    }""")
    check(err_hu["has"] == "0", name + " ws error (hu sync): no sparkline drawn")
    check(err_hu["title"] == "Az előzmény nem érhető el", name + " ws error (hu sync): sparkline title=%r" % err_hu["title"])
    check(len(p.warnings) == 1 and "history/history_during_period" in p.warnings[0] and "TypeError" in p.warnings[0],
          name + " ws error (hu sync): single warning with command and error name, got %s" % p.warnings)
    check(not p.errors, name + " ws error (hu sync): no console errors: %s" % p.errors)
    p.close()

    # 20 sparkline labels performance check.
    p = Page(browser, base, (1366, 800))
    p.open("harness.html", theme="light", lang="hu")
    perf = p.js("""() => {
        const card = document.querySelector('hvac-drawer-card');
        const labels = [];
        const states = {};
        const nowSec = Math.floor(Date.now() / 1000);
        const hist = {};
        for (let i = 0; i < 20; i++) {
            const eid = 'sensor.puffer_zona_' + i + '_homerseklet';
            labels.push({ id: 'l' + i, x: 80 + (i % 5) * 140, y: 40 + Math.floor(i / 5) * 60, entity: eid, sparkline: true });
            states[eid] = { entity_id: eid, state: String(40 + i), attributes: { unit_of_measurement: '°C' } };
            hist[eid] = [{ s: String(35 + i), lu: nowSec - 7200 }, { s: String(40 + i), lu: nowSec - 600 }];
        }
        card.setConfig({ type: 'custom:hvac-drawer-card', schema: 1, canvas: { width: 800, height: 320 }, labels });
        let calls = 0;
        const hassOf = (st) => ({
            locale: { language: 'hu', number_format: 'comma_decimal' },
            states: st,
            callWS: () => { calls++; return Promise.resolve(hist); },
        });
        card.hass = hassOf(states);
        const t0 = performance.now();
        for (let tick = 1; tick <= 10; tick++) {
            const eid = 'sensor.puffer_zona_' + (tick % 20) + '_homerseklet';
            const next = Object.assign({}, states, { [eid]: Object.assign({}, states[eid], { state: String(45 + tick * 0.5) }) });
            card.hass = hassOf(next);
        }
        const elapsed = performance.now() - t0;
        return { calls, elapsed };
    }""")
    check(perf["calls"] == 1, name + " perf: single WS call for 20 labels (%s)" % perf["calls"])
    check(perf["elapsed"] < 500, name + " perf: 10 updates under 500ms (%.1f ms)" % perf["elapsed"])
    check(not p.errors, name + " perf: no console errors: %s" % p.errors)
    p.close()

    # Issue #63: after initial load, no per-minute full-window refetch; after 15m, incremental start_time.
    p = Page(browser, base, (1366, 800))
    p.open("harness.html", theme="light", lang="hu")
    inc = p.js("""async () => {
        const origNow = Date.now;
        const H = 3600 * 1000;
        const MIN = 60 * 1000;
        let fakeNow = Date.UTC(2026, 11, 21, 12, 0, 0);
        const t0 = fakeNow;
        Date.now = () => fakeNow;
        try {
            const card = document.createElement('hvac-drawer-card');
            document.body.appendChild(card);
            card.setConfig({
                type: 'custom:hvac-drawer-card',
                schema: 1,
                canvas: { width: 400, height: 160 },
                labels: [
                    { id: 'l1', x: 160, y: 60, entity: 'sensor.puffer_felso_homerseklet', precision: 1, sparkline: { hours: 24 } },
                    { id: 'l2', x: 160, y: 110, entity: 'sensor.puffer_also_homerseklet', precision: 1, sparkline: { hours: 24 } },
                ],
            });
            const wsRequests = [];
            const makeHass = (val, val2) => ({
                locale: { language: 'hu', number_format: 'comma_decimal' },
                states: {
                    'sensor.puffer_felso_homerseklet': {
                        entity_id: 'sensor.puffer_felso_homerseklet',
                        state: String(val),
                        attributes: { friendly_name: 'Puffer felső', unit_of_measurement: '°C' },
                    },
                    'sensor.puffer_also_homerseklet': {
                        entity_id: 'sensor.puffer_also_homerseklet',
                        state: String(val2),
                        attributes: { friendly_name: 'Puffer alsó', unit_of_measurement: '°C' },
                    },
                },
                callWS: (msg) => {
                    wsRequests.push(msg);
                    if (wsRequests.length === 1) {
                        return Promise.resolve({
                            'sensor.puffer_felso_homerseklet': [
                                { s: '50.0', lu: (t0 - 20 * H) / 1000 },
                                { s: '55.0', lu: (t0 - 2 * H) / 1000 },
                            ],
                            'sensor.puffer_also_homerseklet': [
                                { s: '50.0', lu: (t0 - 30 * H) / 1000 },
                            ],
                        });
                    }
                    return Promise.resolve({
                        'sensor.puffer_felso_homerseklet': [
                            { s: '55.0', lu: t0 / 1000 },
                            { s: '59.0', lu: (t0 + 10 * MIN) / 1000 },
                        ],
                        'sensor.puffer_also_homerseklet': [
                            { s: '51.0', lu: (t0 + 5 * MIN) / 1000 },
                        ],
                    });
                },
            });
            const tick = () => new Promise((r) => setTimeout(r, 40));

            card.hass = makeHass('55.0', '50.0');
            await tick();
            const callsAfterInit = wsRequests.length;
            const firstStartMs = Date.parse(wsRequests[0].start_time);
            const sp = card.shadowRoot.querySelector('.lbl-spark[data-for="l1"]');
            const sp2 = card.shadowRoot.querySelector('.lbl-spark[data-for="l2"]');
            const dInit = sp ? sp.querySelector('.spark-line').getAttribute('d') : '';
            const d2Init = sp2 ? sp2.querySelector('.spark-line').getAttribute('d') : '';

            // +65s (past 60s throttle) and +5m: no redundant WS refetch, live state still updates sparkline.
            fakeNow = t0 + 65 * 1000;
            card.hass = makeHass('56.0', '50.0');
            await tick();
            const callsAfter1m = wsRequests.length;
            const dLive = sp ? sp.querySelector('.spark-line').getAttribute('d') : '';

            fakeNow = t0 + 5 * MIN;
            card.hass = makeHass('57.0', '51.0');
            await tick();
            const callsAfter5m = wsRequests.length;
            const d2Live = sp2 ? sp2.querySelector('.spark-line').getAttribute('d') : '';

            // +15m (SPARK_REFRESH_MS): second WS fetch is incremental (start_time === t0, not t0 + 15m - 24h).
            fakeNow = t0 + 15 * MIN;
            card.hass = makeHass('59.0', '51.0');
            await tick();
            const callsAfter15m = wsRequests.length;
            const secondStartMs = wsRequests.length >= 2 ? Date.parse(wsRequests[1].start_time) : 0;
            const dAfterInc = sp ? sp.querySelector('.spark-line').getAttribute('d') : '';
            const d2AfterInc = sp2 ? sp2.querySelector('.spark-line').getAttribute('d') : '';

            return {
                t0,
                firstSpanHours: (t0 - firstStartMs) / H,
                secondDeltaFromT0Ms: secondStartMs - t0,
                callsAfterInit,
                callsAfter1m,
                callsAfter5m,
                callsAfter15m,
                dInit,
                dLive,
                dAfterInc,
                d2Init,
                d2Live,
                d2AfterInc,
            };
        } finally {
            Date.now = origNow;
        }
    }""")
    check(inc["callsAfterInit"] == 1, name + " incremental: 1 initial WS call (%s)" % inc["callsAfterInit"])
    check(abs(inc["firstSpanHours"] - 24) < 0.01, name + " incremental: initial fetch spans 24h (%s)" % inc["firstSpanHours"])
    check(inc["callsAfter1m"] == 1 and inc["callsAfter5m"] == 1,
          name + " incremental: no refetch at +1m/+5m (%s/%s)" % (inc["callsAfter1m"], inc["callsAfter5m"]))
    check(inc["dInit"] and inc["dLive"] and inc["dInit"] != inc["dLive"],
          name + " incremental: live update redraws sparkline without WS refetch")
    check(inc["callsAfter15m"] == 2, name + " incremental: 2nd WS call at +15m (%s)" % inc["callsAfter15m"])
    check(inc["secondDeltaFromT0Ms"] == 0,
          name + " incremental: 2nd WS call start_time is previous sync time, not full 24h (delta=%sms)" % inc["secondDeltaFromT0Ms"])
    check(inc["dAfterInc"] and inc["dAfterInc"] != inc["dInit"], name + " incremental: sparkline updated after incremental merge")
    check(inc["d2Init"].startswith("M1.5 ") and inc["d2Live"].startswith("M1.5 ") and inc["d2AfterInc"].startswith("M1.5 "),
          name + " incremental: left anchor stays at left edge across live + incremental (init=%r, live=%r, inc=%r)" % (inc["d2Init"], inc["d2Live"], inc["d2AfterInc"]))
    check(not p.errors, name + " incremental: no console errors: %s" % p.errors)
    p.close()

    # Issue #65: detaching card during initial WS fetch and re-attaching must immediately refetch and render.
    p = Page(browser, base, (1366, 800))
    p.open("harness.html", theme="light", lang="hu")
    reconn = p.js("""async () => {
        const host = document.createElement('div');
        document.body.appendChild(host);
        const card = document.createElement('hvac-drawer-card');
        host.appendChild(card);
        const nowSec = Math.floor(Date.now() / 1000);
        const histPayload = {
            'sensor.puffer_felso_homerseklet': [
                { s: '50.0', lu: nowSec - 10 * 3600 },
                { s: '54.5', lu: nowSec - 3 * 3600 },
                { s: '58.4', lu: nowSec - 600 },
            ],
        };
        card.setConfig({
            type: 'custom:hvac-drawer-card',
            schema: 1,
            canvas: { width: 400, height: 160 },
            labels: [
                { id: 'l1', x: 160, y: 60, entity: 'sensor.puffer_felso_homerseklet', precision: 1, sparkline: { hours: 24 } },
            ],
        });
        let wsCalls = 0;
        let resolveFirst = null;
        card.hass = {
            locale: { language: 'hu', number_format: 'comma_decimal' },
            states: {
                'sensor.puffer_felso_homerseklet': {
                    entity_id: 'sensor.puffer_felso_homerseklet',
                    state: '58.4',
                    attributes: { friendly_name: 'Puffer felső', unit_of_measurement: '°C' },
                },
            },
            callWS: () => {
                wsCalls++;
                if (wsCalls === 1) {
                    return new Promise((resolve) => { resolveFirst = resolve; });
                }
                return Promise.resolve(histPayload);
            },
        };
        const tick = () => new Promise((r) => setTimeout(r, 40));
        const sp = () => card.shadowRoot.querySelector('.lbl-spark[data-for="l1"]');
        const pathD = () => {
            const el = sp();
            return el && el.querySelector('.spark-line') ? el.querySelector('.spark-line').getAttribute('d') || '' : '';
        };

        const wsAfterMount = wsCalls;
        // Detach card while the first WS request is still pending.
        card.remove();
        // Resolve stale first response while detached: must be discarded.
        resolveFirst(histPayload);
        await tick();
        const hasAfterStale = sp() ? sp().getAttribute('data-has') : '';
        const dAfterStale = pathD();

        // Re-attach immediately (well inside the 60s throttle window).
        host.appendChild(card);
        await tick();
        const wsAfterReconnect = wsCalls;
        const hasAfterReconnect = sp() ? sp().getAttribute('data-has') : '';
        const dAfterReconnect = pathD();
        return {
            wsAfterMount,
            hasAfterStale,
            dAfterStale,
            wsAfterReconnect,
            hasAfterReconnect,
            dAfterReconnect,
        };
    }""")
    check(reconn["wsAfterMount"] == 1, name + " reconnect: initial WS call fired (%s)" % reconn["wsAfterMount"])
    check(reconn["hasAfterStale"] == "0" and reconn["dAfterStale"] == "",
          name + " reconnect: stale response discarded while detached (%s, %r)" % (reconn["hasAfterStale"], reconn["dAfterStale"]))
    check(reconn["wsAfterReconnect"] == 2, name + " reconnect: immediate 2nd WS call on re-attach (%s)" % reconn["wsAfterReconnect"])
    check(reconn["hasAfterReconnect"] == "1" and bool(reconn["dAfterReconnect"]),
          name + " reconnect: sparkline rendered after re-attach (has=%s, d=%r)" % (reconn["hasAfterReconnect"], reconn["dAfterReconnect"]))
    check(not p.errors, name + " reconnect: no console errors: %s" % p.errors)
    p.close()


def main():
    srv = start_server()
    base = "http://127.0.0.1:%d" % srv.server_address[1]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            test_render_matrix(browser, base)
            test_formatter_swap(browser, base)
            test_ack_reattach(browser, base)
            test_actions_new(browser, base)
            test_actions_old(browser, base)
            test_states(browser, base)
            test_motion(browser, base)
            test_broken(browser, base)
            test_show_unavailable(browser, base)
            test_double_tap(browser, base)
            test_gallery(browser, base)
            test_alarms(browser, base)
            test_editor(browser, base)
            test_editor_touch(browser, base)
            test_studio_formatter_swap(browser, base)
            test_editor_big_svg(browser, base)
            test_editor_review_fixes(browser, base)
            test_editor_help(browser, base)
            test_custom_symbols(browser, base)
            test_editor_tessera_export(browser, base)
            test_send_to_display(browser, base)
            test_send_pictures(browser)
            test_send_panel_state(browser, base)
            test_send_dialog_ux(browser, base)
            test_send_budget_fmt(browser, base)
            test_send_large(browser, base)
            test_performance_stress(browser, base)
            test_accessibility(browser, base)
            test_symbol_style(browser, base)
            test_mode_tile(browser, base)
            test_manifold_circuits(browser, base)
            test_sensor_probe(browser, base)
            test_sparkline(browser, base)
            if UPDATE:
                screenshots(browser, base)
        finally:
            browser.close()
    srv.shutdown()
    print("browser checks: %d, failures: %d" % (checks, len(failures)))
    for f in failures:
        print(" - " + f)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
