const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../engine.js'),{routes,stages,epilogue}=require('../chronicle.js');
test('four perspectives with ten complete, different encounters per route',()=>{
  assert.deepEqual(routes.map(r=>r.key),['holy','moon','beast','crystal']);
  assert.equal(G.factions.beast[0],'烈陽部落');
  assert.equal(stages.length,40);
  for(const values of [stages.map(s=>s.name),stages.map(s=>s.story),stages.map(s=>s.pack.join())])assert.equal(new Set(values).size,40);
  for(const [j,r] of routes.entries()){
    const path=stages.filter(s=>s.route===j),p=G.presets[r.preset];
    assert.ok(p.deck.includes(r.hero)&&G.validSupport(p.support));
    assert.equal(path.length,10);
    for(const [k,s] of path.entries()){
      assert.equal(s.no,k+1);assert.equal(s.boss,k===9);
      assert.equal(s.pack.includes('king'),s.boss);
      assert.equal(s.pack.length,15);assert.equal(s.before.length,3);
      assert.equal(s.before[2][0],r.hero);assert.ok(s.after.length>0);
      for(const id of s.pack)assert.ok(G.cards[id]&&(!G.cards[id].cost||G.cards[id].spell));
      for(const [face,text] of s.before.concat(s.after,epilogue)){
        assert.ok(!face||G.cards[face]);assert.ok(text.length>8);
      }
      const a=G.start(j*10+k,p.deck,p.support);a.pending.shift();assert.ok(G.validSupport(a.support[1]));
      assert.equal(s.pack.length,15);
    }
  }
});
