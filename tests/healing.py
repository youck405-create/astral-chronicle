"""Exercise R6 mixed recovery and blocked attacks on a narrow phone viewport."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),headless=True)
    a=b.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True,reduced_motion='reduce')
    a.set_default_timeout(6000)
    a.goto(os.getenv('GAME_URL','http://127.0.0.1:8080/'))
    def scene(block):
        a.evaluate("""block=>{
          const key='astral.campaign.v5',d=JSON.parse(localStorage[key]),G=Astral,s=G.start();
          s.levels.holy=3;s.round=5;s.pending=[];
          const u=G.deploy(s,'oracle',1);
          s.queue=[u.uid];
          s.units.push({id:'slime',uid:s.next++,cell:1,side:1,born:1,hp:20,rank:0,def:block?9:0});
          if(!block){
            s.units.push({id:'imp',uid:s.next++,cell:4,side:1,born:1,hp:24,rank:0});
            s.set[1]={id:'dawn'};
          }
          d.state=s;d.history=[];d.profile.rate=1;localStorage[key]=JSON.stringify(d);
        }""",block)
        a.reload();a.tap('#begin');a.tap('#depart');a.tap('[data-do=resume]')
    scene(False)
    a.tap('[data-do=standby]')
    a.wait_for_selector('#enemy .popup')
    labels=[a.locator(f'#enemy [data-unit="{uid}"] .popup').inner_text() for uid in (2,3)]
    if os.getenv('SCREENSHOTS'):a.screenshot(path=os.path.join(os.environ['SCREENSHOTS'],'heal-r6.png'))
    assert labels==['+10','補 0'],labels
    assert a.locator('#enemy .recover .popup.heal').count()==2
    assert a.locator('#enemy .hit').count()==0
    a.wait_for_function("document.getElementById('round').textContent.includes('6')")
    a.tap('#log')
    line=a.locator('.record').filter(has_text='晨曦禱歌').first.inner_text()
    assert 'R6' in line and '迷途史萊姆 +10' in line and '荒原小妖 補 0' in line,line
    scene(True)
    a.tap('[data-attack]')
    assert a.locator('#enemy .hit .popup').inner_text()=='格擋'
    assert not a.locator('#enemy .popup.heal').count()
    print('R6 heal popup, log, and blocked hit OK')
    b.close()
