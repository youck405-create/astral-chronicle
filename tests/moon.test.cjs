const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../engine.js'),D=require('../duel.js');
function setup(...ids){
  const s=G.start();
  s.sp=30;s.pending=[];s.deck=ids;s.levels={holy:4,moon:4,beast:2,crystal:4};
  return s;
}
function place(s,id,cell){
  s.played=null;
  const unit=G.deploy(s,id,cell);assert.ok(unit);return unit;
}
function target(s,id='slime'){
  const v={id,hp:G.cards[id].hp,uid:s.next++,cell:1,side:1,born:0,rank:0};
  s.units.push(v);return v;
}
test('four lunar presets invoke a free first turn before deployment, never from support or twice',()=>{
  for(const i of [2,3,4,5]){
    const p=G.presets[i],s=G.start(0,p.deck,p.support);
    assert.equal(G.moonTurns(s),1);assert.equal(G.moonTurns(s,1),0);
    assert.equal(s.sp,5);assert.equal(s.deck.length,15);assert.equal(s.played,null);
    assert.ok(G.cards[s.moonLead].startMoon);
    s.round++;assert.equal(G.moonTurns(s),0);
    for(const n of [3,6,9]){s.round=n;assert.equal(G.moonTurns(s),1);assert.equal(G.moonTurns(s,1),1);}
  }
  const t=G.start(0,G.presets[0].deck,['lycan','duchess','pulse','flame','shock']);
  assert.equal(G.moon(t),false);
  const wolf=G.start(0,G.presets[3].deck);
  G.invest(wolf,'moon',2);
  const u=place(wolf,'lycan',1);
  assert.equal(G.attack(wolf,u),24);assert.equal(G.defense(wolf,u),4);assert.equal(G.speed(wolf,u),8);
  assert.equal(wolf.sp,1);
});
test('lock affects only the caster half immediately, preserves the queued order and longer spells',()=>{
  const s=setup('witch','archer','knight'),w=place(s,'witch',4),a=place(s,'archer',7),k=place(s,'knight',1);
  const v=target(s,'archer');
  s.queue=[w.uid,k.uid,a.uid,v.uid];
  const lock=base=>G.advance(base,{type:'skill',uid:w.uid}).state;
  const t=lock(s);
  assert.equal(t.sp,s.sp-1);
  assert.equal(G.moonTurns(t),2);assert.equal(G.moonTurns(t,1),0);
  assert.equal(G.attack(t,a),G.attack(s,a)+6);assert.equal(G.speed(t,a),G.speed(s,a)+1);
  for(const x of [v,k])for(const stat of [G.attack,G.speed])assert.equal(stat(t,x),stat(s,x));
  assert.deepEqual(t.queue,s.queue.slice(1));
  t.round++;assert.equal(G.moonTurns(t),1);
  s.night=3;s.moonSource='night';
  const longer=lock(s);assert.equal(G.moonTurns(longer),3);assert.equal(longer.moonSource,'night');
});
test('SET begins at reveal, lasts for three rounds, supports the duchess opening and expires',()=>{
  const s=setup('night','duchess');
  place(s,'duchess',7);s.played=null;
  G.setSpell(s,'night');assert.ok(!G.moon(s));s.queue=[];
  const t=G.resolve(s).state;
  assert.equal(t.sp,s.sp+3);
  for(const n of [2,3,4,5]){
    t.round=n;
    assert.equal(G.moonTurns(t),5-n);
    assert.equal(G.moonTurns(t,1),Number(n===3));
  }
});
test('archer, spy, doll, fiend, reaper and grave spell have distinct moon interactions',()=>{
  for(const night of [0,1]){
    for(const id of ['archer','spy']){
      const s=setup(id);s.night=night;
      const u=place(s,id,7),v=target(s);s.queue=[u.uid];
      const e=G.advance(s,{uid:u.uid,type:'attack'}).events[0];
      if(id==='archer')assert.equal(e.changes[0].delta,-9-night*11);
      else assert.equal(e.snapshot.sp,s.sp+night);
    }
    const t=setup('doll','fiend');t.night=night;
    place(t,'doll',4);
    assert.equal(t.units.find(v=>v.token).hp,11+night*5);
    const f=place(t,'fiend',0);
    assert.equal(G.attack(t,f),16+night*8);
    const s=setup('reaper');s.night=night;
    const r=place(s,'reaper',1);r.hp=1;
    const v=target(s);s.queue=[v.uid];
    const out=G.resolve(s).state;
    assert.equal(out.units[0].hp,18-night*4);
    const b=setup('rebirth');b.night=night?2:0;
    b.fallen=[{uid:23,id:'archer',cell:7}];b.grave[0].push('archer');
    assert.ok(G.setSpell(b,'rebirth',23));b.queue=[];
    assert.equal(G.resolve(b).state.sp,b.sp+2+night);
  }
});
test('mirrored private turns keep separate fields, including the guest SET and hero start',()=>{
  const a=G.presets[0],b=G.presets[3];
  let host=D.create(a,{deck:b.deck},false),guest=D.create(b,{deck:a.deck},true);
  const check=n=>{
    assert.equal(G.moonTurns(host),0);assert.equal(G.moonTurns(guest,1),0);
    assert.equal(G.moonTurns(guest),n);assert.equal(G.moonTurns(host,1),n);
    assert.equal(host.enemyMoonLead,guest.moonLead);assert.equal(host.enemyMoonSource,guest.moonSource);
  };
  check(1);
  for(const ops of [[],[['fund','night'],['cast','night,']]]){
    const msg={ops,choice:null,seed:8,seq:host.seq};
    host=D.turn(host,msg).state;guest=D.turn(guest,msg).state;
  }
  check(3);assert.equal(host.enemyMoonSource,'night');
});
