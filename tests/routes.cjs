const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const game = vm.runInNewContext(
  ["story", "engine", "mandates", "field", "bulletin"]
    .map((name) => fs.readFileSync("river/" + name + ".js", "utf8"))
    .join("\n") +
    "\n;({begin,dealMandates,acceptJob,needsJob,settle,advance,visit,locked,cases,echoes,optionsFor,fieldScene,pendingField,available,fieldAction,signReport,margins})",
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
  game.dealMandates(s);
  while (s.end === null) {
    if (game.needsJob(s)) game.acceptJob(s, random(3));
    if (game.pendingField(s)) {
      const f = game.fieldScene(s),
        moves = [];
      while (true) {
        const valid = f.items.map((_, i) => i).filter((i) => game.available(f, moves, i));
        if (!valid.length || (moves.length >= f.finish && random(4) === 0)) break;
        const n = valid[random(valid.length)];
        moves.push(n);
        game.fieldAction(s, n);
      }
      game.fieldAction(s, "confirm");
      assert(s.field[s.turn].done);
    }
    const year = Math.floor(s.turn / 4);
    if (!s.visits.length && random(3) > 0) game.visit(s, random(3));
    if (random(2)) game.visit(s, random(3));
    const opts = game.optionsFor(s);
    const possible = opts.map((_, i) => i).filter((i) => !game.locked(s, opts[i]));
    assert(possible.length);
    const pick = possible[random(possible.length)];
    seen.add(s.turn + "-" + pick);
    assert(game.margins[s.turn][pick]);
    if (s.turn % 4 === 3) {
      s.draft = pick;
      game.signReport(s, random(3));
    } else game.settle(s, pick);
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

// 司机可以补救第三年送检失败，但不能替已经串供的玩家作证。
const hearing = game.begin("林川", 0);
hearing.turn = 17;
hearing.log[16] = { pick: 0 };
assert(game.available(game.fieldScene(hearing), [], 5));
hearing.log[16].pick = 1;
assert(!game.available(game.fieldScene(hearing), [], 5));
hearing.log[16].pick = 0;
for (const step of [5, 4, 0, "confirm"]) game.fieldAction(hearing, step);
assert(hearing.field[17].success);
const snapshot = JSON.stringify(hearing);
game.fieldAction(hearing, "confirm");
assert.equal(JSON.stringify(hearing), snapshot);

// 复查只在次年夏季触发，风险计入当季。
const report = game.begin("林川", 1);
report.turn = 11;
report.draft = 0;
game.signReport(report, 1);
game.advance(report);
const risk = report.stats[2];
game.settle(report, 1);
game.advance(report);
assert.equal(report.stats[2], risk + game.cases[12][5][1][3] + 5);
assert.match(report.notice, /荣誉复查/);
