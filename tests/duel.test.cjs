const test=require('node:test'), assert=require('node:assert/strict');
const G=require('../engine.js'),D=require('../duel.js');
function match(i=0,j=12){
  const a=G.presets[i],b=G.presets[j];
  let states=[D.create(a,b,false),D.create(b,a,true)];
  return {
    get current(){return states[states[0].control];},
    get host(){return states[0];},
    get guest(){return states[1];},
    step(ops=[],choice=null){
      const msg={ops,choice,seq:states[0].seq,seed:states[0].seq+55};
      const plans=states.map(s=>D.turn(s,JSON.parse(JSON.stringify(msg))));
      states=plans.map(p=>p.state);
      const [h,g]=states;
      assert.equal(h.control,1-g.control);
      assert.equal(h.round,g.round);
      assert.equal(h.sp,g.enemySP);
      assert.equal(g.sp,h.enemySP);
      assert.deepEqual(h.queue,g.queue);
      assert.deepEqual(h.lp,g.lp.slice().reverse());
      assert.deepEqual(h.support,g.support.slice().reverse());
      assert.deepEqual(h.recycled,g.recycled.slice().reverse());assert.equal(h.ride,g.ride);
      assert.deepEqual(h.grave,g.grave.slice().reverse());
      assert.deepEqual(h.deck,g.pending);assert.deepEqual(g.deck,h.pending);
      assert.deepEqual(h.fallen,g.enemyFallen);assert.deepEqual(g.fallen,h.enemyFallen);
      assert.deepEqual(h.units,g.units.map(v=>({...v,side:1-v.side})));
      assert.deepEqual(h.closed,g.closed.map(v=>({...v,side:1-v.side})));
      for(const u of h.units){
        const v=g.units.find(x=>x.uid===u.uid);
        for(const fn of [G.speed,G.attack,G.defense])assert.equal(fn(h,u),fn(g,v));
      }
      return plans;
    }
  };
}
test('both players use the locked loadouts, alternate deployment and resolve openings by speed',()=>{
  const m=match(12,12);
  m.step([['summon','mech,1']]);m.step([['summon','owl,8']]);
  assert.equal(m.current,m.guest);
  m.step([],{type:'move',uid:2,cell:3});
  assert.equal(m.current,m.host);
  const [a,b]=m.step([],{type:'standby',uid:1});
  for(const p of [a,b])assert.deepEqual(p.events.filter(e=>e.opening).map(e=>e.trigger),[2,1]);
  assert.equal(m.current,m.guest);assert.equal(m.host.round,2);
});
test('private direct attack spends 1 SP and consumes the defender support through defeat',()=>{
  const m=match(12,0);
  for(let i=0;i<6;i++){
    m.step(i?[]:[['summon','mech,8']]);m.step();
    assert.equal(m.current,m.host);
    const sp=m.host.sp;
    m.step([],{type:'direct',uid:1});
    assert.equal(m.host.sp,sp-1+(i===5?0:2));
    assert.equal(m.guest.lp[0],5-i);
    if(!i)assert.equal(m.guest.sp,10);
  }
  assert.equal(m.host.result,'win');assert.equal(m.guest.result,'loss');
});
test('opponents cannot edit a deck, force an invalid cell, replay a sequence or use the other unit',()=>{
  const m=match(12,12);
  assert.throws(()=>m.step([['apply','3']]));
  assert.throws(()=>m.step([['summon','owl,-1']]));
  m.step([['summon','mech,1']]);m.step([['summon','owl,8']]);
  assert.throws(()=>m.step([],{uid:1,type:'direct'}));
  assert.throws(()=>D.turn(m.host,{seq:0,seed:1,ops:[],choice:null}));
});
test('private games stay mirrored through spells, damage, reactions, supports and revival',()=>{
  for(let i=0;i<G.presets.length;i++){
    const m=match(i,(i+4)%G.presets.length);
    for(let n=0;n<240&&!m.host.result;n++){
      const s=m.current;
      if(s.queue){
        const uid=s.queue[0],type=s.ride?'hold':G.undefended(s,1)?s.sp?'direct':'standby':'attack';
        m.step([],{uid,type});continue;
      }
      const v=s.closed.find(v=>!v.side&&!G.revival(s,v));
      if(v){m.step([['revive',String(v.uid)]]);continue;}
      const id=s.deck.find(k=>!G.blocked(s,k)&&G.quote(s,k).cost<=s.sp);
      if(!id){m.step();continue;}
      const ops=G.quote(s,id).fee?[['fund',id]]:[];
      if(G.cards[id].spell)ops.push(['cast',id+','+(G.spellTargets(s,id)[0]?.uid||'')]);
      else ops.push(['summon',id+','+G.cells.find(c=>G.vacant(s,0,c))]);
      m.step(ops);
    }
    assert.ok(m.host.result||m.host.round>20);
  }
});
test('a rider on the guest device retains control until moving and resolves its reaction on both boards',()=>{
  const m=match(0,2);
  m.step();
  m.step([['fund','archer'],['summon','archer,8']]);
  assert.equal(m.current,m.guest);
  m.step([],{uid:1,type:'direct'});
  assert.equal(m.current,m.guest);assert.equal(m.guest.ride,1);
  assert.throws(()=>m.step([],{uid:1,type:'attack'}));
  m.step([],{uid:1,type:'move',cell:6});
  assert.equal(m.host.units[0].cell,6);
  assert.equal(m.guest.units[0].charged,2);
  assert.equal(m.host.lp[0],5);
});
test('private replay resolves cascading losses from both players without disclosing future slots',async()=>{
  const a={...G.presets[12],support:['supply','slow','pulse','rush','drain']};
  const b={...G.presets[0],support:['shock','flame','pulse','rush','drain']};
  const peers=[D.create(a,{deck:b.deck},false),D.create(b,{deck:a.deck},true)];
  for(const [side,s] of peers.entries()){
    s.units=[{id:'owl',cell:2,hp:1,uid:1,side,born:1,rank:0}];
    s.queue=[1];s.next=2;
  }
  const msg={seq:0,seed:14,ops:[],choice:{uid:1,type:'direct'}};
  const packets=[];
  const plans=await Promise.all(peers.map(async(s,i)=>D.privateTurn(s,msg,
    m=>packets.push({...m,sender:i}),async()=>{
      for(let n=0;n<10;n++){
        const packet=packets.find(x=>x.sender!==i);
        if(packet)return packet;
        await new Promise(r=>setImmediate(r));
      }
      throw Error('missing effect');
    })));
  assert.deepEqual(packets.map(p=>[p.sender,p.kind,p.slot]),[[1,'shock',0],[0,'supply',0]]);
  for(const plan of plans){
    assert.deepEqual(plan.state.lp,[5,5]);
    assert.ok(plan.state.support[1].every(k=>k===null));
    assert.ok(plan.events.every(e=>e.snapshot.support[1].every(k=>k===null)));
    assert.ok(plan.events.some(e=>e.label==='敵方 LP −1'));
    assert.ok(plan.events.every(e=>!e.log.includes('敵方 LP −1・支援')));
  }
  assert.equal(plans[0].state.sp,plans[1].state.enemySP);
});
