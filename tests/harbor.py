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
    def read(): return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v5'))")
    def close(): tap('#close')
    assert a.locator('main').is_hidden() and a.locator('#harbor').is_hidden()
    a.wait_for_timeout(400)
    if a.locator('#unmute').is_visible():tap('#unmute')
    a.wait_for_function("window.notes>2 && window.player.state==='running' && Voyage.position()!==null")
    first=a.evaluate('window.notes')
    a.wait_for_function("Voyage.position()>6 && window.notes>25",timeout=8500)
    assert a.evaluate('window.notes')>first
    a.locator('#begin:enabled').wait_for(timeout=12500)
    a.wait_for_timeout(950)
    assert a.locator('button:visible').all_text_contents()==['開始遊戲']
    if os.getenv('SCREENSHOTS'): a.screenshot(path=os.path.join(os.getenv('SCREENSHOTS'),'ready.png'))
    tap('#begin')
    a.wait_for_function("window.notes>10 && window.player.state==='running'")
    assert a.locator('#concourse button').count()==3
    for w,h in [(320,640),(390,844),(412,915),(1280,860),(360,780)]:
        a.set_viewport_size({'width':w,'height':h})
        assert a.evaluate("""[...document.querySelectorAll('#harbor button')].every(e=>{
          const r=e.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.width>0
        })"""),(w,h)
    tap('#jukebox');do('audio','music');do('audio','sound')
    assert not read()['profile']['music'] and not read()['profile']['sound']
    close();tap('#jukebox');do('audio','sound');do('audio','music');close()
    tap('#passport')
    heroes=a.evaluate('Astral.heroes')
    assert a.locator('.portraits button').count()==len(heroes)
    do('avatar',heroes[-1]);assert read()['profile']['avatar']==heroes[-1]
    tap('#edit');do('atlas')
    ids=set()
    for k in a.evaluate('Object.keys(Astral.groups)'):
        do('browse',k)
        ids.update(a.locator('.scan').evaluate_all("els=>els.map(e=>e.dataset.value.split(',')[1])"))
        assert 'undefined' not in a.locator('#content').inner_text()
    assert ids==set(a.evaluate('Astral.pool')),ids
    do('browse','holy');do('peek','atlas,oracle')
    assert a.locator('.numbers b').count()==6 and '後排限定' in a.locator('.book').inner_text()
    do('backList');do('peek','atlas,dawn');assert 'SET' in a.locator('#content').inner_text()
    do('backList');do('souls');assert a.locator('#content .item').count()==36
    close()
    tap('#private');do('join');close()
    tap('#depart');assert a.locator('[data-do=route]').count()==4;do('route',0);do('stage',0);do('loadout');do('start',0)
    assert not a.locator('main #deck').count()
    assert a.locator('#slots i').count()==5 and a.locator('#slots .next').count()==1
    tap('#meter')
    initial=read()['state']
    assert '聖光供給' in a.locator('[data-value="levels,oracle"]').inner_text()
    do('peek','levels,oracle')
    assert '補給' in a.locator('.book').inner_text() and '4 SP' in a.locator('.bill').inner_text()
    do('backList');close();assert read()['state']==initial
    tap('[data-card=oracle]');do('fund');do('summon','oracle,8')
    saved=read()['state']
    tap('#home');assert '續戰' in a.locator('#depart').inner_text()
    tap('#edit');do('presets');do('preset',12);do('apply')
    assert read()['state']==saved and read()['profile']['deck']!=saved['deck']
    tap('#replay');tap('#splash');tap('#begin');tap('#depart');do('resume')
    assert a.locator('#ally .unit').count()==1 and read()['state']==saved
    a.emulate_media(reduced_motion='reduce')
    a.reload();tap('#begin')
    assert a.locator('#harbor').is_visible()
    assert read()['profile']['avatar']==heroes[-1] and read()['state']==saved
    assert not errors,errors
    print('Intro, music, three menus, hero avatars, deck lock, atlas, previews and campaign preservation OK')
    browser.close()
