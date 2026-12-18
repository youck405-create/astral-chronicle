const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../engine.js');
function setup(...ids){
  const s=G.start();
  s.deck=ids;s.sp=10;
  s.levels={holy:5,moon:5,beast:5,crystal:5};
  return s;
}
const round=s=>G.resolve(s,()=>0).state;
const friend=s=>G.living(s,0);
const enemy=s=>G.living(s,1);
test('13 loadouts all have 15+5, and complete skill and portrait data',()=>{
  assert.equal(G.presets.length,13);
  for(const p of G.presets){
    const s=G.start(0,p.deck,p.support);
    assert.equal(s.deck.length,15);assert.equal(s.support[0].length,5);
    assert.equal(s.pending.length+enemy(s).length,15);
  }
  assert.equal(G.unitIds.length,38);assert.equal(Object.keys(G.magic).length,10);
  for(const id of G.unitIds){
    const c=G.cards[id];
    assert.equal(!!c.open,c.hero);assert.ok(!c.react||G.conditions[c.trigger]);assert.equal(G.supports[c.support][2],id);
    if(c.hero)assert.ok(G.openings[c.open]&&!c.entry&&c.active&&c.react);
    else assert.ok(!c.open&&(!c.entry||G.entries[c.entry]));
    assert.ok((!c.active||G.actions[c.active])&&(!c.react||G.reactions[c.react])&&c.skill&&c.text);
    assert.equal(!!c.trigger,!!c.react);
  }
  assert.equal(new Set(Object.values(G.cards).map(c=>c.art)).size,54);
  assert.throws(()=>G.start(0,['knight']));
  assert.equal(G.validDeck(Array(15).fill('mage')),false);
  assert.equal(G.validSupport(Array(5).fill('shock')),false);
});
function foe(s,id='slime',cell=1,hp=G.cards[id].hp){
  const u={id,uid:s.next++,side:1,cell,hp,born:0,rank:0};
  s.units.push(u);
  return u;
}
function battle(...ids){
  const s=setup(...ids);s.pending=[];
  return s;
}
test('both start on 5 SP, pay influence and card level, then gain 2',()=>{
  const s=G.start();s.deck=['sprite'];
  assert.equal(s.sp,5);assert.equal(s.enemySP,5);
  assert.equal(G.deploy(s,'sprite',1),false);
  G.invest(s,'beast',2);assert.ok(G.deploy(s,'sprite',1));assert.equal(s.sp,1);
  const t=round(s);assert.equal(t.sp,3);assert.equal(t.enemyLevels.crystal,1);
  assert.equal(t.enemySP,5);assert.equal(t.played,null);
  assert.equal(s.round,1);assert.equal(t.round,2);
  const a=G.start();a.sp=14;a.enemySP=10;a.pending=[];
  assert.equal(round(a).sp,16);assert.equal(round(a).enemySP,12);
});
test('Lv3 cannot come out on 5 SP at zero influence, even if the player invests first',()=>{
  const s=G.start();G.invest(s,'holy',3);assert.equal(G.deploy(s,'marshal',1),false);
  assert.equal(s.sp,2);assert.equal(s.deck.length,15);
  const a=round(s);assert.equal(a.levels.holy,3);assert.ok(G.deploy(a,'marshal',1));
});
test('one play per round, setting a spell spends only once, no effect until the next turn',()=>{
  let s=battle('knight','dawn','cleric','knight');foe(s,'golem');
  assert.ok(G.deploy(s,'knight',4));assert.deepEqual(s.deck,['dawn','cleric','knight']);
  assert.equal(G.setSpell(s,'dawn'),false);assert.equal(G.deploy(s,'cleric',1),false);
  s=round(s);const before=s.sp;
  assert.ok(G.setSpell(s,'dawn'));assert.equal(s.sp,before-1);
  assert.equal(G.deploy(s,'knight',0),false);assert.equal(G.setSpell(s,'dawn'),false);
  assert.equal(s.set[0].id,'dawn');assert.equal(s.grave[0].length,0);
  s=round(s);assert.equal(s.sp,before-1+2+3);assert.deepEqual(s.set,[null,null]);
  assert.deepEqual(s.grave[0],['dawn']);assert.equal(round(s).sp,s.sp+2);
});
test('both SET cards reveal together and simultaneous heal plus damage is applied once',()=>{
  const s=battle('meteor');s.pending=['dawn'];
  const u=foe(s,'slime',0,20);
  assert.ok(G.setSpell(s,'meteor',u.uid));assert.equal(u.hp,20);
  const {events,state:t}=G.resolve(s);
  const reveal=events.filter(e=>e.shown);
  assert.equal(reveal.length,1);assert.deepEqual(reveal[0].shown,['meteor','dawn']);
  assert.equal(enemy(t)[0].hp,6);assert.deepEqual(t.grave,[['meteor'],['dawn']]);
});
test('spell remains set until last actor, invalid target fizzles, no automatic retargeting',()=>{
  const s=battle('mage','meteor');const u=G.deploy(s,'mage',4);s.played=null;
  const v=foe(s,'slime',0,2);foe(s,'slime',1);
  assert.equal(G.setSpell(s,'meteor',888),false);G.setSpell(s,'meteor',v.uid);
  const t=G.advance(s).state;
  assert.equal(t.queue[0],u.uid);assert.ok(t.set[0]);
  const r=G.advance(t,{type:'attack',uid:u.uid},()=>0);
  assert.equal(enemy(r.state)[0].hp,26);
  assert.match(r.events.find(e=>e.shown).label,/無目標/);
  assert.equal(r.state.closed[0].uid,v.uid);
});
test('same AGI is randomized and the chosen order survives a save and reload',()=>{
  const s=battle('cleric');const u=G.deploy(s,'cleric',1),v=foe(s);
  const a=G.advance(s,null,()=>0),b=G.advance(s,null,()=>.99);
  assert.equal(a.events[0].actor,v.uid);assert.equal(b.events.length,0);
  assert.equal(b.state.queue[0],u.uid);
  const saved=JSON.parse(JSON.stringify(b.state));
  assert.equal(G.advance(saved,{type:'skill',uid:v.uid}),null);
  assert.equal(G.advance(saved,{type:'attack',uid:u.uid}).events[0].actor,u.uid);
  assert.equal(G.invest(saved,'moon'),false);assert.ok(G.movePreview(saved,u,3));assert.equal(friend(saved)[0].cell,1);
});
test('manual action replaces normal attack, supports choosing a particular enemy',()=>{
  const s=battle('cavalier');const u=G.deploy(s,'cavalier',1);foe(s);const v=foe(s,'imp',4);
  const t=G.advance(s).state;
  assert.equal(t.queue[0],u.uid);
  const r=G.advance(t,{type:'skill',uid:u.uid,target:v.uid});
  assert.equal(r.events[0].changes[0].uid,v.uid);
  assert.equal(r.events.filter(e=>e.actor===u.uid).length,1);
  assert.equal(r.state.ride,u.uid);assert.equal(G.advance(r.state,{type:"hold",uid:u.uid}).state.sp,s.sp+2);
  assert.equal(G.resolve(s,()=>0).events[0].changes[0].uid,2);
  assert.equal(G.resolve(s,()=>.99).events[0].changes[0].uid,3);
});
test('three copies give two revivals. Each costs one SP, sends a card to grave and holds its square',()=>{
  let s=battle('oracle','oracle','oracle','cleric');
  G.deploy(s,'oracle',1);foe(s,'king');
  for(let i=0;i<3;i++){
    friend(s)[0].hp=1;s=round(s);
    const v=s.closed[0];assert.ok(v);assert.equal(s.lp[0],6);
    assert.equal(G.vacant(s,0,1),false);assert.equal(G.deploy(s,'cleric',1),false);
    const before=s.sp;
    if(i===2){
      assert.equal(G.revive(s,v.uid),false);assert.ok(G.release(s,v.uid));
      assert.equal(s.lp[0],5);assert.match(s.notes[0],/星泉/);break;
    }
    const u=G.revive(s,v.uid);
    assert.equal(s.sp,before-1);assert.equal(u.cell,1);assert.equal(u.hp,G.cards.oracle.hp);
    assert.equal(u.opened,undefined);assert.equal(s.played,null);
    assert.equal(s.grave[0].length,i+1);assert.equal(G.revive(s,v.uid),false);
  }
  assert.deepEqual(s.grave[0],['oracle','oracle','oracle']);
});
test('AI revives with a real copy and 1 SP, no repeat on the next turn',()=>{
  const s=battle('meteor');const u=foe(s,'slime',0,12);
  G.setSpell(s,'meteor',u.uid);const t=round(s);
  assert.equal(t.closed[0].side,1);t.pending=['slime'];
  const r=round(t);assert.equal(r.enemySP,t.enemySP-1-1+2); // Revival and direct attack.
  assert.equal(r.pending.length,0);
  assert.deepEqual(r.grave[1],['slime']);assert.equal(enemy(r)[0].cell,0);
});
test('unaffiliated heroes have no level requirement or revival, same-name limit enforced',()=>{
  for(const id of ['mech','owl','gun','whale']){
    let s=G.start();s.deck=[id,id,'rebirth'];s.pending=[];
    const u=G.deploy(s,id,0);assert.ok(u);s=round(s);
    assert.equal(G.deploy(s,id,1),false);foe(s,'king');friend(s)[0].hp=1;
    s=round(s);assert.deepEqual(s.grave[0],[id]);assert.equal(s.closed.length,0);
    assert.equal(s.fallen.length,0);assert.equal(s.lp[0],5);
  }
});
test('dual requires both influences',()=>{
  for(const id of G.unitIds.filter(id=>G.cards[id].faction==='dual')){
    const s=setup(id);const c=G.cards[id];
    for(const k of c.colors){s.levels[k]=c.need[k]-1;assert.equal(G.deploy(s,id,0),false);s.levels[k]++;}
    s.sp=c.cost-1;assert.equal(G.deploy(s,id,0),false);s.sp++;assert.ok(G.deploy(s,id,0));
  }
});
test('grave magic restores a retired ally at the original position, no repeated opening',()=>{
  let s=battle('reaper','rebirth');const u=G.deploy(s,'reaper',1);
  u.hp=1;foe(s,'slime');s=round(s);assert.equal(enemy(s)[0].hp,6);
  G.release(s,u.uid);assert.ok(G.setSpell(s,'rebirth',u.uid));
  s=round(s);assert.equal(friend(s)[0].cell,1);assert.equal(friend(s)[0].opened,undefined);
  assert.deepEqual(s.grave[0],['rebirth']);
});
test('LP loss and support order, with a final unprotected LP',()=>{
  let s=battle();foe(s,'slime');const names=s.support[0].map(k=>G.supports[k][0]);
  for(let i=0;i<6;i++){
    const r=G.resolve(s);s=r.state;
    assert.equal(s.lp[0],5-i);assert.equal(s.result,i===5?'loss':null);
    if(i<5)assert.ok(r.events.some(e=>e.label.includes(names[i])));
  }
  assert.equal(G.resolve(s),null);
});
test('return to deck, direct send bypasses revival, boss immunity',()=>{
  for(const id of ['return','verdict','break']){
    const s=battle(id);const v=foe(s,'imp',4,12);
    G.setSpell(s,id,v.uid);const t=round(s);
    assert.equal(t.closed.length,0);
    if(id==='return'){assert.equal(t.pending[0],'imp');assert.equal(t.lp[1],6);}
    else {assert.deepEqual(t.grave[1],['imp']);assert.equal(t.lp[1],5);}
    const b=battle(id);const king=foe(b,'king');assert.equal(G.setSpell(b,id,king.uid),false);
  }
});
test('time stop applies for two actual turns following reveal, boss loses one action',()=>{
  const s=battle('stop');foe(s);foe(s,'king',4);
  G.setSpell(s,'stop');const t=round(s);
  assert.equal(t.round,2);assert.equal(enemy(t)[0].stop,3);assert.equal(enemy(t)[1].stop,2);
  assert.equal(round(t).lp[0],t.lp[0]);
});
test('fixed night, fire ranks, HP scaling and special summon effects',()=>{
  let s=battle('night');G.setSpell(s,'night');s=round(s);
  for(const i of [2,3,4]){s.round=i;assert.ok(G.moon(s));}s.round=5;assert.equal(G.moon(s),false);
  s=battle('cap');s.levels.beast=3;const v=G.deploy(s,'cap',1);const base=G.attack(s,v);
  v.hp-=20;assert.equal(G.attack(s,v),base-5);G.invest(s,'beast');assert.equal(G.attack(s,v),base-1);
  for(const id of ['doll','raider','duchess']){
    const a=battle(id);const u=G.deploy(a,id,1);
    if(id==='duchess'){foe(a);const b=G.advance(G.advance(a).state,{type:'skill',uid:u.uid}).state;
      assert.equal(b.lp[0],5);assert.equal(friend(b).length,3);}
    else assert.equal(friend(a).length,id==='doll'?2:3);
    assert.equal(a.deck.length,0);
  }
});
test('13 decks can finish all 40 battles, no duplicate slots or negative resources',()=>{
  for(const p of G.presets)for(let i=0;i<G.stages.length;i++){
    let s=G.start(i,p.deck,p.support);
    assert.ok(s.pending.every(id=>s.pending.filter(x=>x===id).length<=3));
    for(let n=0;!s.result&&n<60;n++){
      for(const u of s.closed.slice())if(!u.side)G.revive(s,u.uid);
      for(const id of s.deck){
        const c=G.cards[id],q=G.quote(s,id);
        if(q.cost>s.sp||G.blocked(s,id))continue;
        for(const [k,n] of q.gaps)G.invest(s,k,n);
        if(c.spell)assert.ok(G.setSpell(s,id,G.spellTargets(s,id)[0].uid));
        else assert.ok(G.deploy(s,id,G.cells.find(k=>G.vacant(s,0,k))));
        break;
      }
      s=round(s);
      const all=[...s.units,...s.closed];
      assert.equal(new Set(all.map(u=>u.side*9+u.cell)).size,all.length);
      assert.ok(s.sp>=0&&s.enemySP>=0&&s.units.every(u=>u.hp>0));
    }
    assert.ok(s.result,p.name+' '+i);
  }
});
test('four neutral heroes open on every transition, before the next action, with no stacking',()=>{
  assert.deepEqual(G.heroes.filter(k=>G.cards[k].faction==='free'),['owl','mech','gun','whale']);
  let s=battle(...G.heroes.filter(k=>G.cards[k].faction==='free'),'knight');s.sp=13;s.support[1]=G.presets[0].support.slice();
  const deploy=(id,cell)=>{s.played=null;return G.deploy(s,id,cell);};
  const owl=deploy('owl',6),mech=deploy('mech',0),gun=deploy('gun',7);
  mech.hp=10;
  deploy('whale',3);deploy('knight',1);
  assert.equal(mech.hp,10);
  assert.equal(G.speed(s,owl),8);assert.equal(G.attack(s,gun),20);assert.equal(G.defense(s,mech),2);
  for(let i=1;i<=3;i++){
    s.queue=[]; // Exercise the transition with all actions already spent.
    const r=G.resolve(JSON.parse(JSON.stringify(s)));
    s=r.state;
    assert.deepEqual(r.events.filter(e=>e.opening).map(e=>e.trigger),[1,4,2,3]);
    assert.equal(G.at(s,0,0).hp,10+i*4);
    assert.equal(G.speed(s,G.at(s,0,6)),10);
    assert.equal(G.defense(s,G.at(s,0,0)),4);
    assert.equal(G.attack(s,G.at(s,0,7)),23);
    assert.equal(G.at(s,0,1).opened,undefined);
    assert.equal(G.defense(s,G.at(s,0,1)),3);
  }
});
test('SET resolves before opening, and heroes killed by SET never open',()=>{
  const s=battle('whale','knight');
  const whale=G.deploy(s,'whale',3);s.played=null;
  const ally=G.deploy(s,'knight',0);
  whale.hp=2;ally.hp=12;s.pending=['meteor'];
  const r=G.resolve(s);
  assert.ok(r.events.some(e=>e.shown));
  assert.ok(!r.events.some(e=>e.opening));assert.equal(G.at(r.state,0,0).hp,12);
  assert.deepEqual(r.state.grave[0],['whale']);
});
test('entry heal and summons happen once, even after moving, reload, and revival',()=>{
  let s=battle('knight','oracle','oracle');
  const k=G.deploy(s,'knight',0);k.hp=10;s.played=null;
  const u=G.deploy(s,'oracle',1);
  assert.equal(k.hp,14);s.queue=[u.uid,k.uid];
  s=G.advance(s,{type:'move',uid:u.uid,cell:8}).state;
  assert.equal(G.at(s,0,0).hp,14);
  s=round(JSON.parse(JSON.stringify(s)));assert.equal(G.at(s,0,0).hp,14);
  s.units=s.units.filter(v=>v.uid!==u.uid);
  s.closed.push({...u,round:1});assert.ok(G.revive(s,u.uid));
  assert.equal(G.at(s,0,0).hp,14);
  s=battle('raider');G.deploy(s,'raider',4);
  assert.equal(friend(s).length,3);
  assert.equal(G.attack(s,G.at(s,0,1)),G.cards.sprite.atk+4);
  assert.equal(friend(round(round(s))).length,3);
});
test('formation changes recalculate self and allied effects, including after revival',()=>{
  const s=battle('marshal','knight','marshal');
  const m=G.deploy(s,'marshal',1);s.played=null;
  const k=G.deploy(s,'knight',0);
  assert.equal(G.defense(s,k),7);
  m.cell=6;assert.equal(G.defense(s,k),5);
  m.cell=2;assert.equal(G.defense(s,k),7);
  s.units=s.units.filter(v=>v.uid!==m.uid);
  s.closed.push({...m,round:1});s.round=2;
  assert.equal(G.defense(s,k),3);
  const v=G.revive(s,m.uid);
  assert.equal(G.defense(s,k),5);assert.equal(G.defense(s,v),3);
  k.cell=5;assert.equal(G.defense(s,k),0);
});
test('oracle gains 1 SP on even-round normal attacks only in the rear row',()=>{
  const s=battle('oracle');s.round=2;
  const u=G.deploy(s,'oracle',8);foe(s);
  assert.equal(round(s).sp,s.sp+3);
  u.cell=3;assert.equal(round(s).sp,s.sp+2);
  u.cell=7;assert.equal(round(s).sp,s.sp+3);
  s.round=3;assert.equal(round(s).sp,s.sp+2);
});
test('remaining actions include current unit and exclude stopped, defeated and previous units',()=>{
  const s=battle('oracle','knight','mage');
  const a=G.deploy(s,'oracle',6);s.played=null;
  const b=G.deploy(s,'knight',0);s.played=null;
  const c=G.deploy(s,'mage',4);c.stop=s.round;
  const v=foe(s,'king');
  s.queue=[a.uid,v.uid,999,b.uid,c.uid];
  assert.deepEqual(G.remaining(s),[a,b]);
  const t=G.advance(s,{type:'attack',uid:a.uid}).state;
  assert.deepEqual(G.remaining(t).map(u=>u.uid),[b.uid]);
  const r=G.resolve(s);
  assert.equal(r.state.round,2);assert.equal(r.state.queue,null);
  assert.deepEqual(r.events.filter(e=>e.actor&&!e.label.includes('停動')).map(e=>e.actor),[a.uid,v.uid,b.uid]);
  assert.ok(G.advance(r.state).state.queue);
});
test('direct attacks ignore distance and allies, cost one SP and trigger one support per hit',()=>{
  const s=battle('knight','mech','marshal');
  const a=G.deploy(s,'knight',8);s.played=null;
  const b=G.deploy(s,'mech',3);s.played=null;
  const c=G.deploy(s,'marshal',0);
  s.queue=[a.uid,b.uid,c.uid];s.sp=2;
  s.closed.push({id:'slime',side:1,cell:0,round:s.round,uid:s.next++});
  assert.equal(G.cards[a.id].range,1);
  assert.equal(G.advance(s,{type:'attack',uid:a.uid}),null);
  const r=G.advance(s,{type:'direct',uid:a.uid});
  assert.equal(r.state.lp[1],5);assert.equal(r.state.sp,1);assert.equal(r.state.enemySP,s.enemySP+3);
  assert.equal(r.events.filter(e=>e.lp).length,1);
  assert.equal(G.advance(r.state,{type:'direct',uid:a.uid}),null);
  const t=G.advance(r.state,{type:'direct',uid:b.uid}).state;
  assert.equal(t.sp,0);assert.equal(t.lp[1],4);
  assert.equal(G.advance(t,{type:'direct',uid:c.uid}),null);
  const u=G.advance(t,{type:'standby',uid:c.uid}).state;
  assert.equal(u.lp[1],4);assert.equal(u.round,2);assert.equal(u.sp,2);
});
test('a living out-of-range defender prevents direct attacks and auto pauses when the final defender falls',()=>{
  const s=battle('knight','mage');
  const k=G.deploy(s,'knight',8);s.played=null;
  const m=G.deploy(s,'mage',3);foe(s,'slime',8,1);
  s.queue=[k.uid,m.uid];
  assert.equal(G.targets(s,k).length,0);
  assert.equal(G.advance(s,{type:'direct',uid:k.uid}),null);
  s.queue=[m.uid,k.uid];s.lp[1]=1;
  const t=G.autoAttack(s).state;
  assert.deepEqual(t.queue,[k.uid]);assert.equal(t.sp,s.sp);assert.equal(t.lp[1],1);
  assert.equal(t.closed.length,1);
  const r=G.advance(t,{type:'direct',uid:k.uid});
  assert.equal(r.state.sp,s.sp-1);assert.equal(r.state.result,'win');assert.equal(r.state.lp[1],0);
  assert.equal(r.state.round,1);assert.equal(r.state.queue,null);
});
test('computer direct attacks require SP and an action, with no automatic LP deductions',()=>{
  const s=battle();s.enemySP=1;
  const a=foe(s,'slime',8),b=foe(s,'slime',1);
  s.queue=[a.uid,b.uid];s.closed=[{id:'knight',uid:3,side:0,cell:0,round:s.round}];
  const r=G.advance(s);
  assert.equal(r.state.lp[0],5);assert.equal(r.state.enemySP,2);
  assert.equal(r.events.filter(e=>e.direct).length,1);
  assert.equal(r.events[0].actor,a.uid);
  s.enemySP=0;assert.equal(round(s).lp[0],6);
  s.enemySP=3;a.stop=1;b.stun=1;
  assert.equal(round(s).lp[0],6);
});
test('move consumes only this action and rejects occupied, closed, invalid and off-turn squares',()=>{
  const s=battle('marshal','knight');
  const m=G.deploy(s,'marshal',1);s.played=null;
  const k=G.deploy(s,'knight',2);
  const move={type:'move',uid:m.uid,cell:8};
  assert.equal(G.advance(s,move),null);
  s.queue=[m.uid,k.uid];
  s.closed=[{id:'oracle',uid:3,side:0,cell:4,round:s.round}];
  for(const cell of [-1,1,2,4,9,1.5,undefined])assert.equal(G.advance(s,{...move,cell}),null);
  assert.equal(G.advance(s,{...move,uid:k.uid}),null);
  const r=G.advance(s,move);
  assert.equal(r.state.sp,s.sp);assert.equal(r.events.length,1);
  assert.equal(G.at(r.state,0,8).uid,m.uid);assert.equal(G.at(r.state,0,1),undefined);
  assert.equal(G.defense(r.state,k),G.defense(s,k)-2);
  assert.deepEqual(r.state.queue,[k.uid]);
  for(const type of ['move','attack','standby','skill','direct'])assert.equal(G.advance(r.state,{...move,type}),null);
});
test('standby restores one quarter of max HP rounded up without overflow or another command',()=>{
  const s=battle('oracle','knight');
  const u=G.deploy(s,'oracle',8);s.played=null;
  const k=G.deploy(s,'knight',0);const target=foe(s);
  s.queue=[u.uid,k.uid];s.sp=0;
  for(const [start,end] of [[1,8],[21,27],[27,27]]){
    u.hp=start;const r=G.advance(s,{type:'standby',uid:u.uid});
    assert.equal(G.at(r.state,0,8).hp,end);assert.equal(r.state.sp,0);
    assert.equal(enemy(r.state)[0].hp,target.hp);
    assert.deepEqual(r.state.queue,[k.uid]);assert.equal(r.events.length,1);
    assert.equal(G.advance(r.state,{type:'standby',uid:u.uid}),null);
  }
});
test('openings use current AG after SET with randomized ties, frozen before hero bonuses',()=>{
  const s=battle('mech','owl','wind');
  const a=G.deploy(s,'mech',1);s.played=null;const b=G.deploy(s,'owl',8);s.played=null;
  a.ag=4;
  G.setSpell(s,'wind');s.queue=[];
  for(const [roll,order] of [[0,[b.uid,a.uid]],[.99,[a.uid,b.uid]]]){
    const r=G.resolve(s,()=>roll);
    assert.ok(r.events[0].shown);
    const open=r.events.filter(e=>e.opening);
    assert.deepEqual(open.map(e=>e.trigger),order);
    assert.deepEqual(open.map(e=>e.ag),[11,11]);
    assert.equal(G.speed(r.state,G.at(r.state,0,8)),13);
  }
  b.frozen=2;
  assert.deepEqual(G.resolve(s,()=>0).events.filter(e=>e.opening).map(e=>e.ag),[11,8]);
});
test('R6 Dawn distinguishes full HP from a blocked hit on either side',()=>{
  for(const side of [0,1]){
    const s=battle('knight','oracle');
    s.round=5;
    const a=G.deploy(s,'knight',0);s.played=null;
    const b=G.deploy(s,'oracle',1);
    const hurt=side?foe(s,'slime',1):a,full=side?foe(s,'imp',4):b;
    hurt.hp-=10;
    s.set[side]={id:'dawn'};s.queue=[];
    const r=G.resolve(s),e=r.events.find(e=>e.shown);
    assert.equal(r.state.round,6);
    assert.equal(e.changes.length,2);
    assert.equal(e.changes.every(G.isHealing),true);
    assert.deepEqual(e.changes.map(G.hpText),['+10','補 0']);
    assert.ok(e.log.includes(G.info(full).name+' 補 0'));
    for(const unit of [hurt,full]){
      assert.equal(G.at(r.state,side,unit.cell).hp,G.info(unit).hp);
    }
  }
});
test('a healing reaction at full life is recovery, while a blocked normal attack is not',()=>{
  const s=battle('cleric');
  const v=G.deploy(s,'cleric',1);
  const target=foe(s);target.def=30;
  s.queue=[v.uid];
  const [hit]=G.advance(s,{type:'attack',uid:v.uid}).events[0].changes;
  assert.ok(hit.delta===0&&!G.isHealing(hit));
  const react=G.advance(s,{type:'standby',uid:v.uid}).events.find(e=>e.trigger===v.uid);
  assert.equal(G.hpText(react.changes[0]),'補 0');
});
