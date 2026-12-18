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
test('one first-round field for any number of main-deck heroes, including duplicates and mixed heroes, never supports',()=>{
  for(const [i,turns] of [[2,1],[3,1],[4,1],[5,1]]){
    const p=G.presets[i],s=G.start(0,p.deck,p.support);
    assert.equal(G.moonTurns(s),turns);assert.equal(G.moonTurns(s,1),0);
    assert.equal(s.sp,5);assert.equal(s.deck.length,15);assert.equal(s.played,null);
    assert.ok(['lycan','duchess'].includes(s.moonLead));
    for(let n=1;n<=9;n++){
      s.round=n;
      assert.equal(G.moonTurns(s),Math.max(turns-n+1,Number(n%3===0)));
      assert.equal(G.moonTurns(s,1),Number(n%3===0));
    }
  }
  const core=['lycan','duchess','lycan','duchess','lycan','duchess'];
  const custom=G.start(0,[...core,...G.presets[0].deck.slice(0,9)]);
  assert.equal(G.moonTurns(custom),1);
  assert.equal(G.cards.duchess.special.invokeMoon,true);
  assert.equal(G.cards.lycan.special.invokeMoon,true);
  assert.equal(G.cards.duchess.open,'lunar');
  assert.equal(G.cards.lycan.open,'moonRush');
  const t=G.start(0,G.presets[0].deck,['lycan','duchess','pulse','flame','shock']);
  assert.equal(G.moon(t),false);
  const wolf=G.start(0,G.presets[3].deck);
  G.invest(wolf,'moon',2);
  const u=place(wolf,'lycan',1);
  assert.equal(G.attack(wolf,u),24);assert.equal(G.defense(wolf,u),4);assert.equal(G.speed(wolf,u),8);
  assert.equal(wolf.sp,1);assert.equal(G.moonTurns(wolf),1);
});
test('lock affects only the caster half immediately, preserves the queued order and longer spells',()=>{
  const s=setup('witch','archer','knight'),w=place(s,'witch',4),a=place(s,'archer',7),k=place(s,'knight',1);
  const v=target(s,'archer');
  s.queue=[w.uid,k.uid,a.uid,v.uid];
  const lock=base=>G.advance(base,{type:'skill',uid:w.uid}).state;
  const t=lock(s);
  assert.equal(t.sp,s.sp-1);
  assert.equal(G.moonTurns(t),2);assert.equal(G.moonTurns(t,1),0);
  assert.equal(G.attack(t,a),G.attack(s,a)+6);assert.equal(G.speed(t,t.units.find(x=>x.uid===a.uid)),G.speed(s,a)+2);
  for(const x of [v,k])for(const stat of [G.attack,G.speed])assert.equal(stat(t,x),stat(s,x));
  assert.deepEqual(t.queue,s.queue.slice(1));
  t.round++;assert.equal(G.moonTurns(t),1);
  s.night=3;s.moonSource='night';
  const longer=lock(s);assert.equal(G.moonTurns(longer),5);assert.equal(longer.moonSource,'lock');
  s.round=3;
  assert.equal(G.moonTurns(lock(s)),3);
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

test('wolf opening gives +2 normally and +6 after moon reveal, independent of front formation',()=>{
  for(const night of [false,true]){
    const s=setup('lycan','night','owl');
    const u=place(s,'lycan',1);place(s,'owl',8);s.played=null;
    if(night)assert.ok(G.setSpell(s,'night'));
    s.queue=[];
    const r=G.resolve(s,()=>0);
    const t=r.state,w=t.units.find(x=>x.uid===u.uid);
    const opening=r.events.filter(e=>e.trigger===w.uid&&e.opening);
    assert.equal(opening.length,1);
    assert.equal(opening[0].ag,night?8:5);
    assert.equal(G.speed(t,w),night?14:7);
    w.cell=4;
    assert.equal(G.speed(t,w),night?12:7);
    if(!night){
      t.night=t.round;
      assert.equal(G.speed(t,w),8);
    }
    t.round=5;assert.equal(G.speed(t,w),5);
  }
});
test('lock heals living dark allies up to max hp, buffs full HP and mixed units, expires independently',()=>{
  const s=setup('witch','archer','fiend','knight','witch');
  const w=place(s,'witch',4),a=place(s,'archer',8),f=place(s,'fiend',1),k=place(s,'knight',0),w2=place(s,'witch',5);
  const v=target(s,'archer');
  s.night=5;w.hp-=5;a.hp-=2;k.hp-=5;v.hp-=5;
  s.queue=[w.uid,w2.uid,a.uid,k.uid];
  const r=G.advance(s,{uid:w.uid,type:'skill'});
  const check=(t,x)=>t.units.find(y=>x.uid===y.uid);
  const t=r.state;
  assert.deepEqual(r.events[0].changes,[{uid:w.uid,delta:3},{uid:a.uid,delta:2}]);
  assert.equal(check(t,w).hp,22);assert.equal(check(t,a).hp,19);
  assert.equal(G.moonTurns(t),7);
  for(const ally of [w,a,f,w2])assert.equal(G.speed(t,check(t,ally)),G.speed(s,ally)+1);
  for(const other of [v,k])assert.deepEqual(check(t,other),other);
  assert.equal(G.moonTurns(t,1),0);
  const z=G.advance(t,{uid:w2.uid,type:'skill'}).state;
  assert.equal(G.moonTurns(z),9);
  assert.equal(G.speed(z,check(z,a)),G.speed(s,a)+2);
  z.round=2;assert.equal(G.speed(z,check(z,a)),G.speed(s,a)+2);
  z.round=3;assert.equal(G.speed(z,check(z,a)),G.speed(s,a));
});
test('a guest lock affects the same units, remaining turns and AG in both perspectives',()=>{
  const a=G.presets[3],b=G.presets[5];
  const pair=[D.create(a,b,false),D.create(b,a,true)];
  const result=pair.map((s,i)=>{
    s.control=1-i;s.queue=[1,2];
    s.units=[{id:'witch',side:1-i,uid:1,hp:18,cell:4,rank:0,born:1},
      {id:'lycan',side:i,uid:2,hp:15,cell:1,rank:0,born:1}];s.next=3;
    return D.turn(s,{ops:[],choice:{uid:1,type:'skill'},seq:0,seed:1}).state;
  });
  for(const [i,t] of result.entries()){
    assert.equal(G.moonTurns(t,1-i),3);assert.equal(G.moonTurns(t,i),1);
    assert.deepEqual(t.units.map(u=>u.hp),[21,15]);
    assert.deepEqual(t.units.map(u=>G.speed(t,u)),[8,8]);
  }
});
