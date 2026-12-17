// Deterministic rules shared by the browser and the Node tests.
(function (root) {
  "use strict";
  const cards = {};
  function card(id, name, cost, hp, atk, speed, skill, text) {
    cards[id] = {id, art:Object.keys(cards).length, name, cost, hp, atk, speed, skill, text};
  }
  card('sprite','星火精靈',2,22,8,8,'星火突襲','登場當回合攻擊力 +5。');
  card('knight','月影騎士',3,38,10,5,'月盾','每次受到的攻擊傷害減少 3。');
  card('mage','風語術士',3,25,14,6,'風刃','攻擊後，對其餘敵人各造成 4 點傷害。');
  card('cleric','晨曦祭司',2,23,5,4,'晨光','攻擊前，為損失生命最多的同伴回復 9 點，可治療自己。');
  card('archer','夜羽弓手',2,19,9,7,'狙擊','優先攻擊後排。命中後排時傷害 +5。');
  card('lancer','緋龍槍姬',3,32,12,6,'龍焰','目標生命剩一半以下時傷害 +10。');
  card('slime','迷途史萊姆',0,30,6,4,'凝膠撞擊','優先攻擊前排生命最低的目標。');
  card('imp','荒原小妖',0,24,7,7,'突刺','優先攻擊前排生命最低的目標。');
  card('bat','星蝕蝙蝠',0,21,8,9,'夜襲','優先襲擊後排。');
  card('wolf','裂爪獸',0,32,9,5,'狂爪','自身生命剩一半以下時傷害 +5。');
  card('golem','幽光魔像',0,42,7,3,'岩甲','每次受到的攻擊傷害減少 2。');
  card('king','蝕日魔王',0,125,13,5,'日蝕','每逢第 3 的倍數回合改為全體攻擊，各受 13 點傷害。生命剩一半以下時，所有攻擊傷害 +4。');
  const heroes = Object.keys(cards).filter(k => cards[k].cost);
  const stages = [
    {name:'星門試煉', story:'星門的第一道封印已經鬆動。小妖躲在史萊姆身後，等著偷襲旅人。', start:['slime','imp'], waves:{4:'bat'}},
    {name:'暮色林道', story:'林間的翅聲逐漸逼近。蝙蝠會繞過前排，直撲後方。', start:['wolf','bat'], waves:{2:'imp',4:'wolf'}},
    {name:'碎星迴廊', story:'魔像守住狹窄的迴廊。讓弓手越過岩甲，先除掉後方的威脅。', start:['golem','imp'], waves:{2:'bat',3:'wolf',5:'golem'}},
    {name:'月蝕要塞', story:'封印前的最後一座城塞。狼群接連湧入，受傷的裂爪獸會更加凶猛。', start:['wolf','imp','slime'], waves:{3:'bat',4:'golem',6:'wolf'}},
    {name:'蝕日王座', story:'王座上方的太陽被吞沒了。魔王每三回合發動日蝕，半血後威力更強。', start:['golem','king'], waves:{3:'imp',5:'bat',7:'wolf'}}
  ];
  const tactics = {
    ward:['星幕','本回合全隊每次受到的攻擊傷害減少 6。'],
    haste:['疾風','本回合全隊速度 +5、攻擊力 +4。'],
    restore:['祈願','本回合開始時全隊回復 15 點生命。']
  };
  const rows = ['前排','後排'];
  const maxSlots = [3,2];
  const info = u => cards[u.id];
  const living = (s,side) => s.units.filter(u=>u.side===side && u.hp>0);
  const space = (s,row) => maxSlots[row] - living(s,0).filter(u=>u.row===row).length;
  function spawn(s,id,side,row) {
    const u={id,side,row,uid:s.next++,hp:cards[id].hp,born:s.round};
    s.units.push(u);
    return u;
  }
  function start(stage=0) {
    const s={stage,round:1,sp:3,next:1,units:[],tactic:null,used:false,result:null};
    stages[stage].start.forEach((id,i)=>spawn(s,id,1,i%2));
    return s;
  }
  function summon(s,id,row) {
    if (s.result || !heroes.includes(id) || ![0,1].includes(row) || !space(s,row) || s.sp<cards[id].cost) return false;
    s.sp-=cards[id].cost;
    return spawn(s,id,0,row);
  }
  function move(s,uid) {
    const u=living(s,0).find(x=>x.uid===uid);
    if(s.result || !u || !space(s,1-u.row)) return false;
    u.row=1-u.row;
    return true;
  }
  function tactic(s,id) {
    if(s.used || s.result || (id!==null && !Object.hasOwn(tactics,id))) return false;
    s.tactic=id;
    return true;
  }
  const speed = (s,u) => info(u).speed + (!u.side && s.tactic==='haste'?5:0);
  const order = s => s.units.filter(u=>u.hp>0).sort((a,b)=>speed(s,b)-speed(s,a)||a.uid-b.uid);
  const eclipse = s => s.round%3===0 && living(s,1).some(u=>u.id==='king');
  const wave = (s,round=s.round+1) => stages[s.stage].waves[round];
  function targets(s,u) {
    const enemies=living(s,1-u.side);
    if(u.id==='king' && eclipse(s)) return enemies;
    const rear=['archer','bat'].includes(u.id);
    const rank=v=>v.row===Number(rear)?0:1;
    enemies.sort((a,b)=>rank(a)-rank(b)||a.hp-b.hp||a.uid-b.uid);
    return enemies.slice(0,u.id==='mage'?enemies.length:1);
  }
  function act(s,u) {
    const c=info(u), changes=[];
    let skill='', damage=c.atk+(!u.side && s.tactic==='haste'?4:0);
    const victims=targets(s,u);
    if(u.id==='cleric') {
      const missing=v=>info(v).hp-v.hp;
      const ally=living(s,0).sort((a,b)=>missing(b)-missing(a)||a.uid-b.uid)[0];
      if(missing(ally)) {
        const delta=Math.min(missing(ally),9);
        ally.hp+=delta;
        changes.push({uid:ally.uid,delta});
        skill=c.skill;
      }
    }
    if(u.id==='sprite' && u.born===s.round) {damage+=5; skill=c.skill;}
    if(u.id==='lancer' && victims[0].hp*2<=info(victims[0]).hp) {damage+=10; skill=c.skill;}
    if(u.id==='archer' && victims[0].row===1) {damage+=5; skill=c.skill;}
    if(u.id==='wolf' && u.hp*2<=c.hp) {damage+=5; skill=c.skill;}
    if(u.id==='mage' && victims.length>1 || u.id==='bat' && victims[0].row) skill=c.skill;
    if(u.id==='king') {
      if(u.hp*2<=c.hp) { damage+=4; skill='暴怒'; }
      if(eclipse(s)) skill=skill?'暴怒日蝕':c.skill;
    }
    for(const [i,v] of victims.entries()) {
      const armor=(v.id==='knight'?3:v.id==='golem'?2:0)+(!v.side&&s.tactic==='ward'?6:0);
      const hit=Math.min(v.hp,Math.max(0,(i&&u.id==='mage'?4:damage)-armor));
      v.hp-=hit;
      changes.push({uid:v.uid,delta:-hit});
    }
    return {actor:u.uid,label:c.name+'・'+(skill||'攻擊'),changes};
  }
  // Plan on an isolated copy. Reloading mid-animation returns to the last planning phase.
  function resolve(state) {
    if(state.result || !living(state,0).length) return null;
    const s=structuredClone(state), events=[];
    function record(event) {
      const details=event.changes.map(({uid,delta})=>{
        const u=s.units.find(x=>x.uid===uid);
        return info(u).name+' '+(delta>0?'+':'')+delta+(u.hp?'':'（倒下）');
      });
      events.push({...event,log:event.label+'　'+details.join('、'),snapshot:structuredClone(s)});
      s.units=s.units.filter(u=>u.hp>0);
    }
    if(s.tactic) {
      s.used=true;
      const changes=[];
      if(s.tactic==='restore') for(const u of living(s,0)) {
        const delta=Math.min(info(u).hp-u.hp,15);
        if(delta) {u.hp+=delta; changes.push({uid:u.uid,delta});}
      }
      record({label:'星術・'+tactics[s.tactic][0],changes});
    }
    for(const u of order(s)) {
      if(!u.hp) continue;
      record(act(s,u));
      if(!living(s,1).length || !living(s,0).length) {
        s.result=living(s,0).length?'win':'loss';
        break;
      }
    }
    s.tactic=null;
    if(!s.result) {
      s.round++;
      s.sp=Math.min(10,s.sp+2);
      const id=wave(s,s.round);
      if(id && living(s,1).length<5) {
        const row=['imp','bat'].includes(id)?1:0;
        spawn(s,id,1,row);
        record({label:'增援・'+cards[id].name,changes:[]});
      }
    }
    return {state:s,events};
  }
  const api={cards,heroes,stages,tactics,rows,info,living,space,start,summon,move,tactic,speed,order,eclipse,wave,targets,resolve};
  if(typeof module!=='undefined') module.exports=api;
  else root.Astral=api;
})(globalThis);
