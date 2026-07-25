// =====================================================
// 核心数据：职位体系、属性配置、背景加成、结局
// =====================================================

// 职位体系（从低到高）
// 严格按《公务员法》27 级职务级别映射
// 国家级正职（主席、总理）：1-3 级
// 省部级正职：4-5 级
// 省部级副职：5-6 级
// 厅局级正职：6-7 级
// 厅局级副职：7-8 级
// 县处级正职：7-8 级
// 县处级副职：8-9 级
// 乡科级正职：9-10 级
// 乡科级副职：10-11 级
// 科员：12-16 级
// 办事员：27 级
const RANKS = [
    { id: 0,  name: '办事员',        level: 14, minPerf: 0,  minRel: 0,  minRep: 0,  minSen: 0,  minCln: 0,  baseChance: 0.98, desc: '最底层的存在。端茶倒水、整理档案、跑腿送文件。你的名字很少出现在文件上。', salary: 2500 },
    { id: 1,  name: '科员',          level: 12, minPerf: 18, minRel: 10, minRep: 10, minSen: 4,  minCln: 22, baseChance: 0.95, desc: '刚入职的小透明，开始做具体业务。倒水、印文件、贴发票是你的日常。', salary: 3200 },
    { id: 2,  name: '副科长',        level: 11, minPerf: 25, minRel: 14, minRep: 14, minSen: 8,  minCln: 28, baseChance: 0.90, desc: '有了点权力，开始有人叫你"领导"。虽然管的就三个人。', salary: 4500 },
    { id: 3,  name: '科长',          level: 10, minPerf: 35, minRel: 25, minRep: 25, minSen: 14, minCln: 35, baseChance: 0.85, desc: '签字笔换成了红笔，但用得最多的还是圆珠笔——批条子用。乡科级正职。', salary: 6000 },
    { id: 4,  name: '副处长',        level: 9,  minPerf: 45, minRel: 35, minRep: 32, minSen: 24, minCln: 40, baseChance: 0.75, desc: '开始出席一些会议，并学会在会议上"适时点头"。县处级副职。', salary: 8000 },
    { id: 5,  name: '处长',          level: 8,  minPerf: 55, minRel: 45, minRep: 42, minSen: 38, minCln: 45, baseChance: 0.65, desc: '办公室换成了套间，门口多了一块写着名字的铭牌。县处级正职。', salary: 10000 },
    { id: 6,  name: '副局长',        level: 8,  minPerf: 60, minRel: 52, minRep: 50, minSen: 52, minCln: 50, baseChance: 0.55, desc: '名片开始变厚，车子开始换新，下属开始敬你三分。厅局级副职。', salary: 13000 },
    { id: 7,  name: '局长',          level: 7,  minPerf: 65, minRel: 60, minRep: 58, minSen: 66, minCln: 52, baseChance: 0.45, desc: '签批过的文件能装满一节火车皮，但你已经懒得看了。厅局级正职。', salary: 16000 },
    { id: 8,  name: '副市长',        level: 7,  minPerf: 70, minRel: 68, minRep: 64, minSen: 82, minCln: 55, baseChance: 0.35, desc: '开始上电视了。每次出镜前都要换三套衣服。厅局级副职（地级市）。', salary: 20000 },
    { id: 9,  name: '市长',          level: 6,  minPerf: 73, minRel: 74, minRep: 70, minSen: 98, minCln: 58, baseChance: 0.25, desc: '全市的事都得你点头，但具体啥事你也不太清楚。地级市正职。', salary: 25000 },
    { id: 10, name: '副省长',        level: 5,  minPerf: 78, minRel: 80, minRep: 75, minSen: 114, minCln: 60, baseChance: 0.18, desc: '飞机坐头等舱了，但是没人告诉你头等舱的盒饭也这么难吃。省部级副职。', salary: 32000 },
    { id: 11, name: '省长',         level: 5,  minPerf: 82, minRel: 86, minRep: 80, minSen: 130, minCln: 64, baseChance: 0.13, desc: '每天看 800 份报告，看完就忘。秘书比你还了解你。省部级正职。', salary: 40000 },
    { id: 12, name: '省委书记',       level: 4,  minPerf: 86, minRel: 90, minRep: 85, minSen: 144, minCln: 68, baseChance: 0.08, desc: '封疆大吏，省里的一把手。比省长高半级。中央委员的摇篮。', salary: 48000 },
    { id: 13, name: '副部长',       level: 4,  minPerf: 85, minRel: 90, minRep: 85, minSen: 148, minCln: 68, baseChance: 0.06, desc: '你开始出现在京城一些神秘的会议里，并学会了微笑不说话。', salary: 55000 },
    { id: 14, name: '部长',         level: 3,  minPerf: 88, minRel: 94, minRep: 89, minSen: 162, minCln: 72, baseChance: 0.04, desc: '签字的笔是特制的，握笔的姿势也会被新闻联播拍到。', salary: 68000 },
    { id: 15, name: '副总理',       level: 2,  minPerf: 90, minRel: 96, minRep: 92, minSen: 172, minCln: 75, baseChance: 0.025, desc: '你发现，你的一个决定能让一千万人的早餐吃什么。', salary: 85000 },
    { id: 16, name: '总理',         level: 1,  minPerf: 92, minRel: 98, minRep: 95, minSen: 182, minCln: 78, baseChance: 0.015, desc: '你以为到这里就到顶了？天真。彩蛋在后面。', salary: 100000 },
];

// 隐藏职级（解锁条件极高）—— 政治局常委 / 国家主席
const SECRET_RANK = {
    id: 17, name: '政治局常委',
    minPerf: 100, minRel: 100, minRep: 100, minSen: 220, minCln: 100,
    desc: '传说中突破了人类认知边界的终极位格。你的名字被写进了小学课本。',
    salary: 999999
};

// 处分等级（累积式）
const DISCIPLINARY = {
    LEVELS: [
        { level: 0, name: '清白', shortName: '清白', desc: '历史清白，前途无量' },
        { level: 1, name: '警告', shortName: '⚠️ 警告', desc: '上级约谈提醒，注意言行' },
        { level: 2, name: '记过', shortName: '📋 记过', desc: '已记入档案，晋升会受影响' },
        { level: 3, name: '记大过', shortName: '📛 记大过', desc: '档案留底，需要降一级' },
        { level: 4, name: '撤职', shortName: '❌ 撤职', desc: '撤销现任职务，进冷宫' },
    ],
    // 处分触发
    TRIGGERS: {
        RED_ENVELOPE_CAUGHT: { type: 'warning', msg: '你收红包被同事看到，遭到警告' },
        DATA_FAKE_MANY: { type: 'reprimand', msg: '数据造假被上级发现，记过' },
        DATA_FAKE_EXTREME: { type: 'serious', msg: '数据造假被巡视组发现，记大过' },
        INSPECTION_CAUGHT: { type: 'serious', msg: '巡视组查出问题，记大过' },
        INSPECTION_CAUGHT_SEVERE: { type: 'dismiss', msg: '巡视组发现严重违纪，撤职处分' },
        MENTOR_CORRUPTION: { type: 'warning', msg: '帮贵人办私事被举报，遭到警告' },
    },
    // 处分升级阈值
    THRESHOLDS: {
        // 累计多少次警告升级
        WARN_TO_REPRIMAND: 3,
        // 多少次记过升级
        REPRIMAND_TO_SERIOUS: 2,
    },
};

// 背景加成
const BACKGROUNDS = {
    0: { name: '普通家庭', bonuses: {} },
    1: { name: '官宦世家', bonuses: { rel: 10 } },
    2: { name: '商贾之后', bonuses: { sen: 10, rep: 5 } },
    3: { name: '名校博士', bonuses: { perf: 10, sen: 5 } },
    4: { name: '烈士遗孤', bonuses: { rep: 15, cln: 5 } },
};

// 难度配置
const DIFFICULTY = {
    easy: {
        statMax: 120,
        promotionEase: 0.85,
        eventBadMod: 0.6,
        eventGoodMod: 1.2,
        label: '简单'
    },
    normal: {
        statMax: 100,
        promotionEase: 1.0,
        eventBadMod: 1.0,
        eventGoodMod: 1.0,
        label: '普通'
    },
    hard: {
        statMax: 90,
        promotionEase: 1.2,
        eventBadMod: 1.3,
        eventGoodMod: 0.8,
        label: '困难'
    }
};

// 时间系统（春夏秋冬）
// 1 回合 = 1 季（春夏秋冬）
// 22 岁入职到 60 岁退休 = 38 年 = 152 回合
// 资历每年 +4 月（每回合 +1 月）
// 第 4 季（冬）触发年终统计
// 时间系统（春夏秋冬）
// 1 回合 = 1 季（春夏秋冬），1 年 = 4 回合
// 资历每年 +4 月（每回合 +1 月）
// 晋升窗口：资历满下一级要求时触发
// 年终统计：每年第 4 季（冬）触发
const TIME_CFG = {
    startAge: 22,
    retireAge: 60,
    turnsPerYear: 4,
    senPerTurn: 1,
    promotionInterval: 4,   // 每 4 回合（1 年）检查一次晋升
    dataMagicInterval: 4,
    promotionWindowTurns: 2,
};

// 季节名称
const SEASONS = ['🌸 春', '☀️ 夏', '🍂 秋', '❄️ 冬'];
// 隐藏数值配置
const HIDDEN_STATS = {
    guiltMax: 100,        // 心虚值上限
    favorMax: 50,         // 人情代币上限
    guiltDecayPerYear: 2, // 每年心虚值自然衰减（提高）
    // 巡视检查触发表
    inspectionTriggers: [
        { turnInterval: 12, minRank: 4, label: '省级巡视' },
        { turnInterval: 24, minRank: 8, label: '中央巡视' },
    ],
};

// 资产系统
const MONEY = {
    initial: 5000,         // 初始资金（5千）
    salaryInterval: 2,      // 每 2 回合（每年）发一次工资
    bribeFavorPerK: 3,     // 每 1000 元提升好感度（最多 20）
    bribeGuiltPerK: 0.4,   // 每 1000 元增加心虚值
};

// 心虚值下降方法
const GUILT_REDUCTION = {
    // 主动坦白（纪委事件选项）
    CONFESS: { amount: 0.5, label: '主动坦白', msg: '你向组织坦白从宽，心虚值大幅下降' },
    // 退赃（用钱把收的退回去）
    RETURN_BRIBE: { perK: 1, label: '退赃', msg: '你主动退回赃款，心虚值下降' },
    // 慈善捐款（公开公益）
    DONATE: { perK: 0.5, label: '捐款', msg: '你匿名捐款给希望工程，心虚值略降' },
    // 长期清廉（被动）
    LONG_CLEAN: { perYear: 2, label: '清廉', msg: '你多年清正廉洁，档案清白' },
    // 主动记录工作日志
    LOG_WORK: { perAction: 2, label: '工作日志', msg: '你主动如实记录工作，心虚值略降' },
};

// 纪委系统
const DISCIPLINE_COMMISSION = {
    TRIGGERS: {
        HIGH_GUILT: { minGuilt: 50, chance: 0.3, label: '高心虚值' },
        LOW_CLN: { minCln: 30, chance: 0.2, label: '低廉洁' },
        REPORTED: { minGuilt: 30, chance: 0.1, label: '被举报' },
    },
    INTERVAL: 8,  // 至少 8 回合间隔
    // 花钱化解（行贿纪委）
    BRIBE_OUT: {
        cost: 50000,           // 5万
        successBase: 0.5,      // 50% 基础成功率
        failure: 'INSPECTION_CAUGHT_SEVERE',  // 失败触发撤职
    },
};

// 贪腐系统
const BRIBE_SYSTEM = {
    // 索贿场景
    SHKOUQIAN_INTERVAL: 8,    // 每 8 回合可能触发
    SHKOUQIAN_MIN_RANK: 2,    // 科长以上能向下要钱
    SHKOUQIAN_CHANCE: 0.4,    // 40% 概率触发
    // 金额与心虚值
    AMOUNTS: {
        small: { money: 3000, guilt: 2, cln: -1, label: '小红包' },
        medium: { money: 10000, guilt: 4, cln: -3, label: '项目好处费' },
        large: { money: 30000, guilt: 8, cln: -5, label: '大额回扣' },
        huge: { money: 100000, guilt: 15, cln: -10, label: '天价贿赂' },
    },
    // 跑官买官
    BUY_PROMOTION: {
        // 金额 → 成功率
        // 1万: 10%, 3万: 30%, 5万: 50%, 10万: 100%
        // 失败 → 撤职处分
        options: [
            { amount: 10000, successRate: 0.10, label: '小打小闹（1万）' },
            { amount: 30000, successRate: 0.30, label: '中度公关（3万）' },
            { amount: 50000, successRate: 0.50, label: '重金开路（5万）' },
            { amount: 100000, successRate: 1.00, label: '孤注一掷（10万）' },
        ],
        // 发现概率：失败时 50% 被举报 → 撤职
        reportedChance: 0.5,
    },
};

// 心虚值风险等级
function getGuiltRiskLevel(guilt) {
    if (guilt >= 70) return { level: 'critical', label: '🔴 极度危险', chance: 0.35 };
    if (guilt >= 50) return { level: 'high', label: '🟠 高度危险', chance: 0.20 };
    if (guilt >= 30) return { level: 'medium', label: '🟡 中度风险', chance: 0.10 };
    if (guilt >= 15) return { level: 'low', label: '🟢 轻度风险', chance: 0.05 };
    return { level: 'safe', label: '⚪ 安全', chance: 0.02 };
}

// 季节名称

// 结局类型 key
const ENDING = {
    CLIMB_TOP: 'climb_top',
    GRAND_CORRUPTION: 'grand_corruption',
    DISCIPLINED: 'disciplined',
    RETIRED_PEACEFUL: 'retired_peaceful',
    MEDIOCRE: 'mediocre',
    RESIGNED: 'resigned',
    SECRET_UNIVERSE: 'secret_universe',
    ACCIDENT_DEATH: 'accident_death',
    FALLEN: 'fallen',
};

// 结局文案
const ENDING_TEXTS = {
    [ENDING.CLIMB_TOP]: {
        title: '登顶',
        subtitle: '仕途巅峰，人臣极致',
        flavor: '"欲穷千里目，更上一层楼。"\n\n——你已经站在了这片土地的云端之上。\n——在你身后的，是你用半生织就的关系网、政绩、口碑和一个"清白"的档案。\n——在你面前的，是一个国家。\n——至于那些被你踩过的人……历史不会记得他们的名字。'
    },
    [ENDING.GRAND_CORRUPTION]: {
        title: '落马',
        subtitle: '手莫伸，伸手必被捉',
        flavor: '"千里之堤，溃于蚁穴。"\n\n——多年以后，当你在铁窗内望向同一轮明月，你是否会想起第一次签下那个名字的那个下午？\n——你以为所有人都在同一条船上。\n——直到船沉了。'
    },
    [ENDING.DISCIPLINED]: {
        title: '免职',
        subtitle: '一着不慎，满盘皆输',
        flavor: '"站错队是要付出代价的。"\n\n——你曾经以为自己选对了边。\n——直到那一边不再需要你。\n——你被调到一个闲职部门，开始喝茶、看报、等待退休。\n——但你的故事，比大多数人都精彩。'
    },
    [ENDING.RETIRED_PEACEFUL]: {
        title: '平安着陆',
        subtitle: '见好就收，难得糊涂',
        flavor: '"功成身退，天之道也。"\n\n——你在某个合适的时刻选择了"主动让贤"。\n——带着一笔"合规"的退休金、一套"组织安排"的房子，\n——和一本厚厚的、被反复翻阅过的相册，\n——你消失在了早市的人潮里。\n——没人再叫你"领导"，但你终于可以睡个好觉了。'
    },
    [ENDING.MEDIOCRE]: {
        title: '庸碌无为',
        subtitle: '一杯茶，一辈子',
        flavor: '"平凡是大多数人的宿命。"\n\n——你熬过了三十八年。\n——从科员到副科，足足走了二十年。\n——最后在副处的位置上，看着年轻人一个个爬到你头上。\n——但你也没输。\n——至少，每天五点半准时下班。'
    },
    [ENDING.RESIGNED]: {
        title: '下海经商',
        subtitle: '官场失意，商海弄潮',
        flavor: '"此处不留爷，自有留爷处。"\n\n——你终于受够了签字、开会、写报告、陪酒、陪笑、陪失眠。\n——你带着十几年攒下的人脉辞职下海。\n——三年后，你开上了以前只有老板才能开的车，\n——五年后，你上了失信被执行人名单。\n——人生嘛，起起落落落落落。'
    },
    [ENDING.SECRET_UNIVERSE]: {
        title: '宇宙委书记',
        subtitle: '你已经超越了这一切',
        flavor: '"天下英雄出我辈，一入江湖岁月催。"\n\n——你突破了人类认知的边界，\n——成为了有史以来最年轻的、也可能是唯一的"宇宙委书记"。\n——你的名字被写进了小学课本。\n——不过那是哪里的课本，就没人知道了。\n\n恭喜你通关隐藏结局。'
    },
    [ENDING.ACCIDENT_DEATH]: {
        title: '因公殉职',
        subtitle: '鞠躬尽瘁，死而后已',
        flavor: '"有的人死了，他还活着。"\n\n——你在一次基层调研中遭遇了意外，\n——抢救无效，因公殉职。\n——追悼会上，省里来了好几位领导。\n——你老婆哭得很伤心，单位给了八十万抚恤金。\n——你的名字会出现在明年的某个"优秀共产党员"名单里。\n——再过五年，没人会记得你。'
    },
    [ENDING.FALLEN]: {
        title: '锒铛入狱',
        subtitle: '中道崩殂，前功尽弃',
        flavor: '"莫伸手，伸手必被捉。"\n\n——你在科级或处级的位置上没能管住自己的手，\n——纪委的人敲你家门的那天，\n——你正躲在厕所里给律师打电话。\n——判决书下来那天，\n——你老婆第一次跟你离了婚。'
    },
};

// 基层版 NPC 池（rank 0-2 科级以下）
// 玩家起步时用这 6 个。晋升后根据 NPC_POOLS 替换
const BASELINE_NPCS = [
    {
        id: 'boss',
        name: '王主任',
        title: '直属领导',
        icon: '👔',
        personality: '务实求稳',
        baseFavor: 50,
        needs: '下属能扛事、不给他添乱',
        favorSource: '政绩 + 工作靠谱 + 逢年过节走动',
        disfavorSource: '心虚高 + 违纪 + 公开顶撞',
    },
    {
        id: 'deputy',
        name: '老李',
        title: '副职',
        icon: '🧓',
        personality: '圆滑老练',
        baseFavor: 45,
        needs: '自己想接位',
        favorSource: '听他的话 + 帮他做事 + 不抢功',
        disfavorSource: '公开顶撞 + 在领导面前越级',
    },
    {
        id: 'colleague',
        name: '小张',
        title: '同科室科员',
        icon: '👨‍💼',
        personality: '年轻上进',
        baseFavor: 55,
        needs: '想进步、想站队',
        favorSource: '一起加班 + 分享信息 + 互相帮衬',
        disfavorSource: '甩锅给他 + 抢他功劳',
    },
    {
        id: 'old_pro',
        name: '赵师傅',
        title: '老同事（快退休）',
        icon: '👴',
        personality: '沉默寡言',
        baseFavor: 50,
        needs: '安稳退休',
        favorSource: '尊重他 + 帮他跑腿',
        disfavorSource: '顶撞 + 让他背锅',
    },
    {
        id: 'business',
        name: '陈总',
        title: '本地商人',
        icon: '🤝',
        personality: '逐利',
        baseFavor: 30,
        needs: '拿项目 + 维护关系',
        favorSource: '项目给 + 钱给',
        disfavorSource: '公开拒绝 + 让他赔钱',
    },
    {
        id: 'spouse',
        name: '你老婆',
        title: '配偶',
        icon: '💑',
        personality: '关心家庭',
        baseFavor: 60,
        needs: '多陪家 + 多赚钱',
        favorSource: '回家吃饭 + 涨工资 + 不出事',
        disfavorSource: '加班太多 + 违纪风险 + 不回家',
    },
];

// 按职级分的 NPC 池（晋升时换）
// 保留 1-2 个"老关系"（老婆/老同事），其余根据职级替换
const NPC_POOLS = {
    // 基层：科员/副科/科长
    low: [
        { id: 'boss',      name: '王主任',  title: '直属科长',   icon: '👔',  personality: '务实求稳',     baseFavor: 50, needs: '下属扛事' },
        { id: 'deputy',    name: '老李',    title: '副科长',     icon: '🧓',  personality: '圆滑老练',     baseFavor: 45, needs: '想接位' },
        { id: 'colleague', name: '小张',    title: '同科室科员', icon: '👨‍💼',  personality: '年轻上进',     baseFavor: 55, needs: '想站队' },
        { id: 'old_pro',   name: '赵师傅',  title: '老同事',     icon: '👴',  personality: '沉默寡言',     baseFavor: 50, needs: '安稳退休' },
        { id: 'business',  name: '陈总',    title: '本地商人',   icon: '🤝',  personality: '逐利',         baseFavor: 30, needs: '拿项目' },
        { id: 'spouse',    name: '你老婆',  title: '配偶',       icon: '💑',  personality: '关心家庭',     baseFavor: 60, needs: '多陪家' },
    ],
    // 中层：副处-副局
    mid: [
        { id: 'boss',      name: '马局长',    title: '分管副局长',   icon: '👔',  personality: '重视业绩',     baseFavor: 50, needs: '你的政绩' },
        { id: 'deputy',    name: '张副',     title: '其他副局长',   icon: '🧓',  personality: '想接位',       baseFavor: 40, needs: '抢你功劳' },
        { id: 'colleague', name: '小林',     title: '科室主任',     icon: '👨‍💼', personality: '老油条',       baseFavor: 50, needs: '站队' },
        { id: 'old_pro',   name: '赵师傅',  title: '已退休（顾问）', icon: '👴',  personality: '沉默寡言',     baseFavor: 50, needs: '偶尔走动' },
        { id: 'business',  name: '张老板',  title: '建筑商',       icon: '🤝',  personality: '精明',         baseFavor: 30, needs: '工程项目' },
        { id: 'spouse',    name: '你老婆',  title: '配偶',         icon: '💑',  personality: '关心家庭',     baseFavor: 60, needs: '多陪家' },
    ],
    // 厅局级：副市长-省长
    high: [
        { id: 'boss',      name: '省委常委',  title: '分管副省长',  icon: '👔',  personality: '政治老练',     baseFavor: 50, needs: '你的忠诚' },
        { id: 'deputy',    name: '副秘书长',  title: '省委副秘书长', icon: '🧓',  personality: '八面玲珑',     baseFavor: 45, needs: '信息渠道' },
        { id: 'colleague', name: '市长',     title: '省会城市市长', icon: '👨‍💼', personality: '能吏',         baseFavor: 50, needs: '政绩联动' },
        { id: 'old_pro',   name: '赵老',     title: '退休老领导',   icon: '👴',  personality: '德高望重',     baseFavor: 50, needs: '尊重' },
        { id: 'business',  name: '集团董事长', title: '上市集团老板', icon: '🤝',  personality: '老狐狸',       baseFavor: 25, needs: '政商关系' },
        { id: 'spouse',    name: '你老婆',  title: '配偶（省城）', icon: '💑',  personality: '省长夫人',     baseFavor: 60, needs: '稳定' },
    ],
    // 省部级：副部长-总理
    top: [
        { id: 'boss',      name: '政治局常委', title: '某常委',     icon: '👔',  personality: '深不可测',     baseFavor: 50, needs: '中央信任' },
        { id: 'deputy',    name: '副总理',  title: '某副总理',     icon: '🧓',  personality: '务实',         baseFavor: 45, needs: '接班' },
        { id: 'colleague', name: '省委书记', title: '某省委书记',   icon: '👨‍💼', personality: '封疆大吏',     baseFavor: 50, needs: '政绩' },
        { id: 'old_pro',   name: '老首长',  title: '已退常委',     icon: '👴',  personality: '一言九鼎',     baseFavor: 50, needs: '尊重' },
        { id: 'business',  name: '央企掌门',  title: '央企董事长',   icon: '🤝',  personality: '红顶商人',     baseFavor: 20, needs: '政策红利' },
        { id: 'spouse',    name: '你夫人',  title: '高干夫人',     icon: '💑',  personality: '得体',         baseFavor: 60, needs: '稳定体面' },
    ],
};

// 维护事件池（按关系触发）
// 兼容旧名（保留旧 initContacts 调用）
const CONTACT_TEMPLATES = BASELINE_NPCS;

// 核心 NPC 互动剧情（按关系网设计）
// 每个 NPC 有独立剧情线，包含连续场景和明确后果
const MAINTENANCE_EVENTS = {
    // ========== 直属领导：王主任 ==========
    boss: {
        title: '👔 王主任找你',
        // 连续剧情线：主任→考察→退休→推荐
        prompts: [
            // 工作场景
            { p: '"小张，最近局里要汇报材料，你手头活忙得过来吗？"', options: [
                { text: '【主动请缨】交给我吧，我能扛下来', effects: { rel: 8, perf: 5, cln: 1 } },
                { text: '【如实汇报】有点紧，但能搞定', effects: { rel: 3, perf: 1 } },
                { text: '【甩锅】主要卡在老李那边', effects: { rel: -8, perf: -3 } },
                { text: '【卖惨】最近家里事多...', effects: { rel: -5, perf: -2 } },
            ] },
            { p: '"局里有个考察名额，组织上在研究，你和小张都在考虑范围内。"', options: [
                { text: '【请托】请主任多关照，我一定加倍努力', effects: { rel: 5, perf: -2, cln: -2 } },
                { text: '【表态】听组织安排，无论谁上我都支持', effects: { rel: 3, perf: 2 } },
                { text: '【请托+送礼】改天去您家坐坐', effects: { rel: 8, cln: -3, money: -2000, guilt: 3 } },
            ] },
            { p: '"你那个材料写得不错（小张的也还行），这次就让年轻人多担待。"', options: [
                { text: '【感恩】谢谢主任栽培', effects: { rel: 5, perf: 1 } },
                { text: '【谦让】小张也很努力，我没意见', effects: { rel: 8, perf: 2, rep: 2 } },
                { text: '【争取】我希望多锻炼', effects: { rel: 2, perf: -1 } },
            ] },
            { p: '"我快到站了，下一步组织会考虑接位人选。你有什么想法？"', options: [
                { text: '【表态】主任指哪儿我打哪儿', effects: { rel: 8, perf: 1 } },
                { text: '【野心】我希望更进一步', effects: { rel: -3, perf: 2 } },
                { text: '【恭维】局里离不开您这样的老同志', effects: { rel: 5 } },
            ] },
            { p: '"退休前我向组织推荐了你，好好干。"', options: [
                { text: '【感动】主任的恩情我记一辈子', effects: { rel: 10, perf: 1 } },
                { text: '【务实】我会用成绩回报您', effects: { rel: 5, perf: 3 } },
            ] },
        ],
    },

    // ========== 副职：老李 ==========
    deputy: {
        title: '🧓 老李找你',
        // 连续剧情线：拉拢→站队→派系斗争
        prompts: [
            { p: '"小张啊，王主任快退了，咱们得提前布局。"', options: [
                { text: '【靠拢】李哥您说，我听您的', effects: { rel: 8, perf: 1, guilt: 1 } },
                { text: '【中立】这种事我看主任安排', effects: { rel: -5, perf: 0 } },
                { text: '【试探】主任对您什么态度？', effects: { rel: 3, perf: 2 } },
            ] },
            { p: '"这次考察名单，老王想推小张。我觉得你应该争一下。"', options: [
                { text: '【合作】李哥您帮我运作', effects: { rel: 10, perf: -2, cln: -3 } },
                { text: '【婉拒】我不想跟小张撕破脸', effects: { rel: -3, rep: 2 } },
                { text: '【阳谋】我自己找主任谈', effects: { rel: 0, perf: 5 } },
            ] },
            { p: '"听说你最近跟老王走得很近？"（老李的试探）', options: [
                { text: '【安抚】没有的事，李哥您多虑了', effects: { rel: 5, perf: -2, guilt: 2 } },
                { text: '【实话】王主任对我有知遇之恩', effects: { rel: -8, rep: 2 } },
                { text: '【回避】工作关系而已，别想多了', effects: { rel: 1 } },
            ] },
            { p: '"这次局里分工调整，办公室这块我想让你负责。"', options: [
                { text: '【接任】谢谢李哥信任', effects: { rel: 10, perf: 3, cln: -2 } },
                { text: '【婉拒】我资历尚浅，怕担不住', effects: { rel: -2, rep: 1 } },
                { text: '【谈条件】那科室人员我来定？', effects: { rel: 5, perf: 2 } },
            ] },
        ],
    },

    // ========== 同事：小张 ==========
    colleague: {
        title: '👨‍💼 小张找你',
        // 连续剧情线：竞争→合作→站队
        prompts: [
            { p: '"哥，这次考察您看谁有戏？"', options: [
                { text: '【谦让】你年轻有为，肯定是你', effects: { rel: 8, rep: 2 } },
                { text: '【诚实】咱俩都有机会，看组织', effects: { rel: 2, perf: 1 } },
                { text: '【暗示】我可能有点关系', effects: { rel: -5, perf: -2 } },
            ] },
            { p: '"听说你最近跟王主任走得很近，我跟李副挺熟的..."（站队试探）', options: [
                { text: '【划清界限】咱们都好好干就行', effects: { rel: 1 } },
                { text: '【结盟】要不我们互相照应', effects: { rel: 5, perf: -1, guilt: 2 } },
                { text: '【拒绝】我谁都不站', effects: { rel: -3, rep: 2 } },
            ] },
            { p: '"我帮了你这么多，你就这么回报我？"（背刺后）', options: [
                { text: '【道歉】对不起，我当时也是没办法', effects: { rel: -5, perf: -2 } },
                { text: '【反击】你自己不也抢过我的功劳', effects: { rel: -10, rep: 2 } },
                { text: '【拉拢】这次我帮你，下次互帮', effects: { rel: -3, perf: 1, guilt: 2 } },
            ] },
        ],
    },

    // ========== 老同事：赵师傅 ==========
    old_pro: {
        title: '👴 赵师傅找你',
        // 连续剧情线：退休告别→传承
        prompts: [
            { p: '"小张啊，我快退休了，办公室里就你跟我还聊得来。"', options: [
                { text: '【尊重】您是局里的宝贵财富', effects: { rel: 8, perf: 1 } },
                { text: '【倾听】您这些年最大的感受是什么', effects: { rel: 10, perf: 2 } },
                { text: '【务实】退休了也好，可以享福了', effects: { rel: 3, perf: 1 } },
            ] },
            { p: '"退休前我想告诉你几件事，是过来人的经验..."', options: [
                { text: '【虚心】您说，我记着', effects: { rel: 10, perf: 3, rep: 1 } },
                { text: '【感谢】师傅您放心，我记下了', effects: { rel: 8, perf: 2 } },
            ] },
            { p: '"小张，这个笔记本给你，是我在局里 30 年的笔记。"', options: [
                { text: '【珍重】这比什么都珍贵', effects: { rel: 15, perf: 5 } },
                { text: '【婉拒】这是您的心血，我不能收', effects: { rel: 8, rep: 1 } },
            ] },
        ],
    },

    // ========== 商人：陈总 ==========
    business: {
        title: '🤝 陈总找你',
        // 连续剧情线：项目→行贿→风险→把柄
        prompts: [
            { p: '"小张老弟，你们那个项目我们想接，规矩你懂的。"', options: [
                { text: '【公事公办】按程序走，公开招标', effects: { perf: 5, rep: 3, cln: 5 } },
                { text: '【回扣暗示】按行规我们能拿多少', effects: { money: 50000, guilt: 10, cln: -10, perf: 2 } },
                { text: '【拖延】我研究研究', effects: { perf: -2, rel: 1 } },
            ] },
            { p: '"上次那个项目多亏你帮忙，这张卡是点小意思。"（递卡）', options: [
                { text: '【拒收】陈总，这不合适', effects: { rep: 3, cln: 5, rel: -5 } },
                { text: '【收下】那我先帮你收着', effects: { money: 100000, guilt: 15, cln: -15 } },
                { text: '【退一半】太多了，五万就够', effects: { money: 50000, guilt: 8, cln: -8 } },
            ] },
            { p: '"老弟，听说你们要查账？这个项目你经手过吧..."（威胁）', options: [
                { text: '【硬刚】你威胁我？', effects: { cln: 5, rep: 3, rel: -10, perf: 3 } },
                { text: '【妥协】你想怎样', effects: { cln: -10, guilt: 5, perf: -5 } },
                { text: '【举报】我去纪委', effects: { cln: 10, rep: 5, rel: -15, money: -50000, guilt: -10 } },
            ] },
            { p: '"老弟，听说你要高升了，我给你准备了份大礼..."', options: [
                { text: '【拒收】老陈，咱到此为止', effects: { cln: 5, rep: 3, rel: -10 } },
                { text: '【收下】最后一次', effects: { money: 200000, guilt: 20, cln: -20 } },
                { text: '【反水】把你之前给我的都交出去', effects: { cln: 15, perf: -5, rep: 5, rel: -20 } },
            ] },
        ],
    },

    // ========== 配偶：你老婆 ==========
    spouse: {
        title: '💑 你老婆',
        // 连续剧情线：日常→孩子→家庭危机
        prompts: [
            { p: '"今晚回来吃饭吗？孩子想你了。"', options: [
                { text: '【回家】马上回', effects: { rel: 8, perf: -1 } },
                { text: '【加班】在赶材料，让妈先带孩子', effects: { rel: -5, perf: 2 } },
            ] },
            { p: '"孩子发烧了，在医院，你能来吗？"', options: [
                { text: '【马上到】我现在就来', effects: { rel: 10, perf: -3 } },
                { text: '【在忙】让妈先照看，我尽快', effects: { rel: -8, perf: 1, guilt: 2 } },
            ] },
            { p: '"孩子要上学了，学区房要 200 万，咱家存款不够..."', options: [
                { text: '【想办法】我去找找看', effects: { rel: 5, perf: -3, guilt: 5 } },
                { text: '【实事求是】买便宜的吧', effects: { rel: -3 } },
                { text: '【求助】找你妈借点？', effects: { rel: -2, perf: -1 } },
            ] },
            { p: '"你最近是不是有什么事瞒着我？"（她发现了）', options: [
                { text: '【坦白】我去向纪委说清楚', effects: { rel: 8, guilt: -20, perf: -10 } },
                { text: '【否认】没有，你想多了', effects: { rel: -10, guilt: 5 } },
                { text: '【求她帮忙】你帮我筹钱退赃', effects: { money: 200000, guilt: -10, rel: -5, perf: -5 } },
            ] },
            { p: '"我们离婚吧，我受不了了。"（她提出离婚）', options: [
                { text: '【挽回】我错了，给我一次机会', effects: { rel: 10, perf: -5, guilt: -10 } },
                { text: '【接受】好，财产怎么分', effects: { rel: -50, perf: -10, rep: -10 } },
            ] },
        ],
    },
};

// 关键人物（"贵人"/伯乐）模板 - AI 模式下动态生成，本地模式下用此 fallback
// 每个模板定义：出现职级、影响力等级，作为 AI 生成的"骨架"

// 关键人物（"贵人"/伯乐）模板 - AI 模式下动态生成，本地模式下用此 fallback
// 每个模板定义：出现职级、影响力等级，作为 AI 生成的"骨架"
const MENTOR_TEMPLATES = [
    {
        id: 'mentor_1',
        name: '王伯乐',  // AI 模式下会被覆盖
        title: '你的老科长（已退休）',
        tier: 'low',
        appearAtRank: 1,  // 副科时出现
        baseFavor: 60,
        icon: '👴',
        desc: '你刚入职时带你的老师傅，退休在家。逢年过节需要"意思意思"。虽然没什么实权，但能给你讲讲当年的人事故事。',
        personality: '话不多但点拨到位',
    },
    {
        id: 'mentor_2',
        name: '李书记',
        title: '县委书记',
        tier: 'high',
        appearAtRank: 3,  // 副处时出现
        baseFavor: 50,
        icon: '👔',
        desc: '你所在县的县委书记，关键决策人。你的晋升需要他点头。他喜欢"懂事"的下属。',
        personality: '爱喝茶，喜欢被人捧着',
    },
    {
        id: 'mentor_3',
        name: '赵部长',
        title: '省厅厅长',
        tier: 'very_high',
        appearAtRank: 7,  // 副市长时出现
        baseFavor: 40,
        icon: '🎖️',
        desc: '省里某厅厅长，关键时刻能推你一把。但求他办事的很多人，你得排队。',
        personality: '务实派，看能力',
    },
    {
        id: 'mentor_4',
        name: '老首长',
        title: '退休副省级',
        tier: 'legendary',
        appearAtRank: 9,  // 副省长时出现
        baseFavor: 30,
        icon: '🏛',
        desc: '你的老首长，已经退休，但人脉遍布全省。传说一句话能让你跳过一级——当然代价也不小。',
        personality: '深不可测，从不表态',
    },
];

// 兼容旧名
const MENTORS = MENTOR_TEMPLATES;

// 维护贵人的事件（每年春节或特殊时机触发）
// 注：维护事件里的 prompt() 可以用 mentor.personality 引用贵人的性格
const MENTOR_MAINTENANCE_EVENTS = [
    {
        id: 'mentor_new_year',
        title: '🧧 春节拜年',
        prompt: (mentor) => `${mentor.icon} ${mentor.name} 给你发来拜年短信："小张，春节好啊，有空来家里坐坐。"\n\n他家客厅的桌上摆着<span class="highlight">两瓶茅台、一盒茶叶、一箱水果</span>，够不够？`,
        options: [
            { text: '【带齐礼物登门拜访】', effects: { rel: 5, guilt: 2 }, favor: 8 },
            { text: '【只带水果意思意思】', effects: { rel: 1, rep: 1 }, favor: 3 },
            { text: '【回个微信红包 200 元】', effects: { rel: 2, rep: 1 }, favor: 4 },
            { text: '【说"工作忙，年后再说"】', effects: { perf: 1, rep: -2 }, favor: -10 },
        ],
    },
    {
        id: 'mentor_advice',
        title: '💡 贵人的指点',
        prompt: (mentor) => `${mentor.icon} ${mentor.name} 把你叫到办公室：<span class="quote">"小张，最近工作怎么样？听说组织上在考虑干部调整……"</span>\n\n<span class="highlight">${mentor.personality ? '他/她一贯的' + mentor.personality + '，' : ''}他在暗示什么。</span>`,
        options: [
            { text: '【认真请教：请您指点】', effects: { perf: 3, rel: 5 }, favor: 6 },
            { text: '【主动表态：愿意多承担工作】', effects: { perf: 5, cln: -2, guilt: 3 }, favor: 8 },
            { text: '【哭穷：现在任务太重】', effects: { perf: -3, rep: -3, rel: -5 }, favor: -8 },
            { text: '【装傻：还没听说】', effects: { rel: -3 }, favor: -5 },
        ],
    },
    {
        id: 'mentor_dinner',
        title: '🍶 私宴邀请',
        prompt: (mentor) => `${mentor.icon} ${mentor.name} 私下给你打电话："周末我家里小聚，你过来一下。"\n\n饭局上还有 ${mentor.tier === 'legendary' ? '几位重要人物' : '几个他信得过的人'}。`,
        options: [
            { text: '【赴宴：带上好酒好茶】', effects: { rel: 8, guilt: 3, cln: -3 }, favor: 12 },
            { text: '【赴宴：空手去】', effects: { rel: 2, rep: -2 }, favor: 2 },
            { text: '【婉拒：说有紧急工作】', effects: { perf: 1, rep: -5, rel: -8 }, favor: -15 },
        ],
    },
    {
        id: 'mentor_ask',
        title: '🆘 贵人求助',
        prompt: (mentor) => `${mentor.icon} ${mentor.name} 打电话来，语气有点急：<span class="quote">"小张，我有个事想麻烦你……"</span>\n\n他希望你<span class="highlight">帮他的亲戚安排一个工作</span>，就在你辖区。`,
        options: [
            { text: '【爽快答应：没问题】', effects: { rel: 10, cln: -5, guilt: 5 }, favor: 15 },
            { text: '【婉转答应：尽量安排】', effects: { rel: 5, cln: -2 }, favor: 8 },
            { text: '【婉拒：编制满了】', effects: { rel: -8, rep: 2, cln: 3 }, favor: -12 },
        ],
    },
];

// 属性 key
const STAT_KEYS = {
    perf: 'perf',   // 政绩
    rel: 'rel',     // 人脉
    rep: 'rep',     // 口碑
    cln: 'cln',     // 廉洁
    sen: 'sen',     // 资历
    guilt: 'guilt', // 心虚值 (隐藏)
    favor: 'favor', // 人情代币 (隐藏)
};

// 属性显示名
const STAT_NAMES = {
    perf: '🧠 政绩',
    rel: '🤝 人脉',
    rep: '📢 口碑',
    cln: '⚖️ 廉洁',
    sen: '📅 资历',
    guilt: '😰 心虚',
    favor: '🎁 人情',
};

// 特殊事件类型
const SPECIAL_EVENT_TYPE = {
    PASSING_BUCK: 'passing_buck',     // 推诿扯皮
    RELATED_DEPT: 'related_dept',     // 有关部门
    MEETING_QTE: 'meeting_qte',       // 会场 QTE
    DATA_MAGIC: 'data_magic',         // 数据魔术师
    INSPECTION: 'inspection',         // 巡视检查
    YEAR_REVIEW: 'year_review',       // 年终考核
};

// 转办意见库（推诿扯皮用）
const PASSING_BUCK_OPTIONS = [
    { text: '此事涉及资金拨付问题', target: '财政局', transfer: '建议转财政局阅处' },
    { text: '该区域属两区交界', target: '民政局', transfer: '建议民政局重新划定管辖' },
    { text: '涉及历史遗留问题', target: '信访局', transfer: '建议移交信访部门统筹' },
    { text: '需要专业技术鉴定', target: '鉴定中心', transfer: '建议先由鉴定中心评估' },
    { text: '召开多部门联席会议', target: 'all', transfer: '建议召开联席会议研究' },
    { text: '属地管理原则', target: '街道办', transfer: '建议交属地街道办先行处置' },
    { text: '不在本单位职责范围', target: '上级', transfer: '建议报请上级主管部门协调' },
    { text: '需要补充材料', target: '投诉人', transfer: '请投诉人补充相关材料后再议' },
];

// 部门列表（有关部门用）
const RELATED_DEPTS = [
    { name: '规划局', icon: '🏗', attitude: '推诿', statement: '没有立项函我们不能批' },
    { name: '住建局', icon: '🏢', attitude: '拖延', statement: '需要等规划局出具意见' },
    { name: '城管局', icon: '🚧', attitude: '推诿', statement: '现场已移交街道办' },
    { name: '街道办', icon: '🏘', attitude: '叫苦', statement: '我们没有执法权' },
    { name: '财政局', icon: '💰', attitude: '拖延', statement: '资金需要人大批准' },
    { name: '环保局', icon: '🌳', attitude: '慎重', statement: '需要做环评，周期 60 天' },
];

// 统计口径调整选项（数据魔术师用）
// 降低心虚值增长：每项 1-5，选 5 项约 +12~18（合理）
const DATA_MAGIC_OPTIONS = [
    { id: 'pots', text: '居民阳台盆栽计入绿化面积', guilt: 2, perf: 8, satire: '你家阳台的多肉也算' },
    { id: 'base', text: '将基数从总面积改为"适宜绿化面积"', guilt: 3, perf: 12, satire: '选择性计算' },
    { id: 'double', text: '已绿化项目按双倍计入', guilt: 4, perf: 15, satire: '一个公园算两次' },
    { id: 'include', text: '将周边农田纳入辖区统计', guilt: 2, perf: 10, satire: '隔壁的菜地也是绿的' },
    { id: 'season', text: '春季数据替代年终考核', guilt: 2, perf: 6, satire: '就看运气加持你多久' },
    { id: 'exclude', text: '将枯死苗木从总量中扣除', guilt: -3, perf: -5, satire: '让数据回到真实' },
];

// 单位地点（随职级提升）
const LOCATIONS = [
    '某县某局办公室',           // 科员
    '某县某局',                 // 副科
    '某县某局',                 // 科长
    '某市某局',                 // 副处
    '某市某局',                 // 处长
    '某市某局',                 // 副局长
    '某市某局',                 // 局长
    '某市政府大楼',             // 副市长
    '某市政府大楼',             // 市长
    '省政府大院',               // 副省长
    '省政府大院',               // 省长
    '京西宾馆',                 // 副部长
    '京西宾馆',                 // 部长
    '中南海',                   // 副总理
    '中南海',                   // 总理
    '未知维度',                 // 彩蛋
];


function getLocationByRank(rankId) {
    return LOCATIONS[Math.min(rankId, LOCATIONS.length - 1)];
}

// 暴露所有 const 到 window（让其他 script 文件能访问）
(function() {
    const keys = ['RANKS', 'BACKGROUNDS', 'TIME_CFG', 'HIDDEN_STATS', 'SECRET_RANK',
        'DISCIPLINARY', 'MONEY', 'GUILT_REDUCTION', 'DISCIPLINE_COMMISSION', 'BRIBE_SYSTEM',
        'CORE_NPCS', 'MAINTENANCE_EVENTS', 'CONTACT_TEMPLATES', 'BASELINE_NPCS', 'NPC_POOLS', 'SEASONS',
        'LOCATIONS', 'DATA_MAGIC_OPTIONS', 'EVENTS', 'isEventAvailable', 'getRandomEvents',
        'ENDING', 'ENDING_TEXTS', 'getLocationByRank'];
    keys.forEach(function(k) {
        try {
            if (typeof window[k] === 'undefined' && typeof eval('typeof ' + k) !== 'undefined' && eval('typeof ' + k) !== 'undefined') {
                window[k] = eval(k);
            }
        } catch (e) {}
    });
})();
