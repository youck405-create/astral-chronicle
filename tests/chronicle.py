"""Play through the four story menus. Use near-victory saves for end-of-route navigation."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),headless=True)
    a=browser.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
    a.set_default_timeout(5500)
    errors=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    def snap(n):
        if os.getenv('SCREENSHOTS'):a.screenshot(path=os.path.join(os.environ['SCREENSHOTS'],n+'.png'))
    def tap(sel):a.locator(sel).first.tap()
    def do(k,v=None):tap(f'[data-do="{k}"]'+('' if v is None else f'[data-value="{v}"]'))
    def check():
        assert not errors,errors
        assert a.evaluate("panel.scrollWidth<=panel.clientWidth && document.documentElement.scrollWidth<=innerWidth")
    def data():return a.evaluate("JSON.parse(localStorage['astral.campaign.v5'])")
    a.goto(os.environ['GAME_URL'])
    if a.locator('#unmute').is_visible():tap('#unmute')
    for idx,t in enumerate([1,3.25,5.23,6.23]):
        a.wait_for_function('t=>Voyage.position()>t',arg=t)
        snap('cut'+str(idx))
    a.emulate_media(reduced_motion='reduce')
    a.evaluate("""()=>{
      const p=Astral.presets[3];
      localStorage.removeItem('astral.campaign.v5');localStorage.unrelated='keep';
      localStorage['astral.campaign.v4']=JSON.stringify({profile:{...p,best:{0:1},games:8,wins:3,rate:3,avatar:'duchess',music:false,sound:true},
        state:Astral.start(3),logs:[{round:1,text:'obsolete'}],history:[{}]});
    }""")
    a.reload();tap('#begin')
    assert a.evaluate("!localStorage['astral.campaign.v4']&&localStorage.unrelated==='keep'")
    first=data()['profile']
    assert not first['cleared'] and 'best' not in first and 'games' not in first and 'wins' not in first and 'logs' not in data()
    assert first['avatar']=='duchess' and first['rate']==3 and not first['music']
    assert data()['state']['stage']==0 and data()['state']['round']==1
    assert a.evaluate("JSON.parse(localStorage['astral.campaign.v5']).profile.deck.join()===Astral.presets[3].deck.join()")
    for j,(w,h) in enumerate([(360,780),(320,640),(412,915),(410,800)]):
        a.set_viewport_size({'width':w,'height':h})
        tap('#depart');check();snap('chronicle'+str(j))
        assert a.locator('[data-do=route]').count()==4
        do('route',j);check();snap('roster'+str(j))
        assert a.locator('[data-do=stage]:disabled').count()==9
        do('stage',j*10);check();snap('scene'+str(j))
        do('line');check();snap('witness'+str(j))
        tap('.row button:last-child');check();snap('sceneAlt'+str(j))
        assert '3 / 3' in a.locator('.speech').inner_text()
        do('loadout');check();snap('select'+str(j))
        do('borrow',j*10)
        assert data()['state']['loan'] and data()['state']['stage']==j*10 and data()['profile']['deck']==first['deck']
        assert data()['state']['deck']==a.evaluate('j=>Astral.presets[Chronicle.routes[j].preset].deck',j)
        tap('#reset');do('borrow');tap('#home')
        a.evaluate("""j=>{
          const key='astral.campaign.v5',d=JSON.parse(localStorage[key]),G=Astral;
          for(let n=0;n<9;n++)d.profile.cleared[10*j+n]=true;
          const s=G.start(10*j+9);s.pending=[];s.deck=['oracle'];s.sp=9;s.levels.holy=3;
          const u=G.deploy(s,'oracle',0);s.lp[1]=1;s.queue=[u.uid];d.state=s;d.history=[];localStorage[key]=JSON.stringify(d)
        }""",j)
        a.reload();tap('#begin');tap('#depart');do('resume');do('direct')
        a.locator('[data-do=after]').wait_for()
        assert len(data()['profile']['cleared'])==10*(j+1)
        do('after');tap('.row button:last-child');check();snap('after'+str(j))
        if j<3:
            do('map');assert not a.locator('[data-do=finale]').count()
            tap('#close');tap('#home')
    do('finale')
    for _ in range(5): tap('.row button:last-child')
    assert '四方歸航' in a.locator('.speech').inner_text()
    snap('finale');do('port')
    a.reload();tap('#begin');tap('#depart');check()
    assert a.locator('[data-do=finale]').is_visible()
    assert len(data()['profile']['cleared'])==40 and data()['profile']['deck']==first['deck']
    print('Record reset and preservation, 4 openings and loadouts, 4 final victories, epilogue and progress reload OK')
    browser.close()
