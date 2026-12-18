const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../engine.js'),chronicle=require('../chronicle.js');
function game(...deck){
  const s=G.start();
  s.pending=[];s.deck=deck;s.sp=50;
  for(const k of G.colors)s.levels[k]=5;
  return s;
}
function put(s,id,cell){
  s.played=null;
  const unit=G.deploy(s,id,cell);
  assert.ok(unit,id);
  return unit;
}
test('All chapters, groups, units and decks use the same four nations',()=>{
  assert.deepEqual(chronicle.routes.map(r=>G.factions[r.key][0]),['神聖王國','星月帝國','烈陽部落','颯瀾商會']);
  assert.doesNotMatch(JSON.stringify([G.groups,G.cards,G.presets,chronicle,G.world.nations]),/青[蘭藍]商會|水晶議會|神聖帝國|獸人部落/);
  const races=key=>new Set(G.unitIds.filter(id=>G.cards[id].faction===key).map(id=>G.cards[id].race));
  assert.deepEqual(races('holy'),new Set(['人類']));
  assert.deepEqual(races('crystal'),new Set('樹人 地精 精靈 妖精 雪女 矮人 人魚'.split(' ')));
  for(const race of ['星月人','魔物','魔王','媚魔'])assert.ok(races('moon').has(race));
  for(const race of ['獸人','翼人','龍人','猞猁混血'])assert.ok(races('beast').has(race));
  for(const id of G.unitIds)assert.ok(G.cards[id].race&&G.cards[id].lore);
  assert.equal(G.cards.pact.hero,true);
  assert.equal(G.cards.king.cost,0);
});
test('52 archive slots are immutable and 32 reillustrations have separate frames',()=>{
  const {archive,remakes,frames,artId}=G.world;
  assert.equal(archive.length,52);assert.equal(remakes.length,32);
  assert.equal(new Set(frames.map(f=>JSON.stringify(f))).size,84);
  assert.equal(new Set(archive.map(([id])=>id)).size,52);
  assert.deepEqual(archive[32],['titan','日輪巨神']);
  assert.equal(G.cards.titan.name,'日輪聖王');
  for(const [n,id] of remakes.entries())assert.equal(G.cards[id].art,52+n);
  for(const [id,c] of Object.entries(G.cards)){
    assert.equal(c.art,artId(id));assert.ok(frames[c.art]);
  }
});
test('Kingdom guard covers its own front row, twin standard needs both single factions',()=>{
  const s=game('knight','knight','witch','twilight');
  const k=put(s,'knight',0),w=put(s,'witch',1),t=put(s,'twilight',2);
  assert.equal(G.defense(s,w),2);assert.equal(G.attack(s,t),G.cards.twilight.atk+5);
  k.cell=3;
  assert.equal(G.defense(s,w),0);
  const spare=put(s,'knight',0);
  t.cell=4;k.cell=2;
  assert.equal(G.defense(s,w),2);
  w.side=1;
  assert.equal(G.defense(s,w),0);
  spare.cell=6;k.cell=3;t.cell=2;
  assert.equal(G.attack(s,t),G.cards.twilight.atk);
});
test('Pact protects star-moon humans and heals allied moon units for 2 or 4 at opening',()=>{
  let s=game('pact','witch','spy','oracle');
  const lord=put(s,'pact',1),w=put(s,'witch',4),spy=put(s,'spy',5);
  put(s,'oracle',8);
  assert.equal(G.defense(s,w),2);
  assert.equal(G.defense(s,spy),G.cards.spy.armor);
  lord.cell=3;
  assert.equal(G.defense(s,w),0);
  for(const u of s.units)u.hp-=9;
  for(const amount of [2,4]){
    s.queue=[];
    const plan=G.resolve(s);
    const opening=plan.events.find(e=>e.opening&&e.trigger===lord.uid);
    assert.deepEqual(opening.changes.map(c=>c.delta),[amount,amount,amount]);
    s=plan.state;
    assert.equal(s.units.find(u=>u.id==='oracle').hp,G.cards.oracle.hp-9);
  }
});
test('Guild trade checks living foreign colors, entry refund, back row and non-stacking speed',()=>{
  const s=game('sage','lantern','lantern','aurora','lancer','spy');
  const sage=put(s,'sage',6),base=G.attack(s,sage),speed=G.speed(s,sage),sp=s.sp;
  const lamp=put(s,'lantern',7);
  assert.equal(s.sp,sp-2);assert.equal(G.speed(s,sage),speed);
  const ship=put(s,'aurora',3);
  assert.equal(G.attack(s,sage),base+2);assert.equal(G.speed(s,sage),speed+1);
  const funds=s.sp,other=put(s,'lantern',8);
  assert.equal(s.sp,funds-1);assert.equal(G.speed(s,sage),speed+1);
  lamp.cell=4;other.cell=5;
  assert.equal(G.speed(s,sage),speed);
  put(s,'lancer',0);put(s,'spy',1);
  assert.equal(G.attack(s,sage),base+6);
  ship.side=1;
  assert.equal(G.attack(s,sage),base+4);
});
test('Sun lion trades 3 HP for a front-line hit, never self-KOs and pays nothing on a rear hit',()=>{
  for(const [hp,cell,price] of [[21,0,3],[2,0,1],[21,3,0]]){
    const s=game('lion'),u=put(s,'lion',0);
    u.hp=hp;
    const v={id:'slime',uid:s.next++,cell,side:1,hp:30,born:0,rank:0};
    s.units.push(v);s.queue=[u.uid];
    const hit=G.advance(s,{type:'attack',uid:u.uid}).events[0].snapshot;
    assert.equal(hit.units[0].hp,hp-price);
    assert.equal(hit.units[1].hp,30-G.attack(s,u)-(cell?0:9));
  }
});
