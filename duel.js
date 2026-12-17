// Both browsers replay the same legal commands in the acting player's perspective.
// No partner-provided HTML, snapshots or combat results are used.
(function(root){
  'use strict';
  const G=typeof module==='undefined'?root.Astral:require('./engine.js');
  const check=ok=>{if(!ok)throw Error('對戰指令無效');};
  function create(me,other,guest){
    for(const p of [me,other]){
      check(p&&G.validDeck(p.deck)&&p.deck.every(k=>typeof k==='string'));
      if(p===me||p.support!==undefined)check(G.validSupport(p.support)&&p.support.every(k=>typeof k==='string'));
    }
    const s=G.start(0,me.deck,me.support);
    s.enemyMoonLead=G.moonLead(other.deck);
    s.enemyNight=s.enemyMoonLead?1:0;
    s.support[1]=other.support?.slice()||Array(5).fill(null);
    return Object.assign(s,{pvp:true,pending:other.deck.slice(),enemyFallen:[],enemyPlayed:null,
      enemySpellRound:0,enemyChain:0,control:+guest,first:+guest,prepared:false,seq:0});
  }
  function flip(s){
    for(const [a,b] of [['sp','enemySP'],['deck','pending'],['played','enemyPlayed'],['fallen','enemyFallen'],
      ['chain','enemyChain'],['spellRound','enemySpellRound'],['levels','enemyLevels'],['blaze','enemyBlaze'],
      ['night','enemyNight'],['moonSource','enemyMoonSource'],['moonLead','enemyMoonLead']]){
      if(a in s||b in s)[s[a],s[b]]=[s[b],s[a]];
    }
    for(const k of ['control','first','windSide'])if(k in s)s[k]=1-s[k];
    for(const k of ['lp','lpHit','recycled','support','grave','set'])s[k].reverse();
    for(const u of [...s.units,...s.closed])u.side=1-u.side;
    if(s.result)s.result=s.result==='win'?'loss':'win';
    return s;
  }
  function prepare(s,op){
    check(!s.queue&&!s.result&&!s.control&&Array.isArray(op)&&op.length===2&&typeof op[1]==='string');
    const [key,value]=op,[id,num]=value.split(',');
    switch(key){
      case 'raise':return G.invest(s,id);
      case 'fund':{
        check(s.deck.includes(id));
        const q=G.quote(s,id);
        return q.fee>0&&s.sp>=q.fee&&q.gaps.every(([k,n])=>G.invest(s,k,n));
      }
      case 'revive':case 'release':
        check(s.closed.some(u=>!u.side&&u.uid===+id));
        return G[key](s,+id);
      case 'summon':return G.deploy(s,id,+num);
      case 'cast':return G.setSpell(s,id,num?+num:undefined);
      default:return false;
    }
  }
  const exchange=t=>t.replace(/[我敵]/g,k=>k==='我'?'敵':'我');
  function turn(base,msg){
    check(!base.result&&base.seq===msg.seq&&Number.isInteger(msg.seed)&&Array.isArray(msg.ops)&&msg.ops.length<=30);
    const remote=base.control,s=structuredClone(base);
    if(remote)flip(s);
    for(const op of msg.ops)check(prepare(s,op));
    s.notes=[];
    const c=msg.choice;
    check(s.queue?c&&Number.isInteger(c.uid)&&['move','hold','standby','direct','skill','attack'].includes(c.type)
      &&(c.target==null||Number.isInteger(c.target))&&(!('cell' in c)||Number.isInteger(c.cell)):c===null);
    let seed=msg.seed>>>0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const plan=s.result?{state:s,events:[]}:G.advance(s,c,random);
    check(plan);
    plan.state.seq++;
    if(remote){
      flip(plan.state);
      for(const ev of plan.events){
        flip(ev.snapshot);
        if(ev.shown)ev.shown.reverse();
        if(ev.direct)ev.defender=1-ev.defender;
        ev.label=exchange(ev.label);ev.log=exchange(ev.log);
      }
    }
    return plan;
  }
  // Both browsers discover spent LP slots in the same order. Replay from the
  // original seed after each disclosure so no partial effects can be applied twice.
  async function privateTurn(base,msg,send,receive){
    const masked={...base,support:[Array(5).fill(null),Array(5).fill(null)]};
    for(let i=0;i<=10;i++){
      try{
        const plan=turn(masked,msg);
        plan.state.support=structuredClone(base.support);
        for(const ev of plan.events){
          ev.snapshot.support=plan.state.support;
          if(ev.lp&&ev.label.startsWith('敵方 LP −1・支援')){
            ev.label=ev.log='敵方 LP −1';
          }
        }
        return plan;
      }catch(err){
        if(!Number.isInteger(err.slot))throw err;
        const {slot}=err,side=err.owner^base.control;
        check(masked.support[side][slot]===null);
        if(side){
          const data=await receive();
          check(data&&data.type==='effect'&&data.seq===base.seq&&data.slot===slot);
          const key=Object.keys(G.supports).find(k=>G.supports[k][3]===data.kind&&G.supports[k][4]===data.amount);
          check(key);
          masked.support[side][slot]=key;
        }else{
          const key=base.support[0][slot],[,,,kind,amount]=G.supports[key];
          masked.support[side][slot]=key;
          send({type:'effect',seq:base.seq,slot,kind,amount});
        }
      }
    }
    throw Error('支援結算失敗');
  }
  const api={create,turn,privateTurn};
  if(typeof module!=='undefined')module.exports=api;
  else root.Duel=api;
})(globalThis);
