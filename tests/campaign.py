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
    def read(): return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v5'))")
    def state(): return read()['state']
    def snap(n):
        if os.getenv('SCREENSHOTS'):
            a.screenshot(path=os.path.join(os.getenv('SCREENSHOTS'),n+'.png'))
    def wait():
        a.wait_for_function("!document.querySelector('#go').disabled",timeout=18000)
        assert not errors,errors
    def step():
        if a.locator('#go').is_visible(): tap('#go')
        elif a.locator('[data-attack]').is_visible(): tap('[data-attack]')
        elif a.locator('[data-do=direct]').is_enabled(): do('direct')
        else: do('standby')
        if a.locator('[data-do=battle]').is_visible(): do('battle')
        wait()
    def sample(n):
        tap('#home');tap('#edit');do('presets');do('preset',n);do('apply')
        restart()
    def check():
        assert not errors,errors
        assert a.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#go").getBoundingClientRect().bottom<=innerHeight')
    def enter_chapter():
        tap('#depart')
        if a.locator('[data-do=resume]').count(): do('resume')
        else:
            do('route',0);do('stage',0);do('loadout');do('start',0)
    def restart():
        enter_chapter()
        tap('#reset');do('start',state()['stage'])
    def enter():
        if a.locator('#begin').is_disabled(): tap('#splash')
        tap('#begin')
        enter_chapter()
        assert a.locator('main').is_visible()
    enter()
    for w,h in [(320,640),(393,852),(412,915),(1280,860),(360,684),(360,780)]:
        a.set_viewport_size({'width':w,'height':h})
        check()
        assert a.evaluate('''()=>{
            const enemy=document.querySelector('#foeSlots'),own=document.querySelector('#slots');
            return [...enemy.children].every((card,i)=>{
              const back=card.getBoundingClientRect(),face=own.children[i].getBoundingClientRect();
              return back.width>=20 && back.left===face.left && back.bottom<=face.top;
            }) && document.querySelector('.middle').scrollHeight<=document.querySelector('.middle').clientHeight;
        }''')
    assert state()['sp']==state()['enemySP']==5
    tap('#rate');tap('#rate')
    assert a.locator('#deck').count()==0
    tap('#home');tap('#edit')
    assert a.locator('[data-do=swap]').count()==5
    assert a.locator('[data-do=replace]').count()==15
    do('swap',0);do('sub','0,shock')
    do('replace',14);do('tab','beast');do('pick','meteor');do('apply');restart()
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
    a.reload();enter();assert state()['played']=='oracle'
    tap('#ally .unit')
    assert '登場一次' in a.locator('.book').inner_text() and '開場技能' not in a.locator('.book').inner_text()
    assert '後排限定 ・ 未生效' in a.locator('.book').inner_text()
    assert not a.locator('[data-do=move]').count()
    tap('#close');step();snap('commands')
    assert a.locator('.commands button').count()==4
    do('relocate');assert a.locator('.position.matched').count()==3
    snap('relocate');do('move','1,8');wait()
    assert state()['round']==2 and state()['sp']==3
    assert state()['units'][0]['cell']==8 and state()['units'][1]['hp']==30
    step()
    assert a.locator('#go').is_hidden() and a.locator('[data-attack]').is_visible()
    tap('#inspect')
    assert '後排限定 ・ 站位符合' in a.locator('.book').inner_text()
    snap('oracle');tap('#close')
    assert state()['queue'][0]==1
    do('activate');wait()
    assert state()['round']==3 and state()['sp']==7
    tap('#setZone');do('play','dawn');do('cast','dawn');snap('prepared')
    assert state()['sp']==6
    step();assert state()['set'][1]['id']=='wind'
    a.reload();enter();assert state()['set'][0]['id']=='dawn' and state()['queue'][0]==1
    tap('[data-attack]');a.locator('#reveal:not([hidden])').wait_for()
    assert a.locator('#reveal .tile').count()==2
    snap('reveal-both');wait()
    assert state()['round']==4 and state()['set']==[None,None] and state()['sp']==11
    assert state()['grave']==[['dawn'],['wind']]
    tap('#note');assert a.locator('#heading').inner_text()=='我方支援' and a.locator('#content .item').count()==5
    tap('#close');tap('#enemyInfo')
    assert a.locator('.foeLevels span').count()==4
    snap('enemyView')
    tap('#close')
    sample(12)
    tap('[data-card=mech]')
    assert '開場技能' in a.locator('.book').inner_text() and '登場一次' not in a.locator('.book').inner_text()
    snap('hero');do('summon','mech,1')
    step()
    if state()['queue']: tap('[data-attack]');wait()
    assert state()['round']==2 and state()['units'][0]['opened']==2
    tap('[data-card=owl]');do('summon','owl,8')
    step()
    assert '剩餘 2 人自動普攻' in a.locator('#go').inner_text()
    a.set_viewport_size({'width':320,'height':640})
    snap('auto');check()
    tap('#go')
    a.locator('#opening:not([hidden]) .rush').wait_for()
    assert a.locator('#order .casting b').inner_text()=='8'
    a.wait_for_timeout(180)
    snap('opening')
    assert '時輪機鴞' in a.locator('#opening').inner_text()
    a.locator('#opening:not([hidden]) .guard').wait_for()
    wait()
    assert state()['round']==3 and not state()['queue']
    tap('#log')
    assert a.locator('.record',has_text='鋼鐵衛兵・開場').count()==2
    assert a.locator('.record',has_text='時輪機鴞・開場').count()==1
    tap('#close')
    a.set_viewport_size({'width':360,'height':780})
    # A range-one rear unit behind allies can spend 1 SP to attack LP across an empty field.
    a.evaluate('''()=>{
      const key='astral.campaign.v5',data=JSON.parse(localStorage.getItem(key)),G=Astral;
      const s=G.start();s.pending=[];s.deck=['mech','owl'];s.sp=4;
      const rear=G.deploy(s,'mech',8);s.played=null;
      const front=G.deploy(s,'owl',1);front.hp=5;
      s.queue=[rear.uid,front.uid];data.state=s;data.history=[];localStorage.setItem(key,JSON.stringify(data));
    }''')
    a.reload();enter()
    assert a.locator('#go').is_hidden() and a.locator('[data-do=direct]').is_enabled()
    snap('direct');do('direct');wait()
    assert state()['lp'][1]==5 and state()['sp']==0
    assert a.locator('#foeAssist').inner_text()=='支援 4/5'
    assert a.locator('#foeSlots .spent').count()==1 and not a.locator('#foeSlots .art').count()
    assert a.locator('#assist').inner_text()=='支援 5/5'
    tap('#foeNote')
    assert '支援 4 / 5' in a.locator('#content').inner_text() and not a.locator('#content .item').count()
    tap('#close')
    a.reload();enter()
    assert a.locator('#foeAssist').inner_text()=='支援 4/5'
    assert a.locator('[data-do=direct]').is_disabled()
    assert '+4 HP' in a.locator('[data-do=standby]').inner_text()
    do('standby');wait()
    assert state()['units'][1]['hp']==9 and state()['round']==2 and state()['sp']==2
    sample(7)
    tap('[data-card=sprite]');do('fund');do('summon','sprite,1')
    assert state()['sp']==1 and state()['levels']['beast']==2
    tap('#meter');tap('#close')
    tap('#map');do('route',0);assert a.locator('[data-do=stage]:disabled').count()==9
    tap('#close')
    a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    ctx.set_offline(True);a.reload();enter()
    assert a.locator('#ally .unit').count()==1
    assert a.evaluate('caches.match(new URL("assets/legends.webp",location.href)).then(r=>!!r)')
    ctx.set_offline(False)
    print('Mobile controls, deck editor, skills, simultaneous reveal and offline checks OK',flush=True)
    a.evaluate("""localStorage.removeItem('astral.campaign.v5');
        localStorage.setItem('astral.campaign.v3',JSON.stringify({profile:{deck:['knight','mage','cleric','sprite'],best:{0:8},rate:3},state:{round:3,stage:1}}))""")
    a.reload();enter()
    assert len(state()['deck'])==15 and state()['stage']==0 and state()['round']==1 and read()['profile']['cleared']=={}
    assert not a.evaluate("localStorage.getItem('astral.campaign.v3')") and read()['profile']['rate']==3
    sample(0)
    # Shorten only presentation delays. Play a complete stage using on-screen buttons.
    a.evaluate('''const realTimer=window.setTimeout;window.setTimeout=(f,t,...args)=>realTimer(f,Math.min(t,8),...args)''')
    revived=False
    while not state()['result'] and state()['round']<=30:
        for v in state()['closed']:
            cost=a.evaluate('v=>Astral.reviveCost(v)',v)
            if v['side'] or state()['sp']<cost or v['id'] not in state()['deck']: continue
            before=state()
            tap(f'[data-closed="{v["uid"]}"]');snap('reviving');do('revive')
            assert state()['sp']==before['sp']-cost and len(state()['deck'])==len(before['deck'])-1
            revived=True
        move=a.evaluate("""()=>{
          const G=window.Astral,s=JSON.parse(localStorage.getItem('astral.campaign.v5')).state;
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
        while state()['queue']:step()
    assert state()['result']=='win' and read()['profile']['cleared']['0'],state()
    do('after');do('stage',1);do('loadout');do('start',1);assert state()['stage']==1 and len(state()['deck'])==15
    check()
    print('Migration, win and next chapter OK. Revival played:',revived)
    b.close()
