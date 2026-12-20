from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for width,height in [(1440,900),(390,844)]:
        page=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        page.route('http://game.test/**',lambda route: route.fulfill(path=Path(route.request.url.split('game.test/')[1] or 'index.html')))
        page.set_default_timeout(2000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://game.test/')
        def b(act):return page.locator('[data-act="radio-'+act+'"]')
        def hit(act):b(act).click()
        def snap(label):
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path='/tmp/'+label+str(width)+'.png',full_page=True)
        snap('night-home')
        hit('open')
        hit('fresh')
        snap('night')
        for t in range(24):
            if b('keep').count():hit('keep' if b('keep').is_enabled() else 'break')
            hit('go'+str(t%2))
            if b('inspect').is_enabled():hit('inspect')
            if t==0:
                snap('scene')
                page.reload()
                hit('open')
                hit('play')
                assert not b('inspect').is_enabled()
            for k in range(4):
                action='pick'+str(k)
                if b(action).count() and b(action).is_enabled():
                    hit(action)
                    break
            hit('step')
            if t%8==7:
                snap('hearing'+str(t))
                hit('rule'+str([1,2,0][t//8]))
            if t%4==3:
                for k in [0,1]:
                    while b('add'+str(k)).is_enabled():hit('add'+str(k))
                if t==3:snap('budget')
                hit('vote')
                hit('step')
        snap('night-end')
        hit('book')
        assert page.locator('article').count()==27
        assert not errors,errors
        print(width,'night passed')
        page.close()
