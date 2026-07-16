// =====================================================
// 事件库 - 讽刺风格的官场事件
// 每个事件: { title, desc, choices: [{ text, hint?, effects: {stat: +/- value} }], condition? }
// =====================================================

const EVENTS = [
// ============ 办事员专属事件 ============
    {
        id: 'clerk_run_errands',
        title: '📋 跑腿送文件', minRank: 0, maxRank: 0,
        desc: '领导让你去送一份加急文件去 5 楼，<span class="quote">"小张，10 分钟内回来，耽误了会议你负责。"</span>你看着电梯前的长队……',
        choices: [
            { text: '【爬楼梯】10 分钟内送到', effects: { perf: 2, rep: 1 } },
            { text: '【等电梯】迟 3 分钟到', effects: { perf: -1, rep: -2 } },
            { text: '【请同事帮送】但欠下人情', effects: { rel: 3, perf: -2, guilt: 1 } },
        ],
        minRank: 0, maxRank: 2,
    },
    {
        id: 'clerk_print_documents',
        title: '🖨 复印机又卡纸了', minRank: 0, maxRank: 1,
        desc: '明天领导开会要 30 份材料，你排队到复印机前——又双叒叕卡纸了。<br><br>前面 5 个人在排队。你在 17:58，距离下班 2 分钟。',
        choices: [
            { text: '【加班搞定】回家晚了 1 小时', effects: { perf: 3, rep: 2 } },
            { text: '【放弃 1-5 页】领导明天发现缺', effects: { rep: -5, perf: -3 } },
            { text: '【自己掏钱去打印店】30 元', effects: { money: -30, rep: 3, perf: 2 } },
        ],
        minRank: 0, maxRank: 2,
    },
    {
        id: 'clerk_pour_tea',
        title: '☕ 续水的学问', minRank: 0, maxRank: 0,
        desc: '会议室里局长讲话讲到一半，杯子空了。所有人都看向新来的你。<br><br>续还是不续？什么时候续？用什么杯子？水温多少？',
        choices: [
            { text: '【悄悄续上】水八分满，杯把朝右', effects: { rel: 5, perf: 1 } },
            { text: '【等会议结束再续】', effects: { rep: 1 } },
            { text: '【假装没看见】', effects: { rel: -5, rep: -2 } },
        ],
        minRank: 0, maxRank: 2,
    },

// ============ 入门级事件（科员-副科）============
    {
        id: 'collect_bribe_construction',
        title: '🤝 工程老板来访', minRank: 5, maxRank: 9,
        desc: '一个本地的建筑老板来到你办公室，关上门后说：<span class="quote">"领导，我那个项目多亏您关照。一点心意，不成敬意。"</span>他推过来一个信封。<br><br>信封鼓鼓的，目测至少 3 万。',
        choices: [
            { text: '【拒收】"你拿回去，这是规矩。"', effects: { cln: 5, rep: 3, guilt: 0 } },
            { text: '【暗示】"你这个项目……后续还有什么打算？"', effects: { money: 10000, guilt: 4, cln: -3 } },
            { text: '【收下】笑纳并示意他坐', effects: { money: 30000, guilt: 8, cln: -5, rel: 5 } },
            { text: '【狮子大开口】"你这个意思……还差点意思。"', effects: { money: 100000, guilt: 15, cln: -10, rel: 8 } },
        ],
        minRank: 5, maxRank: 8,
    },

    {
        id: 'collect_bribe_land',
        title: '🏘 土地出让金"感谢"', minRank: 7, maxRank: 9,
        desc: '某房地产老板约你打高尔夫，<span class="quote">"领导，最近那块地的事多亏您帮忙。一点茶水费，您别嫌弃。"</span>推过来一张银行卡。<br><br>秘书在你耳边悄悄说：<span class="quote">"里面至少 10 万。"</span>',
        choices: [
            { text: '【推回去】"这不合适。"', effects: { cln: 8, rep: 5, guilt: 0 } },
            { text: '【只喝茶】推掉卡，留下礼', effects: { rel: 5, perf: 2, guilt: 2 } },
            { text: '【收下】收卡回家', effects: { money: 100000, guilt: 15, cln: -10, rel: 8 } },
        ],
        minRank: 7, maxRank: 8,
    },

    {
        id: 'buy_promotion_offer',
        title: '📞 "上面有人找你"', minRank: 2, maxRank: 15,
        desc: '一个老朋友私下给你打电话：<span class="quote">"兄弟，最近有个机会，要不要试试？我认识组织部的 XX，需要的话我帮你引荐。花费嘛……准备好 5-10 万就行。"</span><br><br>你心动吗？',
        choices: [
            { text: '【正路】走正常考核程序', effects: { rep: 3, perf: 5, guilt: 0 } },
            { text: '【小打小闹】1 万试试水', effects: { money: -10000 } },
            { text: '【中度公关】3 万上道', effects: { money: -30000 } },
            { text: '【重金开路】5 万砸下去', effects: { money: -50000 } },
            { text: '【孤注一掷】10 万赌一把', effects: { money: -100000 } },
        ],
        minRank: 10, maxRank: 14,
    },

// ============ 入门级事件（科员-副科）============
    {
        id: 'fix_road',
        title: '修补坑洼路面', maxRank: 2,
        desc: '辖区有一段路坑坑洼洼，群众投诉不断。领导把任务交给你：<span class="quote">"小张，你负责把这个事儿解决一下。"</span><br><br>你看着那段 200 米的烂路，盘算着时间和精力。',
        choices: [
            { text: '【老实人】蹲现场盯施工，催工程队加班加点', effects: { perf: 5, rep: 5, cln: 2 }, hint: '踏实肯干，但政绩一般' },
            { text: '【留痕派】草草铺柏油 + 拉横幅拍照 + 写 3000 字创新汇报', effects: { perf: 25, rel: 5, guilt: 4 }, hint: '领导赏识度暴增，坑依然在' },
            { text: '【外包】找关系户施工队，让他们赚点，但质量得保证', effects: { perf: 12, rel: 3, cln: -3 } },
        ]
    },

    {
        id: 'inspection_welcome',
        title: '上级检查团来了', maxRank: 6,
        desc: '省里要来检查"乡村振兴"工作。你负责准备迎检材料。<br><br>单位的真实情况是：<span class="highlight">示范村里有三户人家的墙是临时刷白的，垃圾桶有两百个是借来的</span>。',
        choices: [
            { text: '【老实人】如实汇报：建议给基层更多时间', effects: { rep: 3, perf: -5, rel: -5 } },
            { text: '【常规迎检】精心准备汇报材料、确定参观路线、彩排问答', effects: { perf: 12, rel: 5, guilt: 3 } },
            { text: '【完美包装】连夜把借来的垃圾桶贴上编号，每个村安排"临时演员"', effects: { perf: 30, rel: 8, guilt: 6 }, hint: '检查团非常满意，本地媒体要采访你' },
        ]
    },

    {
        id: 'report_writing',
        title: '年终总结报告', maxRank: 6,
        desc: '又到了写年终总结的时候。今年的硬指标：招商引资 +10%、群众满意度 +5%。<br><br>实际情况是：<span class="highlight">招商引资勉强达标，群众满意度不升反降</span>。',
        choices: [
            { text: '【老实人】如实写：暴露问题，提出改进', effects: { rep: 4, perf: -3, cln: 3 } },
            { text: '【春秋笔法】用"稳中有进""逆势上扬"等模糊表述', effects: { perf: 8, guilt: 2 } },
            { text: '【数字魔术】"圆满完成""超额完成"换种说法即可', effects: { perf: 18, rel: 4, guilt: 4 } },
        ]
    },

    {
        id: 'media_visit',
        title: '媒体采访', maxRank: 4,
        desc: '某省级媒体记者要来做"基层治理创新"专题报道。宣传部希望"亮点突出"。<br><br>你手里其实没什么亮点。',
        choices: [
            { text: '【老实人】如实介绍：基层工作繁琐，难以出彩', effects: { rep: 5, perf: -3 } },
            { text: '【包装】提前布置"示范点"，安排"群众演员"接受采访', effects: { perf: 20, rel: 8, guilt: 5, rep: -2 } },
            { text: '【回避】婉拒采访，理由是"工作太忙"', effects: { rel: 2, perf: 2 } },
        ]
    },

    {
        id: 'research_visit',
        title: '领导调研', minRank: 4, maxRank: 9,
        desc: '某位副省级领导下周来你辖区调研"基层减负"。<br><br>问题是：基层负担这些年反而越来越重。',
        choices: [
            { text: '【实话实说】让基层干部反映真实情况', effects: { rep: 8, perf: -5, rel: -8 } },
            { text: '【迎检模式】准备"减负典型材料"、指定发言人', effects: { perf: 18, rel: 5, guilt: 6 } },
            { text: '【创新形式】请领导先去食堂吃饭，参观图书室，看不到基层', effects: { perf: 25, rel: 8, guilt: 5 } },
        ]
    },

    {
        id: 'welcome',
        title: '欢迎加入体制', minRank: 0, maxRank: 16,
        desc: '你终于穿上了那身藏蓝色的夹克，配着锃亮的皮鞋和别在胸前的工牌。你站在某局办公楼的门口，看着门楣上的金字，深吸一口气。<br><br>门卫大爷<span class="quote">"老刘"</span>正在传达室里喝豆浆。他抬头看了你一眼：<span class="quote">"又来一个。进去吧，记得——见领导别抬头，看路别看天，发文件别发错，开会别说话。"</span>',
        choices: [
            { text: '认真听完大爷的话，请教办公室规矩', effects: { perf: 3, rel: 2 } },
            { text: '塞给大爷一包好烟，表示感谢', effects: { rel: 5, cln: -3 } },
            { text: '点点头直接进去，觉得自己是天之骄子', effects: { perf: 1, rep: -1 } },
            { text: '【留痕】写一篇《初入体制感悟》，发到内网让领导看到', effects: { perf: 6, rel: 3, guilt: 2 } },
        ]
    },

    {
        id: 'first_meeting',
        title: '第一次开大会', maxRank: 4,
        desc: '入职第三天，你被叫去参加全局大会。会议室里坐满了人。局长在台上念着稿子，声音单调得像催眠曲。<br><br>你的任务是<span class="highlight">记录会议内容</span>，但你发现自己已经在神游天外。会议结束后，领导问你：<span class="quote">"小同志，今天讲的几个要点是什么？"</span>',
        choices: [
            { text: '硬着头皮回忆几个关键词', effects: { perf: 2, cln: 2 } },
            { text: '含糊其辞，说"我记在笔记本上了，需要整理一下"', effects: { rel: 3, perf: -1 } },
            { text: '老实承认走神了', effects: { rep: 3, perf: -2 } },
            { text: '【留痕】加班整理 5000 字《学习心得》，配九张会议照片', effects: { perf: 8, rel: 2, guilt: 3 } },
        ]
    },

    {
        id: 'tea_master',
        title: '办公室的茶道', maxRank: 2,
        desc: '办公室里李科长端着紫砂杯，慢悠悠地品茶。新来的小王战战兢兢地走过去：<span class="quote">"李科，这个文件您签个字。"</span><br><br>李科眼皮都没抬：<span class="quote">"放那儿吧。"</span>小王站了十分钟，最后讪讪地走了。<br><br>你观察到了这一切。',
        choices: [
            { text: '等李科喝完茶，心情好的时候再汇报', effects: { rel: 4, perf: 1 } },
            { text: '直接敲门打断他，说明事情紧急', effects: { perf: 3, rel: -3 } },
            { text: '主动给李科续水，拉近关系', effects: { rel: 5, rep: -2 } },
        ]
    },

    {
        id: 'printing_master',
        title: '打印机的哲学', maxRank: 2,
        desc: '办公室的打印机又卡纸了。你刚入职两周，已经成了"打印机首席工程师"。<br><br>隔壁办公室的<span class="quote">周大姐</span>又拿着 U 盘走过来：<span class="quote">"小张啊，帮我把这两份材料打 30 份。要双面的啊。要彩色。要胶装。要……"</span>',
        choices: [
            { text: '微笑着接过来，熟练操作', effects: { rel: 4, perf: 2 } },
            { text: '婉拒，说自己手头也很忙', effects: { rep: 2, rel: -4 } },
            { text: '开玩笑说"大姐您这是要出书啊"', effects: { rep: 3, rel: -2 } },
        ]
    },

    {
        id: 'red_envelope_first',
        title: '第一次面对红包', maxRank: 4,
        desc: '你负责的一项审批业务，办事人老陈顺利办完了。他临走时从包里掏出一个红包，<span class="highlight">塞进你抽屉</span>，小声说：<span class="quote">"一点心意，小意思。"</span><br><br>红包不大，但也不算小。你心跳加速。',
        choices: [
            { text: '坚决拒绝，告诉他这是违纪的', effects: { cln: 5, rep: 3, rel: 1 } },
            { text: '婉拒但请他喝茶，表示以后有事可以帮忙', effects: { rel: 3, cln: 2 } },
            { text: '犹豫了一下，收下了', effects: { cln: -8, rel: 5, perf: -1 } },
        ]
    },

    {
        id: 'inspection_visit',
        title: '上级来检查', maxRank: 4,
        desc: '区里要来检查"卫生城市"创建工作。整个科室紧急动员，李科把任务推给了你：<span class="quote">"小张，材料准备一下，下午检查组就到。"</span><br><br>你翻了翻过去三年的存档，发现数据<span class="highlight">有点对不上</span>。',
        choices: [
            { text: '如实整理，发现问题立刻上报李科', effects: { perf: 3, cln: 3, rel: 1 } },
            { text: '按现有数据整理，先应付检查再说', effects: { perf: 5, cln: -5, rel: 2 } },
            { text: '找老同志请教，看看以前怎么处理的', effects: { rel: 3, perf: 1 } },
        ]
    },

    {
        id: 'petitioner',
        title: '群众上访', minRank: 0, maxRank: 8,
        desc: '一位头发花白的大妈颤巍巍地走进办公室，说要"找领导反映问题"。她儿子家的房子被强拆了，补偿款一直没到位。<br><br>但她不知道该找谁，也不知道该说什么。你是新来的，似乎没人愿意管这事。',
        choices: [
            { text: '认真听她讲完，帮她联系相关部门', effects: { rep: 5, perf: 2, rel: 1 } },
            { text: '告诉她"这事不归我们管，您去信访局"', effects: { perf: 1, rep: -3 } },
            { text: '给她倒杯水，告诉她明天再来，让领导接待', effects: { rel: 2, rep: 1 } },
            { text: '【留痕】请她在《群众满意度调查表》上签个"非常满意"', effects: { perf: 4, rep: -2, guilt: 4 } },
        ]
    },

    {
        id: 'work_overshare',
        title: '同事请你帮忙', maxRank: 4,
        desc: '同事小刘神秘地凑过来：<span class="quote">"兄弟，下班后陪我去个饭局。某老板请客，想跟我们领导谈个项目。你就坐那儿，别说话就行。"</span><br><br>你知道这种饭局不一般。',
        choices: [
            { text: '爽快答应，觉得这是学习机会', effects: { rel: 5, perf: 1, cln: -2 } },
            { text: '婉拒，说今晚有事', effects: { cln: 3, rep: 1 } },
            { text: '答应，但提出想要点什么回报', effects: { rel: 6, cln: -4, perf: -1 } },
        ]
    },

    // ============ 进阶事件（科级-处级）============
    {
        id: 'project_subcontract',
        title: '分包诱惑', maxRank: 6,
        desc: '你负责的某个工程项目要招标了。钱总——一个本地有头有脸的老板——私下找到你：<span class="quote">"张科，我做这行十年了，资质肯定没问题。这标，您看能不能关照一下？事后咱们都好说。"</span><br><br>他意味深长地拍了拍你的肩膀。',
        choices: [
            { text: '按规矩走招标流程', effects: { cln: 5, perf: 3, rel: 1 } },
            { text: '让他走正常流程，但私下帮他"美言几句"', effects: { cln: -3, rel: 5, perf: 1 } },
            { text: '暗示他"意思意思"，承诺给他中标', effects: { cln: -10, rel: 8, perf: -2 } },
        ]
    },

    {
        id: 'speech_draft',
        title: '领导讲话稿', maxRank: 6,
        desc: '王副局长下周要在一个重要会议上讲话。他把你叫过去：<span class="quote">"小张，你文笔好，帮我写个讲话稿。主题是新时代下的基层治理创新。要大气，要有高度，要有……嗯，要有我。"</span><br><br>你要在三天内交一份万字讲话稿。',
        choices: [
            { text: '老老实实写一份正儿八经的稿子', effects: { perf: 3, cln: 2 } },
            { text: '从网上找模板改一改，重点突出领导个人', effects: { perf: 2, rel: 4 } },
            { text: '花钱请"笔杆子"代写，自己坐享其成', effects: { rel: 3, perf: -2, cln: -3 } },
        ]
    },

    {
        id: 'fault_shifting',
        title: '甩锅大戏', maxRank: 6,
        desc: '某个项目出事了——数据有误，被上级通报批评。王副局长紧急召开会议。所有人都低着头。<br><br>王副局长清了清嗓子：<span class="quote">"这件事，我要问一下，谁负责这个数据？"</span><br><br>你的顶头上司李科突然看向你。',
        choices: [
            { text: '主动站出来承担责任', effects: { rep: 3, perf: 2, rel: 1 } },
            { text: '按李科的暗示，把责任推给下属小王', effects: { rel: 5, rep: -5, cln: -3 } },
            { text: '冷静分析问题，提出解决方案', effects: { perf: 5, rel: 2, rep: 2 } },
        ]
    },

    {
        id: 'birthday_gift',
        title: '领导过生日', maxRank: 4,
        desc: '你的顶头上司李科长下周过 50 大寿。办公室里几个老同志开始凑份子。你是新来的，正在犹豫。<br><br>司机小赵悄悄告诉你：<span class="quote">"上次局长过生日，副科以下没人少于 2000。"</span>',
        choices: [
            { text: '随大流，凑个中等档次的份子', effects: { rel: 4, cln: 1 } },
            { text: '狠狠心，送一份厚礼', effects: { rel: 7, cln: -3 } },
            { text: '坚持原则，只送一张亲手写的贺卡', effects: { cln: 5, rep: 2, perf: 1 } },
        ]
    },

    {
        id: 'wife_job',
        title: '家属的工作问题', maxRank: 4,
        desc: '你爱人最近辞职了，想找一份稳定的工作。她听说某事业单位正在招人，但是竞争激烈。<br><br>你的老同学张局正好分管那个单位。',
        choices: [
            { text: '找老同学帮忙', effects: { rel: 4, cln: -4, perf: -1 } },
            { text: '让她凭自己实力考', effects: { cln: 4, perf: 2, rep: 1 } },
            { text: '帮她在其他领域找找机会', effects: { perf: 2, cln: 3 } },
        ]
    },

    {
        id: 'media_interview',
        title: '媒体来访', maxRank: 6,
        desc: '一位记者联系到你，说想做一篇关于"基层公务员"的专题报道。她抛出几个"尖锐"的问题：<span class="quote">"您对 996 工作制怎么看？""您觉得基层最大的困境是什么？"</span><br><br>你知道领导最反感下属擅自接受采访。',
        choices: [
            { text: '婉拒采访，请记者联系宣传部门', effects: { rel: 2, perf: 2 } },
            { text: '在领导批准下接受采访，说一些官话套话', effects: { rel: 4, rep: 2, perf: 1 } },
            { text: '私下接受采访，说一些真心话', effects: { rep: 5, perf: 2 } },
        ]
    },

    {
        id: 'family_emergency',
        title: '家庭紧急情况', maxRank: 4,
        desc: '你父亲突发心脏病住院了。母亲打来电话，声音带着哭腔。<br><br>但你明天有一个重要的会议要主持。',
        choices: [
            { text: '立刻请假回老家', effects: { cln: 3, rep: 3, rel: -1, perf: -2 } },
            { text: '请护工照顾，自己坚守岗位', effects: { perf: 5, rel: 2, rep: -2 } },
            { text: '请半天假，速去速回', effects: { perf: 2, rel: 1 } },
        ]
    },

    {
        id: 'promotion_rumor',
        title: '晋升的传言', minRank: 0, maxRank: 15,
        desc: '办公室里有传言，说你可能被提拔为副科长了。但也有传言说，那个位子是留给"某某的人"的。<br><br>你该怎么办？',
        choices: [
            { text: '主动找领导汇报思想，表示想进步', effects: { rel: 5, perf: 1 } },
            { text: '什么都不做，等组织安排', effects: { cln: 3, perf: 1 } },
            { text: '私下活动，找关系帮忙', effects: { rel: 6, cln: -5 } },
        ]
    },

    {
        id: 'old_comrade',
        title: '老同志的"教诲"', maxRank: 4,
        desc: '老张是单位的"老资格"，明年就要退休了。他经常以"过来人"的身份"指点"你。<br><br>今天他又要给你上课了：<span class="quote">"小张啊，做人不能太死板。该低头时要低头。该说的说，不该说的……你就烂在肚子里。"</span>',
        choices: [
            { text: '虚心请教，表示自己还是新人', effects: { rel: 4, perf: 1 } },
            { text: '不置可否，笑着点头', effects: { perf: 2 } },
            { text: '反驳他，"新时代有新规矩"', effects: { rep: 4, perf: 1 } },
        ]
    },

    {
        id: 'subordinate_mistake',
        title: '下属捅娄子', maxRank: 4,
        desc: '你科室的小李在处理一份文件时出了大错——把市领导的名字写错了一个字。这种错误是要出大事的。<br><br>小李吓得脸色苍白，求你帮忙。',
        choices: [
            { text: '替他扛下来，先把文件改掉', effects: { rel: 5, perf: 2, cln: -3 } },
            { text: '让他自己去找领导承认', effects: { cln: 4, perf: 2, rep: 1 } },
            { text: '陪他一起去找领导', effects: { rel: 3, cln: 2, perf: 1 } },
        ]
    },

    // ============ 高级事件（处级-厅级）============
    {
        id: 'major_decision',
        title: '重大决策', minRank: 6, maxRank: 8,
        desc: '你作为副局长，分管一项重大工程。但工程预算明显偏低，按这个标准做，质量肯定不达标。<br><br>钱总私下找你：<span class="quote">"张局，我跟你说句实话，按这个预算，要么偷工减料，要么我亏本。您看……能不能申请追加预算？我给您留个位。"</span>',
        choices: [
            { text: '严格监督，确保质量，预算问题走正规流程', effects: { cln: 8, perf: 5, rep: 2 } },
            { text: '跟上级申请追加预算，但提出要收"协调费"', effects: { cln: -8, rel: 5, perf: 2 } },
            { text: '对钱总说"按规矩办"，暗示他可以走别的门路', effects: { cln: -3, rel: 6, perf: 3 } },
        ]
    },

    {
        id: 'beauty_problem',
        title: '年轻貌美的秘书', maxRank: 4,
        desc: '组织上给你配了一位新秘书小 A，年轻漂亮，业务能力强。<br><br>流言开始在单位里传开。你该怎么处理？',
        choices: [
            { text: '保持距离，公事公办', effects: { cln: 5, rep: 5, perf: 2 } },
            { text: '主动要求换一位男秘书', effects: { cln: 4, rel: 2 } },
            { text: '无视流言，继续合作', effects: { rel: 5, rep: -3 } },
        ]
    },

    {
        id: 'inspection_team',
        title: '巡视组来了', minRank: 5, maxRank: 15,
        desc: '省委巡视组下周进驻你们单位，为期一个月。所有人的神经都紧绷起来。<br><br>你的老下属偷偷告诉你：<span class="quote">"张局，您办公室那个柜子里，是不是……"</span>',
        choices: [
            { text: '立刻把"问题物品"处理掉', effects: { cln: -3, perf: 2 } },
            { text: '让他闭嘴，相信组织会调查清楚', effects: { cln: 5, perf: 3, rep: 2 } },
            { text: '主动找巡视组说明情况', effects: { cln: 8, perf: 5, rep: 3 } },
        ]
    },

    {
        id: 'wife_luxury',
        title: '妻子的奢侈品', maxRank: 8,
        desc: '你爱人最近买了一个名牌包，价格不菲。她说是"打折季买的"。<br><br>但你最近并没有给她多少零花钱。你的工资都数得过来。',
        choices: [
            { text: '追问钱的来源', effects: { cln: 2, rep: 1 } },
            { text: '假装不知道，默许', effects: { rel: 2, cln: -4 } },
            { text: '找个机会把包退掉', effects: { cln: 4, rep: 2 } },
        ]
    },

    {
        id: 'old_boss_retire',
        title: '老领导退休', minRank: 4, maxRank: 12,
        desc: '你的老领导、曾经的伯乐——王局长——要退休了。他私下找你：<span class="quote">"小张，我这一辈子……有些事，留了点尾巴。你……能不能帮忙处理一下？"</span><br><br>他意味深长地看了你一眼。',
        choices: [
            { text: '答应帮忙', effects: { rel: 8, cln: -10, perf: -2 } },
            { text: '婉拒，建议他自己处理', effects: { cln: 5, rep: 2 } },
            { text: '假装听不懂，建议他"相信组织"', effects: { cln: 8, rep: 3 } },
        ]
    },

    {
        id: 'public_outcry',
        title: '网络舆情', maxRank: 6,
        desc: '一个突发事件在网上发酵——某地某事件上了热搜。所有矛头指向你分管的部门。<br><br>宣传部门紧急开会，要求统一口径。',
        choices: [
            { text: '按宣传部门口径，"高度重视，正在调查"', effects: { rel: 4, perf: 3, rep: -3 } },
            { text: '主动回应，承认问题，提出整改', effects: { rep: 5, perf: 3, rel: 2 } },
            { text: '建议删帖、压热度', effects: { cln: -3, rel: 6, perf: 2 } },
        ]
    },

    {
        id: 'health_warning',
        title: '体检报告', maxRank: 4,
        desc: '你的体检报告出来了：<span class="highlight">高血压、脂肪肝、心律不齐</span>。<br><br>医生严肃地告诉你：<span class="quote">"张局，您这个身体状况，需要好好休息。否则……"</span><br><br>但下个月你有一个重要会议。',
        choices: [
            { text: '听从医生建议，请假休息', effects: { cln: 3, perf: -3, rep: 1 } },
            { text: '带病坚持工作，吃点药顶着', effects: { perf: 5, rel: 4, cln: -1 } },
            { text: '找个疗养基地"工作式休养"', effects: { perf: 2, cln: 2, rel: 3 } },
        ]
    },

    {
        id: 'secret_leak',
        title: '举报信', minRank: 2, maxRank: 14,
        desc: '你收到一封匿名举报信——有人举报你科室的小王存在经济问题。信中提到了一些细节，看起来不是空穴来风。<br><br>小王是你的得力下属。',
        choices: [
            { text: '上报纪检部门，让组织调查', effects: { cln: 5, perf: 3, rep: 2 } },
            { text: '私下找小王谈话，让他主动交代', effects: { rel: 5, cln: -2 } },
            { text: '把举报信烧掉，假装没收到', effects: { cln: -8, rel: 5, perf: -2 } },
        ]
    },

    {
        id: 'old_miss_chen',
        title: '陈小姐的邀请', maxRank: 4,
        desc: '某集团董事长秘书陈小姐私下联系你，说老板想请你吃饭。<span class="quote">"张局，就我们几个人，私密一点。老板说想跟您交个朋友。"</span><br><br>你知道这种"朋友"意味着什么。',
        choices: [
            { text: '拒绝，告诉她有事找正规渠道', effects: { cln: 5, perf: 2, rep: 1 } },
            { text: '赴宴，准备好听其言、观其行', effects: { rel: 5, perf: 2 } },
            { text: '主动要求参加，并暗示可以"合作"', effects: { cln: -8, rel: 8, perf: -1 } },
        ]
    },

    {
        id: 'second_child',
        title: '二孩政策', maxRank: 4,
        desc: '国家放开了二孩政策。你和爱人商量要不要再生一个。<br><br>你已经 40 多岁了，事业正在上升期。',
        choices: [
            { text: '响应号召，生个二孩', effects: { cln: 3, rep: 3, perf: -2 } },
            { text: '专注事业，放弃二孩', effects: { perf: 5, rel: -3 } },
            { text: '让爱人决定', effects: { rel: 2 } },
        ]
    },

    {
        id: 'mistress_problem',
        title: '同行的秘密', maxRank: 4,
        desc: '你的同事张副局，被人举报"生活作风问题"。纪委已经开始调查。<br><br>张副局私下找你，请你帮忙"活动"。',
        choices: [
            { text: '婉拒，建议他配合调查', effects: { cln: 5, rep: 2 } },
            { text: '帮他找人说情', effects: { rel: 5, cln: -5 } },
            { text: '假装不知道，避开他', effects: { perf: 1, rel: -2 } },
        ]
    },

    // ============ 顶级事件（省部级）============
    {
        id: 'policy_decision',
        title: '国家政策的本地化', minRank: 10, maxRank: 8,
        desc: '中央出台了一项新政策，需要各地制定实施方案。但这项政策在本地实施难度极大，可能引发群众不满。<br><br>上级要求"创造性落实"。',
        choices: [
            { text: '实事求是地反映困难，建议调整', effects: { cln: 5, perf: 5, rep: 2 } },
            { text: '强制推行，先斩后奏', effects: { perf: 8, rel: 3, rep: -8 } },
            { text: '搞个"试点"，慢慢来', effects: { perf: 3, rel: 3, rep: 2 } },
        ]
    },

    {
        id: 'foreign_trip',
        title: '出国考察', minRank: 10, maxRank: 14,
        desc: '省里组织一个出国考察团，目的地是欧洲某发达国家。团长是某位副省级领导。<br><br>你的名字在名单上，但你也听到了"考察就是旅游"的传言。',
        choices: [
            { text: '按时参加，认真学习', effects: { perf: 5, rel: 3, rep: 2 } },
            { text: '装病推掉，不凑这种热闹', effects: { cln: 5, rep: 2 } },
            { text: '参加，并打算带点"土特产"回来', effects: { rel: 6, cln: -5 } },
        ]
    },

    {
        id: 'historical_moment',
        title: '历史性时刻', minRank: 10, maxRank: 14,
        desc: '你受邀出席一个重要会议。会上将宣布一项重大国家决策。<br><br>你坐在会场里，心潮澎湃。<span class="highlight">这是你职业生涯的高光时刻。</span>',
        choices: [
            { text: '认真听讲，深入领会精神', effects: { perf: 8, cln: 5 } },
            { text: '趁会议间隙，多认识一些"重要人物"', effects: { rel: 8, perf: 2 } },
            { text: '坐在角落玩手机', effects: { rep: -5, perf: -3 } },
        ]
    },

    {
        id: 'secretary_meeting',
        title: '🏛 省委常委会', minRank: 12, maxRank: 12,
        desc: '你主持省委常委会议，议题是某市的腐败窝案。<br><br>各位常委意见不一：有的主张严惩，有的提议保稳定。<span class="highlight">你的表态将决定多名官员的命运。</span>',
        choices: [
            { text: '【铁腕反腐】主张一查到底', effects: { cln: 10, rep: 8, perf: 5, rel: -5 } },
            { text: '【稳妥处理】先免职再慢慢查', effects: { cln: 3, rep: 3, perf: 8, rel: 5 } },
            { text: '【上报中央】让中纪委介入', effects: { cln: 15, rep: 5, perf: 3, rel: -3 } },
            { text: '【压一压再说】维护班子团结', effects: { cln: -8, rel: 8, perf: 2, rep: -5 } },
        ],
    },

    {
        id: 'central_visit',
        title: '🛬 中央领导视察', minRank: 12, maxRank: 12,
        desc: '政治局常委来你省视察，秘书提前 3 天联系你：<span class="quote">"首长想看看基层。路线你安排，但不要安排得太好。"</span><br><br>你懂这句话的意思。',
        choices: [
            { text: '【精心安排】选最好的点，写好台词', effects: { perf: 5, rep: -3, guilt: 3 } },
            { text: '【原汁原味】让首长看真实情况', effects: { rep: 8, perf: 3, cln: 3 } },
            { text: '【半真半假】选有亮点的真实点', effects: { perf: 3, rep: 5 } },
        ],
    },

    {
        id: 'central_assignment',
        title: '🏛 中央调令', minRank: 12, maxRank: 12,
        desc: '中组部来电：<span class="quote">"考虑调您到中央某部委任副部长，或者邻省任省长，您考虑一下？"</span><br><br>两个方向，两种未来。',
        choices: [
            { text: '【进京】入主中枢', effects: { perf: 10, rel: 5, sen: 0 } },
            { text: '【外放邻省】封疆大吏', effects: { perf: 5, rel: 8, rep: 5 } },
            { text: '【婉拒】留在本省深耕', effects: { rel: 3, rep: 3, perf: -3 } },
        ],
    },

    {
        id: 'final_test',
        title: '最后的考验', minRank: 11, maxRank: 6,
        desc: '你已经被列入下一届重要岗位的考察名单。组织部门派人来做"家访"。<br><br>你的妻子紧张地问：<span class="quote">"我该说点什么？"</span>',
        choices: [
            { text: '让她如实说，自己没问题', effects: { cln: 8, perf: 5 } },
            { text: '教她"怎么说"', effects: { rel: 5, cln: -5 } },
            { text: '让她少说话，一切由你应付', effects: { perf: 3, rel: 2 } },
        ]
    },

    // ============ 通用随机事件 ============
    {
        id: 'good_day',
        title: '平淡的一天', maxRank: 4,
        desc: '今天没什么大事。你签了几份文件，听了几个汇报，喝了三杯茶。<br><br>窗外的阳光很温暖。你突然意识到，自己已经很久没有"什么都没发生"的日子了。',
        choices: [
            { text: '难得清闲，早点回家', effects: { cln: 2, perf: 1, rel: -1 } },
            { text: '主动加班，整理一些工作', effects: { perf: 3, rel: 2 } },
            { text: '叫几个同事一起喝茶聊天', effects: { rel: 4, perf: 1 } },
        ]
    },

    {
        id: 'old_friend',
        title: '老同学聚会', maxRank: 6,
        desc: '大学同学群里有人说要组织一次聚会。你已经很多年没参加过这种活动了。<br><br>有的同学已经下海发财，有的同学还在基层打转。',
        choices: [
            { text: '欣然前往', effects: { rel: 5, perf: 1 } },
            { text: '婉拒，身份不一样了', effects: { perf: 2, rep: -2 } },
            { text: '主动组织同学聚会，建立自己的圈子', effects: { rel: 6, cln: -2 } },
        ]
    },

    {
        id: 'fate_meeting',
        title: '命运般的相遇', minRank: 4, maxRank: 4,
        desc: '在一次出差途中，你在火车站偶遇了一位老者。他看起来气度不凡。<br><br>你们交谈了几句，他临走时递给你一张名片：<span class="quote">"年轻人，好好干，将来必成大器。"</span>',
        choices: [
            { text: '郑重收下名片，保持联系', effects: { rel: 8, perf: 2 } },
            { text: '客套两句就忘了', effects: { perf: 1 } },
            { text: '仔细研究名片背景', effects: { rel: 5, perf: 2 } },
        ]
    },

    {
        id: 'dream',
        title: '凌晨三点的梦', maxRank: 4,
        desc: '你又做了那个梦。梦里你站在讲台上，下面是无数张脸。但你醒来时，忘了自己讲了什么。<br><br>窗外的城市还在沉睡。',
        choices: [
            { text: '记录下来，写进日记', effects: { perf: 2, cln: 1 } },
            { text: '翻个身继续睡', effects: { cln: 1 } },
            { text: '起身看看自己的书架', effects: { perf: 3, cln: 2 } },
        ]
    },

    {
        id: 'fitness_test',
        title: '体能测试', maxRank: 4,
        desc: '单位组织 45 岁以下公务员体能测试。1500 米跑、俯卧撑、立定跳远。<br><br>你已经很久没运动了。',
        choices: [
            { text: '认真准备，每天跑步', effects: { perf: 2, cln: 2 } },
            { text: '找医生开个"免测证明"', effects: { cln: -2, perf: -1 } },
            { text: '硬着头皮上，跑不下来再说', effects: { perf: 2, rep: -2 } },
        ]
    },

    {
        id: 'sudden_accident',
        title: '突发事故', maxRank: 4,
        desc: '你分管的安全生产领域出了事故。一个工厂发生爆炸，造成人员伤亡。<br><br>记者已经赶到现场。',
        choices: [
            { text: '立刻赶往现场，组织救援', effects: { perf: 5, rep: 5, rel: -2 } },
            { text: '让下属先去，自己"协调各方"', effects: { rel: 3, perf: -2, rep: -3 } },
            { text: '等待上级指示', effects: { rel: 4, perf: -3 } },
        ]
    },

    {
        id: 'ai_chat',
        title: '与AI的深夜对话', maxRank: 4,
        desc: '凌晨两点，加班结束的你疲惫不堪。你打开了一个 AI 聊天应用，输入了一句话：<span class="quote">"我想躺平，但又不敢。"</span><br><br>屏幕亮了起来。',
        choices: [
            { text: '和 AI 聊聊真心话', effects: { perf: 1, cln: 2 } },
            { text: '写下这段经历，当作日记', effects: { perf: 2, rep: 1 } },
            { text: '把 AI 的回复截图发朋友圈', effects: { rep: 3, rel: 2 } },
        ]
    },

    {
        id: 'secret_photo',
        title: '一张老照片', maxRank: 4,
        desc: '整理办公室时，你发现了一张泛黄的照片——是你入职第一天拍的。照片上的你，<span class="highlight">眼睛里有光</span>。<br><br>现在呢？',
        choices: [
            { text: '把照片放进抽屉最深处', effects: { perf: 1, cln: 1 } },
            { text: '把它摆在办公桌上', effects: { perf: 2, rep: 1 } },
            { text: '扔进垃圾桶', effects: { rep: -2 } },
        ]
    },
];

// 检查事件是否可触发（基于职级等条件）
function isEventAvailable(event, gameState) {
    // 职级匹配：事件只能在其 rank 范围内出现
    if (!gameState || !gameState.player) return true;
    const rankId = gameState.player.rankId;
    if (typeof event.minRank === 'number' && rankId < event.minRank) return false;
    if (typeof event.maxRank === 'number' && rankId > event.maxRank) return false;
    return true;
}

// 随机抽取 N 个不重复的事件
function getRandomEvents(count, gameState) {
    const available = EVENTS.filter(e => isEventAvailable(e, gameState));
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
}