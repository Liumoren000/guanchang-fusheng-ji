from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.on('dialog', lambda d: d.accept())
    page.add_init_script("""{
        const timer = window.setTimeout;
        const interval = window.setInterval;
        window.setInterval = (fn, ms) => interval(fn, ms === 1000 ? 15 : ms);
        window.setTimeout = (callback, ms, ...args) => timer(callback, Math.min(ms, 5), ...args);
        let seed = 33;
        Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    }""")
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'
    page.goto(base+'setup.html')
    assert not page.input_value('#api-key')
    page.goto(base+'index.html')
    page.click('#start-btn', timeout=2000)
    page.click('#save-btn')
    page.reload()
    page.click('#continue-btn', timeout=2000)
    assert page.inner_text('#event-title') == '欢迎加入体制'
    result = page.evaluate("""async () => {
        let idle = 0;
        const seen = new Set();
        while (!Game.state.ending && idle < 80 && seen.size < 500) {
            const modal = document.querySelector('#special-event-modal.active');
            const box = modal || document.querySelector('#event-choices');
            const btn = [...box.querySelectorAll('button:enabled')].find(b=>b.offsetWidth);
            if (btn && !btn.dataset.testClicked) {
                btn.dataset.testClicked = '1';
                seen.add(btn);
                btn.click();
                idle = 0;
            } else idle++;
            await new Promise(r=>setTimeout(r,5));
        }
        const {turn, age, rankId} = Game.state.player;
        return [turn, age, rankId, Game.state.ending, document.body.innerText.slice(-350)];
    }""")
    print(result if errors or not result[3] else result[:4], errors[:2])
    assert not errors and result[:2] == [152, 60] and result[3]
    page.reload()
    assert page.evaluate("""async () => {
        Game.startGame();
        const p = Game.state.player;
        const saved = JSON.stringify(Game.state);
        const recent = Game.state.eventHistory;
        for (let i=0; i<40; i++) {
            const event = Game.getFallbackEvent();
            if (recent.slice(-8).some(e=>e.title===event.title) || event.choices.length<2) return false;
            recent.push(event);
        }
        localStorage.setItem('guanchang_save', saved);
        if (!Game.load() || !Game.currentEvent) return false;
        Object.assign(Game.state.player, {rankId:4, sen:300, perf:90, rel:90, rep:90, cln:90});
        await Game.activateNpcPoolForRank(4);
        Game.state.player._npcFavor.boss = 0;
        Game.renderContacts();
        const boss = document.querySelector('[data-npc="boss"]').innerText;
        if (!boss.includes('马局长') || !boss.includes('冷淡 0/100')) return false;
        Object.assign(AIProvider.config, {enabled:true, authType:'none', apiKey:'', interval:1});
        if (!AIProvider.isEnabled()) return false;
        AIProvider.generatePromotion = async () => ({promote:false, reason:'复核'});
        await Game.checkPromotion();
        if (!document.querySelector('#promotion-continue')) return false;
        let calls = 0;
        AIProvider.generateEvent = async () => {calls++; throw Error('offline')};
        const event = await Game.fetchEvent();
        if (calls !== 1 || event.choices.length < 2) return false;
        Object.assign(AIProvider.config, {enabled:false, apiKey:'test', authType:'bearer'});
        AIProvider.saveConfig();
        Game.startGame();
        return !AIProvider.isEnabled();
    }""")
    page.reload()
    assert page.evaluate("""async () => {
        Game.startGame();
        const p = Game.state.player;
        Object.assign(p, {turn:9, rankId:2, money:0, guilt:0, cln:80});
        Math.random = () => 0;
        Game.nextTurn = () => {};
        const offer = Game.economicEvent();
        await Game.handleChoice(offer, offer.choices[1]);
        if (p.money !== 3000 || p.guilt !== 2 || p.cln !== 79 || Game.state.totalBribes !== 3000) return false;
        p.money = 100000;
        const transaction = Game.economicEvent();
        await Game.handleChoice(transaction, transaction.choices.at(-1));
        if (p.rankId !== 3 || p.money !== 0 || p.guilt !== 22) return false;
        p.money = 10000;
        const failed = Game.economicEvent();
        const rolls = [0.99, 0];
        Math.random = () => rolls.shift() ?? 0;
        await Game.handleChoice(failed, failed.choices[1]);
        return Game.state.ending === 'dismissed' && p.money === 0;
    }""")
    page.reload()
    page.click('#test-mode-btn')
    page.click('[data-event="10个事件"]')
    assert page.is_visible('#test-10-ok')
    assert not errors, errors
    server.shutdown()
    browser.close()
