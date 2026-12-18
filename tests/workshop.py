"""Drafts can reuse each generation's art without changing the battle profile."""
import json, os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),headless=True)
    ctx=b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True,reduced_motion='reduce',accept_downloads=True)
    ctx.set_default_timeout(7000)
    a=ctx.new_page()
    a.goto(os.getenv('GAME_URL','http://127.0.0.1:8080/'))
    a.tap('#begin'); a.tap('#edit')
    assert a.locator('a[href="workshop.html"]').count()==0
    w=ctx.new_page()
    w.goto(os.getenv('WORKSHOP_URL','http://127.0.0.1:8080/workshop.html'))
    errors=[]
    w.on('pageerror',lambda e:errors.append(str(e)))
    w.wait_for_selector('#choose')
    def snap(name):
        if os.getenv('SCREENSHOTS'):w.screenshot(path=os.path.join(os.getenv('SCREENSHOTS'),name+'.png'))
    def profile():return a.evaluate("localStorage.getItem('astral.campaign.v5')")
    def save():
        w.click('[type=submit]')
        assert '已在此裝置儲存' in w.inner_text('#status')
        return w.input_value('#drafts')
    def read():
        with w.expect_download() as d:w.click('#export')
        return json.loads(d.value.path().read_text())
    original=profile()
    w.tap('#choose'); snap('gallery')
    assert w.locator('[data-art]').count()==52
    w.fill('#find','日輪巨神')
    assert w.locator('[data-art]').count()==1
    w.tap('[data-art="32"]')
    assert 'A33' in w.inner_text('#artName')
    w.fill('[name=name]','白城使節')
    w.select_option('#group',label='颯瀾商會')
    assert w.locator('[name=開場]').is_hidden()
    w.select_option('#role','英雄'); w.fill('[name=開場]','回復 1 SP')
    w.fill('[name=notes]','前往白城談判')
    w.evaluate('scrollTo(0,0)');snap('draft')
    first=save()
    w.tap('#fresh')
    assert w.inner_text('#artName')=='尚未選圖' and not w.input_value('[name=name]')
    w.tap('#choose'); w.tap('[data-set=new]')
    assert w.locator('[data-art]').count()==32
    w.fill('#find','颯瀾商會')
    assert w.locator('[data-art]').count()==7
    snap('salan');w.tap('[data-art="82"]')
    w.fill('[name=name]','引路燈')
    w.select_option('#role','魔法');w.fill('[name=魔法]','下一回合免除通行費')
    second=save()
    result=read()
    assert result['art']['code']=='B31' and result['fields']['魔法'] and 'HP' not in result['fields'] and '開場' not in result['fields']
    w.reload();w.select_option('#drafts',first)
    assert w.input_value('[name=notes]')=='前往白城談判'
    out=read()
    assert out['art']['code']=='A33' and out['fields']['開場']=='回復 1 SP' and out['fields']['group']=='crystal'
    assert w.locator('#drafts option').count()==3 and second!=first
    assert profile()==original
    w.tap('#fresh');w.fill('[name=name]','未繪製');w.select_option('#group','free')
    assert w.input_value('#role')=='英雄' and read()['art'] is None
    for width in (320,390,412,1280):
        w.set_viewport_size({'width':width,'height':740})
        assert w.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        w.tap('#choose')
        assert w.evaluate('document.getElementById("picker").scrollWidth<=document.getElementById("picker").clientWidth')
        w.tap('#dismiss')
    assert not errors,errors
    print('52 original and 32 remade images, search, blank cards, local drafts, JSON, profile isolation and phone layouts OK')
    b.close()
