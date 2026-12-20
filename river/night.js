const nightKey = "linjiang.night.1";
const nightEndings = [
  ["停职候查", "新市挂牌，你也挂了牌。办公室门口那块写着「暂停办理，恢复时间另行通知」。"],
  ["无人接听", "夜班电话响了一整夜。不是没人值班，是打来的人再也不肯报地址了。"],
  [
    "八秒钟的真相",
    "你把两本值班簿交给小满。新市第一份公开档案承认，老柳闯过道口是为了送药。六个名字从追缴名单移到了补偿名单。",
  ],
  ["借调期满", "新市请你主持工作。老马送来一副新袖套：“往后材料里写的有关领导，就是你了。”"],
  ["零号通道", "车站与医院之间留下一条永不落杆的路。它没能写进你的任命书，倒是印在了全市每一张车票背面。"],
  ["永久代理", "六年来你代理过八个岗位。正式任命下来那天，任命你继续代理。"],
  ["失信名单", "你以为会议散了，承诺也就散了。新市第一次听证会，第一排坐满了来找你兑现的人。"],
];
const evidence = [
  ["月票存根", "冷藏箱签收簿", "三点十七分下车的人只有一个，等药的人却有整整一条街。"],
  ["道口日志", "抢救仪走纸", "杆子升起的八秒里，过去的是一辆载药的自行车。"],
  ["夜班工资表", "食堂领饭簿", "六个空岗的钱买了药和饭。领款人签名是老柳的左手字。"],
];
const motions = [
  ["夜车补贴", "押金减免", "查封站前公司的小金库"],
  ["加装联锁", "采购备用氧气", "合并两家后勤科"],
  ["补发夜班费", "补录临时护士", "收回空编津贴"],
  ["修复站台时钟", "开设证人病房", "追缴伪造票据款"],
  ["恢复人工引导", "开放急救车道", "取消迎检专列"],
  ["保留末班车", "保留零号窗口", "清算撤县结余"],
];
const costs = [
  [3, 2, 2],
  [2, 4, 1],
  [3, 3, 2],
  [4, 2, 2],
  [2, 3, 3],
  [3, 3, 3],
];
function nightBegin(name, first) {
  const legacy = first?.turn === 23 && first.end >= 2 && first.log.length === 24;
  const subsidy = legacy && first.log[8].pick === 0;
  const proof = legacy && first.field?.[17]?.success;
  return {
    verdicts: [],
    name: legacy ? first.name : name,
    turn: 0,
    values: [45, 25, 12, subsidy ? 9 : 7],
    pressure: [0, 0],
    staff: 3,
    clues: proof ? [0] : [],
    legacy: legacy
      ? "调入临江县夜班办。" +
        (subsidy ? "保留渡船的交通结余带来经费 +2。" : "") +
        (proof ? "听证档案夹着一张铁路月票存根。" : "")
      : "",
    log: [],
    debts: [],
    kept: 0,
    broken: 0,
    rank: 0,
    proxy: null,
    side: null,
    seen: false,
    votes: [0, 0, 0],
    minutes: [],
    phase: "dispatch",
    end: null,
  };
}
const nightDate = (n) => dateOf(24 + n.turn);
const pairs = (n) => evidence.filter((_, i) => [0, 1].every((j) => n.clues.includes(i * 2 + j))).length;
const due = (n) => n.debts.find((d) => d.due <= n.turn);
function change(n, delta) {
  n.values = n.values.map((x, i) => (i === 3 ? Math.max(0, x + delta[i]) : clamp(x + delta[i])));
}
function pledge(n, keep) {
  const d = due(n);
  if (!d || n.phase !== "dispatch" || (keep && n.values[3] < 2)) return;
  change(n, keep ? [4, -1, -3, -2] : [-6, 1, 6, 0]);
  n[keep ? "kept" : "broken"]++;
  n.log[d.turn].promise = keep ? "兑现" : "失信";
  n.debts.splice(n.debts.indexOf(d), 1);
}
function assign(n, i) {
  if (n.phase !== "dispatch" || due(n) || ![0, 1].includes(i)) return;
  n.side = i;
  n.phase = "scene";
}
function investigate(n) {
  if (n.phase !== "scene" || !n.staff || n.seen) return;
  n.staff--;
  n.seen = true;
  const clue = Math.floor(n.turn / 8) * 2 + n.side;
  if (!n.clues.includes(clue)) n.clues.push(clue);
}
function chooseNight(n, k) {
  if (n.phase !== "scene" || ![0, 1, 2, 3].includes(k)) return;
  const i = n.side,
    j = 1 - i,
    t = n.turn;
  const c = calls[t][i],
    trade = k === 2;
  if (trade && (!n.seen || n.values[3] < 1 || n.joint)) return;
  if (k === 3 && [5, 8].some((pos) => c[pos][3] + n.values[3] >= 0)) return;
  const delta = k === 3 ? [-4, -3, 6, 1] : trade ? [3, -3, -5, -1] : c[5 + 3 * k];
  if (trade) n.joint = true;
  if (n.values[3] + delta[3] < 0) return;
  if (delta[4]) n.debts.push({ turn: t, due: t + 2, title: delta[4] });
  const before = n.values;
  change(n, delta);
  const covered = n.proxy === true;
  n.pressure[i] = Math.max(0, n.pressure[i] - 1);
  if (!covered) n.pressure[j]++;
  const crisis = n.pressure[j] >= 3;
  if (crisis) {
    change(n, j === 0 ? [0, -8, 6, 0] : [-8, 0, 6, 0]);
    n.pressure[j] = 1;
  }
  n.log.push({ t, i, k, covered, seen: n.seen, crisis, delta: n.values.map((x, p) => x - before[p]) });
  n.phase = "receipt";
  if (n.values[2] >= 80) n.end = 0;
  else if (!n.values[0]) n.end = 1;
}
function delegate(n) {
  if (n.phase !== "scene" || n.proxy || n.staff < 2) return;
  n.staff -= 2;
  n.proxy = true;
}
function voteLimit(n) {
  return 5 + (n.rank >= 2 ? 1 : 0);
}
function voteCost(n, i) {
  return costs[n.turn >> 2][i];
}
function bid(n, i, step) {
  if (n.phase !== "vote" || ![0, 1, 2].includes(i) || ![-1, 1].includes(step)) return;
  const value = n.votes[i] + step;
  if (value < 0 || value > voteCost(n, i) || n.votes.reduce((a, b) => a + b) + step > voteLimit(n)) return;
  n.votes[i] = value;
}
function voteResult(n) {
  const pass = n.votes.map((v, i) => v >= voteCost(n, i));
  const [a, b, c] = pass;
  return { pass, delta: [(b ? 6 : -2) - (c ? 3 : 0), (a ? 7 : -2) + (c ? 3 : 0), c ? 4 : -3, c ? 3 : 0] };
}
function closeVote(n) {
  if (n.phase !== "vote") return;
  const { pass, delta } = voteResult(n);
  if (!pass.some(Boolean)) return;
  change(n, delta);
  for (const i of [0, 1]) if (pass[i]) n.pressure[i] = 0;
  const [m, p, r] = n.values;
  const up = m >= 42 + n.rank * 5 && p >= 37 + n.rank * 10 && r <= 45;
  if (up) n.rank++;
  n.minutes.push({ pass, up, rank: n.rank });
  if (r >= 80) n.end = 0;
  else if (!m) n.end = 1;
  else if (n.turn === 23)
    n.end =
      n.broken >= 3
        ? 6
        : n.verdicts.every((v) => v.ok) && n.verdicts.length === 3 && n.kept >= 2 && r <= 35
          ? 2
          : n.rank >= 4
            ? 3
            : m >= 70
              ? 4
              : 5;
  n.phase = "review";
}
function nightNext(n) {
  if (!["receipt", "review"].includes(n.phase)) return;
  if (n.end !== null) {
    n.phase = "ending";
    return;
  }
  if (n.phase === "receipt" && n.turn % 4 === 3) {
    n.phase = n.turn % 8 === 7 ? "hearing" : "vote";
    return;
  }
  if (n.phase === "review") {
    n.staff = 3;
    n.joint = false;
    n.votes = [0, 0, 0];
    n.values[3] = 6 + Math.min(4, n.values[3]);
  }
  n.turn++;
  n.phase = "dispatch";
  n.side = null;
  n.proxy = null;
  n.seen = false;
}

function ruleNight(n, i) {
  if (n.phase !== "hearing" || ![0, 1, 2, 3].includes(i)) return;
  const y = n.turn >> 3;
  const full = [2 * y, 2 * y + 1].every((k) => n.clues.includes(k));
  if (!full && i !== 3) return;
  const ok = i === hearings[y][5];
  n.verdicts.push({ i, ok });
  change(n, ok ? [4, 2, -6, 0] : i === 3 ? [0, -2, 0, 0] : [-3, 0, 5, 0]);
  n.phase = "vote";
}
