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
    heart:'M12 21C-8 9 5-2 12 7c7-9 20 2 0 14Z',close:'M6 6l12 12M6 18 18 6',
    tick:'M4 12l5 5L20 6', lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3'
  };
  const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
  for(const id of ['log','help','map','reset','deck','undo','close']) $(id).insertAdjacentHTML('afterbegin',icon(id));
  function art(id) {
    const index=G.cards[id].art, extra=index>=12;
    const n=extra?index-12:index, cols=extra?5:4, gap=extra?100:50;
    return '<span aria-hidden="true" class="art'+(extra?' extra':'')+'" style="--x:'+n%cols*100/(cols-1)+'%;--y:'+Math.floor(n/cols)*gap+'%"></span>';
  }
  const faction=id=>G.cards[id].faction||'neutral';
  function crest(id){
    const key=faction(id), f=G.factions[key];
    return f?'<span class="crest '+key+'">'+f[1]+'</span>':'';
  }
  const mini=id=>'<span class="mini">'+art(id)+'</span>';
  const pad=n=>String(n).padStart(2,'0');
  const key='astral.campaign.v3';
  let tab='holy';
  let profile={deck:['knight','archer','sprite','mage'],best:{},rate:1,sound:false}, state=G.start(), history=[], logs=[];
  let busy=false, persistent=true, audio, modal='', draft, saved=false;
  const validDeck=deck=>Array.isArray(deck)&&deck.length===4&&new Set(deck).size===4&&deck.every(id=>G.heroes.includes(id));
  function valid(s) {
    return s && Number.isInteger(s.stage) && G.stages[s.stage] && Number.isSafeInteger(s.round) && s.round>0 &&
      Number.isInteger(s.sp) && s.sp>=0 && s.sp<=10 && Number.isSafeInteger(s.next) && s.next>0 && typeof s.used==='boolean' &&
      [null,'win','loss'].includes(s.result) && (s.tactic===null || Object.hasOwn(G.tactics,s.tactic)) &&
      Array.isArray(s.units) && Array.isArray(s.chain)&&s.chain.length<=2&&s.chain.every(k=>Object.hasOwn(G.magic,k))&&
      Array.isArray(s.grave)&&s.grave.length===2&&s.grave.every(g=>Array.isArray(g)&&g.every(id=>Object.hasOwn(G.cards,id)))&&
      Array.isArray(s.pending)&&s.pending.every(k=>Object.hasOwn(G.cards,k)&&!G.cards[k].cost)&&
      Number.isInteger(s.enemySP)&&s.enemySP>=0&&s.enemySP<=3&&s.units.length<=18 && s.units.every(u=>u && Object.hasOwn(G.cards,u.id) &&
      [0,1].includes(u.side) && G.cells.includes(u.cell)&&Number.isInteger(u.rank)&&u.rank>=0&&u.rank<=2 && Number.isSafeInteger(u.uid) && u.uid>0 && u.uid<s.next &&
      Number.isInteger(u.hp) && u.hp>0 && u.hp<=G.info(u).hp) &&
      new Set(s.units.map(u=>u.uid)).size===s.units.length &&
      new Set(s.units.map(u=>u.cell+9*u.side)).size===s.units.length &&
      (s.result==='win' ? !G.living(s,1).length && G.living(s,0).length>0 :
        G.living(s,1).length>0 && (s.result==='loss' ? !G.living(s,0).length : s.round===1 || G.living(s,0).length>0));
  }
  try {
    const data=JSON.parse(localStorage.getItem(key)||localStorage.getItem('astral.campaign.v2'));
    if(data?.state)data.state=G.migrate(data.state);
    if(data && validDeck(data.profile?.deck) && valid(data.state)) {
      profile.deck=data.profile.deck;
      profile.sound=data.profile.sound===true;
      if([1,2,3].includes(data.profile.rate)) profile.rate=data.profile.rate;
      G.stages.forEach((_,i)=>{const r=data.profile.best?.[i];if(Number.isSafeInteger(r)&&r>0)profile.best[i]=r;});
      state=data.state;
      if(Array.isArray(data.logs)) logs=data.logs.filter(x=>Number.isSafeInteger(x?.round)&&typeof x.text==='string').slice(-120);
      if(Array.isArray(data.history)) history=data.history.map(x=>({...x,state:G.migrate(x?.state)})).filter(x=>valid(x?.state)&&!x.state.result&&x.length>=0&&x.state.stage===state.stage&&x.state.round===state.round&&Number.isInteger(x.length)).slice(-30);
      saved=state.round>1 || state.units.some(u=>!u.side);
    }
  } catch { /* A fresh game remains playable if storage is blocked. */ }
  function save() {
    try { localStorage.setItem(key,JSON.stringify({profile,state,logs,history})); }
    catch { persistent=false; }
  }
  function play(note=520) {
    if(!profile.sound || !window.AudioContext) return;
    try {
      audio??=new AudioContext();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
      const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
      osc.type=note<230?'triangle':'sine';
      osc.frequency.setValueAtTime(note,t);
      osc.frequency.exponentialRampToValueAtTime(note*(note<230?.4:1.5),t+.14);
      gain.gain.setValueAtTime(.065,t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.25);
      osc.connect(gain).connect(audio.destination);
      osc.start(); osc.stop(t+.26);
    } catch { /* Sound is optional. */ }
  }
  function record(text,round=state.round){logs.push({round,text});}
  function configure(){
    $('rate').textContent=profile.rate+'×';
    $('sound').innerHTML=icon(profile.sound?'sound':'mute');
    $('sound').setAttribute('aria-pressed',profile.sound);
  }
  function unit(s,u) {
    const c=G.info(u), pos=u.cell+1, rank=u.rank?' ↑'+u.rank:'';
    const label=c.name+'，'+G.rows[G.row(u.cell)]+'第 '+pos+' 格，生命 '+u.hp+'，速度 '+G.speed(s,u);
    return '<button class="unit '+faction(u.id)+'" '+(u.id==='king'?'data-king ':'')+'data-unit="'+u.uid+'" data-pos="'+pos+'" aria-label="'+label+'">'+
      '<span class="face">'+art(u.id)+'</span><span class="tag">'+pos+'</span>'+
      '<span class="name">'+c.name+'</span><span class="life">'+u.hp+' / '+c.hp+'</span>'+
      '<span class="hp"><i style="width:'+100*u.hp/c.hp+'%"></i></span>'+
      (rank?'<span class="rank">'+rank+'</span>':'')+'</button>';
  }
  function field(s,side) {
    const root=$(side?'enemy':'ally');
    const positions=side?G.cells.slice().reverse():G.cells;
    root.innerHTML=positions.map(cell=>{
      const u=G.at(s,side,cell);
      if(u)return unit(s,u);
      const label=G.rows[G.row(cell)]+' '+(cell+1);
      if(side||s.result)return '<span class="slot vacant" data-pos="'+(cell+1)+'">'+label+'</span>';
      return '<button class="slot" data-slot="'+cell+'" data-pos="'+(cell+1)+'" aria-label="召喚至'+label+'">'+icon('plus')+label+'</button>';
    }).join('');
  }
  function timeline(s,order=G.order(s)) {
    $('round').textContent='第 '+s.round+' 回合';
    $('order').innerHTML=order.map(u=>'<button class="token '+(u.side?'enemy':'ally')+'" data-unit="'+u.uid+'" aria-label="'+G.info(u).name+' 速度 '+G.speed(s,u)+'">'+art(u.id)+'<b>'+G.speed(s,u)+'</b></button>').join('');
  }
  function cue(text) { $('cue').textContent=text; }
  function render(message) {
    const s=state, stage=G.stages[s.stage], wave=G.ready(s);
    document.body.classList.toggle('boss',s.stage===4);
    $('stage').textContent='星界爭霸 ・ '+pad(s.stage+1)+' / 05';
    $('chapter').textContent=stage.name;
    const warn=G.eclipse(s);
    $('warning').classList.toggle('danger',warn);
    $('warning').textContent=s.result?'戰鬥結束':warn?'本回合・日蝕全體攻擊':wave?(s.enemySP?'增援・':'SP 不足・暫緩')+G.cards[wave].name:
      G.living(s,1).some(u=>u.id==='king')?'日蝕倒數 '+(3-s.round%3)+' 回合':'敵方 '+G.living(s,1).length+' 名';
    field(s,1); field(s,0); timeline(s);
    const count=G.living(s,0).length;
    $('opponent').textContent='敵方 SP '+s.enemySP+'／3';
    $('army').textContent=(G.moon(s)?'星月升起':'我方 '+count+'／9');
    $('army').classList.toggle('night',G.moon(s));
    const blocked=G.living(s,0).filter(u=>!G.targets(s,u).length).map(u=>u.cell+1);
    $('note').textContent=blocked.length?'射程不足・'+blocked.join('、')+' 格':'墓地 '+s.grave[0].length+'　'+(s.chain.length?'魔法連鎖 ×'+s.chain.length:'每回合 +2 SP');
    $('sp').innerHTML='SP '+s.sp+'<em> / 10</em>';
    $('meter').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(i<s.sp?'lit':'')+'"></i>').join('');
    $('hand').innerHTML=profile.deck.map(id=>{
      const c=G.cards[id];
      return '<button class="summon '+faction(id)+' '+(s.sp<c.cost||count===9?'dim':'')+'" data-card="'+id+'" aria-label="'+c.name+'，消耗 '+c.cost+' SP">'+art(id)+crest(id)+
        '<span class="cost">'+c.cost+'</span><span class="name">'+c.name+'</span><span class="skill">'+c.skill+'</span></button>';
    }).join('');
    $('spell').innerHTML=icon('spell')+(G.hasCrystal(s)?'星術・魔法':s.tactic?G.tactics[s.tactic][0]:s.used?'已施放':'星術');
    $('spell').classList.toggle('armed',Boolean(s.tactic));
    $('spell').disabled=busy||(s.used&&!G.hasCrystal(s))||!!s.result;
    $('go').innerHTML=icon('go')+(busy?'交戰中…':s.result?'查看戰果':'結算回合');
    $('go').disabled=busy||(!count&&!s.result);
    $('undo').disabled=busy||!history.length||!!s.result;
    for(const id of ['map','reset','deck','help','log']) $(id).disabled=busy;
    for(const id of ['enemy','ally','hand','order']) $(id).inert=busy;
    cue(message || (s.result?'試煉結束':!persistent?'瀏覽器無法存檔，本局僅能暫時遊玩':!count?'點選下方手牌，召喚第一位同伴':s.tactic?'已選擇「'+G.tactics[s.tactic][0]+'」・本回合生效':'依 AG 行動・點同伴可移動'));
  }
  function show(kind,title,html) {
    modal=kind;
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
      const probe=u?G.move(temp,u.uid,k):G.summon(temp,id,k);
      const reachable=probe&&G.targets(temp,probe).length;
      const text=other?(other===u?'所在位置':G.info(other).name):G.rows[G.row(k)]+' '+(k+1);
      return button(text+(probe&&!reachable?'<small>射程不足</small>':''),mode,(u?u.uid:id)+','+k,!probe,'position'+(!reachable?' far':''));
    }).join('')+'</div>';
  }
  function cardInfo(id,u) {
    const c=G.cards[id], f=G.factions[c.faction];
    const stats=[['生命',u?u.hp+'/'+c.hp:c.hp],['攻擊',u?G.attack(state,u):c.atk],['防禦',u?G.defense(state,u):c.armor],['AG',u?G.speed(state,u):c.speed],['射程',c.range]];
    let html='<div class="bio '+faction(id)+'"><div class="portrait">'+art(id)+'</div><div><b>'+ (f?crest(id)+' '+f[0]:'星門魔物')+(u?.rank?'　升階 '+u.rank:'')+'</b>'+
      '<p class="desc"><b>'+c.skill+'</b>　'+c.text+'</p></div></div>'+
      '<div class="stats">'+stats.map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('')+'</div>';
    if(u) {
      const targets=G.targets(state,u);
      html+='<p class="desc">'+(u.side?'敵方':'我方')+' '+(u.cell+1)+' 格 ・ '+(targets.length?'目標 '+targets.map(v=>v.cell+1).join('、')+' 格':'目前無目標')+'</p>';
      if(!u.side&&!state.result)html+='<p>點空格移動</p>'+positions(id,u);
    }else{
      const reason=state.result?'戰鬥已結束':state.sp<c.cost?'SP 不足':G.living(state,0).length===9?'九宮格已滿':'';
      html+='<p class="desc">'+(reason||'選擇召喚位置 ・ 消耗 '+c.cost+' SP')+'</p>'+(reason?'':positions(id));
    }
    show('card',c.name,html);
  }
  function roster(id,action,value,selected,disabled) {
    const c=G.cards[id];
    return button(mini(id)+'<span><b>'+c.name+'</b>　'+c.cost+' SP　射程 '+c.range+'<span class="sub">'+c.skill+'・'+(action==='pick'?c.text:'攻擊 '+c.atk+' / AG '+c.speed)+'</span></span>'+icon(selected?'tick':'plus'),action,value,disabled,'item '+faction(id)+(selected?' selected':''));
  }
  const members=k=>k==='crystal'?['mage','frost','tide','sage']:G.heroes.filter(id=>G.cards[id].faction===k);
  function deck() {
    const ready=state.round===1&&!G.living(state,0).length&&!state.result;
    const tabs=Object.entries(G.factions).map(([id,f])=>button(f[0],'tab',id,false,'faction '+id+(tab===id?' active':''))).join('');
    const slots=draft.map(id=>button(mini(id)+'<span>'+G.cards[id].name+' ×</span>','pick',id,false,'chosen '+faction(id))).join('');
    show('deck','陣營編隊　'+draft.length+' / 4','<div class="choices">'+slots+'</div>'+
      '<p class="sub">點上方角色移除，再從任一陣營挑選。</p><div class="tabs">'+tabs+'</div>'+
      '<p class="desc '+tab+'"><b>'+G.factions[tab][1]+'</b>　'+G.factions[tab][2]+'</p>'+
      members(tab).map(id=>roster(id,'pick',id,draft.includes(id),!draft.includes(id)&&draft.length>=4)).join('')+
      '<div class="row fixed">'+button('全選此陣營','pure',tab,false,'secondary')+
      button(ready?'套用編隊':'套用並重開本關','apply','',!validDeck(draft)||draft.join()===profile.deck.join())+'</div>');
  }
  function openMap(){
    show('map','星界爭霸','<p>四大陣營為了星門的掌控權，在群星之下開戰。</p>'+G.stages.map((st,i)=>{
      const locked=i>0&&!profile.best[i-1], best=profile.best[i];
      return button(mini(st.start[1])+'<span><b>'+pad(i+1)+'　'+st.name+'</b><span class="sub">'+(locked?'通過前一關後開放':best?'最佳紀錄・'+best+' 回合':i===state.stage?'目前關卡':'尚未通關')+'</span>'+(locked?'':'<span class="sub">'+st.story+'</span>')+'</span>'+icon(locked?'lock':best?'tick':'go'),'stage',i,locked,'item '+(i===state.stage?'selected':''));
    }).join(''));
  }
  function confirmStage(i) {
    if(i===state.stage && modal==='map' && !state.result) return hide();
    show('confirm',i===state.stage?'重新挑戰':'切換關卡','<p>將從「'+G.stages[i].name+'」的第一回合開始。本局進度會重置，保留編隊和通關紀錄。</p><div class="row">'+button('取消','cancel','',false,'secondary')+button('確定開始','start',i)+'</div>');
  }
  function start(i) {
    hide(); state=G.start(i); history=[]; logs=[]; record(G.stages[i].story);
    save(); render(); play();
    if(i===G.stages.length-1){
      const boss=document.querySelector('[data-king]');
      boss?.classList.add('arrive');
      cue('蝕日魔王降臨・每 3 回合全體攻擊');
    }
  }
  function result() {
    const win=state.result==='win', last=state.stage===G.stages.length-1;
    const survivors=G.living(state,win?0:1).map(u=>mini(u.id)).join('');
    const best=profile.best[state.stage];
    const summary='<div class="survivors">'+survivors+'</div>';
    show('result',G.stages[state.stage].name,'<div class="center"><h3>'+(win?last?'星界爭霸・全篇通關':'試煉勝利':'試煉失敗')+'</h3>'+summary+'<p>第 '+state.round+' 回合　'+(win?'最佳紀錄 '+best+' 回合':'我方全滅')+'</p><p class="desc">'+
      (win?last?'蝕日魔王倒下了。四方共同封印星門，戰火終於平息。':'已開放「'+G.stages[state.stage+1].name+'」':'試試讓月影騎士站前排，再搭配晨曦祭司。')+
      '</p></div><div class="row">'+button('再次挑戰','start',state.stage,false,'secondary')+
      (win&&!last?button('前往下一關','start',state.stage+1):win?button('選擇關卡','map'):button('調整編隊','deck'))+'</div>');
  }
  function change(fn,label) {
    const before={state:structuredClone(state),length:logs.length};
    const u=fn();
    if(!u) return;
    history.push(before);
    if(history.length>30) history.shift();
    record(label); hide(); save(); render(label); play(580);
    if(u.uid) document.querySelector('.unit[data-unit="'+u.uid+'"]')?.classList.add('new');
  }
  function editDeck(){draft=profile.deck.slice(); tab=faction(draft[0]); deck();}
  $('panel').addEventListener('click',e=>{
    if(e.target===$('panel')) return hide();
    const b=e.target.closest('button[data-do]');
    if(!b||busy||b.disabled) return;
    const v=b.dataset.value;
    switch(b.dataset.do) {
      case 'cancel': hide();break;
      case 'tab':tab=v;deck();break;
      case 'pure':draft=members(tab);deck();break;
      case 'cast':{
        const [key,target]=v.split(',');
        change(()=>G.cast(state,key,+target),'魔法・'+G.magic[key][0]+'　連鎖 ×'+(state.chain.length+1));
        break;
      }
      case 'pick':
        if(draft.includes(v)) draft=draft.filter(id=>id!==v);
        else if(draft.length<4) draft.push(v);
        deck();break;
      case 'apply': if(validDeck(draft)){profile.deck=draft.slice(); start(state.stage);}break;
      case 'stage':confirmStage(+v);break;
      case 'start':start(+v);break;
      case 'deck':editDeck();break;
      case 'map':openMap();break;
      case 'move':{const [uid,cell]=v.split(',').map(Number);change(()=>G.move(state,uid,cell),'已移至第 '+(cell+1)+' 格');break;}
      case 'summon':{
        const [id,cell]=v.split(',');
        change(()=>G.summon(state,id,+cell),'召喚'+G.cards[id].name+'至第 '+(+cell+1)+' 格');break;
      }
      case 'tactic':change(()=>G.tactic(state,v||null),v?'本回合施放「'+G.tactics[v][0]+'」':'已取消星術');break;
    }
  });
  $('close').onclick=hide;
  $('map').onclick=openMap;
  $('reset').onclick=()=>confirmStage(state.stage);
  $('deck').onclick=editDeck;
  $('help').onclick=()=>show('help','戰鬥指南',[
    ['召喚','點手牌選九宮格，或先點空格再選牌。手牌可重複使用，每回合回復 2 SP，上限 10。'],
    ['陣型','中央是前線。雙方各有 1～3 前排、4～6 中排、7～9 後排。點同伴可移至空格。'],
    ['射程','前方每一排有人的橫排都算 1 格，含己方，空排跳過。優先攻擊射程內最近一排生命最低者。'],
    ['陣營','在「陣營編隊」查看四方特色，可跨陣營混編。每 3 回合星月升起，暗屬性攻擊 +6、AG +1。'],
    ['增援','敵方每回合回復 1 SP，上限 3。手牌依序上場，每回合最多一名，消耗 2 SP。SP 不足時延後。'],
    ['行動','每回合按「結算回合」結算一次。速度高者先攻，同速依登場順序。倒下的角色無法行動。'],
    ['星術','每場限一次，開戰前可更改。左下箭頭可撤銷召喚、移動或魔法。水晶議會角色在場時可從星術施放魔法。'],
    ['勝負','擊倒場上全部敵人立即勝利，不必等待增援。我方全滅即挑戰失敗。'],
    ['進度',persistent?'自動保存在這個瀏覽器。結算中離開會回到該回合開戰前。':'瀏覽器未允許存檔，離開後可能失去進度。']
  ].map(([k,v])=>'<p class="desc"><b>'+k+'</b>　'+v+'</p>').join('')+'<p class="desc">星界編年史　v0.3</p>');
  $('log').onclick=()=>{
    show('log','戰鬥紀錄','<p>敵方手牌　'+(state.pending.map(k=>G.cards[k].name).join('、')||'空')+'</p>'+
      state.grave.map((list,i)=>'<p>'+(i?'敵方':'我方')+'墓地　'+(list.map(k=>G.cards[k]?.name).join('、')||'空')+'</p>').join(''));
    for(const x of logs.slice().reverse()){
      const div=document.createElement('div'), b=document.createElement('b');
      div.className='record'; b.textContent='R'+x.round;
      div.append(b,x.text); $('content').append(div);
    }
  };
  $('rate').onclick=()=>{profile.rate=profile.rate%3+1;configure();save();};
  $('sound').onclick=()=>{profile.sound=!profile.sound;configure();play();save();};
  $('undo').onclick=()=>{
    if(!history.length||busy)return;
    const last=history.pop();state=last.state;logs.length=Math.min(last.length,logs.length);
    save();render('已撤銷上一步');play(380);
  };
  $('spell').onclick=()=>{
    let html='<p>星術每場限一次，開戰時生效，不消耗 SP。</p>';
    html+=state.used?'<p>本場已使用星術。</p>':Object.entries(G.tactics).map(([id,[name,text]])=>
      button('<b>'+name+'</b><span class="sub">'+text+'</span>','tactic',id,false,'option '+(state.tactic===id?'selected':''))).join('')+
      (state.tactic?button('取消本回合星術','tactic','',false,'secondary'):'');
    if(G.hasCrystal(state)){
      html+='<p class="desc"><b>水晶議會・魔法卡 '+state.chain.length+' / 2</b></p><p>每張消耗 1 SP，立即生效，議會全員本回合攻擊 +3。每種每回合限一次。</p>';
      for(const [key,[name,text]] of Object.entries(G.magic)){
        const options=G.spellTargets(state,key);
        const reason=state.chain.includes(key)?'已施放':state.chain.length>=2?'連鎖已滿':!state.sp?'SP 不足':!options.length?'無可選目標':'';
        html+='<p class="desc"><b>'+name+'</b>　'+text+'</p>'+(reason?'<p>'+reason+'</p>':options.map((u,i)=>
          button(key==='break'?'分解 '+G.cards[u].name:name+' '+(u.cell+1)+' 格・'+G.info(u).name,'cast',key+','+(key==='break'?i:u.uid),false,'item crystal')).join(''));
      }
    }
    show('spell','星術'+(G.hasCrystal(state)?'與魔法卡':''),html);
  };
  document.querySelector('main').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy)return;
    const {card,unit,slot}=b.dataset;
    if(card)cardInfo(card);
    if(unit){
      const u=state.units.find(x=>x.uid===+unit);
      if(u)cardInfo(u.id,u);
    }
    if(slot && !state.result) show('slot','召喚至'+G.rows[G.row(+slot)]+'第 '+(+slot+1)+' 格','<p>可用 '+state.sp+' SP</p>'+profile.deck.map(id=>roster(id,'summon',id+','+slot,false,state.sp<G.cards[id].cost)).join(''));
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
  async function animate(event) {
    const s=event.snapshot;
    if(s.round!==state.round){
      field(s,1);timeline(s);
      const added=G.living(s,1).find(u=>u.born===s.round);
      if(added) document.querySelector('.unit[data-unit="'+added.uid+'"]')?.classList.add('new');
    }
    const lead=document.querySelector('.unit[data-unit="'+event.actor+'"]');
    if(lead)lead.classList.add('acting');
    const token=document.querySelector('.token[data-unit="'+event.actor+'"]');
    token?.classList.add('acting');
    cue(event.label);
    strike(lead,event.changes);
    await delay(180);
    play(event.actor?155:720);
    for(const {uid,delta} of event.changes) {
      const u=s.units.find(x=>x.uid===uid), el=document.querySelector('.unit[data-unit="'+uid+'"]');
      if(!el)continue;
      el.classList.add(u.hp?'hit':'down');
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
    await delay(630);
    lead?.classList.remove('acting');token?.remove();
    if(event.shifted)field(s,1);
    document.querySelectorAll('.popup').forEach(el=>el.remove());
    document.querySelectorAll('.hit').forEach(el=>el.classList.remove('hit'));
  }
  $('go').onclick=async()=>{
    if(busy)return;
    if(state.result)return result();
    const plan=G.resolve(state);
    if(!plan)return;
    busy=true;
    try{
      render();
      for(const event of plan.events) await animate(event);
    } catch(error) {
      console.error('戰鬥演出中斷',error);
    } finally {
      for(const event of plan.events) record(event.log,event.snapshot.round);
      state=plan.state;history=[];logs=logs.slice(-80);
      if(state.result==='win') profile.best[state.stage]=Math.min(profile.best[state.stage]||Infinity,state.round);
      busy=false;save();render();
      if(state.result){play(state.result==='win'?880:115);result();}
    }
  };
  if(!logs.length)record(G.stages[state.stage].story);
  save(); configure(); render(saved&&!state.result?'已接續上次的戰鬥':null);
  if(state.result)result();
  if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
})();
