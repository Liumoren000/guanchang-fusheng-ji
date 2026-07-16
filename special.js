// =====================================================
// 特殊事件系统：黑色幽默机制
// =====================================================

// 构造效果显示 HTML（避免模板字符串嵌套）
function buildEffectList(effects) {
    let html = '';
    for (const [k, v] of Object.entries(effects)) {
        const sign = v > 0 ? '+' : '';
        const color = v > 0 ? 'text-success' : 'text-danger';
        const name = STAT_NAMES[k] || k;
        html += '<span class="' + color + '">' + name + ' ' + sign + v + '</span>';
    }
    return html;
}

const SpecialEvents = {
    _activeTimers: new Set(),

    _setBody(html, game) {
        try {
            const sb = document.getElementById('special-body');
            if (!sb) {
                if (game && game.nextTurn) game.nextTurn();
                return false;
            }
            sb.innerHTML = html;
            return true;
        } catch (e) {
            console.warn('setBody error:', e);
            if (game && game.nextTurn) game.nextTurn();
            return false;
        }
    },

    // ============ 通用：事件不适用提示 ============
    _showNotApplicable(game, eventName, reason) {
        this.showModal('ℹ️ 不适用', '当前职级不适用此事件。');
        this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + eventName + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">' +
                (reason || '此事件只在特定职级触发。') +
                '</p>' +
                '<p style="color:#888; font-size:13px;">当前职级：' + RANKS[game.state.player.rankId].name + '</p>' +
                '<button class="primary-btn" id="na-continue">继续</button>' +
            '</div>',
            game
        );
        const btn = document.getElementById('na-continue');
        if (btn) btn.addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },

    showModal(title, subtitle) {
        this.clearAllTimers();
        const modal = document.getElementById('special-event-modal');
        if (!modal) return;
        document.getElementById('special-title').textContent = title;
        document.getElementById('special-subtitle').textContent = subtitle || '';
        document.getElementById('special-body').innerHTML = '';
        modal.classList.add('active');
    },

    hideModal() {
        this.clearAllTimers();
        const modal = document.getElementById('special-event-modal');
        if (modal) modal.classList.remove('active');
    },

    clearAllTimers() {
        for (const t of this._activeTimers) {
            clearInterval(t);
            clearTimeout(t);
        }
        this._activeTimers.clear();
    },

    // ============ 1. 推诿扯皮 ============
    startPassingBuck(game) {
        // 推诿扯皮：基层到副处都合适
        if (game.state.player.rankId > 5) {
            this._showNotApplicable(game, '推诿扯皮', '这个级别遇到的问题不一样了');
            return;
        }
        this._setupPassingBuck(game);
    },

    _setupPassingBuck(game) {
        // 先显示 loading
        this.showModal('🔥 烫手山芋', '一份紧急投诉件落在你的待办列表里。你必须在倒计时结束前把它转出去。\n警告：点击"签收办理"将让你成为第一责任人，直接背锅。');
        this._setBody(
            '<div class="buck-container">' +
                '<div class="buck-complaint" style="text-align:center; padding: 60px 0; color:#d4af37;">' +
                    '<div style="font-size:40px;">🔥</div>' +
                    '<div style="margin-top:15px;">AI 正在准备今日投诉件...</div>' +
                '</div>' +
            '</div>',
            game
        );

        // 异步加载
        this.loadPassingBuckData(game);
    },
        const useAI = AIProvider.config.enabled && AIProvider.config.apiKey;
        let complaints;

        if (useAI) {
            try {
                const data = await AIProvider.generatePassingBuck(game.state);
                complaints = data.complaints;
            } catch (e) {
                console.warn('AI 推诿扯皮失败，使用本地:', e.message);
                complaints = this.generateComplaints(game);
            }
        } else {
            complaints = this.generateComplaints(game);
        }

        this.renderPassingBuck(game, complaints);
    },

    renderPassingBuck(game, complaints) {
        const state = {
            game,
            timer: 20,
            complaints: complaints,
            current: null,
            transferred: 0,
            failed: 0,
            interval: null,
        };
        state.current = state.complaints[0];

        this._setBody(
            '<div class="buck-container">' +
                '<div class="buck-timer">' +
                    '<span class="timer-label">⏰ 倒计时：</span>' +
                    '<span class="timer-value" id="buck-timer">' + state.timer + '</span>' +
                    '<span class="timer-label">秒</span>' +
                '</div>' +
                '<div class="buck-stats">' +
                    '<span>已转出: <b class="text-success" id="buck-transferred">' + state.transferred + '</b></span>' +
                    '<span>已爆炸: <b class="text-danger" id="buck-failed">' + state.failed + '</b></span>' +
                '</div>' +
                '<div class="buck-complaint" id="buck-complaint"></div>' +
                '<div class="buck-warning">⚠ 不要点"签收办理"，否则你直接背锅</div>' +
                '<div class="buck-actions">' +
                    '<button class="buck-btn buck-btn-danger" id="buck-sign">❌ 签收办理（自爆）</button>' +
                '</div>' +
                '<div class="buck-transfer" id="buck-transfer"></div>' +
            '</div>',
            game
        );

        state.interval = setInterval(() => {
            const modal = document.getElementById('special-event-modal');
            if (!modal || !modal.classList.contains('active')) {
                clearInterval(state.interval);
                return;
            }
            state.timer--;
            const timerEl = document.getElementById('buck-timer');
            if (timerEl) {
                timerEl.textContent = state.timer;
                if (state.timer <= 5) timerEl.classList.add('text-danger');
            }
            if (state.timer <= 0) {
                clearInterval(state.interval);
                this.endPassingBuck(state, 'timeout');
            }
        }, 1000);

        document.getElementById('buck-sign').addEventListener('click', () => {
            clearInterval(state.interval);
            this.endPassingBuck(state, 'signed');
        });

        this.renderBuckCurrent(state);
    },

    generateComplaints(game) {
        return [
            { title: '烂尾楼业主集体投诉', complainer: '某小区 200 户业主', content: '"我们 2018 年买的房，到现在还没交付，孩子上学都成问题！"' },
            { title: '某工厂偷排污水', complainer: '周边村民代表', content: '"河水都变色了，鱼都死了，没人管吗？"' },
            { title: '拆迁补偿款未到位', complainer: '某村 12 户村民', content: '"协议签了三年了，钱呢？我们要找领导！"' },
            { title: '学校食堂卫生问题', complainer: '学生家长', content: '"孩子吃完食堂的饭就拉肚子，希望领导重视！"' },
            { title: '老旧小区加装电梯纠纷', complainer: '某楼栋住户', content: '"一楼反对二楼支持，街道说让我们自己协调。但我们协调不了啊！"' },
        ];
    },

    renderBuckCurrent(state) {
        const c = state.current;
        const cidx = state.complaints.indexOf(c) + 1;
        document.getElementById('buck-complaint').innerHTML =
            '<div class="complaint-tag">📨 投诉件 #' + cidx + '</div>' +
            '<div class="complaint-title">' + c.title + '</div>' +
            '<div class="complaint-from">投诉人：' + c.complainer + '</div>' +
            '<div class="complaint-content">' + c.content + '</div>';

        const transferDiv = document.getElementById('buck-transfer');
        const shuffled = [...PASSING_BUCK_OPTIONS].sort(() => Math.random() - 0.5);
        let html = '';
        shuffled.slice(0, 5).forEach((opt) => {
            html += '<button class="buck-transfer-btn" data-target="' + opt.target + '" data-text="' + opt.transfer + '">' +
                '<span class="transfer-icon">📋</span>' +
                '<span class="transfer-text">' + opt.text + '</span>' +
                '<span class="transfer-arrow">→ ' + opt.target + '</span>' +
            '</button>';
        });
        transferDiv.innerHTML = html;

        transferDiv.querySelectorAll('.buck-transfer-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.executeTransfer(state, btn.dataset.target, btn.dataset.text);
            });
        });
    },

    executeTransfer(state, target, text) {
        const isAll = target === 'all';
        const isValid = Math.random() < 0.65;
        if (isValid || isAll) {
            state.transferred++;
            const transferDiv = document.getElementById('buck-transfer');
            transferDiv.innerHTML =
                '<div class="transfer-success">' +
                    '<div class="transfer-text-big">📤 转出成功</div>' +
                    '<div class="transfer-detail">转办意见：<i>"' + text + '"</i></div>' +
                    '<div class="transfer-target">文件已转至 <b>' + target + '</b></div>' +
                '</div>';
            document.getElementById('buck-transferred').textContent = state.transferred;
            setTimeout(() => {
                const idx = state.complaints.indexOf(state.current);
                if (idx + 1 < state.complaints.length) {
                    state.current = state.complaints[idx + 1];
                    state.timer = Math.min(25, state.timer + 6);
                    document.getElementById('buck-timer').textContent = state.timer;
                    document.getElementById('buck-timer').classList.remove('text-danger');
                    this.renderBuckCurrent(state);
                } else {
                    clearInterval(state.interval);
                    this.endPassingBuck(state, 'success');
                }
            }, 1500);
        } else {
            const transferDiv = document.getElementById('buck-transfer');
            transferDiv.innerHTML =
                '<div class="transfer-fail">' +
                    '<div class="transfer-text-big">↩️ 被退回了！</div>' +
                    '<div class="transfer-detail">' + target + ' 回复：<i>"此事仍属你单位职责范围，请依法办理。"</i></div>' +
                '</div>';
            state.timer = Math.max(2, state.timer - 3);
            document.getElementById('buck-timer').textContent = state.timer;
            setTimeout(() => this.renderBuckCurrent(state), 1500);
        }
    },

    endPassingBuck(state, reason) {
        clearInterval(state.interval);
        const game = state.game;
        let title, msg, effects = {};
        if (reason === 'signed') {
            title = '💥 你背锅了';
            msg = '你签收办理了这份投诉件。你成了第一责任人，将面临上级问责。';
            effects = { cln: -5, perf: -8, rep: -5, guilt: 8 };
            game.log('💥 不慎签收投诉件，背锅');
        } else if (reason === 'timeout') {
            title = '💥 文件爆炸';
            msg = '你没能及时转出文件，投诉升级为集体上访事件。';
            effects = { cln: -3, perf: -5, rep: -3, guilt: 5 };
            game.log('💥 推诿扯皮超时');
        } else {
            const perf = state.transferred * 3;
            title = '🎉 太极宗师';
            msg = '你成功将 ' + state.transferred + ' 份烫手山芋转出，自己身上一片羽毛都没沾。讽刺的是：所有转出意见都合乎规范。';
            effects = { rel: 3, perf: 1, guilt: state.transferred, favor: 1 };
            game.log('🎉 推诿扯皮：转出 ' + state.transferred + ' 份');
        }
        for (const [k, v] of Object.entries(effects)) {
            if (k in game.state.player) game.state.player[k] += v;
        }
        game.clampStats();

        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + title + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">' + msg + '</p>' +
                '<div class="effect-list">' + buildEffectList(effects) + '</div>' +
                '<button class="primary-btn" id="buck-continue">继续</button>' +
            '</div>',
            game
        )) return;

        document.getElementById('buck-continue').addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },

    // ============ 2. 有关部门 ============
    startRelatedDept(game) {
        // 副处以上才有"部门间互相推诿"
        if (game.state.player.rankId < 3) {
            this._showNotApplicable(game, '有关部门', '基层主要是跟群众打交道，部门推诿是处级以上的事');
            return;
        }
        if (game.state.player.rankId > 10) {
            this._showNotApplicable(game, '有关部门', '你这个级别，秘书会帮你搞定');
            return;
        }
        this.showModal('🌀 有关部门', '你的项目卡在审批环节了。需要"有关部门"盖章。');

        // 先显示 loading
        this._setBody(
            '<div class="dept-container">' +
                '<div class="dept-task">' +
                    '<h3>📋 任务：办理 XX 项目立项审批</h3>' +
                    '<p style="color:#888;">你需要拿到规划局、住建局、财政局等部门至少 3 个章。</p>' +
                '</div>' +
                '<div class="dept-progress">' +
                    '<span>已盖章: <b id="dept-stamps">0</b> / 3</span>' +
                    '<span>访问次数: <b id="dept-steps">0</b> / 8</span>' +
                    '<span>人情代币: <b id="dept-favor">' + game.state.player.favor + '</b> 🎁</span>' +
                '</div>' +
                '<div class="dept-current" id="dept-current" style="text-align:center; padding: 40px 0; color:#d4af37;">' +
                    '<div style="font-size:40px;">🌀</div>' +
                    '<div style="margin-top:15px;">AI 正在召唤有关部门...</div>' +
                '</div>' +
                '<div class="dept-choices" id="dept-choices"></div>' +
                '<div class="dept-log" id="dept-log"></div>' +
            '</div>',
            game
        );

        this.loadRelatedDeptData(game);
    },

    async loadRelatedDeptData(game) {
        const useAI = AIProvider.config.enabled && AIProvider.config.apiKey;
        let depts;

        if (useAI) {
            try {
                const data = await AIProvider.generateRelatedDept(game.state);
                depts = data.depts;
            } catch (e) {
                console.warn('AI 有关部门失败，使用本地:', e.message);
                depts = RELATED_DEPTS;
            }
        } else {
            depts = RELATED_DEPTS;
        }

        const state = { game, step: 0, visited: [], maxSteps: 8, depts };
        this._showRelatedDeptUI(state);
    },

    _showRelatedDeptUI(state) {
        const game = state.game;
        const depts = state.depts || RELATED_DEPTS;
        const unvisited = depts.filter(d => !state.visited.includes(d.name));
        const pool = unvisited.length > 0 ? unvisited : depts;
        const currentDept = pool[Math.floor(Math.random() * pool.length)];
        state.visited.push(currentDept.name);
        state.step++;

        document.getElementById('dept-current').innerHTML =
            '<div class="dept-card">' +
                '<div class="dept-icon">' + currentDept.icon + '</div>' +
                '<div class="dept-name">' + currentDept.name + '</div>' +
                '<div class="dept-attitude">态度：<span class="text-warn">' + currentDept.attitude + '</span></div>' +
                '<div class="dept-statement">"' + currentDept.statement + '"</div>' +
            '</div>';

        const choicesDiv = document.getElementById('dept-choices');
        const canFavor = game.state.player.favor >= 1;
        choicesDiv.innerHTML =
            '<button class="dept-choice-btn" id="dept-next"><b>去下一个部门</b><div class="choice-hint">继续公对公，期望他们给说法</div></button>' +
            '<button class="dept-choice-btn dept-choice-favor" id="dept-favor-btn"' + (canFavor ? '' : ' disabled') + '><b>🎁 场外招：找关系户摆平</b><div class="choice-hint">消耗 1 点人情代币，让部门领导之间私了</div></button>' +
            '<button class="dept-choice-btn" id="dept-abandon"><b>😮‍💨 放弃：把项目延期</b><div class="choice-hint">项目拖到明年再说</div></button>';

        if (!canFavor) {
            const fb = document.getElementById('dept-favor-btn');
            if (fb) fb.style.opacity = '0.4';
        }

        document.getElementById('dept-next').addEventListener('click', () => {
            if (state.step >= state.maxSteps) {
                this.endRelatedDept(state, 'failed');
            } else {
                this._showRelatedDeptUI(state);
            }
        });

        document.getElementById('dept-favor-btn').addEventListener('click', () => {
            if (game.state.player.favor >= 1) {
                game.state.player.favor -= 1;
                this.endRelatedDept(state, 'success_favor');
            }
        });

        document.getElementById('dept-abandon').addEventListener('click', () => {
            this.endRelatedDept(state, 'abandoned');
        });

        document.getElementById('dept-steps').textContent = state.step;
        document.getElementById('dept-favor').textContent = game.state.player.favor;

        const logDiv = document.getElementById('dept-log');
        const entry = document.createElement('div');
        entry.className = 'dept-log-entry';
        entry.innerHTML = '<span class="text-muted">[' + state.step + ']</span> 去了 <b>' + currentDept.name + '</b>：' + currentDept.statement;
        logDiv.insertBefore(entry, logDiv.firstChild);
    },

    // 兼容旧名
    renderRelatedDept(state) {
        if (state.depts) {
            this._showRelatedDeptUI(state);
        }
    },

    endRelatedDept(state, reason) {
        const game = state.game;
        let title, msg, effects = {};
        if (reason === 'failed') {
            title = '😵 项目黄了';
            msg = '你跑了 8 个部门，问题还在原地。下次会议你只能检讨"工作推进不力"。';
            effects = { perf: -8, rel: -3 };
        } else if (reason === 'success_favor') {
            title = '🍻 一杯酒搞定';
            msg = '当晚的酒局上，几个部门领导"碰了碰"。第二天所有章都盖好了。这就是传说中的"程序上无解，桌上一句话"。';
            effects = { perf: 15, rel: 5, guilt: 5, cln: -3 };
            game.log('🍻 用人情摆平了有关部门');
        } else {
            title = '📅 项目延期';
            msg = '你把项目写进"明年工作计划"。今年的工作报告就这么写：该项目正在按计划稳步推进中。';
            effects = { perf: -3, rep: -2 };
        }
        for (const [k, v] of Object.entries(effects)) {
            if (k in game.state.player) game.state.player[k] += v;
        }
        game.clampStats();

        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + title + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">' + msg + '</p>' +
                '<div class="effect-list">' + buildEffectList(effects) + '</div>' +
                '<button class="primary-btn" id="dept-continue">继续</button>' +
            '</div>',
            game
        )) return;

        document.getElementById('dept-continue').addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },

    // ============ 3. 会场 QTE ============
    startMeetingQTE(game) {
        // 会场：科级以上
        if (game.state.player.rankId < 2) {
            this._showNotApplicable(game, '重要会议', '科员主要是听会，不用发言');
            return;
        }
        this.showModal('🎤 重要会议', '你在会议室里被锁了 10 秒。屏幕上是堆积如山的待办事项。大领导在做长篇大论的报告……');

        // 先显示 loading
        this._setBody(
            '<div class="meeting-container">' +
                '<div class="meeting-leader">' +
                    '<div class="leader-portrait">👤</div>' +
                    '<div class="leader-speech" id="leader-speech">"稍等，领导正在酝酿讲话内容..."</div>' +
                '</div>' +
                '<div class="meeting-progress">' +
                    '<span>会议剩余: <b id="meeting-time">10</b> 秒</span>' +
                    '<span>表现得分: <b id="meeting-score">100</b></span>' +
                '</div>' +
                '<div class="meeting-todo">' +
                    '<div class="todo-label">📋 待办事项（堆积中）:</div>' +
                    '<div class="todo-list" id="meeting-todo"></div>' +
                '</div>' +
                '<div class="meeting-qte" id="meeting-qte" style="text-align:center; padding: 30px 0; color:#d4af37;">' +
                    '<div style="font-size:36px;">🎤</div>' +
                    '<div style="margin-top:10px;">AI 正在编排领导讲话...</div>' +
                '</div>' +
            '</div>',
            game
        );

        this.loadMeetingQTEs(game);
    },

    async loadMeetingQTEs(game) {
        const useAI = AIProvider.config.enabled && AIProvider.config.apiKey;
        let qteQueue;

        if (useAI) {
            try {
                const data = await AIProvider.generateMeetingQTE(game.state);
                qteQueue = data.qtes;
            } catch (e) {
                console.warn('AI QTE 失败，使用本地:', e.message);
                qteQueue = this.generateMeetingQTEs();
            }
        } else {
            qteQueue = this.generateMeetingQTEs();
        }

        const state = {
            game,
            duration: 10,
            qteQueue: qteQueue,
            qteIndex: 0,
            score: 100,
            caughtWeChat: false,
            interval: null,
            currentQTE: null,
            qteTimeout: null,
        };

        this.startMeetingTimer(state);
        this.startNextQTE(state);
    },

    generateMeetingQTEs() {
        return [
            { type: 'nod', prompt: '领导正在讲要点', action: '点头', key: 'N', window: 1000 },
            { type: 'write', prompt: '领导说"这里我强调三点"', action: '奋笔疾书', key: 'W', window: 1500 },
            { type: 'nod', prompt: '领导看向你', action: '立刻点头', key: 'N', window: 900 },
            { type: 'write', prompt: '领导说"大家要认真领会"', action: '埋头记录', key: 'W', window: 1200 },
            { type: 'wechat', prompt: '手机震动了', action: '偷偷瞄一眼', key: 'Q', window: 2000, risk: 0.5 },
            { type: 'nod', prompt: '领导问"大家说对不对"', action: '立刻鼓掌', key: 'N', window: 800 },
        ].sort(() => Math.random() - 0.5);
    },

    startMeetingTimer(state) {
        state.interval = setInterval(() => {
            const modal = document.getElementById('special-event-modal');
            if (!modal || !modal.classList.contains('active')) {
                clearInterval(state.interval);
                return;
            }
            state.duration--;
            const timeEl = document.getElementById('meeting-time');
            if (timeEl) timeEl.textContent = state.duration;
            const todo = document.getElementById('meeting-todo');
            if (todo && state.duration % 15 === 0 && state.duration > 10) {
                const div = document.createElement('div');
                div.textContent = ['🔴 紧急: 群众上访', '🔴 紧急: 媒体来电', '🔴 紧急: 领导催材料', '🔴 紧急: 数据上报'][Math.floor(Math.random() * 4)];
                todo.insertBefore(div, todo.firstChild);
            }
            if (state.duration <= 0) {
                clearInterval(state.interval);
                clearTimeout(state.qteTimeout);
                this.endMeetingQTE(state);
            }
        }, 1000);
    },

    startNextQTE(state) {
        if (state.qteIndex >= state.qteQueue.length) {
            state.qteQueue = this.generateMeetingQTEs();
            state.qteIndex = 0;
        }
        const qte = state.qteQueue[state.qteIndex];
        state.currentQTE = qte;
        state.qteIndex++;

        const qteDiv = document.getElementById('meeting-qte');
        if (!qteDiv) return;
        qteDiv.innerHTML =
            '<div class="qte-prompt">' + qte.prompt + '</div>' +
            '<div class="qte-action">按 <kbd>' + qte.key + '</kbd> 键：<b>' + qte.action + '</b></div>' +
            '<div class="qte-bar"><div class="qte-bar-fill" id="qte-bar-fill"></div></div>';
        qteDiv.style.cursor = 'pointer';

        requestAnimationFrame(() => {
            const bar = document.getElementById('qte-bar-fill');
            if (bar) {
                bar.style.width = '100%';
                bar.style.transition = 'width ' + qte.window + 'ms linear';
                requestAnimationFrame(() => { if (bar) bar.style.width = '0%'; });
            }
        });

        const handler = (e) => {
            if (e.key && e.key.toUpperCase() === qte.key) {
                clearTimeout(state.qteTimeout);
                document.removeEventListener('keydown', handler);
                this.handleQTEHit(state, true);
            }
        };
        document.addEventListener('keydown', handler);

        qteDiv.onclick = () => {
            clearTimeout(state.qteTimeout);
            document.removeEventListener('keydown', handler);
            this.handleQTEHit(state, true);
        };

        state.qteTimeout = setTimeout(() => {
            document.removeEventListener('keydown', handler);
            this.handleQTEHit(state, false);
        }, qte.window);
    },

    handleQTEHit(state, hit) {
        const qte = state.currentQTE;
        let delta = 0;
        if (hit) {
            delta = qte.type === 'nod' ? 5 : (qte.type === 'write' ? 3 : 8);
            const qteDiv = document.getElementById('meeting-qte');
            if (qteDiv) qteDiv.innerHTML = '<div class="qte-success">✓ ' + qte.action + '！</div>';
        } else {
            delta = -10;
            const qteDiv = document.getElementById('meeting-qte');
            if (qteDiv) qteDiv.innerHTML = '<div class="qte-fail">✗ 反应太慢！领导皱了下眉头</div>';
        }

        state.score = Math.max(0, Math.min(100, state.score + delta));
        const scoreEl = document.getElementById('meeting-score');
        if (scoreEl) scoreEl.textContent = state.score;

        if (qte.type === 'wechat' && hit && Math.random() < qte.risk) {
            state.caughtWeChat = true;
            state.score = Math.max(0, state.score - 20);
            const qteDiv = document.getElementById('meeting-qte');
            if (qteDiv) qteDiv.innerHTML += '<div class="qte-fail" style="margin-top: 10px;">📵 正好被领导看见！</div>';
        } else if (qte.type === 'wechat' && hit) {
            state.weChatSuccess = true;
            state.score = Math.min(100, state.score + 5);
        }

        setTimeout(() => this.startNextQTE(state), 500);
    },

    endMeetingQTE(state) {
        clearInterval(state.interval);
        clearTimeout(state.qteTimeout);
        const game = state.game;
        let title, msg, effects = {};
        if (state.score >= 80) {
            title = '🎖 会场达人';
            msg = '你完美地应对了每一秒。领导非常满意，散会时特意跟你握了手。';
            effects = { rel: 8, perf: 5, rep: 2 };
        } else if (state.score >= 50) {
            title = '😐 普通参会';
            msg = '你熬过了会议，没出彩也没出错。';
            effects = { perf: 1, rel: 1 };
        } else if (state.caughtWeChat) {
            title = '📵 开会偷回微信';
            msg = '你被领导当场抓到。会后被约谈。';
            effects = { perf: -8, rel: -5, cln: 2 };
        } else {
            title = '😴 会场摸鱼';
            msg = '你在会上睡着了，被同事推醒。';
            effects = { perf: -3, rel: -3 };
        }
        for (const [k, v] of Object.entries(effects)) {
            if (k in game.state.player) game.state.player[k] += v;
        }
        game.clampStats();

        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + title + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">' + msg + '</p>' +
                '<div class="effect-list">' + buildEffectList(effects) + '</div>' +
                '<button class="primary-btn" id="meeting-continue">回到工位</button>' +
            '</div>',
            game
        )) return;

        document.getElementById('meeting-continue').addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },

    // ============ 4. 数据魔术师 ============
    startDataMagic(game) {
        // 数据魔术：科级到省部级都适用（越高级越精彩）
        if (game.state.player.rankId < 2) {
            this._showNotApplicable(game, '年终统计', '科员不需要做统计报告');
            return;
        }
        if (game.state.player.rankId > 12) {
            this._showNotApplicable(game, '年终统计', '部长级的统计有专人负责，你只看结果');
            return;
        }
        this.showModal('📊 年终统计：数据魔术', '你的硬指标差点没达标？没事——统计口径可以调整。每一个"调整"都会让政绩更漂亮，但也会增加你的心虚值。');

        // 渲染 loading 状态
        if (!this._setBody(
            '<div class="data-container">' +
                '<div class="data-loading" style="text-align:center; padding: 60px 0; color:#d4af37;">' +
                    '<div style="font-size: 40px;">📊</div>' +
                    '<div style="margin-top: 15px; font-size: 16px;">AI 正在为你定制一套"统计口径调整"...</div>' +
                    '<div style="margin-top: 10px; font-size: 12px; color:#888;">（基于你的职级、年龄、近期操作）</div>' +
                '</div>' +
            '</div>',
            game
        )) return;

        // 异步加载 AI 数据
        this.loadDataMagicData(game);
    },

    async loadDataMagicData(game) {
        let data;
        const useAI = AIProvider.config.enabled && AIProvider.config.apiKey;

        if (useAI) {
            try {
                data = await AIProvider.generateDataMagic(game.state);
            } catch (e) {
                console.warn('AI 数据魔术失败，使用本地:', e.message);
                data = this.getLocalDataMagic(game);
            }
        } else {
            data = this.getLocalDataMagic(game);
        }

        this.renderDataMagic(game, data);
    },

    getLocalDataMagic(game) {
        // 降级方案：固定 indicators + DATA_MAGIC_OPTIONS
        return {
            indicators: [
                { name: '🌳 绿化率', value: '28%', target: '目标 35%', valueClass: 'text-danger' },
                { name: '📈 招商完成率', value: '85%', target: '目标 100%', valueClass: 'text-warn' },
                { name: '😊 群众满意度', value: '78%', target: '目标 85%', valueClass: 'text-warn' },
            ],
            options: DATA_MAGIC_OPTIONS,
            isAI: false,
        };
    },

    renderDataMagic(game, data) {
        const player = game.state.player;
        const isAI = data.isAI !== false;  // 默认 AI

        // 渲染 indicators
        let indicatorsHtml = '';
        data.indicators.forEach(ind => {
            indicatorsHtml +=
                '<div class="data-indicator">' +
                    '<span class="data-name">' + ind.name + '</span>' +
                    '<span class="data-value ' + (ind.valueClass || 'text-warn') + '">' + ind.value + '</span>' +
                    '<span class="data-target">' + ind.target + '</span>' +
                '</div>';
        });

        // 渲染 options
        let optionsHtml = '';
        data.options.forEach(opt => {
            const guiltClass = opt.guilt > 0 ? 'text-danger' : 'text-success';
            const perfClass = opt.perf > 0 ? 'text-success' : 'text-danger';
            const guiltSign = opt.guilt > 0 ? '+' : '';
            const perfSign = opt.perf > 0 ? '+' : '';
            optionsHtml +=
                '<div class="data-option">' +
                    '<label>' +
                        '<input type="checkbox" data-id="' + opt.id + '" data-guilt="' + opt.guilt + '" data-perf="' + opt.perf + '">' +
                        '<span class="data-option-text">' + opt.text + '</span>' +
                        '<span class="data-option-effect">' +
                            '<span class="' + guiltClass + '">' + guiltSign + opt.guilt + ' 心虚</span>' +
                            '<span class="' + perfClass + '">' + perfSign + opt.perf + ' 政绩</span>' +
                        '</span>' +
                    '</label>' +
                    (opt.satire ? '<div class="data-option-satire">"' + opt.satire + '"</div>' : '') +
                '</div>';
        });

        const aiBadge = isAI ? '<span style="color:#d4af37; font-size:12px;">🤖 AI 生成</span>' : '';

        const html =
            '<div class="data-container">' +
                '<div class="data-current">' +
                    '<h3>当前硬指标 ' + aiBadge + '</h3>' +
                    '<div class="data-indicators">' + indicatorsHtml + '</div>' +
                '</div>' +
                '<div class="data-magic-options">' +
                    '<h3>可用的"统计口径调整"</h3>' +
                    '<p style="color:#888; font-size:13px;">每调整一项：政绩 ↑，心虚值 ↑</p>' +
                    '<div id="data-options">' + optionsHtml + '</div>' +
                '</div>' +
                '<div class="data-summary">' +
                    '<span>😰 心虚值: <b id="data-guilt">' + player.guilt + '</b> / 100</span>' +
                    '<span>📊 政绩: <b id="data-perf">' + player.perf + '</b></span>' +
                    '<span class="data-risk" id="data-risk"></span>' +
                '</div>' +
                '<div class="data-actions">' +
                    '<button class="primary-btn" id="data-submit">📤 提交年终数据</button>' +
                '</div>' +
            '</div>';

        if (!this._setBody(html, game)) return;

        const updateSummary = () => {
            let guiltDelta = 0, perfDelta = 0;
            document.querySelectorAll('#data-options input:checked').forEach(input => {
                guiltDelta += parseFloat(input.dataset.guilt) || 0;
                perfDelta += parseFloat(input.dataset.perf) || 0;
            });
            const newGuilt = player.guilt + guiltDelta;
            const newPerf = player.perf + perfDelta;
            const gEl = document.getElementById('data-guilt');
            const pEl = document.getElementById('data-perf');
            const rEl = document.getElementById('data-risk');
            if (gEl) gEl.textContent = newGuilt;
            if (pEl) pEl.textContent = newPerf;
            if (rEl) {
                const risk = getGuiltRiskLevel(newGuilt);
                rEl.innerHTML = '检查风险: <b>' + risk.label + '</b>';
            }
        };

        document.querySelectorAll('#data-options input').forEach(input => {
            input.addEventListener('change', updateSummary);
        });

        document.getElementById('data-submit').addEventListener('click', () => {
            let guiltDelta = 0, perfDelta = 0, count = 0;
            document.querySelectorAll('#data-options input:checked').forEach(input => {
                guiltDelta += parseFloat(input.dataset.guilt) || 0;
                perfDelta += parseFloat(input.dataset.perf) || 0;
                count++;
            });
            this.endDataMagic(game, { guiltDelta, perfDelta, count });
        });
    },

    endDataMagic(game, result) {
        let title, msg, effects = { guilt: result.guiltDelta, perf: result.perfDelta };
        let disciplinaryBanner = '';
        if (result.count === 0) {
            title = '🤓 实干派';
            msg = '你选择如实上报。今年的考核结果不好看，但你的良心安稳。';
            effects.perf = -3;
            effects.rep = 3;
            effects.guilt = -2;
        } else if (result.count <= 2) {
            title = '📊 适度调整';
            msg = '你做了 ' + result.count + ' 项小调整，考核顺利过关。';
            effects.rel = 3;
        } else {
            title = '🎩 数据魔术师';
            msg = '你做了 ' + result.count + ' 项"统计口径调整"。考核结果"全面超额完成"，被评为"先进单位"。讽刺的是：真做的和报上去的完全是两回事。';
            effects.rel = 8;
        }
        for (const [k, v] of Object.entries(effects)) {
            if (k in game.state.player) game.state.player[k] += v;
        }
        game.clampStats();
        game.log('📊 年终数据魔术：调整 ' + result.count + ' 项');

        // 处分判定
        if (result.count >= 7) {
            game.recordDisciplinary('DATA_FAKE_EXTREME', '数据造假太过分，被巡视组盯上');
        } else if (result.count >= 5) {
            game.recordDisciplinary('DATA_FAKE_MANY', '数据造假被上级发现');
        }

        // 检查处分等级 → 触发中途结局
        if (game.state.disciplinaryLevel >= 4) {
            return;  // 已跳到结束画面
        }

        if (game.state.disciplinaryLevel >= 3) {
            disciplinaryBanner = '<p style="margin-top:15px; padding:10px; background:rgba(255,107,107,0.15); border:1px solid #ff6b6b; border-radius:4px; color:#ff6b6b;">📋 严重警告：你因数据造假已被记过处分。处分等级：' +
                (DISCIPLINARY?.LEVELS?.[game.state.disciplinaryLevel]?.name || '记大过') + '</p>';
        } else if (game.state.disciplinaryLevel >= 2) {
            disciplinaryBanner = '<p style="margin-top:15px; padding:10px; background:rgba(255,170,68,0.15); border:1px solid #ffaa44; border-radius:4px; color:#ffaa44;">📋 警告：你因数据造假已被记过。历史累积：' + game.state.disciplinaryHistory.length + ' 次</p>';
        }

        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + title + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">' + msg + '</p>' +
                '<div class="effect-list">' + buildEffectList(effects) + '</div>' +
                disciplinaryBanner +
                '<button class="primary-btn" id="data-continue">继续</button>' +
            '</div>',
            game
        )) return;

        document.getElementById('data-continue').addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },

    // ============ 5. 巡视检查 ============
    startInspection(game, risk) {
        // 巡视：处级以上才有可能
        if (game.state.player.rankId < 4) {
            this._showNotApplicable(game, '巡视检查', '基层干部一般不被巡视');
            return;
        }
        this.showModal('🔍 巡视组进驻', '巡视组到了。所有的"工作"都将被检查。');

        if (!this._setBody(
            '<div class="inspection-container">' +
                '<div class="inspection-intro">' +
                    '<p>巡视组将在你辖区驻留 <b>30 天</b>。</p>' +
                    '<p>他们会翻阅文件、走访群众、核对数据。</p>' +
                    '<p style="margin-top: 15px; color: #d4af37;">当前心虚值: <b>' + game.state.player.guilt + '</b> / 100</p>' +
                    '<p>风险等级: <b>' + risk.label + '</b></p>' +
                    '<p style="color:#888; font-size: 13px;">暴雷概率: ' + (risk.chance * 100).toFixed(0) + '%</p>' +
                '</div>' +
                '<div class="inspection-choices">' +
                    '<button class="insp-btn" data-action="calm"><b>🧘 冷静应对</b><div class="choice-hint">相信组织会调查清楚</div></button>' +
                    '<button class="insp-btn" data-action="prepare"><b>📋 准备迎检材料</b><div class="choice-hint">连夜整理汇报材料，标准模板</div></button>' +
                    '<button class="insp-btn" data-action="hush"><b>🤫 封口相关人员</b><div class="choice-hint">打招呼，让大家口径一致（消耗人情代币）</div></button>' +
                    '<button class="insp-btn" data-action="run"><b>🏃 转移资料</b><div class="choice-hint">连夜把敏感资料搬走</div></button>' +
                '</div>' +
            '</div>',
            game
        )) return;

        document.querySelectorAll('.insp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.endInspection(game, btn.dataset.action, risk);
            });
        });
    },

    // ============ 6. 纪委检查 ============
    startDisciplineCommission(game) {
        const p = game.state.player;
        this.showModal('🚨 纪委找你谈话',
            '中纪委/省纪委工作人员突然造访。你被请到了一间没有窗户的办公室。');

        const events = [
            { title: '🚨 纪委问话', prompt: '你被纪委约谈。气氛凝重。对方问："有群众反映你近期与某企业有不正当资金往来，请说明情况。"', options: [
                { text: '【坦白】承认错误，上缴所有问题款项', effects: { cln: 5, perf: -5, guilt: -30 } },
                { text: '【狡辩】矢口否认，坚称清白', effects: { cln: -10, perf: -3, guilt: 15 } },
                { text: '【💰 花钱找关系】花 5 万请老领导出面', _bribeDiscipline: true, effects: { rel: 3, guilt: 10 } },
            ]},
            { title: '🚨 资金核查', prompt: '纪委要求你说明某笔账目。你知道那笔钱有问题。', options: [
                { text: '【如实交代】配合调查，退回相关款项', effects: { cln: 8, perf: -3, guilt: -20, money: -10000 } },
                { text: '【转移话题】试图把问题推给前任', effects: { cln: -5, rep: -3, guilt: 5 } },
                { text: '【💰 花钱压下去】花 5 万堵嘴', _bribeDiscipline: true, effects: { perf: -2, guilt: 15 } },
                { text: '【装糊涂】表示不记得了', effects: { cln: -8, perf: -2, guilt: 10 } },
            ]},
            { title: '🚨 廉政谈话', prompt: '纪委找你做"预防式廉政谈话"，暗示你已经进入他们的视野。', options: [
                { text: '【主动退赃】把所有灰色收入上交', effects: { cln: 10, perf: -5, guilt: -25, money: -15000 } },
                { text: '【低头认错】承认小问题但不交钱', effects: { cln: 3, perf: -3, guilt: -10 } },
                { text: '【坚持清白】声明自己没问题', effects: { cln: -2, guilt: 5 } },
            ]},
        ];

        const event = events[Math.floor(Math.random() * events.length)];

        if (!this._setBody(
            '<div class="discipline-container">' +
                '<div class="discipline-warn">' +
                    '<div class="discipline-icon">🚨</div>' +
                    '<div class="discipline-title">' + event.title + '</div>' +
                '</div>' +
                '<div class="discipline-text">' + event.prompt + '</div>' +
                '<div class="discipline-options"></div>' +
            '</div>',
            game
        )) return;

        const optsDiv = document.querySelector('.discipline-options');
        event.options.forEach((opt, i) => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerHTML = '<div>' + String.fromCharCode(65 + i) + '. ' + opt.text + '</div>';
            btn.addEventListener('click', () => {
                this.handleDisciplineChoice(game, opt);
            });
            optsDiv.appendChild(btn);
        });
    },

    // 渲染纪委"花钱化解"结果
    renderDisciplineResult(title, msg) {
        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + title + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8; white-space: pre-wrap;">' + msg + '</p>' +
                '<button class="primary-btn" id="dr-continue">继续</button>' +
            '</div>',
            null
        )) return;
        document.getElementById('dr-continue').addEventListener('click', () => {
            this.hideModal();
            // 找 game 实例（在 setup.html 直接访问会失败）
            const game = window.Game;
            if (game) game.nextTurn();
        });
    },

    handleDisciplineChoice(game, opt) {
        const p = game.state.player;

        // 处理特殊动作：花钱化解纪委
        if (opt._bribeDiscipline) {
            const result = game.bribeDiscipline();
            if (result.success) {
                this.renderDisciplineResult('😌 关系起作用了', '你花了大价钱请老领导出面，他给纪委打了招呼。调查不了了之。\n\n⚠️ 但你的心虚值又上升了');
            } else {
                this.renderDisciplineResult('💥 关系没压住', '行贿纪委被查处！' + (result.reason || '') + '\n\n撤职处分 + 罚款');
            }
            return;
        }

        // 应用效果
        for (const [k, v] of Object.entries(opt.effects)) {
            if (k in p) p[k] += v;
        }
        p.guilt = Math.max(0, Math.min(100, p.guilt));
        p.money = Math.max(0, p.money);
        game.clampStats();

        // 记录处分
        if (opt.effects.cln >= 5) {
            game.recordDisciplinary('RED_ENVELOPE_CAUGHT', '主动配合纪委调查');
        } else if (opt.effects.cln <= -5) {
            if (p.guilt > 50) {
                game.recordDisciplinary('INSPECTION_CAUGHT_SEVERE', '纪委检查发现问题');
            } else {
                game.recordDisciplinary('INSPECTION_CAUGHT', '纪委检查未配合');
            }
        }

        if (game.state.disciplinaryLevel >= 4) {
            return;
        }

        const effectsStr = Object.entries(opt.effects)
            .map(([k, v]) => STAT_NAMES[k] + (v > 0 ? '+' : '') + v)
            .filter(s => !s.includes('undefined'))
            .join('，');

        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>纪委谈话结束</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">你做了选择：' + opt.text + '</p>' +
                '<div class="effect-list">' + effectsStr + '</div>' +
                (p.guilt > 60 ? '<p style="margin-top:15px; padding:10px; background:rgba(255,107,107,0.15); border:1px solid #ff6b6b; border-radius:4px; color:#ff6b6b;">⚠ 警告：心虚值仍高 (' + Math.round(p.guilt) + ')，纪委会再来</p>' : '') +
                (p.guilt < 30 ? '<p style="margin-top:15px; padding:10px; background:rgba(126,211,33,0.15); border:1px solid #7ed321; border-radius:4px; color:#7ed321;">✅ 心虚值较低，暂时安全</p>' : '') +
                '<button class="primary-btn" id="disc-continue">继续</button>' +
            '</div>',
            game
        )) return;

        document.getElementById('disc-continue').addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },

    endInspection(game, action, risk) {
        let title, msg, effects = {};
        const isExplode = Math.random() < risk.chance;

        if (action === 'calm') {
            if (isExplode) {
                title = '💥 暴雷';
                msg = '巡视组查出了问题。你被约谈。';
                effects = { cln: -15, perf: -10, rel: -10, guilt: 20 };
            } else {
                title = '✅ 平安过关';
                msg = '巡视组没有发现你的问题。但你心里清楚……';
                effects = { guilt: -3, rel: 1 };
            }
        } else if (action === 'prepare') {
            if (isExplode) {
                title = '📋 弄巧成拙';
                msg = '你准备的"完美材料"反而引起巡视组怀疑——为什么这么完美？';
                effects = { cln: -10, perf: -8, guilt: 10 };
            } else {
                title = '🛡 材料过关';
                msg = '你整理的材料滴水不漏，巡视组没挑出毛病。';
                effects = { perf: 3, guilt: 2 };
            }
        } else if (action === 'hush') {
            if (game.state.player.favor < 3) {
                title = '❌ 人情不够';
                msg = '你的人情代币不足 3 点，无法封口。';
                effects = { guilt: 5 };
            } else {
                game.state.player.favor -= 3;
                if (isExplode) {
                    title = '🕳 露馅';
                    msg = '封口失败，有人反水举报了你。';
                    effects = { cln: -20, perf: -15, rel: -15, guilt: 25 };
                } else {
                    title = '🤐 封口成功';
                    msg = '大家口径一致，巡视组无功而返。';
                    effects = { perf: 5, guilt: -2 };
                }
            }
        } else if (action === 'run') {
            if (isExplode) {
                title = '🚨 现场抓获';
                msg = '你半夜转移资料被监控拍下。当场被控制。';
                effects = { cln: -30, perf: -20, rel: -20, guilt: 30 };
            } else {
                title = '😐 没被发现';
                msg = '资料成功转移。巡视组什么都没查到。';
                effects = { guilt: -5, perf: 2 };
            }
        }

        for (const [k, v] of Object.entries(effects)) {
            if (k in game.state.player) game.state.player[k] += v;
        }
        game.clampStats();
        game.log('🔍 巡视检查：' + title);

        // 触发处分
        if (isExplode) {
            if (game.state.player.cln <= 10) {
                game.recordDisciplinary('INSPECTION_CAUGHT_SEVERE');
            } else {
                game.recordDisciplinary('INSPECTION_CAUGHT');
            }
        }

        // 检查重大违规：直接出局
        if ((game.state.player.cln <= 5 && game.state.player.rankId >= 6) ||
            (game.state.player.cln <= 0)) {
            game.endGame(ENDING.GRAND_CORRUPTION);
            this.hideModal();
            return;
        }

        // 处分等级 4（撤职）已触发中途结局
        if (game.state.disciplinaryLevel >= 4) {
            return;  // 结局已弹出
        }

        if (!this._setBody(
            '<div class="ending-box-inner">' +
                '<h2>' + title + '</h2>' +
                '<p style="margin: 20px 0; color: #ccc; line-height: 1.8;">' + msg + '</p>' +
                '<div class="effect-list">' + buildEffectList(effects) + '</div>' +
                (game.state.disciplinaryLevel > 0 ? '<p style="margin-top:15px; padding:10px; background:rgba(255,107,107,0.15); border:1px solid #ff6b6b; border-radius:4px; color:#ff6b6b;">📋 当前处分：' +
                    (DISCIPLINARY?.LEVELS?.[game.state.disciplinaryLevel]?.name || '警告') + '（累积 ' + game.state.disciplinaryHistory.length + ' 次）</p>' : '') +
                '<button class="primary-btn" id="insp-continue">继续</button>' +
            '</div>',
            game
        )) return;

        document.getElementById('insp-continue').addEventListener('click', () => {
            this.hideModal();
            game.nextTurn();
        });
    },
};