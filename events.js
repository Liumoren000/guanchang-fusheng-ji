// =====================================================
// 事件库 - 讽刺风格的官场事件
// 每个事件: { title, desc, choices: [{ text, hint?, effects: {stat: +/- value} }], condition? }
// =====================================================

const EVENTS = [
    {
        id: 'welcome',
        title: '欢迎加入体制',
        desc: '你终于穿上了那身藏蓝色的夹克，配着锃亮的皮鞋和别在胸前的工牌。你站在某局办公楼的门口，看着门楣上的金字，深吸一口气。<br><br>门卫大爷<span class="quote">"老刘"</span>正在传达室里喝豆浆。他抬头看了你一眼：<span class="quote">"又来一个。进去吧，记得——见领导别抬头，看路别看天，发文件别发错，开会别说话。"</span>',
        choices: [
            { text: '认真听完大爷的话，请教办公室规矩', effects: { perf: 3, rel: 2 } },
            { text: '塞给大爷一包烟，表示感谢', effects: { rel: 5, cln: -3 } },
            { text: '点点头直接进去，觉得自己是天子骄子', effects: { perf: 1, rep: -1 } },
            { text: '【留痕】写一篇《初入体制感悟》，发到内网让领导看到', effects: { perf: 6, rel: 3, guilt: 2 } },
        ],
    },
];

// 题目、情境和各自独立的选择后果。职级区间在组内共享。
function addStories(minRank, maxRank, stories) {
    for (const [title, desc, ...options] of stories) {
        EVENTS.push({
            id: 'local_' + EVENTS.length, minRank, maxRank, title, desc,
            choices: options.map(([text, effects]) => ({ text, effects })),
        });
    }
}

addStories(0, 16, [
    ['满意度百分之百', '回访表只有“满意”和“非常满意”。今天第一位来电者沉默了整整一分钟。',
        ['补上“不满意”，把首条投诉跟到底', {rep:5,cln:4,perf:1,rel:-2}],
        ['按原表上报，把沉默算作默认', {perf:6,guilt:5,cln:-4}],
        ['请业务科一起听录音', {rel:3,rep:2}]],
    ['给会议减负', '为落实精简会议的要求，办公室拟召开三场动员会，征求你的意见。',
        ['合并成一封有截止日期的邮件', {perf:5,rel:-1}],
        ['留一场，让一线同事定议程', {rep:3,rel:3}],
        ['再开一次碰头会以统一口径', {rel:5,perf:-3}]],
    ['下雨才出现的路', '地图上两处办事大厅相距三百米。暴雨一来，中间就多了一条河。',
        ['雨天走一遍，安排临时接驳', {rep:6,perf:2}],
        ['协调两边互收材料', {rel:4,perf:4}],
        ['在地图下方标注“晴天适用”', {perf:2,rep:-4,guilt:3}]],
    ['署名顺序', '简报获奖了。名单写满一页，唯独漏了熬夜做调研的小周。',
        ['请主办方更正名单', {rel:3,cln:5,perf:1}],
        ['把下次汇报机会留给小周', {rel:6,rep:2}],
        ['把奖状挂在自己身后', {perf:5,rel:-3,guilt:4}]],
    ['过期的公示', '一位退休教师把公示栏拍了十二个月，连错别字都没变过。',
        ['公开补齐每月进度', {rep:5,perf:3}],
        ['请他做义务监督员', {rel:4,rep:3}],
        ['先换个崭新的玻璃框', {perf:3,cln:-3,guilt:4}]],
    ['工作群里的凌晨', '零点刚过，群里弹出一句“大家都休息了吗”。已有十九人回复“收到”。',
        ['明早带着方案回复', {perf:5,rel:-2}],
        ['问清急事，联系值班同事', {rel:4,perf:2}],
        ['建议设置非紧急消息免打扰', {rep:4,rel:1}]],
    ['旧电脑去哪儿', '库房里的旧电脑每年都参加盘点，年纪最大的那台已经能报考大学。',
        ['逐台核验后按程序处置', {cln:5,perf:3}],
        ['维修后调给缺设备的窗口', {rep:4,rel:3}],
        ['原样封存，明年再见', {perf:-2,rel:3}]],
    ['食堂匿名信', '信里说菜价贵。食堂解释，匿名意见箱的锁也是运营成本。',
        ['公开采购明细', {perf:2,cln:5,rel:-1}],
        ['组织轮值试餐', {rel:5,rep:2}],
        ['试行半份菜', {rep:5,perf:2}]],
    ['周末的电话', '家里等你吃饭，同事却说材料还差最后一版，文件名已写到“最终版七”。',
        ['一起核对修改记录', {perf:4,rel:3}],
        ['回家吃饭，约好明早交稿', {rel:4,guilt:-4}],
        ['直接提交第六版', {perf:3,guilt:5,rep:-2}]],
    ['两本台账', '纸质台账和电子台账相差一笔。两边经办人都说自己照着对方抄的。',
        ['追查原始凭证', {perf:4,cln:5}],
        ['请两边共同制定核对规则', {rel:5,perf:2}],
        ['挑好看的数字填', {perf:7,cln:-6,guilt:8}]],
]);

addStories(0, 3, [
    ['证明我还活着', '老人本人坐在窗口，系统却要求他上传一份本人到场证明。',
        ['协助现场核验并反馈流程', {rep:6,perf:3}],
        ['请隔壁窗口一起会签', {rel:5,rep:2}]],
    ['复印机罢工', '机器卡纸，走廊排了长队。维修师傅说报修单必须一式三份。',
        ['借邻科设备先处理急件', {rel:4,perf:4}],
        ['开通电子材料受理', {perf:3,rep:5}]],
    ['值班室的灯', '最后一班车快开了，还有一位从乡里赶来的办事人。',
        ['加班办完，自费打车回家', {money:-40,rep:7,perf:3}],
        ['约好线上补件，留下联系方式', {rel:3,rep:3}]],
    ['新人的座位', '办公室只剩一张空桌，桌上堆着三年无人认领的文件。',
        ['整理归档，顺手做索引', {perf:6,cln:4}],
        ['请老同事逐份认领', {rel:6,perf:1}]],
]);

addStories(4, 16, [
    ['样板街背面', '考察路线绕开了菜市场，司机小声说那才是每天最堵的地方。',
        ['下车听摊主讲卸货难题', {rep:6,perf:3}],
        ['协调交警试行错峰配送', {rel:5,perf:4}]],
    ['剪彩的剪刀', '项目还没通过验收，红绸已经运到了。礼仪公司问要几把剪刀。',
        ['延期并公开整改清单', {cln:6,rep:4,perf:1}],
        ['改成现场协调会', {rel:5,perf:3}],
        ['先拍照片再验收', {perf:7,guilt:9,cln:-6}]],
    ['跨区末班车', '两地公交各到边界就掉头。乘客每天步行过桥，桥上没有路灯。',
        ['签订联运协议', {rel:6,perf:4}],
        ['先加照明和接驳站', {rep:6,perf:2}]],
    ['空置的展厅', '展厅一年接待了十七批人，其中十六批是来研究怎样提高利用率的。',
        ['开放为公共自习室', {rep:7,perf:2}],
        ['联合学校办巡展', {rel:5,rep:4}]],
]);

function isEventAvailable(event, state) {
    const rank = state?.player?.rankId ?? 0;
    return event.id !== 'welcome' && rank >= event.minRank && rank <= event.maxRank;
}

function getRandomEvents(count, state) {
    const recent = new Set((state?.eventHistory || []).slice(-8).map(e => e.title));
    const pool = EVENTS.filter(e => isEventAvailable(e, state) && !recent.has(e.title));
    const result = [];
    while (pool.length && result.length < count) {
        result.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return result;
}
