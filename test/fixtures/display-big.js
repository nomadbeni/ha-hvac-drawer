// Test fixture with fictional data only: a drawing of any size for the speed tests of
// the display export. `valued` of the labels have an entity, the others are captions.
(function () {
  const fx = (window.HD_FIXTURES = window.HD_FIXTURES || {});
  const kinds = ["pump", "valve_2way_motor", "radiator", "dhw_tank", "temp_sensor", "valve_3way_mix", "fan", "buffer_tank"];
  fx.big = function (total, valued) {
    const n = Math.floor(total / 4);
    const cols = Math.ceil(Math.sqrt(n * 1.8));
    const at = (i) => [100 + (i % cols) * 150, 100 + Math.floor(i / cols) * 150];
    const c = { type: "custom:hvac-drawer-card", schema: 1, title: "Nagy rajz", options: { symbol_style: "modern" }, symbols: [], pipes: [], texts: [], labels: [] };
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i);
      c.symbols.push({ id: "s" + i, type: kinds[i % kinds.length], x: x, y: y, rotation: (i % 4) * 90 });
      c.pipes.push({ id: "p" + i, medium: i % 2 ? "return" : "supply", points: i % 2 ? [[x + 20, y], [x + 75, y], [x + 75, y + 150]] : [[x + 20, y], [x + 130, y]] });
      c.texts.push({ id: "t" + i, x: x, y: y - 45, text: "Elem " + i, anchor: "middle" });
      c.labels.push(i < valued ? { id: "l" + i, x: x, y: y + 50, entity: "sensor.m" + i, precision: 1, suffix: "°C" } : { id: "l" + i, x: x, y: y + 50, suffix: "kör " + i });
    }
    c.canvas = { width: 100 + cols * 150, height: 100 + Math.ceil(n / cols) * 150 };
    return c;
  };
})();
