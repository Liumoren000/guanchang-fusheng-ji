const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const game = vm.runInNewContext(
  ["story", "engine"].map((name) => fs.readFileSync("river/" + name + ".js", "utf8")).join("\n") +
    "\n;({begin,settle,advance,visit,locked,cases,echoes,optionsFor})",
);
let seed = 42;
function random(n) {
  seed = (seed * 16807) % 2147483647;
  return seed % n;
}
const paths = new Map(),
  seen = new Set();
for (let t = 0; t < 10000; t++) {
  let s = game.begin("林川", random(3));
  while (s.end === null) {
    const year = Math.floor(s.turn / 4);
    if (!s.visits.length && random(3) > 0) game.visit(s, random(3));
    if (random(2)) game.visit(s, random(3));
    const opts = game.optionsFor(s);
    const possible = opts.map((_, i) => i).filter((i) => !game.locked(s, opts[i]));
    assert(possible.length);
    const pick = possible[random(possible.length)];
    seen.add(s.turn + "-" + pick);
    game.settle(s, pick);
    assert.equal(s.log.length, s.turn + 1);
    assert(s.stats.every((n) => Number.isFinite(n) && n >= 0));
    game.advance(s);
    if (s.end === null && game.echoes[s.turn]) assert(s.notice);
    assert(year < 6);
  }
  if (!paths.has(s.end)) paths.set(s.end, s.log.map((l) => l.pick).join(""));
  if (paths.size === 7 && seen.size === 80) break;
}
console.log(paths, seen.size);
assert.equal(paths.size, 7);
assert.equal(seen.size, 80);
