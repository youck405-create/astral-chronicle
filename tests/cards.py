"""Check card layout, LP selection and special command flows in a mobile viewport."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),headless=True)
    a=b.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True,reduced_motion='reduce')
    errors=[]
    a.on('pageerror',lambda e:errors.append(str(e)))
    a.set_default_timeout(5800)
    a.goto(os.getenv('GAME_URL','http://127.0.0.1:8080/'))
    def tap(sel):a.locator(sel).first.tap()
    def do(k,v=None):tap(f'[data-do="{k}"]'+('' if v is None else f'[data-value="{v}"]'))
    def snap(n):
        if os.getenv('SCREENSHOTS'):a.screenshot(path=os.path.join(os.getenv('SCREENSHOTS'),n+'.png'))
    def read():return a.evaluate("JSON.parse(localStorage.getItem('astral.campaign.v5'))")
    tap('#begin');tap('#edit');do('atlas');snap('codex')
    do('peek','atlas,titan')
    assert a.locator('.costLine').text_content().replace(' ','')=='影響力：光5消耗：SP5'
    assert a.locator('.kind').inner_text()=='單位：英雄'
    assert a.locator('.book em').all_text_contents()==[k+'技能' for k in '支援 開場 主動 被動 反應 特殊'.split()]
    snap('titan')
    for w,h in [(320,640),(412,915),(360,780)]:
        a.set_viewport_size({'width':w,'height':h})
        assert a.evaluate("document.getElementById('panel').scrollWidth<=document.getElementById('panel').clientWidth")
        if w==320:snap('titan-small')
    do('backList');do('peek','atlas,verdict')
    assert '蝕日魔王' in a.locator('.book').inner_text()
    snap('verdict');do('backList');do('peek','atlas,titan');do('assign','titan');snap('assign')
    do('sub','1,titan');do('apply')
    assert read()['profile']['support'][1]=='titan'
    tap('#depart');do('route',0);do('stage',0);do('loadout');do('start',0);tap('#note')
    assert '日輪巨神' in a.locator('#content').inner_text()
    tap('#close')
    def scene(id):
        a.evaluate("""id=>{
          const key='astral.campaign.v5',data=JSON.parse(localStorage.getItem(key)),G=Astral;
          const s=G.start();s.pending=[];s.deck=[id,id];s.sp=10;s.levels={holy:5,moon:5,beast:5,crystal:5};
          const u=G.deploy(s,id,6);s.round=2;s.played=null;s.sp=0;
          if(id==='cleric'){s.units=[];s.closed=[{id,uid:u.uid,side:0,cell:6,round:1}];}
          else {
            s.units.push({id:'slime',uid:s.next++,side:1,hp:30,cell:1,rank:0,born:1});
            s.queue=[u.uid];
          }
          data.state=s;data.history=[];data.profile.rate=3;localStorage.setItem(key,JSON.stringify(data));
        }""",id)
        a.reload();tap('#begin');tap('#depart');do('resume')
    scene('marshal')
    assert a.locator('.commands button').count()==3
    snap('marshal')
    tap('#inspect')
    assert a.locator('.book em').all_text_contents()==['支援技能','被動技能']
    tap('#close');tap('#enemyInfo')
    assert '迷途史萊姆' in a.locator('#content').inner_text()
    snap('foeDetails');do('foeUnit','2');do('enemyInfo');tap('#close')
    scene('cleric');tap('[data-closed="1"]')
    assert '0 SP' in a.locator('[data-do=revive]').inner_text()
    do('revive');assert read()['state']['sp']==0 and read()['state']['units'][0]['id']=='cleric'
    scene('archer');tap('[data-attack]');a.locator('[data-do=hold]').wait_for()
    snap('ride')
    assert not a.locator('[data-attack]').count() and not a.locator('[data-do=activate]').count()
    a.reload();tap('#begin');tap('#depart');do('resume')
    do('relocate');do('move','1,4')
    a.wait_for_function("document.getElementById('round').textContent.includes('3')")
    assert read()['state']['units'][0]['cell']==4 and not read()['state'].get('ride')
    assert not errors,errors
    print('Card sheet order, responsive layout, boss exception, LP editing, free revival and riding after reload OK')
    b.close()
