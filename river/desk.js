const app = document.querySelector("#app"),
  panel = document.querySelector("#panel");
const key = "linjiang.1",
  gallery = key + ".gallery";
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function read(k, otherwise) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? otherwise;
  } catch {
    return otherwise;
  }
}
const statusLine = document.querySelector("#status");
function write(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    statusLine.textContent = "浏览器无法保存，当前进度仅在本页有效。";
  }
}
let state = read(key, null),
  found = read(gallery, []),
  sound = false,
  ctx;
if (!state?.stats || !cases[state.turn] || !Array.isArray(state.log)) state = null;
const paths = {
  sound: "M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14",
  mute: "M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3q-1 1-1 2M12 17v.2",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  file: "M3 6V4h7l2 3h9v13H3z M3 10h18",
  home: "M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7",
  pen: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4M4 16l4 4",
  close: "M5 5l14 14M19 5 5 19",
};
const icon = (i) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[i] + '"/></svg>';
const btn = (a, label, style = "") =>
  '<button type="button" class="' + style + '" data-act="' + a + '">' + label + "</button>";
const controls = () =>
  "<nav>" +
  btn("sound", icon(sound ? "sound" : "mute") + "<span>音效" + (sound ? "开" : "关") + "</span>") +
  btn("help", icon("help") + "<span>玩法</span>") +
  "</nav>";
function tone() {
  if (!sound || !window.AudioContext) return;
  ctx ??= new AudioContext();
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.frequency.value = 392;
  g.gain.value = 0.085;
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(t + 0.3);
}
function home() {
  app.innerHTML =
    '<section class="cover"><header><div class="brand"><b>临江</b> 官场黑色幽默</div>' +
    controls() +
    "</header>" +
    '<div class="hero"><div class="kicker">一九九四 · 临江县</div><h1>官场浮生记<small>临江六年</small></h1>' +
    '<p>水涨半尺，喜报三页。</p><div class="menu">' +
    btn(
      state ? "resume" : "new",
      icon("pen") +
        (state ? (state.end !== null && !state.result ? "查看结局" : "继续仕途") : "开始仕途") +
        icon("arrow"),
      "red",
    ) +
    btn("radio-open", icon("file") + "卷二 · 临江夜班", "night-link") +
    (state ? btn("new", "另启新局") : "") +
    btn("gallery", icon("book") + "结局图鉴 <small>" + found.length + " / 7</small>", "plain") +
    "</div></div>" +
    "<footer>本故事纯属虚构<span>卷一　·　临江六年</span></footer></section>";
}
function modal(title, body) {
  panel.innerHTML =
    '<div class="cap"><h2 id="subject">' +
    title +
    "</h2>" +
    btn("close", icon("close") + "<span>关闭</span>") +
    "</div>" +
    body;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function newGame() {
  modal(
    "干部报到登记表",
    '<form><label>姓名<input maxlength="8" name="person" value="林川" required autocomplete="off"></label><p>入职前经历 · 对应人物初始来往 +1</p>' +
      origins
        .map(
          (o, i) =>
            '<label class="origin"><input type="radio" value="' +
            i +
            '" name="origin" ' +
            (!i ? "checked" : "") +
            ">" +
            o +
            "<small>" +
            cast[i][0] +
            "</small></label>",
        )
        .join("") +
      "<p>你被借调到临江县综合办。主任交代，群众的事要办，办过的事要写，写过的事最好也办过。</p>" +
      (state ? '<p class="warning">确认报到将替换当前进度，已收录的结局保留。</p>' : "") +
      '<button class="red">签字报到 ' +
      icon("arrow") +
      "</button></form>",
  );
}
panel.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  state = begin(data.get("person").trim() || "林川", Number(data.get("origin")));
  dealMandates(state);
  panel.close();
  paint();
});
const sign = (n) => (n > 0 ? "+" : "") + n;
function effects(arr) {
  return arr
    .map((v, i) =>
      v
        ? '<small class="' +
          ((i === 2 ? v < 0 : v > 0) ? "good" : "bad") +
          '">' +
          grades[i] +
          " " +
          sign(v) +
          "</small>"
        : "",
    )
    .join("");
}
function ledger() {
  modal(
    "履职档案",
    state.log
      .slice()
      .reverse()
      .map((l) => {
        const c = cases[l.turn],
          choice = optionsFor(state, l.turn)[l.pick];
        return (
          "<article><small>" +
          dateOf(l.turn) +
          "</small><h3>" +
          c[0] +
          " · " +
          choice[0] +
          "</h3>" +
          fieldReport(state, l.turn) +
          reportResult(state, l.turn) +
          jobOutcome(state, l.turn) +
          effects(l.delta) +
          "<p>" +
          choice[5] +
          "</p>" +
          officeLine(l.turn, l.pick) +
          (l.notice ? "<p>" + l.notice + "</p>" : "") +
          "<strong>" +
          l.review +
          "</strong></article>"
        );
      })
      .join("") || "<p>你的第一份批示尚未落笔。</p>",
  );
}
function people() {
  modal(
    "走访故交",
    "<p>每年有两次走访机会，同一个人每年限访一次。每次消耗一次机会并增加 2 点风险。来往满两次，可解锁相关批示。</p>" +
      cast
        .map(([name, job, line, seal], i) => {
          const used = state.visits.includes(i);
          return (
            '<article><h3><b class="seal">' +
            seal +
            "</b>" +
            name +
            " · " +
            job +
            "</h3><p>" +
            line +
            "</p><p>累计来往 " +
            state.ties[i] +
            " 次　" +
            ["实绩 +3", "民意 +3", "预算 +1"][i] +
            "</p>" +
            (used
              ? "本年已走访"
              : state.visits.length === 2
                ? "本年机会已用完"
                : btn("visit" + i, "确认走访", "outline")) +
            "</article>"
          );
        })
        .join(""),
  );
}
function story() {
  const s = state,
    c = cases[s.turn],
    ch = chapters[Math.floor(s.turn / 4)],
    r = s.result;
  if (s.end !== null && !r) return finale();
  const [m, p, risk] = requirement(s);
  const choices = optionsFor(s)
    .map((v, i) => {
      const why = locked(s, v);
      return (
        '<button class="choice" data-act="pick' +
        i +
        '" ' +
        (why ? "disabled" : "") +
        "><i>" +
        "甲乙丙丁"[i] +
        "</i><span>" +
        v[0] +
        "<div>" +
        (i === 3 ? "<small>旧案新解</small>" : "") +
        effects(v.slice(1, 5)) +
        (why ? '<small class="bad">' + why + "</small>" : "") +
        "</div></span>" +
        icon("arrow") +
        "</button>"
      );
    })
    .join("");
  const receipt = r
    ? '<section class="receipt"><b class="stamp">办结</b><h3>' +
      optionsFor(s)[r.pick][0] +
      "</h3>" +
      effects(r.delta) +
      "<p>" +
      optionsFor(s)[r.pick][5] +
      "</p><strong>" +
      r.review +
      "</strong></section>" +
      reportResult(s, s.turn) +
      jobOutcome(s, s.turn) +
      officeLine(s.turn, r.pick) +
      btn(
        "next",
        (s.end !== null ? "查阅结局" : s.turn % 4 === 3 ? "翻开下一章" : "进入下一季") + icon("arrow"),
        "red",
      )
    : "";
  return (
    '<section class="desk"><header>' +
    btn("home", icon("home") + "官场浮生记", "logo") +
    "<div>" +
    btn("log", icon("file") + "履职档案") +
    controls() +
    '</div></header><div class="spread">' +
    '<aside><div class="land"><small>第' +
    "一二三四五六"[Math.floor(s.turn / 4)] +
    "章</small><h2>" +
    ch[0] +
    '</h2></div><div class="profile"><h3>' +
    esc(s.name) +
    "　<small>" +
    posts[s.rank] +
    "</small></h3>" +
    s.stats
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
    '<div class="target"><b>年终晋升条件</b><br>民意 ≥ ' +
    m +
    "　实绩 ≥ " +
    p +
    "　风险 ≤ " +
    risk +
    "</div>" +
    jobNote(s, s.turn) +
    (!r && s.draft == null && !needsJob(s) && !pendingField(s)
      ? btn("people", "走访故交　" + (2 - s.visits.length) + " / 2 " + icon("arrow"), "outline")
      : "") +
    "</div></aside>" +
    '<section class="paper">' +
    (needsJob(s)
      ? jobPage(s)
      : s.draft != null
        ? reportPage(s)
        : pendingField(s)
          ? fieldPage(s)
          : '<div class="folio">' +
            dateOf(s.turn) +
            "　／　" +
            c[1] +
            "<span>第 " +
            String(s.turn + 1).padStart(2, "0") +
            " 件</span></div>" +
            "<h2>" +
            c[0] +
            "</h2>" +
            fieldReport(s, s.turn) +
            afterword(s) +
            (s.notice ? '<div class="echo">' + s.notice + "</div>" : "") +
            "<p>" +
            c[2] +
            "</p><blockquote>“" +
            c[4] +
            "” <small>—— " +
            c[3] +
            "</small></blockquote>" +
            (r ? receipt : '<div class="decide">请批示</div>' + choices)) +
    '</section></div><div class="foot">' +
    ch[2] +
    "</div></section>"
  );
}
function finale() {
  const s = state,
    e = endings[s.end];
  const recap = [0, 7, 14, 21]
    .filter((i) => i < s.log.length)
    .map((i) => "<p>" + dateOf(i) + "　" + optionsFor(s, i)[s.log[i].pick][0] + "</p>")
    .join("");
  return (
    '<section class="final"><div class="paper"><div class="folio">临江县 · 个人档案　' +
    dateOf(s.turn) +
    "</div><h2>" +
    e[0] +
    "</h2><p>" +
    e[1] +
    "</p><h3>" +
    esc(s.name) +
    " · " +
    posts[s.rank] +
    " · 经办 " +
    s.log.length +
    " 件</h3>" +
    (s.turn === 23 && s.end >= 2 ? btn("radio-open", "接任卷二 · 临江夜班", "red") : "") +
    retirement(s) +
    familyEnding(s) +
    recap +
    '<div class="actions">' +
    btn("home", "返回首页", "red") +
    btn("log", "履职档案", "outline") +
    btn("gallery", "结局图鉴", "outline") +
    "</div></div></section>"
  );
}
function paint() {
  if (state.end !== null && !found.includes(state.end)) {
    found.push(state.end);
    write(gallery, found);
  }
  write(key, state);
  app.innerHTML = story();
  window.scrollTo(0, 0);
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const a = el.dataset.act,
    i = Number(a.at(-1));
  if (a === "sound") {
    sound = !sound;
    el.closest("nav").outerHTML = controls();
  }
  tone();
  if (a.startsWith("job")) {
    acceptJob(state, i);
    paint();
    return;
  }
  if (a.startsWith("radio-")) return radioClick(a.slice(6));
  if (a.startsWith("field") || a === "confirm" || a === "undo") {
    fieldAction(state, a.startsWith("field") ? i : a);
    paint();
    if (pendingField(state)) document.querySelector(".capacity").scrollIntoView({ block: "center" });
    return;
  }
  if (a === "close") panel.close();
  if (a === "home") home();
  if (a === "new") newGame();
  if (a === "resume") paint();
  if (a === "log") ledger();
  if (a === "people") people();
  if (a.startsWith("visit")) {
    visit(state, i);
    panel.close();
    paint();
  }
  if (a.startsWith("pick")) {
    if (state.turn % 4 === 3) state.draft = i;
    else settle(state, i);
    paint();
  }
  if (a === "revise") {
    delete state.draft;
    paint();
  }
  if (a.startsWith("report")) {
    signReport(state, i);
    paint();
  }
  if (a === "next") {
    advance(state);
    paint();
  }
  if (a === "help")
    modal(
      "履职须知",
      "<h3>年度委托</h3><p>新局每年春季抽两封便笺，可接一项或拒绝。冬季按批示和年报验收，奖惩计入晋升。旧存档可照常走完。</p><h3>十三号的故事</h3><p>每章有一次现场行动。调查地点、谈判、核对单据、修路、听证和调度的结果会影响后续人物与资源。走访现场不可撤回，其他安排确认前可以调整。</p><h3>六年，二十四份批示</h3><p>每季选择一份批示，回执显示实际变化。旧事可能在几年后重现，履职档案保留每次选择。</p><h3>预算与人情</h3><p>每年拨款 6 点，最多结转 2 点。每年可走访两位故交，累计来往两次能解锁特别方案。走访也会增加风险。</p><h3>考核与结局</h3><p>每年冬季先拟批示，再和马主任写年报。报喜能换实绩，次年复查会追责。材料和批示一并计入考核，三项全部达标晋升一级。风险达到 80 或民意归零，批示结算时提前离任。正常任满后，职位、风险、民意和故交关系决定结局。</p><p>进度自动保存在当前浏览器。新局覆盖上一次进度，结局图鉴永久保留至清除浏览器数据。</p>",
    );
  if (a === "gallery")
    modal(
      "结局图鉴 · " + found.length + " / 7",
      endings
        .map(
          ([title, desc], j) =>
            "<article><h3>0" +
            (j + 1) +
            "　" +
            (found.includes(j) ? title : "尚未收录") +
            "</h3><p>" +
            (found.includes(j)
              ? desc
              : [
                  "风险达到 80",
                  "民意降至零",
                  "广结故交，兼顾民意、晋升与清白",
                  "至少四次晋升",
                  "赢得乡亲们的认可，少些升迁",
                  "带着过高的风险任满",
                  "平凡地走完六年",
                ][j]) +
            "</p></article>",
        )
        .join(""),
    );
});
home();
