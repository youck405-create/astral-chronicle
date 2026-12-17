(function (root) {
  "use strict";
  const factions={
    holy:['神聖帝國','光','重甲守住前排，靠治療和補充 SP 穩定推進。'],
    moon:['星月帝國','暗','每逢第 3 的倍數回合，星月升起，全體暗屬性攻擊 +6、AG +1。擅長死亡發動、利用墓地與干擾增援。'],
    beast:['獸人部落','火','每擊倒一名敵人升一階，每階攻擊 +4，最多兩階。'],
    crystal:['水晶議會','水','高速遠射。場上有議會成員時，可從「星術」連用兩張不同魔法卡。每張使議會全員本回合攻擊 +3。']
  };
  const cards={};
  function card(id,name,faction,cost,hp,atk,speed,range,armor,skill,text){
    cards[id]={id,name,faction,cost,hp,atk,speed,range,armor,skill,text,art:Object.keys(cards).length};
  }
  // The order matches the two portrait sheets. IDs persist across releases.
  card('sprite','星火精靈','beast',2,22,8,8,2,0,'星火突襲','登場當回合攻擊 +5。');
  card('knight','月影騎士','holy',3,38,10,5,1,3,'月盾','常駐防禦 3，每次受到攻擊減傷 3。');
  card('mage','風語術士','crystal',3,25,14,7,3,0,'風刃','對射程內其餘敵人各造成 4 點傷害。');
  card('cleric','晨曦祭司','holy',2,25,5,4,3,1,'晨光','攻擊前為損失生命最多的同伴回復 9 點，可治療自己。');
  card('archer','夜羽弓手','moon',2,19,9,7,3,0,'狙擊','優先攻擊射程內最遠的一排。命中中、後排時傷害 +5。');
  card('lancer','緋龍槍姬','beast',3,32,12,6,2,0,'龍焰','目標生命剩一半以下時傷害 +10。');
  card('slime','迷途史萊姆',null,0,30,6,4,1,0,'凝膠撞擊','優先攻擊最近一排生命最低的目標。');
  card('imp','荒原小妖',null,0,24,7,7,2,0,'突刺','可隔著一排同伴攻擊。');
  card('bat','星蝕蝙蝠',null,0,21,8,9,4,0,'夜襲','優先攻擊射程內最遠的一排。');
  card('wolf','裂爪獸',null,0,32,9,5,1,0,'狂爪','自身生命剩一半以下時傷害 +5。');
  card('golem','幽光魔像',null,0,42,7,3,1,2,'岩甲','常駐防禦 2，每次受到攻擊減傷 2。');
  card('king','蝕日魔王',null,0,125,13,5,3,0,'日蝕','每 3 回合無視射程攻擊全體。生命剩一半以下時傷害 +4。');
  card('marshal','聖壁軍團長','holy',3,43,8,3,1,3,'鐵壁','在前排時，同排其他同伴防禦 +2，效果不重疊。');
  card('oracle','天翼司令','holy',2,27,6,5,3,1,'聖光供給','每逢偶數回合行動時回復 1 SP。');
  card('witch','月冕女巫','moon',3,24,12,6,3,0,'亡魂契約','我方墓地每有 1 張牌，攻擊 +3，最多 +12。');
  card('reaper','冥夜劍士','moon',2,22,12,5,1,0,'死亡發動','倒下時對生命最低的敵人造成 12 點無視防禦的傷害，敵方失去 2 SP。');
  card('spy','影縛密探','moon',2,18,10,8,2,0,'封影','登場回合命中時使目標本回合無法再行動，敵方失去 2 SP。');
  card('lion','赤鬃獅王','beast',3,35,14,5,1,1,'破陣','攻擊前排時傷害 +5。');
  card('fang','戰狼勇士','beast',2,24,10,7,1,0,'血戰','自身生命剩一半以下時攻擊 +8。');
  card('tide','潮汐賢者','crystal',3,24,11,8,4,0,'潮汐推移','登場回合命中後，將非魔王目標推至同列後一個空格。');
  card('sage','晶律學士','crystal',2,19,8,8,4,0,'魔法連鎖','本回合使用兩張魔法卡時，額外攻擊 +6。');
  card('frost','霜晶使者','crystal',2,24,10,9,3,2,'凝霜','命中的目標下回合 AG −3。');
  const heroes=Object.keys(cards).filter(k=>cards[k].cost);
  const stages=[
    {name:'星門試煉',story:'星門重開，四方爭奪通往王座的星鑰。神聖帝國築起盾牆，守軍卻在門下發現了魔物的足跡。',start:['slime','imp'],waves:{4:'bat'}},
    {name:'暮色林道',story:'獸人部落追著裂爪獸穿過林道。狼群頸上的黑晶，刻著一輪被吞沒的太陽。',start:['wolf','bat'],waves:{2:'imp',4:'wolf'}},
    {name:'碎星迴廊',story:'水晶議會解開黑晶上的咒文。每次星月升起，王座便從戰場汲取亡魂。',start:['golem','imp'],waves:{2:'bat',3:'wolf',5:'golem'}},
    {name:'月蝕要塞',story:'星月帝國的密探送來最後一枚星鑰。四方暫時休戰，合力擊退湧出要塞的魔物。',start:['wolf','imp','slime'],waves:{3:'bat',4:'golem',6:'wolf'}},
    {name:'蝕日王座',story:'蝕日魔王以星鑰為餌，引四方兵戎相見。趁星月升起時反攻，在日蝕中奪回星門。',start:['golem','king'],waves:{3:'imp',5:'bat',7:'wolf'}}
  ];
  const tactics={
    ward:['星幕','本回合全隊每次受到的攻擊傷害減少 6。'],
    haste:['疾風','本回合全隊速度 +5、攻擊力 +4。'],
    restore:['祈願','本回合開始時全隊回復 15 點生命。']
  };
  const magic={
    shift:['移位','將一名非魔王敵人向後推一格，後方須為空格。'],
    return:['反卻','將一名非魔王敵人送回手牌，最快下回合重新入場。不可指定最後一名敵人。'],
    break:['分解','將回手的敵人送入墓地，阻止其再度入場。']
  };
  const rows=['前排','中排','後排'];
  const cells=Array.from({length:9},(_,i)=>i);
  const row=cell=>Math.floor(cell/3);
  const info=u=>cards[u.id];
  const living=(s,side)=>s.units.filter(u=>u.side===side&&u.hp>0);
  const at=(s,side,cell)=>living(s,side).find(u=>u.cell===cell);
  const vacant=(s,side,cell)=>cells.includes(cell)&&!at(s,side,cell);
  const moon=s=>s.round%3===0;
  const eclipse=s=>moon(s)&&living(s,1).some(u=>u.id==='king');
  const wave=(s,round=s.round+1)=>stages[s.stage].waves[round];
  const ready=s=>s.pending[0]||wave(s);
  const hasCrystal=s=>living(s,0).some(u=>info(u).faction==='crystal');
  function spawn(s,id,side,cell){
    const u={id,side,cell,uid:s.next++,hp:cards[id].hp,born:s.round,rank:0};
    s.units.push(u);
    return u;
  }
  function start(stage=0){
    const s={stage,round:1,sp:3,next:1,units:[],tactic:null,used:false,result:null,
      enemySP:2,pending:[],grave:[[],[]],chain:[]};
    stages[stage].start.forEach((id,i)=>spawn(s,id,1,[1,4,0][i]));
    return s;
  }
  function migrate(old){
    if(!old||!Array.isArray(old.units)||old.grave)return old;
    const s={...start(old.stage),...old,units:[]};
    for(const u of old.units){
      const {row:r,...rest}=u;
      const cell=(r===0?[1,0,2]:[7,6,8]).concat([4,3,5]).find(i=>vacant(s,u.side,i));
      s.units.push({...rest,cell,rank:0});
    }
    return s;
  }
  function summon(s,id,cell){
    if(s.result||!heroes.includes(id)||!vacant(s,0,cell)||s.sp<cards[id].cost)return false;
    s.sp-=cards[id].cost;
    return spawn(s,id,0,cell);
  }
  function move(s,uid,cell){
    const u=living(s,0).find(x=>x.uid===uid);
    if(s.result||!u||!vacant(s,0,cell))return false;
    u.cell=cell;
    return u;
  }
  function tactic(s,id){
    if(s.used||s.result||(id!==null&&!Object.hasOwn(tactics,id)))return false;
    s.tactic=id;return true;
  }
  function spellTargets(s,key){
    if(key==='break')return s.pending;
    const enemy=living(s,1);
    return enemy.filter(u=>u.id!=='king'&&(key==='return'?enemy.length>1:vacant(s,1,u.cell+3)));
  }
  function cast(s,key,target){
    if(s.result||!hasCrystal(s)||s.sp<1||s.chain.length>=2||s.chain.includes(key)||!Object.hasOwn(magic,key))return false;
    const options=spellTargets(s,key);
    if(key==='break'){
      if(!options[target])return false;
      s.grave[1].push(s.pending.splice(target,1)[0]);
    }else{
      const u=options.find(u=>u.uid===target);
      if(!u)return false;
      if(key==='shift')u.cell+=3;
      else {s.pending.unshift(u.id);s.units.splice(s.units.indexOf(u),1);}
    }
    s.sp--;s.chain.push(key);return true;
  }
  function speed(s,u){
    return Math.max(1,info(u).speed+(!u.side&&s.tactic==='haste'?5:0)+
      (moon(s)&&info(u).faction==='moon'?1:0)-(u.frozen===s.round?3:0));
  }
  function attack(s,u){
    const c=info(u);
    let value=c.atk+(!u.side&&s.tactic==='haste'?4:0);
    if(c.faction==='moon'&&moon(s))value+=6;
    if(c.faction==='beast')value+=u.rank*4;
    if(c.faction==='crystal')value+=s.chain.length*3;
    if(u.id==='sage'&&s.chain.length===2)value+=6;
    if(u.id==='witch')value+=Math.min(4,s.grave[0].length)*3;
    if(u.id==='sprite'&&u.born===s.round)value+=5;
    if(u.hp*2<=c.hp)value+=({wolf:5,king:4,fang:8}[u.id]||0);
    return value;
  }
  function defense(s,u){
    const aura=row(u.cell)===0&&living(s,u.side).some(v=>v!==u&&v.id==='marshal'&&row(v.cell)===0);
    return info(u).armor+(aura?2:0)+(!u.side&&s.tactic==='ward'?6:0);
  }
  const order=s=>s.units.filter(u=>u.hp>0).sort((a,b)=>speed(s,b)-speed(s,a)||a.uid-b.uid);
  // Range is spent on occupied horizontal rows, including allies ahead of the attacker.
  function targets(s,u){
    const enemies=living(s,1-u.side);
    if(u.id==='king'&&eclipse(s))return enemies;
    const ranks=list=>[...new Set(list.map(x=>row(x.cell)))].sort((a,b)=>a-b);
    const inFront=ranks(living(s,u.side)).filter(r=>r<row(u.cell)).length;
    const reach=ranks(enemies).slice(0,Math.max(0,info(u).range-inFront));
    const dir=['archer','bat'].includes(u.id)?-1:1;
    return enemies.filter(v=>reach.includes(row(v.cell)))
      .sort((a,b)=>dir*(row(a.cell)-row(b.cell))||a.hp-b.hp||a.uid-b.uid)
      .slice(0,u.id==='mage'?9:1);
  }
  function act(s,u){
    const c=info(u), changes=[], victims=targets(s,u), tags=[];
    const gain=amount=>{s.sp=Math.min(10,s.sp+amount);};
    if(u.stun===s.round)return {actor:u.uid,label:c.name+'・封影停動',changes};
    if(u.id==='cleric'){
      const missing=v=>info(v).hp-v.hp;
      const ally=living(s,0).sort((a,b)=>missing(b)-missing(a)||a.uid-b.uid)[0];
      if(missing(ally)){
        const delta=Math.min(missing(ally),9);
        ally.hp+=delta;changes.push({uid:ally.uid,delta});tags.push(c.skill);
      }
    }
    if(u.id==='oracle'&&s.round%2===0){gain(1);tags.push('聖光供給');}
    if(!victims.length)tags.push('射程不足');
    if(u.id==='king'&&u.hp*2<=c.hp)tags.push('暴怒');
    if((u.id==='sprite'&&u.born===s.round)||(u.id==='mage'&&victims.length>1)||
       (u.id==='king'&&eclipse(s))||(u.id==='witch'&&s.grave[0].length)||
       (u.id==='sage'&&s.chain.length===2)||(['wolf','fang'].includes(u.id)&&u.hp*2<=c.hp))tags.push(c.skill);
    let shifted=false;
    for(const [i,v] of victims.entries()){
      let damage=i&&u.id==='mage'?4:attack(s,u);
      if(u.id==='lancer'&&v.hp*2<=info(v).hp){damage+=10;tags.push(c.skill);}
      if(u.id==='archer'&&row(v.cell)>0){damage+=5;tags.push(c.skill);}
      if(u.id==='lion'&&!row(v.cell)){damage+=5;tags.push(c.skill);}
      const hit=Math.min(v.hp,Math.max(0,damage-defense(s,v)));
      v.hp-=hit;
      changes.push({uid:v.uid,delta:-hit});
      if(u.id==='spy'&&u.born===s.round&&hit){
        v.stun=s.round;s.enemySP=Math.max(0,s.enemySP-2);tags.push('封影');
      }
      if(!v.hp&&c.faction==='beast'&&u.rank<2){u.rank++;tags.push('升階 '+u.rank);}
      if(v.hp&&u.id==='frost'&&hit){v.frozen=s.round+1;tags.push(c.skill);}
      if(v.hp&&u.id==='tide'&&u.born===s.round&&v.id!=='king'&&vacant(s,1,v.cell+3)){
        v.cell+=3;shifted=true;tags.push(c.skill);
      }
    }
    return {actor:u.uid,label:c.name+'・'+(tags.join('／')||'攻擊'),changes,shifted};
  }
  function resolve(state){
    if(state.result||!living(state,0).length)return null;
    const s=structuredClone(state),events=[];
    function record(event){
      const details=event.changes.map(({uid,delta})=>{
        const u=s.units.find(x=>x.uid===uid);
        return info(u).name+' '+(delta>0?'+':'')+delta+(u.hp?'':'（倒下）');
      });
      events.push({...event,log:event.label+'　'+details.join('、'),snapshot:structuredClone(s)});
      const dead=s.units.filter(u=>!u.hp);
      s.units=s.units.filter(u=>u.hp>0);
      for(const u of dead)s.grave[u.side].push(u.id);
      for(const u of dead.filter(v=>v.id==='reaper')){
        const v=living(s,1).sort((a,b)=>a.hp-b.hp||a.uid-b.uid)[0];
        if(!v)continue;
        const hit=Math.min(v.hp,12);
        v.hp-=hit;s.enemySP=Math.max(0,s.enemySP-2);
        record({label:'冥夜劍士・死亡發動',changes:[{uid:v.uid,delta:-hit}]});
      }
    }
    if(s.tactic){
      s.used=true;
      const changes=[];
      if(s.tactic==='restore')for(const u of living(s,0)){
        const delta=Math.min(info(u).hp-u.hp,15);
        if(delta){u.hp+=delta;changes.push({uid:u.uid,delta});}
      }
      record({label:'星術・'+tactics[s.tactic][0],changes});
    }
    for(const u of order(s)){
      if(!u.hp)continue;
      record(act(s,u));
      if(!living(s,1).length||!living(s,0).length){
        s.result=living(s,0).length?'win':'loss';
        break;
      }
    }
    s.tactic=null;s.chain=[];
    if(!s.result){
      s.round++;s.sp=Math.min(10,s.sp+2);s.enemySP=Math.min(3,s.enemySP+1);
      const fresh=wave(s,s.round);
      if(fresh)s.pending.push(fresh);
      if(s.pending.length&&s.enemySP>=2&&living(s,1).length<9){
        const id=s.pending.shift();
        const places=cards[id].range>1?[4,3,5,7,6,8,1,0,2]:[1,0,2,4,3,5,7,6,8];
        spawn(s,id,1,places.find(k=>vacant(s,1,k)));
        s.enemySP-=2;
        record({label:'增援・'+cards[id].name,changes:[]});
      }
    }
    return {state:s,events};
  }
  const api={cards,heroes,factions,stages,tactics,magic,rows,cells,row,info,living,at,vacant,start,migrate,summon,move,
    tactic,hasCrystal,cast,spellTargets,speed,attack,defense,order,moon,eclipse,wave,ready,targets,resolve};
  if(typeof module!=='undefined')module.exports=api;
  else root.Astral=api;
})(globalThis);
