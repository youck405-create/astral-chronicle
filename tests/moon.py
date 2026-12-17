"""Play the first turn of the lunar deck and verify the field on small screens."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),headless=True)
    a=browser.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
    errors=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    a.set_default_timeout(5500)
    a.goto(os.environ['GAME_URL'])
    def tap(s):a.locator(s).first.tap()
    def do(k,v=None):tap(f'[data-do="{k}"]'+('' if v is None else f'[data-value="{v}"]'))
    def snap(n):
        if os.getenv('SCREENSHOTS'):a.screenshot(path=os.path.join(os.environ['SCREENSHOTS'],n+'.png'))
    def enter():
        if a.locator('#begin').is_disabled():tap('#splash')
        tap('#begin')
    enter();tap('#edit');do('presets');do('preset',3);do('apply')
    tap('#depart');do('stage',0)
    assert a.locator('#allyMoon').is_visible() and not a.locator('#enemyMoon').is_visible()
    assert '剩 1 回合' in a.locator('#allyMoon').inner_text()
    a.wait_for_timeout(1450);snap('rise')
    tap('#allyMoon')
    assert '噬月狼衛' in a.locator('#content').inner_text()
    tap('#close');tap('[data-card=lycan]')
    assert '開局引月' in a.locator('.book').inner_text()
    snap('lycan');do('fund');do('summon','lycan,1')
    assert a.locator('#ally [data-lunar]').count()==1
    for w,h in [(320,640),(412,915),(1280,860),(360,780)]:
        a.set_viewport_size({'width':w,'height':h})
        snap('moon'+str(w))
        assert a.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth&&
            document.querySelector('#go').getBoundingClientRect().bottom<=innerHeight&&
            document.querySelectorAll('#ally > .unit,#ally > .slot').length===9&&
            document.querySelector('#allyMoon').scrollWidth<=document.querySelector('#allyMoon').clientWidth""")
    tap('#rate');tap('#rate');tap('#go');tap('[data-attack]')
    a.wait_for_function("document.getElementById('round').textContent.includes('2')&&!document.getElementById('go').disabled")
    assert not a.locator('#allyMoon').is_visible()
    tap('[data-card=night]');do('cast');tap('#go');tap('[data-attack]')
    a.wait_for_function("document.getElementById('round').textContent.includes('3')&&!document.getElementById('go').disabled")
    assert '剩 3 回合' in a.locator('#allyMoon').inner_text()
    a.reload();enter();tap('#depart');do('stage',0)
    assert '剩 3 回合' in a.locator('#allyMoon').inner_text()
    assert not errors,errors
    print('Hero field, card details, timing, SET, reload and phone viewports OK')
    browser.close()
