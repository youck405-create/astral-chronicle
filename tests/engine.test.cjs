const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../engine.js');

test('未召喚不能開戰，無法超支或召喚敵人',()=>{
  const s=G.start();
  assert.equal(G.resolve(s),null);
  assert.equal(G.summon(s,'wolf',0),false);
  assert.equal(G.summon(s,'mage',9),false);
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

test('普通攻擊優先前排，弓手與蝙蝠狙擊後排，禁止重疊或跨界',()=>{
  const s=G.start(1);s.sp=10;
  const k=G.summon(s,'knight',0), a=G.summon(s,'archer',8);
  const c=G.summon(s,'cleric',7);
  assert.equal(G.targets(s,s.units[0])[0],k);
  assert.equal(G.targets(s,s.units[1])[0],a);
  assert.equal(G.targets(s,a)[0].id,'bat');
  assert.equal(G.summon(s,'sprite',7),false);
  assert.equal(G.move(s,k.uid,8),false);
  assert.equal(G.move(s,k.uid,-1),false);
  assert.ok(G.move(s,c.uid,4));
  assert.equal(G.targets(s,a)[0].id,'wolf');
  assert.ok(G.move(s,k.uid,6));
  assert.equal(G.targets(s,k).length,0);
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
  G.summon(s,'mage',1);G.summon(s,'sprite',0);G.summon(s,'lancer',2);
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
  assert.deepEqual(events.find(e=>e.label.includes('日蝕')).changes.map(h=>h.delta),[-8,-11]);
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

test('射程只計算有人的橫排，倒下後空格不會被其他角色占用',()=>{
  const s=G.start();s.sp=10;
  const rear=G.summon(s,'knight',8);
  assert.equal(G.targets(s,rear)[0].id,'slime');
  const other=G.summon(s,'sprite',4);
  assert.equal(G.targets(s,rear).length,0);
  other.hp=1;
  const r=G.resolve(s);
  assert.ok(r.events.find(e=>e.actor===rear.uid).changes.length);
  assert.equal(G.at(r.state,0,8).uid,rear.uid);
  assert.ok(G.vacant(r.state,0,4));
});

test('雙方各 9 格，棋盤已滿不能再支付 SP',()=>{
  const s=G.start();
  for(const k of G.cells){
    s.sp=3;assert.ok(G.summon(s,'knight',k));
    assert.equal(G.at(s,0,k).cell,k);
  }
  s.sp=3;
  assert.equal(G.summon(s,'knight',8),false);
  assert.equal(s.sp,3);
  assert.equal(G.living(s,0).length,9);
});

test('聖光供給與鐵壁，同排增益只計一次',()=>{
  const s=G.start();s.sp=10;s.round=2;
  G.summon(s,'marshal',0);G.summon(s,'marshal',1);
  const o=G.summon(s,'oracle',2);
  assert.equal(G.defense(s,o),3);
  G.move(s,o.uid,7);
  assert.equal(G.defense(s,o),1);
  assert.equal(G.resolve(s).state.sp,5);
});

test('星月升起、死亡發動、墓地強化、削減敵方 SP 延後援軍',()=>{
  const s=G.start(1);s.sp=10;
  const reap=G.summon(s,'reaper',0);reap.hp=1;
  const witch=G.summon(s,'witch',1);
  const r=G.resolve(s);
  assert.ok(r.events.some(e=>e.label.includes('死亡發動')&&e.changes[0].delta===-12));
  assert.deepEqual(r.state.grave[0],['reaper']);
  assert.equal(r.state.enemySP,1);assert.deepEqual(r.state.pending,['imp']);
  assert.equal(G.attack(r.state,witch),15);
  r.state.round=3;
  assert.equal(G.attack(r.state,witch),21);assert.equal(G.speed(r.state,witch),7);
  assert.ok(G.resolve(r.state).events.some(e=>e.label.includes('增援')));
});

test('密探登場可封鎖未行動的目標',()=>{
  const s=G.start();G.summon(s,'spy',1);
  const plan=G.resolve(s);
  assert.ok(plan.events.some(e=>e.label.includes('封影停動')&&!e.changes.length));
  assert.equal(plan.state.enemySP,1);
});

test('獸人部落擊倒升階，普通回合保留加成',()=>{
  const s=G.start();s.units[0].hp=10;
  G.summon(s,'lion',2);
  const next=G.resolve(s).state;
  const lion=G.at(next,0,2);
  assert.equal(lion.rank,1);assert.equal(G.attack(next,lion),18);
});

test('魔法卡移位、反卻、分解與兩張連鎖上限',()=>{
  const s=G.start();s.sp=10;
  assert.equal(G.cast(s,'return',1),false);
  const sage=G.summon(s,'sage',8);
  assert.equal(G.cast(s,'shift',1),false);
  assert.ok(G.cast(s,'shift',2));
  assert.equal(G.at(s,1,7).id,'imp');
  assert.equal(G.cast(s,'shift',1),false);
  assert.ok(G.cast(s,'return',1));
  assert.equal(G.cast(s,'break',0),false);
  assert.equal(G.attack(s,sage),20);
  assert.equal(s.sp,6);
  const next=G.resolve(s).state;
  assert.deepEqual(next.chain,[]);
  assert.ok(G.living(next,1).some(u=>u.id==='slime'&&u.born===2));
  s.chain=[];
  assert.ok(G.cast(s,'break',0));
  assert.deepEqual(s.pending,[]);assert.deepEqual(s.grave[1],['slime']);
  assert.equal(G.cast(s,'return',2),false);
  const boss=G.start(4);G.summon(boss,'sage',0);
  assert.equal(G.cast(boss,'return',2),false);
});

test('舊版五人陣形可無損轉換，保留進度且不重複占格',()=>{
  const s=G.start(2);
  s.round=5;
  for(let i=0;i<5;i++){s.sp=3;G.summon(s,'knight',i);}
  for(const u of s.units){u.row=u.cell<3?0:1;delete u.cell;delete u.rank;}
  for(const k of ['grave','enemySP','chain','pending'])delete s[k];
  const next=G.migrate(s);
  assert.equal(next.round,5);assert.equal(next.stage,2);
  assert.deepEqual(G.living(next,0).map(u=>u.cell),[1,0,2,7,6]);
  assert.deepEqual(G.migrate(next),next);
  assert.ok(G.resolve(next));
});

for(const [name,deck,ward] of [
  ['混編',['knight','archer','sprite','mage'],3],
  ['神聖帝國',['knight','cleric','marshal','oracle'],3],
  ['星月帝國',['archer','witch','reaper','spy'],1],
  ['獸人部落',['sprite','lancer','lion','fang'],1],
  ['水晶議會',['mage','frost','tide','sage'],3],
]){
  test(name+'可通過全部五關',()=>{
    if(name!=='混編')assert.ok(deck.every(id=>G.factions[G.cards[id].faction][0]===name));
    for(let i=0;i<G.stages.length;i++){
      let s=G.start(i);
      while(!s.result&&s.round<=25){
        const id=deck[(s.round-1)%4];
        const priority=[null,[1,0,2],[4,3,5],[7,6,8]][Math.min(3,G.cards[id].range)];
        const pos=priority.concat(G.cells).find(k=>G.vacant(s,0,k));
        G.summon(s,id,pos);
        if(s.round===ward)G.tactic(s,'ward');
        s=G.resolve(s).state;
        assert.ok(s.sp>=0&&s.sp<=10);
        assert.ok(s.units.every(u=>u.hp>0&&u.hp<=G.info(u).hp));
        for(const side of [0,1]){
          const cells=G.living(s,side).map(u=>u.cell);
          assert.equal(cells.length,new Set(cells).size);
          assert.ok(cells.every(k=>G.cells.includes(k)));
        }
      }
      assert.equal(s.result,'win',G.stages[i].name);
    }
  });
}
