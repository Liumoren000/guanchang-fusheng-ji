const posts = ["办事员", "科员", "副科长", "科长", "副局长", "局长", "副县长"];
const origins = ["水利技术员", "报社通讯员", "工厂子弟"];
const grades = ["民意", "实绩", "风险", "预算"];
const endings = [
  ["留置通知", "档案室只剩下一盏灯。调查组让你从第一张签过字的纸开始讲。"],
  ["空椅子", "请愿书从一楼排到了三楼。你离任的那天，街上的鞭炮格外响。"],
  ["两岸灯火", "交接那晚，桥上车灯和江面渔火连在一起。你收到了三封信，信里约的是同一顿饭。"],
  ["再上一级", "市里的车来接你。路过那座桥时，司机问要不要停一停。这次，轮到你决定行程。"],
  ["百家伞", "调令下来，居民们凑钱给你做了一把伞。有人在伞柄里刻下了那年的水位。"],
  ["带病离任", "调令上的日期被划掉了。你被留下来逐笔解释那些漂亮的数字。"],
  ["归档", "江水退到旧刻线以下。档案员把六年装进一只纸盒，问你要不要留张照片。"],
];
const clamp = (n) => Math.max(0, Math.min(100, n));
const dateOf = (t) => 1994 + Math.floor(t / 4) + " 年 · " + "春夏秋冬"[t % 4] + "季";
function begin(name, origin) {
  return {
    name,
    origin,
    turn: 0,
    rank: 0,
    stats: [42, 25, 12, 6],
    ties: cast.map((_, i) => +(i === origin)),
    visits: [],
    log: [],
    notice: "",
    result: null,
    end: null,
  };
}
function requirement(s) {
  return [40 + 7 * s.rank, 35 + 10 * s.rank, 45];
}
function visit(s, i) {
  if (s.result || s.end !== null || s.visits.length >= 2 || s.visits.includes(i) || !cast[i]) return;
  s.visits.push(i);
  s.ties[i]++;
  const [m, p, r, b] = s.stats;
  s.stats = [clamp(m + (i === 1 ? 3 : 0)), clamp(p + (i === 0 ? 3 : 0)), clamp(r + 2), b + (i === 2 ? 1 : 0)];
}
function locked(s, c) {
  if (s.stats[3] + c[4] < 0) return "预算不足";
  if (c[6] != null && s.ties[c[6]] < 2) return "需与" + cast[c[6]][0] + "来往 2 次";
  return "";
}
function applyEcho(s) {
  s.notice = "";
  const echo = echoes[s.turn];
  if (!echo) return;
  const [at, lines, points] = echo,
    pick = s.log[at].pick,
    value = points[pick];
  const before = s.stats[0];
  s.stats[0] = clamp(before + value);
  const delta = s.stats[0] - before;
  s.notice = "旧案 · " + cases[at][0] + "　" + lines[pick] + " 民意 " + (delta > 0 ? "+" : "") + delta;
}
function settle(s, pick) {
  const c = optionsFor(s)[pick];
  if (!c || s.result || s.end !== null || locked(s, c)) return;
  const prev = s.stats;
  s.stats = prev.map((v, i) => (i === 3 ? v + c[4] : clamp(v + c[i + 1])));
  if (s.jobs) assessJob(s, pick);
  const [m, p, r] = s.stats;
  const [minM, minP, maxR] = requirement(s);
  let review = "";
  if (r >= 80) s.end = 0;
  else if (!m) s.end = 1;
  else if (s.turn % 4 === 3) {
    const missing = [
      m < minM ? "民意不足" : null,
      p < minP ? "实绩不足" : null,
      r > maxR ? "风险过高" : null,
    ].filter(Boolean);
    if (!missing.length) s.rank++;
    review =
      "年终考核 · " + (missing.length ? "留任（" + missing.join("、") + "）" : "晋升为" + posts[s.rank]);
    if (s.turn === cases.length - 1) {
      if (r > maxR) s.end = 5;
      else if (s.rank >= 4 && m >= 85 && r <= 20 && s.ties.every((x) => x >= 2)) s.end = 2;
      else if (s.rank >= 4) s.end = 3;
      else if (m >= 75) s.end = 4;
      else s.end = 6;
    }
  }
  const record = {
    turn: s.turn,
    pick,
    delta: s.stats.map((v, i) => v - prev[i]),
    review,
    notice: s.notice,
    visits: s.visits.slice(),
  };
  s.log.push(record);
  s.result = record;
}
function advance(s) {
  if (!s.result) return;
  s.result = null;
  if (s.end !== null) return;
  s.turn++;
  if (s.turn % 4 === 0) {
    s.visits = [];
    s.stats[3] = 6 + Math.min(2, s.stats[3]);
  }
  applyEcho(s);
  audit(s);
}

function optionsFor(s, t = s.turn) {
  const base = cases[t][5],
    branch = continuations[t];
  if (!branch) return base;
  const [at] = echoes[t];
  return s.log[at]?.pick === branch[0] ? [...base, branch[1]] : base;
}
