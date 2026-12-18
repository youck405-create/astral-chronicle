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
    enter();tap('#edit');do('presets');do('preset',5)
    assert '不疊加' in a.locator('#moonPreview').inner_text()
    do('presets');do('preset',3)
    assert '不疊加' in a.locator('#moonPreview').inner_text()
    do('apply')
    tap('#depart');do('route',0);do('stage',0);do('loadout');do('start',0)
    assert a.locator('#allyMoon').is_visible() and not a.locator('#enemyMoon').is_visible()
    assert '剩 1 回合' in a.locator('#allyMoon').inner_text()
    a.wait_for_timeout(1450);snap('rise')
    tap('#allyMoon')
    assert '不疊加' in a.locator('#content').inner_text()
    tap('#close');tap('[data-card=lycan]')
    assert a.locator('.book [data-kind=開場技能]').count()==1
    assert '月下先鋒' in a.locator('.book [data-kind=開場技能]').inner_text()
    assert '引月' in a.locator('.book [data-kind=特殊技能]').inner_text()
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
    assert a.locator('#order .ally b').inner_text()=='7'
    tap('[data-card=night]');do('cast');tap('#go');tap('[data-attack]')
    a.wait_for_function("document.getElementById('round').textContent.includes('3')&&!document.getElementById('go').disabled")
    assert '剩 3 回合' in a.locator('#allyMoon').inner_text()
    assert a.locator('#order .ally b').inner_text()=='14'
    a.reload();enter();tap('#depart');do('resume')
    assert '剩 3 回合' in a.locator('#allyMoon').inner_text()
    a.evaluate('''()=>{
      const k='astral.campaign.v5',d=JSON.parse(localStorage[k]),G=Astral;
      const s=G.start(0,G.presets[5].deck);s.deck=['witch','archer','duchess'];s.sp=20;s.levels.moon=3;
      const w=G.deploy(s,'witch',4);s.played=null;const t=G.deploy(s,'archer',8);
      w.hp-=5;t.hp-=1;s.queue=[w.uid,t.uid];d.state=s;d.history=[];localStorage[k]=JSON.stringify(d)
    }''')
    a.reload();enter();tap('#depart');do('resume')
    assert '剩 1 回合' in a.locator('#allyMoon').inner_text()
    do('activate')
    a.wait_for_function("document.querySelector('#allyMoon').innerText.includes('剩 3 回合') && !document.querySelector('#go').disabled")
    assert a.locator('#ally .life').all_text_contents()==['22 / 24','19 / 19']
    assert a.locator('#order .ally b').inner_text()=='9'
    tap('#ally .unit');assert '鎖月' in a.locator('.book').inner_text()
    snap('lock64')
    assert not errors,errors
    print('Hero field, card details, timing, SET, reload and phone viewports OK')
    browser.close()
