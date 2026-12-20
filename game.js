// =====================================================
// 游戏核心逻辑
// =====================================================
const Game = {
    state: null,

    // 初始化
    init() {
        this.bindUI();
        this.showScreen('title-screen');
        this.startAIStatusMonitor();
    },

    // 启动 AI 状态监控
    startAIStatusMonitor() {
        // 初始状态
        this.checkAIStatus();

        // 徽章点击 → 打开 AI 设置
        const badge = document.getElementById('ai-status-badge');
        if (badge) {
            badge.addEventListener('click', () => this.showAISettings());
        }
    },

    // 检查 AI 状态
    checkAIStatus() {
        AIProvider.loadConfig();
        if (AIProvider.isEnabled()) {
            this.setAIStatus('checking', 'AI 已配置，等待请求');
        } else {
            this.setAIStatus('offline', '⚪ AI 离线（本地事件）');
        }
    },

    // 设置状态
    setAIStatus(state, label) {
        const badge = document.getElementById('ai-status-badge');
        const text = document.getElementById('ai-status-text');
        if (!badge || !text) return;
        badge.className = 'ai-status-badge state-' + state;
        text.textContent = label;
        // 设置 title（hover 提示）
        const titles = {
            offline: 'AI 未启用或无 Key，正在使用本地事件库',
            checking: '正在检测 AI 连接...',
            online: 'AI 已连接服务商，按设置间隔生成事件',
            error: 'AI 连接失败，点击重试或检查 Key',
            working: 'AI 正在生成事件...',
        };
        badge.title = titles[state] || label;
    },

    // 绑定 UI 事件
    bindUI() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        const resume = document.getElementById('continue-btn');
        try { resume.hidden = !localStorage.getItem('guanchang_save'); } catch { resume.hidden = true; }
        resume.onclick = () => {
            if (!this.load()) alert('存档无法读取，请重新开始。');
        };
        document.getElementById('event-choices').addEventListener('click', e => {
            if (!e.target.closest('button')) return;
            this.currentEvent = null;
            document.getElementById('save-btn').disabled = true;
            for (const btn of e.currentTarget.querySelectorAll('button')) btn.disabled = true;
        }, true);
        document.getElementById('save-btn').addEventListener('click', () => this.save());
        document.getElementById('help-btn').addEventListener('click', () => this.showHelp());
        document.getElementById('restart-btn').addEventListener('click', () => this.restart());
        document.querySelector('.close-modal').addEventListener('click', () => this.hideHelp());

        // 测试模式
        const testBtn = document.getElementById('test-mode-btn');
        if (testBtn) testBtn.addEventListener('click', () => this.openTestMode());
        const testClose = document.getElementById('test-mode-close');
        if (testClose) testClose.addEventListener('click', () => this.closeTestMode());
        const testStart = document.getElementById('test-start-btn');
        if (testStart) testStart.addEventListener('click', () => this.startTestMode('custom'));
        const testPreset = document.getElementById('test-preset-btn');
        if (testPreset) testPreset.addEventListener('click', () => this.startTestMode('max'));

        // 测试模式 - 事件按钮
        document.querySelectorAll('.test-event-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.startTestMode('custom');
                this.triggerTestEvent(btn.dataset.event);
            });
        });

        // AI 设置
        document.getElementById('ai-btn').addEventListener('click', () => this.showAISettings());
        document.getElementById('ai-close').addEventListener('click', () => this.hideAISettings());
        document.getElementById('ai-save-btn').addEventListener('click', () => this.saveAISettings());
        document.getElementById('ai-test-btn').addEventListener('click', () => this.testAIConnection());

        // 标签页切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });

        // 模态框点击外部关闭
        document.getElementById('help-modal').addEventListener('click', (e) => {
            if (e.target.id === 'help-modal') this.hideHelp();
        });
        document.getElementById('ai-modal').addEventListener('click', (e) => {
            if (e.target.id === 'ai-modal') this.hideAISettings();
        });
    },

    // 显示 AI 设置
    showAISettings() {
        AIProvider.loadConfig();
        document.getElementById('ai-enabled').checked = AIProvider.config.enabled;
        document.getElementById('ai-base-url').value = AIProvider.config.baseURL;
        document.getElementById('ai-api-key').value = AIProvider.config.apiKey;
        document.getElementById('ai-model').value = AIProvider.config.model;
        document.getElementById('ai-auth-type').value = AIProvider.config.authType || 'bearer';
        document.getElementById('ai-interval').value = AIProvider.config.interval || 2;
        document.getElementById('ai-endpoint').value = AIProvider.config.endpoint || '/chat/completions';
        const headersStr = JSON.stringify(AIProvider.config.customHeaders || {}, null, 2);
        document.getElementById('ai-headers').value = headersStr === '{}' ? '' : headersStr;
        document.getElementById('ai-status').textContent = '';
        document.getElementById('ai-status').className = 'ai-status';
        this.renderPresetButtons();
        document.getElementById('ai-modal').classList.add('active');
    },

    // 渲染预设按钮
    renderPresetButtons() {
        const container = document.getElementById('preset-buttons');
        if (!container) return;
        container.innerHTML = '';
        for (const [key, preset] of Object.entries(AIProvider.presets)) {
            const btn = document.createElement('button');
            btn.className = 'preset-btn';
            btn.textContent = preset.name;
            btn.dataset.preset = key;
            btn.addEventListener('click', () => this.applyPreset(key));
            container.appendChild(btn);
        }
    },

    hideAISettings() {
        document.getElementById('ai-modal').classList.remove('active');
    },

    saveAISettings() {
        const previous = { ...AIProvider.config };
        AIProvider.config.enabled = document.getElementById('ai-enabled').checked;
        AIProvider.config.baseURL = document.getElementById('ai-base-url').value.trim() || 'https://api.openai.com/v1';
        AIProvider.config.apiKey = document.getElementById('ai-api-key').value.trim();
        AIProvider.config.model = document.getElementById('ai-model').value.trim() || 'gpt-4o-mini';
        AIProvider.config.authType = document.getElementById('ai-auth-type').value;
        AIProvider.config.interval = parseInt(document.getElementById('ai-interval').value) || 2;
        AIProvider.config.endpoint = document.getElementById('ai-endpoint').value.trim() || '/chat/completions';
        // 解析自定义 headers
        const headersText = document.getElementById('ai-headers').value.trim();
        try {
            if (headersText) {
                AIProvider.config.customHeaders = JSON.parse(headersText);
            } else {
                AIProvider.config.customHeaders = {};
            }
        } catch (e) {
            AIProvider.config = previous;
            this.settingsMessage('自定义 Headers JSON 解析失败：' + e.message, 'error');
            return false;
        }
        if (!AIProvider.saveConfig()) {
            AIProvider.config = previous;
            this.settingsMessage('保存失败，请检查浏览器存储权限', 'error');
            return false;
        }
        this.checkAIStatus();
        this.settingsMessage('配置已保存到浏览器本地', 'success');
        return true;
    },

    settingsMessage(text, type) {
        const status = document.getElementById('ai-status');
        status.textContent = text;
        status.className = 'ai-status ' + type;
    },

    // 应用预设时也提示
    applyPreset(key) {
        const preset = AIProvider.presets[key];
        if (!preset) return;
        if (document.getElementById('ai-base-url').value !== preset.baseURL) {
            document.getElementById('ai-api-key').value = '';
            document.getElementById('ai-headers').value = '';
        }
        document.getElementById('ai-base-url').value = preset.baseURL;
        document.getElementById('ai-model').value = preset.model;
        document.getElementById('ai-auth-type').value = preset.authType;
        document.getElementById('ai-endpoint').value = preset.endpoint;
        document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
        const btn = document.querySelector(`.preset-btn[data-preset="${key}"]`);
        if (btn) btn.classList.add('active');
        if (preset.authType === 'x-api-key') {
            this.settingsMessage('⚠️ x-api-key 头可能被 CORS 拦截，建议改用 Bearer 模式', 'error');
        }
    },

    async testAIConnection() {
        if (!this.saveAISettings()) return;
        const status = document.getElementById('ai-status');
        status.textContent = '🔌 正在测试连接...';
        status.className = 'ai-status';
        const result = await AIProvider.testConnection();
        if (result.ok) {
            this.settingsMessage('✅ 连接成功', 'success');
        } else {
            this.settingsMessage('❌ ' + result.error, 'error');
        }
    },

    // 切换屏幕
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    },

    // 测试模式入口
    openTestMode() {
        // 填充职级下拉框
        const sel = document.getElementById('test-rank');
        sel.innerHTML = '';
        RANKS.forEach((r, idx) => {
            const opt = document.createElement('option');
            opt.value = idx;
            opt.textContent = `${r.name}（level ${r.level}）`;
            sel.appendChild(opt);
        });
        sel.value = '9';  // 默认市长（厅局级正职）

        // 显示 modal
        document.getElementById('test-mode-modal').classList.add('active');
    },

    // 关闭测试模式
    closeTestMode() {
        document.getElementById('test-mode-modal').classList.remove('active');
    },

    // 应用测试模式设置 + 开始游戏
    startTestMode(preset) {
        const cfg = preset === 'max' ? {
            name: '测试员',
            rank: RANKS.length - 1,
            age: 55,
            perf: 100, rel: 100, rep: 100, cln: 100,
            sen: 200, guilt: 0, favor: 50,
            money: 10000000,
            disc: 0,
            addMentors: true,
        } : {
            name: document.getElementById('test-name').value || '测试员',
            rank: parseInt(document.getElementById('test-rank').value),
            age: parseInt(document.getElementById('test-age').value),
            perf: parseInt(document.getElementById('test-perf').value),
            rel: parseInt(document.getElementById('test-rel').value),
            rep: parseInt(document.getElementById('test-rep').value),
            cln: parseInt(document.getElementById('test-cln').value),
            sen: parseInt(document.getElementById('test-sen').value),
            guilt: parseInt(document.getElementById('test-guilt').value),
            favor: parseInt(document.getElementById('test-favor').value),
            money: parseInt(document.getElementById('test-money').value),
            disc: parseInt(document.getElementById('test-disc').value),
            addMentors: false,
        };

        // 关闭测试 modal
        this.closeTestMode();

        // 初始化 state（不读 UI 选项，直接用 cfg）
        const bgConfig = BACKGROUNDS[0];  // 默认无加成
        const diffConfig = DIFFICULTY['normal'];

        AIProvider.loadConfig();
        this.state = {
            player: {
                name: cfg.name,
                rankId: cfg.rank,
                age: cfg.age,
                turn: (cfg.age - TIME_CFG.startAge) * TIME_CFG.turnsPerYear,
                yearTurn: 0,
                perf: cfg.perf, rel: cfg.rel, rep: cfg.rep, cln: cfg.cln,
                sen: cfg.sen, guilt: cfg.guilt, favor: cfg.favor,
                money: cfg.money, bg: 0,
            },
            difficulty: 'normal',
            diffConfig,
            log: [],
            contacts: this.initContacts(),
            mentors: [],
            appearedMentors: [],
            lastMentorEventTurn: 0,
            pendingPromotion: false,
            retired: false,
            ending: null,
            corruptionCount: 0,
            goodDeedCount: 0,
            specialEventCount: 0,
            yearEndProcessed: {},
            eventHistory: [],
            disciplinaryLevel: cfg.disc,
            disciplinaryHistory: cfg.disc > 0 ? [{ type: 'test', msg: '测试设置', turn: 0 }] : [],
            warningCount: cfg.disc >= 2 ? 3 : 0,
            reprimandCount: cfg.disc >= 3 ? 2 : 0,
            lastDisciplineTurn: -100,
            totalBribes: 0,
            lastCleanTurn: 0,
            recentEvents: {
                justPromoted: false,
                justCorrupted: false,
                justInspected: false,
                aboutToRetire: cfg.age >= 55,
                firedInLastThree: false,
            },
        };

        this.log(`🧪 测试模式启动：${cfg.name}，${RANKS[cfg.rank].name}，${cfg.age}岁`);

        // 一键满级：加 4 个满好感的贵人
        if (cfg.addMentors) {
            ['王伯乐', '李书记', '赵部长', '老首长'].forEach((name, i) => {
                const tpl = MENTOR_TEMPLATES[i];
                this.state.mentors.push({
                    ...tpl,
                    name: name,
                    favor: 100,
                    appearedTurn: 0,
                    isAI: true,
                });
                this.state.appearedMentors.push(tpl.id);
            });
            this.log('🤝 已添加 4 个满好感度贵人');
        }

        this.showScreen('game-screen');
        this.renderAll();

        // 渲染欢迎事件
        this.renderEvent({
            title: '🧪 测试模式就绪',
            desc: `<div style="text-align:center; padding: 20px 0;">
                <div style="font-size: 50px;">🧪</div>
                <p>当前职级：<b style="color:#d4af37;">${RANKS[cfg.rank].name}</b></p>
                <p>年龄：${cfg.age}岁</p>
                <p>属性：政绩${cfg.perf} | 人脉${cfg.rel} | 口碑${cfg.rep} | 廉洁${cfg.cln}</p>
                <p>资历：${cfg.sen} 月 | 资产：${cfg.money.toLocaleString()} 元</p>
                <p style="margin-top: 15px; color:#888;">点击下方按钮触发特定事件，或选普通选项推进游戏</p>
            </div>`,
            choices: [
                { text: '🎲 抽 1 个事件（按 AI 设置）', preview: true },
                { text: '⏭ 推进 1 回合（可能触发考核）', effects: {} },
            ],
        });
    },

    // 触发特定事件（测试模式用）
    triggerTestEvent(eventName) {
        this.currentEvent = null;
        document.getElementById('save-btn').disabled = true;
        const p = this.state.player;
        const SE = window.SpecialEvents;

        switch (eventName) {
            case '推诿扯皮':
                SE.startPassingBuck(this);
                break;
            case '有关部门':
                SE.startRelatedDept(this);
                break;
            case '会场 QTE':
                SE.startMeetingQTE(this);
                break;
            case '数据魔术':
                SE.startDataMagic(this);
                break;
            case '巡视检查':
                SE.startInspection(this, getGuiltRiskLevel(p.guilt));
                break;
            case '纪委检查':
                SE.startDisciplineCommission(this);
                break;
            case '过年贵人':
                if (this.state.mentors.length === 0) {
                    this.state.mentors.push({
                        ...MENTOR_TEMPLATES[0], name: '王伯乐', favor: 80, appearedTurn: 0, isAI: true,
                    });
                    this.state.appearedMentors.push(MENTOR_TEMPLATES[0].id);
                }
                this.triggerMentorMaintenance();
                break;
            case '履新':
                this.showNewPostEvent(RANKS[p.rankId], null);
                break;
            case '随机事件':
                this.fetchAndRenderEvent();
                break;
            case '10个事件':
                const eventsHtml2 = '<div style="text-align:center;"><h3>10 个事件预览</h3>';
                const avail = EVENTS.filter(e => isEventAvailable(e, this.state));
                const samp = avail.sort(() => Math.random() - 0.5).slice(0, 10);
                const html2 = samp.map((e, i) =>
                    `<div style="text-align:left; padding: 8px; margin: 5px 0; background:rgba(0,0,0,0.3); border-radius:3px;">
                        <b>${i+1}. ${e.title}</b>
                        <div style="color:#888; font-size:12px;">${(e.desc || '').substring(0, 80)}...</div>
                    </div>`
                ).join('');
                SE.showModal('事件预览', '本地事件库');
                SE._setBody(
                    '<div style="text-align:center;"><h3>10 个事件预览（职级：' + RANKS[p.rankId].name + '）</h3>' +
                    html2 +
                    '<button class="primary-btn" id="test-10-ok">继续</button></div>',
                    this
                );
                document.getElementById('test-10-ok').addEventListener('click', () => {
                    SE.hideModal();
                    this.nextTurn();
                });
                break;
        }
    },

    // 开始游戏
    startGame() {
        const name = document.getElementById('player-name').value.replace(/[<>]/g, '').trim() || '张三';
        const bg = parseInt(document.getElementById('player-bg').value);
        const diff = document.getElementById('difficulty').value;

        const bgConfig = BACKGROUNDS[bg];
        const diffConfig = DIFFICULTY[diff];

        AIProvider.loadConfig();
        this.state = {
            player: {
                name,
                rankId: 0,
                age: TIME_CFG.startAge,
                turn: 0,
                yearTurn: 0,
                perf: 30 + (bgConfig.bonuses.perf || 0),
                rel: 30 + (bgConfig.bonuses.rel || 0),
                rep: 30 + (bgConfig.bonuses.rep || 0),
                cln: 80 + (bgConfig.bonuses.cln || 0),
                sen: 0 + (bgConfig.bonuses.sen || 0),
                guilt: 0,          // 心虚值
                favor: 5,          // 人情代币
                money: 5000,        // 初始资金
                bg: bg,
            },
            difficulty: diff,
            diffConfig,
            log: [],
            contacts: this.initContacts(),
            mentors: [],
            appearedMentors: [],
            lastMentorEventTurn: 0,
            pendingPromotion: false,
            retired: false,
            ending: null,
            corruptionCount: 0,
            goodDeedCount: 0,
            specialEventCount: 0,
            yearEndProcessed: {},
            eventHistory: [],
            disciplinaryLevel: 0,
            disciplinaryHistory: [],
            warningCount: 0,
            reprimandCount: 0,
            lastDisciplineTurn: -100,
            totalBribes: 0,         // 累计打点金额
            lastCleanTurn: 0,       // 上次无贪腐行为的回合
            recentEvents: {
                justPromoted: false,
                justCorrupted: false,
                justInspected: false,
                aboutToRetire: false,
                firedInLastThree: false,
            },
        };

        // 添加初始关系人
        this.log(`欢迎 ${name} 加入公务员队伍，初始职级：${RANKS[0].name}`);
        this.log(`出身背景：${bgConfig.name}`);
        this.log(`难度：${diffConfig.label}`);

        if (AIProvider.isEnabled()) {
            this.log('🤖 AI 事件生成已启用');
        } else {
            this.log('📚 AI 未启用，使用本地事件库（建议双击 setup.html 启用 AI）');
        }

        this.showScreen('game-screen');
        this.renderAll();

        // 直接渲染欢迎事件，不推进时间
        const welcomeEvent = EVENTS.find(e => e.id === 'welcome');
        if (welcomeEvent) {
            this.renderEvent(welcomeEvent);
        } else {
            const events = getRandomEvents(1, this.state);
            this.renderEvent(events[0]);
        }
        this.renderStats();
        this.renderPlayerInfo();
        this.renderContacts();
        this.renderPromotion();
    },

    // 初始化关系网
    initContacts() {
        const src = (typeof BASELINE_NPCS !== 'undefined') ? BASELINE_NPCS : (typeof CORE_NPCS !== 'undefined') ? CORE_NPCS : (typeof CONTACT_TEMPLATES !== 'undefined' ? CONTACT_TEMPLATES : []);
        return src.slice(0, 5).map(t => ({
            ...t,
            currentRel: t.baseRel,
            alive: true,
        }));
    },

    // 添加日志
    log(text) {
        if (!this.state) return;
        const time = this.formatTime();
        this.state.log.unshift({ time, text });
        if (this.state.log.length > 50) this.state.log.length = 50;
        this.renderLog();
    },

    formatTime() {
        if (!this.state) return '';
        const totalYears = this.state.player.age - TIME_CFG.startAge;
        const startYear = 2024;  // 游戏起始年份
        const year = startYear + totalYears;
        const season = SEASONS[this.state.player.yearTurn];
        return `${year}年·${season}`;
    },

    // 推进回合
    async nextTurn() {
        if (this.state.ending) return;
        this.currentEvent = null;
        document.getElementById('save-btn').disabled = true;
        // 推进时间（每回合 = 1 季）
        const p = this.state.player;
        p.turn++;
        p.sen += TIME_CFG.senPerTurn;  // 按季累计

        // 每 4 回合 = 1 年
        p.yearTurn = (p.yearTurn + 1) % TIME_CFG.turnsPerYear;
        if (p.yearTurn === 0) {
            p.age++;
            // 年终：发全年工资 + 心虚自然衰减
            const salary = RANKS[p.rankId].salary * 12;
            p.money += salary;
            this.log(`💰 年终工资 +${salary.toLocaleString()} 元`);
            this.naturalGuiltDecay();
        }

        this.clampStats();
        this.renderAll();
        if (this.checkEnding()) return;

        // **每年自动触发组织部考核**（不等玩家点选项）
        if (this.state.player.turn > 0 && this.state.player.turn % TIME_CFG.promotionInterval === 0 &&
            this.state.player.rankId < RANKS.length - 1) {
            this.log('🏛 组织上正在考虑干部调整...');
            this.renderPromotionLoading();
            if (await this.checkPromotion()) return;
        }

        // 检查贵人出现（async，可能等 AI）
        await this.checkMentorAppear();
        // 如果有贵人事件在等待显示，跳过抽普通事件
        if (this.state.pendingMentorEvent) {
            this.state.pendingMentorEvent = null;
            return;
        }

        // 触发特殊事件
        if (this.maybeTriggerSpecialEvent()) return;

        const offer = this.economicEvent();
        if (offer) {
            this.renderEvent(offer);
            return;
        }

        // 互动占用本季，避免延时回调覆盖玩家正在处理的事件
        if (p.turn % 2 === 0 && Math.random() < 0.5) {
            this.triggerMentorMaintenance();
            if (this.currentEvent) return;
        }

        // 抽事件（AI 或本地）
        await this.fetchAndRenderEvent();

    },

    // 检查是否有新贵人应该出现（async，等 AI）
    async checkMentorAppear() {
        if (typeof MENTOR_TEMPLATES === 'undefined' && typeof MENTORS === 'undefined') return;
        const templates = typeof MENTOR_TEMPLATES !== 'undefined' ? MENTOR_TEMPLATES : MENTORS;
        const rankId = this.state.player.rankId;

        for (const template of templates) {
            // 达到出现条件 + 还没出现过
            if (rankId >= template.appearAtRank &&
                !this.state.appearedMentors.includes(template.id)) {

                // 30% 概率立即触发（避免每次晋升都触发）
                if (Math.random() < 0.3) {
                    this.state.appearedMentors.push(template.id);
                    // AI 模式：动态生成贵人；本地模式：用模板
                    await this.spawnMentor(template);
                    return;  // 一次只触发一个
                }
            }
        }
    },

    // 生成/添加贵人（async）
    async spawnMentor(template) {
        const useAI = AIProvider.isEnabled();
        let mentorData;

        if (useAI) {
            try {
                this.renderMentorLoading();
                mentorData = await AIProvider.generateMentorAppear(this.state, template.tier, template.appearAtRank);
            } catch (e) {
                console.warn('AI 贵人生成失败，使用本地模板:', e.message);
                mentorData = template;
            }
        } else {
            mentorData = template;
        }

        // 添加到玩家贵人列表
        const mentor = {
            id: template.id,
            name: mentorData.name || template.name,
            title: mentorData.title || template.title,
            icon: mentorData.icon || template.icon,
            desc: mentorData.desc || template.desc,
            baseFavor: mentorData.baseFavor || template.baseFavor,
            favor: mentorData.baseFavor || template.baseFavor,
            tier: template.tier,
            appearAtRank: template.appearAtRank,
            personality: mentorData.personality || template.personality || '',
            appearedTurn: this.state.player.turn,
            isAI: useAI && (mentorData.name !== template.name),
        };
        this.state.mentors.push(mentor);
        this.state.pendingMentorEvent = mentor;

        // 触发出现事件
        this.triggerMentorAppearEvent(mentor);
    },

    // 渲染"贵人在路上"loading
    renderMentorLoading() {
        const p = this.state.player;
        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = getLocationByRank(p.rankId);
        document.getElementById('event-title').textContent = '命运的邂逅...';
        document.getElementById('event-desc').innerHTML =
            '<p style="color:#d4af37; text-align:center; padding: 40px 0;">🤝 AI 正在安排一位关键人物登场...</p>';
        document.getElementById('event-choices').innerHTML = '';
        this.renderStats();
    },

    // 触发"遇见贵人"事件
    triggerMentorAppearEvent(mentor) {
        const tierDesc = {
            low: '基层老领导',
            high: '关键决策人',
            very_high: '省里大人物',
            legendary: '传说中的老首长',
        }[mentor.tier];

        const aiTag = mentor.isAI ? '<span style="color:#d4af37; font-size:12px;">🤖 AI 生成</span>' : '';

        const event = {
            title: '🤝 遇见 ' + mentor.name + (mentor.isAI ? ' 🤖' : ''),
            desc: `<div class="mentor-appear">
                <div class="mentor-icon-big">${mentor.icon}</div>
                <div class="mentor-title-big">${mentor.name} ${aiTag}</div>
                <div class="mentor-subtitle">${mentor.title}</div>
                <div class="mentor-tier">【${tierDesc}】</div>
                <p style="margin-top: 15px; line-height: 1.8;">${mentor.desc}</p>
                ${mentor.personality ? `<p style="margin-top: 8px; color:#888; font-size:13px; font-style:italic;">性格：${mentor.personality}</p>` : ''}
                <p style="margin-top: 10px; color: #d4af37; font-style: italic;">
                    ${mentor.isAI ? '命运的齿轮开始转动...' : '在一次偶然的场合，他/她注意到了你。'}
                </p>
            </div>`,
            choices: [
                { text: '【主动示好：上前自我介绍】', effects: { rel: 3, perf: 1 }, hint: '给他/她留下好印象' },
                { text: '【保持距离：礼貌点头】', effects: { rep: 1 }, hint: '不卑不亢' },
                { text: '【请他吃饭：表达敬意】', effects: { rel: 5, cln: -2, guilt: 2 }, hint: '主动投资' },
            ],
        };
        this.renderEvent(event);
    },

    // 根据职级获取对应 NPC 池
    getNpcPoolForRank(rankId) {
        const player = this.state.player;
        if (player._npcRank === rankId && player._npcPool) return player._npcPool;
        if (typeof NPC_POOLS === 'undefined') return null;
        if (rankId <= 2) return NPC_POOLS.low;
        if (rankId <= 6) return NPC_POOLS.mid;
        if (rankId <= 10) return NPC_POOLS.high;
        return NPC_POOLS.top;
    },

    // AI 全流程生成 NPC（按职级）
    async generateNpcPoolByAI(rankId) {
        if (!AIProvider.isEnabled() || !AIProvider.generateNpcPool) return null;
        try {
            const rankName = (typeof RANKS !== 'undefined' ? RANKS[rankId]?.name : '某职级') || '某职级';
            const p = this.state.player;
            const prompt = {
                rankId: rankId,
                rankName: rankName,
                oldNpcs: Object.entries(p._npcFavor || {}).map(([id, f]) => ({
                    id, finalFavor: f, inHistory: (p._npcHistory || []).some(h => h.npcId === id),
                })),
                recentEvents: (p._npcHistory || []).slice(-5),
            };
            const npcs = await window.AIProvider.generateNpcPool(prompt);
            return npcs;
        } catch (e) {
            console.warn('AI NPC 生成失败:', e.message);
            return null;
        }
    },

    // 按职级激活 NPC 池（首次访问该职级时调用）
    async activateNpcPoolForRank(newRankId) {
        const p = this.state.player;
        // 已激活过该职级
        if (p._npcRank === newRankId && p._npcPool) return;
        if (!p._activatedRanks) p._activatedRanks = [];

        // 先尝试 AI 生成
        const aiNpcs = await Game.generateNpcPoolByAI(newRankId);
        if (this.state.player !== p || p.rankId !== newRankId) return;
        const roles = this.getNpcPoolForRank(newRankId);
        if (aiNpcs?.length === roles.length && roles.every(role => aiNpcs.some(n => n.id === role.id))) {
            this._applyNpcPool(aiNpcs, newRankId, true);
            return;
        }

        // Fallback：用本地 NPC 池
        const newPool = this.getNpcPoolForRank(newRankId);
        if (!newPool || newPool.length === 0) return;
        this._applyNpcPool(newPool, newRankId, false);
    },

    // 应用 NPC 池（内部方法）
    _applyNpcPool(newPool, newRankId, isAI) {
        const p = this.state.player;
        if (typeof p._npcFavor === 'undefined') p._npcFavor = {};
        if (!p._npcHistory) p._npcHistory = [];

        // 转移旧 NPC 到历史
        const oldIds = Object.keys(p._npcFavor);
        oldIds.forEach(npcId => {
            if (!p._npcHistory.some(h => h.npcId === npcId)) {
                p._npcHistory.push({
                    npcId: npcId,
                    finalFavor: p._npcFavor[npcId],
                    rank: newRankId - 1,
                });
            }
        });

        // 保留 spouse 和 old_pro 的好感
        const preserveIds = ['spouse', 'old_pro'];
        const preserved = {};
        preserveIds.forEach(npcId => {
            if (p._npcFavor[npcId] !== undefined) {
                preserved[npcId] = p._npcFavor[npcId];
            }
        });

        // 切换
        const activated = {};
        newPool.forEach(npc => {
            if (preserved[npc.id] !== undefined && preserved[npc.id] > 60) {
                activated[npc.id] = { ...npc, baseFavor: preserved[npc.id] };
            } else {
                activated[npc.id] = { ...npc };
            }
        });

        p._npcFavor = {};
        Object.entries(activated).forEach(([k, v]) => { p._npcFavor[k] = v.baseFavor; });
        p._npcRank = newRankId;
        p._npcPool = Object.values(activated);
        p._activatedRanks.push(newRankId);
        const src = isAI ? 'AI 生成' : '本地预设';
        this.log('🔄 职级 ' + newRankId + ' 关系网重建（' + src + '）：' + Object.keys(activated).map(id => activated[id].name).join('、'));
        this.renderContacts();
    },

    // 触发"维护 NPC"事件（核心 6 个 NPC）
    triggerMentorMaintenance(npcId) {
        const p = this.state.player;
        // 6 个核心 NPC 列表（按职级动态）
        let npcs = this.getNpcPoolForRank(p.rankId);
        if (!npcs || npcs.length === 0) {
            npcs = (typeof BASELINE_NPCS !== 'undefined') ? BASELINE_NPCS : ((typeof CORE_NPCS !== 'undefined') ? CORE_NPCS : (typeof CONTACT_TEMPLATES !== 'undefined' ? CONTACT_TEMPLATES : []));
        }
        if (npcs.length === 0) return;

        // 选 NPC（指定或随机）
        let npc = null;
        if (npcId) npc = npcs.find(n => n.id === npcId);
        if (!npc) npc = npcs[Math.floor(Math.random() * npcs.length)];

        // 获取该 NPC 的事件池
        const events = (typeof MAINTENANCE_EVENTS !== 'undefined') ? MAINTENANCE_EVENTS[npc.id] : null;
        if (!events || !events.prompts || events.prompts.length === 0) return;

        // 好感度（从 player 状态读，初始化为 baseFavor）
        if (typeof p._npcFavor === 'undefined') p._npcFavor = {};
        if (typeof p._npcFavor[npc.id] === 'undefined') p._npcFavor[npc.id] = npc.baseFavor;

        // 好感度低时负面事件概率提升
        let eventPool = events.prompts;
        if (p._npcFavor[npc.id] < 30) {
            // 好感低时，1/3 概率触发冷淡事件
            if (Math.random() < 0.3) {
                this._triggerNPCDiscontent(npc);
                return;
            }
        }

        // 选一个 prompt
        const prompt = eventPool[Math.floor(Math.random() * eventPool.length)];
        const choices = prompt.options.map((opt, i) => ({
            text: opt.text,
            effects: opt.effects || {},
            _npcFavor: opt._npcFavor || (opt.text.includes('婉拒') || opt.text.includes('拖延') ? -5 : 0),
            _npcId: npc.id,
            _npcAction: opt.text,
        }));

        // 渲染
        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = npc.title;
        document.getElementById('event-title').textContent = events.title;
        const pHtml = '<div class="mentor-event">' +
            '<div class="mentor-header">' +
            '<span class="mentor-icon-big">' + (npc.icon || '👤') + '</span>' +
            '<span class="mentor-name-big">' + npc.name + ' <span style="color:#888;font-size:14px">（' + npc.title + '）</span></span>' +
            '<span class="mentor-favor">好感度：' + p._npcFavor[npc.id] + '/100</span>' +
            '</div>' +
            '<div class="mentor-dialogue">' + prompt.p + '</div>' +
            '<div class="mentor-personality" style="color:#888;font-size:12px;font-style:italic;">性格：' + (npc.personality || npc.baseFavor) + '</div>' +
            '</div>';
        this.renderEvent({title: npc.icon + ' ' + npc.name + '找你', location: npc.title, desc: pHtml, choices});
    },

    // NPC 冷淡/不满事件
    _triggerNPCDiscontent(npc) {
        const p = this.state.player;
        if (typeof p._npcFavor === 'undefined') p._npcFavor = {};
        if (typeof p._npcFavor[npc.id] === 'undefined') p._npcFavor[npc.id] = npc.baseFavor;

        const event = {
            title: '⚠️ ' + npc.name + ' 的冷淡',
            desc: '<div class="mentor-cold"><span class="mentor-icon-big">' + (npc.icon || '👤') + '</span> ' + npc.name + ' 见到你时态度很淡：<span class="quote">"哦，是你啊。最近工作忙吧？都没怎么见你……"</span><br><br>他/她对你的好感度已经降到了 <b style="color:#ff6b6b;">' + p._npcFavor[npc.id] + '</b>。如果你不修复关系，关键时刻他/她不会帮你。</div>',
            choices: [
                { text: '【立刻示好：承认错误】', effects: { rel: 3, rep: -2 }, _npcFavor: 15, _npcId: npc.id },
                { text: '【私下送礼：亡羊补牢】', effects: { cln: -3, guilt: 4 }, _npcFavor: 18, _npcId: npc.id },
                { text: '【继续疏远】', effects: {}, _npcFavor: -5, _npcId: npc.id },
            ],
        };
        this.renderEvent(event);
    },

    // 选择 NPC 互动
    interactWithNPC(npcId) {
        if (!this.currentEvent) return;
        this.triggerMentorMaintenance(npcId);
    },

    // 贵人不满事件（好感低时）
    triggerMentorDiscontent(mentor) {
        const event = {
            title: '⚠️ ' + mentor.name + ' 的冷淡',
            desc: `<div class="mentor-cold">${mentor.icon} ${mentor.name} 见到你时态度很淡：<span class="quote">"哦，是你啊。最近工作忙吧？都没怎么见你……"</span><br><br>他/她对你的好感度已经降到了 <b style="color:#ff6b6b;">${mentor.favor}</b>。如果你不修复关系，关键时刻他/她不会帮你。</div>`,
            choices: [
                { text: '【立刻示好：承认错误】', effects: { rel: 3, rep: -2 }, _mentorFavor: 15 },
                { text: '【私下送礼：亡羊补牢】', effects: { cln: -3, guilt: 4 }, _mentorFavor: 18 },
                { text: '【继续疏远】', effects: {}, _mentorFavor: -5 },
            ],
        };
        // 把 _mentorFavor 标记也存到 choices
        event.choices = event.choices.map(c => ({ ...c, _mentorId: mentor.id }));
        this.renderEvent(event);
    },

    // 抽事件并渲染
    async fetchAndRenderEvent() {
        // 显示加载状态
        this.renderLoadingEvent();
        this.renderStats();
        this.renderPlayerInfo();
        this.renderContacts();
        this.renderPromotion();

        const event = await this.fetchEvent();
        this.renderEvent(event);
    },

    // 抽一个事件（按设置间隔请求 AI）
    async fetchEvent() {
        const cfg = AIProvider.config;
        const useAI = AIProvider.isEnabled() && this.state.player.turn % (cfg.interval || 1) === 0;

        if (useAI) {
            try {
                // 1. 查缓存（同状态 30 分钟内不重复生成）
                const cacheKey = JSON.stringify({
                    rank: this.state.player.rankId,
                    age: Math.floor(this.state.player.age / 3) * 3,
                    perf: Math.floor(this.state.player.perf / 20) * 20,
                    guilt: Math.floor(this.state.player.guilt / 20) * 20,
                    last3: this.state.eventHistory.slice(-3).map(e => e.title).join('|'),
                });
                if (AIProvider.eventCache && AIProvider.eventCache.has(cacheKey)) {
                    const cached = AIProvider.eventCache.get(cacheKey);
                    if (Date.now() - cached.ts < 30 * 60 * 1000) {
                        return cached.event;
                    }
                }

                // 2. 调 AI 生成
                const event = await AIProvider.generateEvent(this.state);

                // 3. 写缓存
                if (AIProvider.eventCache) {
                    AIProvider.eventCache.set(cacheKey, { event, ts: Date.now() });
                }

                return event;
            } catch (e) {
                console.warn('AI 生成失败，回退到 fallback:', e.message);
                this._aiError = e.message;
            }
        }

        // Fallback：使用本地种子事件
        return this.getFallbackEvent();
    },

    // Fallback 事件（AI 不可用时）
    getFallbackEvent() {
        if (typeof EVENTS === 'undefined' || EVENTS.length === 0) {
            return {
                title: '→ 继续推进',
                desc: '<p style="color:#888;">（AI 暂时不可用）</p>',
                choices: [{ text: '继续', effects: { perf: 1 } }],
            };
        }
        return getRandomEvents(1, this.state)[0];
    },

    // 渲染加载状态
    renderLoadingEvent() {
        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = getLocationByRank(this.state.player.rankId);
        document.getElementById('event-title').textContent = '正在生成事件...';
        const useAI = AIProvider.isEnabled() &&
                      this.state.player.turn % (AIProvider.config.interval || 1) === 0;
        document.getElementById('event-desc').innerHTML = useAI ?
            '<p style="color:#d4af37; text-align:center; padding: 40px 0;">🤖 AI 正在为你生成一个独特事件...</p>' :
            '<p style="color:#888; text-align:center; padding: 40px 0;">正在抽取事件...</p>';
        document.getElementById('event-choices').innerHTML = '';
    },

    economicEvent() {
        const p = this.state.player;
        const rules = BRIBE_SYSTEM;
        if (p.rankId < rules.SHKOUQIAN_MIN_RANK || p.turn % rules.SHKOUQIAN_INTERVAL !== 1 ||
            Math.random() >= rules.SHKOUQIAN_CHANCE) return null;

        const options = rules.BUY_PROMOTION.options.filter(o => o.amount <= p.money);
        if (options.length && p.rankId < RANKS.length - 1 && Math.random() < 0.5) {
            return {
                title: '明码标价的前途',
                desc: '一个自称认识所有领导的陌生人递来价目表。最底下有行小字：“落选概不退款。”',
                choices: [
                    {text: '拒绝交易，按期参加考核', effects: {cln:5, perf:2}},
                    ...options.map(o => ({text: o.label, _buyPromotion:o.amount,
                        hint: '成功率 ' + Math.round(o.successRate * 100) + '%，失败可能被举报撤职'})),
                ],
            };
        }
        return {
            title: '没有发票的费用',
            desc: '项目验收结束，承包商问：“除了清单上这些，还有什么费用？”他把记账本合上了。',
            choices: [
                {text: '出示收费公示，按规矩办事', effects:{cln:5, rep:3, perf:2}},
                ...Object.values(rules.AMOUNTS).map(o => ({
                    text: '索取' + o.label + '（' + o.money + '元）',
                    hint: '廉洁 ' + o.cln + '，心虚 +' + o.guilt,
                    _collectBribe:o.money, _collectSource:'承包商',
                })),
            ],
        };
    },

    // 尝试触发特殊事件
    maybeTriggerSpecialEvent() {
        const p = this.state.player;

        // 冬季统计，避开次年晋升考核
        if (p.turn > 0 && (p.turn + 1) % TIME_CFG.dataMagicInterval === 0) {
            const dataKey = `${p.age}-data`;
            if (!this.state.yearEndProcessed[dataKey] && p.rankId >= 3) {
                this.state.yearEndProcessed[dataKey] = true;
                this.triggerSpecialEvent('data_magic');
                return true;
            }
        }

        // 巡视检查（按时间间隔 + 职级）
        for (const trigger of HIDDEN_STATS.inspectionTriggers) {
            if (p.turn > 0 && p.turn % trigger.turnInterval === 2 && p.rankId >= Math.max(5, trigger.minRank)) {
                const risk = getGuiltRiskLevel(p.guilt);
                if (Math.random() < risk.chance) {
                    this.triggerSpecialEvent('inspection', { risk });
                    return true;
                }
            }
        }

        // 推诿扯皮（每 6 回合 + 科级以上）
        if (p.turn % 6 === 3 && p.rankId >= 1 && Math.random() < 0.9) {
            this.triggerSpecialEvent('passing_buck');
            return true;
        }

        // 会场 QTE（每 5 回合 + 副科以上）
        if (p.turn % 5 === 2 && p.rankId >= 3 && Math.random() < 0.9) {
            this.triggerSpecialEvent('meeting_qte');
            return true;
        }

        // 有关部门（每 8 回合 + 副处以上）
        if (p.turn % 8 === 5 && p.rankId >= 4 && Math.random() < 0.8) {
            this.triggerSpecialEvent('related_dept');
            return true;
        }

        // 纪委检查（心虚值 > 50 或 廉洁 < 30，每 6 回合检查一次）
        if (p.turn > 0 && p.turn % 6 === 0 &&
            p.turn - this.state.lastDisciplineTurn > 5) {
            let chance = 0;
            if (p.guilt > 60) chance = 0.5;
            else if (p.guilt > 40) chance = 0.3;
            else if (p.cln < 30) chance = 0.25;
            else if (p.guilt > 25) chance = 0.1;
            if (chance > 0 && Math.random() < chance) {
                this.state.lastDisciplineTurn = p.turn;
                this.triggerSpecialEvent('discipline_commission');
                return true;
            }
        }

        return false;
    },

    // 触发特殊事件
    triggerSpecialEvent(type, extra = {}) {
        this.state.specialEventCount++;
        switch (type) {
            case 'passing_buck':
                SpecialEvents.startPassingBuck(this);
                break;
            case 'discipline_commission':
                SpecialEvents.startDisciplineCommission(this);
                break;
            case 'related_dept':
                SpecialEvents.startRelatedDept(this);
                break;
            case 'meeting_qte':
                SpecialEvents.startMeetingQTE(this);
                break;
            case 'data_magic':
                SpecialEvents.startDataMagic(this);
                break;
            case 'inspection':
                SpecialEvents.startInspection(this, extra.risk);
                break;

        }
    },

    // 渲染事件
    renderEvent(event) {
        this.currentEvent = event;
        document.getElementById('save-btn').disabled = false;
        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = event.location || getLocationByRank(this.state.player.rankId);
        document.getElementById('event-title').textContent = event.title;
        document.getElementById('event-desc').innerHTML = event.desc;

        const choicesDiv = document.getElementById('event-choices');
        choicesDiv.innerHTML = '';

        event.choices.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerHTML = `
                <div>${String.fromCharCode(65 + idx)}. ${choice.text}</div>
                ${choice.hint ? `<div class="choice-hint">💡 ${choice.hint}</div>` : ''}
            `;
            btn.addEventListener('click', () => {
                if (choice.preview) return this.fetchAndRenderEvent();
                this.handleChoice(event, choice);
            });
            choicesDiv.appendChild(btn);
        });
    },

    // 买官成功结果
    renderBuyPromotionSuccess() {
        const p = this.state.player;
        document.getElementById('event-title').textContent = '🎉 跑官成功';
        document.getElementById('event-desc').innerHTML =
            '<div style="text-align:center; padding: 30px 0;">' +
            '<div style="font-size: 60px;">🎉</div>' +
            '<p style="margin-top: 20px; color: #7ed321; font-size: 18px;">恭喜！你已晋升为 <b>' + RANKS[p.rankId].name + '</b></p>' +
            '<p style="margin-top: 10px; color: #888;">背后那位"伯乐"给你腾了个位置</p>' +
            '<p style="margin-top: 20px; color: #d4af37;">⚠️ 心虚值大幅上升，廉洁度下降</p>' +
            '</div>';
        document.getElementById('event-choices').innerHTML =
            '<button class="choice-btn" id="buy-ok"><div>接收新职务</div></button>';
        document.getElementById('buy-ok').addEventListener('click', () => {
            this.renderStats();
            this.renderPlayerInfo();
            this.renderContacts();
            this.renderPromotion();
            setTimeout(() => this.nextTurn(), 500);
        });
    },

    // 买官失败结果
    renderBuyPromotionFailure(result) {
        document.getElementById('event-title').textContent = '💥 跑官失败';
        document.getElementById('event-desc').innerHTML =
            '<div style="text-align:center; padding: 30px 0;">' +
            '<div style="font-size: 60px;">💥</div>' +
            '<p style="margin-top: 20px; color: #ff6b6b; font-size: 18px;">' + (result.reason || '失败') + '</p>' +
            '<p style="margin-top: 20px; color: #888;">钱花了，没办成事</p>' +
            '</div>';
        document.getElementById('event-choices').innerHTML =
            '<button class="choice-btn" id="buy-fail"><div>继续</div></button>';
        document.getElementById('buy-fail').addEventListener('click', () => {
            this.renderStats();
            this.renderPlayerInfo();
            this.renderContacts();
            this.renderPromotion();
            setTimeout(() => this.nextTurn(), 500);
        });
    },

    // 处理玩家选择
    async handleChoice(event, choice) {
        // 记录剧情标记
        this.detectStoryFlags(event, choice);
        if (this.state.ending) return;

        if (choice._buyPromotion || choice._collectBribe) {
            this.state.corruptionCount++;
            this.state.lastCleanTurn = this.state.player.turn;
        }

        // 处理特殊动作：跑官买官
        if (choice._buyPromotion) {
            const result = this.buyPromotion(choice._buyPromotion);
            if (this.state.ending) return;
            if (result.success) {
                this.renderBuyPromotionSuccess();
            } else {
                this.renderBuyPromotionFailure(result);
            }
            return;
        }

        // 处理特殊动作：收集贿赂
        if (choice._collectBribe) {
            const source = choice._collectSource || '对方';
            this.collectBribe(choice._collectBribe, source);
        }

        // 记录事件到历史
        this.state.eventHistory.push({
            title: event.title,
            chosenText: choice.text,
            effects: choice.effects,
            turn: this.state.player.turn,
            isAI: event.isAI || false,
        });
        if (this.state.eventHistory.length > 20) {
            this.state.eventHistory.shift();
        }

        // 应用效果
        if (choice.effects) {
            for (const [key, val] of Object.entries(choice.effects)) {
                if (key in this.state.player) {
                    this.state.player[key] += val;
                }
            }
            // 计数
            if ((choice.effects.cln || 0) < -3) {
                this.state.corruptionCount++;
            }
            if ((choice.effects.cln || 0) > 3 && (choice.effects.perf || 0) > 0) {
                this.state.goodDeedCount++;
            }
            if ((choice.effects.guilt || 0) > 0) {
                this.state.recentEvents.justCorrupted = true;
            }
        }

        // 处理 NPC 好感度变化（核心 6 NPC + 贵人）
        if (choice._npcFavor !== undefined && choice._npcId) {
            const p = this.state.player;
            if (typeof p._npcFavor === 'undefined') p._npcFavor = {};
            const npcs = this.getNpcPoolForRank(p.rankId);
            const npc = npcs.find(n => n.id === choice._npcId);
            if (npc) {
                p._npcFavor[choice._npcId] = Math.max(0, Math.min(100, (p._npcFavor[choice._npcId] ?? npc.baseFavor) + choice._npcFavor));
                this.log(`🤝 ${npc.name} 好感度: ${p._npcFavor[choice._npcId]}/100`);
            }
            this.renderContacts();
        }
        // 兼容旧贵人系统
        if (choice._mentorFavor !== undefined && choice._mentorId) {
            const mentor = this.state.mentors.find(m => m.id === choice._mentorId);
            if (mentor) {
                mentor.favor = Math.max(0, Math.min(100, mentor.favor + choice._mentorFavor));
                this.log(`🤝 ${mentor.name} 好感度: ${mentor.favor}`);
            }
            this.renderContacts();
        }

        // 限制数值范围
        this.clampStats();

        // 添加日志
        const aiTag = event.isAI ? ' 🤖' : '';
        this.log(`📌${aiTag} ${event.title} → ${choice.text.substring(0, 30)}${choice.text.length > 30 ? '...' : ''}`);

        // 渲染效果
        this.renderStats();
        this.renderPlayerInfo();
        this.renderAlert();

        // 检查结局
        if (this.checkEnding()) return;

        // 晋升检查移到 nextTurn 里（每 2 年自动触发，不依赖玩家点选项）

        // 进入下一回合
        setTimeout(() => this.nextTurn(), 300);
    },

    // 检测剧情标记
    detectStoryFlags(event, choice) {
        const p = this.state.player;
        const oldRank = this.state._lastRenderedRank || 0;
        this.state._lastRenderedRank = p.rankId;

        // 刚晋升
        if (p.rankId > oldRank) {
            this.state.recentEvents.justPromoted = true;
            this.state._promotionFlagTurn = this.state.player.turn;
        } else if (this.state._promotionFlagTurn && this.state.player.turn - this.state._promotionFlagTurn > 2) {
            this.state.recentEvents.justPromoted = false;
        }

        // 降职！
        if (p.rankId < oldRank) {
            this.state.recentEvents.justDemoted = true;
            this.log(`📉 降职处分：${RANKS[oldRank].name} → ${RANKS[p.rankId].name}`);
        }

        // 即将退休
        if (p.age >= 55) {
            this.state.recentEvents.aboutToRetire = true;
        }

        // 心虚值高
        if (p.guilt > 50) {
            this.state.recentEvents.guiltHigh = true;
        }

        // 检测贪腐行为 → 累计打点
        if (!choice._collectBribe && !choice._buyPromotion && this.isBribeAction(choice)) {
            const amount = this.estimateBribeAmount(choice);
            p.guilt = Math.min(100, p.guilt + Math.max(3, amount / 5000));
            this.state.totalBribes += amount;
            this.state.lastCleanTurn = p.turn;
            this.log('打点行为增加了心虚值');
        }

        // 检测雷区选项（贪腐类），累积处分
        this.checkDangerousChoice(event, choice);

        // 被批评
        if ((choice.effects?.perf || 0) < -5) {
            this.state.recentEvents.firedInLastThree = true;
        } else if (this.state.player.turn % 3 === 0) {
            this.state.recentEvents.firedInLastThree = false;
        }
    },

    // 判断选项是否是打点行为
    isBribeAction(choice) {
        const text = choice.text || '';
        return /送|塞|红包|请客|赴宴|带齐礼物|压岁钱|微信红包|塞烟|表达敬意/.test(text) ||
               /协调费|暗示|答应.*亲戚|爽快答应/.test(text);
    },

    // 判断是否是清廉行为
    isHonestAction(choice) {
        const text = choice.text || '';
        return /拒绝|走正规|按规矩|如实|坚持原则|不收|婉拒.*提拔|装傻|实事求是/.test(text);
    },

    // 估算打点金额
    estimateBribeAmount(choice) {
        const text = choice.text || '';
        if (/塞烟|压岁钱|微信红包|水果/.test(text)) return 1000;
        if (/请客|吃饭/.test(text)) return 3000;
        if (/茅台|茶叶|好酒/.test(text)) return 5000;
        if (/带齐礼物|红包|爽快答应/.test(text)) return 8000;
        return 3000;
    },

    // 打点：花 money 提升好感度
    bribe(target, amount) {
        // target: 'mentor' / 'contact' / 'leader' / 'all' / 名字
        // amount: 元
        const p = this.state.player;
        if (p.money < amount) {
            this.setAIStatus('error', `💰 余额不足（需要 ${amount} 元）`);
            return false;
        }
        p.money -= amount;

        // 心虚值 + 每 5 千 +1
        const guiltGain = amount / 5000;
        p.guilt = Math.min(100, p.guilt + guiltGain);

        // 累计打点
        this.state.totalBribes += amount;

        // 给所有贵人/联系人加好感度
        const favorGain = Math.min(20, Math.floor(amount / 1000 * MONEY.bribeFavorPerK));
        if (this.state.mentors.length > 0) {
            this.state.mentors.forEach(m => m.favor = Math.min(100, m.favor + favorGain));
        }
        p._npcFavor ??= {};
        for (const npc of this.getNpcPoolForRank(p.rankId)) {
            const current = p._npcFavor[npc.id] ?? npc.baseFavor;
            p._npcFavor[npc.id] = Math.min(100, current + Math.floor(favorGain / 3));
        }

        // 短期人脉+
        p.rel = Math.min(100, p.rel + Math.floor(amount / 2000));

        this.log(`💰 打点 ${amount} 元 → 所有贵人好感 +${favorGain}，人脉 +${Math.floor(amount / 2000)}，心虚 +${guiltGain.toFixed(1)}`);
        this.renderStats();
        this.renderContacts();
        return true;
    },

    // 索贿：向下级/商人要钱
    collectBribe(amount, source) {
        const p = this.state.player;
        const config = BRIBE_SYSTEM.AMOUNTS;

        // 根据金额选配置
        let cfg;
        if (amount <= 3000) cfg = config.small;
        else if (amount <= 10000) cfg = config.medium;
        else if (amount <= 30000) cfg = config.large;
        else cfg = config.huge;

        p.money += amount;
        p.guilt = Math.min(100, p.guilt + cfg.guilt);
        p.cln = Math.max(0, p.cln + cfg.cln);
        this.state.totalBribes = (this.state.totalBribes || 0) + amount;
        this.log(`💰 收受 ${source} 贿赂 ${amount} 元 → 心虚+${cfg.guilt}，廉洁${cfg.cln}`);
        this.renderStats();
    },

    // 跑官买官
    buyPromotion(amount) {
        const p = this.state.player;

        // 找对应配置
        const opts = BRIBE_SYSTEM.BUY_PROMOTION.options;
        const opt = opts.find(o => o.amount === amount);
        if (!opt || p.rankId >= RANKS.length - 1) return {success:false, reason:'暂无可晋升职位'};

        if (p.money < amount) {
            this.log(`❌ 跑官失败：余额不足（需要 ${amount} 元）`);
            return { success: false, reason: '余额不足' };
        }

        p.money -= amount;
        this.state.totalBribes = (this.state.totalBribes || 0) + amount;
        this.log(`💸 跑官：花 ${amount} 元打点上级...`);

        // 掷骰子
        const success = Math.random() < opt.successRate;

        if (success) {
            // 成功：跳过考核晋升
            const oldRank = RANKS[p.rankId].name;
            p.rankId++;
            this.activateNpcPoolForRank(p.rankId);
            const newRank = RANKS[p.rankId].name;
            p.guilt = Math.min(100, p.guilt + 20);
            p.cln = Math.max(0, p.cln - 10);
            this.log(`🎉 跑官成功：${oldRank} → ${newRank}（心虚+20，廉洁-10）`);
            this.state.recentEvents.justPromoted = true;
            this.state._promotionFlagTurn = p.turn;
            return { success: true };
        } else {
            // 失败
            const reported = Math.random() < BRIBE_SYSTEM.BUY_PROMOTION.reportedChance;
            if (reported) {
                this.log('💥 跑官失败被举报！纪委介入！');
                this.recordDisciplinary('INSPECTION_CAUGHT_SEVERE', '跑官买官被查处');
                p.guilt = Math.min(100, p.guilt + 30);
                return { success: false, reason: '被举报查处' };
            } else {
                this.log('😮 跑官失败但没被发现，但钱已花。');
                p.guilt = Math.min(100, p.guilt + 10);
                return { success: false, reason: '没被发现但钱没了' };
            }
        }
    },

    // 花钱化解纪委
    bribeDiscipline() {
        const p = this.state.player;
        const cfg = DISCIPLINE_COMMISSION.BRIBE_OUT;
        if (p.money < cfg.cost) {
            this.log('❌ 钱不够化解纪委');
            return { success: false, reason: '余额不足' };
        }

        p.money -= cfg.cost;
        this.log(`💸 花 ${cfg.cost} 元找关系，希望压下去...`);

        // 成功率 = 基础 + 降低系数（钱多不多都 50%）
        const success = Math.random() < cfg.successBase;

        if (success) {
            this.log('😌 关系起作用了，纪委调查不了了之。');
            p.guilt = Math.min(100, p.guilt + 15);  // 心里更虚
            return { success: true };
        } else {
            this.log('💥 关系没压住，反而被揭发！');
            this.recordDisciplinary('INSPECTION_CAUGHT_SEVERE', '行贿纪委被查处');
            p.guilt = Math.min(100, p.guilt + 25);
            return { success: false, reason: '行贿被查' };
        }
    },

    // 心虚值下降：主动坦白
    confessGuilt() {
        const p = this.state.player;
        if (p.guilt === 0) return 0;
        const reduced = Math.floor(p.guilt * 0.5);
        p.guilt -= reduced;
        this.log(`✅ 主动坦白，心虚值 -${reduced}`);
        return reduced;
    },

    // 心虚值下降：退赃（用 money）
    returnBribes(amount) {
        const p = this.state.player;
        if (p.money < amount) return 0;
        const reduced = Math.floor(amount / 1000);
        p.money -= amount;
        p.guilt = Math.max(0, p.guilt - reduced);
        this.state.totalBribes = Math.max(0, this.state.totalBribes - amount);
        this.log(`💸 退赃 ${amount} 元，心虚值 -${reduced}`);
        return reduced;
    },

    // 心虚值下降：慈善捐款
    donate(amount) {
        const p = this.state.player;
        if (p.money < amount) return 0;
        const reduced = Math.floor(amount / 2000);
        p.money -= amount;
        p.guilt = Math.max(0, p.guilt - reduced);
        this.log(`💝 捐款 ${amount} 元，心虚值 -${reduced}`);
        return reduced;
    },

    // 心虚值自然衰减（每年调用）
    naturalGuiltDecay() {
        const p = this.state.player;
        const baseDecay = 2;  // 基础 -2
        let decay = baseDecay;
        // 长期清廉（最近 10 回合没贪腐）：额外 -1
        if (p.turn - this.state.lastCleanTurn > 8) {
            decay += 1;
        }
        p.guilt = Math.max(0, p.guilt - decay);
        this.log(`📅 心虚值自然衰减 -${decay}`);
        return decay;
    },

    // 检测雷区选项（贪腐类），累积处分
    checkDangerousChoice(event, choice) {
        const eff = choice.effects || {};
        const p = this.state.player;

        // 收红包 / 暗示合作 / 协调费 / cln 大幅下降
        const corruptPattern = /红包|收下|暗示|合作|协调费|塞烟|表示心意/;
        const isCorrupt = corruptPattern.test(choice.text || '') ||
                           (eff.cln && eff.cln <= -5) ||
                           (eff.guilt && eff.guilt >= 5);

        if (isCorrupt) {
            // 贪腐选项 + 廉洁已经低 → 严重处分
            if (p.cln < 30 && eff.cln && eff.cln < -3) {
                this.recordDisciplinary('INSPECTION_CAUGHT', '贪腐行为被同事发现，记大过');
            } else if (eff.cln && eff.cln <= -8) {
                this.recordDisciplinary('RED_ENVELOPE_CAUGHT', '你的选择被同事看在眼里');
            }
        }
    },

    // 记录处分
    recordDisciplinary(triggerKey, customMsg) {
        if (typeof DISCIPLINARY === 'undefined') return;
        const trigger = DISCIPLINARY.TRIGGERS[triggerKey];
        if (!trigger) return;

        const msg = customMsg || trigger.msg;
        this.state.disciplinaryHistory.push({
            type: trigger.type,
            msg: msg,
            turn: this.state.player.turn,
        });

        // 累计计数
        if (trigger.type === 'warning') this.state.warningCount++;
        if (trigger.type === 'reprimand') this.state.reprimandCount++;

        // 升级处分
        let newLevel = 0;
        if (trigger.type === 'warning') {
            newLevel = this.state.warningCount >= DISCIPLINARY.THRESHOLDS.WARN_TO_REPRIMAND ? 2 : 1;
        } else if (trigger.type === 'reprimand') {
            newLevel = 2;
        } else if (trigger.type === 'serious') {
            newLevel = this.state.reprimandCount >= DISCIPLINARY.THRESHOLDS.REPRIMAND_TO_SERIOUS ? 4 : 3;
        } else if (trigger.type === 'dismiss') {
            newLevel = 4;
        }

        if (newLevel > this.state.disciplinaryLevel) {
            this.state.disciplinaryLevel = newLevel;
            this.log(`📋 处分升级：${DISCIPLINARY.LEVELS[newLevel].name}`);

            // 严重处分 → 触发降职或中途结局
            if (newLevel === 3) {
                this.demote();
            } else if (newLevel === 4) {
                this.triggerMidwayEnding('dismissed');
            }
        } else {
            this.log(`📋 ${msg}`);
        }
    },

    // 降职
    demote() {
        const p = this.state.player;
        if (p.rankId > 0) {
            const oldName = RANKS[p.rankId].name;
            p.rankId--;
            p.sen = 0;  // 资历清零
            this.state.recentEvents.justDemoted = true;
            this.log(`📉 降一级：${oldName} → ${RANKS[p.rankId].name}，资历清零`);
            this.activateNpcPoolForRank(p.rankId);
        }
    },

    // 中途结局（被处分直接出局）
    triggerMidwayEnding(type) {
        const messages = {
            dismissed: '你因严重违纪被撤职处分。组织决定：留党察看一年，撤销一切职务。',
        };
        this.state.ending = type;
        SpecialEvents.hideModal();
        // 找对应的结局文案
        let flavor = '仕途到此为止。';
        if (typeof ENDING !== 'undefined' && typeof ENDING_TEXTS !== 'undefined') {
            for (const [key, val] of Object.entries(ENDING)) {
                if (val === type) {
                    flavor = ENDING_TEXTS[key]?.flavor || flavor;
                    break;
                }
            }
        }

        document.getElementById('ending-title').textContent = '撤职处分';
        document.getElementById('ending-subtitle').textContent = '因严重违纪被组织处理';
        document.getElementById('ending-summary').innerHTML = `<p>${messages[type] || '你被组织处分了'}</p>`;
        document.getElementById('ending-stats').innerHTML = `处分：${DISCIPLINARY.LEVELS[this.state.disciplinaryLevel].name}（共 ${this.state.disciplinaryHistory.length} 次记录）`;
        document.getElementById('ending-flavor').innerHTML = flavor.replace(/\n/g, '<br>');
        this.showScreen('ending-screen');
    },

    // 限制属性范围
    clampStats() {
        const max = this.state.diffConfig.statMax;
        for (const key of ['perf', 'rel', 'rep', 'cln']) {
            this.state.player[key] = Math.max(0, Math.min(max, this.state.player[key]));
        }
        // 隐藏数值
        this.state.player.sen = Math.max(0, this.state.player.sen);
        this.state.player.guilt = Math.max(0, Math.min(HIDDEN_STATS.guiltMax, this.state.player.guilt));
        this.state.player.favor = Math.max(0, Math.min(HIDDEN_STATS.favorMax, this.state.player.favor));
    },

    // 检查结局
    checkEnding() {
        const p = this.state.player;

        // 双规结局：廉洁归零 + 高职级
        if (p.cln <= 5 && p.rankId >= 6) {
            this.endGame(ENDING.GRAND_CORRUPTION);
            return true;
        }
        // 落马结局：廉洁低
        if (p.cln <= 10 && p.rankId >= 3) {
            this.endGame(ENDING.FALLEN);
            return true;
        }
        // 因公殉职：低健康度 + 高强度（年龄+口碑综合）
        if (p.age >= 50 && p.rep <= 8 && Math.random() < 0.05) {
            this.endGame(ENDING.ACCIDENT_DEATH);
            return true;
        }
        // 退休结局
        if (p.age >= TIME_CFG.retireAge) {
            this.handleRetirement();
            return true;
        }
        // 隐藏结局
        if (p.rankId === RANKS.length - 1 && Object.entries(this.promotionRequirements(SECRET_RANK))
            .every(([key, required]) => p[key] >= required)) {
            this.endGame(ENDING.SECRET_UNIVERSE);
            return true;
        }
        return false;
    },

    // 退休判定
    handleRetirement() {
        const p = this.state.player;

        if (p.cln >= 70 && p.rep >= 50 && this.state.goodDeedCount > 5) {
            // 平安着陆
            if (p.rankId >= 10) {
                this.endGame(ENDING.RETIRED_PEACEFUL);
            } else if (p.rankId >= 3) {
                // 中层有功劳，但职位一般
                this.endGame(ENDING.RETIRED_PEACEFUL);
            } else {
                this.endGame(ENDING.MEDIOCRE);
            }
        } else if (p.cln >= 50) {
            // 勉强退休
            this.endGame(ENDING.MEDIOCRE);
        } else if (p.cln < 30) {
            // 退休前被查
            this.endGame(ENDING.GRAND_CORRUPTION);
        } else {
            this.endGame(ENDING.MEDIOCRE);
        }
    },

    // 检查晋升
    // 晋升窗口：资历满时触发
    async checkPromotion() {
        const p = this.state.player;
        const currentRank = RANKS[p.rankId];
        const nextRank = RANKS[p.rankId + 1];

        if (!nextRank) {
            if (p.perf >= SECRET_RANK.minPerf && p.rel >= SECRET_RANK.minRel &&
                p.rep >= SECRET_RANK.minRep && p.cln >= SECRET_RANK.minCln &&
                p.sen >= SECRET_RANK.minSen) {
                this.endGame(ENDING.SECRET_UNIVERSE);
            } else {
                this.endGame(ENDING.CLIMB_TOP);
            }
            return;
        }

        const missing = Object.entries(this.promotionRequirements(nextRank))
            .filter(([key, need]) => p[key] < need)
            .map(([key, need]) => STAT_NAMES[key] + '差' + (need - p[key]));
        if (missing.length) {
            this.log('本年未晋升：' + missing.join('、'));
            this.state.pendingPromotion = false;
            return;
        }

        // 资历满 → 开晋升窗口
        this.log('🏛 晋升窗口开启！组织找你谈话');
        this.state.pendingPromotion = true;

        const useAI = AIProvider.isEnabled();
        let decision = null;
        if (useAI) {
            try {
                decision = await AIProvider.generatePromotion(this.state);
            } catch (e) {
                decision = null;
            }
        }

        if (decision?.promote === false) {
            this.renderPromotionRejection(decision);
        } else {
            this.renderPromotionWindow(currentRank, nextRank, decision);
        }
        return true;
    },

    // 渲染晋升窗口
    renderPromotionWindow(currentRank, nextRank, decision) {
        const p = this.state.player;
        const reason = (decision && decision.reason) || '组织上经过综合考虑，认为你已具备晋升条件。';
        const leader = (decision && decision.leaderStatement) || '希望你到新岗位后继续努力。';

        const html = '<div class="pw-container">' +
            '<div class="pw-header"><div class="pw-icon">🏛</div><div class="pw-title">晋升谈话</div></div>' +
            '<div class="pw-scene">' + reason + '</div>' +
            '<div class="pw-leader">"' + leader + '"</div>' +
            '<div class="pw-target">目标：' + currentRank.name + ' → <b>' + nextRank.name + '</b></div>' +
            '</div>';

        const choices = [
            { text: '【接受】感谢组织培养，立即到任', action: 'accept' },
            { text: '【谈条件】希望解决正处级待遇', action: 'negotiate' },
            { text: '【婉拒】觉得资历尚浅，再磨练几年', action: 'decline' },
        ];

        document.getElementById('event-title').textContent = '晋升谈话：' + nextRank.name;
        document.getElementById('event-desc').innerHTML = html;
        const choicesDiv = document.getElementById('event-choices');
        choicesDiv.innerHTML = '';

        choices.forEach((c, i) => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerHTML = '<div>' + String.fromCharCode(65 + i) + '. ' + c.text + '</div>';
            btn.addEventListener('click', () => this.handlePromotionChoice(c, currentRank, nextRank));
            choicesDiv.appendChild(btn);
        });
    },

    // 处理晋升选择
    handlePromotionChoice(choice, currentRank, nextRank) {
        const p = this.state.player;
        this.state.pendingPromotion = false;

        if (choice.action === 'accept') {
            this.log('✅ 接受晋升，' + currentRank.name + ' → ' + nextRank.name);
            p.rankId = RANKS.indexOf(nextRank);
            p.guilt = Math.max(0, p.guilt - 3);
            this.activateNpcPoolForRank(p.rankId);
            this.renderStats();
            this.renderPlayerInfo();
            this.renderPromotion();
            setTimeout(() => this.showNewPostEvent(nextRank, null), 500);
        } else if (choice.action === 'negotiate') {
            const success = Math.random() < 0.5;
            if (success) {
                this.log('🎉 谈条件成功！组织上还解决了职级待遇');
                p.rankId = RANKS.indexOf(nextRank);
                p.rel = Math.min(100, p.rel + 8);
                this.activateNpcPoolForRank(p.rankId);
                this.renderStats();
                this.renderPlayerInfo();
                this.renderPromotion();
                this._showPromotionResult('✅ 谈条件成功', '组织上不仅提拔你，还额外解决了正处级待遇和家属随调问题。领导对你刮目相看。', true);
            } else {
                this.log('💥 谈崩了！领导觉得你' + '太' + '不像话');
                p.rel = Math.max(0, p.rel - 15);
                p.sen = 0;
                this._showPromotionResult('💥 谈崩了', '领导觉得你' + '太' + '不像话' + '，不给你升了，资历也清零了。\n\n下次有机会再说吧。', false);
            }
        } else {
            this.log('⏸ 婉拒了这次晋升');
            p.sen = 0;
            this._showPromotionResult('⏸ 婉拒晋升', '你觉得自己资历尚浅，再磨练几年。\n\n资历已清零，1 年后才能再开窗。', false);
        }
    },

    // 显示晋升结果
    _showPromotionResult(title, msg, success) {
        const p = this.state.player;
        const html = '<div class="ending-box-inner">' +
            '<h2>' + title + '</h2>' +
            '<p style="margin: 20px 0; color: #ccc; line-height: 1.8; white-space: pre-wrap;">' + msg + '</p>' +
            '<p style="margin-top:15px; color: #d4af37;">当前职级：' + RANKS[p.rankId].name + '</p>' +
            '<button class="primary-btn" id="pw-continue">继续仕途</button>' +
            '</div>';

        const eventDesc = document.getElementById('event-desc');
        const eventTitle = document.getElementById('event-title');
        const eventChoices = document.getElementById('event-choices');
        if (eventDesc) eventDesc.innerHTML = html;
        if (eventTitle) eventTitle.textContent = title;
        if (eventChoices) eventChoices.innerHTML = '';

        const btn = document.getElementById('pw-continue');
        if (btn) {
            btn.addEventListener('click', () => {
                this.renderStats();
                this.renderPlayerInfo();
                this.renderPromotion();
                this.nextTurn();
            });
        }
    },

    // 渲染晋升 loading
    renderPromotionLoading() {
        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = getLocationByRank(this.state.player.rankId);
        document.getElementById('event-title').textContent = '组织考核中...';
        document.getElementById('event-desc').innerHTML =
            '<p style="color:#d4af37; text-align:center; padding: 40px 0;">🏛 AI 正在模拟组织部的综合评估...</p>';
        document.getElementById('event-choices').innerHTML = '';
        this.renderStats();
        this.renderPlayerInfo();
    },

    // 渲染晋升场景（AI 同意）
    renderPromotionScene(decision) {
        const p = this.state.player;
        const newRankId = Math.min(decision.newRankId || (p.rankId + 1), RANKS.length - 1);
        const newRank = RANKS[newRankId];
        const oldRank = RANKS[p.rankId];

        // 直接晋升（在玩家选择后）
        // 先展示场景，玩家选择后再晋升
        const choices = decision.options.map((opt, i) => ({
            text: opt.text,
            effects: opt.effects,
            action: opt.action || (i === 0 ? 'accept' : i === 1 ? 'negotiate' : 'decline'),
            newRankId: newRankId,
        }));

        const html = `<div class="promotion-scene">
            <div class="promotion-leader">
                <div class="leader-portrait">🏛</div>
                <div class="leader-speech">${decision.leaderStatement || '组织上经过综合考虑...'}</div>
            </div>
            <div class="promotion-scene-desc">
                ${decision.reason || ''}
            </div>
            <div class="promotion-target">
                <div class="promotion-arrow">
                    <span class="rank-from">${oldRank.name}</span>
                    <span class="arrow">→</span>
                    <span class="rank-to">${newRank.name}</span>
                </div>
            </div>
        </div>`;

        // 复用普通事件渲染
        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = '组织部';
        document.getElementById('event-title').textContent = '🎉 晋升谈话：' + newRank.name;
        document.getElementById('event-desc').innerHTML = html;
        const choicesDiv = document.getElementById('event-choices');
        choicesDiv.innerHTML = '';

        choices.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerHTML = '<div>' + String.fromCharCode(65 + idx) + '. ' + choice.text + '</div>';
            btn.addEventListener('click', () => {
                // 应用效果
                if (choice.effects) {
                    for (const [k, v] of Object.entries(choice.effects)) {
                        if (k in p) p[k] += v;
                    }
                }
                p.rankId = choice.newRankId;
                this.clampStats();
                this.log('🎉 晋升成功：' + oldRank.name + ' → ' + newRank.name + '！');
                this.state.recentEvents.justPromoted = true;
                this.state._promotionFlagTurn = p.turn;
                // 显示履新场景
                this.showNewPostEvent(newRank, choice);
            });
            choicesDiv.appendChild(btn);
        });

        this.renderStats();
        this.renderPlayerInfo();
        this.renderPromotion();
    },

    // 渲染晋升拒绝场景
    renderPromotionRejection(decision) {
        this.log('⚠ 晋升考核未通过：' + (decision.reason || '继续努力'));
        this.state.pendingPromotion = false;

        const html = `<div class="promotion-rejection">
            <div class="rejection-icon">📋</div>
            <div class="rejection-text">
                <h3>暂缓提拔</h3>
                <p>${decision.reason || '组织上认为还需要再考察一段时间。'}</p>
                ${decision.leaderStatement ? '<p class="leader-quote">"' + decision.leaderStatement + '"</p>' : ''}
            </div>
        </div>`;

        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = '组织部';
        document.getElementById('event-title').textContent = '📋 晋升考核未通过';
        document.getElementById('event-desc').innerHTML = html;
        document.getElementById('event-choices').innerHTML =
            '<button class="choice-btn" id="promotion-continue"><div>A. 继续努力</div></button>';

        document.getElementById('promotion-continue').addEventListener('click', () => {
            this.renderStats();
            this.renderPlayerInfo();
            this.renderPromotion();
            setTimeout(() => this.nextTurn(), 300);
        });
    },

    // 履新场景（晋升后第一回合）
    showNewPostEvent(newRank, choice) {
        const html = `<div class="new-post">
            <div class="new-post-icon">🎉</div>
            <h2>履新第一天</h2>
            <p>你正式上任 <b>${newRank.name}</b>。</p>
            <p>${newRank.desc}</p>
            <p style="color:#d4af37; font-style:italic; margin-top: 15px;">前任秘书端着茶杯过来："领导，您的第一件事是？"</p>
        </div>`;

        document.getElementById('event-time').textContent = this.formatTime();
        document.getElementById('event-location').textContent = newRank.name + '办公室';
        document.getElementById('event-title').textContent = '🎉 履新：' + newRank.name;
        document.getElementById('event-desc').innerHTML = html;
        document.getElementById('event-choices').innerHTML = '';

        const newPostChoices = [
            { text: '【务实】先看文件，了解分管工作', effects: { perf: 5, rep: 3, rel: 1 } },
            { text: '【拉关系】请办公室同事吃顿饭', effects: { rel: 8, cln: -2 } },
            { text: '【表态】在班子会上发言表忠心', effects: { perf: 3, guilt: 4 } },
        ];

        newPostChoices.forEach((c, i) => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerHTML = '<div>' + String.fromCharCode(65 + i) + '. ' + c.text + '</div>';
            btn.addEventListener('click', () => {
                if (c.effects) {
                    for (const [k, v] of Object.entries(c.effects)) {
                        if (k in this.state.player) this.state.player[k] += v;
                    }
                }
                this.clampStats();
                this.renderStats();
                this.renderPlayerInfo();
                this.renderPromotion();
                setTimeout(() => this.nextTurn(), 300);
            });
            document.getElementById('event-choices').appendChild(btn);
        });
    },

    // 晋升
    async promote() {
        const p = this.state.player;
        const oldRank = RANKS[p.rankId];
        const newRank = RANKS[p.rankId + 1] || SECRET_RANK;

        p.rankId++;
        this.log(`🎉 晋升成功：${oldRank.name} → ${newRank.name}！`);
        this.state.pendingPromotion = false;

        // 显示晋升庆祝事件
        const celebrateEvent = {
            title: '晋升通知',
            desc: `恭喜！您已晋升为 <b>${newRank.name}</b>。<br><br><span class="quote">${newRank.desc}</span><br><br>愿您不忘初心，继续前进。`,
            choices: [
                { text: '感谢组织培养，继续努力', effects: { cln: 2, rel: 2 } },
                { text: '勤勉工作，不负重托', effects: { perf: 3, rep: 2 } },
                { text: '请同事们吃一顿庆祝', effects: { rel: 5, cln: -1 } },
            ]
        };

        this.renderStats();
        this.renderPlayerInfo();
        this.renderPromotion();
        this.renderEvent(celebrateEvent);
    },

    // 结束游戏
    endGame(endingKey) {
        this.state.ending = endingKey;
        const ending = ENDING_TEXTS[endingKey];

        document.getElementById('ending-title').textContent = ending.title;
        document.getElementById('ending-subtitle').textContent = ending.subtitle;
        document.getElementById('ending-summary').innerHTML = this.buildEndingSummary();
        document.getElementById('ending-stats').innerHTML = this.buildEndingStats();
        document.getElementById('ending-flavor').innerHTML = ending.flavor.replace(/\n/g, '<br>');

        this.showScreen('ending-screen');
    },

    buildEndingSummary() {
        const p = this.state.player;
        const rank = RANKS[p.rankId];
        return `
            <p><b>${p.name}</b>，${this.state.difficulty === 'hard' ? '艰难地' : ''}走完了${p.age - TIME_CFG.startAge}年的仕途生涯。</p>
            <p>最终职级：<b>${rank.name}</b></p>
            <p>${rank.desc}</p>
            <p style="margin-top:15px; color:#d4af37;"><i>${this.getFinalQuote()}</i></p>
        `;
    },

    buildEndingStats() {
        const p = this.state.player;
        return `
            政绩：${p.perf} ｜ 人脉：${p.rel} ｜ 口碑：${p.rep}<br>
            廉洁：${p.cln} ｜ 资历：${p.sen}<br>
            <span style="font-size:13px; color:#888;">累计善行：${this.state.goodDeedCount} ｜ 累计失足：${this.state.corruptionCount}</span>
        `;
    },

    getFinalQuote() {
        const p = this.state.player;
        const e = this.state.ending;
        if (e === ENDING.CLIMB_TOP) return '"一览众山小"';
        if (e === ENDING.GRAND_CORRUPTION) return '"机关算尽太聪明，反误了卿卿性命"';
        if (e === ENDING.RETIRED_PEACEFUL) return '"行到水穷处，坐看云起时"';
        if (e === ENDING.MEDIOCRE) return '"采菊东篱下，悠然见南山"';
        if (e === ENDING.RESIGNED) return '"仰天大笑出门去"';
        if (e === ENDING.SECRET_UNIVERSE) return '"欲与天公试比高"';
        if (e === ENDING.ACCIDENT_DEATH) return '"出师未捷身先死"';
        if (e === ENDING.DISCIPLINED) return '"曾经沧海难为水"';
        if (e === ENDING.FALLEN) return '"一失足成千古恨"';
        return '';
    },

    // 渲染属性
    renderStats() {
        const p = this.state.player;
        const stats = ['perf', 'rel', 'rep', 'cln', 'sen'];
        const max = this.state.diffConfig.statMax;
        const senTarget = this.promotionRequirements(RANKS[p.rankId+1] || SECRET_RANK).sen;
        stats.forEach(s => {
            document.getElementById(`stat-${s}`).textContent = p[s];
            document.getElementById(`bar-${s}`).style.width = `${Math.min(100, p[s] / (s === "sen" ? senTarget : max) * 100)}%`;
        });
        // 更新资产显示
        const moneyEl = document.getElementById('stat-money');
        if (moneyEl) moneyEl.textContent = (p.money || 0).toLocaleString();
        const guiltEl = document.getElementById('stat-guilt');
        if (guiltEl) guiltEl.textContent = Math.round(p.guilt || 0);
        this.renderAlert();
    },

    renderAlert() {
        const p = this.state.player;
        const alerts = [];
        if (p.cln < 30) alerts.push('廉洁指标过低，注意风险！');
        if (p.rep < 20) alerts.push('群众口碑崩盘，可能被举报');
        if (p.sen > 80) alerts.push('资历深厚，晋升机会即将到来');
        if (p.perf > 80) alerts.push('政绩突出，组织上正在关注');
        if (this.state.corruptionCount > 5) alerts.push(`已累计 ${this.state.corruptionCount} 次违规行为`);

        const alertSection = document.getElementById('alert-section');
        const alertText = document.getElementById('alert-text');
        if (alerts.length > 0) {
            alertSection.style.display = 'block';
            alertText.innerHTML = alerts.map(a => `<div>• ${a}</div>`).join('');
        } else {
            alertSection.style.display = 'none';
        }
    },

    renderPlayerInfo() {
        const p = this.state.player;
        document.getElementById('display-name').textContent = p.name;
        document.getElementById('display-title').textContent = RANKS[p.rankId].name;
        document.getElementById('display-age').textContent = `${p.age}岁`;
        document.getElementById('display-term').textContent = `第${Math.floor(p.turn / TIME_CFG.turnsPerYear) + 1}任期`;
    },

    renderLog() {
        const logList = document.getElementById('log-list');
        logList.innerHTML = this.state.log.slice(0, 20).map(l =>
            `<li><span style="color:#888; font-size:11px;">[${l.time}]</span> ${l.text}</li>`
        ).join('');
    },

    renderContacts() {
        const list = document.getElementById('contacts-list');
        let html = '';

        // 资产栏
        const p = this.state.player;
        html += `<li style="list-style:none; padding: 8px 10px; background:linear-gradient(90deg, rgba(255,170,68,0.15), rgba(212,175,55,0.05)); border-radius: 4px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center;">
            <span style="color:#ffaa44; font-weight: bold;">💰 资产</span>
            <span>
                <b style="color:#7ed321;">${p.money?.toLocaleString() || 0} 元</b>
                <span style="color:#888; font-size:11px; margin-left: 8px;">月入 ${Math.round((RANKS[p.rankId]?.salary || 0) / 12)}</span>
            </span>
        </li>`;
        html += `<li style="list-style:none; padding: 0 10px 8px; display: flex; gap: 4px; font-size: 11px;">
            <button class="money-btn" data-action="bribe" style="flex:1; padding:4px; background:#8b0000; color:#d4af37; border:1px solid #d4af37; cursor:pointer; border-radius:3px;">🎁 打点</button>
            <button class="money-btn" data-action="donate" style="flex:1; padding:4px; background:#1a472a; color:#7ed321; border:1px solid #7ed321; cursor:pointer; border-radius:3px;">💝 捐款</button>
            <button class="money-btn" data-action="return" style="flex:1; padding:4px; background:#2c1810; color:#ffaa44; border:1px solid #ffaa44; cursor:pointer; border-radius:3px;">💸 退赃</button>
        </li>`;

        // 处分栏
        if (this.state.disciplinaryLevel > 0) {
            const levelInfo = DISCIPLINARY.LEVELS[this.state.disciplinaryLevel];
            const levelColor = ['#888', '#ffaa44', '#ff8844', '#ff6b6b', '#ff4444'][this.state.disciplinaryLevel];
            html += `<li style="list-style:none; padding: 6px 10px; background:rgba(255,107,107,0.1); border-left: 3px solid ${levelColor}; margin-bottom: 8px; font-size: 12px;">
                <div style="color:${levelColor};">📋 处分：${levelInfo.name}（共 ${this.state.disciplinaryHistory.length} 次）</div>
                <div style="color:#888; margin-top:2px;">最近：${this.state.disciplinaryHistory.slice(-1)[0]?.msg || '无'}</div>
            </li>`;
        }

        // 核心 6 NPC（按职级相关的核心关系）
        const coreNpcs = this.getNpcPoolForRank(p.rankId);
        if (coreNpcs.length > 0) {
            html += '<li style="list-style:none; padding: 8px 0; color:#d4af37; font-weight:bold; border-bottom: 1px solid #333;">🤝 核心关系</li>';
            const p2 = this.state.player;
            if (typeof p2._npcFavor === 'undefined') p2._npcFavor = {};
            coreNpcs.forEach((npc) => {
                const favor = p2._npcFavor[npc.id] ?? npc.baseFavor;
                let statusText = '冷淡';
                let statusColor = '#888';
                if (favor >= 70) { statusText = '亲近'; statusColor = '#7ed321'; }
                else if (favor >= 40) { statusText = '一般'; statusColor = '#d4af37'; }
                else { statusText = '冷淡'; statusColor = '#ff6b6b'; }
                html += `<li style="background: rgba(0, 0, 0, 0.2); padding: 6px 8px; border-radius: 3px; margin: 3px 0; cursor: pointer;" data-npc="${npc.id}">
                    <div>${npc.icon} <b>${npc.name}</b> <span style="color:#888; font-size:11px;">[${npc.title}]</span></div>
                    <div style="color:#888; font-size:11px; margin: 2px 0; font-style:italic;">${npc.personality || ''}</div>
                    <span style="color:${statusColor}; font-size:11px;">${statusText} ${favor}/100</span>
                </li>`;
            });
        }

        // 贵人（AI 生成的 key mentors）
        if (this.state.mentors && this.state.mentors.length > 0) {
            html += '<li style="list-style:none; padding: 8px 0; color:#d4af37; font-weight:bold; border-bottom: 1px solid #333;">🤝 贵人</li>';
            this.state.mentors.forEach((m, idx) => {
                let statusClass = 'neutral';
                let statusText = '冷淡';
                if (m.favor >= 70) { statusClass = 'friendly'; statusText = '亲近'; }
                else if (m.favor >= 40) { statusClass = 'neutral'; statusText = '一般'; }
                else { statusClass = 'hostile'; statusText = '疏远'; }

                const tierLabel = { low: '基层', high: '关键', very_high: '省级', legendary: '传说' }[m.tier] || '普通';

                html += `<li style="background: rgba(212, 175, 55, 0.05); padding: 6px; border-radius: 3px; margin: 3px 0;">
                    <div>${m.icon} <b>${m.name}</b> <span style="color:#888; font-size:11px;">[${tierLabel}]</span></div>
                    <div style="color:#888; font-size:11px; margin: 2px 0;">${m.title}</div>
                    <span class="contact-status ${statusClass}" style="font-size:11px;">${statusText} ${m.favor}/100</span>
                </li>`;
            });
            html += '<li style="list-style:none; padding: 5px 0; color:#888; font-size:11px;">— 普通关系 —</li>';
        }

        // 普通联系人
        html += this.state.contacts.map(c => {
            let statusClass = 'neutral';
            let statusText = '中立';
            if (c.currentRel >= 70) { statusClass = 'friendly'; statusText = '友好'; }
            else if (c.currentRel <= 30) { statusClass = 'hostile'; statusText = '敌对'; }

            return `<li>
                ${c.name} <span style="color:#888">(${c.role})</span>
                <span class="contact-status ${statusClass}">${statusText} ${c.currentRel}</span>
            </li>`;
        }).join('');

        list.innerHTML = html;

        // 绑定金钱按钮
        list.querySelectorAll('.money-btn').forEach(btn => {
            btn.addEventListener('click', () => this.handleMoneyAction(btn.dataset.action));
        });
        // 绑定 NPC 互动（点击 NPC 行）
        list.querySelectorAll('[data-npc]').forEach(el => {
            el.addEventListener('click', () => this.interactWithNPC(el.dataset.npc));
        });
    },

    // 处理金钱动作（打点/捐款/退赃）
    handleMoneyAction(action) {
        const p = this.state.player;
        let amount = 0;
        let defaultAmount = 0;
        let actionLabel = '';
        let effect = () => {};

        if (action === 'bribe') {
            actionLabel = '打点（请客送礼）';
            defaultAmount = Math.min(5000, Math.floor(p.money / 2));
            amount = parseInt(prompt(`💰 打点金额（元）？\n\n当前资产：${p.money.toLocaleString()} 元\n建议：${defaultAmount} 元（3-5 千较合适）`, defaultAmount));
            if (!amount || amount <= 0) return;
            if (amount > p.money) {
                alert('余额不足！');
                return;
            }
            this.bribe('all', amount);
            return;
        } else if (action === 'donate') {
            actionLabel = '慈善捐款';
            defaultAmount = Math.min(2000, Math.floor(p.money / 4));
            amount = parseInt(prompt(`💝 捐款金额（元）？\n\n当前资产：${p.money.toLocaleString()} 元\n作用：降低心虚值\n建议：${defaultAmount} 元起`, defaultAmount));
            if (!amount || amount <= 0) return;
            if (amount > p.money) {
                alert('余额不足！');
                return;
            }
            this.donate(amount);
            this.renderAll();
            return;
        } else if (action === 'return') {
            actionLabel = '主动退赃';
            defaultAmount = Math.min(8000, Math.floor(p.money / 3));
            amount = parseInt(prompt(`💸 退赃金额（元）？\n\n当前资产：${p.money.toLocaleString()} 元\n当前心虚：${Math.round(p.guilt)}/100\n作用：降低心虚值（每 1000 元 -1）\n累计打点：${this.state.totalBribes} 元\n建议：${defaultAmount} 元`, defaultAmount));
            if (!amount || amount <= 0) return;
            if (amount > p.money) {
                alert('余额不足！');
                return;
            }
            this.returnBribes(amount);
            this.renderAll();
            return;
        }
    },

    promotionRequirements(rank) {
        const ease = this.state.diffConfig.promotionEase;
        const threshold = n => Math.min(this.state.diffConfig.statMax, Math.ceil(n * ease));
        return {perf: threshold(rank.minPerf), rel: threshold(rank.minRel),
            rep: threshold(rank.minRep), cln: threshold(rank.minCln), sen: Math.ceil(rank.minSen * ease)};
    },

    renderPromotion() {
        const p = this.state.player;
        const current = RANKS[p.rankId];
        const next = RANKS[p.rankId + 1] || SECRET_RANK;
        const requirements = this.promotionRequirements(next);
        const checkReq = (val, actual) => {
            const met = val >= actual;
            return `<li class="${met ? 'met' : 'unmet'}">
                ${met ? '✓' : '✗'} 需要 ${actual}，当前 ${val}
            </li>`;
        };

        document.getElementById('promotion-info').innerHTML = `
            <div class="promotion-current">
                <h4>当前：${current.name}</h4>
                <p style="color:#ccc; font-size:13px;">${current.desc}</p>
                <p style="color:#d4af37; margin-top:5px;">月薪：¥${current.salary.toLocaleString()}</p>
            </div>
            <div class="promotion-next">
                <h4>下一级：${next.name}</h4>
                <p style="color:#ccc; font-size:13px;">${next.desc}</p>
                <ul class="promotion-requirements">
                    ${checkReq(p.perf, requirements.perf).replace('需要', '政绩')}
                    ${checkReq(p.rel, requirements.rel).replace('需要', '人脉')}
                    ${checkReq(p.rep, requirements.rep).replace('需要', '口碑')}
                    ${checkReq(p.sen, requirements.sen).replace('需要', '资历')}
                    ${checkReq(p.cln, requirements.cln).replace('需要', '廉洁')}
                </ul>
                ${this.state.pendingPromotion ?
                    `<p style="margin-top:10px; color:#d4af37;">⚡ 即将进行晋升考核</p>` :
                    `<p style="margin-top:10px; color:#888;">下次考核：第 ${Math.ceil((p.turn + 1) / TIME_CFG.promotionInterval) * TIME_CFG.promotionInterval} 回合</p>`
                }
            </div>
        `;
    },

    renderAll() {
        this.renderStats();
        this.renderPlayerInfo();
        this.renderLog();
        this.renderContacts();
        this.renderPromotion();
        this.renderAlert();
    },

    // 切换标签
    switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`tab-${tabName}`).classList.add('active');
    },

    // 帮助
    showHelp() { document.getElementById('help-modal').classList.add('active'); },
    hideHelp() { document.getElementById('help-modal').classList.remove('active'); },

    // 重新开始
    restart() {
        this.showScreen('title-screen');
    },

    // 保存
    save() {
        if (!this.state) return;
        try {
            if (!this.currentEvent) return;
            localStorage.setItem('guanchang_save', JSON.stringify({ state: this.state, event: this.currentEvent }));
            document.getElementById('continue-btn').hidden = false;
            alert('✅ 进度已保存');
        } catch (e) {
            alert('❌ 保存失败：' + e.message);
        }
    },

    // 兼容旧版仅保存状态的存档
    load() {
        try {
            const data = localStorage.getItem('guanchang_save');
            if (data) {
                const saved = JSON.parse(data);
                const state = saved.state || saved;
                if (!RANKS[state.player?.rankId] || !Array.isArray(state.eventHistory)) return false;
                this.state = state;
                this.state.pendingPromotion = false;
                this.renderEvent(saved.event || this.getFallbackEvent());
                this.showScreen('game-screen');
                this.renderAll();
                return true;
            }
        } catch (e) {
            console.error('Load failed:', e);
        }
        return false;
    },
};

window.Game = Game;
// 启动游戏
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Game.init());
} else {
    Game.init();
}