// =====================================================
// AI 事件生成系统
// 兼容 OpenAI Chat Completion 格式的 API
// =====================================================

const AIProvider = {
    // 配置（从 localStorage 读取）
    config: {
        baseURL: 'https://api.deepseek.com/v1',
        apiKey: '',
        model: 'deepseek-v4-flash',
        enabled: false,        // 是否启用 AI
        interval: 1,           // 每 N 回合调用一次 AI（1=每回合）
        authType: 'bearer',    // 'bearer' | 'x-api-key' | 'custom'
        customHeaders: {},     // 额外 headers
        endpoint: '/chat/completions',  // API 端点路径
        stream: false,         // 是否流式响应
    },

    // 创建时立即加载用户配置（从 localStorage）
    init() { this.loadConfig(); },

    // 预设配置（快速切换常见 API）
    presets: {
        openai: {
            name: 'OpenAI',
            baseURL: 'https://api.openai.com/v1',
            model: 'gpt-4o-mini',
            authType: 'bearer',
            endpoint: '/chat/completions',
        },
        deepseek: {
            name: 'DeepSeek',
            baseURL: 'https://api.deepseek.com/v1',
            model: 'deepseek-v4-flash',
            authType: 'bearer',
            endpoint: '/chat/completions',
        },
        kimi: {
            name: '月之暗面 Kimi',
            baseURL: 'https://api.moonshot.cn/v1',
            model: 'moonshot-v1-8k',
            authType: 'bearer',
            endpoint: '/chat/completions',
        },
        zhipu: {
            name: '智谱 GLM',
            baseURL: 'https://open.bigmodel.cn/api/paas/v4',
            model: 'glm-4-flash',
            authType: 'bearer',
            endpoint: '/chat/completions',
        },
        minimax: {
            name: 'MiniMax (官方文档)',
            baseURL: 'https://api.minimax.chat/v1',
            model: 'MiniMax-Text-01',
            authType: 'bearer',
            endpoint: '/chat/completions',
        },
        minimax_alt: {
            name: 'MiniMax (x-api-key 头, ⚠CORS)',
            baseURL: 'https://api.minimax.chat/v1',
            model: 'MiniMax-Text-01',
            authType: 'x-api-key',
            endpoint: '/chat/completions',
            corsIncompatible: true,
        },
        ollama: {
            name: 'Ollama (本地)',
            baseURL: 'http://localhost:11434/v1',
            model: 'qwen2.5:7b',
            authType: 'none',
            endpoint: '/chat/completions',
        },
        custom: {
            name: '自定义',
            baseURL: '',
            model: '',
            authType: 'bearer',
            endpoint: '/chat/completions',
        },
    },

    // 事件缓存（避免短时间内重复请求）
    cache: {
        events: [],            // {prompt_hash, event, timestamp}
        maxSize: 10,
    },

    // 加载配置
    loadConfig() {
        try {
            const saved = localStorage.getItem('ai_config');
            if (saved) Object.assign(this.config, JSON.parse(saved));
        } catch (e) {
            console.warn('加载 AI 配置失败:', e);
        }
    },

    // 立即加载用户配置
    _autoLoad() { this.loadConfig(); },

    // 保存配置
    saveConfig() {
        try {
            localStorage.setItem('ai_config', JSON.stringify(this.config));
            return true;
        } catch (e) {
            console.warn('保存 AI 配置失败:', e);
            return false;
        }
    },

    // 快速导入：粘贴 Key 一键配置
    importKey(apiKey, presetKey = 'minimax') {
        const preset = this.presets[presetKey];
        if (!preset) {
            return { ok: false, error: '未知预设: ' + presetKey };
        }
        this.config.apiKey = apiKey;
        this.config.baseURL = preset.baseURL;
        this.config.model = preset.model;
        this.config.authType = preset.authType;
        this.config.endpoint = preset.endpoint;
        this.config.enabled = true;
        this.saveConfig();
        return { ok: true, preset: preset.name };
    },

    isEnabled() {
        return this.config.enabled && (this.config.authType === 'none' || !!this.config.apiKey);
    },

    // 构建请求 headers
    buildHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };

        if (this.config.authType === 'bearer' && this.config.apiKey) {
            headers['Authorization'] = 'Bearer ' + this.config.apiKey;
        } else if (this.config.authType === 'x-api-key' && this.config.apiKey) {
            // x-api-key 模式：同时发 x-api-key 和 Authorization (Bearer) 作为后备
            // 因为很多 API 服务端两种都接受，浏览器 CORS 也允许 Authorization
            headers['x-api-key'] = this.config.apiKey;
            headers['Authorization'] = 'Bearer ' + this.config.apiKey;
        }
        // 'none' 不加 auth 头（Ollama 本地）

        // 合并自定义 headers
        Object.assign(headers, this.config.customHeaders || {});

        return headers;
    },

    // 测试 API 连接
    async testConnection() {
        if (!this.config.apiKey && this.config.authType !== 'none') {
            return { ok: false, error: '未设置 API Key' };
        }
        try {
            const url = this.config.baseURL + this.config.endpoint;
            const res = await fetch(url, {
                signal: AbortSignal.timeout(30000),
                method: 'POST',
                headers: this.buildHeaders(),
                body: JSON.stringify({
                    model: this.config.model,
                    messages: [{ role: 'user', content: '你好' }],
                    max_tokens: 10,
                    stream: this.config.stream || false,
                }),
            });
            if (res.ok) {
                return { ok: true };
            } else {
                const err = await res.text();
                return { ok: false, error: `HTTP ${res.status}: ${err.substring(0, 200)}` };
            }
        } catch (e) {
            return { ok: false, error: e.message };
        }
    },

    // 发送请求
    async call(messages, options = {}) {
        if (!this.isEnabled()) {
            throw new Error('未设置 API Key');
        }

        // 通知状态：开始工作
        if (typeof window !== 'undefined' && window.Game) {
            window.Game._aiWorking = true;
            window.Game.setAIStatus('working', '🔄 AI 工作中...');
        }

        let success = false;
        try {
            const url = this.config.baseURL + this.config.endpoint;
            const res = await fetch(url, {
                signal: AbortSignal.timeout(30000),
                method: 'POST',
                headers: this.buildHeaders(),
                body: JSON.stringify({
                    model: this.config.model,
                    messages,
                    temperature: options.temperature || 1.0,
                    max_tokens: options.max_tokens || 3000,
                    stream: this.config.stream || false,
                    ...options.extra,
                }),
            });

            if (!res.ok) {
                const errText = await res.text();
                throw new Error(`HTTP ${res.status}: ${errText.substring(0, 300)}`);
            }

            const data = await res.json();
            if (!data.choices || data.choices.length === 0) {
                throw new Error('API 返回空响应');
            }
            success = true;
            const msg = data.choices[0].message;
            return msg.content || msg.reasoning_content || '';
        } finally {
            // 通知状态：结束工作
            if (typeof window !== 'undefined' && window.Game) {
                window.Game._aiWorking = false;
                if (success) {
                    window.Game.setAIStatus('online', '🟢 AI 在线');
                } else {
                    window.Game.setAIStatus('error', '🔴 AI 异常');
                }
            }
        }
    },

    // ============ 事件生成 ============

    // 构建 prompt
    buildPrompt(gameState) {
        const p = gameState.player;
        const rank = RANKS[p.rankId].name;

        // 1. 玩家状态描述
        const status = [];
        status.push(`职级：${rank}（${getLocationByRank(p.rankId)}）`);
        status.push(`年龄：${p.age}岁`);
        status.push(`属性：政绩${p.perf} | 人脉${p.rel} | 口碑${p.rep} | 廉洁${p.cln} | 资历${p.sen}`);

        if (p.guilt > 0) status.push(`心虚值：${p.guilt}/100`);
        if (p.favor > 0) status.push(`人情代币：${p.favor}`);

        // 2. 剧情过场标记
        const storyFlags = [];
        if (gameState.recentEvents.justPromoted) storyFlags.push('刚刚晋升');
        if (gameState.recentEvents.justCorrupted) storyFlags.push('最近做过留痕操作');
        if (gameState.recentEvents.justInspected) storyFlags.push('巡视组刚来过');
        if (gameState.recentEvents.aboutToRetire) storyFlags.push('即将退休');
        if (p.guilt >= 50) storyFlags.push('心虚值爆表');
        if (p.cln < 30) storyFlags.push('廉洁值危险');
        if (p.rep < 30) storyFlags.push('群众口碑很差');
        if (p.rel < 30) storyFlags.push('人脉关系紧张');
        if (gameState.recentEvents.firedInLastThree) storyFlags.push('最近被上级批评过');

        // 3. 近期事件记忆（避免重复）
        const memory = [];
        const recent = gameState.eventHistory.slice(-5);
        recent.forEach((e, i) => {
            memory.push(`${i + 1}. 【${e.title}】玩家选了：${e.chosenText}`);
        });

        // 4. 已用过的题材（避免重复）
        const usedTopics = gameState.eventHistory.slice(-10).map(e => e.title).join('、');

        return `你是《中国公务员升职模拟器》的事件生成器。这个游戏讽刺中国官场生态，风格类似英剧《是，大臣》。

## 当前玩家状态
${status.join('\n')}

## 当前剧情状态
${storyFlags.length > 0 ? storyFlags.join('，') : '无特殊剧情标记'}

## 近期事件记忆（绝对不要重复这些场景）
${memory.length > 0 ? memory.join('\n') : '（无，游戏刚开始）'}

## 玩家已经经历过的题材
${usedTopics || '（无）'}

## 你的任务
生成一个**新的、未发生过**的事件，参考以下类型之一：
- 工作挑战（任务、项目、检查、汇报）
- 人际关系（同事、上级、下属、家属、朋友）
- 利益诱惑（红包、回扣、项目、宴请）
- 突发危机（事故、舆情、举报、上访）
- 私人生活（家庭、健康、子女、社交）
- 政治学习（会议、文件、八股、留痕）
- 灰色地带（违规但不违法的操作）

## 风格要求（务必遵守）
1. **讽刺幽默，黑色幽默**：让玩家在"老实做事"和"灵活变通"之间纠结
2. **接地气**：用真公务员的吐槽口吻，引用真实存在的官场现象
3. **结局两难**：每个事件不应有明显的"正确"答案，每个选项都有代价
4. **长度**：100-250 字
5. **至少一个选项是"留痕"风格**（高政绩但加心虚值 guilt+3~10）

## 输出格式（严格 JSON，禁止 markdown 代码块）
{
  "title": "事件标题（8字以内，醒目）",
  "desc": "事件描述。可以用 <br> 换行、<span class=\"quote\">引用台词</span>、<b>加粗</b>、<span class=\"highlight\">关键句</span>",
  "choices": [
    {"text": "选项A（10-20字）", "effects": {"perf": 3, "cln": 2}},
    {"text": "选项B（10-20字）", "effects": {"rel": 5, "rep": -2}, "hint": "（可选）提示"},
    {"text": "选项C（10-20字，留痕派）", "effects": {"perf": 8, "guilt": 5}, "hint": "（可选）讽刺提示"}
  ]
}

## 字段说明
- effects 的 key 只能是：perf（政绩）、rel（人脉）、rep（口碑）、cln（廉洁）、sen（资历）、guilt（心虚值）、favor（人情代币）
- 数值范围：-15 到 +15
- choices 数量：2-4 个
- hint 字段是可选的提示文字

## 重要
- 必须返回可解析的 JSON
- 不要在 JSON 外面加任何文字
- 不要使用 markdown 代码块（\`\`\`json）
- 一个完整的 JSON 对象就是全部输出`;
    },

    // 智能提取 JSON 块（处理嵌套和不规则引号）
    extractJSON(text) {
        // 先去掉 markdown 包裹
        text = text.trim();
        if (text.startsWith('```')) {
            text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        }

        // 预处理：把字符串内的真实换行符替换为 \n
        text = this.fixRawNewlinesInStrings(text);

        // 找到第一个 { 的位置
        const firstBrace = text.indexOf('{');
        if (firstBrace === -1) return null;

        // 尝试从 firstBrace 开始找到匹配的 }
        let depth = 0;
        let inString = false;
        let escape = false;
        let quote = null;
        for (let i = firstBrace; i < text.length; i++) {
            const ch = text[i];
            if (escape) { escape = false; continue; }
            if (ch === '\\') { escape = true; continue; }
            if (inString) {
                if (ch === quote) inString = false;
                continue;
            }
            if (ch === '"' || ch === '\u201c' || ch === '\u201d') {
                inString = true;
                quote = ch;
                continue;
            }
            if (ch === '{') depth++;
            else if (ch === '}') {
                depth--;
                if (depth === 0) {
                    return text.substring(firstBrace, i + 1);
                }
            }
        }
        return null;
    },

    // 预处理：把字符串内部的真实换行符替换为 \n
    fixRawNewlinesInStrings(text) {
        let result = '';
        let inString = false;
        let escape = false;
        let quote = null;

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];

            if (escape) {
                result += ch;
                escape = false;
                continue;
            }
            if (ch === '\\') {
                result += ch;
                escape = true;
                continue;
            }

            if (inString) {
                if (ch === '\n') { result += '\\n'; continue; }
                if (ch === '\r') { result += '\\r'; continue; }
                if (ch === '\t') { result += '\\t'; continue; }
                if (ch === quote) {
                    inString = false;
                    quote = null;
                }
                result += ch;
            } else {
                if (ch === '"' || ch === '\u201c' || ch === '\u201d') {
                    inString = true;
                    quote = ch;
                }
                result += ch;
            }
        }
        return result;
    },

    // 修复 JSON 字符串里未转义的中文引号
    fixUnescapedQuotes(jsonStr) {
        // 把中文引号 \u201c \u201d 替换为转义的英文引号
        // 这种情况是 AI 在 desc 里用了 "xxx" 中文引号
        return jsonStr.replace(/"/g, '\\"').replace(/\\"/g, '"');
    },

    // 解析 AI 返回
    parseResponse(text) {
        // 提取 JSON 块
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) {
            throw new Error('未找到 JSON: ' + text.substring(0, 200));
        }

        // 先尝试直接解析
        let event;
        try {
            event = JSON.parse(jsonStr);
        } catch (e) {
            // 尝试修复：把字符串里的中文双引号替换为转义
            // 用状态机扫描字符串部分
            const fixed = this.tryFixJSON(jsonStr);
            try {
                event = JSON.parse(fixed);
            } catch (e2) {
                throw new Error('JSON 解析失败: ' + e.message + ' / ' + text.substring(0, 100));
            }
        }

        // 验证
        if (!event.title || !event.desc || !Array.isArray(event.choices)) {
            throw new Error('事件结构不完整');
        }
        if (event.choices.length < 1) {
            throw new Error('至少需要 1 个选项');
        }

        // 验证 effects
        const validKeys = ['perf', 'rel', 'rep', 'cln', 'sen', 'guilt', 'favor'];
        event.choices.forEach((c, i) => {
            if (!c.text) throw new Error(`选项 ${i + 1} 缺少 text`);
            c.effects = c.effects || {};
            for (const k of Object.keys(c.effects)) {
                if (!validKeys.includes(k)) {
                    console.warn(`未知效果字段: ${k}`);
                    delete c.effects[k];
                }
                if (typeof c.effects[k] !== 'number') {
                    c.effects[k] = parseFloat(c.effects[k]) || 0;
                }
                // 限制范围
                c.effects[k] = Math.max(-15, Math.min(15, c.effects[k]));
            }
        });

        return event;
    },

    // 尝试修复 JSON：把未转义的中文双引号转为转义
    tryFixJSON(jsonStr) {
        // 状态机扫描
        let result = '';
        let inString = false;
        let escape = false;
        let stringStart = -1;

        for (let i = 0; i < jsonStr.length; i++) {
            const ch = jsonStr[i];

            if (escape) {
                result += ch;
                escape = false;
                continue;
            }

            if (ch === '\\') {
                result += ch;
                escape = true;
                continue;
            }

            if (inString) {
                if (ch === '"') {
                    let nextNonSpace = '';
                    for (let j = i + 1; j < jsonStr.length; j++) {
                        if (jsonStr[j] !== ' ' && jsonStr[j] !== '\n' && jsonStr[j] !== '\r' && jsonStr[j] !== '\t') {
                            nextNonSpace = jsonStr[j];
                            break;
                        }
                    }
                    if (nextNonSpace === ',' || nextNonSpace === '}' || nextNonSpace === ']' || nextNonSpace === ':') {
                        result += ch;
                        inString = false;
                    } else {
                        result += '\\"';
                    }
                } else if (ch === '\u201c') {
                    result += '\\"';
                } else if (ch === '\u201d') {
                    result += '\\"';
                } else {
                    result += ch;
                }
            } else {
                if (ch === '"') {
                    inString = true;
                    result += ch;
                } else {
                    result += ch;
                }
            }
        }

        // 修复 JSON5 风格的 + 前缀（如 {"政绩": +5} 不是合法 JSON）
        result = result.replace(/(\s*:\s*)\+(\d)/g, '$1$2');

        // 修复未加引号的字符串值（宽松模式）
        // 如 "text": hello → "text": "hello"
        // 这里不实现，依赖 tryFixJSON 状态机

        return result;
    },

    // 主入口：生成事件
    async generateEvent(gameState) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }

        const prompt = this.buildPrompt(gameState);
        const messages = [
            { role: 'system', content: '你是一位擅长讽刺幽默的写手，输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];

        const text = await this.call(messages, {
            temperature: 0.95,
            max_tokens: 1500,
        });

        return this.parseResponse(text);
    },

    // ============ 数据魔术师：生成统计指标 + 调整选项 ============
    buildDataMagicPrompt(gameState) {
        const p = gameState.player;
        const rank = RANKS[p.rankId].name;

        return `你是《中国公务员升职模拟器》的"数据魔术师"专家。游戏讽刺中国官场的统计造假现象——"数字出官、官出数字"。

## 玩家状态
- 职级：${rank}
- 年龄：${p.age}岁
- 属性：政绩${p.perf} | 人脉${p.rel} | 口碑${p.rep} | 廉洁${p.cln} | 资历${p.sen}
- 心虚值：${p.guilt}/100（越高越危险）

## 任务
生成"年度统计：数据魔术"界面，包含：
1. 3-4 个硬指标（玩家**没达标**的）
2. 6-8 个"统计口径调整"选项

## 硬指标要求
每条指标：
- name: 名称（带 emoji，如 🌳 绿化率）
- value: 当前值（字符串，如 "28%"）
- target: 目标（字符串，如 "目标 35%"）
- valueClass: "text-danger"（差很多）/ "text-warn"（差一些）
- 选 3-4 个不同维度的常见指标（GDP/招商/绿化/信访/安全/就业/满意度/PM2.5 等），要与玩家职级匹配：
  - 科员/副科：基层指标（卫生、值班、报表）
  - 科长/副处：业务指标（招商、统计、台账）
  - 处级以上：综合指标（GDP、PM2.5、固投）

## 调整选项要求
6-8 个选项，每条：
- id: 数字 "1" 到 "8"
- text: 调整描述（15-30字，黑色幽默，要具体到指标）
- guilt: 0~20（心虚值增量）
- perf: 5~25（政绩增量）
- satire: 5-15字讽刺短评（"你家阳台的多肉也算"风格）

## 风格
- 真实官场话术
- 黑色幽默，脑洞大开
- 让人哭笑不得但又似曾相识
- 例如：
  - "将辖区农田纳入绿地统计"（guilt 5, perf 8）
  - "按春季最好看的月份上报PM2.5"（guilt 8, perf 15）
  - "将已搬走的户籍人口剔除"（guilt 6, perf 12）
  - "用常住半年以上人口重新定义"（guilt 4, perf 6）

## 输出 JSON（无 markdown）
{
  "indicators": [
    {"name": "🌳 绿化率", "value": "28%", "target": "目标 35%", "valueClass": "text-danger"},
    {"name": "📈 招商完成率", "value": "85%", "target": "目标 100%", "valueClass": "text-warn"},
    {"name": "😊 群众满意度", "value": "78%", "target": "目标 85%", "valueClass": "text-warn"}
  ],
  "options": [
    {"id": "1", "text": "...", "guilt": 5, "perf": 10, "satire": "..."},
    ...
  ]
}

## 重要
- 必须返回完整 JSON
- 不要在 JSON 外面加任何文字
- 至少 2 个选项 guilt ≥ 3（中等造假）
- 至少 2 个选项 guilt ≤ 2（轻度调整）`;
    },

    parseDataMagicResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');

        let json;
        try {
            json = JSON.parse(jsonStr);
        } catch (e) {
            // 尝试修复
            try {
                json = JSON.parse(this.tryFixJSON(jsonStr));
            } catch (e2) {
                throw new Error('JSON 解析失败: ' + e.message);
            }
        }

        if (!Array.isArray(json.indicators) || json.indicators.length < 2) {
            throw new Error('indicators 缺失');
        }
        if (!Array.isArray(json.options) || json.options.length < 4) {
            throw new Error('options 数量不足');
        }

        // 验证 indicators
        json.indicators.forEach((ind, i) => {
            if (!ind.name) ind.name = '指标 ' + (i + 1);
            if (!ind.value) ind.value = '?';
            if (!ind.target) ind.target = '目标 ?';
            if (!['text-danger', 'text-warn', ''].includes(ind.valueClass)) {
                ind.valueClass = 'text-warn';
            }
        });

        // 验证 options
        json.options.forEach((opt, i) => {
            if (!opt.text) throw new Error('选项 ' + (i + 1) + ' 缺 text');
            opt.guilt = Math.max(0, Math.min(20, parseFloat(opt.guilt) || 0));
            opt.perf = Math.max(0, Math.min(25, parseFloat(opt.perf) || 0));
            opt.satire = opt.satire || '';
            opt.id = opt.id || String(i + 1);
        });

        return json;
    },

    async generateDataMagic(gameState) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }

        const prompt = this.buildDataMagicPrompt(gameState);
        const messages = [
            { role: 'system', content: '你是一位擅长讽刺幽默的统计造假专家，输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];

        const text = await this.call(messages, {
            temperature: 1.0,
            max_tokens: 2000,
        });

        return this.parseDataMagicResponse(text);
    },

    // ============ 推诿扯皮：动态生成投诉件 ============
    buildPassingBuckPrompt(gameState) {
        const p = gameState.player;
        const rank = RANKS[p.rankId].name;

        return `你是《中国公务员升职模拟器》的"群众信访素材生成器"。游戏讽刺基层政府的推诿扯皮现象。

## 玩家状态
- 职级：${rank}
- 年龄：${p.age}岁
- 地区：${getLocationByRank(p.rankId)}
- 近期事件：${(gameState.eventHistory || []).slice(-3).map(e => e.title).join('、') || '（无）'}

## 任务
生成 5 份"群众投诉件"，每份要真实、接地气、让玩家有"这是我们那儿的事"的既视感。

每条投诉包含：
- title: 投诉标题（10-20字）
- complainer: 投诉人（"某小区 200 户业主" / "张大爷" / "李女士" 等）
- content: 投诉内容（30-50字，第一人称，引号包裹，要具体到细节）

## 风格要求
- 真实感强：群众说话要有方言味、情绪化、有具体诉求
- 讽刺性：投诉的内容常常是"久拖不决"、"互相推诿"的结果
- 多样性：5 份不能同质化，要涵盖不同领域（城建/民生/教育/环保/物业/邻里）

## 示例（仅供参考风格）
- { title: "烂尾楼业主集体投诉", complainer: "某小区 200 户业主", content: '"我们 2018 年买的房，到现在还没交付，孩子上学都成问题！"' }
- { title: "学校食堂卫生问题", complainer: "学生家长", content: '"孩子吃完食堂的饭就拉肚子，希望领导重视！"' }
- { title: "老旧小区加装电梯纠纷", complainer: "某楼栋住户", content: '"一楼反对二楼支持，街道说让我们自己协调。但我们协调不了啊！"' }

## 输出 JSON（无 markdown）
{
  "complaints": [
    {"title": "...", "complainer": "...", "content": "\\"..."}
  ]
}

## 重要
- 5 条投诉
- 字段完整
- 不要在 JSON 外面加任何文字`;
    },

    parsePassingBuckResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');
        let json;
        try { json = JSON.parse(jsonStr); }
        catch (e) {
            try { json = JSON.parse(this.tryFixJSON(jsonStr)); }
            catch (e2) { throw new Error('JSON 解析失败: ' + e.message); }
        }
        if (!Array.isArray(json.complaints) || json.complaints.length < 3) {
            throw new Error('投诉数量不足');
        }
        json.complaints.forEach((c, i) => {
            if (!c.title) c.title = '投诉件 #' + (i + 1);
            if (!c.complainer) c.complainer = '群众';
            if (!c.content) c.content = '"请领导关注"';
        });
        return { complaints: json.complaints.slice(0, 5) };
    },

    async generatePassingBuck(gameState) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }
        const prompt = this.buildPassingBuckPrompt(gameState);
        const messages = [
            { role: 'system', content: '你是基层信访素材专家，输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];
        const text = await this.call(messages, { temperature: 1.0, max_tokens: 1500 });
        return this.parsePassingBuckResponse(text);
    },

    // ============ 有关部门：动态生成部门列表 ============
    buildRelatedDeptPrompt(gameState) {
        const p = gameState.player;
        const rank = RANKS[p.rankId].name;

        return `你是《中国公务员升职模拟器》的"有关部门"生成器。游戏讽刺官场的部门推诿现象——"踢皮球"。

## 玩家状态
- 职级：${rank}
- 年龄：${p.age}岁
- 项目类型：某个需要多部门审批的项目（${rank >= 4 ? '重大项目' : '一般项目'}）

## 任务
生成 6 个"有关部门"清单，每条：
- name: 部门名称（5-8字，要真实，比如"自然资源局"/"生态环境局"/"街道办"）
- icon: 1 个 emoji 表情
- attitude: 态度（2-3字，比如"推诿"/"拖延"/"慎重"/"叫苦"/"敷衍"）
- statement: 经典推诿台词（15-25字，引号包裹，要像真公务员说的话）

## 风格要求
- 真实部门：必须是真实存在的政府机构或下属单位
- 互踢皮球：A 部门要 B 的函，B 要 C 的批，C 让你找 A——形成死循环
- 黑色幽默：台词要让人哭笑不得

## 示例
- { name: "规划局", icon: "🏗", attitude: "推诿", statement: "没有立项函我们不能批" }
- { name: "住建局", icon: "🏢", attitude: "拖延", statement: "需要等规划局出具意见" }
- { name: "街道办", icon: "🏘", attitude: "叫苦", statement: "我们没有执法权" }
- { name: "环保局", icon: "🌳", attitude: "慎重", statement: "需要做环评，周期 60 天" }

## 输出 JSON（无 markdown）
{
  "depts": [
    {"name": "...", "icon": "🏛", "attitude": "推诿", "statement": "..."},
    ...
  ]
}

## 重要
- 6 个部门
- 必须形成推诿死循环（你可以在 statement 里体现）
- 字段完整`;
    },

    parseRelatedDeptResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');
        let json;
        try { json = JSON.parse(jsonStr); }
        catch (e) {
            try { json = JSON.parse(this.tryFixJSON(jsonStr)); }
            catch (e2) { throw new Error('JSON 解析失败: ' + e.message); }
        }
        if (!Array.isArray(json.depts) || json.depts.length < 4) {
            throw new Error('部门数量不足');
        }
        json.depts.forEach((d, i) => {
            if (!d.name) d.name = '部门 ' + (i + 1);
            if (!d.icon) d.icon = '🏛';
            if (!d.attitude) d.attitude = '推诿';
            if (!d.statement) d.statement = '"请找其他部门"';
        });
        return { depts: json.depts.slice(0, 6) };
    },

    async generateRelatedDept(gameState) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }
        const prompt = this.buildRelatedDeptPrompt(gameState);
        const messages = [
            { role: 'system', content: '你是部门推诿专家，输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];
        const text = await this.call(messages, { temperature: 0.9, max_tokens: 1500 });
        return this.parseRelatedDeptResponse(text);
    },

    // ============ 会场 QTE：动态生成 QTE 提示动作 ============
    buildMeetingQTEPrompt(gameState) {
        const p = gameState.player;
        const rank = RANKS[p.rankId].name;

        return `你是《中国公务员升职模拟器》的"会议场景设计师"。游戏讽刺中国式会议。

## 玩家状态
- 职级：${rank}
- 年龄：${p.age}岁
- 会议主题：${p.rankId >= 7 ? '高层会议（部长级）' : p.rankId >= 4 ? '中层会议' : '基层会议'}

## 任务
生成 4-6 个 QTE 节点（每回合玩家需要快速按键回应领导讲话）。

每条 QTE 包含：
- type: "nod"（点头） | "write"（记录） | "wechat"（偷回微信）
- prompt: 领导讲话的关键句（15-25字，引用领导语气）
- action: 玩家需要做的动作（"点头"/"奋笔疾书"/"埋头记录"/"鼓掌"等）
- key: 按键（"N" = nod, "W" = write, "Q" = wechat）
- window: 反应时间窗口（800-1800ms）
- risk: 仅 wechat 类型需要，0.3-0.6（被领导发现概率）

## 类型分布
- nod: 至少 2 条
- write: 至少 2 条
- wechat: 0 或 1 条（贪心风险）

## 风格
- 领导讲话要像真领导："我强调三点"、"大家说对不对"、"这个事要高度重视"等
- prompt 要有压迫感，让玩家觉得不回应就完蛋

## 输出 JSON（无 markdown）
{
  "qtes": [
    {"type": "nod", "prompt": "领导说\\"...\\"", "action": "点头", "key": "N", "window": 1200},
    ...
  ]
}

## 重要
- 4-6 条
- type 只能是 nod/write/wechat
- wechat 类型需要 risk 字段
- 字段完整`;
    },

    parseMeetingQTEResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');
        let json;
        try { json = JSON.parse(jsonStr); }
        catch (e) {
            try { json = JSON.parse(this.tryFixJSON(jsonStr)); }
            catch (e2) { throw new Error('JSON 解析失败: ' + e.message); }
        }
        if (!Array.isArray(json.qtes) || json.qtes.length < 3) {
            throw new Error('QTE 数量不足');
        }
        json.qtes.forEach((q, i) => {
            if (!['nod', 'write', 'wechat'].includes(q.type)) q.type = 'nod';
            if (!q.prompt) q.prompt = '领导正在讲话';
            if (!q.action) q.action = '点头';
            if (!q.key) q.key = q.type === 'write' ? 'W' : q.type === 'wechat' ? 'Q' : 'N';
            if (!q.window) q.window = 1200;
            if (q.type === 'wechat' && (q.risk === undefined || q.risk === null)) q.risk = 0.5;
        });
        return { qtes: json.qtes.slice(0, 8) };
    },

    async generateMeetingQTE(gameState) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }
        const prompt = this.buildMeetingQTEPrompt(gameState);
        const messages = [
            { role: 'system', content: '你是会议场景设计专家，输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];
        const text = await this.call(messages, { temperature: 1.0, max_tokens: 1500 });
        return this.parseMeetingQTEResponse(text);
    },

    // 事件缓存（避免短时间内重复生成）
    eventCache: new Map(),

    // ============ 晋升评估：AI 决定是否晋升 + 生成场景 ============
    buildPromotionPrompt(gameState) {
        const p = gameState.player;
        const currentRank = RANKS[p.rankId];
        const nextRank = RANKS[p.rankId + 1] || SECRET_RANK;

        // 生成资历对照表
        const allRanks = RANKS.map(r => `${r.name}: 资历≥${r.minSen}月`).join('\n');

        // 贵人列表
        const mentorStr = (gameState.mentors || []).map(m => {
            const tierMap = { low: '基层影响', high: '关键人物', very_high: '省级', legendary: '传说级' };
            return `- ${m.name}（${m.title}）：好感度 ${m.favor}/100，影响力 ${tierMap[m.tier] || m.tier}`;
        }).join('\n') || '（玩家暂无贵人）';

        // 计算资历完成度（百分比）
        const senPercent = Math.round((p.sen / nextRank.minSen) * 100);

        // 处分情况
        const discLevel = gameState.disciplinaryLevel || 0;
        const discDesc = ['清白', '警告', '记过', '记大过', '撤职'][discLevel] || '清白';

        return `你是《中国公务员升职模拟器》的"组织部"。你要基于玩家综合表现，决定是否给玩家晋升机会。

## 玩家状态
- 职级：${currentRank.name}（id ${currentRank.id}）
- 目标：${nextRank.name}（id ${nextRank.id}）
- 年龄：${p.age}岁
- 在当前岗位资历：${p.sen} 月 / 需要 ${nextRank.minSen} 月（**完成度 ${senPercent}%**）
- 政绩：${p.perf}（目标 ≥ ${nextRank.minPerf}）
- 人脉：${p.rel}（目标 ≥ ${nextRank.minRel}）
- 口碑：${p.rep}（目标 ≥ ${nextRank.minRep}）
- 廉洁：${p.cln}（目标 ≥ ${nextRank.minCln}）
- 心虚值：${p.guilt}
- 处分：${discDesc}
- 近期事件：${(gameState.eventHistory || []).slice(-5).map(e => e.title).join('、') || '（无）'}
- 近期选择倾向：${this.summarizeChoices(gameState)}

## 玩家的"贵人"（关键人物）
${mentorStr}

## 职级资历要求
${allRanks}

## 晋升评估规则（**宽松版本**）

### 资历门槛（重要但不是绝对）：
- 资历 < 70%：**几乎不可能**（最多"再考察"）
- 资历 70-99%：**可以晋升**（AI 决定，需其他条件合格）
- 资历 ≥ 100%：正常晋升

### 综合判断（**3 维度达标就有机会**）：
1. 资历
2. 政绩
3. 人脉
4. 口碑
5. 廉洁
6. 政治站位（无重大违纪）

### 关键加成（重要）：
- **贵人推荐**：有"关键人物"以上贵人 + 好感度 ≥ 80 → 资历要求降低 20%
- **破格提拔**：有省级/传说级贵人 + 好感度 ≥ 90 + 政绩突出 → 资历不够也能破格

### 减分项：
- 心虚值 > 60：-15% 概率（"暂缓"）
- 口碑 < 20：-15% 概率（"群众意见大"）
- 记大过处分：-30% 概率（"还在影响期"）
- 撤职：直接出局

### 不影响晋升的处分：
- 警告：不影响（累计 3 次才升级）
- 记过：不影响（累计 2 次才升级到记大过）

### 晋升概率（资历 ≥ 70% 后）：
- 全部维度优秀 + 资历足 + 有强力贵人：80-90%
- 3 维度达标 + 资历 80%+：50-70%
- 2 维度达标：30-45%
- 只有资历够：15-25%
- 无任何贵人：-10%
- 资历 < 70%：≤5%

## 输出 JSON（严格，无 markdown）
{
  "promote": true/false,
  "senPercent": ${senPercent},
  "newRankId": ${nextRank.id},
  "newRankName": "${nextRank.name}",
  "reason": "（场景描述 50-100字）",
  "leaderStatement": "（领导讲话 30-50字）",
  "options": [
    {"text": "接受组织安排", "effects": {"perf": 5, "rel": 3, "cln": 1}},
    {"text": "提出附加条件", "effects": {"perf": 3, "rel": -5, "rep": -3, "guilt": 3}},
    {"text": "婉拒这次提拔", "effects": {"perf": -3, "rel": -8, "rep": 1}}
  ]
}

## 重要
- 必须返回完整 JSON
- 不要在 JSON 外面加任何文字
- 资历 < 70% → promote: false
- 3 维度达标就给机会（不要苛求全部）`;
    },

    summarizeChoices(gameState) {
        const recent = (gameState.eventHistory || []).slice(-5);
        if (recent.length === 0) return '无明显倾向';
        const types = recent.map(e => {
            if ((e.effects?.cln || 0) > 2) return '清廉';
            if ((e.effects?.cln || 0) < -2) return '务实';
            if ((e.effects?.guilt || 0) > 0) return '留痕';
            if ((e.effects?.rel || 0) > 0) return '社交';
            return '常规';
        });
        return types.join('、');
    },

    parsePromotionResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');
        let json;
        try { json = JSON.parse(jsonStr); }
        catch (e) {
            try { json = JSON.parse(this.tryFixJSON(jsonStr)); }
            catch (e2) { throw new Error('JSON 解析失败: ' + e.message); }
        }

        if (typeof json.promote !== 'boolean') {
            throw new Error('promote 字段缺失');
        }
        if (!Array.isArray(json.options) || json.options.length < 1) {
            throw new Error('options 缺失');
        }

        if (json.promote) {
            if (typeof json.newRankId !== 'number') json.newRankId = 99;
            if (!json.newRankName) json.newRankName = RANKS[json.newRankId]?.name || '下一级';
            if (!json.reason) json.reason = '组织上经过综合考虑，决定提拔你。';
            if (!json.leaderStatement) json.leaderStatement = '希望你到新岗位后继续努力。';
        } else {
            if (!json.reason) json.reason = '这次暂不调整。';
        }

        // 验证 effects
        const validKeys = ['perf', 'rel', 'rep', 'cln', 'sen', 'guilt', 'favor'];
        // AI 经常用中文 key，做映射
        const keyMap = {
            '政绩': 'perf', '人脉': 'rel', '口碑': 'rep', '廉洁': 'cln',
            '资历': 'sen', '心虚值': 'guilt', '人心': 'guilt', '腐败': 'guilt',
            '人情': 'favor', '关系': 'rel',
        };
        json.options.forEach((opt, i) => {
            opt.text = opt.text || opt.description || opt.label || '选项 ' + (i + 1);
            let eff = opt.effects || opt.effect || opt.属性 || {};
            // 映射中文 key
            const mappedEff = {};
            for (const [k, v] of Object.entries(eff)) {
                const realKey = keyMap[k] || k;
                if (validKeys.includes(realKey)) {
                    // 兼容 "+5" 字符串
                    mappedEff[realKey] = Math.max(-15, Math.min(15, parseFloat(v) || 0));
                }
            }
            opt.effects = mappedEff;
        });

        return json;
    },

    async generatePromotion(gameState) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }
        const prompt = this.buildPromotionPrompt(gameState);
        const messages = [
            { role: 'system', content: '你是一位深谙官场升迁规则的组织部长，输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];
        const text = await this.call(messages, { temperature: 0.9, max_tokens: 1500 });
        return this.parsePromotionResponse(text);
    },

    // ============ 贵人出现：AI 动态生成关键人物 ============
    buildMentorPrompt(gameState, tier, appearAtRank) {
        const p = gameState.player;
        const currentRank = RANKS[p.rankId];

        const tierDesc = {
            low: '基层影响力（退休老领导、老同事）',
            high: '关键决策人（县委书记、市级局长）',
            very_high: '省级人物（厅局长、省级领导）',
            legendary: '传说级（退休副省级以上，元老级人物）',
        }[tier] || '关键人物';

        return `你是《中国公务员升职模拟器》的"命运"系统。游戏讽刺中国官场生态，"贵人"是仕途的关键。

## 玩家状态
- 职级：${currentRank.name}
- 年龄：${p.age}岁
- 地点：${getLocationByRank(p.rankId)}
- 属性：政绩${p.perf} | 人脉${p.rel} | 口碑${p.rep} | 廉洁${p.cln}
- 近期事件：${(gameState.eventHistory || []).slice(-3).map(e => e.title).join('、') || '（无）'}

## 任务
为玩家生成一位"贵人"（关键人物）。他/她将在玩家这个阶段出现。

## 影响力等级
${tier} - ${tierDesc}

## 贵人的信息
- name: 中文姓名（2-3字，要符合官场气质，不要用"刘强""张伟"这种烂大街名字，要稍微有个性，比如"孟宪国""顾雍和""郑慕白"）
- title: 身份/职位（具体、真实、跟当前职级相关，比如"省纪委第三巡视组副组长"）
- icon: 1 个 emoji
- desc: 出现场景描述（80-120字，说明：怎么认识 + 为什么关注你 + 暗示的"看好"信号）
- baseFavor: 初始好感度（30-70，30=冷淡/一般，50=还行，70=挺热情）
- personality: 1 句话描述性格（"话不多但点拨到位"/"爱喝茶，喜欢被人捧着"/"务实派，看能力"）

## 风格要求
- 真实官场人物，**避免脸谱化**
- 每个人都有独特的小细节（爱好、口头禅、习惯）
- desc 要有"具体场景"——在哪遇到、发生什么事
- 可以暗示一些"潜规则"（比如"他的秘书最近很忙"暗示他需要人帮忙）

## 示例（仅参考风格）
- { name: "孟宪国", title: "原任副县长（已退休）", icon: "👴", desc: "..." }
- { name: "顾雍和", title: "省纪委第三巡视组副组长", icon: "🎖️", desc: "..." }
- { name: "郑慕白", title: "市发改委副主任", icon: "🕴", desc: "..." }

## 输出 JSON（无 markdown）
{
  "name": "...",
  "title": "...",
  "icon": "...",
  "desc": "...",
  "baseFavor": 50,
  "personality": "..."
}

## 重要
- 字段必须完整
- desc 写具体场景（80-120字）
- personality 是后面维护事件会引用的，简洁有力`;
    },

    parseMentorResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');
        let json;
        try { json = JSON.parse(jsonStr); }
        catch (e) {
            try { json = JSON.parse(this.tryFixJSON(jsonStr)); }
            catch (e2) { throw new Error('JSON 解析失败: ' + e.message); }
        }

        if (!json.name) json.name = '神秘人士';
        if (!json.title) json.title = '某位领导';
        if (!json.icon) json.icon = '👤';
        if (!json.desc) json.desc = '一次偶然的相遇。';
        if (typeof json.baseFavor !== 'number') {
            json.baseFavor = 50;
        }
        json.baseFavor = Math.max(20, Math.min(80, json.baseFavor));
        if (!json.personality) json.personality = '看不透';

        return json;
    },

    async generateMentorAppear(gameState, tier, appearAtRank) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }
        const prompt = this.buildMentorPrompt(gameState, tier, appearAtRank);
        const messages = [
            { role: 'system', content: '你是命运系统，专精生成官场关键人物。输出严格的 JSON。' },
            { role: 'user', content: prompt },
        ];
        const text = await this.call(messages, { temperature: 1.2, max_tokens: 1000 });
        return this.parseMentorResponse(text);
    },

    // ============ 按职级生成 NPC 池（玩家晋升时调用）============
    buildNpcPoolPrompt(ctx) {
        const oldNpcsText = (ctx.oldNpcs || []).map(n => {
            return n.id + ' (好感 ' + n.finalFavor + ', ' + (n.inHistory ? '已退场' : '当前') + ')';
        }).join('\n');

        return `你是《中国公务员升职模拟器》的"NPC 编排师"。

## 玩家新职级
${ctx.rankName}（level ${ctx.rankId}）

## 旧 NPC（即将退场，请保留 1-2 个）
${oldNpcsText || '（无，这是新职级）'}

## 历史
近期 NPC 历史：${JSON.stringify(ctx.recentEvents || [])}

## 你的任务
为新职级生成 6 个核心 NPC（带互动剧情线）。

## 要求
1. 保留 1-2 个旧 NPC（如配偶、老同事），好感继承
2. 其他 NPC 按新职级匹配（如省部级要有省委常委、央企老板等）
3. 每个 NPC 必须有：
   - id（固定六个角色，各用一次：boss、deputy、colleague、old_pro、business、spouse）
   - name（2-3 字中文姓名）
   - title（职位）
   - icon（1 个 emoji）
   - personality（一句话描述）
   - baseFavor（40-60）
   - needs（1 句话，NPC 的诉求）
4. 关系网要真实：上下级、同事、利益相关方
5. 符合该职级：基层/中层/厅局级/省部级 风格各异

## 输出 JSON
{
  "npcs": [
    {"id": "boss", "name": "...", "title": "...", "icon": "👔", "personality": "...", "baseFavor": 50, "needs": "..."},
    ...
  ]
}`;
    },

    parseNpcPoolResponse(text) {
        const jsonStr = this.extractJSON(text);
        if (!jsonStr) throw new Error('未找到 JSON');
        let json;
        try { json = JSON.parse(jsonStr); }
        catch (e) {
            try { json = JSON.parse(this.tryFixJSON(jsonStr)); }
            catch (e2) { throw new Error('JSON 解析失败: ' + e.message); }
        }
        if (!Array.isArray(json.npcs)) throw new Error('npcs 数组缺失');
        const validIcons = /^[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{27BF}]|[\u{1F000}-\u{1F2FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F900}-\u{1F9FF}]|[\u{1FA00}-\u{1FA6F}]|[\u{1F680}-\u{1F6FF}]/u;
        return json.npcs.map((n, i) => {
            return {
                id: String(n.id || ('npc_' + i)),
                name: String(n.name || '某人'),
                title: String(n.title || '某职'),
                icon: String(n.icon || '👤'),
                personality: String(n.personality || '未知'),
                baseFavor: Math.max(20, Math.min(80, parseInt(n.baseFavor) || 50)),
                needs: String(n.needs || '合作'),
            };
        });
    },

    async generateNpcPool(ctx) {
        if (!this.isEnabled()) {
            throw new Error('AI 未启用');
        }
        const prompt = this.buildNpcPoolPrompt(ctx);
        const messages = [
            { role: 'system', content: '你是 NPC 编排师，输出严格 JSON。' },
            { role: 'user', content: prompt },
        ];
        const text = await this.call(messages, { temperature: 1.0, max_tokens: 1500 });
        return this.parseNpcPoolResponse(text);
    },

    // 缓存键（基于玩家状态哈希）
    cacheKey(gameState) {
        const p = gameState.player;
        return [
            p.rankId,
            Math.floor(p.age / 5),    // 每 5 岁一个桶
            Math.floor(p.guilt / 20), // 心虚值每 20 一个桶
            Math.floor(p.cln / 20),   // 廉洁每 20 一个桶
            p.turn,                    // 当前回合
        ].join('-');
    },

    // 检查缓存
    checkCache(gameState) {
        if (!this.cache.enabled) return null;
        const key = this.cacheKey(gameState);
        const hit = this.cache.events.find(e => e.key === key);
        return hit ? hit.event : null;
    },

    // 写入缓存
    writeCache(gameState, event) {
        const key = this.cacheKey(gameState);
        this.cache.events.push({ key, event, timestamp: Date.now() });
        if (this.cache.events.length > this.cache.maxSize) {
            this.cache.events.shift();
        }
    },
};

// ============ 智能本地事件系统（无 API 时的回退） ============

const LocalEventSelector = {
    // 给事件打标签
    getEventTags(event) {
        const tags = [];
        const text = (event.title + ' ' + (event.desc || '')).toLowerCase();

        // 职级
        if (/科员|新人|老同志|打印|签字|会议|欢迎/.test(text)) tags.push('rank:0-1');
        if (/科长|副科|局|处/.test(text)) tags.push('rank:2-5');
        if (/市长|省长|副部|中央|部/.test(text)) tags.push('rank:7+');
        tags.push('rank:any');

        // 类型
        if (/红包|回扣|宴请|协调费|暗示|收下|合作/.test(text)) tags.push('type:corruption');
        if (/老实|如实|拒绝|坚持原则|走正规/.test(text)) tags.push('type:honest');
        if (/留痕|包装|汇报|拍照|写|材料/.test(text)) tags.push('type:retention');
        if (/群众|上访|反映|投诉|诉求/.test(text)) tags.push('type:petition');
        if (/同事|领导|下属|上级|秘书|局长|关系/.test(text)) tags.push('type:relation');
        if (/家庭|爱人|孩子|健康|父母|妻子|丈夫/.test(text)) tags.push('type:family');
        if (/项目|工程|招商|规划|审批|盖章/.test(text)) tags.push('type:project');
        if (/会议|讲话|学习|文件|精神/.test(text)) tags.push('type:meeting');
        if (/身体|健康|体检|病|累|疲劳/.test(text)) tags.push('type:health');
        if (/巡视|检查|暗访|纪委|审计|举报/.test(text)) tags.push('type:inspection');
        if (/命运|梦|回忆|深夜|凌晨|照片/.test(text)) tags.push('type:flavor');

        return tags;
    },

    // 根据玩家状态加权
    scoreEvent(event, gameState) {
        const tags = this.getEventTags(event);
        let score = 1.0;

        // 职级匹配
        const rank = gameState.player.rankId;
        if (tags.includes('rank:' + rank)) score *= 2.0;
        if (rank === 0 && tags.includes('rank:0-1')) score *= 1.5;
        if (rank >= 2 && rank <= 5 && tags.includes('rank:2-5')) score *= 1.5;
        if (rank >= 7 && tags.includes('rank:7+')) score *= 1.5;

        // 状态加权
        const p = gameState.player;
        if (p.guilt > 50 && tags.includes('type:inspection')) score *= 2.5;
        if (p.cln < 30 && tags.includes('type:corruption')) score *= 1.5;
        if (p.rep < 30 && tags.includes('type:petition')) score *= 1.5;
        if (p.rel < 30 && tags.includes('type:relation')) score *= 1.5;
        if (p.age >= 55 && tags.includes('type:flavor')) score *= 2.0;
        if (p.age >= 50 && tags.includes('type:health')) score *= 1.5;

        // 避免重复：最近 5 个事件降低权重
        const recentTitles = gameState.eventHistory.slice(-5).map(e => e.title);
        if (recentTitles.includes(event.title)) score *= 0.1;
        if (recentTitles.includes(event.title)) score *= 0.0; // 完全相同的最近 5 个不抽

        // 标签重复惩罚
        const recentTags = gameState.eventHistory.slice(-3)
            .flatMap(e => this.getEventTags(e));
        const overlap = tags.filter(t => recentTags.includes(t)).length;
        score *= Math.max(0.2, 1 - overlap * 0.3);

        return score;
    },

    // 选一个事件
    selectEvent(gameState) {
        // 优先剧情过场事件
        const storyEvents = this.getStoryEvents(gameState);
        if (storyEvents.length > 0 && Math.random() < 0.4) {
            return storyEvents[0];
        }

        // 加权抽取
        const candidates = EVENTS.map(e => ({ event: e, score: this.scoreEvent(e, gameState) }));
        const totalScore = candidates.reduce((s, c) => s + c.score, 0);

        let r = Math.random() * totalScore;
        for (const c of candidates) {
            r -= c.score;
            if (r <= 0) return c.event;
        }
        return candidates[0].event;
    },

    // 剧情过场事件
    getStoryEvents(gameState) {
        const events = [];
        const p = gameState.player;

        if (gameState.recentEvents.justPromoted) {
            events.push({
                id: 'story_promoted',
                title: '履新第一天',
                desc: `你刚刚晋升为 <b>${RANKS[p.rankId].name}</b>。<br><br>新办公室还没收拾好，前任留了一堆文件，还有一盆半死不活的绿萝。<br><br>秘书老周端着茶杯过来：<span class="quote">"领导，您的第一件事是？"</span>`,
                choices: [
                    { text: '【务实】先看文件，了解分管工作', effects: { perf: 5, rep: 3, rel: 1 } },
                    { text: '【拉关系】请办公室同事吃顿饭', effects: { rel: 8, cln: -2 } },
                    { text: '【表态】在班子会上发言表忠心', effects: { perf: 3, guilt: 4 } },
                ],
            });
        }

        if (gameState.recentEvents.aboutToRetire) {
            events.push({
                id: 'story_retire',
                title: '退休前的沉思',
                desc: '你站在窗前，看着楼下的车水马龙。桌上的日历翻到了最后一页。<br><br><span class="quote">"再过几个月就退了……"</span>你想起刚入职那天的自己，那件藏蓝色的夹克，那个别在胸前的工牌。',
                choices: [
                    { text: '【写回忆录】把经验教训整理成册', effects: { rep: 8, cln: 2 } },
                    { text: '【安排后路】联系下家单位', effects: { rel: 5, favor: 5 } },
                    { text: '【站好最后一班岗】开始摆烂', effects: { perf: -5, rep: -3 } },
                ],
            });
        }

        if (p.guilt >= 70 && Math.random() < 0.5) {
            events.push({
                id: 'story_anxiety',
                title: '深夜惊醒',
                desc: '凌晨三点，你从噩梦中惊醒。梦里纪委的人敲你家门。<br><br>你摸了摸额头，全是冷汗。<br><br>桌上那个<span class="highlight">装着茅台的袋子</span>还在角落里放着，像一颗定时炸弹。',
                choices: [
                    { text: '【处理】连夜把"问题物品"清理掉', effects: { guilt: -15, cln: -3 } },
                    { text: '【自首】明天去找纪检主动交代', effects: { cln: 5, perf: -10, guilt: -20 } },
                    { text: '【装作没事】翻身继续睡', effects: { guilt: 5, rep: -2 } },
                ],
            });
        }

        if (gameState.recentEvents.justInspected && Math.random() < 0.6) {
            events.push({
                id: 'story_after_inspection',
                title: '巡视组走了',
                desc: '巡视组撤了。你的办公室又恢复了平静。<br><br>但墙上那个钉子——原来挂着你和某位老板的合影——现在空空如也。<br><br>同事小赵悄悄问：<span class="quote">"领导，咱们以后还……？"</span>',
                choices: [
                    { text: '【收敛】以后规矩点', effects: { cln: 5, guilt: -10 } },
                    { text: '【打哈哈】该咋样咋样', effects: { guilt: 5, rep: -2 } },
                    { text: '【转移战线】换个更隐蔽的方式', effects: { guilt: 3, perf: 2 } },
                ],
            });
        }

        return events;
    },
};

// 导出
window.AIProvider = AIProvider;
window.LocalEventSelector = LocalEventSelector;

// 立即从 localStorage 加载用户配置（多种方式确保生效）
try {
    AIProvider.init();
    AIProvider.loadConfig();  // 二次保险
} catch (e) {}

// 兼容旧名
window.AI = AIProvider;