"""Use a fresh, isolated mobile Chromium profile for each run."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),headless=True)
    ctx=b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
    a=ctx.new_page()
    errors=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    a.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    a.set_default_timeout(5500)
    a.goto(os.getenv('GAME_URL','http://127.0.0.1:8080/'))
    def tap(sel): a.locator(sel).first.tap()
    def do(name,v=None): tap(f'[data-do="{name}"]'+('' if v is None else f'[data-value="{v}"]'))
    def read(): return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v4'))")
    def state(): return read()['state']
    def snap(n):
        if os.getenv('SCREENSHOTS'):
            a.screenshot(path=os.path.join(os.getenv('SCREENSHOTS'),n+'.png'))
    def wait():
        a.wait_for_function("!document.querySelector('#go').disabled",timeout=18000)
        assert not errors,errors
    def step():
        tap('#go' if a.locator('#go').is_visible() else '[data-attack]')
        if a.locator('[data-do=battle]').is_visible(): do('battle')
        wait()
    def sample(n):
        tap('#deck');do('presets');do('preset',n);do('apply')
    def check():
        assert not errors,errors
        assert a.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#go").getBoundingClientRect().bottom<=innerHeight')
    for w,h in [(320,640),(393,852),(412,915),(1280,860),(360,684),(360,780)]:
        a.set_viewport_size({'width':w,'height':h})
        check()
    assert state()['sp']==state()['enemySP']==5
    tap('#rate');tap('#rate')
    tap('#deck')
    assert a.locator('[data-do=swap]').count()==5
    assert a.locator('[data-do=replace]').count()==15
    do('swap',0);do('sub','0,shock')
    do('replace',14);do('tab','beast');do('pick','meteor');do('apply')
    assert state()['support'][0][0]=='shock' and state()['deck'][14]=='meteor'
    tap('#spell');assert a.locator('[data-do=play]').count()==15
    do('play','dawn');do('fund');do('cast','dawn')
    assert state()['sp']==3 and state()['set'][0]['id']=='dawn' and not state()['grave'][0]
    tap('[data-card=oracle]');assert not a.locator('[data-do=summon]').count()
    tap('#close');tap('#undo');tap('#undo')
    assert state()['sp']==5 and len(state()['deck'])==15
    tap('[data-slot="1"]');do('play','oracle,1')
    assert not a.locator('[data-do=summon]').count()
    do('fund');do('summon','oracle,1')
    assert state()['levels']['holy']==2 and state()['sp']==1
    a.reload();assert state()['played']=='oracle'
    tap('#ally .unit')
    assert '登場被動' in a.locator('.book').inner_text() and '英雄開場' not in a.locator('.book').inner_text()
    assert '後排限定 ・ 未生效' in a.locator('.book').inner_text()
    assert a.locator('.position.matched').count()==3
    do('move','1,8')
    step();snap('commands')
    assert a.locator('#go').is_hidden() and a.locator('[data-attack]').is_visible()
    tap('#inspect')
    assert '後排限定 ・ 站位符合' in a.locator('.book').inner_text()
    snap('oracle');tap('#close')
    assert state()['queue'][0]==1
    tap('[data-attack]');wait()
    assert state()['round']==2 and state()['sp']==3
    step();do('activate');wait()
    assert state()['round']==3 and state()['sp']==7
    tap('#setZone');do('play','dawn');do('cast','dawn');snap('prepared')
    assert state()['sp']==6
    step();assert state()['set'][1]['id']=='wind'
    a.reload();assert state()['set'][0]['id']=='dawn' and state()['queue'][0]==1
    tap('[data-attack]');a.locator('#reveal:not([hidden])').wait_for()
    assert a.locator('#reveal .tile').count()==2
    snap('reveal-both');wait()
    assert state()['round']==4 and state()['set']==[None,None] and state()['sp']==11
    assert state()['grave']==[['dawn'],['wind']]
    tap('#note');assert '敵方' in a.locator('#content').inner_text()
    tap('#close')
    sample(12)
    tap('[data-card=mech]')
    assert '英雄開場' in a.locator('.book').inner_text() and '登場被動' not in a.locator('.book').inner_text()
    snap('hero');do('summon','mech,1')
    step()
    if state()['queue']: tap('[data-attack]');wait()
    assert state()['round']==2 and state()['units'][0]['opened']==2
    tap('[data-card=owl]');do('summon','owl,8')
    step()
    assert '剩餘 2 人自動普攻' in a.locator('#go').inner_text()
    a.set_viewport_size({'width':320,'height':640})
    snap('auto');check()
    step()
    assert state()['round']==3 and not state()['queue']
    tap('#log')
    assert a.locator('.record',has_text='鋼鐵衛兵・開場').count()==2
    assert a.locator('.record',has_text='時輪機鴞・開場').count()==1
    tap('#close')
    a.set_viewport_size({'width':360,'height':780})
    sample(7)
    tap('[data-card=sprite]');do('fund');do('summon','sprite,1')
    assert state()['sp']==1 and state()['levels']['beast']==2
    tap('#meter');tap('#close')
    tap('#map');assert a.locator('[data-do=stage]:disabled').count()==4
    tap('#close')
    a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    ctx.set_offline(True);a.reload()
    assert a.locator('#ally .unit').count()==1
    assert a.evaluate('caches.match(new URL("assets/legends.webp",location.href)).then(r=>!!r)')
    ctx.set_offline(False)
    print('Mobile controls, deck editor, skills, simultaneous reveal and offline checks OK',flush=True)
    a.evaluate("""localStorage.removeItem('astral.campaign.v4');
        localStorage.setItem('astral.campaign.v3',JSON.stringify({profile:{deck:['knight','mage','cleric','sprite'],best:{0:8},rate:3},state:{round:3,stage:1}}))""")
    a.reload()
    assert len(state()['deck'])==15 and state()['stage']==1 and state()['round']==1 and read()['profile']['best']['0']==8
    tap('#map');do('stage',0);do('start',0)
    sample(0)
    # Shorten only presentation delays. Play a complete stage using on-screen buttons.
    a.evaluate('''const realTimer=window.setTimeout;window.setTimeout=(f,t,...args)=>realTimer(f,Math.min(t,8),...args)''')
    revived=False
    while not state()['result'] and state()['round']<=30:
        for v in state()['closed']:
            if v['side'] or not state()['sp'] or v['id'] not in state()['deck']: continue
            before=state()
            tap(f'[data-closed="{v["uid"]}"]');snap('reviving');do('revive')
            assert state()['sp']==before['sp']-1 and len(state()['deck'])==len(before['deck'])-1
            revived=True
        move=a.evaluate("""()=>{
          const G=window.Astral,s=JSON.parse(localStorage.getItem('astral.campaign.v4')).state;
          const id=s.deck.find(id=>!G.blocked(s,id)&&G.quote(s,id).cost<=s.sp);
          if(!id)return null;
          return [id,G.quote(s,id).fee,!!G.cards[id].spell,(G.cards[id].range<2?[1,0,2,3,4,5,6,7,8]:[4,3,5,7,6,8,0,1,2]).find(i=>G.vacant(s,0,i))];
        }""")
        if move:
            id,fee,spell,cell=move
            tap(f'[data-card="{id}"]')
            if fee: do('fund')
            if spell: do('cast')
            else: do('summon',f'{id},{cell}')
        if not state()['result']: step()
        if state()['queue']:step()
    assert state()['result']=='win' and read()['profile']['best']['0']>0,state()
    do('start',1);assert state()['stage']==1 and len(state()['deck'])==15
    check()
    print('Migration, win and next chapter OK. Revival played:',revived)
    b.close()
