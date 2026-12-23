// Cinder Crates and the six original items inside them. Pickups sit on
// the racing line in rows of three; the roulette favours whoever is
// losing, so last place is never a dead race.
(function (g) {
  "use strict";
  var ITEMS = [
    { id: "spark",  name: "Spark Pod",    icon: "✦", color: "#4DF0FF", weight: 30 },
    { id: "slick",  name: "Slag Slick",   icon: "●", color: "#3B2B4F", weight: 26 },
    { id: "geyser", name: "Geyser Coil",  icon: "≋", color: "#7BE0C3", weight: 16 },
    { id: "magnet", name: "Magnet Mine",  icon: "◎", color: "#FF5D8F", weight: 12 },
    { id: "wall",   name: "Bramble Wall", icon: "♣", color: "#8FE33C", weight: 8 },
    { id: "comet",  name: "Comet Charge", icon: "☄", color: "#FFD23F", weight: 8 }
  ];
  function crateRows() {
    var rows = [], n = g.Track.SAMPLES.length;
    [0.06, 0.3, 0.52, 0.74, 0.9].forEach(function (f) {
      var idx = (g.Track.START + Math.round(n * f)) % n;
      [-46, 0, 46].forEach(function (lat) {
        var p = g.Track.at(idx, lat);
        rows.push({ x: p.x, y: p.y, taken: 0, spin: lat });
      });
    });
    return rows;
  }
  function boostPads() {
    var pads = [], n = g.Track.SAMPLES.length;
    [0.18, 0.44, 0.66, 0.84].forEach(function (f) {
      var idx = (g.Track.START + Math.round(n * f)) % n;
      var p = g.Track.at(idx, f > 0.5 ? -30 : 30);
      pads.push({ x: p.x, y: p.y, angle: p.angle });
    });
    return pads;
  }
  function roll(place, rng) {
    var pool = ITEMS.map(function (it) {
      var w = it.weight;
      if (place >= 6 && (it.id === "comet" || it.id === "magnet")) w *= 2.6;
      if (place <= 2 && it.id === "comet") w *= 0.25;
      return { it: it, w: w };
    });
    var total = pool.reduce(function (s, p) { return s + p.w; }, 0);
    var r = (rng || Math.random)() * total;
    for (var i = 0; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) return pool[i].it; }
    return ITEMS[0];
  }
  g.Items = { ITEMS: ITEMS, crateRows: crateRows, boostPads: boostPads, roll: roll };
  if (typeof module !== "undefined") module.exports = g.Items;
})(typeof window !== "undefined" ? window : globalThis);
