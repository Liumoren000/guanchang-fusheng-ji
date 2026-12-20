// 每年同时收到两封互斥的委托，抽签结果随进度保存。
const mandates = [
  [
    "财政科 · 雁过留毛",
    "“把钱花光说明明年不够，把钱省下说明今年给多了。你负责省钱，我负责解释。”",
    "年底预算至少剩 4 点",
    (s) => s.stats[3] >= 4,
  ],
  [
    "周岚 · 闭门谢客",
    "“这回请你别走关系。尤其别来找我。咱们站长按来访人次给我派接待任务。”",
    "本年度不走访任何人",
    (s) => !s.visits.length,
  ],
  [
    "县报 · 别剪胶片",
    "许平把相机交给你：“领导们都爱拍之前和之后。我想试试拍中间。”",
    "年报选择第一种如实登记口径",
    (s) => s.reports?.[s.turn >> 2]?.style === 0,
  ],
  [
    "马主任 · 捷报频传",
    "“你不用管外县比我们好多少，你只管让我们比去年的我们好。去年那个我好商量。”",
    "实绩比年初增加 15 点或达到 98",
    (s, c) => s.stats[1] >= Math.min(98, c.start[1] + 15),
  ],
  [
    "工会 · 不要锦旗",
    "沈师傅端来一摞搪瓷缸：“这年头，老百姓只要没摔杯子，报告里就敢写热烈鼓掌。”",
    "民意比年初增加 13 点或达到 98",
    (s, c) => s.stats[0] >= Math.min(98, c.start[0] + 13),
  ],
  [
    "档案科 · 保管原件",
    "“想等事情过去，至少得等过了档案保管期。保管期？永久。”",
    "年终风险不高于 8",
    (s) => s.stats[2] <= 8,
  ],
  [
    "招待办 · 不沾公账",
    "“工作可以慢，报销不能慢。你今年别开票，我们争取把去年的饭吃完。”",
    "四季批示合计支出不超过 2 点",
    (s, c, picks) => picks.reduce((sum, v) => sum + Math.min(0, v[4]), 0) >= -2,
  ],
  [
    "老马 · 签字艺术",
    "“一把手得学会放手。不能什么事都写自己的名字，得让他们也练练字。”",
    "年报选择第三种会签口径",
    (s) => s.reports?.[s.turn >> 2]?.style === 2,
  ],
  [
    "督查组 · 不准照抄",
    "“去年四份批示，连折痕都一样。今年我会查。放心，检查通知沿用去年那份。”",
    "相邻两季不选同一序号",
    (s, c, opts, ids) => ids.every((x, i) => !i || ids[i - 1] !== x),
  ],
  [
    "县委办 · 多方会商",
    "“闭门造车那是工业局的事。你得有人情往来，还得让台账上看得出来。”",
    "走访两人且年终风险不超过 25",
    (s) => s.visits.length === 2 && s.stats[2] <= 25,
  ],
  [
    "民政科 · 一分不剩",
    "“有结余就要收回。民生这一块，给我花得像你明年不在这儿干了一样。”",
    "年底预算不超过 1 点",
    (s) => s.stats[3] <= 1,
  ],
  [
    "办公室 · 两手都要硬",
    "“既要有人叫好，又得有人给分。实在不行，开会时把这两拨人分开坐。”",
    "民意和实绩都达到本年晋升线",
    (s, c) => s.stats[0] >= requirement(s)[0] && s.stats[1] >= requirement(s)[1],
  ],
];
function dealMandates(s) {
  const deck = mandates.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  s.deck = deck;
  s.jobs = [];
}
const needsJob = (s) => !!s.deck && s.turn % 4 === 0 && !s.jobs[s.turn >> 2] && !s.result && s.end === null;
function acceptJob(s, k) {
  if (!needsJob(s) || ![0, 1, 2].includes(k)) return;
  const id = k === 2 ? -1 : s.deck[(s.turn >> 2) * 2 + k];
  s.jobs.push({ id, start: s.stats.slice() });
}
function assessJob(s, pick) {
  const c = s.jobs?.[s.turn >> 2];
  if (!c || c.id === -1 || s.turn % 4 !== 3) return;
  const ids = [...s.log.slice(-3).map((v) => v.pick), pick];
  const opts = ids.map((id, i) => optionsFor(s, s.turn - 3 + i)[id]);
  c.success = mandates[c.id][3](s, c, opts, ids);
  const delta = c.success ? [2, 6, -3] : [-3, -4, 5];
  delta.forEach((v, i) => (s.stats[i] = clamp(s.stats[i] + v)));
}
function jobPage(s) {
  const year = s.turn >> 2;
  return (
    '<div class="folio">' +
    dateOf(s.turn) +
    " · 两封便笺</div><h2>只能答应一家</h2><p>马主任送来两个信封。“都不接也行。我们有一种专门表扬这样同志的说法，叫作情绪稳定。”</p>" +
    [0, 1]
      .map((i) => {
        const [name, line, goal] = mandates[s.deck[year * 2 + i]];
        return (
          "<article><h3>" +
          name +
          "</h3><p>" +
          line +
          "</p>" +
          btn("job" + i, "应下 · " + goal, "outline") +
          "</article>"
        );
      })
      .join("") +
    '<div class="brief">冬季批示和年报结算后查验。兑现：民意 +2、实绩 +6、风险 −3。失约：民意 −3、实绩 −4、风险 +5。结果计入当年考核。</div>' +
    btn("job2", "两封都退回，照常履职", "outline")
  );
}
function jobNote(s, t) {
  const job = s.jobs?.[t >> 2];
  if (!job || job.id < 0) return "";
  const [name, , goal] = mandates[job.id];
  return (
    '<div class="target"><b>' +
    name +
    "</b><br>" +
    goal +
    (job.success == null ? "" : " · " + (job.success ? "已兑现" : "已失约")) +
    "</div>"
  );
}
function jobOutcome(s, t) {
  const c = s.jobs?.[t >> 2];
  if (t % 4 !== 3 || c?.success == null) return "";
  return (
    '<div class="brief">' +
    mandates[c.id][0] +
    (c.success
      ? " · 已兑现。表扬信抄送了全县，奖金抄送了财政科。"
      : " · 已失约。对方说没关系，随手在你的考评表上画了一个圈。") +
    "奖惩已计入本季变化。</div>"
  );
}
