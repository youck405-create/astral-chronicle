(() => {
  "use strict";
  const G=window.Astral, $=id=>document.getElementById(id);
  const paths={
    sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
    mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
    log:'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M4 17h15M9 8h6M9 12h4',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.83q-1 .45-1 2.17M12 17v.3',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zm7-3v15m6-12v15',
    reset:'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
    deck:'M9 3h11v15H9zM6 7l-4 1 4 14 10-2 M14.5 7v7m-3-3.5h6',
    undo:'M10 5l-7 6 7 6M3 11h10q8 0 8 8',
    spell:'M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2zM4 3v4m-2-2h4M20 17v4m-2-2h4',
    go:'M4 20 18 6m-5 1 7-4-3 7M4 4l7 7m3 3 6 6M3 3l7 3-4 4zM3 14l7 7m4 0 7-7',
    plus:'M12 4v16M4 12h16', speed:'M14 2 4 14h7l-1 8 10-13h-7z',
    move:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
    rest:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11ZM17 3v6m-3-3h6',
    direct:'M12 21S2 15 2 8a5 5 0 0 1 9-3M15 12l7-9m-6 1 6-1-1 6M21 13l-9 8',
    heart:'M12 21C-8 9 5-2 12 7c7-9 20 2 0 14Z',close:'M6 6l12 12M6 18 18 6',
    tick:'M4 12l5 5L20 6', lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3'
  };
  const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
  for(const id of ['log','help','map','reset','undo','close']) $(id).insertAdjacentHTML('afterbegin',icon(id));
  const art=id=>G.world.markup(G.cards[id].art);
  function homeland(k){
    const lore=G.world.nations[k];
    return lore?'<div class="homeland '+k+'"><strong>'+lore[0]+'</strong><p>'+lore[1]+'</p></div>':'';
  }
  const faction=id=>G.cards[id].faction||'neutral';
  function crest(id){
    const c=G.cards[id];
    return c.cost?'<span class="crests">'+(c.colors.length?c.colors:['free']).map(k=>'<span class="crest '+k+'">'+G.groups[k][1]+'</span>').join('')+'</span>':'';
  }
  const mini=id=>'<span class="mini">'+art(id)+'</span>';
  const pad=n=>String(n).padStart(2,'0');
  const {routes}=window.Chronicle;
  const key='astral.campaign.v5',legacyKeys=['astral.campaign.v4','astral.campaign.v3','astral.campaign.v2'];
  const first=G.presets[0];
  let profile={deck:first.deck.slice(),support:first.support.slice(),cleared:{},rate:1,sound:true,music:true,avatar:'oracle',owned:['oracle','knight']};
  let state=G.start(),history=[],logs=[],tab='holy',draft,backup,focusSlot,chosen=-1;
  let busy=false,persistent=true,modal='',saved=false;
  const scenery=window.Voyage;
  const main=document.querySelector('main');
  let screen='title',excursion=null,atlasGroup='holy';
  const badges=['oracle','knight','sprite','frost','reaper','aurora','duchess','titan','whale','cavalier','doll','phoenix'];
  Object.assign(paths,{
    replay:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7M10 8l6 4-6 4z',
    ship:'M12 2v17M10 4 3 15l7-1zM14 6l6 8-6-1zM2 17h20l-4 4H6z',
  });
  function mix(){scenery.set(screen,profile.music,profile.sound);}
  function play(note=520){scenery.sound(note);}
  function audioPanel(){
    show('audio','音樂與音效',['music','sound'].map(k=>button(icon(profile[k]?'sound':'mute')+'<span>'+(k==='music'?'背景音樂':'操作與戰鬥音效')+'</span><b>'+(profile[k]?'開啟':'關閉')+'</b>','audio',k,false,'item')).join(''));
  }
  function navigate(where){
    screen=where;document.body.dataset.screen=where;
    main.hidden=where!=='battle';
    $('haven').hidden=where==='battle';
    $('harbor').hidden=where!=='port';
    $('splash').hidden=where!=='title';
    scenery.scene(where==='title'?'intro':where);
    mix();
  }
  const underway=()=>!!(state.locked||state.round>1||state.played||history.length||state.queue);
  const progress=()=>Object.keys(profile.cleared).length;
  function refreshPort(){
    const j=progress();
    const i=state.result==='win'?(G.stages[state.stage].boss?G.stages.findIndex((_,k)=>!profile.cleared[k]):state.stage+1):state.stage;
    $('passport').innerHTML='<span class="portraitCoin">'+art(profile.avatar)+'</span><span><b>星界旅人</b><small>篇章 '+j+' / 40</small></span>';
    $('jukebox').innerHTML=icon(profile.music||profile.sound?'sound':'mute');
    $('replay').innerHTML=icon('replay');
    $('destination').textContent=i<0?'終幕 ・ 四方歸航':underway()||j?G.stages[i].name+(!state.result&&underway()?' ・ 續戰':''):'失落的一日 ・ 四大陣營';
  }
  function portraits(){
    show('avatars','選擇旅人頭像','<p class="sub">英雄單位</p><div class="portraits">'+G.heroes.map(id=>
      button(art(id)+'<b>'+G.cards[id].name+'</b>','avatar',id,false,'tile free'+(profile.avatar===id?' equipped':''))).join('')+
      '</div><p class="sub">原有頭像</p><div class="grid5">'+profile.owned.filter(id=>!G.heroes.includes(id)).map(id=>
      button(art(id)+'<b>'+G.cards[id].name+'</b>','avatar',id,false,'tile holy'+(profile.avatar===id?' equipped':''))).join('')+'</div>');
  }
  $('passport').onclick=portraits;
  let room=null;
  function disconnect(){
    if(!room)return;
    room.link?.close();room=null;
  }
  function port(){
    if(busy)return;
    disconnect();hide();
    if(excursion){
      ({state,logs,history}=excursion.campaign);
      excursion=null;
    }
    save();refreshPort();navigate('port');
  }
  function embark(){
    hide();
    if(!excursion){state.locked=true;save();}
    for(const land of document.querySelectorAll('.territory'))land.classList.remove('moonlit','rising');
    navigate('battle');render();
    if(!document.querySelector('.moonlit'))play('gate');
    if(state.result)result();
  }
  function recordFinish(){
    if(state.pvp&&state.result)state.counted=true;
    if(!excursion&&state.result==='win')profile.cleared[state.stage]=true;
  }
  function pairing(){
    disconnect();
    const p=G.presets.find(p=>p.deck.join()===profile.deck.join()&&p.support.join()===profile.support.join());
    show('pair','私人區域對戰','<p>兩支手機連上同一個 Wi-Fi，或讓其中一支連上另一支的熱點。</p>'+
      '<p class="bill">出戰牌組　'+(p?.name||'自訂牌組')+' ・ 15 主牌 ＋ 5 支援</p>'+
      '<p class="desc">連線後自動開戰。房主先部署，每回合輪替。只和信任的朋友交換配對碼，請保持頁面開啟。</p>'+
      '<div class="row">'+button('建立房間','host')+button('加入房間','join','',false,'secondary')+'</div>');
  }
  const pasteBox=label=>'<textarea id="pasteCode" rows="3" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="在此貼上'+label+'" aria-label="'+label+'"></textarea>';
  const codeBox=label=>'<textarea id="copyCode" rows="2" readonly aria-label="'+label+'"></textarea><div class="row">'+
    button('複製'+label,'copy','',false,'secondary')+(navigator.share?button('分享','share','',false,'secondary'):'')+'</div>';
  const pairStatus='<p id="connectInfo" role="status"></p>';
  function join(){
    show('pair','加入房間','<p>貼上房主的邀請碼，產生回覆碼後傳回給房主。</p>'+pasteBox('邀請碼')+
      pairStatus+'<div class="row">'+button('產生回覆碼','answer')+'</div>');
  }
  function broken(session,reason){
    if(room!==session)return;
    session.waiting?.(null);
    session.link?.close();
    if(busy){session.problem=reason;return;}
    if(state.pvp&&state.result&&state.counted)return;
    port();
    show('lost','連線已結束','<p>'+reason+'</p><div class="row">'+button('返回星港','port','',false,'secondary')+button('重新配對','pair')+'</div>');
  }
  async function beginPair(host){
    const input=$('pasteCode')?.value;
    if(!host&&!input?.trim()){$('connectInfo').textContent='請先貼上邀請碼。';return;}
    disconnect();
    const me={deck:profile.deck.slice(),support:profile.support.slice()};
    const session=room={host,inbox:[],effects:[],me};
    show('pair',host?'建立房間':'加入房間','<p>正在產生配對碼…</p>');
    try{
      const link=session.link=StarPeer.connect(host,{
        ready(){if(session===room)link.send({type:'hello',deck:me.deck});},
        message(msg){
          if(room!==session)return;
          if(msg.type==='hello'&&!excursion){
            const initial=Duel.create(me,{deck:msg.deck},!host);
            excursion={campaign:{state,logs,history}};
            logs=[];history=[];state=initial;session.base=structuredClone(state);
            record('私人區域對戰 ・ '+(host?'我方':'對方')+'先部署');embark();
          }else if(msg.type==='effect'&&excursion&&session.effects.length<10){
            if(session.waiting)session.waiting(msg);
            else session.effects.push(msg);
          }else if(msg.type==='turn'&&excursion&&session.inbox.length<40){
            session.inbox.push(msg);drain();
          }else broken(session,'連線資料異常，請重新配對。');
        },
        end(reason){broken(session,reason);}
      });
      const code=await link.create(input);
      if(room!==session||excursion)return;
      if(host)show('pair','房主 ・ 等待加入','<p>① 把邀請碼傳給對方。</p>'+codeBox('邀請碼')+
        '<p class="pairTitle">② 貼上對方傳回的回覆碼。</p>'+pasteBox('回覆碼')+pairStatus+
        '<div class="row">'+button('連線對戰','accept')+'</div>');
      else show('pair','回傳給房主','<p>把回覆碼傳給房主，並停留在此頁等候連線。</p>'+codeBox('回覆碼')+pairStatus);
      $('copyCode').value=code;
    }catch{
      broken(session,!window.RTCPeerConnection?'瀏覽器不支援直接連線，請使用手機 Chrome。':
        host?'無法建立房間，請檢查 Wi-Fi。':'無法讀取邀請碼。請確認雙方版本相同且邀請碼完整。');
    }
  }
  async function pairAction(action){
    const session=room;
    if(!session||excursion)return;
    const info=$('connectInfo'),code=$('copyCode');
    if(action==='accept'){
      const submit=document.querySelector('[data-do=accept]');
      submit.disabled=true;
      try{await session.link.accept($('pasteCode').value);info.textContent='連線中，請保持兩支手機的頁面開啟。';}
      catch{info.textContent='請確認貼上的是本房間的完整回覆碼。';submit.disabled=false;}
      return;
    }
    if(action==='share'){
      try{await navigator.share({text:code.value});}catch{}
      return;
    }
    try{await navigator.clipboard.writeText(code.value);info.textContent='已複製，可以貼給對方。';}
    catch{code.focus();code.select();info.textContent='請長按選取的文字，點選複製。';}
  }
  function drain(){
    if(!room||busy||!excursion||state.result)return;
    if(room.problem)return broken(room,room.problem);
    if(!room.inbox.length)return;
    if(!state.control)return broken(room,'行動順序不一致，請重新配對。');
    proceed(null,false,room.inbox.shift());
  }
  function nextEffect(session){
    if(session.problem)return null;
    if(session.effects.length)return session.effects.shift();
    return new Promise(resolve=>{
      const timer=setTimeout(()=>session.waiting(null),15000);
      session.waiting=msg=>{
        clearTimeout(timer);
        session.waiting=null;
        resolve(msg);
      };
    });
  }
  async function duelPlan(choice,packet){
    const session=room;
    const msg=packet||{type:'turn',seq:state.seq,seed:crypto.getRandomValues(new Uint32Array(1))[0],
      ops:history.map(h=>h.op),choice};
    if(!packet)session.link.send(msg);
    const plan=await Duel.privateTurn(session.base,msg,m=>session.link.send(m),()=>nextEffect(session));
    if(packet&&!state.queue)record('對方完成部署');
    return plan;
  }
  function duelResult(){
    show('result','私人區域對戰','<div class="center"><h3>'+(state.result==='win'?'對戰勝利':'對戰落敗')+'</h3><p>第 '+state.round+' 回合 ・ '+state.lp[0]+' － '+state.lp[1]+' LP</p></div><div class="row">'+button('返回星港','port')+'</div>');
  }
  $('jukebox').onclick=audioPanel;
  $('replay').onclick=()=>navigate('title');
  $('begin').onclick=()=>{port();play('gate');};
  $('home').onclick=()=>{if(!busy)excursion&&!state.result?show('leave','離開對戰','<p>離開會中止這場連線對戰，單人劇情進度會保留。</p><div class="row">'+button('繼續對戰','cancel','',false,'secondary')+button('離開對戰','port')+'</div>'):port();};
  $('edit').onclick=editDeck;
  $('depart').onclick=openMap;
  $('private').onclick=pairing;
  for(const [id,path] of [['depart','ship'],['edit','deck'],['private','go']])$(id).insertAdjacentHTML('afterbegin',icon(path));
  $('panel').addEventListener('cancel',()=>{if(modal==='pair')disconnect();modal='';});
  document.addEventListener('click',e=>{
    if(screen==='title'&&!e.target.closest('#begin'))mix();
    if(e.target.closest('button:not(:disabled)'))play('tap');
  },true);
  function valid(s){
    return s&&G.stages[s.stage]&&Number.isInteger(s.stage)&&Number.isSafeInteger(s.round)&&s.round>=1&&
      G.colors.every(k=>Number.isInteger(s.levels?.[k])&&s.levels[k]>=0&&s.levels[k]<=5)&&
      Number.isInteger(s.sp)&&s.sp>=0&&Array.isArray(s.closed)&&s.closed.every(v=>Object.hasOwn(G.cards,v.id)&&G.cells.includes(v.cell)&&[0,1].includes(v.side)&&Number.isSafeInteger(v.uid)&&Number.isInteger(v.round))&&Number.isSafeInteger(s.next)&&s.next>0&&
      [null,'win','loss'].includes(s.result)&&(!s.played||G.pool.includes(s.played))&&
      Array.isArray(s.deck)&&s.deck.length<=15&&s.deck.every(id=>G.pool.includes(id))&&
      s.support?.length===2&&s.support.every(G.validSupport)&&s.lp?.length===2&&s.lp.every(x=>Number.isInteger(x)&&x>=0&&x<=6)&&
      Array.isArray(s.lpHit)&&s.lpHit.length===2&&Array.isArray(s.grave)&&s.grave.length===2&&s.grave.every(g=>Array.isArray(g)&&g.every(id=>Object.hasOwn(G.cards,id)))&&
      Array.isArray(s.pending)&&s.pending.every(id=>Object.hasOwn(G.cards,id)&&(!G.cards[id].cost||G.cards[id].spell))&&
      s.enemyLevels&&G.colors.every(k=>Number.isInteger(s.enemyLevels[k]))&&
      s.set?.length===2&&s.set.every(e=>!e||Object.hasOwn(G.magic,e.id))&&
      (s.queue===null||Array.isArray(s.queue)&&s.queue.every(Number.isInteger)&&s.units.some(u=>!u.side&&u.uid===s.queue[0]))&&
      Array.isArray(s.fallen)&&s.fallen.every(v=>G.unitIds.includes(v.id)&&G.cards[v.id].faction!=='free'&&G.cells.includes(v.cell)&&Number.isInteger(v.uid))&&
      Number.isInteger(s.enemySP)&&s.enemySP>=0&&Array.isArray(s.units)&&s.units.length<=18&&s.units.every(u=>u&&Object.hasOwn(G.cards,u.id)&&
      !G.info(u).spell&&[0,1].includes(u.side)&&Boolean(u.side)!==Boolean(G.info(u).cost)&&
      (!u.plan||(!u.side&&Number.isInteger(u.plan.target)))&&G.cells.includes(u.cell)&&Number.isInteger(u.rank)&&u.rank>=0&&u.rank<=2&&Number.isSafeInteger(u.uid)&&u.uid>0&&u.uid<s.next&&
      Number.isInteger(u.hp)&&u.hp>0&&u.hp<=G.info(u).hp)&&
      new Set(s.units.map(u=>u.uid)).size===s.units.length&&new Set([...s.units,...s.closed].map(u=>u.cell+9*u.side)).size===s.units.length+s.closed.length;
  }
  try{
    const current=localStorage.getItem(key);
    const data=JSON.parse(current||legacyKeys.map(k=>localStorage.getItem(k)).find(Boolean)||'null');
    if(data?.profile){
      const p=data.profile;
      if(typeof p.music==='boolean')profile.music=p.music;
      if(typeof p.sound==='boolean')profile.sound=p.sound;
      if(Array.isArray(p.owned))profile.owned=[...new Set([...profile.owned,...p.owned.filter(id=>badges.includes(id))])];
      if(G.heroes.includes(p.avatar)||profile.owned.includes(p.avatar))profile.avatar=p.avatar;
      if([1,2,3].includes(p.rate))profile.rate=p.rate;
      if(G.validDeck(p.deck))profile.deck=p.deck;
      else if(Array.isArray(p.deck)&&p.deck.length===4&&p.deck.every(id=>G.unitIds.includes(id))){
        const expanded=[...p.deck,...first.deck].slice(0,15);
        if(G.validDeck(expanded))profile.deck=expanded;
      }
      if(G.validSupport(p.support))profile.support=p.support;
      // Only the current volume can provide progress or an in-flight battle.
      if(current)G.stages.forEach((st,i)=>{
        if(p.cleared?.[i]===true&&(st.no===1||profile.cleared[i-1]))profile.cleared[i]=true;
      });
      if(current&&valid(data.state)&&!data.state.pvp&&(G.stages[data.state.stage].no===1||profile.cleared[data.state.stage-1])){
        state=data.state;
        if(Array.isArray(data.history))history=data.history.filter(x=>valid(x?.state)&&!x.state.result&&x.state.stage===state.stage&&x.state.round===state.round).slice(-30).map(x=>({state:x.state,length:0}));
        saved=underway();
      }else state=G.start(0,profile.deck,profile.support);
    }
  }catch{/* Keep a playable default if storage is unavailable. */}
  function save() {
    try {
      const solo=excursion?.campaign||{state,history};
      localStorage.setItem(key,JSON.stringify({profile,state:solo.state,history:solo.state.result?[]:solo.history}));
      for(const k of legacyKeys)localStorage.removeItem(k);
    } catch { persistent=false; }
  }
  function record(text,round=state.round){logs.push({round,text});}
  function configure(){
    $('rate').textContent=profile.rate+'×';
    $('sound').innerHTML=icon(profile.sound||profile.music?'sound':'mute');
    $('sound').setAttribute('aria-label','音樂與音效');
  }
  function unit(s,u) {
    const c=G.info(u), pos=u.cell+1, tier=c.colors?.includes('beast')?G.fireRank(s,u):0,rank=u.stop>=s.round?'停 '+(u.stop-s.round+1):u.token?'衍生':tier?'↑'+tier:'';
    const label=c.name+'，'+G.rows[G.row(u.cell)]+'第 '+pos+' 格，生命 '+u.hp+'，速度 '+G.speed(s,u);
    return '<button class="unit '+faction(u.id)+(s.queue?.[0]===u.uid?' current':'')+'" '+(c.colors?.includes('moon')?'data-lunar ':'')+(u.id==='king'?'data-king ':'')+'data-unit="'+u.uid+'" data-pos="'+pos+'" aria-label="'+label+'">'+
      '<span class="face">'+art(u.id)+'</span><span class="tag">'+pos+'</span>'+
      '<span class="name">'+c.name+'</span><span class="life">'+u.hp+' / '+c.hp+'</span>'+
      '<span class="hp"><i style="width:'+100*u.hp/c.hp+'%"></i></span>'+
      (u.plan?'<span class="rank scheduled">技</span>':rank?'<span class="rank">'+rank+'</span>':'')+'</button>';
  }
  function field(s,side) {
    const root=$(side?'enemy':'ally');
    const positions=side?G.cells.slice().reverse():G.cells;
    root.innerHTML=positions.map(cell=>{
      const u=G.at(s,side,cell);
      if(u)return unit(s,u);
      const v=G.down(s,side,cell);
      if(v)return '<button class="closed" data-closed="'+v.uid+'">'+art(v.id)+'<span>'+G.info(v).name+'</span><b>'+(!side&&!G.revival(s,v)?'復活 '+G.reviveCost(v)+' SP':'蓋牌')+'</b></button>';
      const label=G.rows[G.row(cell)]+' '+(cell+1);
      if(side||s.result||s.queue||s.control)return '<span class="slot vacant" data-pos="'+(cell+1)+'">'+label+'</span>';
      return '<button class="slot" data-slot="'+cell+'" data-pos="'+(cell+1)+'" aria-label="召喚至'+label+'">'+icon('plus')+label+'</button>';
    }).join('');
  }
  function timeline(s,order=G.order(s)) {
    $('round').textContent='第 '+s.round+' 回合';
    $('order').scrollLeft=0;
    $('order').innerHTML=order.map(u=>'<button class="token '+(u.side?'enemy':'ally')+'" data-unit="'+u.uid+'" aria-label="'+G.info(u).name+' 速度 '+G.speed(s,u)+'">'+art(u.id)+'<b>'+G.speed(s,u)+'</b></button>').join('');
  }
  function cue(text) {
    $('cue').textContent=text.replace(' ・ ','\n');
    $('cue').scrollTop=0;
  }
  function moonSource(s,side){
    if((side?s.enemyNight:s.night)>=s.round){
      const source=side?s.enemyMoonSource:s.moonSource;
      if(source==='lock')return '月冕女巫・鎖月';
      if(source==='night')return '永夜帷幕';
      const lead=side?s.enemyMoonLead:s.moonLead;
      return lead?'特殊技能・引月':'引月或魔法';
    }
    return '每 3 回合自然升起';
  }
  function moonField(s,side){
    const key=side?'enemy':'ally',land=$(key+'Land'),strip=$(key+'Moon');
    const turns=G.moonTurns(s,side);
    // Only light the half where the effect was invoked or a dark card can benefit.
    const visible=turns>0&&((side?s.enemyNight:s.night)>=s.round||
      (side?s.pending:s.deck).some(id=>G.cards[id].colors?.includes('moon'))||
      [...s.units,...s.closed].some(u=>u.side===side&&G.info(u).colors?.includes('moon')));
    const until=s.round+turns-1;
    const rise=visible&&(!land.classList.contains('moonlit')||until>Number(land.dataset.until));
    land.dataset.until=until;
    land.classList.toggle('moonlit',visible);
    land.dataset.turns=turns;
    strip.hidden=!visible;strip.disabled=busy;
    if(!visible)return false;
    strip.innerHTML='<b>☾ 星月升起</b><span>暗系 攻擊 +6　速度 +1</span><strong>剩 '+turns+' 回合 ›</strong>';
    if(rise&&screen==='battle'){
      land.classList.remove('rising');
      void land.offsetWidth;
      land.classList.add('rising');
    }
    return rise;
  }
  function moonInfo(side){
    const n=G.moonTurns(state,side);
    show('moon','星月升起','<div class="item">'+mini('night')+'<span><b>'+(side?'敵方':'我方')+'半場　剩 '+n+' 回合</b>'+
      '<span class="sub">'+moonSource(state,side)+'，持續至第 '+(state.round+n-1)+' 回合結束。</span></span></div>'+
      '<p class="bill">此半場的暗系單位攻擊 +6、速度 +1，包含混色卡。已排定的行動順序不變。</p>'+
      '<p class="desc">主牌有銀夜公女或噬月狼衛，首回合觸發引月，只持續 1 回合，不疊加。每逢第 3、6、9… 回合，雙方自然升起 1 回合。</p>'+
      '<p class="desc">鎖月讓星月剩餘回合 +2，未升起時從本回合起算。永夜帷幕從開牌起至少維持 3 回合。星月的攻擊和速度加成不會翻倍。</p>');
  }
  $('allyMoon').onclick=()=>moonInfo(0);
  $('enemyMoon').onclick=()=>moonInfo(1);
  function status(s){
    const ownRise=moonField(s,0),foeRise=moonField(s,1);
    if(screen==='battle'&&(ownRise||foeRise))play('moon');
    $('opponent').innerHTML=s.lp[1]+' LP<span class="pips">'+Array.from({length:6},(_,i)=>'<i class="'+(i<s.lp[1]?'lit':'')+'"></i>').join('')+'</span>';
    $('foeSP').textContent=s.enemySP+' SP';
    $('foeColors').innerHTML=enemyColors(s);
    $('enemyInfo').classList.toggle('danger',G.eclipse(s));
    $('enemyInfo').querySelector('.foeTitle').textContent=G.eclipse(s)?'日蝕':'敵方';
    supportStatus(s,1);
    supportStatus(s,0);
    $('sp').textContent='SP '+s.sp;zones(s);
  }
  // One base LP survives after the five supports are spent. No opponent keys are needed.
  const remainingSupport=lp=>Math.max(0,lp-1);
  function supportStatus(s,side){
    const lp=s.lp[side],left=remainingSupport(lp),used=5-left;
    const life=$(side?'foeLife':'army'),bar=$(side?'foeNote':'note');
    const slots=$(side?'foeSlots':'slots');
    life.textContent=(side?'敵 ':'我 ')+lp+' LP';
    $(side?'foeAssist':'assist').textContent='支援 '+left+'/5';
    bar.setAttribute('aria-label',(side?'敵方':'我方')+' '+lp+' LP，支援剩 '+left+' 張。'+(side?'查看敵方戰況':'查看我方支援順序'));
    slots.innerHTML=Array.from({length:5},(_,i)=>{
      const spent=i<used;
      if(side)return '<i class="back'+(spent?' spent':'')+'"></i>';
      const [name,,id]=G.supports[s.support[0][i]];
      return '<i class="'+(spent?'spent':i===used?'next':'')+'">'+art(id)+'<strong>'+name+'</strong></i>';
    }).join('');
  }
  function zones(s){
    $('foeSet').textContent=s.set[1]?'SET ◆':'SET ◇';
    $('foeSet').classList.toggle('loaded',!!s.set[1]);
    const id=s.set[0]?.id;
    $('setZone').innerHTML=id?art(id)+'<b>SET</b><span>'+G.cards[id].name+'</span>':'<b>SET</b>'+icon('spell')+'<span>魔法區</span>';
    $('setZone').classList.toggle('loaded',!!id);
    $('setZone').disabled=busy||!!s.result;
  }
  function zoneInfo(){
    const entry=state.set[0];
    if(entry){
      const c=G.cards[entry.id],v=[...state.units,...state.fallen].find(u=>u.uid===entry.target);
      show('set','SET ・ '+c.name,'<p>'+c.text+'</p><p class="desc">'+(v?'指定 '+G.info(v).name+'（'+(v.cell+1)+' 格）。':'')+'換回合時自動翻開。指定目標失效時不會轉移到其他單位。</p>');
    }else{
      const list=state.deck.filter(id=>G.magic[id]);
      show('set','魔法 SET 區','<p>設定時支付 SP，占本回合出牌次數。雙方行動完畢後，在換回合時同時翻開，效果從新回合開始。</p>'+
        (list.length?'<div class="grid5">'+list.map((id,i)=>compact(id,i)).join('')+'</div>':'<p class="desc">牌庫內沒有魔法卡。</p>'));
    }
  }
  function downInfo(uid){
    const v=state.closed.find(u=>u.uid===uid);
    if(!v)return;
    const count=(v.side?state.pending:state.deck).filter(id=>id===v.id).length;
    const reason=G.revival(state,v),cost=G.reviveCost(v),limit=G.info(v).special?.recycle;
    const remaining=limit&&!G.recoveryUsed(state,v.side);
    let html='<p>第 '+(v.cell+1)+' 格 ・ HP 0'+(v.side?'':' ・ 同名牌剩 '+count+' 張')+'</p>';
    if(!v.side&&!state.control&&!state.result&&!state.queue&&v.round<state.round){
      html+='<p class="desc">消耗 '+cost+' SP 和一張同名牌，在原位回滿 HP。倒下的牌入墓，不會再次觸發登場被動，不占出牌次數。</p>'+
        '<div class="row">'+button(reason||((cost?'原地復活':'重生')+'　'+cost+' SP'),'revive',uid,!!reason)+'</div>'+
        '<div class="row">'+button(!count&&remaining&&state.lp[0]>1?'退場並復甦　−1 LP':'放棄復活　−1 LP','release',uid,false,'secondary')+'</div>';
    }else html+='<p class="desc">倒下時變成蓋牌。下回合準備時決定復活或退場。</p>';
    show('closed','蓋牌 ・ '+G.info(v).name,html);
  }
  function commands(u){
    const c=G.info(u),direct=G.undefended(state,1),heal=G.restHP(u);
    if(state.ride===u.uid)return '<button class="turnFace '+faction(u.id)+'" data-unit="'+u.uid+'">'+art(u.id)+'<b>'+c.name+'</b></button>'+
      '<div class="commands riding">'+button(icon('move')+'騎射移動','relocate',u.uid,false,'primary relocate')+
      button('留在原位','hold',u.uid,false,'secondary')+'</div>';
    const hit=direct?button(icon('direct')+'直攻 LP<small>'+(state.sp?'1 SP':'需 1 SP')+'</small>','direct',u.uid,!state.sp,'primary direct')
      :'<button data-attack="'+u.uid+'" class="primary">'+icon('go')+'普通攻擊</button>';
    return '<button class="turnFace '+faction(u.id)+'" data-unit="'+u.uid+'">'+art(u.id)+'<b>'+c.name+'</b></button>'+
      '<div class="commands'+(c.active?'':' basic')+'">'+hit+activeButton(u,true)+
      button(icon('rest')+'休息<small>'+(heal?'+'+heal+' HP':'滿血')+'</small>','standby',u.uid,false,'primary standby')+
      button(icon('move')+'移動','relocate',u.uid,G.occupied(state,0)>=9,'primary relocate')+'</div>';
  }
  function movePicker(uid){
    const u=G.living(state,0).find(v=>v.uid===uid);
    if(!u||state.queue?.[0]!==uid)return;
    show('relocate',G.info(u).name+' ・ 移動','<p>選擇一個空格。移動後，這個單位的本回合行動就結束。</p>'+positions(u.id,u));
  }
  function confirmBattle(){
    const closed=state.closed.filter(v=>!v.side&&v.round<state.round);
    if(!closed.length)return proceed();
    show('confirm','尚有 '+closed.length+' 張蓋牌','<p>直接開始會放棄復活，每張退場扣 1 LP。</p>'+
      closed.map(v=>button(mini(v.id)+'<span>'+G.info(v).name+' ・ '+(G.revival(state,v)||'可復活　'+G.reviveCost(v)+' SP')+'</span>','closed',v.uid,false,'item')).join('')+
      '<div class="row">'+button('返回','cancel','',false,'secondary')+button('放棄並開始','battle')+'</div>');
  }
  function render(message){
    const s=state,stage=G.stages[s.stage],turn=!s.control&&s.queue&&G.order(s)[0];
    document.body.classList.toggle('boss',stage.boss&&!excursion);
    $('stage').textContent=G.factions[routes[stage.route].key][0]+' ・ '+pad(stage.no)+' / 10';
    $('chapter').textContent=stage.name;
    $('map').style.visibility=$('reset').style.visibility=excursion?'hidden':'';
    if(excursion){
      $('stage').textContent='私人區域對戰';
      $('chapter').textContent=s.result?'對戰結束':(s.control?'對方':'我方')+(s.queue?'行動':'部署');
    }
    field(s,1);field(s,0);timeline(s);status(s);
    $('meter').innerHTML=G.colors.map(k=>'<span class="'+k+'">'+colorName(k)+s.levels[k]+'</span>').join('')+'<b>＋</b>';
    $('meter').disabled=busy||!!s.result||!!s.queue;
    $('setZone').hidden=!!turn;
    $('hand').innerHTML=turn?commands(turn):s.deck.map(id=>{
      const c=G.cards[id],q=G.quote(s,id);
      return '<button class="summon '+faction(id)+' '+(s.sp<q.cost||G.blocked(s,id)?'dim':'')+'" data-card="'+id+'" aria-label="'+c.name+'，'+needText(c)+'，合計 '+q.cost+' SP">'+art(id)+crest(id)+
        '<span class="cost">'+c.cost+'</span><span class="name">'+c.name+'</span><span class="skill">'+(c.spell?'✦ 魔法':c.skill)+'</span></button>';
    }).join('')||'<p>主牌已用完，仍可使用主動技。</p>';
    $('spell').innerHTML=icon('deck')+'牌庫 '+s.deck.length;
    $('spell').disabled=busy||!!s.result||!!s.queue;
    const direct=turn&&G.undefended(s,1);
    const count=direct||s.pvp||s.ride?1:G.remaining(s).length;
    $('spell').hidden=$('undo').hidden=!!turn;
    $('inspect').hidden=!turn;
    $('inspect').disabled=busy;
    if(turn){
      $('inspect').dataset.unit=turn.uid;
      $('inspect').innerHTML=icon('log')+'查看能力'+(count===1?' ・ '+G.info(turn).name:'');
    }
    $('go').hidden=!!turn&&count<2&&!busy;
    $('go').innerHTML=icon('go')+(busy?'交戰中…':s.result?'查看戰果':turn?'剩餘 '+count+' 人自動普攻':s.played?'開始行動':'略過出牌');
    $('go').disabled=busy;
    if(s.pvp&&!s.result&&!busy){
      if(s.control){
        $('go').textContent='等待對方';$('go').disabled=true;
        $('spell').disabled=$('meter').disabled=$('setZone').disabled=true;
        message='等待對方'+(s.queue?'選擇行動':'完成部署');
      }else if(!s.queue)$('go').textContent=s.played?'完成部署':'略過出牌';
    }
    $('undo').disabled=busy||!history.length||!!s.result||!!s.queue;
    for(const id of ['home','map','reset','help','log','note','foeNote','enemyInfo'])$(id).disabled=busy;
    if(excursion)$('reset').disabled=$('map').disabled=true;
    for(const id of ['enemy','ally','hand','order'])$(id).inert=busy||!!(s.control&&!s.result&&id==='hand');
    if(s.ride&&turn&&!busy)message='騎射 ・ 攻擊後可移動一次，或留在原位';
    cue(message||(s.result?'試煉結束':!persistent?'瀏覽器無法存檔，本局僅能暫時遊玩':turn?'第 '+(turn.cell+1)+' 格 '+G.info(turn).name+(direct?' ・ 直攻無視距離':' ・ 選擇行動'):s.closed.some(v=>!v.side)?'點選蓋牌決定是否復活':s.played?'已出 '+G.cards[s.played].name+(s.set[0]?' ・ 換回合時開牌':' ・ 等待行動'):'滑動選牌或點牌庫 ・ 每回合限一張'));
  }
  function show(kind,title,html) {
    modal=kind;$('panel').dataset.page=kind;
    $('heading').textContent=title;
    $('content').innerHTML=html;
    if(!$('panel').open) $('panel').showModal();
    $('panel').scrollTop=0;
  }
  function hide(){ if(modal==='pair'&&!excursion)disconnect();$('panel').close(); modal=''; }
  function button(label,action,value='',disabled=false,cls='primary') {
    return '<button class="'+cls+'" data-do="'+action+'" data-value="'+value+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  }
  function positions(id,u) {
    const mode=u?'move':'summon';
    return '<div class="positions">'+G.cells.map(k=>{
      const other=G.at(state,0,k);
      const temp=structuredClone(state);
      const probe=u?G.movePreview(temp,u,k):G.deploy(temp,id,k);
      if(u&&probe)temp.units[temp.units.findIndex(x=>x.uid===u.uid)]=probe;
      const reachable=probe&&(!G.living(temp,1).length||G.targets(temp,probe).length);
      const text=other?(other===u?'所在位置':G.info(other).name):G.down(state,0,k)?'蓋牌':G.rows[G.row(k)]+' '+(k+1);
      const match=probe&&G.inPosition(probe);
      const hints=[match?'站位符合':'',probe&&!reachable?'射程不足':''].filter(Boolean);
      return button(text+(hints.length?'<small>'+hints.join('・')+'</small>':''),mode,(u?u.uid:id)+','+k,!probe,
        'position'+(!u&&k===focusSlot?' marked':'')+(!reachable?' far':'')+(match?' matched':''));
    }).join('')+'</div>';
  }
  function needText(c) {
    return c.colors.map(k=>G.factions[k][1]+' '+c.need[k]).join(' ＋ ')||'不限等級';
  }
  const colorName=k=>G.factions[k][1];
  const gapText=q=>q.gaps.map(([k,n])=>colorName(k)+' +'+n).join('、');
  function canRaise(k){return state.sp>0&&state.levels[k]<5&&!state.result;}
  function face(c,u){
    const group=G.groups[c.faction],level=c.cost||c.level;
    const kind=u?.token?'衍生物':c.hero?'英雄':c.cost?'一般':c.id==='king'?'劇情首領':'魔物';
    const req=Object.entries(c.need).map(([k,n])=>colorName(k)+n).join('＋')||'無';
    const stats=c.spell?[]:[
      ['HP','生命',u?u.hp+'/'+c.hp:c.hp],['LP','支援',c.support&&!u?.token&&!u?.side?1:'—'],['AT','攻擊',u?G.attack(state,u):c.atk],
      ['DF','防禦',u?G.defense(state,u):c.armor],['AGI','速度',u?G.speed(state,u):c.speed],['RNG','射程',c.range]
    ];
    return '<div class="identity '+faction(c.id)+'"><div class="illustration">'+art(c.id)+'<b>Lv. '+level+'</b></div>'+
      '<div class="facts"><div>'+crest(c.id)+' '+(group?group[0]:'星門魔物')+(c.race?'<span class="lineage">'+c.race+'</span>':'')+'</div><h3>'+c.name+'</h3>'+
      '<p class="costLine"><span>影響力：<b>'+req+'</b></span><span>消耗：<b>SP'+level+'</b></span></p>'+
      '<p class="kind">'+(c.spell?'類型：魔法':'單位：'+kind)+'</p>'+
      (c.spell?'<p class="req">SET ・ 換回合開牌</p>':'<div class="numbers">'+stats.map(([tag,label,val])=>'<div><span>'+tag+' '+label+'</span><b>'+val+'</b></div>').join('')+'</div>')+'</div></div>';
  }
  function summary(c){
    if(c.spell)return '<span class="sub"><b>魔法</b>　'+c.text+'</span>';
    const extra=[];
    if(c.open)extra.push('開場 '+G.openings[c.open][0]);
    if(c.entry)extra.push('登場 '+G.entries[c.entry][0]);
    if(c.active)extra.push('主動 '+G.actions[c.active][0]+' '+G.actions[c.active][1]+' SP');
    if(c.react)extra.push('反應 '+G.reactions[c.react][0]);
    if(c.special?.invokeMoon)extra.push('特殊 引月');
    return '<span class="sub"><b>'+traitType(c)+' ・ '+c.skill+'</b>　'+c.text+'</span>'+
      (extra.length?'<span class="sub">'+extra.join(' ／ ')+'</span>':'');
  }
  let returnOffset=0;
  function peek(id,origin){
    returnOffset=$('panel').scrollTop;
    const c=G.cards[id];
    const label=origin==='levels'?'影響力':origin==='atlas'?'圖鑑':'換牌';
    const back='<div class="row">'+button('返回'+label,'backList',origin,false,'secondary')+
      (origin==='atlas'&&c.support?button('編入 LP 區','assign',c.support):'')+'</div>';
    if(c.spell)spellInfo(id,origin,back);
    else cardInfo(id,null,origin,back);
  }
  function atlas(){
    const tabs=Object.entries(G.groups).map(([k,g])=>button(g[0],'browse',k,false,'faction '+k+(k===atlasGroup?' active':''))).join('');
    show('atlas','卡牌圖鑑','<div class="tabs">'+tabs+'</div>'+homeland(atlasGroup)+'<p class="sub">'+G.groups[atlasGroup][2]+'</p>'+
      G.pool.filter(id=>faction(id)===atlasGroup).sort((a,b)=>Number(!!G.cards[b].hero)-Number(!!G.cards[a].hero)).map(id=>{
        const c=G.cards[id];
        return button(mini(id)+'<span><b>'+c.name+'</b> '+(c.hero?'<em class="heroBadge">英雄</em>':'')+'<span class="sub">'+(c.race?c.race+' ・ ':'')+needText(c)+' ・ SP'+c.cost+'</span>'+summary(c)+'</span>','peek','atlas,'+id,false,'item scan '+faction(id));
      }).join('')+'<div class="row">'+button('返回編輯','editor','',false,'secondary')+button('支援卡圖鑑','souls','',false,'secondary')+'</div>');
  }
  function souls(){
    show('souls','支援卡圖鑑','<p class="desc">基礎 1 LP，加上 5 張支援卡各 1 LP，共 6 LP。每失去 1 LP，依序發動下一張支援。</p>'+
      Object.values(G.supports).map(([name,text,id])=>button(mini(id)+'<span><b>'+G.cards[id].name+' ・ '+name+'</b><span class="sub">'+text+'</span></span>'+icon('plus'),'assign',G.cards[id].support,false,'item')).join('')+'<div class="row">'+button('返回圖鑑','backList','atlas',false,'secondary')+'</div>');
  }
  function influence(){
    const buttons=G.colors.map(k=>button('<b>'+G.factions[k][0]+'</b><span>'+colorName(k)+' '+state.levels[k]+'　'+(state.levels[k]===5?'已滿':'＋')+'</span>','raise',k,!canRaise(k),'level '+k)).join('');
    const cards=[...new Set(state.deck)].map(id=>{
      const c=G.cards[id],q=G.quote(state,id);
      return button(mini(id)+'<span><b>'+c.name+'</b> ・ '+needText(c)+
        '<span class="sub">'+(q.fee?'尚缺 '+gapText(q):'已達標')+'</span>'+summary(c)+'</span><strong>'+q.cost+' SP</strong>','peek','levels,'+id,false,'item scan '+faction(id));
    }).join('');
    show('levels','陣營影響力','<p>每級 1 SP，每色最高 5 級。影響力維持到本關結束。</p>'+
      '<div class="lineup"><b>可用 '+state.sp+' SP</b><b>總等級 '+G.total(state)+'</b></div><div class="levels">'+buttons+'</div>'+
      '<p class="desc">總費用已含影響力。點卡片查看完整能力。</p>'+cards+
      '<div class="row">'+button('返回棋盤','cancel')+'</div>');
  }
  function traitType(c){
    const p=c.position;
    if(!p)return c.id==='reaper'?'離場':'登場';
    if(p.axis==='cell')return '第 '+(p.index+1)+' 格限定';
    if(p.axis==='column')return ['左列（1、4、7）','中列（2、5、8）','右列（3、6、9）'][p.index];
    return G.rows[p.index]+'限定';
  }
  function skillBook(c,u){
    const [react,reactText]=G.reactions[c.react]||[],[name,cost,detail]=G.actions[c.active]||[];
    const [support,description]=G.supports[c.support];
    const lines=[];
    if(!u?.token){
      if(!u?.side)lines.push(['支援技能',support+' · LP 1','輪到此卡扣 LP 時，'+description]);
      if(c.open){
        const [title,text]=G.openings[c.open];
        lines.push(['開場技能',title,'回合開始時，'+text.replace(/^本回合/,'')]);
      }
    }
    if(c.active)lines.push(['主動技能',name+' · '+cost+' SP',detail]);
    if(!u?.token){
      const passive=[];
      if(c.entry){
        const [title,text]=G.entries[c.entry];
        passive.push('<b>'+title+'</b><strong>登場一次</strong>'+text);
      }
      const stateText=u&&c.position?(G.inPosition(u)?' ・ 站位符合':' ・ 未生效'):'';
      passive.push('<b>'+c.skill+'</b><strong class="'+(u&&c.position&&!G.inPosition(u)?'inactive':'eligible')+'">'+traitType(c)+stateText+'</strong>'+c.text);
      lines.push(['被動技能','',passive.join('<br>')]);
    }
    const used=u?.reacted===state.round;
    if(c.react)lines.push(['反應技能',react,G.conditions[c.trigger]+'，'+reactText+'每回合限一次。'+(used?'（已發動）':'')]);
    const special=c.special;
    if(!u?.token&&special){
      if(special.invokeMoon)lines.push(['特殊技能','引月','編入主牌，首回合自動升起星月。只持續 1 回合。無須召喚，同名或不同名的引月皆不疊加。']);
      if(special.rebirth)lines.push(['特殊技能','重生','原地復活消耗 0 SP，仍須使用一張同名主牌。']);
      if(special.rider)lines.push(['特殊技能','騎射','手動普攻、直攻或使用攻擊型主動技後，可移動一次或留在原位。']);
      if(special.recycle){
        const used=u&&G.recoveryUsed(state,u.side);
        lines.push(['特殊技能','復甦','入墓扣 LP 後，牌庫無同名牌就回收此卡。每方全隊每局共一次。'+(u?(used?'（已用完）':'（可發動）'):'')]);
      }
    }
    return '<div class="book">'+lines.map(([kind,title,text])=>'<div data-kind="'+kind+'"><em>'+kind+'</em><span>'+(title?'<b>'+title+'</b>':'')+text+'</span></div>').join('')+'</div>';
  }
  function activeButton(u,compact=false){
    if(!G.info(u).active)return '';
    const c=G.info(u), [name,cost]=G.actions[c.active];
    const targeted=G.targeted(c.active);
    const none=(targeted||c.active==='volley')&&!G.activeTargets(state,u).length;
    const reason=c.active==='feast'&&(state.lp[0]<=1||G.occupied(state,0)===9)?'需要 2 LP 及空格':state.sp<cost?'SP 不足':none?'射程不足':'';
    if(compact){
      const costText=reason?(reason==='SP 不足'?'需 '+cost+' SP':reason==='需要 2 LP 及空格'?'條件不足':reason):cost+' SP';
      return button(icon('spell')+name+'<small>'+costText+'</small>',targeted?'aim':'activate',u.uid,!!reason,'primary skillAction');
    }
    return '<div class="row">'+button(reason?name+' ・ '+reason:'主動・'+name+'　'+cost+' SP',targeted?'aim':'activate',u.uid,!!reason)+'</div>';
  }
  function aim(u){
    if(!u||!G.info(u).active)return;
    const c=G.info(u), [name,cost,description]=G.actions[c.active];
    const targets=G.activeTargets(state,u);
    show('aim',name+'　'+cost+' SP','<p>'+description+'　點選目標後消耗 SP，立即使用主動技。</p>'+
      targets.map(v=>button(mini(v.id)+'<span><b>敵方 '+(v.cell+1)+' 格　'+G.info(v).name+'</b><span class="sub">HP '+v.hp+' ／ '+G.info(v).hp+'</span></span>'+icon('go'),'activate',u.uid+','+v.uid,false,'item')).join(''));
  }
  function cardInfo(id,u,origin='',back='') {
    if(G.cards[id].spell)return spellInfo(id);
    const c=G.cards[id];
    let html=face(c,u);
    if(id==='king')html+='<p class="bill">各篇終章首領。免疫天秤裁決、星晶分解、潮汐回溯與推移，零度時停只影響一回合。</p>';
    if(!c.cost)html+='<p class="desc"><b>'+c.skill+'</b>　'+c.text+'</p>';
    if(c.cost)html+=skillBook(c,u);
    if(c.lore&&(origin==='atlas'||id==='king'))html+='<p class="legend">'+c.lore+'</p>';
    if(c.colors?.includes('moon')){
      const turns=G.moonTurns(state,u?.side||0);
      const live=screen==='battle'&&turns?'（剩 '+turns+' 回合'+(u?'，已計入數值':'')+'）':'';
      html+='<p class="moonHint">☾ 星月升起時，暗系攻擊 +6、速度 +1。'+live+'</p>';
    }
    if(c.colors?.includes('beast'))html+='<p class="sub">火影響力達 '+(c.cost+1)+' 時升一階。每階攻擊 +4，最多兩階。</p>';
    if(c.colors?.includes('crystal'))html+='<p class="sub">施法回合攻擊 +3，連續回合施法改為 +6。</p>';
    if(c.hero)html+='<p class="sub">同名英雄可編 3 張，己方場上限 1 名。'+
      (c.faction==='free'?'無陣營英雄倒下直接入墓，不能復活，可用另一張同名牌重新召喚。':'蓋牌也占名額，可用同名牌原地復活。')+'</p>';
    if(u?.lockAg?.some(end=>end>=state.round)){
      const active=u.lockAg.filter(end=>end>=state.round);
      html+='<p class="moonHint">鎖月　AG +'+active.length+'（本回合）'+
        (active.some(end=>end>state.round)?'，下回合 AG +'+active.filter(end=>end>state.round).length:'')+'</p>';
    }
    if(u?.token)html+='<p class="sub">衍生物・不觸發被動，倒下不扣 LP。</p>';
    if(u?.stop>=state.round)html+='<p>停動至第 '+u.stop+' 回合結束</p>';
    if(u){
      const targets=G.targets(state,u);
      html+='<p class="desc">'+(u.side?'敵方':'我方')+' '+(u.cell+1)+' 格 ・ '+(targets.length?'普攻隨機選自 '+targets.map(v=>v.cell+1).join('、')+' 格':G.undefended(state,1-u.side)?'可直攻 LP ・ 無視距離 ・ 1 SP':'射程不足')+'</p>';
      if(!u.side&&!state.control&&!state.result){
        if(state.queue?.[0]===u.uid&&!state.ride)html+=activeButton(u);
        else if(!state.queue)html+='<p class="sub desc">輪到此單位時，可選攻擊、'+(c.active?'主動技、':'')+'休息或移動。</p>';
      }
    }else if(!state.control&&(!origin||origin==='levels'))html+=bill(id);
    show('card',u?'場上卡片':'卡片能力',html+back);
  }
  function bill(id){
    const c=G.cards[id],q=G.quote(state,id),reason=G.blocked(state,id);
    const total=(q.fee?'影響力 '+q.fee+' ＋ ':'')+(c.spell?'魔法 ':'召喚 ')+c.cost+' ＝ '+q.cost+' SP';
    let html='<p class="bill">'+(reason||total+(q.cost>state.sp?' ・ 還差 '+(q.cost-state.sp)+' SP':''))+'</p>';
    if(reason)return html;
    if(q.fee)return html+'<div class="row">'+button('提升 '+gapText(q)+'　−'+q.fee+' SP','fund',id,state.sp<q.fee)+'</div>';
    if(!G.canPlay(state,id))return html;
    if(!c.spell)return html+positions(id);
    if(c.aim==='all')return html+'<div class="row">'+button('設定魔法　'+c.cost+' SP','cast',id)+'</div>';
    return html+G.spellTargets(state,id).map(v=>button(mini(v.id)+'<b>'+(c.aim==='grave'?'復活至':'敵方 ')+(v.cell+1)+' 格・'+G.info(v).name+'</b>'+icon('spell'),'cast',id+','+v.uid,false,'item '+c.faction)).join('');
  }
  function spellInfo(id,origin='',back=''){
    const c=G.cards[id];
    show('card','魔法能力',face(c)+'<div class="book"><div><em>魔法</em><span><b>'+c.name+'</b>　'+c.text+'</span></div></div><p class="sub">設定後在換回合時與對手同時翻開。指定目標失效時不會改選。</p>'+(!origin||origin==='levels'?bill(id):'')+back);
  }
  function compact(id,index,edit=false,cell){
    const c=G.cards[id],q=G.quote(state,id);
    return button(art(id)+'<i>'+ (c.spell?'術':'Lv')+c.cost+'</i><b>'+c.name+'</b>',edit?'replace':'play',edit?index:id+(cell===undefined?'':','+cell),false,'tile '+faction(id)+(!edit&&(G.blocked(state,id)||q.cost>state.sp)?' dim':''));
  }
  function library(cell){
    const cards=state.deck.filter(id=>cell===undefined||!G.cards[id].spell);
    const title=cell===undefined?'牌庫　'+cards.length+' / 15':'召喚至第 '+(cell+1)+' 格';
    show('library',title,'<p class="desc">'+(state.played?'已出「'+G.cards[state.played].name+'」，請開始行動。':cards.length?'任選一張。每回合最多出一張單位或魔法。':'已無可選卡牌。')+'</p><div class="grid5">'+cards.map((id,i)=>compact(id,i,false,cell)).join('')+'</div><div class="row">'+button('查看支援','support','',false,'secondary')+button('分配影響力','levels')+'</div>');
  }
  function enemyColors(s){
    return G.colors.map(k=>'<span class="'+k+'">'+colorName(k)+'<b>'+s.enemyLevels[k]+'</b></span>').join('');
  }
  function enemyView(){
    const s=state,units=G.living(s,1).sort((a,b)=>a.cell-b.cell),line=s.queue||[];
    const list=units.map(u=>{
      const idx=line.indexOf(u.uid),c=G.info(u);
      const turn=!s.queue?'':idx<0?'已行動':!idx?'行動中':'順序 '+(idx+1);
      return button(mini(u.id)+'<span><b>'+G.rows[G.row(u.cell)]+' '+(u.cell+1)+'　'+c.name+'</b>'+
        '<span class="sub">HP '+u.hp+' / '+c.hp+'　'+turn+'</span><span class="sub">攻 '+G.attack(s,u)+'　防 '+G.defense(s,u)+
        '　速 '+G.speed(s,u)+'　射程 '+c.range+'</span></span>','foeUnit',u.uid,false,'item');
    }).join('');
    const down=s.closed.filter(u=>u.side).map(u=>G.info(u).name+'（第 '+(u.cell+1)+' 格）');
    show('enemyInfo','敵方戰況','<div class="foeFacts"><b>'+s.lp[1]+' / 6 LP</b><b>'+s.enemySP+' SP</b><b>SET '+(s.set[1]?'已設定':'空')+'</b></div>'+
      '<div class="foeLevels">'+enemyColors(s)+'</div><p class="desc">支援 '+remainingSupport(s.lp[1])+' / 5　牌庫 '+s.pending.length+' 張　墓地 '+s.grave[1].length+' 張　場上 '+units.length+' 名</p>'+
      (G.eclipse(s)?'<p class="bill">日蝕 ・ 首領將攻擊全體</p>':'')+
      (list||'<p class="bill">敵方無人防守，可花 1 SP 直攻 LP。</p>')+
      (down.length?'<p class="desc">蓋牌　'+down.join('、')+'</p>':''));
  }
  function supportView(){
    show('support','我方支援','<p><b>'+state.lp[0]+' / 6 LP　支援 '+remainingSupport(state.lp[0])+' / 5</b></p>'+state.support[0].map((k,i)=>{
      const [name,text,id]=G.supports[k],used=i<6-state.lp[0];
      return '<div class="item '+(used?'spent':i===6-state.lp[0]?'selected':'')+'">'+mini(id)+'<span><b>'+(i+1)+'　'+G.cards[id].name+' ・ '+name+'</b><span class="sub">'+text+'</span></span>'+(used?'已用':i===6-state.lp[0]?'<strong>下一張</strong>':'')+'</div>';
    }).join(''));
  }
  function deck(){
    const preset=G.presets.find(p=>p.deck.join()===draft.join()&&p.support.join()===backup.join());
    const invokes=G.moonLead(draft);
    const dirty=draft.join()!==profile.deck.join()||backup.join()!==profile.support.join();
    const slots=backup.map((k,i)=>{
      const [name,,id]=G.supports[k];
      return button(art(id)+'<i>'+(i+1)+'</i><b>'+name+'</b>','swap',i,false,'tile holy');
    }).join('');
    show('deck','編輯牌組','<div class="deckTools">'+button('卡牌圖鑑','atlas','',false,'secondary')+
      '<a class="secondary" href="workshop.html" target="_blank" rel="noopener">新卡開發</a></div>'+
      '<div class="supportEdit"><b>LP 支援區　5 張</b><p class="sub">每失去 1 LP 從左到右發動一張。點卡可替換或交換順序。</p><div class="grid5">'+slots+'</div></div>'+
      (underway()&&!state.result?'<p class="bill">進行中的劇情牌組已鎖定。變更只用於新戰鬥。</p>':'')+
      (invokes?'<p class="moonHint" id="moonPreview">☾ 引月　首回合升起星月，不疊加</p>':'')+
      '<p class="sub">主牌　點選一格換牌，同名最多 3 張</p><div class="grid5">'+draft.map((id,i)=>compact(id,i,true)).join('')+'</div>'+
      '<p class="desc"><b>'+(preset?preset.name:'自訂牌組')+'</b>　'+(preset?preset.desc:'可自由混搭單位與魔法。')+'</p>'+
      '<div class="row fixed">'+button('13 套預組','presets','',false,'secondary')+button('儲存牌組','apply','',!dirty)+'</div>');
  }
  function presets(){
    show('presets','選擇預組',G.presets.map((p,i)=>button(mini(p.deck[0])+'<span><b>'+p.name+'</b><span class="sub">'+p.desc+'</span></span>'+icon('plus'),'preset',i,false,'item '+faction(p.deck[0]))).join('')+'<div class="row">'+button('返回組牌','editor')+'</div>');
  }
  function assign(key){
    if(!Object.hasOwn(G.supports,key))return;
    const [name,text,id]=G.supports[key];
    show('assign','編入 LP 區','<div class="item">'+mini(id)+'<span><b>'+G.cards[id].name+' ・ '+name+'</b><span class="sub">'+text+'</span></span></div>'+
      '<p class="desc">選擇要替換的位置。已編入的支援會交換順序，最後按「儲存牌組」生效。</p><div class="grid5">'+
      backup.map((k,i)=>button(art(G.supports[k][2])+'<i>'+(i+1)+'</i><b>'+G.supports[k][0]+'</b>','sub',i+','+key,false,'tile holy'+(k===key?' equipped':''))).join('')+'</div>'+
      '<div class="row">'+button('返回圖鑑','backList','atlas',false,'secondary')+'</div>');
  }
  function swap(i){
    const list=Object.entries(G.supports).map(([k,[name,text,id]])=>{
      const pos=backup.indexOf(k);
      return button(mini(id)+'<span><b>'+G.cards[id].name+' ・ '+name+'</b><span class="sub">'+text+'</span><span class="sub">'+(pos===i?'目前選擇':pos<0?'替換為此支援':'與第 '+(pos+1)+' 張交換')+'</span></span>'+icon(pos===i?'tick':'plus'),'sub',i+','+k,false,'item'+(pos===i?' selected':''));
    });
    show('support-edit','LP 支援 '+(i+1)+' ・ '+G.supports[backup[i]][0],list.join(''));
  }
  function catalog(){
    const tabs=Object.entries(G.groups).map(([id,f])=>button(f[0],'tab',id,false,'faction '+id+(tab===id?' active':''))).join('');
    const list=G.pool.filter(id=>faction(id)===tab).map(id=>{
      const c=G.cards[id],count=draft.filter(x=>x===id).length;
      return '<div class="candidate">'+button(mini(id)+'<span><b>'+c.name+'</b> ・ '+needText(c)+summary(c)+'</span>','peek','catalog,'+id,false,'item scan '+tab)+
        button('<b>×'+count+'</b><span>換入</span>','pick',id,id!==draft[chosen]&&count>=3,'swapIn')+'</div>';
    });
    show('catalog','換牌 ・ '+G.cards[draft[chosen]].name,'<div class="tabs">'+tabs+'</div><p class="desc">'+G.groups[tab][2]+'</p>'+list.join('')+'<div class="row fixed">'+button('返回組牌','editor')+'</div>');
  }
  function openMap(){
    if(excursion)return;
    const n=progress(),running=underway()&&!state.result;
    show('routes','單人劇情',
      '<div class="volume"><small>星曆 712 年　／　第一卷</small><strong>失落的一日</strong><b>'+n+' / 40</b><p>六月十二日的下一天，是十四日。<br>四份證詞，能否補回消失的那一天？</p></div>'+
      (running?button('續戰　'+G.stages[state.stage].name+' ・ 第 '+state.round+' 回合','resume'):'')+
      (n===40?button('閱讀終幕　四方歸航','finale'):'')+
      '<div class="routes">'+routes.map((r,j)=>{
        const done=G.stages.filter((st,i)=>st.route===j&&profile.cleared[i]).length;
        return button('<span class="figure">'+art(r.hero)+'</span><span><small>'+G.factions[r.key][0]+' ・ '+G.cards[r.hero].name+'</small><strong>'+r.title+'</strong><em>'+done+' / 10</em></span>'+icon('go'),'route',j,false,'routecard '+r.key);
      }).join('')+'</div><p class="sub endnote">'+(n===40?'四份證詞已齊。':'各篇可自由選讀，通過全 40 章解鎖終幕。')+'</p>');
  }
  const unlocked=i=>!!G.stages[i]&&(G.stages[i].no===1||!!profile.cleared[i-1]);
  function chapters(j){
    const r=routes[j];
    if(!r||excursion)return;
    show('chapters',G.factions[r.key][0],'<div class="cast '+r.key+'">'+mini(r.hero)+'<div><strong>'+r.title+'</strong><p>'+r.hook+'</p></div></div>'+
      '<details class="factionIntro '+r.key+'"><summary>陣營故事　'+G.world.nations[r.key][0]+'</summary>'+homeland(r.key)+'</details>'+
      G.stages.map((st,i)=>{
        if(st.route!==j)return '';
        const locked=!unlocked(i),clear=profile.cleared[i],active=state.stage===i&&underway()&&!state.result;
        return button('<em>'+pad(st.no)+'</em><b>'+st.name+'</b><span>'+(active?'續戰':clear?'已通關':locked?'未解鎖':st.boss?'首領戰':'挑戰')+'</span>'+icon(locked?'lock':clear?'tick':'go'),active?'resume':'stage',i,locked,'chapterRow '+r.key+(!locked&&(!clear||active)?' current':''));
      }).join('')+'<div class="row">'+button('陣營一覽','map','',false,'secondary')+'</div>');
    const row=$('content').querySelector('.current');
    if(row&&row.offsetTop+row.offsetHeight>$('panel').clientHeight)$('panel').scrollTop=row.offsetTop-$('panel').clientHeight*.5;
  }
  function readScene(i,part='before',line=0){
    const final=part==='finale',after=part==='after';
    if(excursion||(final?progress()!==40:!unlocked(i)||(after&&!profile.cleared[i])))return;
    const st=G.stages[i],r=final?null:routes[st.route],script=final?window.Chronicle.epilogue:st[part];
    if(!script?.[line])return;
    const [speaker,words]=script[line],last=line===script.length-1;
    const nav=n=>[i,part,n].join(',');
    const next=(!last?['下一句','line',nav(line+1)]:final?['返回星港','port','']:!after?['準備對戰','loadout',i]:
      !st.boss?['下一章','stage',i+1]:progress()===40?['閱讀終幕','finale','']:['陣營一覽','map','']);
    const face=speaker||(final?'whale':r.hero);
    const back=line?['上一句','line',nav(line-1)]:final?['陣營一覽','map','']:['章節一覽','route',st.route];
    const artScene=final?'gate':r.cover;
    show('scene',final?'終幕 ・ 四方歸航':pad(st.no)+'　'+st.name,
      '<div class="reader '+(final?'holy':r.key)+'"><div class="tableau" style="--vista:url(assets/'+artScene+'.webp)">'+
      '<span class="marker">'+(final?'星海空港':st.place)+'</span><div class="actor">'+art(face)+'</div></div>'+
      '<div class="speech" aria-live="polite"><div><b>'+(speaker?G.cards[speaker].name:'星界編年史')+'</b><small>'+(final?'終幕':after?'戰後':'戰前')+'　'+(line+1)+' / '+script.length+'</small></div><p>'+words+'</p></div></div>'+
      '<div class="row">'+button(...back,false,'secondary')+button(...next)+'</div>'+
      (!final&&!after?'<div class="readingTools">'+(profile.cleared[i]?button('回顧戰後','after',i,false,'readLink'):'')+(!last?button('跳過對話 ›','loadout',i,false,'readLink'):'')+'</div>':''));
  }
  function loadout(i){
    if(!unlocked(i)||excursion)return;
    const st=G.stages[i],r=routes[st.route],loan=G.presets[r.preset];
    const own=G.presets.find(p=>p.deck.join()===profile.deck.join()&&p.support.join()===profile.support.join());
    const choice=(title,p,borrow)=>button(mini(p.deck[0])+'<span><b>'+title+'</b><span class="sub">'+(p.name||'自訂牌組')+' ・ '+(G.moonLead(p.deck)?'首回合引月':'15 主牌 ＋ 5 支援')+'</span></span>'+icon('go'),borrow?'borrow':'start',i,false,'item '+(borrow?r.key:'selected'));
    show('loadout','準備對戰','<div class="cast '+r.key+'">'+mini(st.boss?'king':st.pack[0])+'<div><strong>'+pad(st.no)+'　'+st.name+'</strong><p>'+st.place+' ・ '+(st.boss?'蝕日魔王':'敵軍先鋒')+'</p></div></div>'+
      '<p class="sub">敵方前三張主牌</p><div class="recon">'+st.pack.slice(0,3).map((id,n)=>'<div>'+mini(id)+'<span>'+(n+1)+'　'+G.cards[id].name+'</span></div>').join('')+'</div>'+
      '<p class="desc">'+(st.boss?'蝕日魔王每 3 回合攻擊全體。先站穩前排，再集中火力。':loan.desc)+'</p>'+
      (underway()&&!state.result?'<p class="bill">出戰會取代「'+G.stages[state.stage].name+'」目前的戰局。</p>':'')+
      '<p class="sub">選一套牌組出戰，戰鬥中無法換牌。</p>'+choice('使用我的牌組',own||profile,false)+choice('借用劇情牌組',loan,true)+
      '<div class="row">'+button('章節一覽','route',st.route,false,'secondary')+'</div>');
  }
  function confirmStage(i){
    if(excursion||!unlocked(i))return;
    show('confirm','重新挑戰','<p>從「'+G.stages[i].name+'」的第一回合重來。使用'+(state.loan?'本章的劇情牌組':'星港儲存的牌組')+'，已開放的章節不受影響。</p><div class="row">'+button('取消','cancel','',false,'secondary')+button('確定重來',state.loan?'borrow':'start',i)+'</div>');
  }
  function start(i,loan=false){
    if(!unlocked(i)||excursion)return;
    const st=G.stages[i],p=loan?G.presets[routes[st.route].preset]:profile;
    state=G.start(i,p.deck,p.support);state.loan=loan;
    history=[];logs=[];record(st.story);embark();
    if(st.boss)cue('終章 ・ 蝕日魔王每 3 回合攻擊全體');
  }
  function result(){
    if(excursion)return duelResult();
    const i=state.stage,st=G.stages[i],win=state.result==='win';
    const survivors=G.living(state,win?0:1).map(u=>mini(u.id)).join('');
    show('result',st.name,'<div class="center"><h3>'+(win?st.boss?'本篇通關':'對戰勝利':'對戰落敗')+'</h3><div class="survivors">'+survivors+'</div><p>第 '+state.round+' 回合　'+state.lp[0]+' － '+state.lp[1]+' LP</p><p class="desc">'+
      (win?st.boss?routes[st.route].title+' ・ 完':'已開放「'+G.stages[i+1].name+'」':'可換用本章的劇情牌組再戰。')+
      '</p></div><div class="row">'+button('返回星港','port','',false,'secondary')+(win?button('閱讀後續','after',i):button('再次挑戰','loadout',i))+'</div>');
  }
  function change(fn,label) {
    if(state.control)return;
    const before={state:structuredClone(state),length:logs.length};
    let u;
    try{u=fn();}
    catch(error){
      if(!state.pvp||!Number.isInteger(error.slot))throw error;
      // An opposing LP effect cannot be previewed during undoable preparation.
      state=before.state;
      show('chain','連鎖結算','<p>退場將連帶扣除對手 LP。請先完成其他部署，剩餘蓋牌會在雙方連線結算時退場。</p>'+
        '<div class="row">'+button('返回部署','cancel')+'</div>');
      return;
    }
    if(!u) return;
    if(state.pvp)before.op=currentOp;
    history.push(before);
    if(state.pvp&&state.result)return proceed();
    if(history.length>30) history.shift();
    record(label);
    for(const note of state.notes)record(note);
    const last=state.notes.at(-1);
    state.notes=[];
    recordFinish();
    hide();save();render(last||label);play(580);
    if(state.result)result();
    if(last)$(last.startsWith('我')?'army':'opponent').animate([{background:'#d9513c',transform:'scale(1.14)'},{transform:'none'}],{duration:700});
    if(u.uid) document.querySelector('.unit[data-unit="'+u.uid+'"]')?.classList.add('new');
  }
  let currentOp;
  const editing=new Set(['assign','apply','editor','presets','preset','swap','sub','replace','tab','pick','avatar','atlas','browse','souls','join','pair','host','answer','copy','share','accept']);
  function editDeck(){if(screen!=='port'||room)return;draft=profile.deck.slice();backup=profile.support.slice(); deck();}
  $('panel').addEventListener('click',e=>{
    if(e.target===$('panel')) return hide();
    const b=e.target.closest('button[data-do]');
    if(!b||busy||b.disabled) return;
    const v=b.dataset.value;
    if(screen!=='port'&&editing.has(b.dataset.do))return;
    if(state.pvp&&['stage','start','map','route','resume','after','line','borrow','loadout','finale'].includes(b.dataset.do))return;
    currentOp=[b.dataset.do,v];
    switch(b.dataset.do) {
      case 'enemyInfo':enemyView();break;
      case 'foeUnit':{
        const u=G.living(state,1).find(vv=>vv.uid===+v);
        if(u)cardInfo(u.id,u,'','<div class="row">'+button('返回敵方戰況','enemyInfo')+'</div>');
        break;
      }
      case 'cancel': hide();break;
      case 'audio':profile[v]=!profile[v];configure();refreshPort();mix();save();audioPanel();break;
      case 'port':port();break;
      case 'pair':pairing();break;
      case 'host':beginPair(true);break;
      case 'join':join();break;
      case 'answer':beginPair(false);break;
      case 'accept':case 'copy':case 'share':pairAction(b.dataset.do);break;
      case 'avatar':
        if(G.heroes.includes(v)||profile.owned.includes(v)){
          profile.avatar=v;save();refreshPort();hide();
        }
        break;
      case 'atlas':atlas();break;
      case 'browse':atlasGroup=v;atlas();break;
      case 'souls':souls();break;
      case 'peek':{const [origin,id]=v.split(',');focusSlot=undefined;peek(id,origin);break;}
      case 'backList':{
        if(v==='levels')influence();else if(v==='catalog')catalog();else atlas();
        $('panel').scrollTop=returnOffset;break;
      }
      case 'levels':influence();break;
      case 'raise':
        if(canRaise(v)){
          change(()=>G.invest(state,v),G.factions[v][0]+'影響力 +1');
          influence();
        }break;
      case 'aim':aim(G.living(state,0).find(u=>u.uid===+v));break;
      case 'activate':{
        const [uid,target]=v.split(',').map(Number);
        proceed({uid,target,type:'skill'});break;
      }
      case 'closed':downInfo(+v);break;
      case 'release':change(()=>G.release(state,+v),'放棄復活');break;
      case 'revive':change(()=>G.revive(state,+v),'原地復活 ・ 消耗 '+G.reviveCost(state.closed.find(u=>u.uid===+v))+' SP 及一張同名牌');break;
      case 'battle':proceed();break;
      case 'fund':{
        const q=G.quote(state,v);
        if(state.sp>=q.fee&&q.fee){
          change(()=>q.gaps.every(([k,n])=>G.invest(state,k,n)),gapText(q));
          cardInfo(v);
        }break;
      }
      case 'editor':deck();break;
      case 'support':supportView();break;
      case 'presets':presets();break;
      case 'preset':draft=G.presets[v].deck.slice();backup=G.presets[v].support.slice();deck();break;
      case 'assign':assign(v);break;
      case 'swap':swap(+v);break;
      case 'sub':{
        const [i,k]=v.split(','),j=backup.indexOf(k);
        if(j>=0)backup[j]=backup[i];
        backup[i]=k;deck();break;
      }
      case 'replace':chosen=+v;tab=faction(draft[chosen]);catalog();break;
      case 'tab':tab=v;catalog();break;
      case 'pick':{
        const copy=draft.slice();copy[chosen]=v;
        if(G.validDeck(copy)){draft=copy;deck();}
        else $('heading').textContent='請保留至少一名戰鬥單位';
        break;
      }
      case 'play':{
        const [id,cell]=v.split(',');
        focusSlot=Number(cell);cardInfo(id);break;
      }
      case 'cast':{
        const [key,target]=v.split(',');
        change(()=>G.setSpell(state,key,target?+target:undefined),'SET・'+G.magic[key].name);
        break;
      }
      case 'apply':if(G.validDeck(draft)&&G.validSupport(backup)){profile.deck=draft.slice();profile.support=backup.slice();if(!underway()&&!state.result)state=G.start(state.stage,profile.deck,profile.support);port();}break;
      case 'resume':if(underway()&&!state.result)embark();break;
      case 'route':chapters(+v);break;
      case 'stage':readScene(+v);break;
      case 'line':{const [i,part,n]=v.split(',');readScene(+i,part,+n);break;}
      case 'after':readScene(+v,'after');break;
      case 'finale':readScene(0,'finale');break;
      case 'loadout':loadout(+v);break;
      case 'borrow':start(+v,true);break;
      case 'start':start(+v);break;

      case 'map':openMap();break;
      case 'move':{
        const [uid,cell]=v.split(',').map(Number);
        proceed({uid,type:'move',cell});break;
      }
      case 'summon':{
        const [id,cell]=v.split(',');
        const c=G.cards[id];
        change(()=>G.deploy(state,id,+cell),c.name+(c.open?'登場 ・ 下回合'+G.openings[c.open][0]:c.entry?'・登場被動 '+G.entries[c.entry][0]:'登場'));
        break;
      }
    }
  });
  $('close').onclick=hide;
  $('meter').onclick=influence;
  $('map').onclick=openMap;
  $('reset').onclick=()=>confirmStage(state.stage);

  $('help').onclick=()=>show('help','戰鬥指南',[
    ['牌庫','主牌 15 張，全部可以直接選。每回合最多出 1 張，單位與魔法共用次數。滑動底部卡列或點「牌庫」。可略過出牌保留 SP。'],
    ['影響力','雙方起始 5 SP，從第二回合起每回合各 +2。每花 1 SP 可永久提升一色 1 級，本關上限 5。單色 Lv3 先要影響力 3，再付 3 SP。可在卡片上一次補足，或點四色列分配。'],
    ['種類','混色卡同時檢查兩色並享有兩方加成。英雄同名可編 3 張，己方在場限一，含蓋牌。無陣營英雄只付 SP，死亡直接入墓，不可復活，可用另一張同名牌重召。'],
    ['魔法','設定時支付 SP，魔法放入棋盤外的 SET 區。雙方行動完畢後，換回合時一同翻開，結算後入墓。連續回合施法會加強水系傷害。靈芯重啟只能將非無陣營同伴復活至原格。'],
    ['生命','雙方各 6 LP。放棄復活或正式單位遭直接送墓時，該方失去 1 LP。歸零落敗。'],
    ['直攻 LP','對方沒有存活單位時，普通攻擊改為直攻。每名單位可花 1 SP 使對方失去 1 LP，無視距離與前方隊友。蓋牌不防守。對方仍有活著的單位時，射程不足也不能直攻。雙方適用相同規則。'],
    ['移動與休息','輪到單位時只能選一個指令。移動至己方任一空格或休息都不花 SP，並結束該單位本回合的行動。休息回復最大 HP 的四分之一，無條件進位，最多回到滿血。'],
    ['特殊技能','重生復活免 SP，需同名牌。騎射允許手動攻擊後再移動一次。復甦在入墓扣 LP 後，牌庫無同名牌時回收自身，每方所有卡共用一次，每局重置。'],
    ['復活','可復活單位 HP 歸零後原位蓋牌。下回合點蓋牌，付 1 SP（重生為 0 SP）並消耗牌庫同名牌，原卡入墓，滿血復活。不觸發登場被動，不占出牌次數。同名 3 張含首張，最多一般復活 2 次。'],
    ['支援','前 5 次失去 LP，各立即發動一張支援。戰場中央上排為敵方卡背，下排為我方支援。灰色打叉代表已用，金框是我方下一張。點我方可查看順序，點敵方只顯示公開戰況。請在星港編輯牌組，開戰後鎖定。全軍效果只作用在當時在場的單位。'],
    ['衍生物','由登場被動或主動技特殊召喚。衍生物不發動開場、被動或離場被動，不進墓地，也不扣 LP。'],
    ['陣型','兩軍前排在中央，1～3 為前排、4～6 中排、7～9 後排。行動時點「移動」選擇空格。射程按有人的橫排計算，含自己前方的同伴，空排跳過。'],
    ['行動','結算時依 AG 由高到低，同速隨機決定。普通攻擊從射程內隨機選敵。矮人護商可用 0 SP 指定攻擊。'],
    ['星月升起','暗系攻擊 +6、速度 +1，含混色。主牌有噬月狼衛或銀夜公女，首回合自動升起星月，限 1 回合，不疊加。每 3 回合自然升起一次。鎖月使剩餘時間 +2，永夜帷幕從開牌回合起至少維持 3 回合。點半場上方的星月列查看剩餘時間。'],
    ['英雄開場','每個陣營都有英雄，只有英雄擁有開場技能。每次換回合先結算 SET 魔法，再由存活的英雄依當下 AG 從高到低各發動一次，同速隨機。召喚當下不發動。'],
    ['登場被動','從牌庫召喚時發動一次。換回合、移動與復活都不會重複發動。'],
    ['站位被動','依卡面指定格、橫排或直列發動。移出立即失效，移回即恢復。點卡片查看條件。'],
    ['技能','依卡片條件在受傷、移動、休息或 SET 開牌後發動反應，每回合最多一次。普通攻擊只操作目前這一位，主動技取代普攻。'],
    state.pvp?['連線行動','每個單位各選一次指令。雙方逐一同步行動。']:['自動普攻','剩兩人以上可行動時才顯示。按下後，包含目前單位在內，本回合剩下的我方單位都會依序普攻，不使用主動技。清空敵方後會暫停，讓你決定是否花 SP 直攻。下回合恢復手動。'],
    state.pvp?['私人對戰','每回合輪替部署先後，雙方依序完成部署。單位依速度行動，對戰中離開會中斷連線。']:['增援','電腦也使用 15 張牌和 5 張支援，依關卡策略支付影響力、出牌和復活費用。回溯把敵人放到牌庫底。'],
    ['進度',state.pvp?'私人對戰僅限本次連線。單人劇情的進度會保留。':persistent?'自動儲存。準備時可撤銷操作。每次選擇行動後自動儲存。':'瀏覽器未允許存檔，離開後可能失去進度。']
  ].map(([k,v])=>'<p class="desc"><b>'+k+'</b>　'+v+'</p>').join('')+'<p class="desc">星界編年史　v0.8.1</p>');
  $('log').onclick=()=>{
    show('log','戰鬥紀錄','<p>敵方牌庫　'+(state.pvp?state.pending.length+' 張':state.pending.map(k=>G.cards[k].name).join('、')||'空')+'</p>'+
      state.grave.map((list,i)=>'<p>'+(i?'敵方':'我方')+'墓地　'+(list.map(k=>G.cards[k]?.name).join('、')||'空')+'</p>').join(''));
    for(const x of logs.slice().reverse()){
      const div=document.createElement('div'), b=document.createElement('b');
      div.className='record'; b.textContent='R'+x.round;
      div.append(b,x.text.startsWith('敵方 LP −1・支援')?'敵方 LP −1':x.text); $('content').append(div);
    }
  };
  $('rate').onclick=()=>{profile.rate=profile.rate%3+1;configure();save();};
  $('sound').onclick=audioPanel;
  $('undo').onclick=()=>{
    if(!history.length||busy)return;
    const last=history.pop();state=last.state;logs.length=Math.min(last.length,logs.length);
    save();render('已撤銷上一步');play(380);
  };
  $('spell').onclick=()=>library();
  $('note').onclick=supportView;
  $('enemyInfo').onclick=$('foeNote').onclick=enemyView;
  document.querySelector('main').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy)return;
    const {card,unit,slot,closed,attack}=b.dataset;
    if(closed)return downInfo(+closed);
    if(b.dataset.do==='relocate')return movePicker(+b.dataset.value);
    if(['hold','standby','direct'].includes(b.dataset.do))return proceed({type:b.dataset.do,uid:+b.dataset.value});
    if(attack)return proceed({type:'attack',uid:+attack});
    if(b.dataset.do==='aim')return aim(G.living(state,0).find(u=>u.uid===+b.dataset.value));
    if(b.dataset.do==='activate')return proceed({type:'skill',uid:+b.dataset.value});
    if(card){focusSlot=undefined;cardInfo(card);}
    if(unit){
      const u=state.units.find(x=>x.uid===+unit);
      if(u)cardInfo(u.id,u);
    }
    if(slot&&!state.result)library(+slot);
  });
  const delay=ms=>new Promise(done=>setTimeout(done,Math.round(ms/profile.rate)));
  function strike(origin,targets) {
    if(!origin || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect=origin.getBoundingClientRect(), x=rect.left+rect.width/2, y=rect.top+rect.height*.4;
    for(const change of targets) {
      const {uid}=change;
      const el=document.querySelector('.unit[data-unit="'+uid+'"]');
      if(!el||el===origin)continue;
      const end=el.getBoundingClientRect(), dx=end.left+end.width/2-x, dy=end.top+end.height*.4-y;
      const line=document.createElement('i'), angle=' rotate('+Math.atan2(dy,dx)+'rad)';
      line.className='streak';
      Object.assign(line.style,{left:(x-54)+'px',top:y+'px',color:G.isHealing(change)?'#7dffca':origin.closest('#enemy')?'#ff6f83':'#86e8ff'});
      document.body.append(line);
      const fx=line.animate([{transform:'translate(0,0)'+angle,opacity:.4},
        {transform:'translate('+dx+'px,'+dy+'px)'+angle,opacity:1}],{duration:170/profile.rate,easing:'ease-in'});
      fx.onfinish=()=>line.remove();
    }
  }
  const openingDuration=()=>Math.max(900,1520/profile.rate);
  function showOpening(event,openings){
    const s=event.snapshot,u=s.units.find(x=>x.uid===event.trigger),c=G.info(u);
    const [name,description]=G.openings[c.open],box=$('opening');
    const detail=c.open==='moonRush'?(u.moonRush===6?'星月升起　AG +2 ＋ 4 ＝ +6':'本回合 AG +2')+'　速度 '+G.speed(s,u):description;
    $('round').textContent='第 '+s.round+' 回合';
    $('order').innerHTML=openings.map(e=>{
      const hero=s.units.find(x=>x.uid===e.trigger);
      return '<span class="token ally '+(e.index===event.index?'casting':e.index<event.index?'spent':'')+'">'+art(hero.id)+'<b>'+e.ag+'</b></span>';
    }).join('');
    const current=$('order').querySelector('.casting');
    if(current)$('order').scrollLeft=current.offsetLeft-$('order').clientWidth/2+current.offsetWidth/2;
    const rect=$('enemy').getBoundingClientRect();
    box.style.top=(rect.top+rect.height/2)+'px';
    box.style.setProperty('--time',openingDuration()+'ms');
    box.innerHTML='<div class="invocation '+c.open+'"><div class="halo"><div>'+art(c.id)+'</div></div>'+
      '<div class="incantation"><small>英雄開場　'+event.index+' / '+event.total+'　·　AG '+event.ag+'</small>'+
      '<strong>'+c.name+'<i>✦</i>'+name+'</strong><span>'+detail+'</span></div></div>';
    box.hidden=false;
    play(660);
  }
  function animateMove(event){
    const side=event.snapshot.units.find(u=>u.uid===event.actor)?.side||0;
    const el=document.querySelector('.unit[data-unit="'+event.actor+'"]');
    const prev=el?.getBoundingClientRect();
    field(event.snapshot,side);
    const moved=document.querySelector('.unit[data-unit="'+event.actor+'"]');
    if(!moved||!prev||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const target=moved.getBoundingClientRect();
    moved.animate([{transform:'translate('+(prev.left-target.left)+'px,'+(prev.top-target.top)+'px)'},
      {transform:'translate(0,0)'}],{duration:480/profile.rate,easing:'ease-in-out'});
  }
  async function animate(event,openings) {
    const s=event.snapshot;
    if(event.shown){
      const overlay=$('reveal');
      overlay.innerHTML=event.shown.map((id,side)=>id?'<div class="tile '+faction(id)+'">'+art(id)+'<i>'+(side?'敵方':'我方')+'</i><b>'+G.cards[id].name+'</b></div>':'').join('');
      overlay.hidden=false;
      await delay(1080);
      overlay.hidden=true;
    }
    if(event.sync){
      field(s,1);timeline(s);
      const added=G.living(s,1).find(u=>u.born===s.round);
      if(added){
        document.querySelector('.unit[data-unit="'+added.uid+'"]')?.classList.add(added.id==='king'?'arrive':'new');
      }
    }
    if(event.opening)showOpening(event,openings);
    if(event.from!=null)animateMove(event);
    const lead=document.querySelector('.unit[data-unit="'+(event.actor||event.trigger)+'"]');
    if(event.actor)document.querySelector('.unit.current')?.classList.remove('current');
    if(lead)lead.classList.add('acting');
    if(event.opening)lead?.classList.add('channeling');
    if(event.direct){
      const target=$(event.defender?'opponent':'army');
      target.animate([{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 24px #ff8161',background:'#ad3423'},{boxShadow:'none'}],{duration:790/profile.rate});
    }
    const token=document.querySelector('.token[data-unit="'+event.actor+'"]');
    token?.classList.add('acting');
    cue(event.label);
    status(s);
    if(event.sacrifice){field(s,0);field(s,1);}
    if(event.lp){
      const marker=$(event.label.startsWith('我')?'army':'opponent');
      const side=marker===$('army')?0:1;
      if(s.lp[side]>0)$(side?'foeSlots':'slots').children[5-s.lp[side]]?.classList.add('triggered');
      marker.animate([{background:'#bc5122',transform:'scale(1.12)'},{background:'#061329',transform:'none'}],{duration:700/profile.rate});
    }
    strike(lead,event.changes);
    await delay(180);
    play(event.direct?'direct':event.from!=null?'step':event.rest||event.changes.some(G.isHealing)?'heal':
      event.shown||event.opening||event.trigger?'skill':event.actor?'hit':720);
    for(const change of event.changes) {
      const {uid,delta}=change,healing=G.isHealing(change);
      const u=s.units.find(x=>x.uid===uid), el=document.querySelector('.unit[data-unit="'+uid+'"]');
      if(!el)continue;
      el.classList.add(!u.hp?'down':healing?'recover':'hit');
      const pop=document.createElement('span');
      pop.className='popup'+(healing?' heal':'');
      pop.textContent=delta===0&&!healing?'格擋':G.hpText(change);
      el.append(pop);
      el.querySelector('.life').innerHTML=icon('heart')+u.hp+' / '+G.info(u).hp;
      const bar=el.querySelector('.hp i');
      bar.style.transitionDuration=365/profile.rate+'ms';
      bar.style.width=100*u.hp/G.info(u).hp+'%';
      for(const fx of [el,pop]) for(const a of fx.getAnimations()) a.playbackRate=profile.rate;
      if(!u.hp) document.querySelector('.token[data-unit="'+uid+'"]')?.remove();
    }
    if(event.opening){
      await new Promise(done=>setTimeout(done,openingDuration()-180/profile.rate));
      $('opening').hidden=true;
      lead?.classList.remove('channeling');
    }else await delay(630);
    lead?.classList.remove('acting');token?.remove();
    if(event.shifted){field(s,1);field(s,0);}
    document.querySelectorAll('.popup').forEach(el=>el.remove());
    document.querySelectorAll('.hit,.recover').forEach(el=>el.classList.remove('hit','recover'));
  }
  async function proceed(choice=null,auto=false,packet=null){
    if(busy||state.result&&(!state.pvp||state.counted))return;
    let plan;
    if(state.pvp){
      if(!room||!!state.control!==!!packet||auto)return;
      busy=true;hide();render();
      try{plan=await duelPlan(choice,packet);}
      catch{busy=false;return broken(room,'對戰指令不一致或連線中斷。');}
    }else plan=auto?G.autoAttack(state):G.advance(state,choice);
    if(!plan)return;
    hide();busy=true;
    try{
      render();
      const openings=plan.events.filter(e=>e.opening);
      for(const event of plan.events)await animate(event,openings);
    }catch(error){
      console.error('戰鬥演出中斷',error);
    }finally{
      $('opening').hidden=true;
      for(const event of plan.events)record(event.log,event.snapshot.round);
      state=plan.state;if(state.pvp)room.base=structuredClone(state);history=[];logs=logs.slice(-80);
      recordFinish();
      busy=false;save();render();
      if(state.result){play(state.result==='win'?'victory':'loss');result();}
      else if(state.pvp)queueMicrotask(drain);
    }
  }
  $('go').onclick=()=>{
    if(busy)return;
    if(state.result)return result();
    if(state.queue)return proceed(null,true);
    confirmBattle();
  };
  $('setZone').onclick=zoneInfo;
  if(!logs.length)record(G.stages[state.stage].story);
  save(); configure(); render(saved&&!state.result?'已接續上次的戰鬥':null);
  navigate('title');
  if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
})();
