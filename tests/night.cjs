const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const game = vm.runInNewContext(
  ["story", "engine", "night-story", "night"]
    .map((k) => fs.readFileSync("river/" + k + ".js", "utf8"))
    .join("\n") +
    ";({calls,nightBegin,assign,due,pledge,chooseNight,nightNext,delegate,investigate,bid,closeVote,voteCost,voteLimit,pairs,ruleNight,hearings})",
);
const endings = new Set(),
  scenes = new Set(),
  choices = new Set();
let seed = 17;
function rand(n) {
  seed = (seed * 16807) % 2147483647;
  return seed % n;
}
for (let run = 0; run < 5000; run++) {
  const n = game.nightBegin("测试");
  const truth = run % 10 === 0;
  while (n.phase !== "ending") {
    if (game.due(n)) game.pledge(n, n.values[3] >= 2 && (truth || rand(2)));
    assert.equal(n.phase, "dispatch");
    const side = run === 1 ? 0 : truth ? n.turn % 2 : rand(2);
    game.assign(n, side);
    const c = game.calls[n.turn][side];
    assert.equal(c.length, 10);
    scenes.add(c[0]);
    if (rand(2) || truth) game.investigate(n);
    if (run !== 1 && rand(2)) game.delegate(n);
    const start = run === 1 ? 1 : truth ? 0 : rand(3);
    for (let i = 0; i < 3 && n.phase === "scene"; i++) game.chooseNight(n, (start + i) % 3);
    if (n.phase === "scene") game.chooseNight(n, 3);
    assert.equal(n.phase, "receipt");
    choices.add(c[0] + n.log.at(-1).k);
    assert(n.values.every((x) => Number.isFinite(x) && x >= 0));
    assert(n.staff >= 0);
    game.nightNext(n);
    if (n.phase === "hearing") {
      game.ruleNight(n, truth ? game.hearings[n.turn >> 3][5] : rand(4));
      if (n.phase === "hearing") game.ruleNight(n, 3);
    }
    if (n.phase === "vote") {
      const first = run === 1 ? 2 : rand(3);
      for (let j = 0; j < 3; j++) {
        const i = (first + j) % 3;
        for (let v = 0; v < game.voteCost(n, i); v++) game.bid(n, i, 1);
      }
      assert(n.votes.reduce((a, b) => a + b) <= game.voteLimit(n));
      game.closeVote(n);
      assert.equal(n.phase, "review");
      game.nightNext(n);
    }
  }
  endings.add(n.end);
  if (n.end === 2) assert(game.pairs(n) === 3 && n.kept >= 2);
  if (endings.size === 7 && choices.size >= 144 && run > 200) break;
}
console.log("endings", endings, "scenes", scenes.size, "choices", choices.size);
assert.equal(endings.size, 7);
assert.equal(scenes.size, 48);
