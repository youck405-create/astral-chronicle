(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cardPool = [
    {id:"sprite",name:"星火精靈",icon:"🧚",cost:2,hp:22,atk:8,speed:8,desc:"高速行動，穩定輸出。"},
    {id:"knight",name:"月影騎士",icon:"🛡️",cost:3,hp:38,atk:10,speed:5,desc:"堅韌的前線守護者。"},
    {id:"mage",name:"風語術士",icon:"🧙",cost:3,hp:25,atk:14,speed:6,desc:"以魔法造成強力傷害。"}
  ];
  let state, nextId, busy=false;
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  const alive = side => state[side].filter(u=>u.hp>0);
  const addLog = message => {
    const li=document.createElement("li");
    const time=new Date().toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
    li.innerHTML='<span class="log-time">'+time+'</span>'+escapeHtml(message);
    $("battle-log").prepend(li);
    while($("battle-log").children.length>35) $("battle-log").lastElementChild.remove();
  };
  const escapeHtml = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function makeUnit(data,side){
    return {...data,uid:nextId++,side,hp:data.hp,maxHp:data.hp};
  }
  function reset(){
    nextId=1;busy=false;
    state={round:1,sp:3,maxSp:10,ally:[],enemy:[],ended:false};
    state.enemy.push(makeUnit({name:"迷途史萊姆",icon:"🟣",hp:30,atk:6,speed:4}, "enemy"));
    state.enemy.push(makeUnit({name:"荒原小妖",icon:"👺",hp:24,atk:7,speed:7}, "enemy"));
    $("battle-log").innerHTML="";
    $("result-overlay").classList.add("hidden");
    addLog("星門開啟。試煉開始！");
    addLog("敵方的混沌軍勢出現在戰場。");
    render();
  }
  function render(){
    $("round").textContent=state.round;
    $("sp").textContent=state.sp;
    $("ally-count").textContent=alive("ally").length;
    $("enemy-count").textContent=alive("enemy").length;
    renderField("ally-field",state.ally,"ally");
    renderField("enemy-field",state.enemy,"enemy");
    $("ally-note").textContent=alive("ally").length+" 名同伴";
    $("enemy-note").textContent=alive("enemy").length+" 名敵人";
    $("hand").innerHTML="";
    cardPool.forEach(card=>{
      const b=document.createElement("button");
      b.className="summon-card";
      b.disabled=state.ended||busy||state.sp<card.cost||alive("ally").length>=5;
      b.innerHTML='<div class="card-art">'+card.icon+'</div><div class="card-name">'+card.name+'</div><div class="card-cost">✦ '+card.cost+' SP</div><div class="card-desc">'+card.desc+'</div>';
      b.addEventListener("click",()=>summon(card));
      $("hand").appendChild(b);
    });
    $("end-turn").disabled=state.ended||busy;
    $("end-turn").style.opacity=state.ended||busy?".5":"1";
  }
  function renderField(id,units,side){
    const root=$(id);root.innerHTML="";
    const living=units.filter(u=>u.hp>0);
    if(!living.length){
      const empty=document.createElement("div");empty.className="empty-field";
      empty.textContent=side==="ally"?"尚未召喚同伴":"敵方已全數退場";
      root.appendChild(empty);return;
    }
    living.forEach(u=>{
      const card=document.createElement("div");card.className="unit-card "+side;
      const hpPct=Math.max(0,u.hp/u.maxHp*100);
      card.innerHTML='<div class="unit-top"><span class="unit-icon">'+u.icon+'</span><span class="unit-speed">⚡ '+u.speed+'</span></div><div class="unit-name">'+escapeHtml(u.name)+'</div><div class="unit-stats"><span>⚔ '+u.atk+'</span><span>♥ '+u.hp+'/'+u.maxHp+'</span></div><div class="hp-track"><div class="hp-fill" style="width:'+hpPct+'%"></div></div>';
      root.appendChild(card);
    });
  }
  function summon(card){
    if(state.ended||busy||state.sp<card.cost||alive("ally").length>=5)return;
    state.sp-=card.cost;
    state.ally.push(makeUnit(card,"ally"));
    addLog("你召喚了「"+card.name+"」。");
    render();
  }
  function chooseTarget(side){
    return alive(side).sort((a,b)=>a.hp-b.hp||a.uid-b.uid)[0]||null;
  }
  async function resolveBattle(){
    const order=[...alive("ally"),...alive("enemy")].sort((a,b)=>b.speed-a.speed||a.uid-b.uid);
    for(const actor of order){
      if(state.ended)break;
      if(actor.hp<=0)continue;
      const target=chooseTarget(actor.side==="ally"?"enemy":"ally");
      if(!target)break;
      target.hp=Math.max(0,target.hp-actor.atk);
      addLog(actor.name+" 攻擊 "+target.name+"，造成 "+actor.atk+" 點傷害。");
      render();
      await wait(520);
      if(target.hp<=0)addLog(target.name+" 被擊倒了！");
      if(!alive("enemy").length||!alive("ally").length)break;
    }
  }
  function checkResult(){
    if(!alive("enemy").length){finish(true);return true;}
    if(!alive("ally").length){finish(false);return true;}
    return false;
  }
  function finish(win){
    state.ended=true;
    $("result-title").textContent=win?"試煉勝利！":"試煉失敗";
    $("result-text").textContent=win?"你擊退了混沌軍勢，星門的光芒再次穩定。":"你的軍勢已全數倒下。重新整備後再挑戰吧。";
    $("result-overlay").classList.remove("hidden");
    render();
  }
  async function endTurn(){
    if(state.ended||busy)return;
    busy=true;render();
    addLog("第 "+state.round+" 回合結束，雙方開始依速度行動。");
    await resolveBattle();
    if(!checkResult()){
      state.round++;
      state.sp=Math.min(state.maxSp,state.sp+2);
      if(state.round%2===0&&alive("enemy").length<4){
        const enemyTemplates=[
          {name:"星蝕蝙蝠",icon:"🦇",hp:21,atk:8,speed:9},
          {name:"裂爪獸",icon:"🐺",hp:32,atk:9,speed:5},
          {name:"幽光魔像",icon:"🗿",hp:42,atk:7,speed:3}
        ];
        const e=enemyTemplates[(state.round/2-1)%enemyTemplates.length];
        state.enemy.push(makeUnit(e,"enemy"));
        addLog("敵方召喚了「"+e.name+"」。");
      }
      addLog("第 "+state.round+" 回合開始。你恢復了 2 點 SP。");
    }
    busy=false;
    checkResult();
    render();
  }
  $("end-turn").addEventListener("click",endTurn);
  $("restart").addEventListener("click",reset);
  $("play-again").addEventListener("click",reset);
  reset();
})();