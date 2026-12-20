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
        click('job2')
        click('field0')
        page.reload()
        click('resume')
        assert page.locator('.selected').count()==1
        click('field1')
        click('confirm')
        click('people')
        click('visit0')
        click('pick0')
        page.reload()
        click('resume')
        assert page.locator('.receipt').count()
        click('next')
        plans={4:[0,2],9:[1,3],12:[2,4],17:[1,2,0],20:[0,1,2]}
        for i in range(1,24):
            if i%4==0:click('job2')
            if i in plans:
                shot('field'+str(i))
                click('field'+str(plans[i][0]))
                click('undo')
                for step in plans[i]:click('field'+str(step))
                click('confirm')
                assert page.locator('.brief').count()
            page.locator('.choice:enabled').first.click()
            if i%4==3:
                if i==3:
                    page.reload()
                    click('resume')
                    shot('report')
                    click('revise')
                    page.locator('.choice:enabled').first.click()
                click('report1' if i==3 else 'report2')
            if i==5:assert '荣誉复查' in page.inner_text('body')
            assert '综合办内参' in page.inner_text('body')
            click('next')
        shot('final')
        assert '十三号的来信' in page.inner_text('body')
        click('log')
        assert page.locator('article').count()==24
        click('close')
        click('gallery')
        assert page.locator('article').count()==7
        click('close')
        click('radio-open')
        click('radio-carry')
        assert page.locator('.linecall').count()==2
        click('home')
        click('resume')
        assert '十三号的来信' in page.inner_text('body')
        assert not errors,errors
        page.close()
        print(w,'passed')
