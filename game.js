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
    const n=G.cards[id].art;
    return '<span aria-hidden="true" class="art" style="--x:'+n%4*100/3+'%;--y:'+Math.floor(n/4)*50+'%"></span>';
  }
  const mini=id=>'<span class="mini">'+art(id)+'</span>';
  const pad=n=>String(n).padStart(2,'0');
  const key='astral.campaign.v2';
  let profile={deck:G.heroes.slice(0,4),best:{},rate:1,sound:false}, state=G.start(), history=[], logs=[];
  let busy=false, persistent=true, audio, modal='', draft, saved=false;
  const validDeck=deck=>Array.isArray(deck)&&deck.length===4&&new Set(deck).size===4&&deck.every(id=>G.heroes.includes(id));
  function valid(s) {
    return s && Number.isInteger(s.stage) && G.stages[s.stage] && Number.isSafeInteger(s.round) && s.round>0 &&
      Number.isInteger(s.sp) && s.sp>=0 && s.sp<=10 && Number.isSafeInteger(s.next) && s.next>0 && typeof s.used==='boolean' &&
      [null,'win','loss'].includes(s.result) && (s.tactic===null || Object.hasOwn(G.tactics,s.tactic)) &&
      Array.isArray(s.units) && s.units.length<=10 && s.units.every(u=>u && Object.hasOwn(G.cards,u.id) &&
      [0,1].includes(u.side) && [0,1].includes(u.row) && Number.isSafeInteger(u.uid) && u.uid>0 && u.uid<s.next &&
      Number.isInteger(u.hp) && u.hp>0 && u.hp<=G.info(u).hp) &&
      new Set(s.units.map(u=>u.uid)).size===s.units.length &&
      G.space(s,0)>=0 && G.space(s,1)>=0 && G.living(s,1).length<=5 &&
      (s.result==='win' ? !G.living(s,1).length && G.living(s,0).length>0 :
        G.living(s,1).length>0 && (s.result==='loss' ? !G.living(s,0).length : s.round===1 || G.living(s,0).length>0));
  }
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(data && validDeck(data.profile?.deck) && valid(data.state)) {
      profile.deck=data.profile.deck;
      profile.sound=data.profile.sound===true;
      if([1,2,3].includes(data.profile.rate)) profile.rate=data.profile.rate;
      G.stages.forEach((_,i)=>{const r=data.profile.best?.[i];if(Number.isSafeInteger(r)&&r>0)profile.best[i]=r;});
      state=data.state;
      if(Array.isArray(data.logs)) logs=data.logs.filter(x=>Number.isSafeInteger(x?.round)&&typeof x.text==='string').slice(-120);
      if(Array.isArray(data.history)) history=data.history.filter(x=>valid(x?.state)&&!x.state.result&&x.length>=0&&x.state.stage===state.stage&&x.state.round===state.round&&Number.isInteger(x.length)).slice(-30);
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
    const c=G.info(u);
    return '<button class="unit" '+(u.id==='king'?'data-king ':'')+'data-unit="'+u.uid+'" aria-label="'+c.name+'，'+G.rows[u.row]+'，生命 '+u.hp+'，速度 '+G.speed(s,u)+'">'+
      art(u.id)+'<span class="tag">'+(u.id==='king'?'王・':'')+G.rows[u.row][0]+'</span><span class="spd">'+icon('speed')+G.speed(s,u)+'</span>'+
      '<span class="name">'+c.name+'</span><span class="life">'+icon('heart')+u.hp+' / '+c.hp+'</span>'+
      '<span class="hp"><i style="width:'+100*u.hp/c.hp+'%"></i></span></button>';
  }
  function field(s,side) {
    const root=$(side?'enemy':'ally'), units=G.living(s,side);
    root.classList.toggle('dense',units.length>=4);
    root.innerHTML=G.rows.map((label,row)=>{
      let out=units.filter(u=>u.row===row).map(u=>unit(s,u)).join('');
      if(!side && !s.result) out+=('<button class="slot" data-slot="'+row+'" aria-label="召喚至'+label+'"><i>'+icon('plus')+'</i>'+label+'</button>').repeat(G.space(s,row));
      return out;
    }).join('');
  }
  function timeline(s,order=G.order(s)) {
    $('round').textContent='第 '+s.round+' 回合';
    $('order').innerHTML=order.map(u=>'<button class="token '+(u.side?'enemy':'ally')+'" data-unit="'+u.uid+'" aria-label="'+G.info(u).name+' 速度 '+G.speed(s,u)+'">'+art(u.id)+'<b>'+G.speed(s,u)+'</b></button>').join('');
  }
  function cue(text) { $('cue').textContent=text; }
  function render(message) {
    const s=state, stage=G.stages[s.stage], wave=G.wave(s);
    document.body.classList.toggle('boss',s.stage===4);
    $('stage').textContent='STAGE '+pad(s.stage+1)+' / '+pad(G.stages.length);
    $('chapter').textContent=stage.name;
    const warn=G.eclipse(s);
    $('warning').classList.toggle('danger',warn);
    $('warning').textContent=s.result?'戰鬥結束':warn?'本回合・日蝕全體攻擊':wave?'下回合增援・'+G.cards[wave].name:
      G.living(s,1).some(u=>u.id==='king')?'日蝕倒數 '+(3-s.round%3)+' 回合':'敵方 '+G.living(s,1).length+' 名';
    field(s,1); field(s,0); timeline(s);
    const count=G.living(s,0).length;
    $('note').textContent='前排 '+(3-G.space(s,0))+'/3　後排 '+(2-G.space(s,1))+'/2';
    $('sp').innerHTML='SP '+s.sp+'<em> / 10</em>';
    $('meter').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(i<s.sp?'lit':'')+'"></i>').join('');
    $('hand').innerHTML=profile.deck.map(id=>{
      const c=G.cards[id];
      return '<button class="summon '+(s.sp<c.cost||count===5?'dim':'')+'" data-card="'+id+'" aria-label="'+c.name+'，消耗 '+c.cost+' SP">'+art(id)+
        '<span class="cost">'+c.cost+'</span><span class="name">'+c.name+'</span><span class="skill">'+c.skill+'</span></button>';
    }).join('');
    $('spell').innerHTML=icon('spell')+(s.tactic?G.tactics[s.tactic][0]:s.used?'已施放':'星術');
    $('spell').classList.toggle('armed',Boolean(s.tactic));
    $('spell').disabled=busy||s.used||!!s.result;
    $('go').innerHTML=icon('go')+(busy?'交戰中…':s.result?'查看戰果':'結算回合');
    $('go').disabled=busy||(!count&&!s.result);
    $('undo').disabled=busy||!history.length||!!s.result;
    for(const id of ['map','reset','deck','help','log']) $(id).disabled=busy;
    for(const id of ['enemy','ally','hand','order']) $(id).inert=busy;
    cue(message || (s.result?'試煉結束':!persistent?'瀏覽器無法存檔，本局僅能暫時遊玩':!count?'點選下方手牌，召喚第一位同伴':s.tactic?'已選擇「'+G.tactics[s.tactic][0]+'」・本回合生效':'由左至右行動・點選角色查看技能'));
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
  function cardInfo(id,u) {
    const c=G.cards[id];
    let html='<div class="portrait">'+art(id)+'</div><div class="stats"><span>生命 '+(u?u.hp+' / ':'')+c.hp+'</span><span>攻擊 '+c.atk+'</span><span>速度 '+(u?G.speed(state,u):c.speed)+'</span></div>'+
      '<p class="desc"><b>'+c.skill+'</b>　'+c.text+'</p>';
    if(u) {
      const targets=G.targets(state,u), target=targets[0];
      html+='<p class="desc">'+(u.side?'敵方':'我方')+G.rows[u.row]+(target?'・目前目標　'+(targets.length>1?'敵對全體':G.info(target).name):'')+'</p>';
      if(!u.side && !state.result) html+='<div class="row">'+button('移至'+G.rows[1-u.row],'move',u.uid,!G.space(state,1-u.row))+'</div>';
    } else {
      const reason=state.result?'戰鬥已結束':state.sp<c.cost?'SP 不足':G.living(state,0).length===5?'隊伍已滿':'';
      html+='<p class="desc">'+(reason||'選擇位置，消耗 '+c.cost+' SP')+'</p><div class="row">'+G.rows.map((r,i)=>button(r+'召喚','summon',id+','+i,!!reason||!G.space(state,i))).join('')+'</div>';
    }
    show('card',c.name+(u?'':'　'+c.cost+' SP'),html);
  }
  function roster(id,action,value,selected,disabled) {
    const c=G.cards[id];
    return button(mini(id)+'<span><b>'+c.name+'</b>　'+c.cost+' SP<span class="sub">'+c.skill+'・'+(action==='pick'?c.text:'攻擊 '+c.atk+' / 速度 '+c.speed)+'</span></span>'+icon(selected?'tick':'plus'),action,value,disabled,'item '+(selected?'selected':''));
  }
  function deck() {
    const ready=state.round===1&&!G.living(state,0).length&&!state.result;
    show('deck','手牌編隊　'+draft.length+' / 4','<p>'+(ready?'點選已勾選的角色移除，再選新角色加入。':'本局已開始，調整編隊會重新開始本關。')+'</p>'+
      G.heroes.map(id=>roster(id,'pick',id,draft.includes(id),!draft.includes(id)&&draft.length>=4)).join('')+
      '<div class="row">'+button(ready?'套用編隊':'套用並重開本關','apply','',!validDeck(draft)||draft.join()===profile.deck.join())+'</div>');
  }
  function openMap(){
    show('map','星門遠征','<p>'+G.stages[state.stage].story+'</p>'+G.stages.map((st,i)=>{
      const locked=i>0&&!profile.best[i-1], best=profile.best[i];
      return button(mini(st.start[1])+'<span><b>'+pad(i+1)+'　'+st.name+'</b><span class="sub">'+(locked?'通過前一關後開放':best?'最佳紀錄・'+best+' 回合':i===state.stage?'目前關卡':'尚未通關')+'</span></span>'+icon(locked?'lock':best?'tick':'go'),'stage',i,locked,'item '+(i===state.stage?'selected':''));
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
    show('result',G.stages[state.stage].name,'<div class="center"><h3>'+(win?last?'星門遠征・全篇通關':'試煉勝利':'試煉失敗')+'</h3>'+summary+'<p>第 '+state.round+' 回合　'+(win?'最佳紀錄 '+best+' 回合':'我方全滅')+'</p><p class="desc">'+
      (win?last?'蝕日魔王倒下了。群星再次照亮王座。':'已開放「'+G.stages[state.stage+1].name+'」':'試試讓月影騎士站前排，再搭配晨曦祭司。')+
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
  function editDeck(){draft=profile.deck.slice(); deck();}
  $('panel').addEventListener('click',e=>{
    if(e.target===$('panel')) return hide();
    const b=e.target.closest('button[data-do]');
    if(!b||busy||b.disabled) return;
    const v=b.dataset.value;
    switch(b.dataset.do) {
      case 'cancel': hide();break;
      case 'pick':
        if(draft.includes(v)) draft=draft.filter(id=>id!==v);
        else if(draft.length<4) draft.push(v);
        deck();break;
      case 'apply': if(validDeck(draft)){profile.deck=draft.slice(); start(state.stage);}break;
      case 'stage':confirmStage(+v);break;
      case 'start':start(+v);break;
      case 'deck':editDeck();break;
      case 'map':openMap();break;
      case 'move':change(()=>G.move(state,+v),'已調整前後排');break;
      case 'summon':{
        const [id,row]=v.split(',');
        change(()=>G.summon(state,id,+row),'召喚'+G.cards[id].name+'至'+G.rows[row]);break;
      }
      case 'tactic':change(()=>G.tactic(state,v||null),v?'本回合施放「'+G.tactics[v][0]+'」':'已取消星術');break;
    }
  });
  $('close').onclick=hide;
  $('map').onclick=openMap;
  $('reset').onclick=()=>confirmStage(state.stage);
  $('deck').onclick=editDeck;
  $('help').onclick=()=>show('help','戰鬥指南',[
    ['召喚','點手牌選前排或後排。手牌可重複使用，每回合回復 2 SP，上限 10。'],
    ['陣型','先攻擊前排中生命最低者，再攻擊後排。點同伴可免費換排，點敵人可查看技能。'],
    ['行動','每回合按「結算回合」結算一次。速度高者先攻，同速依登場順序。倒下的角色無法行動。'],
    ['星術','每場限一次，開戰前可更改。左下箭頭可撤銷召喚、換排或星術。'],
    ['勝負','擊倒場上全部敵人立即勝利，不必等待增援。我方全滅即挑戰失敗。'],
    ['進度',persistent?'自動保存在這個瀏覽器。結算中離開會回到該回合開戰前。':'瀏覽器未允許存檔，離開後可能失去進度。']
  ].map(([k,v])=>'<p class="desc"><b>'+k+'</b>　'+v+'</p>').join('')+'<p class="desc">星界編年史　v0.2</p>');
  $('log').onclick=()=>{
    show('log','戰鬥紀錄','');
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
  $('spell').onclick=()=>show('spell','星術','<p>每場戰鬥限用一次，不消耗 SP。開戰時生效。</p>'+
    Object.entries(G.tactics).map(([id,[name,text]])=>button('<b>'+name+'</b><span class="sub">'+text+'</span>','tactic',id,false,'option '+(state.tactic===id?'selected':''))).join('')+
    (state.tactic?button('取消本回合星術','tactic','',false,'secondary'):''));
  document.querySelector('main').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy)return;
    const {card,unit,slot}=b.dataset;
    if(card)cardInfo(card);
    if(unit){
      const u=state.units.find(x=>x.uid===+unit);
      if(u)cardInfo(u.id,u);
    }
    if(slot && !state.result) show('slot','召喚至'+G.rows[slot],'<p>可用 '+state.sp+' SP</p>'+profile.deck.map(id=>roster(id,'summon',id+','+slot,false,state.sp<G.cards[id].cost)).join(''));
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
