"""Exercise the title, audio graph, starport facilities and read-only card previews."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),headless=True)
    a=browser.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
    errors=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    a.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    a.add_init_script("""window.notes=0;
        window.AudioContext=class extends AudioContext{
          createOscillator(){window.player=this;window.notes++;return super.createOscillator()}
        }""")
    a.set_default_timeout(5000)
    a.goto(os.getenv('GAME_URL','http://127.0.0.1:8080/'))
    def tap(s): a.locator(s).first.tap()
    def do(k,v=None): tap(f'[data-do="{k}"]'+('' if v is None else f'[data-value="{v}"]'))
    def port(k): tap(f'[data-port="{k}"]')
    def read(): return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v4'))")
    def close(): tap('#close')
    assert a.locator('main').is_hidden() and a.locator('#harbor').is_hidden()
    a.locator('#begin:enabled').wait_for(timeout=12500)
    a.wait_for_timeout(950)
    assert a.locator('button:visible').all_text_contents()==['開始遊戲']
    if os.getenv('SCREENSHOTS'): a.screenshot(path=os.path.join(os.getenv('SCREENSHOTS'),'ready.png'))
    tap('#begin')
    a.wait_for_function("window.notes>10 && window.player.state==='running'")
    assert a.locator('#concourse button').count()==7
    for w,h in [(320,640),(390,844),(412,915),(1280,860),(360,780)]:
        a.set_viewport_size({'width':w,'height':h})
        assert a.evaluate("""[...document.querySelectorAll('#harbor button')].every(e=>{
          const r=e.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.width>0
        })"""),(w,h)
    tap('#jukebox');do('audio','music');do('audio','sound')
    assert not read()['profile']['music'] and not read()['profile']['sound']
    close();tap('#jukebox');do('audio','sound');do('audio','music');close()
    tap('#guide');do('lesson',-1);do('lesson',1);do('lesson',2);do('lesson',3);do('port')
    tap('#atlas')
    ids=set()
    for k in a.evaluate('Object.keys(Astral.groups)'):
        do('browse',k)
        ids.update(a.locator('.scan').evaluate_all("els=>els.map(e=>e.dataset.value.split(',')[1])"))
        assert 'undefined' not in a.locator('#content').inner_text()
    assert ids==set(a.evaluate('Astral.pool')),ids
    do('browse','holy');do('peek','atlas,oracle')
    assert a.locator('.numbers b').count()==6 and '後排限定' in a.locator('.book').inner_text()
    do('backList');do('peek','atlas,dawn');assert 'SET' in a.locator('#content').inner_text()
    do('backList');do('souls');assert a.locator('#content .item').count()==8
    close()
    port('supply');do('claim');assert a.locator('[data-do=claim]').is_disabled();close()
    port('shop');do('avatar','sprite');assert read()['profile']['avatar']=='sprite';close()
    tap('#passport');do('avatar','oracle');close()
    port('talk');do('talk',0);assert '圖鑑' in a.locator('#content').inner_text();close()
    port('guild');do('guild','holy');assert read()['profile']['guild']=='holy';close()
    port('file');assert a.locator('[data-do=replace]').count()==15;close()
    tap('#boarding');assert a.locator('[data-do=stage]').count()==5;close()
    tap('#depart');tap('#meter')
    initial=read()['state']
    assert '聖光供給' in a.locator('[data-value="levels,oracle"]').inner_text()
    do('peek','levels,oracle')
    assert '補給' in a.locator('.book').inner_text() and '4 SP' in a.locator('.bill').inner_text()
    do('backList');close();assert read()['state']==initial
    tap('[data-card=oracle]');do('fund');do('summon','oracle,8')
    saved=read()['state']
    tap('#home');assert a.locator('#depart').inner_text()=='繼續旅程'
    for place,index in [('arena',2),('league',0)]:
        port(place);do('trip',f'{place},{index}')
        assert a.locator('main').is_visible() and read()['state']==saved
        tap('#home');do('port');assert read()['state']==saved
    tap('#replay');tap('#splash');tap('#begin');tap('#depart')
    assert a.locator('#ally .unit').count()==1 and read()['state']==saved
    a.emulate_media(reduced_motion='reduce')
    a.reload();tap('#begin')
    assert a.locator('#harbor').is_visible()
    assert not errors,errors
    print('Intro, music, seven facilities, atlas, previews and campaign preservation OK')
    browser.close()
