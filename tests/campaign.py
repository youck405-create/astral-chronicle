from playwright.sync_api import sync_playwright
import os

# Use a fresh browser profile, never the player's own saves.
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME"),headless=True)
    ctx=b.new_context(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    a=ctx.new_page()
    errors=[]
    a.on("pageerror",lambda e:errors.append(str(e)))
    a.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    a.set_default_timeout(7000)
    a.goto(os.getenv("GAME_URL","http://127.0.0.1:8080/"))
    def tap(sel):a.locator(sel).first.tap()
    def read():return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v2'))")
    def state():return read()['state']
    def use(id,row):
        tap(f'[data-card="{id}"]');tap(f'[data-value="{id},{row}"]')
    def snap(f):
        if os.environ.get('SCREENSHOTS'):
            a.screenshot(path=os.path.join(os.environ['SCREENSHOTS'],f+'.png'))
    def check():
        assert not errors,errors
        assert a.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#go").getBoundingClientRect().bottom<=innerHeight')
    assert a.locator('#go').is_disabled()
    tap('#map')
    assert a.locator('#content button:disabled').count()==4
    tap('#close')
    tap('#deck')
    tap('[data-value="mage"]');tap('[data-value="archer"]')
    tap('[data-do="apply"]')
    assert 'archer' in read()['profile']['deck']
    tap('#deck');tap('[data-value="archer"]');tap('[data-value="mage"]');tap('[data-do="apply"]')
    tap('#rate');tap('#rate')
    tap('#sound');tap('#sound')
    tap('[data-slot="0"]');tap('[data-value="sprite,0"]')
    assert state()['sp']==1
    tap('.ally .unit');tap('[data-do="move"]')
    assert state()['units'][-1]['row']==1
    tap('#undo');tap('#undo')
    assert state()['sp']==3 and a.locator('#go').is_disabled()
    use('knight',0)
    tap('#go')
    assert a.locator('#reset').is_disabled()
    a.reload()
    assert state()['round']==1 and state()['units'][-1]['hp']==38
    a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    a.wait_for_function('!!navigator.serviceWorker.controller')
    ctx.set_offline(True)
    a.reload()
    assert a.locator('#go').is_enabled() and state()['sp']==0
    assert a.evaluate('Promise.all(["assets/cards.webp","assets/sky.webp"].map(async name=>{let im=new Image();im.src=name;await im.decode();return im.width>0})).then(xs=>xs.every(Boolean))')
    print('Offline reload, undo, deck, audio, move, interruption: OK',flush=True)
    check()
    for stage in range(5):
        assert state()['stage']==stage
        while not state()['result']:
            s=state()
            r=s['round']
            assert r<20
            if stage==4 and r==1:snap('boss')
            team=['knight','cleric','sprite','mage']
            id=team[(r-1)%4];row=int(id in ['cleric','mage'])
            if not (stage==0 and r==1) and s['sp']>=(3 if id in ['knight','mage'] else 2) and len([u for u in s['units'] if u['side']==0 and u['row']==row]) < [3,2][row]:
                use(id,row)
            if r==3:
                tap('#spell');tap('[data-value="ward"]')
                if stage==4:snap('eclipse')
            check()
            tap('#go')
            a.wait_for_function('!document.querySelector("#go").disabled',timeout=10000)
            assert state()['round']==r+1 or state()['result']
            if stage==2 and r==2:
                expected=state();a.reload();assert expected==state()
            check()
        print(stage+1,state()['round'],state()['result'],read()['profile']['best'],flush=True)
        assert state()['result']=='win'
        if stage<4:tap('[data-do="start"][data-value="'+str(stage+1)+'"]')
    snap('win')
    tap('[data-do="map"]')
    assert a.locator('#content button:disabled').count()==0
    tap('[data-value="3"]');tap('[data-do="start"]')
    use("sprite",0);tap('#go')
    a.wait_for_function('!document.querySelector("#go").disabled')
    assert state()['result']=='loss'
    tap('[data-do="start"]')
    assert state()['result']==None and state()['sp']==3
    assert len(read()['profile']['best'])==5
    tap('#log');tap('#close')
    check()
    print('Defeat, restart and best scores: OK',flush=True)
    # A broken save should not prevent access to the first battle.
    a.evaluate("localStorage.setItem('astral.campaign.v2','bad')")
    a.reload()
    assert state()['stage']==0 and a.locator('#go').is_disabled()
    a.emulate_media(reduced_motion='reduce')
    use('knight',0)
    tap('#go')
    a.wait_for_function('!document.querySelector("#go").disabled')
    assert state()['round']==2
    check()
    print('Invalid save recovery and reduced motion: OK',flush=True)
    b.close()
