#!/usr/bin/env python3
"""Browser tests (Playwright for Python, headless Chromium).

Serves the repository root over http://127.0.0.1:<random port>, loads
test/harness.html and test/gallery.html with a mock hass object and checks
rendering, actions, diff updates, error handling and the no-network rule.

Usage: python3 test/browser_test.py [--update-screenshots]
Exit code is non-zero when any check fails.
"""
import functools
import http.server
import os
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
        self.requests = []
        self.dialogs = []
        self.dialog_accept = False
        self.page.on("console", lambda m: self.errors.append("console: " + m.text) if m.type == "error" else None)
        self.page.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.page.on("request", lambda r: self.requests.append(r.url))
        self.page.on("dialog", self._on_dialog)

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
    # keyboard
    p.clear_log()
    sym(p, "k1").focus()
    p.page.keyboard.press("Enter")
    check([e["type"] for e in p.log()][:1] == ["callService"], "Enter -> callService")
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
    check("AI" in text or "MI" in text, "AI notice in error panel")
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
        check(n_cards == n_types == 58, name + ": 58 cards, got %d/%d" % (n_cards, n_types))
        n_sym = p.js("[...document.querySelectorAll('hvac-drawer-card')].reduce((a, c) => a + c.shadowRoot.querySelectorAll('.sym').length, 0)")
        check(n_sym == n_cards * 10, name + ": %d symbols, got %d" % (n_cards * 10, n_sym))
        check(not p.js("document.documentElement.scrollWidth > window.innerWidth"), name + ": horizontal overflow")
        check(not p.errors, name + ": errors %s" % p.errors)
        if UPDATE:
            out = os.path.join(ROOT, "docs", "img", "symbols", "gallery-%s.png" % theme)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            p.page.screenshot(path=out, full_page=True)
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


def screenshots(browser, base):
    for theme in THEMES:
        p = Page(browser, base, (1200, 900))
        p.open("harness.html", fixture="hybrid", theme=theme)
        out = os.path.join(ROOT, "docs", "img", "example-hybrid-%s.png" % theme)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        p.page.locator("hvac-drawer-card").screenshot(path=out)
        print("wrote " + os.path.relpath(out, ROOT))
        p.close()


def main():
    srv = start_server()
    base = "http://127.0.0.1:%d" % srv.server_address[1]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            test_render_matrix(browser, base)
            test_actions_new(browser, base)
            test_actions_old(browser, base)
            test_states(browser, base)
            test_motion(browser, base)
            test_broken(browser, base)
            test_show_unavailable(browser, base)
            test_double_tap(browser, base)
            test_gallery(browser, base)
            test_alarms(browser, base)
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
