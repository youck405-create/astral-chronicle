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
  for(const id of ['log','help','map','reset','deck','undo','close']) $(id).insertAdjacentHTML('afterbegin',icon(id));
  function art(id) {
    const index=G.cards[id].art, extra=index>=12;
    const n=index>=42?index-42:index>=32?index-32:index>=22?index-22:extra?index-12:index, cols=extra?5:4, gap=extra?100:50;
    return '<span aria-hidden="true" class="art'+(index>=42?' extra arcana':index>=32?' extra legends':index>=22?' extra conflux':extra?' extra':'')+'" style="--x:'+n%cols*100/(cols-1)+'%;--y:'+Math.floor(n/cols)*gap+'%"></span>';
  }
  const faction=id=>G.cards[id].faction||'neutral';
  function crest(id){
    const c=G.cards[id];
    return c.cost?'<span class="crests">'+(c.colors.length?c.colors:['free']).map(k=>'<span class="crest '+k+'">'+G.groups[k][1]+'</span>').join('')+'</span>':'';
  }
  const mini=id=>'<span class="mini">'+art(id)+'</span>';
  const pad=n=>String(n).padStart(2,'0');
  const key='astral.campaign.v4';
  const first=G.presets[0];
  let profile={deck:first.deck.slice(),support:first.support.slice(),best:{},rate:1,sound:true,music:true,avatar:'oracle',owned:['oracle','knight'],credits:0,wins:0,games:0,guild:'',claim:''};
  let state=G.start(),history=[],logs=[],tab='holy',draft,backup,focusSlot,chosen=-1;
  let busy=false,persistent=true,modal='',saved=false,migrated=false;
  const scenery=window.Voyage;
  const main=document.querySelector('main');
  let screen='title',excursion=null,atlasGroup='holy';
  const badges=['oracle','knight','sprite','frost','reaper','aurora','duchess','titan','whale','cavalier','doll','phoenix'];
  const portLinks=[
    ['arena','競技場','go'],['file','組牌','deck'],['league','大會','cup'],['shop','商店','bag'],
    ['supply','補給','gift'],['talk','交談','chat'],['guild','公會','guild']
  ];
  Object.assign(paths,{
    replay:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7M10 8l6 4-6 4z',
    ship:'M12 2v17M10 4 3 15l7-1zM14 6l6 8-6-1zM2 17h20l-4 4H6z',
    cup:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5M7 21h10M10 8h4M12 6v4',
    bag:'M4 8h16l2 13H2zM8 10V6a4 4 0 0 1 8 0v4M12 12l2 3-2 3-2-3z',
    gift:'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C-1 8 7-5 12 8c13 0 5-13 0 0',
    chat:'M5 4h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 4v-4a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3M7 9h10M7 13h6',
    guild:'M12 2 3 5v7q1 6 9 10 8-4 9-10V5zM12 6l1.6 4L17 11l-3.4 1.4L12 17l-1.6-4.6L7 11l3.4-1z'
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
    if(where!=='title'||navigator.userActivation?.hasBeenActive)mix();
  }
  const underway=()=>!!(state.round>1||state.played||history.length||state.queue);
  const destination=()=>state.result==='win'&&state.stage<G.stages.length-1?state.stage+1:state.stage;
  function refreshPort(){
    const i=destination(),j=Object.keys(profile.best).length;
    const win=profile.games?Math.round(profile.wins*100/profile.games)+'%':'—';
    $('passport').innerHTML='<span class="portraitCoin">'+art(profile.avatar)+'</span><span><b>星界旅人</b><em>Lv. '+(j+1)+'</em><small>航程 '+j+' / 5　勝率 '+win+'</small></span>';
    $('jukebox').innerHTML=icon(profile.music||profile.sound?'sound':'mute');
    $('replay').innerHTML=icon('replay');
    $('atlas').innerHTML=icon('log')+'<span>卡牌圖鑑</span>';
    $('boarding').innerHTML='<div><small>單人航線　/　'+pad(i+1)+'　'+(!state.result&&underway()?'第 '+state.round+' 回合':'待啟航')+'</small><strong>'+G.stages[i].name+'</strong></div>'+
      '<div class="route">'+G.stages.map((_,k)=>'<i class="'+(k===i?'here':profile.best[k]?'done':'')+'"></i>').join('')+icon('map')+'</div>';
    $('depart').innerHTML=icon('ship')+(!state.result&&underway()?'繼續旅程':'單人出航');
    $('guide').innerHTML=icon('help')+'新手教學';
    $('concourse').innerHTML=portLinks.map(([id,label,path])=>'<button data-port="'+id+'"><span>'+icon(path)+'</span>'+label+'</button>').join('');
  }
  function port(){
    if(busy)return;
    hide();
    if(excursion){
      ({state,logs,history}=excursion.campaign);
      excursion=null;
    }
    save();refreshPort();navigate('port');
  }
  function embark(){
    hide();navigate('battle');render();play('gate');
    if(state.result)result();
  }
  function trip(type,i){
    if(!excursion)excursion={type,campaign:{state,logs,history}};
    start(i);
  }
  function recordFinish(){
    if(!state.result||state.counted)return;
    state.counted=true;
    profile.games++;
    if(state.result==='win'){
      profile.wins++;
      profile.credits+=2;
      if(!excursion)profile.best[state.stage]=Math.min(profile.best[state.stage]||Infinity,state.round);
    }
  }
  function tripResult(){
    const won=state.result==='win',league=excursion.type==='league',more=league&&won&&state.stage<2;
    show('result',league?'星港盃 ・ 第 '+(state.stage+1)+' 戰':'競技場','<p class="desc">'+(won?(league&&!more?'星港盃冠軍':'挑戰成功')+' ・ 星幣 +2':'挑戰失敗')+'</p><div class="row">'+button('返回星港','port','',false,'secondary')+
      button(more?'下一戰':'重新挑戰','trip',excursion.type+','+(more?state.stage+1:league?0:state.stage))+'</div>');
  }
  function traveler(){
    show('passport','旅人資料','<p>星界旅人　'+(profile.guild?G.groups[profile.guild][0]:'尚未加入公會')+'</p><p class="desc">星幣 '+profile.credits+'　戰績 '+profile.wins+' 勝 '+(profile.games-profile.wins)+' 敗</p>'+
      '<p class="sub">每首次通過一條航線升一級。勝率統計本版起完成的對戰。</p><div class="grid5">'+profile.owned.map(id=>button(art(id)+'<b>'+G.cards[id].name+'</b>','avatar',id,false,'tile '+faction(id)+(profile.avatar===id?' equipped':''))).join('')+'</div><div class="row">'+button('更換頭像 ・ 前往商店','portLink','shop')+'</div>');
  }
  function shop(){
    show('shop','星港商店　✦ '+profile.credits,'<p class="sub">旅人頭像只改變外觀。每場勝利獲得 2 星幣。</p>'+
      badges.map(id=>{
        const owned=profile.owned.includes(id),current=profile.avatar===id;
        return button(mini(id)+'<span>'+G.cards[id].name+'</span><b>'+(current?'使用中':owned?'換上':'兌換 2 星幣')+'</b>','avatar',id,current||(!owned&&profile.credits<2),'item');
      }).join(''));
  }
  const dateKey=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
  const chats=[
    ['哪裡能看到卡牌能力？','去碼頭右邊翻開卡牌圖鑑。戰鬥時也可以點四色影響力列，再點想看的卡。'],
    ['初次出航該帶誰？','天翼司令放後排，偶數回合普攻能回復 SP。第二位可以派聖壁軍團長守前排。'],
    ['星門後面有什麼？','穿過暮色林道就能看見碎星迴廊。旅人都說，月蝕要塞深處有一把通往王座的星鑰。']
  ];
  function talk(i){
    show('talk','碼頭交談','<div class="item">'+mini('oracle')+'<span><b>天翼司令</b><span class="sub">'+(chats[i]?.[1]||'登船前還有一點時間。想問我什麼？')+'</span></span></div>'+chats.map(([q],k)=>button(q,'talk',k,false,'item')).join(''));
  }
  function portLink(id){
    switch(id){
      case 'file':editDeck();break;
      case 'arena':show('arena','競技場','<p>選一支電腦隊伍進行單場練習。離開練習後會保留原本的單人航程。</p>'+
        G.stages.map((st,i)=>button(mini(st.start[1])+'<span>'+st.name+'</span>'+icon('go'),'trip','arena,'+i,false,'item')).join(''));break;
      case 'league':show('league','星港盃','<p>使用目前的牌組連勝三支電腦隊伍。每場重新補滿 LP，落敗或離開即結束本次大會。單人航程會保留。</p><p class="desc">星門試煉　→　暮色林道　→　碎星迴廊</p><div class="row">'+button('參加大會','trip','league,0')+'</div>');break;
      case 'shop':shop();break;
      case 'supply':show('supply','每日補給','<p>每天可免費領取 2 星幣，在商店兌換旅人頭像。</p><div class="row">'+button(profile.claim===dateKey()?'今日已領取':'領取 2 星幣','claim','',profile.claim===dateKey())+'</div>');break;
      case 'talk':talk();break;
      case 'guild':show('guild','旅人公會','<p class="sub">選擇旅人資料中的公會歸屬。可隨時更換，不影響牌組。</p>'+G.colors.map(k=>button(crest(G.unitIds.find(id=>G.cards[id].faction===k))+'<span><b>'+G.groups[k][0]+'</b><span class="sub">'+G.groups[k][2]+'</span></span>'+(profile.guild===k?'已加入':'加入'),'guild',k,profile.guild===k,'item')).join(''));break;
    }
  }
  function guide(step=0,wrong=false){
    const lessons=[
      ['部署','天翼司令需要光 2 與 2 SP。現在光 0，第一次召喚共要花多少 SP？',['2 SP','4 SP'],1,'提升兩級光要 2 SP，召喚另付 2 SP。'],
      ['站位','哪個位置可以發動天翼司令的「聖光供給」？',['後排 7～9','前排 1～3'],0,'後排才符合站位。偶數回合普攻時可回復 1 SP。'],
      ['直攻','對手只剩蓋牌，你的後排單位射程 1，還有 1 SP。可以直攻嗎？',['可以','不可以'],0,'直攻無視距離。花 1 SP 就能扣對方 1 LP。']
    ];
    if(step===3)return show('lesson','準備出航','<p>你已經掌握部署、站位與直攻。輪到單位時，也可以移動或休息來取代攻擊。</p><div class="row">'+button('戰鬥指南','manual','',false,'secondary')+button('返回星港','port')+'</div>');
    const [name,q,answers,correct,hint]=lessons[step];
    show('lesson','教學 '+(step+1)+' / 3　'+name,'<div class="item">'+mini('oracle')+'<span>'+q+'</span></div>'+
      (wrong?'<p class="bill">'+hint+'</p>':'')+'<div class="row">'+answers.map((a,i)=>button(a,'lesson',i===correct?step+1:-(step+1),false,'secondary')).join('')+'</div>');
  }
  $('passport').onclick=traveler;
  $('jukebox').onclick=audioPanel;
  $('replay').onclick=()=>navigate('title');
  $('begin').onclick=()=>{port();play('gate');};
  $('home').onclick=()=>{if(!busy)excursion?show('leave','離開挑戰','<p>本次挑戰進度將結束。原本的單人航程不受影響。</p><div class="row">'+button('繼續挑戰','cancel','',false,'secondary')+button('返回星港','port')+'</div>'):port();};
  $('atlas').onclick=()=>atlas();
  $('boarding').onclick=openMap;
  $('depart').onclick=()=>state.result?start(destination()):embark();
  $('guide').onclick=()=>guide();
  $('concourse').onclick=e=>{const link=e.target.closest('[data-port]');if(link)portLink(link.dataset.port);};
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
    const data=JSON.parse(localStorage.getItem(key)||localStorage.getItem('astral.campaign.v3')||localStorage.getItem('astral.campaign.v2'));
    if(data?.profile){
      const p=data.profile;
      if(typeof p.music==='boolean'){profile.music=p.music;profile.sound=p.sound===true;}
      if(Array.isArray(p.owned))profile.owned=[...new Set([...profile.owned,...p.owned.filter(id=>badges.includes(id))])];
      if(profile.owned.includes(p.avatar))profile.avatar=p.avatar;
      if(G.colors.includes(p.guild))profile.guild=p.guild;
      for(const k of ['wins','games','credits'])if(Number.isSafeInteger(p[k])&&p[k]>=0)profile[k]=p[k];
      if(typeof p.claim==='string')profile.claim=p.claim;
      if([1,2,3].includes(p.rate))profile.rate=p.rate;
      G.stages.forEach((_,i)=>{const r=p.best?.[i];if(Number.isSafeInteger(r)&&r>0)profile.best[i]=r;});
      if(G.validDeck(p.deck)&&G.validSupport(p.support)&&valid(data.state)){
        profile.deck=p.deck;profile.support=p.support;state=data.state;
        if(Array.isArray(data.logs))logs=data.logs.filter(x=>Number.isSafeInteger(x?.round)&&typeof x.text==='string').slice(-120);
        if(Array.isArray(data.history))history=data.history.filter(x=>valid(x?.state)&&!x.state.result&&x.length>=0&&x.state.stage===state.stage&&x.state.round===state.round&&Number.isInteger(x.length)).slice(-30);
        saved=state.round>1||state.played||history.length||state.queue;
      }else if(Array.isArray(p.deck)&&p.deck.length===4&&p.deck.every(id=>G.unitIds.includes(id))){
        const expanded=[...p.deck,...first.deck].slice(0,15);
        if(G.validDeck(expanded))profile.deck=expanded;
        const stage=data.state?.stage;
        state=G.start(Number.isInteger(stage)&&G.stages[stage]?stage:0,profile.deck,profile.support);
        migrated=true;
      }
    }
  }catch{/* Keep a playable default if storage is unavailable. */}
  function save() {
    try { localStorage.setItem(key,JSON.stringify({profile,...(excursion?.campaign||{state,logs,history})})); }
    catch { persistent=false; }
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
    return '<button class="unit '+faction(u.id)+(s.queue?.[0]===u.uid?' current':'')+'" '+(u.id==='king'?'data-king ':'')+'data-unit="'+u.uid+'" data-pos="'+pos+'" aria-label="'+label+'">'+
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
      if(v)return '<button class="closed" data-closed="'+v.uid+'">'+art(v.id)+'<span>'+G.info(v).name+'</span><b>'+(!side&&!G.revival(s,v)?'復活 1 SP':'蓋牌')+'</b></button>';
      const label=G.rows[G.row(cell)]+' '+(cell+1);
      if(side||s.result||s.queue)return '<span class="slot vacant" data-pos="'+(cell+1)+'">'+label+'</span>';
      return '<button class="slot" data-slot="'+cell+'" data-pos="'+(cell+1)+'" aria-label="召喚至'+label+'">'+icon('plus')+label+'</button>';
    }).join('');
  }
  function timeline(s,order=G.order(s)) {
    $('round').textContent='第 '+s.round+' 回合';
    $('order').innerHTML=order.map(u=>'<button class="token '+(u.side?'enemy':'ally')+'" data-unit="'+u.uid+'" aria-label="'+G.info(u).name+' 速度 '+G.speed(s,u)+'">'+art(u.id)+'<b>'+G.speed(s,u)+'</b></button>').join('');
  }
  function cue(text) { $('cue').textContent=text; }
  function status(s){
    $('opponent').textContent='敵 '+s.lp[1]+' LP ・ '+s.enemySP+' SP';
    $('army').textContent='我 '+s.lp[0]+' LP'+(G.moon(s)?' ・ 星月升起':'');
    $('army').classList.toggle('night',G.moon(s));
    $('note').innerHTML='支援 '+s.support[0].map((k,i)=>'<i class="'+(i<6-s.lp[0]?'spent':i===6-s.lp[0]?'next':'')+'">'+G.supports[k][0]+'</i>').join('');
    $('sp').textContent='SP '+s.sp;zones(s);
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
    const reason=G.revival(state,v);
    let html='<p>第 '+(v.cell+1)+' 格 ・ HP 0 ・ 同名牌剩 '+count+' 張</p>';
    if(!v.side&&!state.result&&!state.queue&&v.round<state.round){
      html+='<p class="desc">消耗 1 SP 和一張同名牌，在原位回滿 HP。倒下的牌入墓，不會再次觸發登場被動，不占出牌次數。</p>'+
        '<div class="row">'+button(reason||'原地復活　1 SP','revive',uid,!!reason)+'</div>'+
        '<div class="row">'+button('放棄復活　−1 LP','release',uid,false,'secondary')+'</div>';
    }else html+='<p class="desc">倒下時變成蓋牌。下回合準備時決定復活或退場。</p>';
    show('closed','蓋牌 ・ '+G.info(v).name,html);
  }
  function commands(u){
    const c=G.info(u),direct=G.undefended(state,1),heal=G.restHP(u);
    const hit=direct?button(icon('direct')+'直攻 LP<small>'+(state.sp?'1 SP':'需 1 SP')+'</small>','direct',u.uid,!state.sp,'primary direct')
      :'<button data-attack="'+u.uid+'" class="primary">'+icon('go')+'普通攻擊</button>';
    return '<button class="turnFace '+faction(u.id)+'" data-unit="'+u.uid+'">'+art(u.id)+'<b>'+c.name+'</b></button>'+
      '<div class="commands">'+hit+activeButton(u,true)+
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
      closed.map(v=>button(mini(v.id)+'<span>'+G.info(v).name+' ・ '+(G.revival(state,v)||'可復活　1 SP')+'</span>','closed',v.uid,false,'item')).join('')+
      '<div class="row">'+button('返回','cancel','',false,'secondary')+button('放棄並開始','battle')+'</div>');
  }
  function render(message){
    const s=state,stage=G.stages[s.stage],turn=s.queue&&G.order(s)[0];
    document.body.classList.toggle('boss',s.stage===4);
    $('stage').textContent='星界爭霸 ・ '+pad(s.stage+1)+' / 05';
    if(excursion)$('stage').textContent=excursion.type==='arena'?'星港競技場':'星港盃 ・ '+(state.stage+1)+' / 3';
    $('chapter').textContent=stage.name;
    $('warning').classList.toggle('danger',G.eclipse(s));
    $('warning').textContent=s.result?'戰鬥結束':G.eclipse(s)?'日蝕・全體攻擊':G.colors.map(k=>colorName(k)+s.enemyLevels[k]).join(' ');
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
    const count=direct?1:G.remaining(s).length;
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
    $('undo').disabled=busy||!history.length||!!s.result||!!s.queue;
    for(const id of ['home','map','reset','deck','help','log','note'])$(id).disabled=busy;
    if(excursion)$('deck').disabled=$('map').disabled=true;
    for(const id of ['enemy','ally','hand','order'])$(id).inert=busy;
    cue(message||(s.result?'試煉結束':!persistent?'瀏覽器無法存檔，本局僅能暫時遊玩':turn?'第 '+(turn.cell+1)+' 格　'+G.info(turn).name+(direct?' ・ 直攻無視距離':' ・ 選擇行動'):s.closed.some(v=>!v.side)?'點選蓋牌決定是否復活':s.played?'已出 '+G.cards[s.played].name+(s.set[0]?' ・ 換回合時開牌':' ・ 等待行動'):'滑動選牌或開啟牌庫 ・ 每回合一張'));
  }
  function show(kind,title,html) {
    modal=kind;$('panel').dataset.page=kind;
    $('heading').textContent=title;
    $('content').innerHTML=html;
    if(!$('panel').open) $('panel').showModal();
    $('panel').scrollTop=0;
  }
  function hide(){ $('panel').close(); modal=''; }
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
    const kind=c.spell?'魔法':u?.token?'衍生物':c.open?'英雄':!c.cost?'魔物':'單位';
    const stats=c.spell?[]:[
      ['HP','生命',u?u.hp+'/'+c.hp:c.hp],['LP','支援','—'],['AT','攻擊',u?G.attack(state,u):c.atk],
      ['DF','防禦',u?G.defense(state,u):c.armor],['AGI','速度',u?G.speed(state,u):c.speed],['RNG','射程',c.range]
    ];
    return '<div class="identity '+faction(c.id)+'"><div class="illustration">'+art(c.id)+'<b>Lv. '+level+'</b></div>'+
      '<div class="facts"><div>'+crest(c.id)+' '+(group?group[0]:'星門魔物')+'</div><h3>'+c.name+'</h3>'+
      '<p>'+kind+'　'+(c.cost?c.cost+' SP':'Lv. '+level)+'</p>'+
      (c.cost?'<p class="req">'+needText(c)+'</p>':'')+
      (c.spell?'<p class="req">SET ・ 換回合開牌</p>':'<div class="numbers">'+stats.map(([tag,label,val])=>'<div><span>'+tag+' '+label+'</span><b>'+val+'</b></div>').join('')+'</div>')+'</div></div>';
  }
  function summary(c){
    if(c.spell)return '<span class="sub"><b>魔法</b>　'+c.text+'</span>';
    const [name,cost]=G.actions[c.active];
    return '<span class="sub"><b>'+traitType(c)+' ・ '+c.skill+'</b>　'+c.text+'</span>'+
      '<span class="sub">'+(c.open?'開場 '+G.openings[c.open][0]:'登場 '+G.entries[c.entry][0])+'　／　主動 '+name+' '+cost+' SP</span>';
  }
  let returnOffset=0;
  function peek(id,origin){
    returnOffset=$('panel').scrollTop;
    const c=G.cards[id];
    const label=origin==='levels'?'影響力':origin==='atlas'?'圖鑑':'換牌';
    const back='<div class="row">'+button('返回'+label,'backList',origin,false,'secondary')+'</div>';
    if(c.spell)spellInfo(id,origin,back);
    else cardInfo(id,null,origin,back);
  }
  function atlas(){
    const tabs=Object.entries(G.groups).map(([k,g])=>button(g[0],'browse',k,false,'faction '+k+(k===atlasGroup?' active':''))).join('');
    show('atlas','卡牌圖鑑','<div class="tabs">'+tabs+'</div><p class="sub">'+G.groups[atlasGroup][2]+'</p>'+
      G.pool.filter(id=>faction(id)===atlasGroup).map(id=>{
        const c=G.cards[id];
        return button(mini(id)+'<span><b>'+c.name+'</b>　Lv. '+c.cost+' ・ '+needText(c)+summary(c)+'</span>','peek','atlas,'+id,false,'item scan '+faction(id));
      }).join('')+'<div class="row">'+button('支援卡圖鑑','souls','',false,'secondary')+'</div>');
  }
  function souls(){
    show('souls','支援卡圖鑑','<p class="desc">基礎 1 LP，加上 5 張支援卡各 1 LP，共 6 LP。每失去 1 LP，依序發動下一張支援。</p>'+
      Object.values(G.supports).map(([name,text,id])=>'<div class="item">'+mini(id)+'<span><b>'+name+'　LP 1</b><span class="sub">支援技　'+text+'</span></span></div>').join('')+'<div class="row">'+button('返回圖鑑','backList','atlas',false,'secondary')+'</div>');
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
    return c.passiveRow!=null?G.rows[c.passiveRow]+'限定':c.id==='reaper'?'倒下時':'登場一次';
  }
  function skillBook(c,u){
    const [react,reactText]=G.reactions[c.react], [name,cost,detail]=G.actions[c.active];
    const lines=[];
    if(!u?.token){
      if(c.open){
        const [title,text]=G.openings[c.open];
        lines.push(['英雄開場',title,'每次換回合發動。'+text]);
      }
      if(c.entry){
        const [title,text]=G.entries[c.entry];
        lines.push(['登場被動',title,'召喚時發動一次。'+text]);
      }
      if(c.passiveRow!=null){
        const stateText=u?(G.inPosition(u)?' ・ 站位符合':' ・ 未生效'):'';
        lines.push(['站位被動',c.skill,'<strong class="'+(u&&!G.inPosition(u)?'inactive':'eligible')+'">'+traitType(c)+stateText+'</strong>　'+c.text]);
      }else if(c.id==='reaper')lines.push(['死亡技',c.skill,c.text]);
      else lines.push(['登場被動',c.skill,c.text]);
    }
    lines.push(['反應',react,'每回合首次被攻擊受傷且存活，'+reactText],['主動',name+' · '+cost+' SP',detail]);
    return '<div class="book">'+lines.map(([kind,title,text])=>'<div><em>'+kind+'</em><span><b>'+title+'</b>　'+text+'</span></div>').join('')+'</div>';
  }
  function activeButton(u,compact=false){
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
    const c=G.info(u), [name,cost,description]=G.actions[c.active];
    const targets=G.activeTargets(state,u);
    show('aim',name+'　'+cost+' SP','<p>'+description+'　點選目標後消耗 SP，立即使用主動技。</p>'+
      targets.map(v=>button(mini(v.id)+'<span><b>敵方 '+(v.cell+1)+' 格　'+G.info(v).name+'</b><span class="sub">HP '+v.hp+' ／ '+G.info(v).hp+'</span></span>'+icon('go'),'activate',u.uid+','+v.uid,false,'item')).join(''));
  }
  function cardInfo(id,u,origin='',back='') {
    if(G.cards[id].spell)return spellInfo(id);
    const c=G.cards[id];
    let html=face(c,u);
    if(!c.cost)html+='<p class="desc"><b>'+c.skill+'</b>　'+c.text+'</p>';
    if(c.cost)html+=skillBook(c,u);
    if(c.colors?.includes('beast'))html+='<p class="sub">火影響力達 '+(c.cost+1)+' 時升一階。每階攻擊 +4，最多兩階。</p>';
    if(c.colors?.includes('crystal'))html+='<p class="sub">施法回合攻擊 +3，連續回合施法改為 +6。</p>';
    if(c.faction==='free')html+='<p class="sub">無屬性英雄・同名限一，死亡不可復活。</p>';
    if(u?.token)html+='<p class="sub">衍生物・不觸發登場被動、站位被動或死亡技，倒下不扣 LP。</p>';
    if(u?.stop>=state.round)html+='<p>停動至第 '+u.stop+' 回合結束</p>';
    if(u){
      const targets=G.targets(state,u);
      html+='<p class="desc">'+(u.side?'敵方':'我方')+' '+(u.cell+1)+' 格 ・ '+(targets.length?'普攻隨機選自 '+targets.map(v=>v.cell+1).join('、')+' 格':G.undefended(state,1-u.side)?'可直攻 LP ・ 無視距離 ・ 1 SP':'射程不足')+'</p>';
      if(!u.side&&!state.result){
        if(state.queue?.[0]===u.uid)html+=activeButton(u);
        else if(!state.queue)html+='<p class="sub desc">輪到此單位時，可選攻擊、主動技、休息或移動。</p>';
      }
    }else if(!origin||origin==='levels')html+=bill(id);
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
  function supportView(){
    show('support','支援順序',state.support.map((list,side)=>'<p><b>'+(side?'敵':'我')+'方　'+state.lp[side]+' / 6 LP</b></p>'+list.map((k,i)=>{
      const [name,text,id]=G.supports[k],used=i<6-state.lp[side];
      return '<div class="item '+(used?'spent':i===6-state.lp[side]?'selected':'')+'">'+mini(id)+'<span><b>'+(i+1)+'　'+name+'</b>　LP 1 ・ '+text+'</span>'+(used?'已用':'')+'</div>';
    }).join('')).join(''));
  }
  function deck(){
    const preset=G.presets.find(p=>p.deck.join()===draft.join()&&p.support.join()===backup.join());
    const dirty=draft.join()!==profile.deck.join()||backup.join()!==profile.support.join();
    const slots=backup.map((k,i)=>{
      const [name,,id]=G.supports[k];
      return button(art(id)+'<i>'+(i+1)+'</i><b>'+name+'</b>','swap',i,false,'tile holy');
    }).join('');
    show('deck','組牌　15 ＋ 5','<p class="sub">支援　依序發動，點選可換牌或交換順序</p><div class="grid5">'+slots+'</div>'+
      '<p class="sub">主牌　點選一格換牌，同名最多 3 張</p><div class="grid5">'+draft.map((id,i)=>compact(id,i,true)).join('')+'</div>'+
      '<p class="desc"><b>'+(preset?preset.name:'自訂牌組')+'</b>　'+(preset?preset.desc:'可自由混搭單位與魔法。')+'</p>'+
      '<div class="row fixed">'+button('13 套預組','presets','',false,'secondary')+button(state.round>1||state.played||history.length||state.result?'套用並重開本關':'套用牌組','apply','',!dirty)+'</div>');
  }
  function presets(){
    show('presets','選擇預組',G.presets.map((p,i)=>button(mini(p.deck[0])+'<span><b>'+p.name+'</b><span class="sub">'+p.desc+'</span></span>'+icon('plus'),'preset',i,false,'item '+faction(p.deck[0]))).join('')+'<div class="row">'+button('返回組牌','editor')+'</div>');
  }
  function swap(i){
    const list=Object.entries(G.supports).map(([k,[name,text,id]])=>{
      const pos=backup.indexOf(k);
      return button(mini(id)+'<span><b>'+name+'</b>　LP 1 ・ '+text+'<span class="sub">'+(pos===i?'目前選擇':pos<0?'替換為此支援':'與第 '+(pos+1)+' 張交換')+'</span></span>'+icon(pos===i?'tick':'plus'),'sub',i+','+k,false,'item'+(pos===i?' selected':''));
    });
    show('support-edit','支援 '+(i+1)+' ・ '+G.supports[backup[i]][0],list.join(''));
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
    show('map','星界爭霸','<p>四大陣營為了星門的掌控權，在群星之下開戰。</p>'+G.stages.map((st,i)=>{
      const locked=i>0&&!profile.best[i-1], best=profile.best[i];
      return button(mini(st.start[1])+'<span><b>'+pad(i+1)+'　'+st.name+'</b><span class="sub">'+(locked?'通過前一關後開放':best?'最佳紀錄・'+best+' 回合':i===state.stage?'目前關卡':'尚未通關')+'</span>'+(locked?'':'<span class="sub">'+st.story+'</span>')+'</span>'+icon(locked?'lock':best?'tick':'go'),'stage',i,locked,'item '+(i===state.stage?'selected':''));
    }).join(''));
  }
  function confirmStage(i) {
    if(i===state.stage && modal==='map' && !state.result)return screen==='port'?embark():hide();
    show('confirm',i===state.stage?'重新挑戰':'切換關卡','<p>將從「'+G.stages[i].name+'」的第一回合開始。本局進度會重置，保留編隊和通關紀錄。</p><div class="row">'+button('取消','cancel','',false,'secondary')+button('確定開始','start',i)+'</div>');
  }
  function start(i,stayInPort=false) {
    hide(); state=G.start(i,profile.deck,profile.support); history=[]; logs=[]; record(G.stages[i].story);
    save(); if(stayInPort)return port();
    if(screen==='battle'){render();play();}else embark();
    if(i===G.stages.length-1){
      const boss=document.querySelector('[data-king]');
      boss?.classList.add('arrive');
      cue('蝕日魔王降臨・每 3 回合全體攻擊');
    }
  }
  function result() {
    if(excursion)return tripResult();
    const win=state.result==='win', last=state.stage===G.stages.length-1;
    const survivors=G.living(state,win?0:1).map(u=>mini(u.id)).join('');
    const best=profile.best[state.stage];
    const summary='<div class="survivors">'+survivors+'</div>';
    show('result',G.stages[state.stage].name,'<div class="center"><h3>'+(win?last?'星界爭霸・全篇通關':'試煉勝利':'試煉失敗')+'</h3>'+summary+'<p>第 '+state.round+' 回合　'+(win?'最佳紀錄 '+best+' 回合':'我方 LP 歸零')+'</p><p class="desc">'+
      (win?last?'王座守軍潰敗。四方共同封印星門，戰火終於平息。':'已開放「'+G.stages[state.stage+1].name+'」':'試試讓月影騎士站前排，再搭配晨曦祭司。')+
      '</p></div><div class="row">'+button('再次挑戰','start',state.stage,false,'secondary')+
      (win&&!last?button('前往下一關','start',state.stage+1):win?button('選擇關卡','map'):button('調整編隊','deck'))+'</div>');
  }
  function change(fn,label) {
    const before={state:structuredClone(state),length:logs.length};
    const u=fn();
    if(!u) return;
    history.push(before);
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
  function editDeck(){draft=profile.deck.slice();backup=profile.support.slice(); deck();}
  $('panel').addEventListener('click',e=>{
    if(e.target===$('panel')) return hide();
    const b=e.target.closest('button[data-do]');
    if(!b||busy||b.disabled) return;
    const v=b.dataset.value;
    switch(b.dataset.do) {
      case 'cancel': hide();break;
      case 'audio':profile[v]=!profile[v];configure();refreshPort();mix();save();audioPanel();break;
      case 'port':port();break;
      case 'portLink':portLink(v);break;
      case 'trip':{const [type,index]=v.split(',');trip(type,+index);break;}
      case 'manual':$('help').onclick();break;
      case 'lesson':guide(+v<0?-v-1:+v,+v<0);break;
      case 'talk':talk(+v);break;
      case 'guild':profile.guild=v;save();portLink('guild');break;
      case 'avatar':{
        if(!badges.includes(v))return;
        if(!profile.owned.includes(v)){
          if(profile.credits<2)return;
          profile.credits-=2;profile.owned.push(v);
        }
        profile.avatar=v;save();refreshPort();modal==='shop'?shop():traveler();break;
      }
      case 'claim':if(profile.claim!==dateKey()){profile.credits+=2;profile.claim=dateKey();save();}portLink('supply');break;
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
      case 'revive':change(()=>G.revive(state,+v),'原地復活 ・ 消耗 1 SP 及一張同名牌');break;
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
      case 'apply':if(G.validDeck(draft)&&G.validSupport(backup)){profile.deck=draft.slice();profile.support=backup.slice();start(state.stage,screen==='port');}break;
      case 'stage':confirmStage(+v);break;
      case 'start':start(+v);break;
      case 'deck':editDeck();break;
      case 'map':openMap();break;
      case 'move':{
        const [uid,cell]=v.split(',').map(Number);
        proceed({uid,type:'move',cell});break;
      }
      case 'summon':{
        const [id,cell]=v.split(',');
        const c=G.cards[id];
        change(()=>G.deploy(state,id,+cell),c.name+(c.open?'登場 ・ 下回合開場': '・登場被動 '+G.entries[c.entry][0]));
        break;
      }
    }
  });
  $('close').onclick=hide;
  $('meter').onclick=influence;
  $('map').onclick=openMap;
  $('reset').onclick=()=>confirmStage(state.stage);
  $('deck').onclick=editDeck;
  $('help').onclick=()=>show('help','戰鬥指南',[
    ['牌庫','主牌 15 張，全部可以直接選。每回合最多出 1 張，單位與魔法共用次數。滑動底部卡列或點「牌庫」。可略過出牌保留 SP。'],
    ['影響力','雙方起始 5 SP，從第二回合起每回合各 +2。每花 1 SP 可永久提升一色 1 級，本關上限 5。單色 Lv3 先要影響力 3，再付 3 SP。可在卡片上一次補足，或點四色列分配。'],
    ['種類','混色卡同時檢查兩色並享有兩方加成。無屬性英雄只付 SP，同名限一，死亡直接入墓，不能復活。'],
    ['魔法','設定時支付 SP，魔法放入棋盤外的 SET 區。雙方行動完畢後，換回合時一同翻開，結算後入墓。連續回合施法會加強水系傷害。靈芯重啟只能將非無屬性同伴復活至原格。'],
    ['生命','雙方各 6 LP。放棄復活或正式單位遭直接送墓時，該方失去 1 LP。歸零落敗。'],
    ['直攻 LP','對方沒有存活單位時，普通攻擊改為直攻。每名單位可花 1 SP 使對方失去 1 LP，無視距離與前方隊友。蓋牌不防守。對方仍有活著的單位時，射程不足也不能直攻。雙方適用相同規則。'],
    ['移動與休息','輪到單位時只能選一個指令。移動至己方任一空格或休息都不花 SP，並結束該單位本回合的行動。休息回復最大 HP 的四分之一，無條件進位，最多回到滿血。'],
    ['復活','HP 歸零後原位蓋牌。下回合點蓋牌，付 1 SP 並消耗牌庫同名牌，原卡入墓，滿血復活。不觸發登場被動，不占出牌次數。同名 3 張含首張，最多一般復活 2 次。'],
    ['支援','前 5 次失去 LP，各立即發動一張支援。點我方支援列查看雙方順序。組牌畫面最上排可調整順序或換牌。全軍效果只作用在當時在場的單位。'],
    ['衍生物','由登場被動或主動技特殊召喚。衍生物不發動開場、被動或死亡技，不進墓地，也不扣 LP。'],
    ['陣型','兩軍前排在中央，1～3 為前排、4～6 中排、7～9 後排。行動時點「移動」選擇空格。射程按有人的橫排計算，含自己前方的同伴，空排跳過。'],
    ['行動','結算時依 AG 由高到低，同速隨機決定。普通攻擊從射程內隨機選敵。蒼晶騎士可用 0 SP 指定攻擊。星月每 3 回合升起，暗系攻擊 +6、AG +1。'],
    ['英雄開場','只有無屬性英雄擁有。每次換回合先結算 SET 魔法，再由存活的英雄依當下 AG 從高到低各發動一次，同速隨機。召喚當下不發動。'],
    ['登場被動','從牌庫召喚時發動一次。換回合、移動與復活都不會重複發動。'],
    ['站位被動','單位在指定排時才能發動。移出該排立即失效，移回即恢復。點卡片查看條件。'],
    ['技能','反應在每回合首次被攻擊受傷且存活時發動。普通攻擊只操作目前這一位，主動技取代普攻。'],
    ['自動普攻','剩兩人以上可行動時才顯示。按下後，包含目前單位在內，本回合剩下的我方單位都會依序普攻，不使用主動技。清空敵方後會暫停，讓你決定是否花 SP 直攻。下回合恢復手動。'],
    ['增援','電腦也使用 15 張牌和 5 張支援，依關卡策略支付影響力、出牌和復活費用。回溯把敵人放到牌庫底。'],
    ['進度',persistent?'自動儲存。準備時可撤銷操作。每次選擇行動後自動儲存。':'瀏覽器未允許存檔，離開後可能失去進度。']
  ].map(([k,v])=>'<p class="desc"><b>'+k+'</b>　'+v+'</p>').join('')+'<p class="desc">星界編年史　v0.5.0</p>');
  $('log').onclick=()=>{
    show('log','戰鬥紀錄','<p>敵方牌庫　'+(state.pending.map(k=>G.cards[k].name).join('、')||'空')+'</p>'+
      state.grave.map((list,i)=>'<p>'+(i?'敵方':'我方')+'墓地　'+(list.map(k=>G.cards[k]?.name).join('、')||'空')+'</p>').join(''));
    for(const x of logs.slice().reverse()){
      const div=document.createElement('div'), b=document.createElement('b');
      div.className='record'; b.textContent='R'+x.round;
      div.append(b,x.text); $('content').append(div);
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
  document.querySelector('main').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy)return;
    const {card,unit,slot,closed,attack}=b.dataset;
    if(closed)return downInfo(+closed);
    if(b.dataset.do==='relocate')return movePicker(+b.dataset.value);
    if(['standby','direct'].includes(b.dataset.do))return proceed({type:b.dataset.do,uid:+b.dataset.value});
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
    for(const {uid,delta} of targets) {
      const el=document.querySelector('.unit[data-unit="'+uid+'"]');
      if(!el||el===origin)continue;
      const end=el.getBoundingClientRect(), dx=end.left+end.width/2-x, dy=end.top+end.height*.4-y;
      const line=document.createElement('i'), angle=' rotate('+Math.atan2(dy,dx)+'rad)';
      line.className='streak';
      Object.assign(line.style,{left:(x-54)+'px',top:y+'px',color:delta>0?'#7dffca':origin.closest('#enemy')?'#ff6f83':'#86e8ff'});
      document.body.append(line);
      const fx=line.animate([{transform:'translate(0,0)'+angle,opacity:.4},
        {transform:'translate('+dx+'px,'+dy+'px)'+angle,opacity:1}],{duration:170/profile.rate,easing:'ease-in'});
      fx.onfinish=()=>line.remove();
    }
  }
  const openingDuration=()=>Math.max(900,1520/profile.rate);
  function showOpening(event,openings){
    const s=event.snapshot,u=s.units.find(x=>x.uid===event.trigger),c=G.info(u);
    const [name,detail]=G.openings[c.open],box=$('opening');
    $('round').textContent='第 '+s.round+' 回合';
    $('order').innerHTML=openings.map(e=>{
      const hero=s.units.find(x=>x.uid===e.trigger);
      return '<span class="token ally '+(e.index===event.index?'casting':e.index<event.index?'spent':'')+'">'+art(hero.id)+'<b>'+e.ag+'</b></span>';
    }).join('');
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
    const el=document.querySelector('#ally [data-unit="'+event.actor+'"]');
    const prev=el?.getBoundingClientRect();
    field(event.snapshot,0);
    const moved=document.querySelector('#ally [data-unit="'+event.actor+'"]');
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
      if(added) document.querySelector('.unit[data-unit="'+added.uid+'"]')?.classList.add('new');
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
    if(event.sacrifice)field(s,0);
    if(event.lp){
      const marker=$(event.label.startsWith('我')?'army':'opponent');
      marker.animate([{background:'#bc5122',transform:'scale(1.12)'},{background:'#061329',transform:'none'}],{duration:700/profile.rate});
    }
    strike(lead,event.changes);
    await delay(180);
    play(event.direct?'direct':event.from!=null?'step':event.rest||event.changes.some(x=>x.delta>0)?'heal':
      event.shown||event.opening||event.trigger?'skill':event.actor?'hit':720);
    for(const {uid,delta} of event.changes) {
      const u=s.units.find(x=>x.uid===uid), el=document.querySelector('.unit[data-unit="'+uid+'"]');
      if(!el)continue;
      el.classList.add(!u.hp?'down':delta>0?'recover':'hit');
      const pop=document.createElement('span');
      pop.className='popup'+(delta>0?' heal':'');
      pop.textContent=delta===0?'格擋':(delta>0?'+':'')+delta;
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
    if(event.shifted)field(s,1);
    document.querySelectorAll('.popup').forEach(el=>el.remove());
    document.querySelectorAll('.hit,.recover').forEach(el=>el.classList.remove('hit','recover'));
  }
  async function proceed(choice=null,auto=false){
    if(busy||state.result)return;
    const plan=auto?G.autoAttack(state):G.advance(state,choice);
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
      state=plan.state;history=[];logs=logs.slice(-80);
      recordFinish();
      busy=false;save();render();
      if(state.result){play(state.result==='win'?'victory':'loss');result();}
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
  save(); configure(); render(migrated?'已保留通關紀錄，新牌制從本關重開':saved&&!state.result?'已接續上次的戰鬥':null);
  navigate('title');
  if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
})();
