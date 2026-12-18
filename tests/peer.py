"""Two independent profiles use real WebRTC and only exchange codes through the UI."""
from playwright.sync_api import sync_playwright
import os
# Optional loopback-only ICE fixture for machines without a LAN interface.
local=os.getenv('LOOPBACK_ICE')=='1'
if local:
    import socket,threading,struct
    def stun():
     s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);s.bind(('127.0.0.1',32176))
     while True:
      data,addr=s.recvfrom(3000)
      if data[:2]!=b'\x00\x01':continue
      s.sendto(struct.pack('!HH',257,12)+data[4:20]+struct.pack('!HHHHI',32,8,1,addr[1]^0x2112,0x7f000001^0x2112a442),addr)
    threading.Thread(target=stun,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),headless=True,
        args=['--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection'] if local else [])
    def tap(p,s): p.locator(s).first.tap()
    def do(p,k,v=None): tap(p,f'[data-do="{k}"]'+('' if v is None else f'[data-value="{v}"]'))
    def play(p):
        return p.evaluate("localStorage.getItem('astral.campaign.v5')")
    errors=[]
    def page():
        p=browser.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True,reduced_motion='reduce')
        p.add_init_script('''window.sent=[];
            const send=RTCDataChannel.prototype.send;
            RTCDataChannel.prototype.send=function(data){
                window.sent.push(JSON.parse(data));return send.call(this,data);
            }''')
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.set_default_timeout(9500)
        if local:
            p.add_init_script("""window.RTCPeerConnection=class extends RTCPeerConnection {
                constructor(){super({iceServers:[{urls:'stun:127.0.0.1:32176'}]})}
            }""")
        p.goto(os.getenv('GAME_URL','http://127.0.0.1:8080/'))
        tap(p,'#begin');tap(p,'#private')
        return p
    a,b=page(),page()
    old=play(a)
    def code(p):
        p.locator('#copyCode,#panel[data-page=lost]').first.wait_for()
        assert p.locator('#copyCode').count(),p.locator('#content').inner_text()
        return p.locator('#copyCode').input_value()
    do(a,'host')
    invitation=code(a)
    print('offer',len(invitation),flush=True)
    do(b,'join');b.locator('#pasteCode').fill(invitation);do(b,'answer')
    response=code(b)
    print('answer',len(response),flush=True)
    a.locator('#pasteCode').fill(response);do(a,'accept')
    for p in [a,b]:
        p.locator('main').wait_for(timeout=15000)
        assert not p.locator('#deck').count() and not p.locator('#reset').is_enabled()
        tap(p,'#rate');tap(p,'#rate')
    def support(p,own,enemy):
        assert p.locator('#assist').inner_text()==f'支援 {own}/5'
        assert p.locator('#foeAssist').inner_text()==f'支援 {enemy}/5'
        assert p.locator('#foeSlots .back').count()==5
        assert p.locator('#foeSlots .spent').count()==5-enemy
        assert p.locator('#slots .spent').count()==5-own
        assert p.locator('#foeSlots').text_content()=='' and not p.locator('#foeSlots .art').count()
        assert p.locator('#slots .next').count()==int(own>0)
    for p in [a,b]: support(p,5,5)
    assert b.locator('#go').is_disabled()
    for p in (a,b):
        assert p.evaluate("sent[0].type==='hello'&&!('support' in sent[0])&&sent.length===1")
    print('connected',flush=True)
    def wait(p,text):
        p.wait_for_function("text=>document.getElementById('chapter').textContent===text",arg=text)
    tap(a,'[data-card=oracle]');do(a,'fund');do(a,'summon','oracle,8');tap(a,'#go')
    wait(b,'我方部署')
    assert b.locator('#enemy .unit').count()==1
    tap(b,'#enemyInfo');do(b,'foeUnit','1')
    assert '支援技能' not in b.locator('.book').inner_text()
    tap(b,'#close')
    tap(b,'#go')
    wait(a,'我方行動')
    do(a,'direct')
    wait(b,'我方部署')
    support(b,4,5)
    support(a,5,4)
    assert '5 LP' in b.locator('#army').inner_text()
    assert b.locator('#slots .spent').count()==1
    assert b.locator('#slots .next').inner_text().endswith('神佑')
    assert b.evaluate("sent.filter(m=>m.type==='effect').length===1")
    tap(a,'#note')
    assert a.locator('#content .item').count()==5
    tap(a,'#close');tap(a,'#log')
    assert '星泉' not in a.locator('#content').inner_text()
    tap(a,'#close')
    tap(b,'[data-card=oracle]');do(b,'fund');do(b,'summon','oracle,1');tap(b,'#go')
    wait(a,'我方部署');tap(a,'#go')
    for i in range(2):
        a.wait_for_function("()=>['我方行動','對方行動'].includes(document.getElementById('chapter').textContent)")
        p=a if a.locator('#chapter').inner_text()=='我方行動' else b
        wait(p,'我方行動')
        if not i:
            do(p,'relocate');do(p,'move','1,4' if p==a else '2,4')
            wait(a if p==b else b,'我方行動')
            wait(p,'對方行動')
        else: tap(p,'[data-attack]')
    wait(a,'我方部署');wait(b,'對方部署')
    assert a.locator('#ally .life').inner_text()==b.locator('#enemy .life').inner_text()
    assert a.locator('#enemy .life').inner_text()==b.locator('#ally .life').inner_text()
    tap(a,'#home');do(a,'port')
    b.locator('#panel[data-page=lost]').wait_for()
    assert a.locator('#harbor').is_visible() and b.locator('#harbor').is_visible()
    import json
    assert json.loads(old)['state']==json.loads(play(a))['state']
    assert not errors,errors
    # Re-pair with the opposite host and play all the way to zero LP.
    tap(b,'#close')
    for p in (a,b):tap(p,'#private')
    do(b,'host');do(a,'join')
    a.locator('#pasteCode').fill(code(b));do(a,'answer')
    b.locator('#pasteCode').fill(code(a));do(b,'accept')
    for p in (a,b):p.locator('main').wait_for(timeout=15000)
    tap(b,'[data-card=oracle]');do(b,'fund');do(b,'summon','oracle,8')
    for i in range(6):
        for p in ((b,a) if i%2==0 else (a,b)):
            wait(p,'我方部署');tap(p,'#go')
        wait(b,'我方行動')
        support(a,5-i,5)
        support(b,5,5-i)
        do(b,'direct')
    for p in (a,b):
        p.locator('#panel[data-page=result]').wait_for()
    assert '勝利' in b.locator('#content').inner_text() and '落敗' in a.locator('#content').inner_text()
    support(a,0,5)
    support(b,5,0)
    assert not errors,errors
    print('Complete peer match, all five support triggers and both results OK')
    print('Real two-peer deploy, direct attack, support, movement, combat, disconnect and restore OK')
    for p in (a,b):do(p,'port')
    tap(b,'#edit');do(b,'presets');do(b,'preset',3);do(b,'apply')
    for p in (a,b):tap(p,'#private')
    do(a,'host');do(b,'join')
    b.locator('#pasteCode').fill(code(a));do(b,'answer')
    a.locator('#pasteCode').fill(code(b));do(a,'accept')
    def moon(turns):
        for p,lit,dim in [(a,'#enemyMoon','#allyMoon'),(b,'#allyMoon','#enemyMoon')]:
            p.locator(lit).wait_for()
            assert f'剩 {turns} 回合' in p.locator(lit).inner_text() and not p.locator(dim).is_visible()
    moon(1)
    tap(a,'#go');wait(b,'我方部署')
    tap(b,'[data-card=night]');do(b,'fund');do(b,'cast');tap(b,'#go')
    for p in (a,b):p.wait_for_function("document.getElementById('round').textContent.includes('2')")
    wait(a,'對方部署');wait(b,'我方部署')
    moon(3)
    assert not errors,errors
    print('Guest opens moon and sets a three-round moon only on their half on both devices')
    browser.close()
