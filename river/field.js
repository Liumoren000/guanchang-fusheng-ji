// 一条独立的家庭故事线。只保存选择编号，刷新时按历史重建现场。
const fieldTurns = [0, 4, 9, 12, 17, 20];
const fieldNames = [
  "没写进地图的十三号",
  "工号四一七",
  "消失的第三车",
  "用铅笔修一条路",
  "第二份复印件",
  "六小时以前",
];
const fieldKinds = ["沿街走访", "安置谈判", "单据比对", "线路规划", "公开听证", "抢险调度"];
const historyAt = (s, t) => s.field?.[t]?.moves || [];
const hasMove = (s, t, i) => historyAt(s, t).includes(i);
const gotProof = (s) => s.field?.[9]?.success === true;
const witness = (s) => hasMove(s, 0, 1) || hasMove(s, 4, 0);
const safeRoad = (s) => hasMove(s, 12, 2);
function fieldScene(s) {
  const was = hasMove(s, 0, 1),
    kept = hasMove(s, 4, 0),
    proof = gotProof(s);
  switch (s.turn) {
    case 0:
      return {
        intro: [
          "长途车把你放在县城外。一个穿红雨鞋的小姑娘替你带路，拐了三个弯，停在一堵新刷的白墙前。",
          "“我叫小满。我妈说你们今天来数人。你看，十二号，十四号。那我家算不算人？”",
          "她用指甲刮开白灰，底下露出一个蓝色的「13」。巷口，接你报到的吉普车按了两声喇叭。司机探出头来：“同志，快点儿！咱们下乡听取群众意见的会快迟到了。”",
        ],
        rule: "还有二十分钟。每处走十分钟，只能去两处，走过就不能回头。",
        items: [
          ["堤脚 · 量水尺", "水尺侧面有两排钉眼。周岚把尺子往下挪回半尺：“有人嫌今年的水太高了。”"],
          [
            "十三号 · 敲门",
            "女工陈秀英递给你半张粮票。背面写着母女俩的名字。小满叮嘱你别折，另一半还要买面。",
          ],
          ["村口 · 找司机", "司机把车钥匙扔给你：“后座有历年灾情表。你们先学会开车，才好下乡。”"],
        ],
        limit: 2,
        noUndo: true,
        cost: [1, 1, 1],
        unit: "处",
        finish: 2,
        resolve: (m) => [
          m.includes(1)
            ? "你把粮票夹进了报到证。小满站在后窗外，一直看着车开出巷子。"
            : "等你再回头，十三号又被刷白了。你没问到小满母亲的名字。",
          [m.includes(1) ? 4 : 0, m.includes(2) ? 5 : 0, m.includes(0) ? -5 : 0, 0],
          m.includes(1),
        ],
      };
    case 4:
      return {
        intro: [
          was
            ? "报到证里的半张粮票掉了出来。来人捡起它说：“这回轮到你给我带路了。”陈秀英瘦得差点让你没认出来。"
            : "小满领着母亲进了办公室。“你去年没进我家，今天她自己来了。”她母亲叫陈秀英，工号四一七。",
          "厂长把搪瓷杯扣在桌上。“我出五万。再多一分，买家就走。”沈师傅把杯子翻过来：“好，五万怎么分，今天当着大家说清楚。”",
        ],
        rule: "谈判款共 5 万。工会要求保工龄或补薪，厂方要求能复工或签约。两方都同意才算达成协议。也可以带着分歧散会。",
        items: [
          ["保留临时工工龄", "工会同意 · 秀英可作证"],
          ["先补三个月欠薪", "工会同意 · 民意回升"],
          ["维修生产线", "厂方同意 · 增加实绩"],
          ["接受买家附加条款", "厂方同意 · 结余转入预算，增加风险"],
        ],
        cost: [2, 3, 3, 2],
        limit: 5,
        unit: "万",
        finish: 1,
        resolve: (m) => {
          const ok = m.some((i) => i < 2) && m.some((i) => i >= 2);
          return [
            ok
              ? m.includes(0)
                ? "秀英签下名字。她从工作服里摸出一把库房钥匙：“厂子可别急着卖，里面还有东西。”"
                : "工资发到了每个人手里。秀英没领到工龄证明，明年她得重新找工作。"
              : "两方都没签字。沈师傅把会议纪要里“圆满”两个字用烟头烫掉了。",
            [m.includes(1) ? 7 : 2, ok ? 5 : -4, m.includes(3) ? 7 : -2, m.includes(3) ? 1 : 0],
            ok,
          ];
        },
      };
    case 9:
      return {
        intro: [
          kept
            ? "秀英用那把钥匙开了库门。车轮印一直通向江边。"
            : "老厂的门锁换了。小满从围墙底下递出一捆沾着机油的收据。",
          "许平借来一台放大机。暗房里，三辆往桥上运砂石的车，在纸上显了影。",
          "“别看总吨数。有人同一分钟在两个地方过了磅。帮我把能证明这件事的两联挑出来。”",
        ],
        rule: "选两联互相矛盾的原始记录。两地相距 24 公里，只有一次送检机会。",
        items: [
          ["甲 · 厂门地磅", "临 031　08:15　净重 7 吨"],
          ["乙 · 桥头地磅", "临 013　08:15　净重 7 吨"],
          ["丙 · 桥头地磅", "临 031　09:40　净重 6 吨"],
          ["丁 · 厂门地磅", "临 013　08:15　净重 7 吨"],
        ],
        limit: 2,
        cost: [1, 1, 1, 1],
        unit: "联",
        finish: 2,
        resolve: (m) =>
          m.includes(1) && m.includes(3)
            ? [
                "两张磅单上的“临 013”连墨点都一样。许平在暗房里洗了两套照片，一套交你，一套封进铁皮盒。",
                [0, 6, -7, 0],
                true,
              ]
            : [
                "鉴定员退回了送检袋：“这两张不能证明同车同时出现在两地。”等你再去，库房已经腾空。",
                [0, -2, 4, 0],
                false,
              ],
      };
    case 12:
      return {
        intro: [
          "规划室的沙盘上，十三号被做成了一块可以拔掉的木头。小满已经上初中，放学后她来给沙盘涂颜色。",
          "“老师说两点之间直线最短。我想问问，搬家算不算绕路？”她拿蓝铅笔把河滩涂到了你手边。",
        ],
        rule: "先画一条防汛应急路线，从县城经过一个中转点抵达新桥。总里程不能超过 7 里。选择中转点后再选终点，可撤回重画。",
        items: [
          ["南街", "拆迁近路"],
          ["河滩", "低洼便道"],
          ["旧厂", "保留南街"],
          ["新桥北口", "高地出口"],
          ["新桥南口", "沿江出口"],
        ],
        cost: [2, 1, 4, 4, 3],
        limit: 7,
        unit: "里",
        finish: 2,
        route: true,
        resolve: (m) => {
          const high = m[1] === 3;
          return [
            m[0] === 2
              ? "备选路线穿过旧厂。小满把十三号按回沙盘：“下次我带你走这条路。”"
              : m[0] === 0
                ? "按这份草案，一百二十户得搬迁。小满把那块小木头装进了书包。"
                : "路线画在河滩上。周岚用蓝铅笔在图纸上标出了汛期水线。",
            [m[0] === 2 ? 7 : m[0] === 0 ? -5 : 0, 8 - m[0] * 2, high ? -4 : 5, 0],
            high,
          ];
        },
      };
    case 17:
      return {
        intro: [
          proof
            ? "许平带来那个铁皮盒。两张底片被分开放在信封里。"
            : "许平的铁皮盒里空空荡荡。“没有磅单，今天只能靠人说话。”",
          witness(s)
            ? "秀英坐在走廊里：“当年你肯把我的名字写进去，今天我肯签字。”"
            : "秀英隔着玻璃看着你：“当年你们谁也不肯听我说话，拿什么给你作证？”",
          "主持人把茶杯往右一推：“先举证，再请证人。最后给对方一次答辩机会。谁把顺序搞反，谁回去重新排队。”",
        ],
        rule:
          "依次安排三次发言。磅单或行车本先于证词，答辩放在最后。过往经历决定谁愿意出面。" +
          (!proof && s.log[16].pick === 1
            ? "你曾找供货商统一说法，司机已撤回行车本。今天只能备案。"
            : "流程失误将失去立案机会。"),
        items: [
          ["厂长答辩", "回应质疑"],
          ["出示两张磅单", proof ? "原件俱全" : "未取得有效物证"],
          ["陈秀英作证", witness(s) ? "愿意出席" : "拒绝出席"],
          ["宣读匿名信", "只有陈述，没有物证"],
          ["听取记者证词", "许平愿意公开身份"],
          ["调取司机的原始行车本", !proof && s.log[16].pick !== 1 ? "司机愿意交出行车本" : "司机拒绝出席"],
        ],
        cost: [1, 1, 1, 1, 1, 1],
        limit: 3,
        unit: "次",
        finish: 3,
        blocked: [!proof ? 1 : -1, !witness(s) ? 2 : -1, proof || s.log[16].pick === 1 ? 5 : -1],
        resolve: (m) => {
          const ok = [1, 5].includes(m[0]) && [2, 4].includes(m[1]) && m[2] === 0;
          return [
            ok
              ? m[1] === 2
                ? "厂长说不认识陈秀英。她转过身，背出他每个月来领劳保鞋的尺码。书记员翻到新的一页，写下“立案”。"
                : "许平摘下记者证：“那天我在桥头，我能认出司机。”案子立了，他也失去了匿名。"
              : "散会时，登记簿上只有“情况反映”四个字。许平没扔掉底稿，他说下次还得用。",
            [ok ? 7 : -2, ok ? 6 : -2, ok ? -10 : 5, 0],
            ok,
          ];
        },
      };
    case 20: {
      const boat = s.log[8]?.pick === 0,
        raised = s.field?.[12]?.success;
      const hours = 6 + (s.log[18]?.pick === 2 ? 1 : 0);
      return {
        intro: [
          "小满在电台里报出自己的名字。六年前她还够不着门铃，现在是临江最年轻的报汛员。",
          "“十三号巷口还有八户。厂里十二个夜班工。卫生院那边，四个病人都不能走。”",
          boat ? "学生专船已经发动，南街能省两小时。" : "码头上只有一艘漏水的木船。你们得从陆路走。",
          raised ? "新桥北口还在通车，救护车可以抄近道。" : "桥南的便道已经漫水，救护车要绕行。",
          safeRoad(s) ? "你标出的旧厂线还在，工人们能提前一小时撤出。" : "厂区没有应急专线，进出得花两小时。",
        ],
        rule:
          "洪峰前只有一支队伍。分配工时，尽量覆盖三地。未抵达的地点需要居民自行避险。" +
          (hours === 7 ? "去年的演习争取了额外一小时。" : ""),
        items: [
          ["南街十三号", "八户居民"],
          ["印染厂", "十二名夜班工"],
          ["卫生院", "四名卧床病人"],
        ],
        cost: [boat ? 1 : 3, safeRoad(s) ? 1 : 2, raised ? 2 : 3],
        limit: hours,
        unit: "小时",
        finish: 1,
        resolve: (m) => [
          m.length === 3
            ? "最后一辆车驶上堤顶。小满把三张点名册叠在一起，第一次叫你“老同事”。"
            : !m.includes(0)
              ? "南街的人爬上了屋顶。电台里小满不停地报着门牌，等下一趟船。"
              : !m.includes(1)
                ? "夜班工砸开天窗，在厂房顶上等到了天亮。"
                : "护士把床拆了，四个病人被人背上二楼。",
          [m.length * 6 - 10, m.length * 3, 10 - m.length * 5, 0],
          m.length === 3,
        ],
      };
    }
  }
}
function pendingField(s) {
  return fieldTurns.includes(s.turn) && !s.field?.[s.turn]?.done && !s.result && s.end === null;
}
function available(f, m, i) {
  if (!f.items[i] || m.includes(i) || f.blocked?.includes(i)) return false;
  if (f.route && (m.length === 2 || (m.length === 0) !== i < 3)) return false;
  return [...m, i].reduce((sum, j) => sum + f.cost[j], 0) <= f.limit;
}
function fieldAction(s, action) {
  if (!pendingField(s)) return;
  s.field ??= {};
  const work = (s.field[s.turn] ??= { moves: [] }),
    m = work.moves,
    f = fieldScene(s);
  if (action === "undo" && !f.noUndo) m.pop();
  else if (action === "confirm" && m.length >= f.finish) {
    const [text, delta, success] = f.resolve(m);
    const prev = s.stats;
    s.stats = prev.map((v, i) => (i === 3 ? v + delta[i] : clamp(v + delta[i])));
    Object.assign(work, { done: true, text, success, delta: s.stats.map((v, i) => v - prev[i]) });
  } else if (Number.isInteger(action) && available(f, m, action)) m.push(action);
}
function fieldPage(s) {
  const f = fieldScene(s),
    m = historyAt(s, s.turn),
    index = fieldTurns.indexOf(s.turn);
  const used = m.reduce((sum, i) => sum + f.cost[i], 0);
  const order = m.map((i) => f.items[i][0]).join(" → ");
  const items = f.items
    .map(([name, hint], i) => {
      const n = m.indexOf(i);
      return (
        '<button data-act="field' +
        i +
        '" class="tile ' +
        (n >= 0 ? "selected" : "") +
        '" ' +
        (available(f, m, i) ? "" : "disabled") +
        "><b>" +
        (n >= 0 ? n + 1 + " · " : "") +
        name +
        "</b><small>" +
        (f.noUndo && n < 0 ? "前往调查" : hint) +
        "</small><span>" +
        f.cost[i] +
        f.unit +
        "</span></button>"
      );
    })
    .join("");
  return (
    '<div class="field"><div class="folio">' +
    dateOf(s.turn) +
    " · " +
    fieldKinds[index] +
    "<span>现场 0" +
    (index + 1) +
    "</span></div><h2>" +
    fieldNames[index] +
    "</h2>" +
    f.intro.map((line) => "<p>" + line + "</p>").join("") +
    '<div class="brief">' +
    f.rule +
    '</div><div class="capacity">已用 ' +
    used +
    " / " +
    f.limit +
    " " +
    f.unit +
    '<progress max="' +
    f.limit +
    '" value="' +
    used +
    '"></progress></div>' +
    '<div class="tiles">' +
    items +
    '</div><p class="sequence">' +
    (f.route ? "县城 → " : "") +
    (order || "等待安排") +
    '</p><div class="actions">' +
    (!f.noUndo && m.length ? btn("undo", "撤回上一步", "outline") : "") +
    '<button data-act="confirm" class="red" ' +
    (m.length < f.finish ? "disabled" : "") +
    ">" +
    ["回县里报到", "结束谈判", "送交鉴定", "提交备选路线", "召开听证会", "下达调令"][index] +
    icon("arrow") +
    "</button></div></div>"
  );
}
function fieldReport(s, t) {
  const f = s.field?.[t];
  if (!f?.done) return "";
  return (
    '<div class="brief"><b>' +
    fieldNames[fieldTurns.indexOf(t)] +
    " · 现场回音</b><div>" +
    f.moves.map((i) => fieldScene({ ...s, turn: t }).items[i][0]).join(" → ") +
    "</div><p>" +
    f.text +
    "</p>" +
    effects(f.delta) +
    "</div>"
  );
}
function familyEnding(s) {
  if (!s.field?.[0]?.done) return "";
  const who = hasMove(s, 0, 1)
    ? "你收到了半张粮票。拼上报到证里那半张，背面刚好是一个完整的地址。"
    : "小满寄来一块蓝底白字的旧门牌。信封上写着：“现在你总记得我家在哪了吧。”";
  const hearing = s.field?.[17];
  const trial = hearing
    ? hearing.success
      ? "印染厂的案子终于有了结果。秀英补领了工龄证明，第一件事是给女儿买一双不漏水的雨鞋。"
      : "秀英还在跑档案馆。许平每年替她拍一张照片，照片背后写着第几次来。"
    : "";
  const flood = s.field?.[20];
  const finale = flood
    ? flood.success
      ? "那一夜，三处点名册上没有留下一个空格。新年第一天，小满把十三号改成了报汛站。"
      : hasMove(s, 20, 0)
        ? "小满把那份没能跑完的调度单贴在电台门上。第二年，她申请了第二支救援队。"
        : "小满在屋顶守了一夜。开春后，十三号门口多了一条她自己攒钱买的船。"
    : "";
  return (
    '<section class="brief"><b>尾声 · 十三号的来信</b><p>' +
    [who, trial, finale].filter(Boolean).join("</p><p>") +
    "</p></section>"
  );
}
function afterword(s) {
  const letters = {
    1: hasMove(s, 0, 1)
      ? "小满给祠堂送来一盆面条。她坚持你也得领一碗：“你手里那半张票，就是饭钱。”"
      : "名单念到十二号，下一户就是十四号。巷子里一个穿红雨鞋的孩子把手举了又放下。",
    3: "跨年夜，你在值班室接到一通电话。有人只说了四个数：“零、四、一、七。”电话挂断前，你听见织布机停了。",
    5: "送鱼的孩子是小满。她拿棉线给鱼系了个活结，说母亲下班回来能认出是哪一缸染料。",
    6: hasMove(s, 4, 0)
      ? "“说好保工龄，怎么还是漏了她？”沈师傅把你签过字的协议摊平。纸背上透出一行字：库房钥匙未交。"
      : "小满把工牌放在名单旁边。零四一七。你终于想起那个跨年夜的电话。",
    7: "离开厂门口时，秀英喊住你。“那晚是我打的电话。我看见三车砂石进了厂，磅单上却写着送去建桥。那时候，我不敢报名字。”",
    8: "渡船靠岸，小满从校服口袋掏出一只小相机。许平教她拍照，第一卷胶卷全是车牌。",
    10: gotProof(s)
      ? "席间有人问，许记者最近还洗不洗相片。你忽然明白，这顿饭请的是谁。"
      : "散席后，司机塞给你一张纸：“我那天压根没过桥。要是有人问，就说我没来过。”",
    11: "通车仪式那晚，许平来借你办公室的电话。打完，他把话筒搁在桌上：“他们要把南街从地图上抹掉了。”",
    13: hasMove(s, 12, 0)
      ? "小满背着书包坐在最后一排。轮到她时，她把沙盘上的小木屋摆到话筒前：“我代表它。”"
      : "小满在会场门外给人画地图。她用蓝笔标出十三号，再把每一处能上堤的台阶画上去。",
    15: "庆功宴上，许平把外衣搭在你椅背上。口袋里有一张纸条：“明早七点，别让收发室先开信。”",
    18: s.field?.[17]?.success
      ? "听证笔录附了一张厂长的出差单。报销日期正好是那三辆车进厂的日子。"
      : "秀英把散会后捡到的复写纸铺在灯下。“他们连不立案的理由，都是前一天打好的。”",
    19: "深夜，小满在电话里练习报汛。她已经能一口气念完南街所有门牌。念到十三，她故意停下来，等你答一声“到”。",
    21: hasMove(s, 20, 0)
      ? "岸上的小满裹着军大衣，仍在替船工数人。她把自己也算了进去。"
      : "电台里传来小满的声音：“我们还在屋顶。灯没电了，白床单看得见吗？”",
    23: "你翻到卷宗第一页。两张水位表之间夹着一张小学生作业纸，题目是《长大以后》。纸上只有一句话：“我要做那个点名的人。”",
  };
  return s.field?.[0]?.done && letters[s.turn] ? '<p class="letter">' + letters[s.turn] + "</p>" : "";
}
