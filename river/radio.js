let night = read(nightKey, null);
const shelves = read(nightKey + ".shelf", []);
const places = ["铁路", "医院"];
const nightBtn = (id, text, disabled = false) =>
  '<button class="outline" data-act="radio-' +
  id +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  text +
  "</button>";
function openNight() {
  const legacy = state?.turn === 23 && state.end >= 2 && state.log.length === 24;
  modal(
    "卷二 · 临江夜班",
    "<p>2000 年元旦，县里把铁路值班室和急救热线合并了。理由很充分：两个电话从来没有同时响过。</p><p>零点刚过，它们同时响了。</p>" +
      (night
        ? "<h3>" +
          esc(night.name) +
          " · " +
          nightDate(night) +
          "</h3>" +
          nightBtn("play", night.phase === "ending" ? "查看结局" : "继续值班")
        : "") +
      "<p>每季只能亲赴一地。每年 3 个人手，查证用 1 人，代班用 2 人。任何一地积压到 3 件都会出事。</p>" +
      (legacy ? "<p>可带着卷一的履历入职，渡船和听证的结果将随你调入。</p>" : "") +
      '<div class="actions">' +
      nightBtn("fresh", "独立开局") +
      (legacy ? nightBtn("carry", "接任 · " + esc(state.name)) : "") +
      nightBtn("shelf", "卷二结局 " + shelves.length + " / 7") +
      "</div><p>两卷独立存档。" +
      (night ? "重开会覆盖卷二的进度。" : "") +
      "</p>",
  );
}
function nightReport(n, l) {
  const { t, i, k, covered, crisis } = l,
    c = calls[t][i],
    other = calls[t][1 - i];
  const [pick, reply] =
    k === 3
      ? ["申请财政托管", "财政拨了一笔救急款，附带一张让你说明为何没钱的通知。"]
      : k === 2
        ? interventions[t >> 2][i]
        : c.slice(3 + 3 * k, 5 + 3 * k);
  return (
    '<div class="folio">' +
    nightDate({ turn: t }) +
    " · " +
    places[i] +
    "</div><h3>" +
    c[0] +
    " · " +
    pick +
    "</h3><p>" +
    reply +
    "</p>" +
    effects(l.delta) +
    '<div class="margin-note"><b>另一头 · ' +
    other[0] +
    "</b><p>" +
    (covered ? "副手赶到，拦下了这条拟办意见：“" + other[9] + "” 这次没有积压。" : other[9]) +
    "</p>" +
    (crisis
      ? "<strong>积压爆发 · " +
        (i ? "列车集体晚点，站长申请把县城调慢一小时。" : "急诊走廊塞满担架，院里宣布走廊正式升格为病房。") +
        "</strong>"
      : "") +
    "</div>" +
    (l.promise ? "<b>承诺 · " + l.promise + "</b>" : "")
  );
}
function casebook(n) {
  modal(
    "值班簿 · " + n.log.length + " 件",
    evidence
      .map(
        ([a, b, text], i) =>
          "<article><h3>" +
          [a, b]
            .map((label, j) => (n.clues.includes(2 * i + j) ? label : "待查 · " + places[j]))
            .join(" × ") +
          "</h3><p>" +
          ([0, 1].every((j) => n.clues.includes(2 * i + j))
            ? n.verdicts[i]?.ok
              ? text
              : "两联已齐 · " + (n.verdicts[i] ? "未通过复核" : "等待复核")
            : 2000 + i * 2 + "—" + (2001 + i * 2) + " 年各查两地一次") +
          "</p></article>",
      )
      .join("") +
      n.debts.map((d) => "<p>" + nightDate({ turn: d.due }) + " 前 · " + d.title + "</p>").join("") +
      n.log
        .slice()
        .reverse()
        .map((l) => "<article>" + nightReport(n, l) + "</article>")
        .join(""),
  );
}
function nightBody(n) {
  const t = n.turn,
    y = t >> 2,
    year = nightYears[y],
    c = calls[t][n.side],
    d = due(n);
  if (n.phase === "ending") {
    const e = nightEndings[n.end];
    return (
      "<h2>" +
      e[0] +
      "</h2><p>" +
      e[1] +
      "</p><blockquote>老马把两部电话装进同一只箱子。箱子刚封好，里面又响了。</blockquote><p>" +
      posts[n.rank] +
      " · 拼合 " +
      pairs(n) +
      " 组证据 · 守约 " +
      n.kept +
      " 次 · 失信 " +
      n.broken +
      " 次</p>" +
      nightBtn("shelf", "查看各条出路") +
      btn("home", "返回首页", "red")
    );
  }
  if (n.phase === "dispatch") {
    if (d)
      return (
        "<h2>当年你点过头</h2><p>" +
        nightDate({ turn: d.turn }) +
        "，你曾在「" +
        calls[d.turn][n.log[d.turn].i][0] +
        "」签字答应：" +
        d.title +
        '。</p><blockquote>“你们有换届，我们只有下个月。”来人把当年的复印件摊在桌上。</blockquote><div class="actions">' +
        nightBtn("keep", "兑现 · 经费 −2", n.values[3] < 2) +
        nightBtn("break", "撤回承诺 · 记一次失信") +
        "</div>"
      );
    const old = n.log[t - 4];
    const letter =
      t % 4 === 0 && old
        ? '<div class="brief"><b>去年此时 · ' +
          calls[old.t][old.i][0] +
          "</b><p>" +
          (old.i === 0 && old.k < 2
            ? callbacks[y - 1][old.k + 1]
            : "小满在去年的值班簿上用红笔描了一遍：“" +
              (old.k < 2
                ? calls[old.t][old.i][3 + old.k * 3]
                : old.k === 2
                  ? interventions[y - 1][old.i][0]
                  : "申请财政托管") +
              "。” 她问你：“要是那天先接了另一部电话呢？”") +
          "</p></div>"
        : "";
    return (
      "<h2>两部电话同时响了</h2>" +
      (t % 4 === 0 ? "<p>" + year[1] + "</p>" + letter : "") +
      (t === 0
        ? "<blockquote>" +
          (n.legacy ||
            "小满把一部电话放到你左手边，另一部放到右边。“您惯用哪只手？我们这儿一向按轻重缓急摆电话。”") +
          "</blockquote>"
        : "") +
      '<div class="decide">选一处出现场 · 另一处将自行处置</div>' +
      calls[t]
        .map(
          ([title, line], i) =>
            '<button class="linecall" data-act="radio-go' +
            i +
            '"><small>0' +
            (i + 1) +
            "　" +
            places[i] +
            " · 积压 " +
            n.pressure[i] +
            "/3" +
            (n.pressure[i] === 2 ? "　即将爆发" : "") +
            "</small><b>" +
            title +
            "</b><span>" +
            line +
            "</span>" +
            icon("arrow") +
            "</button>",
        )
        .join("")
    );
  }
  if (n.phase === "scene") {
    const clue = 2 * (t >> 3) + n.side,
      known = n.clues.includes(clue);
    const moves = [0, 1]
      .map((i) => {
        const delta = c[5 + 3 * i],
          cost = delta[3];
        return nightBtn(
          "pick" + i,
          c[3 + 3 * i] +
            (cost ? " · 经费 " + sign(cost) : "") +
            (delta[4] ? " · 两季后须付 2" : "") +
            (n.seen ? "<div>" + effects(delta.slice(0, 4)) + "</div>" : ""),
          n.values[3] + cost < 0,
        );
      })
      .join("");
    return (
      "<h2>" +
      c[0] +
      "</h2><p>" +
      c[2] +
      '</p><div class="brief"><b>' +
      places[1 - n.side] +
      "来电</b>　" +
      (n.proxy ? "副手已经接手。" : "不派副手，积压 +1。") +
      '<div class="actions">' +
      nightBtn("send", "派副手 · 2 人", n.staff < 2 || n.proxy) +
      nightBtn(
        "inspect",
        n.seen ? "已查证" : (known ? "核算得失" : "查证并核算") + " · 1 人",
        !n.staff || n.seen,
      ) +
      "</div>" +
      (n.seen
        ? "<p>调阅「" +
          evidence[t >> 3][n.side] +
          "」 · " +
          (n.joint ? "本年联席会已用" : "可召开一次联席会") +
          "</p>"
        : "") +
      '</div><div class="decide">现场决定</div><div class="decisions">' +
      moves +
      (n.seen && !n.joint
        ? nightBtn("pick2", "联席会 · " + interventions[y][n.side][0] + " · 经费 −1", !n.values[3])
        : "") +
      ([5, 8].every((k) => c[k][3] + n.values[3] < 0)
        ? nightBtn("pick3", "财政托管 · 经费 +1，风险上升")
        : "") +
      "</div>"
    );
  }
  if (n.phase === "receipt")
    return (
      nightReport(n, n.log.at(-1)) +
      (n.debts.at(-1)?.turn === t ? "<p>两季后回访 · " + n.debts.at(-1).title + "</p>" : "") +
      btn("radio-step", n.end !== null ? "查看结局" : t % 4 === 3 ? "参加预算会" : "下一季", "red")
    );
  if (n.phase === "hearing") {
    const j = t >> 3,
      h = hearings[j],
      ready = [0, 1].every((i) => n.clues.includes(2 * j + i));
    return (
      "<h2>案情复核 · " +
      h[0] +
      "</h2><p>" +
      h[1] +
      "</p>" +
      [0, 1]
        .map(
          (i) =>
            '<div class="brief"><b>' +
            evidence[j][i] +
            "</b><p>" +
            (n.clues.includes(j * 2 + i) ? h[2 + i] : "没有调到这份记录。") +
            "</p></div>",
        )
        .join("") +
      '<div class="decide">' +
      (ready ? "哪一句可以刊发？" : "证据不足，只能暂缓刊发") +
      '</div><div class="decisions">' +
      (ready ? h[4].map((title, i) => nightBtn("rule" + i, title)).join("") : "") +
      nightBtn("rule3", "暂缓刊发 · 实绩 −2") +
      "</div>"
    );
  }
  if (n.phase === "vote") {
    const left = voteLimit(n) - n.votes.reduce((a, b) => a + b),
      { pass, delta } = voteResult(n);
    const ruling = n.verdicts[t >> 3];
    const note =
      t % 8 === 7 && ruling
        ? '<div class="brief">' +
          (ruling.ok
            ? hearings[t >> 3][6]
            : ruling.i === 3
              ? "稿子留在抽屉里。老马说这期的留白很有水平。"
              : "更正启事：" +
                hearings[t >> 3][4][hearings[t >> 3][5]] +
                "。许平自费买下这期报纸，按户送回去了。") +
          "</div>"
        : "";
    return (
      note +
      '<h2>年终预算会</h2><p>老马：“大家畅所欲言。发言不限，赞成票限量。”</p><div class="brief">可分配 ' +
      left +
      " 票。投满门槛即通过。前两项分别清空铁路、医院积压，第三项增加经费和风险。</div>" +
      motions[y]
        .map(
          (title, i) =>
            '<div class="motion"><b>' +
            title +
            "</b>" +
            nightBtn("sub" + i, "−", !n.votes[i]) +
            "<span>" +
            n.votes[i] +
            " / " +
            voteCost(n, i) +
            "</span>" +
            nightBtn("add" + i, "+", !left || pass[i]) +
            "</div>",
        )
        .join("") +
      "<p>预计变化　" +
      effects(delta) +
      '</p><div class="actions">' +
      nightBtn("vote", "按此方案表决", !pass.some(Boolean)) +
      "</div>"
    );
  }
  const last = n.minutes.at(-1);
  return (
    "<h2>" +
    (last.up ? "任命 · " + posts[n.rank] : "原地留任") +
    "</h2><p>通过议案：" +
    motions[y].filter((_, i) => last.pass[i]).join("、") +
    "</p><blockquote>" +
    (last.up
      ? "通知上说，自即日起主持工作。你翻了翻去年的通知，发现一直是自己在主持。"
      : "组织上充分肯定你在现岗位的不可替代性。为了证明这一点，决定不替代你。") +
    "</blockquote>" +
    btn("radio-step", n.end === null ? "下一年" : "收听尾声", "red")
  );
}
function radioPaint() {
  const n = night;
  if (n.end !== null && !shelves.includes(n.end)) {
    shelves.push(n.end);
    write(nightKey + ".shelf", shelves);
  }
  write(nightKey, n);
  app.innerHTML =
    '<section class="desk radio"><header>' +
    btn("home", icon("home") + "临江夜班", "logo") +
    "<div>" +
    nightBtn("book", "值班簿") +
    nightBtn("rules", "规则") +
    '</div></header><div class="spread"><aside><div class="land"><small>' +
    nightDate(n) +
    "</small><h2>" +
    nightYears[n.turn >> 2][0] +
    '</h2></div><div class="profile"><h3>' +
    esc(n.name) +
    " · " +
    posts[n.rank] +
    "</h3>" +
    n.values
      .map(
        (v, i) =>
          '<div class="meter"><label>' +
          grades[i] +
          '</label><div><span style="width:' +
          Math.min(100, i === 3 ? v * 10 : v) +
          '%"></span></div><b>' +
          v +
          "</b></div>",
      )
      .join("") +
    '<div class="target">人手 ' +
    n.staff +
    " / 3　证据 " +
    n.clues.length +
    " / 6<br>守约 " +
    n.kept +
    "　失信 " +
    n.broken +
    "　待办 " +
    n.debts.length +
    '</div><div class="target">晋升 · 民意 ≥ ' +
    (42 + 5 * n.rank) +
    "<br>实绩 ≥ " +
    (37 + 10 * n.rank) +
    '　风险 ≤ 45</div></div></aside><section class="paper"><div class="folio">' +
    nightDate(n) +
    "　／　夜班办<span>第 " +
    (n.turn + 1) +
    " 季</span></div>" +
    nightBody(n) +
    "</section></div></section>";
  window.scrollTo(0, 0);
}
function radioClick(a) {
  if (a === "open") {
    openNight();
    return;
  }
  if (a === "rules") {
    modal(
      "夜班守则",
      "<p>每季处理一处，减 1 件积压。另一处无人代班则加 1 件。积压达 3 时扣民意或实绩 8 点、风险加 6，积压回落至 1。</p><p>每年只有 3 个人手。派副手花 2 人。查证花 1 人，显示选项变化，并可每年召开一次联席会。每两年分别在铁路和医院查证，拼出一组线索。双年末须复核案情，缺少任意一联只能暂缓刊发。</p><p>承诺两季后到期，兑现要 2 经费。冬季表决需要至少通过一项。晋升两次后多得一票。每年拨款 6，结转上限 4。</p><p>现场结算或年终表决后风险达到 80 或民意归零将提前结束。查看卷二结局可了解不同路线。</p>" +
        nightBtn("shelf", "卷二结局"),
    );
    return;
  }
  if (a === "shelf") {
    modal(
      "临江夜班 · " + shelves.length + " / 7",
      nightEndings
        .map(
          ([title, text], i) =>
            "<article><h3>" +
            (shelves.includes(i) ? title : "未解锁") +
            "</h3><p>" +
            (shelves.includes(i)
              ? text
              : [
                  "风险达到 80",
                  "民意耗尽",
                  "三次复核正确、守约至少两次、失信少于三次且风险不超过 35",
                  "至少晋升四次",
                  "民意达到 70",
                  "普通任满",
                  "失信至少三次",
                ][i]) +
            "</p></article>",
        )
        .join(""),
    );
    return;
  }
  if (a === "book") {
    casebook(night);
    return;
  }
  if (a === "fresh" || a === "carry") {
    if (night && !confirm("替换卷二进度？卷一与图鉴将保留。")) return;
    night = nightBegin("林川", a === "carry" ? state : null);
  }
  if (!night) return;
  const i = Number(a.at(-1));
  if (a.startsWith("go")) assign(night, i);
  if (a.startsWith("pick")) chooseNight(night, i);
  if (a === "inspect") investigate(night);
  if (a === "send") delegate(night);
  if (a === "keep" || a === "break") pledge(night, a === "keep");
  if (a.startsWith("add") || a.startsWith("sub")) bid(night, i, a.startsWith("add") ? 1 : -1);
  if (a.startsWith("rule")) ruleNight(night, i);
  if (a === "vote") closeVote(night);
  if (a === "step") nightNext(night);
  panel.close();
  radioPaint();
}
