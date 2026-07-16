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
    {
        id: 'fallback_skip',
        title: '→ AI 暂不可用',
        desc: '<p style="color:#888;">（AI 服务暂时无法访问，<span class="highlight">你处理了一下日常事务</span>）</p>',
        choices: [
            { text: '继续', effects: { perf: 1 } },
        ],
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