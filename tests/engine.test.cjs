const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../engine.js');

test('未召喚不能開戰，無法超支或召喚敵人',()=>{
  const s=G.start();
  assert.equal(G.resolve(s),null);
  assert.equal(G.summon(s,'wolf',0),false);
  assert.equal(G.summon(s,'mage',2),false);
  G.summon(s,'knight',0);
  assert.equal(G.summon(s,'sprite',0),false);
  assert.equal(s.sp,0);
});

test('速度優先，同速依登場順序，疾風只影響我方',()=>{
  const s=G.start();
  G.summon(s,'archer',1);
  assert.deepEqual(G.order(s).map(x=>x.id),['imp','archer','slime']);
  G.tactic(s,'haste');
  assert.deepEqual(G.order(s).map(x=>G.speed(s,x)),[12,7,4]);
  const {state,events}=G.resolve(s);
  assert.equal(events[1].changes[0].delta,-18);
  assert.equal(G.tactic(state,'ward'),false);
  assert.equal(state.tactic,null);
});

test('普通攻擊優先前排，弓手與蝙蝠狙擊後排，換排與位置上限',()=>{
  const s=G.start(1);s.sp=10;
  const k=G.summon(s,'knight',0), a=G.summon(s,'archer',1);
  const c=G.summon(s,'cleric',1);
  assert.equal(G.targets(s,s.units[0])[0],k);
  assert.equal(G.targets(s,s.units[1])[0],a);
  assert.equal(G.targets(s,a)[0].id,'bat');
  assert.equal(G.summon(s,'sprite',1),false);
  assert.equal(G.move(s,k.uid),false);
  assert.ok(G.move(s,c.uid));
  assert.ok(G.move(s,k.uid));
});

test('防禦、治療與回魔不超上限，結算不修改來源',()=>{
  const s=G.start();
  G.summon(s,'knight',0);
  const copy=structuredClone(s);
  const r=G.resolve(s);
  assert.deepEqual(s,copy);
  assert.equal(G.living(r.state,0)[0].hp,31);
  r.state.sp=10;
  G.tactic(r.state,'restore');
  const n=G.resolve(r.state);
  assert.equal(n.events[0].changes[0].delta,7);
  assert.equal(n.state.sp,10);
});

test('祭司只治療受傷最多的存活角色',()=>{
  const s=G.start();s.sp=10;
  const tank=G.summon(s,'knight',0);
  G.summon(s,'cleric',1);
  tank.hp=12;
  const heal=G.resolve(s).events.find(e=>e.label.includes('晨光'));
  assert.deepEqual(heal.changes[0],{uid:tank.uid,delta:9});
});

test('風刃、星火突襲、龍焰與逆轉勝利',()=>{
  const s=G.start();s.sp=10;
  G.summon(s,'mage',1);G.summon(s,'sprite',0);G.summon(s,'lancer',0);
  const {events,state}=G.resolve(s);
  assert.equal(events[0].changes[0].delta,-13);
  assert.deepEqual(events[2].changes.map(x=>x.delta),[-14,-4]);
  assert.match(events[3].label,/龍焰/);
  assert.equal(state.units.some(u=>u.id==='slime'),false);
  assert.equal(events.some(e=>e.actor===1),false);
});

test('日蝕命中全體、半血增傷、星幕只生效一回合',()=>{
  const s=G.start(4);s.round=3;s.sp=10;
  s.units[1].hp=50;
  G.summon(s,'knight',0);G.summon(s,'sprite',1);
  assert.ok(G.eclipse(s));
  G.tactic(s,'ward');
  const {events,state}=G.resolve(s);
  assert.deepEqual(events.find(e=>e.label.includes('暴怒日蝕')).changes.map(h=>h.delta),[-8,-11]);
  assert.ok(!G.eclipse(state));
  assert.equal(state.tactic,null);
});

test('清場直接勝利，不會被下一回合增援攔截，結束後不會重複行動',()=>{
  const s=G.start(1);
  s.units.splice(1);s.units[0].hp=1;G.summon(s,'sprite',1);
  assert.equal(G.wave(s),'imp');
  const r=G.resolve(s);
  assert.equal(r.state.result,'win');
  assert.equal(r.events.length,1);
  assert.equal(G.resolve(r.state),null);
  assert.equal(G.summon(r.state,'sprite',1),false);
});

test('全滅後立刻停止並允許全新開局',()=>{
  const s=G.start(3);G.summon(s,'sprite',0);
  const {state}=G.resolve(s);
  assert.equal(state.result,'loss');
  assert.equal(G.start(3).sp,3);
});

test('使用預設手牌可連續突破五關，SP、HP 及人數全程合法',()=>{
  for(let i=0;i<G.stages.length;i++){
    let s=G.start(i);
    while(!s.result && s.round<=25) {
      const id=['knight','cleric','sprite','mage'][(s.round-1)%4];
      G.summon(s,id,Number(['mage','cleric'].includes(id)));
      if(s.round===3)G.tactic(s,'ward');
      s=G.resolve(s).state;
      assert.ok(s.sp>=0 && s.sp<=10);
      assert.ok(s.units.every(u=>u.hp>0 && u.hp<=G.info(u).hp));
      for(const side of [0,1])assert.ok(G.living(s,side).length<=5);
    }
    assert.equal(s.result,'win',G.stages[i].name);
  }
});
