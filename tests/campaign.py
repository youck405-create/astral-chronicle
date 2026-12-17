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
    def read():return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v3'))")
    def state():return read()['state']
    def use(id,cell):
        tap(f'[data-card="{id}"]');tap(f'[data-value="{id},{cell}"]')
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
    assert a.locator('h1').inner_text()=='星界編年史'
    assert '星界爭霸' in a.locator('#stage').inner_text()
    for name in ['holy','moon','beast','crystal']:
        tap('[data-do="tab"][data-value="'+name+'"]')
        assert a.locator('[data-do="pick"].item').count()==4
        tap('[data-do="pure"]')
        if name=='crystal':snap("crystal")
    tap('[data-do="apply"]')
    assert read()['profile']['deck']==['mage','frost','tide','sage']
    use('frost',8)
    tap('#spell')
    snap("magic")
    tap('[data-value="return,1"]')
    assert state()['pending']==['slime']
    tap('#undo');tap('#undo')
    tap('#deck')
    tap('[data-value="holy"][data-do="tab"]');tap('[data-do="pure"]')
    tap('[data-do="pick"][data-value="marshal"]');tap('[data-do="pick"][data-value="oracle"]')
    tap('[data-value="beast"][data-do="tab"]');tap('[data-do="pick"][data-value="sprite"]')
    tap('[data-value="crystal"][data-do="tab"]');tap('[data-do="pick"][data-value="mage"]')
    tap('[data-do="apply"]')
    assert read()['profile']['deck']==['knight','cleric','sprite','mage']
    assert a.locator('#ally [data-pos]').all_text_contents()==['前排 1','前排 2','前排 3','中排 4','中排 5','中排 6','後排 7','後排 8','後排 9']
    assert a.locator('#enemy [data-pos]').evaluate_all('els=>els.map(e=>Number(e.dataset.pos))')==list(range(9,0,-1))
    tap('#rate');tap('#rate')
    tap('#sound');tap('#sound')
    tap('[data-slot="0"]');tap('[data-value="sprite,0"]')
    assert state()['sp']==1
    tap('.ally .unit');tap('[data-do="move"][data-value="3,8"]')
    assert state()['units'][-1]['cell']==8
    tap('#undo');tap('#undo')
    assert state()['sp']==3 and a.locator('#go').is_disabled()
    use('knight',1)
    tap('#go')
    assert a.locator('#reset').is_disabled()
    a.reload()
    assert state()['round']==1 and state()['units'][-1]['hp']==38
    a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    a.wait_for_function('!!navigator.serviceWorker.controller')
    ctx.set_offline(True)
    a.reload()
    assert a.locator('#go').is_enabled() and state()['sp']==0
    assert a.evaluate('Promise.all(["assets/cards.webp","assets/empires.webp","assets/sky.webp"].map(async name=>{let im=new Image();im.src=name;await im.decode();return im.width>0})).then(xs=>xs.every(Boolean))')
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
            id=team[(r-1)%4]
            first={'knight':[1,0,2],'sprite':[4,3,5],'cleric':[7,6,8],'mage':[7,6,8]}[id]
            occupied=[u['cell'] for u in s['units'] if u['side']==0]
            if not (stage==0 and r==1) and s['sp']>=(3 if id in ['knight','mage'] else 2) and len(occupied)<9:
                use(id,next(i for i in first+list(range(9)) if i not in occupied))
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
    a.evaluate("localStorage.setItem('astral.campaign.v3','bad')")
    a.reload()
    assert state()['stage']==0 and a.locator('#go').is_disabled()
    a.emulate_media(reduced_motion='reduce')
    use('knight',1)
    tap('#go')
    a.wait_for_function('!document.querySelector("#go").disabled')
    assert state()['round']==2
    check()
    print('Invalid save recovery and reduced motion: OK',flush=True)
    b.close()
