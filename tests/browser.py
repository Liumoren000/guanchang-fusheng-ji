from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for w,h in [(1440,900),(390,844)]:
        page = browser.new_page(viewport=dict(width=w,height=h), reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('http://game.test/**',lambda route: route.fulfill(path=Path(route.request.url.split('game.test/')[1] or 'index.html')))
        page.set_default_timeout(2000)
        page.goto('http://game.test/')
        page.evaluate('document.fonts.ready')
        def click(action):
            page.click('[data-act="'+action+'"]')
        def shot(name):
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=f'/tmp/{name}{w}.png',full_page=True)
        shot('title')
        click('help')
        click('close')
        click('new')
        page.click('form button')
        shot('desk')
        click('people')
        click('visit0')
        click('pick0')
        page.reload()
        click('resume')
        assert page.locator('.receipt').count()
        click('next')
        for i in range(23):
            page.locator('.choice:enabled').first.click()
            click('next')
        shot('final')
        click('log')
        assert page.locator('article').count()==24
        click('close')
        click('gallery')
        assert page.locator('article').count()==7
        assert not errors,errors
        page.close()
        print(w,'passed')
