const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../engine.js');
function game(...deck){
  const s=G.start();
  s.deck=deck;s.sp=30;s.pending=[];
  for(const k of G.colors)s.levels[k]=5;
  return s;
}
function place(s,id,cell){
  s.played=null;
  const v=G.deploy(s,id,cell);
  assert.ok(v);return v;
}
function close(s,id){
  const v=place(s,id,1);
  s.units=[];s.closed=[{id,cell:1,uid:v.uid,round:s.round,side:0}];s.round++;
  return v.uid;
}
function foe(s,id='slime',cell=0){
  const u={id,uid:s.next++,side:1,cell,hp:G.cards[id].hp,born:0,rank:0};
  s.units.push(u);return u;
}
test('every group has heroes, all neutral units are heroes, openings skip ordinary units',()=>{
  for(const group of Object.keys(G.groups)){
    const units=G.unitIds.filter(id=>G.cards[id].faction===group);
    assert.equal(units.filter(id=>G.cards[id].hero).length,group==='free'?units.length:group==='moon'?3:2);
    for(const id of units){
      const s=game(id);place(s,id,1);s.queue=[];
      const result=G.resolve(s);
      assert.equal(result.events.filter(e=>e.opening).length,Number(G.cards[id].hero));
    }
  }
  assert.equal(G.heroes.length,15);assert.equal(G.cards.titan.hero,true);
});
test('each of 38 unit cards has a valid LP effect that resolves once when losing LP',()=>{
  assert.equal(Object.keys(G.supports).length,38);
  for(const id of G.unitIds){
    const k=G.cards[id].support,s=game('knight','oracle');
    assert.equal(G.supports[k][2],id);
    const uid=close(s,'knight');
    const ally=place(s,'oracle',7);ally.hp=2;
    foe(s);s.support[0]=[...new Set([k,...s.support[0]])].slice(0,5);
    assert.ok(G.validSupport(s.support[0]));
    const ev=[];G.release(s,uid,x=>ev.push(x));
    assert.equal(s.lp[0],5);assert.equal(ev.filter(e=>e.lp).length,1);
    assert.ok(ev[0].label.includes(G.supports[k][0]));
    assert.equal(G.release(s,uid),false);
  }
});
test('position conditions follow row, file and specific cell including auras',()=>{
  const s=game('judge','admiral','titan');
  const judge=place(s,'judge',4),admiral=place(s,'admiral',1),titan=place(s,'titan',2);
  const v=foe(s,'imp');
  assert.equal(G.speed(s,v),4);assert.equal(G.attack(s,v),3);
  judge.cell=3;assert.equal(G.attack(s,v),7);assert.equal(G.speed(s,v),5);
  admiral.cell=7;assert.equal(G.speed(s,v),5);
  admiral.cell=8;assert.equal(G.speed(s,v),7);
  const n=G.attack(s,titan);titan.cell=5;assert.equal(G.attack(s,titan),n-4);
});
test('revival without SP still consumes a duplicate and cannot reuse the spent copy',()=>{
  for(const id of ['cleric','phoenix','knight']){
    const s=game(id,id);const uid=close(s,id);s.sp=0;
    if(id==='knight'){assert.equal(G.revive(s,uid),false);continue;}
    assert.ok(G.revive(s,uid));assert.equal(s.sp,0);assert.equal(s.deck.length,0);
    assert.equal(s.grave[0][0],id);assert.equal(s.units[0].born,0);
  }
  const s=game('cleric');assert.equal(G.revive(s,close(s,'cleric')),false);
});
test('riding permits exactly one move or pass after basic, direct or offensive skill attacks',()=>{
  const s=game('archer','oracle'),u=place(s,'archer',6),w=place(s,'oracle',4);
  const enemy=foe(s);s.queue=[u.uid,w.uid];
  const hit=G.advance(s,{type:'attack',uid:u.uid}).state;
  assert.equal(hit.ride,u.uid);
  for(const type of ['attack','skill','standby','direct'])assert.equal(G.advance(hit,{uid:u.uid,type}),null);
  assert.equal(G.advance(hit,{uid:u.uid,type:'move',cell:4}),null);
  const step=G.advance(hit,{uid:u.uid,type:'move',cell:8}).state;
  assert.equal(step.units[0].cell,8);assert.equal(step.units[0].charged,2);assert.deepEqual(step.queue,[w.uid]);
  assert.equal(G.advance(hit,{type:'hold',uid:u.uid}).state.units[0].cell,6);
  assert.equal(G.advance(s,{type:'skill',uid:u.uid,target:enemy.uid}).state.ride,u.uid);
  s.units.pop();
  assert.equal(G.advance(s,{type:'direct',uid:u.uid}).state.ride,u.uid);
  s.lp[1]=1;
  assert.equal(G.advance(s,{type:'direct',uid:u.uid}).state.ride,undefined);
});
test('recovery checks copies after LP, spends one allowance per side, does not duplicate the grave',()=>{
  for(const [id,n] of [['fiend',1],['titan',1]]){
    let s=game(id,id);
    const uid=close(s,id);G.release(s,uid);
    assert.deepEqual(s.deck,[id]);assert.equal(s.recycled[0][id],undefined);
    for(let i=0;i<=n;i++){
      s.sp=30;const v=close(s,id),lp=s.lp[0],ev=[];
      G.release(s,v,e=>ev.push([e.label,s.lp[0]]));
      assert.equal(s.lp[0],lp-1);
      if(i<n){
        assert.equal(ev[1][1],lp-1);assert.match(ev[1][0],/復甦/);
        assert.equal(s.recycled[0][id],i+1);assert.deepEqual(s.deck,[id]);
        assert.equal(s.fallen.length,1);assert.deepEqual(s.grave[0],[id]);
      }else assert.equal(s.deck.length,0);
      s=JSON.parse(JSON.stringify(s));
    }
  }
});
test('reactions only follow matching events and do not trigger twice from simultaneous SETs',()=>{
  const s=game('mage','cap','oracle','dawn');
  const m=place(s,'mage',4),cap=place(s,'cap',1),o=place(s,'oracle',6);
  s.queue=[cap.uid,m.uid,o.uid];
  const rest=G.advance(s,{type:'standby',uid:cap.uid});
  assert.equal(rest.state.sp,s.sp+1);assert.equal(rest.state.units[1].reacted,1);
  const moved=G.advance(rest.state,{type:'move',uid:m.uid,cell:3}).state;
  assert.equal(moved.units[0].reacted,undefined);
  moved.set=[{id:'dawn'},{id:'wind'}];moved.queue=[];
  const set=G.resolve(moved);
  assert.equal(set.events.filter(e=>e.trigger===m.uid).length,1);
  assert.equal(set.state.units[0].reacted,2);
  const t=game('oracle'),v=place(t,'oracle',1);
  const x=foe(t),y=foe(t,'slime',2);t.queue=[x.uid,y.uid,v.uid];
  const r=G.advance(t);
  assert.equal(r.events.filter(e=>e.trigger===v.uid).length,1);
});
test('the verdict exempts the campaign boss, not faction heroes, and can trigger recovery',()=>{
  const s=game('verdict'),king=foe(s,'king'),t=foe(s,'titan',2);
  assert.equal(G.setSpell(s,'verdict',king.uid),false);
  assert.ok(G.setSpell(s,'verdict',t.uid));s.queue=[];
  const result=G.resolve(s).state;
  assert.deepEqual(result.pending,['titan']);assert.deepEqual(result.lp,[6,5]);assert.equal(result.units.length,1);
});
test('leaving through return triggers the exit passive once without deducting LP',()=>{
  const s=game('return','knight');const k=place(s,'knight',1);const r=foe(s,'reaper');
  s.played=null;G.setSpell(s,'return',r.uid);s.queue=[];
  const out=G.resolve(s);
  assert.equal(out.state.units[0].hp,k.hp-12);assert.equal(out.events.filter(e=>e.label.includes('冥夜斬')).length,1);
  assert.deepEqual(out.state.lp,[6,6]);assert.deepEqual(out.state.pending,['reaper']);
});
test('each faction opening applies once to the matching side after spell reveal',()=>{
  const s=game('titan','knight','chief','fang','admiral','mage','duchess','wind');
  s.sp=60;s.round=2;
  const t=place(s,'titan',0),k=place(s,'knight',1);
  place(s,'chief',2);const f=place(s,'fang',3);
  place(s,'admiral',4);const m=place(s,'mage',5);place(s,'duchess',7);
  s.played=null;G.setSpell(s,'wind');s.queue=[];
  const r=G.resolve(s).state;
  const find=u=>r.units.find(v=>v.uid===u.uid);
  assert.equal(G.defense(r,find(t)),5);
  assert.equal(G.defense(r,find(k)),4);
  assert.equal(G.attack(r,find(f)),10+4+3+2);
  assert.equal(G.speed(r,find(m)),12);
  assert.equal(r.sp,s.sp+2+1+1);
  assert.equal(r.units.filter(u=>u.opened===3).length,4);
});
test('recovery is shared across card names, survives saves and resets per player and battle',()=>{
  const s=game('fiend','titan');
  G.release(s,close(s,'fiend'));
  const next=structuredClone(s);
  assert.ok(G.recoveryUsed(next,0));
  assert.ok(!G.recoveryUsed(next,1));
  G.release(next,close(next,'titan'));
  assert.deepEqual(next.deck,['fiend']);
  assert.deepEqual(next.grave[0],['titan']);
  assert.ok(!G.recoveryUsed(game(),0));
});
test('all heroes permit 3 copies in a deck and one in play per side, including closed heroes',()=>{
  for(const id of G.heroes){
    const deck=[id,id,id,...G.pool.filter(k=>k!==id).slice(0,12)];
    assert.ok(G.validDeck(deck));
    const s=game(...deck);
    foe(s,id);
    const u=place(s,id,1);
    s.played=null;
    assert.match(G.blocked(s,id),/同名/);
    const before=structuredClone(s);
    assert.equal(G.deploy(s,id,2),false);
    assert.deepEqual(s,before);
    s.units.pop();s.closed.push({...u,round:1});s.round=2;
    assert.match(G.blocked(s,id),/同名/);
    if(G.cards[id].faction==='free'){
      assert.equal(G.revive(s,u.uid),false);
    }else{
      assert.ok(G.revive(s,u.uid));assert.equal(s.sp,before.sp-1);
      assert.equal(s.deck.filter(k=>k===id).length,1);
      assert.equal(G.living(s,0).length,1);
      assert.match(G.blocked(s,id),/同名/);
    }
  }
  const s=game('knight','knight');
  place(s,'knight',1);place(s,'knight',2);
});
test('no neutral revival, resummoning from the deck pays the full cost',()=>{
  const s=game('owl','owl','rebirth');
  const u=place(s,'owl',6);u.hp=1;
  s.queue=[];s.set[1]={id:'meteor'};
  const t=G.resolve(s).state;
  assert.deepEqual(t.grave[0],['owl']);assert.equal(t.lp[0],5);
  assert.deepEqual(t.closed,[]);assert.deepEqual(t.fallen,[]);
  assert.deepEqual(G.spellTargets(t,'rebirth'),[]);
  const sp=t.sp;
  const newOwl=place(t,'owl',3);
  assert.notEqual(u.uid,newOwl.uid);assert.equal(t.sp,sp-G.cards.owl.cost);
  assert.equal(newOwl.born,t.round);
});
test('grave revival rejects same hero both when setting and when revealing',()=>{
  const s=game('titan','titan','rebirth');
  const uid=close(s,'titan');G.release(s,uid);s.played=null;
  assert.equal(G.spellTargets(s,'rebirth')[0].uid,uid);
  const pending=structuredClone(s);
  place(s,'titan',4);s.played=null;
  assert.equal(G.setSpell(s,'rebirth',uid),false);
  assert.ok(G.setSpell(pending,'rebirth',uid));
  pending.units=s.units;pending.queue=[];
  const t=G.resolve(pending).state;
  assert.equal(G.living(t,0).length,1);
  assert.ok(t.grave[0].includes('titan'));
});
test('ordinary unit roles omit actions and reactions in the engine',()=>{
  for(const id of ['marshal','reaper','sprite']){
    const s=game(id),u=place(s,id,1),enemy=foe(s);
    assert.equal(G.info(u).active,undefined);assert.equal(G.info(u).trigger,undefined);
    s.queue=[u.uid];
    assert.equal(G.advance(s,{type:'skill',uid:u.uid,target:enemy.uid}),null);
    assert.ok(G.advance(s,{type:'attack',uid:u.uid}));
  }
});
