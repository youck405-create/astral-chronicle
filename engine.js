(function (root) {
  "use strict";
  const factions={
    holy:['神聖王國','光','前排重甲守城，後排補給。城門衛士與星月帝國並肩作戰時，能把盾牆延伸至盟軍。'],
    moon:['星月帝國','暗','星月升起時，己方暗系攻擊 +6、AG +1。主牌有銀夜公女或噬月狼衛，首回合自動升起星月，效果不疊加。其後每逢第 3、6、9… 回合自然升起。'],
    beast:['烈陽部落','火','火影響力高於自身等級時升一階，每次擊倒敵人也升一階。每階攻擊 +4，最多兩階。'],
    crystal:['颯瀾商會','水','跨陣營護航可取得 SP。施放魔法時水系攻擊 +3，連續回合施法時改為 +6，當回合有效。']
  };
  const cards={};
  function card(id,name,faction,cost,hp,atk,speed,range,armor,skill,text){
    cards[id]={id,name,faction,cost,hp,atk,speed,range,armor,skill,text,art:Object.keys(cards).length};
  }
  // Deck identifiers remain stable across art and story revisions.
  card('sprite','赤羽斥候','beast',2,22,8,8,2,0,'掠空','登場回合攻擊 +5。');
  card('knight','城門衛士','holy',3,38,10,5,1,0,'共守城門','自身防禦 +3。同排其他星月帝國同伴防禦 +2，衛士效果不疊加。');
  card('mage','風帆精靈','crystal',3,25,14,7,3,0,'風刃','對射程內其餘敵人各造成 4 點傷害。');
  card('cleric','晨曦祭司','holy',2,25,5,4,3,1,'晨光','攻擊前為損失生命最多的同伴回復 9 點，可治療自己。');
  card('archer','夜羽弓手','moon',2,19,9,7,3,0,'狙擊','普攻命中中、後排時傷害 +5。星月升起時也能狙擊前排。');
  card('lancer','緋龍槍姬','beast',3,32,12,6,2,0,'龍焰','目標生命剩一半以下時傷害 +10。');
  card('slime','迷途史萊姆',null,0,30,6,4,1,0,'凝膠撞擊','隨機攻擊射程內一名對手。');
  card('imp','荒原小妖',null,0,24,7,7,2,0,'突刺','可隔著一排同伴攻擊。');
  card('bat','星蝕蝙蝠',null,0,21,8,9,4,0,'夜襲','命中後排時攻擊 +3。');
  card('wolf','裂爪獸',null,0,32,9,5,1,0,'狂爪','自身生命剩一半以下時傷害 +5。');
  card('golem','幽光魔像',null,0,42,7,3,1,2,'岩甲','常駐防禦 2，每次受到攻擊減傷 2。');
  card('king','蝕日魔王',null,0,125,13,5,3,0,'日蝕','每 3 回合無視射程攻擊全體。生命剩一半以下時傷害 +4。');
  card('marshal','王盾軍團長','holy',3,43,8,3,1,3,'鐵壁','同排其他同伴防禦 +2，效果不重疊。');
  card('oracle','王城司令','holy',2,27,6,5,3,1,'聖光供給','偶數回合普攻時回復 1 SP。');
  card('witch','月冕女巫','moon',3,24,12,6,3,0,'亡魂契約','我方墓地每有 1 張牌，攻擊 +3，最多 +12。');
  card('reaper','冥夜劍士','moon',2,22,12,5,1,0,'冥夜斬','離開戰場時對生命最低的敵人造成 12 點穿透傷害，敵方失去 2 SP。星月升起時改為 16 點傷害。');
  card('spy','媚魔密探','moon',2,18,10,8,2,0,'封影','登場回合普攻命中時，目標本回合停動，敵方失去 2 SP。星月升起時我方再獲得 1 SP。');
  card('lion','赤鬃獅王','beast',3,35,14,5,1,1,'捨身破陣','普攻敵方前排時傷害 +9，命中後自身失去 3 HP，最低保留 1 HP。');
  card('fang','戰狼勇士','beast',2,24,10,7,1,0,'血戰','自身生命剩一半以下時攻擊 +8。');
  card('tide','珠灣領航','crystal',3,24,11,8,4,0,'潮汐推移','登場回合命中後，將目標推至同列後一個空格。蝕日魔王免疫。');
  card('sage','地精帳房','crystal',2,23,9,8,4,0,'兩地結算','連續回合施放魔法卡時，額外攻擊 +6。我方每多一種水以外的陣營，攻擊再 +2，最多 +6。');
  card('frost','雪女綾商','crystal',2,27,10,9,3,2,'凝霜','命中的目標下回合 AG −3。');
  card('owl','時輪機鴞','free',1,14,5,8,3,0,'精密校準','我方有其他角色時攻擊 +2。');
  card('mech','鋼鐵衛兵','free',2,29,7,4,1,0,'合金裝甲','自身防禦 +2。');
  card('gun','魔導龍砲','free',3,22,15,3,4,0,'遠程砲擊','自身攻擊 +5。');
  card('whale','異界星鯨','free',4,42,13,5,3,1,'星海共鳴','攻擊增加四方影響力總和，最多 +6。');
  card('twilight','日月聖騎','dual',3,36,12,5,1,2,'雙旗誓約','星月升起時防禦 +3。若另有神聖王國、星月帝國各一名單色同伴在場，自身攻擊 +5。');
  card('phoenix','焰翼騎士','dual',3,33,13,6,2,1,'鳳炎','每次升階使防禦 +1。');
  card('aurora','金穗船醫','dual',3,27,10,8,3,1,'互市庇護','同排其他同伴防禦 +2，不重疊。');
  card('fiend','冥火戰獸','dual',4,36,16,6,1,1,'噬魂','我方墓地每張牌使攻擊 +2，星月升起時多計 1 張，最多 +8。');
  card('veil','夜潮歌姬','dual',3,25,13,8,4,0,'夜潮','星月升起時命中後排額外傷害 +8。');
  card('wyrm','霜焰龍使','dual',4,32,15,8,3,1,'冰焰連攜','每次施放魔法卡，本回合額外攻擊 +2。');
  card('titan','日輪聖王','holy',5,61,21,4,3,3,'王旗','光系全員攻擊 +4，不疊加。');
  card('judge','王庭裁決官','holy',3,27,10,7,3,1,'因果律','敵軍全體攻擊 −4、AG −1，不疊加。');
  card('duchess','銀夜公女','moon',3,23,9,7,3,0,'夜廷','暗系全員攻擊 +3、AG +1，不疊加。');
  card('lycan','噬月狼衛','moon',2,29,9,5,1,1,'月化','星月升起時額外攻擊 +9、防禦 +3、AG +2。');
  card('doll','星祈魔偶','moon',3,22,9,7,3,0,'共鳴迴路','星祈魔偶與複製體攻擊 +4，不疊加。');
  card('chief','赤旗戰酋','beast',3,38,10,5,1,1,'戰旗','火系全員攻擊 +3，不疊加。');
  card('raider','混血獵首','beast',3,23,8,8,2,0,'疾行','火系全員 AG +1，不疊加。');
  card('cap','角岩巨衛','beast',3,57,3,3,1,1,'厚土','攻擊增加目前 HP 的四分之一，無條件捨去。');
  card('cavalier','矮人護商','crystal',3,26,14,8,2,0,'護商陣','水系全員 AG +1，依在場水系人數 1／2／3 以上，攻擊 +3／5／7。不疊加。');
  card('admiral','古木船長','crystal',4,35,14,7,4,0,'逆風','敵軍全體 AG −2，不疊加。');
  const magic={};
  function spell(id,name,faction,cost,text,aim='all'){
    magic[id]=cards[id]={id,name,faction,cost,text,aim,skill:'魔法',spell:true,
      art:42+Object.keys(magic).length,colors:[faction],need:{[faction]:cost}};
  }
  spell('dawn','晨曦禱歌','holy',1,'我方全體回復 10 HP，獲得 3 SP。');
  spell('verdict','天秤裁決','holy',4,'指定一名敵方單位直接送墓，可指定英雄。各篇終章首領「蝕日魔王」免疫。','foe');
  spell('night','永夜帷幕','moon',2,'下回合開牌時，己方「星月升起」持續 3 回合，含開牌回合。暗系攻擊 +6、AG +1。');
  spell('rebirth','靈芯重啟','moon',2,'選擇墓地一名可復活單位，於原位滿血復活。需空位，不觸發登場被動。星月升起時成功復活暗系單位，回復 1 SP。','grave');
  spell('meteor','隕火','beast',2,'指定一名敵人，造成 24 點穿透傷害。','foe');
  spell('blaze','烈刃戰歌','beast',2,'本回合全軍攻擊 +8，場上火系單位永久升一階，最多兩階。');
  spell('return','潮汐回溯','crystal',2,'將一名敵人送回敵方牌庫底，觸發離場被動。蝕日魔王免疫。','foe');
  spell('stop','零度時停','crystal',3,'場上敵軍本回合與下回合停止行動，蝕日魔王僅停本回合。');
  spell('break','星晶分解','crystal',2,'將一名 HP ≤ 20 的敵人直接送墓，回復 1 SP。蝕日魔王免疫。','foe');
  spell('wind','流風','crystal',1,'本回合我軍 AG +3、敵軍 AG −3。');
  card('pact','守誓魔王','moon',4,39,14,4,2,2,'同袍契約','我方星月人防禦 +2。離開前排即失效。');
  card('lantern','燈路妖精','crystal',2,18,6,7,3,0,'互市燈塔','我方有光、暗或火系同伴時，水系同伴 AG +1，含自身，不疊加。');
  // Keep the eight legacy loadout keys so an existing LP row still resolves in order.
  const supports={};
  const supportText={
    supply:n=>'回復 '+n+' SP。',bastion:n=>'我方全體永久防禦 +'+n+'。',
    pulse:n=>'我方全體回復 '+n+' HP。',flame:n=>'我方全體永久攻擊 +'+n+'。',
    drain:n=>'敵方失去 '+n+' SP。',slow:n=>'敵方全體永久 AG −'+n+'。',
    rush:n=>'我方全體永久 AG +'+n+'。',shock:n=>'對敵方全體造成 '+n+' 點穿透傷害。',
    shelter:n=>'我方全體回復 '+n+' HP，永久防禦 +1。',
    signal:n=>'回復 1 SP，我方全體永久攻擊 +'+n+'。',
    strike:n=>'對生命最低的一名敵人造成 '+n+' 點穿透傷害。',
    rescue:n=>'為損失生命最多的一名同伴回復 '+n+' HP。',
    rally:n=>'我方全體永久 AG +1、攻擊 +'+n+'。'
  };
  for(const [id,name,kind,n,key=id] of [
    ['pact','夜盟','shelter',6],['lantern','開市','signal',2],
    ['oracle','星泉','supply',3,'supply'],['marshal','神佑','bastion',2,'bastion'],
    ['cleric','續命','pulse',14,'pulse'],['chief','怒焰','flame',5,'flame'],
    ['witch','蝕月','drain',2,'drain'],['frost','霜縛','slow',3,'slow'],
    ['raider','疾風','rush',2,'rush'],['gun','星墜','shock',7,'shock'],
    ['titan','日冕','shelter',8],['judge','衡光','strike',16],['knight','月壁','shelter',7],
    ['duchess','血月','strike',17],['lycan','狼嘯','rally',3],['doll','縫合','rescue',26],
    ['archer','夜箭','strike',15],['spy','暗襲','drain',2],['reaper','殘影','shock',6],
    ['sprite','火花','signal',3],['fang','戰吼','rally',3],['lion','獅威','flame',5],
    ['cap','菌傘','pulse',13],['lancer','炎槍','strike',17],
    ['admiral','潮令','signal',3],['cavalier','晶盾','bastion',2],['mage','風暴','shock',7],
    ['tide','海湧','rush',2],['sage','靈泉','supply',3],
    ['twilight','暮光','shelter',8],['phoenix','涅火','rescue',28],['aurora','極光','pulse',14],
    ['fiend','獄火','shock',7],['veil','寒夜','slow',3],['wyrm','霜炎','rally',3],
    ['owl','時輪','rush',2],['mech','鋼盾','bastion',2],['whale','星海','supply',3]
  ]){
    cards[id].support=key;
    supports[key]=[name,supportText[kind](n),id,kind,n];
  }
  const world=typeof module==='undefined'?root.AstralWorld:require('./world.js');
  for(const c of Object.values(cards)){
    const [race,lore]=world.people[c.id]||[];
    c.race=race;c.lore=lore;
    c.art=world.artId(c.id);
  }
  const presets=[];
  function preset(name,desc,list,support='supply bastion pulse flame shock'){
    const core=list.split(' ');
    presets.push({name,desc,deck:Array.from({length:15},(_,i)=>core[i%core.length]),support:support.split(' ')});
  }
  preset('曙光軍團','司令先補 SP，軍團長守前線，聖王強化光系。','oracle marshal cleric dawn knight titan aurora');
  preset('雙旗守軍','城門衛士護住同排的狼衛，兩國同時在場時，日月聖騎獲得強化。','knight lycan twilight oracle cleric verdict witch','supply slow drain bastion flame');
  preset('銀月近衛','銀夜公女開局引月，夜羽弓手可狙擊全排，女巫接續星月。','duchess witch archer spy reaper twilight','rush supply flame drain shock');
  preset('蝕月狼群','噬月狼衛開局引月，前排觸發月化。用永夜帷幕或鎖月延續星月。','lycan night witch spy fiend reaper','supply rush drain flame shock');
  preset('魔偶工坊','狼衛開局引月。星祈魔偶召喚強化複製體，靈芯重啟復活暗系可回復 SP。','doll rebirth reaper witch mech archer lycan','supply pulse bastion rush flame');
  preset('紅月夜宴','公女與狼衛引月不疊加，守誓魔王替同伴療傷。','duchess night spy lycan pact witch archer','flame rush supply pulse shock');
  preset('赤旗戰團','靠火影響力、戰歌與戰酋的主動技升階。','chief lion lancer blaze meteor phoenix','rush flame supply slow shock');
  preset('烈翼急襲','混血獵首一次帶兩名斥候，戰歌帶動全軍快攻。','raider sprite fang blaze meteor chief','flame rush pulse supply shock');
  preset('角岩隘口','巨衛的 HP 越高，傷害越高。配合祭司治療。','cap fang cleric dawn blaze meteor','bastion pulse supply flame rush');
  preset('海市護航','矮人護商以零費指定攻擊集火，流風搶先手。','cavalier frost mage stop sage aurora wind','shock slow flame supply rush');
  preset('颯瀾商路','船長拖慢追兵，妖精與船醫異地通商，帳房結算運費。','lantern admiral tide sage return aurora frost break','slow supply drain rush shock');
  preset('凝時法陣','群體時停爭取兩回合，蓄力部署船長與霜焰龍使。','sage stop mage admiral wyrm wind','supply slow rush bastion flame');
  preset('異界旅團','無陣營英雄支援混色隊伍。同名英雄可帶 3 張，在場限一。無陣營英雄只能重召。','mech owl gun whale twilight phoenix veil fiend aurora wyrm','supply flame rush bastion pulse');
  const validDeck=d=>Array.isArray(d)&&d.length===15&&d.every(id=>Object.hasOwn(cards,id)&&cards[id].cost&&d.filter(x=>x===id).length<=3)&&d.some(id=>!cards[id].spell);
  const validSupport=d=>Array.isArray(d)&&d.length===5&&new Set(d).size===5&&d.every(id=>Object.hasOwn(supports,id));
  const colors=Object.keys(factions);
  const groups={...factions,
    free:['無陣營','無','全為英雄，只付 SP。同名英雄在場限一，死亡直接入墓，不可復活，可用另一張同名牌重召。'],
    dual:['混色卡','雙','兩個陣營都須達標，並同時享有兩種屬性的效果。']};
  const requirements={
    owl:{},mech:{},gun:{},whale:{},
    twilight:{holy:2,moon:1},phoenix:{holy:1,beast:2},aurora:{holy:2,crystal:1},
    fiend:{moon:2,beast:2},veil:{moon:1,crystal:2},wyrm:{beast:2,crystal:2}
  };
  const openings={
    pact:['眾願同星','我方每名星月帝國單位回復 2 HP。星月升起時改為 4 HP。'],
    sunrise:['曙光壁壘','本回合自身防禦 +2，其他前排同伴防禦 +1，不疊加。'],
    lunar:['月之契約','本回合自身攻擊 +3。星月升起時另獲得 1 SP。'],
    banner:['赤旗號令','本回合我方火系全體攻擊 +2，不疊加。'],
    current:['潮路領航','本回合我方水系 AG +1。剛翻開己方魔法時改為 +2，不疊加。'],
    rush:['先鋒','本回合自身 AG +2。'],
    moonRush:['月下先鋒','本回合自身 AG +2。開場時若星月升起，額外 AG +4，合計 +6。'],
    guard:['守陣','本回合自身防禦 +2。'],
    rally:['鼓舞','本回合自身攻擊 +3。'],
    repair:['修復','為其他同伴各回復 4 HP。']
  };
  const entries={
    trade:['通行稅','我方已有光、暗或火系同伴時，回復 1 SP。'],
    brood:['荒原突襲','最多特殊召喚兩名 12 HP 赤羽斥候衍生物，不觸發登場被動。'],
    clone:['鏡像','有空位時召喚一名 11 HP 魔偶複製體，星月升起時改為 16 HP。'],
    guard:['守陣','登場回合自身防禦 +2。'],
    rally:['鼓舞','登場回合自身攻擊 +3。'],
    rush:['先鋒','登場回合自身 AG +2。'],
    repair:['修復','為其他同伴各回復 4 HP。'],
    drain:['截流','扣除敵方 1 SP。']
  };
  const reactions={
    heal:['再生','回復自身 3 HP。'],
    riposte:['反擊','對攻擊者造成 4 點穿透傷害。'],
    slow:['冰縛','攻擊者下回合 AG −3。'],
    drain:['蝕能','扣除敵方 1 SP。'],
    flow:['回流','回復 1 SP。'],
    charge:['蓄能','下回合自身攻擊 +5。']
  };
  const actions={
    aim:['指定攻擊',0,'指定射程內一名敵人攻擊，計算防禦。'],
    promote:['軍令',1,'在場火系單位各永久升一階，上限兩階。'],
    lock:['鎖月',1,'我方場上星月帝國單位（含混色）各回復 3 HP，AG +1 至下回合結束。己方星月延長 2 回合，未升起時立即升起 2 回合。'],
    feast:['血宴',1,'特殊召喚至多兩名冥夜劍士衍生物，犧牲 1 LP 並觸發支援。衍生物下回合開始行動。'],
    smash:['破甲斬',1,'對射程內指定敵人造成攻擊 +8 的穿透傷害。'],
    mend:['聖療',1,'全體同伴各回復 12 HP。'],
    volley:['星隕',2,'攻擊射程內所有敵人，傷害為攻擊 +4，計算防禦。'],
    bind:['封鎖',2,'對射程內指定敵人造成攻擊等值的穿透傷害，封鎖其本回合尚未執行的行動。'],
    burst:['超載',2,'對射程內指定敵人造成兩倍攻擊傷害，計算防禦。'],
    focus:['補給',1,'行動時回復 3 SP。']
  };
  // The first effect is a round opening for heroes and a one-time entry for other units.
  const formations=[
    'pact knight lancer marshal lion fang mech twilight phoenix fiend titan lycan chief cap cavalier',
    'mage witch aurora wyrm doll raider whale',
    'lantern cleric archer oracle sage frost owl gun veil judge duchess admiral'
  ];
  formations.forEach((ids,i)=>{
    for(const id of ids.split(' '))cards[id].position={axis:'row',index:i};
  });
  const timing={
    pact:[null,'charge','mend'],lantern:['trade',null,null],
    titan:['guard','riposte','volley'],judge:['drain','heal','bind'],
    duchess:['drain','charge','feast'],lycan:['rush','riposte','burst'],doll:['clone',null,null],
    chief:['guard','charge','promote'],raider:['brood',null,'smash'],cap:[null,'heal','mend'],
    cavalier:[null,'slow','aim'],admiral:['drain','charge','volley'],
    sprite:['rush',null,null], knight:['guard','riposte',null],
    mage:['rush','slow','volley'], cleric:[null,'heal','mend'],
    archer:[null,'charge','smash'], lancer:[null,null,'burst'],
    marshal:['guard',null,null], oracle:['repair','heal','focus'],
    witch:[null,'drain','lock'], reaper:[null,null,null],
    spy:['rush','drain',null], lion:['guard','riposte','burst'],
    fang:[null,'charge',null], tide:['rush','slow',null],
    sage:['rally','charge','focus'], frost:[null,null,'bind'],
    owl:['rush','charge','focus'], mech:['guard','riposte','smash'],
    gun:['rally','charge','volley'], whale:['repair','heal','mend'],
    twilight:['guard','drain','smash'], phoenix:['rally',null,'burst'],
    aurora:['repair','slow','mend'], fiend:[null,'riposte',null],
    veil:[null,'drain','bind'], wyrm:[null,'slow','volley']
  };
  const heroSkills={
    pact:'pact',titan:'sunrise',judge:'repair',duchess:'lunar',lycan:'moonRush',chief:'banner',lion:'rally',
    admiral:'current',sage:'repair',twilight:'guard',aurora:'repair',
    owl:'rush',mech:'guard',gun:'rally',whale:'repair'
  };
  const triggers={
    archer:['move','charge'],cavalier:['move','heal'],spy:['move','drain'],tide:['move','flow'],
    fang:['rest','charge'],cleric:['rest','heal'],cap:['rest','flow'],lycan:['rest','charge'],
    mage:['spell','flow'],sage:['spell','flow'],admiral:['spell','charge'],
    veil:['spell','drain'],witch:['spell','drain'],wyrm:['spell','charge']
  };
  const conditions={hurt:'受傷後存活',hit:'被攻擊受傷後存活',move:'主動移動後',rest:'休息後',spell:'任一方 SET 開牌後'};
  const specials={
    lycan:{invokeMoon:true},duchess:{invokeMoon:true},
    cleric:{rebirth:true},phoenix:{rebirth:true},
    archer:{rider:true},cavalier:{rider:true},
    titan:{recycle:1},fiend:{recycle:1}
  };
  for(const [id,skills] of Object.entries(timing)){
    const c=cards[id];
    c.need=requirements[id]||{[c.faction]:c.cost};
    c.colors=colors.filter(k=>c.need[k]);
    const [effect,react,active]=skills;
    if(react)[c.trigger,c.react]=triggers[id]||[['riposte','slow'].includes(react)?'hit':'hurt',react];
    if(active)c.active=active;
    c.hero=!!heroSkills[id];
    if(c.hero)c.open=heroSkills[id];
    else if(effect)c.entry=effect;
    if(specials[id])c.special=specials[id];
    if(id==='judge'||id==='gun')c.position={axis:'cell',index:id==='judge'?4:7};
    if(id==='raider'||id==='admiral')c.position={axis:'column',index:1};
    if(id==='veil')c.position={axis:'column',index:2};
  }
  const belongs=(u,k)=>cards[u.id].colors?.includes(k);
  const freshLevels=()=>Object.fromEntries(colors.map(k=>[k,0]));
  const total=s=>colors.reduce((n,k)=>n+s.levels[k],0);
  function quote(s,id){
    const c=cards[id];
    const gaps=colors.map(k=>[k,Math.max(0,(c.need[k]||0)-s.levels[k])]).filter(([,n])=>n);
    const fee=gaps.reduce((sum,[,n])=>sum+n,0);
    return {gaps,fee,cost:c.cost+fee,ready:!fee};
  }
  function invest(s,k,n=1){
    if(s.queue||s.result||!colors.includes(k)||!Number.isInteger(n)||n<1||n>s.sp||s.levels[k]+n>5)return false;
    s.sp-=n;s.levels[k]+=n;
    return true;
  }
  const {stages}=typeof module==='undefined'?root.Chronicle:require('./chronicle.js');
  const rows=['前排','中排','後排'];
  const cells=Array.from({length:9},(_,i)=>i);
  const row=cell=>Math.floor(cell/3);
  const info=u=>cards[u.id];
  // A heal capped by max HP still needs its recovery cue when the actual delta is zero.
  const isHealing=change=>change.delta>0||change.healing===true;
  const hpText=change=>change.delta===0&&isHealing(change)?'補 0':(change.delta>0?'+':'')+change.delta;
  const living=(s,side)=>s.units.filter(u=>u.side===side&&u.hp>0);
  const at=(s,side,cell)=>living(s,side).find(u=>u.cell===cell);
  const vacant=(s,side,cell)=>cells.includes(cell)&&!at(s,side,cell)&&!down(s,side,cell);
  // The natural cycle is shared. An invoked field lasts only on its owner's half.
  const moonLead=deck=>deck.find(id=>cards[id].special?.invokeMoon)||null;
  const moonTurns=(s,side=0)=>Math.max(Number(s.round%3===0),
    ((side?s.enemyNight:s.night)||0)-s.round+1);
  const moon=(s,side=0)=>moonTurns(s,side)>0;
  function invokeMoon(s,side,turns,source){
    const key=side?'enemyNight':'night';
    const until=s.round+turns-1;
    if(until<=(s[key]||0))return;
    s[key]=until;
    s[side?'enemyMoonSource':'moonSource']=source;
  }
  const eclipse=s=>s.round%3===0&&living(s,1).some(u=>u.id==='king');
  function spawn(s,id,side,cell){
    const u={id,side,cell,uid:s.next++,hp:cards[id].hp,born:s.round,rank:0};
    s.units.push(u);
    return u;
  }
  const pool=Object.keys(cards).filter(k=>cards[k].cost);
  const unitIds=pool.filter(k=>!cards[k].spell);
  const heroes=unitIds.filter(k=>cards[k].open);
  const inPosition=u=>{
    const p=info(u).position;
    return !!p&&u.hp>0&&!u.token&&p.index===(p.axis==='cell'?u.cell:p.axis==='column'?u.cell%3:row(u.cell));
  };
  const aura=(s,id,side=0)=>living(s,side).some(u=>u.id===id&&inPosition(u));
  const onEntry=(s,u)=>!u.token&&u.born===s.round&&!!info(u).entry;
  const timed=(s,u,key)=>info(u).open===key
    ? !u.token&&u.opened===s.round
    : info(u).entry===key&&onEntry(s,u);
  // Campaign monsters pay their level and build influence just like player units.
  const beasts={slime:['crystal',1],imp:['beast',2],bat:['moon',2],wolf:['beast',2],golem:['holy',3],king:['moon',5]};
  for(const [id,[k,n]] of Object.entries(beasts)){
    cards[id].level=n;cards[id].need={[k]:n};
  }
  function start(stage=0,deck=presets[0].deck,support=presets[0].support){
    if(!validDeck(deck)||!validSupport(support))throw Error('牌組需要 15 張主牌及 5 張支援');
    const lead=moonLead(deck);
    const chapter=stages[stage];
    return {stage,round:1,moonLead:lead,enemyMoonLead:null,enemyNight:0,recycled:[{},{}],lpHit:[0,0],sp:5,levels:freshLevels(),next:1,units:[],result:null,
      lp:[6,6],support:[support.slice(),chapter.guards.slice()],
      deck:deck.slice(),played:null,night:lead?1:0,fallen:[],chain:0,spellRound:0,
      enemySP:5,enemyLevels:freshLevels(),pending:chapter.pack.slice(),grave:[[],[]],
      notes:[],closed:[],set:[null,null],queue:null};
  }
  const occupied=(s,side)=>living(s,side).length+s.closed.filter(u=>u.side===side).length;
  const down=(s,side,cell)=>s.closed.find(u=>u.side===side&&u.cell===cell);
  const reviveCost=u=>info(u).special?.rebirth?0:1;
  function revival(s,u){
    const deck=u.side?s.pending:s.deck,sp=u.side?s.enemySP:s.sp;
    if(s.result||s.queue||!s.closed.includes(u)||u.round>=s.round)return '尚未到復活階段';
    if(info(u).faction==='free')return '無陣營英雄只能重召';
    if(heroConflict(s,u.id,u.side,u))return '同名英雄已在場';
    if(!deck.includes(u.id))return '牌庫沒有同名牌';
    if(sp<reviveCost(u))return '缺少 1 SP';
    return '';
  }
  function revive(s,uid){
    const u=s.closed.find(x=>x.uid===uid);
    if(!u||revival(s,u))return false;
    const deck=u.side?s.pending:s.deck;
    deck.splice(deck.indexOf(u.id),1);
    s[u.side?'enemySP':'sp']-=reviveCost(u);
    s.grave[u.side].push(u.id);
    s.closed.splice(s.closed.indexOf(u),1);
    const fresh=spawn(s,u.id,u.side,u.cell);
    fresh.born=0;
    return fresh;
  }
  function release(s,uid,emit=ev=>s.notes.push(ev.label)){
    const u=s.closed.find(x=>x.uid===uid);
    if(!u||s.result||s.queue||u.round>=s.round)return false;
    s.closed.splice(s.closed.indexOf(u),1);
    s.grave[u.side].push(u.id);
    if(!u.side||s.pvp)(u.side?s.enemyFallen:s.fallen).push({id:u.id,cell:u.cell,uid:u.uid});
    settle(s,emit,[[u.side,info(u).name+'退場',u]]);
    return true;
  }
  function computer(s,emit){
    for(const u of s.closed.slice()){
      if(s.result)return;
      if(!u.side||u.round>=s.round)continue;
      if(revive(s,u.uid))emit({label:'敵方復活・'+info(u).name,changes:[],sync:true});
      else release(s,u.uid,emit);
    }
    if(s.result||!s.pending.length)return;
    const id=s.pending[0],c=cards[id],level=c.cost||c.level;
    if(!c.spell&&occupied(s,1)>=9)return;
    if(heroConflict(s,id,1)){s.pending.push(s.pending.shift());return;}
    const k=Object.keys(c.need)[0];
    const n=Math.min(s.enemySP,Math.max(0,level-s.enemyLevels[k]));
    s.enemyLevels[k]+=n;s.enemySP-=n;
    if(s.enemySP<level)return;
    s.pending.shift();s.enemySP-=level;
    if(c.spell){
      s.set[1]={id};
      emit({label:'敵方設定魔法',changes:[],sync:true});
    }else{
      const places=c.range>1?[4,3,5,7,6,8,1,0,2]:[1,0,2,4,3,5,7,6,8];
      spawn(s,id,1,places.find(k=>vacant(s,1,k)));
      emit({label:'敵方召喚・'+c.name,changes:[],sync:true});
    }
  }
  function blocked(s,id){
    const c=cards[id];
    if(s.result)return '戰鬥已結束';
    if(s.queue)return '行動階段無法出牌';
    if(s.played)return '本回合已出牌';
    if(!s.deck.includes(id))return '牌庫已用完此牌';
    if(heroConflict(s,id,0))return '同名英雄已在場或待復活';
    if(!c.spell&&occupied(s,0)===9)return '九宮格已滿';
    if(c.spell&&c.aim!=='all'&&!spellTargets(s,id).length)return '沒有符合條件的目標';
    return '';
  }
  const canPlay=(s,id)=>!blocked(s,id)&&quote(s,id).ready&&s.sp>=cards[id].cost;
  function pay(s,id){
    s.sp-=cards[id].cost;
    s.deck.splice(s.deck.indexOf(id),1);
    s.played=id;
  }
  function heroConflict(s,id,side,except){
    if(!cards[id].hero)return false;
    return living(s,side).some(u=>u.id===id)||s.closed.some(u=>u!==except&&u.side===side&&u.id===id);
  }
  function escort(s,id,n){
    for(let i=0;i<n;i++){
      const cell=[1,0,2,4,3,5,7,6,8].find(k=>vacant(s,0,k));
      if(cell===undefined)break;
      const u=spawn(s,id,0,cell);
      u.token=true;
      if(id==='doll')u.hp=moon(s,0)?16:11;
      if(id==='sprite')u.hp=12;
    }
  }
  function summon(s,id,cell){
    if(!unitIds.includes(id)||!vacant(s,0,cell)||!canPlay(s,id))return false;
    pay(s,id);
    const u=spawn(s,id,0,cell);
    switch(info(u).entry){
      case 'drain':s.enemySP=Math.max(0,s.enemySP-1);break;
      case 'repair':repair(s,u);break;
      case 'trade':if(partners(s,u.side).size)s.sp++;break;
      case 'brood':escort(s,'sprite',2);break;
      case 'clone':escort(s,'doll',1);break;
    }
    return u;
  }
  function repair(s,u){
    const changes=[];
    for(const v of living(s,u.side)){
      if(v===u)continue;
      const delta=Math.min(info(v).hp-v.hp,4);
      if(delta>0){v.hp+=delta;changes.push({uid:v.uid,delta});}
    }
    return changes;
  }
  // SET damage and defeats resolve first. Rendering or restoring a save never retriggers this.
  // Shuffle ties, then sort a snapshot of AG. An opening cannot reorder its own phase.
  function speedOrder(s,units,random){
    const line=units.map(u=>({u,ag:speed(s,u)}));
    for(let i=line.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [line[i],line[j]]=[line[j],line[i]];
    }
    return line.sort((a,b)=>b.ag-a.ag);
  }
  function openRound(s,emit,random){
    const list=s.units.filter(u=>u.hp>0&&info(u).open&&!u.token&&u.opened!==s.round);
    const line=speedOrder(s,list,random);
    for(const [index,{u,ag}] of line.entries()){
      const c=info(u);
      u.opened=s.round;
      const changes=c.open==='repair'?repair(s,u):[];
      const allies=living(s,u.side);
      if(c.open==='pact'){
        const amount=moon(s,u.side)?4:2;
        for(const ally of allies){
          if(!belongs(ally,'moon'))continue;
          const delta=Math.min(amount,info(ally).hp-ally.hp);
          if(delta){ally.hp+=delta;changes.push({uid:ally.uid,delta});}
        }
      }else if(c.open==='moonRush'){
        // Snapshot the field after SET resolution. A mid-round lock does not replay the opening.
        u.moonRush=moon(s,u.side)?6:2;
      }else if(c.open==='sunrise'){
        for(const v of allies)if(v!==u&&row(v.cell)===0)v.dawnGuard=s.round;
      }else if(c.open==='lunar'&&moon(s,u.side))s[u.side?'enemySP':'sp']++;
      else if(c.open==='banner'){
        for(const v of allies)if(belongs(v,'beast'))v.banner=s.round;
      }else if(c.open==='current'){
        for(const v of allies)if(belongs(v,'crystal'))v.current=s.round;
      }
      emit({trigger:u.uid,opening:true,ag,index:index+1,total:line.length,
        label:c.name+'・開場 '+openings[c.open][0]+' ・ AG '+ag+(c.open==='moonRush'?' → '+speed(s,u):''),changes});
    }
  }
  const deploy=summon;
  function spellTargets(s,id,side=0){
    const c=magic[id];
    if(c.aim==='grave')return (side?s.enemyFallen:s.fallen).filter(v=>
      info(v).faction!=='free'&&!heroConflict(s,v.id,side)&&vacant(s,side,v.cell));
    if(c.aim==='all')return [true];
    return living(s,1-side).filter(v=>id==='meteor'||(v.id!=='king'&&(id!=='break'||v.hp<=20)));
  }
  function setSpell(s,id,target){
    if(!Object.hasOwn(magic,id)||!canPlay(s,id)||s.set[0])return false;
    if(magic[id].aim!=='all'&&!spellTargets(s,id).some(u=>u.uid===target))return false;
    pay(s,id);
    s.set[0]={id,target};
    return true;
  }
  // Both SETs read the same board. Commit HP changes together, then process deaths.
  function reveal(s,emit){
    if(!s.set.some(Boolean))return;
    const labels=[],delta=new Map(),remove=[],effects=[];
    function add(u,n){delta.set(u,(delta.get(u)||0)+n);}
    for(const [side,entry] of s.set.entries()){
      if(!entry)continue;
      const {id,target}=entry,c=cards[id],allies=living(s,side),foes=living(s,1-side);
      const v=side&&!s.pvp?foes.sort((a,b)=>a.hp-b.hp||a.cell-b.cell)[0]:spellTargets(s,id,side).find(u=>u.uid===target);
      const missed=c.aim!=='all'&&!v;
      labels.push((side?'敵・':'我・')+c.name+(missed?'（無目標）':''));
      s.grave[side].push(id);
      if(!side){s.chain=s.spellRound===s.round-1?s.chain+1:1;s.spellRound=s.round;}
      if(side&&s.pvp){s.enemyChain=s.enemySpellRound===s.round-1?s.enemyChain+1:1;s.enemySpellRound=s.round;}
      if(missed)continue;
      switch(id){
        case 'dawn':
          for(const u of allies)add(u,10);
          if(side)s.enemySP+=3;else s.sp+=3;break;
        case 'meteor':add(v,-24);break;
        case 'wind':s.wind=s.round;s.windSide=side;break;
        case 'blaze':
          if(side)s.enemyBlaze=s.round;
          else s.blaze=s.round;
          for(const u of allies)rankUp(u,[]);
          break;
        case 'verdict':case 'break':
          v.banish=true;add(v,-1000);if(id==='break')s[side?'enemySP':'sp']++;break;
        case 'night':invokeMoon(s,side,3,'night');break;
        case 'rebirth':
          effects.push(()=>{
            const fallen=side?s.enemyFallen:s.fallen;
            fallen.splice(fallen.indexOf(v),1);
            s.grave[side].splice(s.grave[side].indexOf(v.id),1);
            spawn(s,v.id,side,v.cell).born=0;
            if(moon(s,side)&&belongs(v,'moon'))s[side?'enemySP':'sp']++;
          });break;
        case 'return':remove.push(v);break;
        case 'stop':for(const u of foes)u.stop=s.round+(u.id==='king'?0:1);break;
      }
    }
    if(s.set.every(e=>e?.id==='wind'))s.wind=0;
    const shown=s.set.map(e=>e?.id||null);s.set=[null,null];
    for(const v of remove){s.units.splice(s.units.indexOf(v),1);(v.side?s.pending:s.deck).push(v.id);delta.delete(v);}
    for(const f of effects)f();
    const changes=[];
    for(const [v,n] of delta){
      const before=v.hp;v.hp=Math.max(0,Math.min(info(v).hp,before+n));
      changes.push({uid:v.uid,delta:v.hp-before,healing:n>0});
    }
    emit({label:'開牌　'+labels.join(' ／ '),changes,shown});
    hurtResponses(s,changes,emit);
    settle(s,emit,[],s.round-1,remove);
    if(!s.result)for(const u of s.units)respond(s,u,'spell',emit);
  }
  const fireRank=(s,u)=>Math.min(2,u.rank+Number((u.side?s.enemyLevels:s.levels).beast>=info(u).cost+1));
  const chain=(s,side)=>side?(s.enemySpellRound===s.round?s.enemyChain:0):(s.spellRound===s.round?s.chain:0);
  const partners=(s,side)=>new Set(living(s,side).flatMap(u=>info(u).colors||[]).filter(k=>k!=='crystal'));
  function speed(s,u){
    let ag=info(u).speed+(u.ag||0)+(s.wind===s.round?(u.side===s.windSide?3:-3):0);
    ag-=Number(aura(s,'judge',1-u.side))+2*Number(aura(s,'admiral',1-u.side));
    if(belongs(u,'moon'))ag+=Number(aura(s,'duchess',u.side))+(moon(s,u.side)?u.id==='lycan'&&inPosition(u)?3:1:0);
    if(timed(s,u,'moonRush'))ag+=u.moonRush??(moon(s,u.side)?6:2);
    if(u.lockAg)ag+=u.lockAg.filter(until=>until>=s.round).length;
    if(belongs(u,'crystal')&&aura(s,'cavalier',u.side))ag++;
    if(belongs(u,'crystal')&&aura(s,'lantern',u.side)&&partners(s,u.side).size)ag++;
    if(u.current===s.round)ag+=chain(s,u.side)?2:1;
    if(belongs(u,'beast')&&aura(s,'raider',u.side))ag++;
    return Math.max(1,ag+(timed(s,u,'rush')?2:0)-(u.frozen===s.round?3:0));
  }
  const undefended=(s,side)=>!living(s,side).length;
  const restHP=u=>Math.min(info(u).hp-u.hp,Math.ceil(info(u).hp/4));
  function standby(u){
    const delta=restHP(u);
    u.hp+=delta;
    return {actor:u.uid,rest:true,label:info(u).name+'・休息 '+(delta?'HP +'+delta:'生命已滿'),
      changes:delta?[{uid:u.uid,delta}]:[]};
  }
  function direct(s,u){
    const key=u.side?'enemySP':'sp';
    if(!undefended(s,1-u.side)||s[key]<1)return null;
    s[key]--;
    return {actor:u.uid,direct:true,defender:1-u.side,changes:[],
      label:info(u).name+'・直攻 '+(u.side?'我':'敵')+'方 LP ・ −1 SP'};
  }
  function movePreview(s,u,cell){
    if(s.result||s.queue?.[0]!==u.uid||!canChoose(s,u)||!vacant(s,u.side,cell))return null;
    return {...u,cell};
  }
  function command(s,u,choice,random){
    if(u.stun===s.round||u.stop>=s.round)return act(s,u,random);
    if(!choice){
      // Computer and full-round simulations. The UI's free auto-attack pauses before any paid action.
      if(undefended(s,1-u.side))return direct(s,u)||standby(u);
      return act(s,u,random);
    }
    switch(choice.type){
      case 'move':{
        if(!movePreview(s,u,choice.cell))return null;
        const from=u.cell;
        u.cell=choice.cell;
        const hint=!info(u).position||u.token?'':inPosition(u)?' ・ 站位符合':' ・ 被動未生效';
        return {actor:u.uid,from,changes:[],label:info(u).name+'・移動至第 '+(u.cell+1)+' 格'+hint};
      }
      case 'standby':return standby(u);
      case 'direct':return direct(s,u);
      case 'attack':return undefended(s,1-u.side)?null:act(s,u,random);
      case 'skill':return planSkill(s,u.uid,choice.target)?activate(s,u,random):null;
      default:return null;
    }
  }
  function attack(s,u){
    const c=info(u);
    let value=c.atk+(u.power||0)+((u.side?s.enemyBlaze:s.blaze)===s.round?8:0);
    if(aura(s,'judge',1-u.side))value-=4;
    if(belongs(u,'moon')&&aura(s,'duchess',u.side))value+=3;
    if(belongs(u,'holy')&&aura(s,'titan',u.side))value+=4;
    if(belongs(u,'beast')&&aura(s,'chief',u.side))value+=3;
    if(belongs(u,'crystal')&&aura(s,'cavalier',u.side)){
      const count=living(s,u.side).filter(v=>belongs(v,'crystal')).length;
      value+=3+2*Math.min(2,count-1);
    }
    if(u.id==='lycan'&&inPosition(u)&&moon(s,u.side))value+=9;
    if(u.id==='cap'&&inPosition(u))value+=Math.floor(u.hp/4);
    if(u.id==='doll'&&aura(s,'doll',u.side))value+=4;
    if(timed(s,u,'rally')||timed(s,u,'lunar'))value+=3;
    if(u.banner===s.round)value+=2;
    if(u.charged===s.round)value+=5;
    if(u.id==='owl'&&inPosition(u)&&living(s,u.side).length>1)value+=2;
    if(u.id==='gun'&&inPosition(u))value+=5;
    if(u.id==='whale'&&inPosition(u))value+=Math.min(6,colors.reduce((n,k)=>n+(u.side?s.enemyLevels:s.levels)[k],0));
    if(u.id==='fiend'&&inPosition(u))value+=Math.min(8,(s.grave[u.side].length+Number(moon(s,u.side)))*2);
    if(u.id==='wyrm'&&inPosition(u))value+=Number(!!chain(s,u.side))*2;
    if(belongs(u,'moon')&&moon(s,u.side))value+=6;
    if(belongs(u,'beast'))value+=fireRank(s,u)*4;
    if(belongs(u,'crystal'))value+=Math.min(2,chain(s,u.side))*3;
    if(u.id==='sage'&&inPosition(u))value+=2*partners(s,u.side).size+(chain(s,u.side)>=2?6:0);
    if(u.id==='twilight'&&inPosition(u)){
      const allies=living(s,u.side);
      if(['holy','moon'].every(k=>allies.some(v=>info(v).faction===k)))value+=5;
    }
    if(u.id==='witch'&&inPosition(u))value+=Math.min(4,s.grave[u.side].length)*3;
    if(u.id==='sprite'&&onEntry(s,u))value+=5;
    if(u.hp*2<=c.hp)value+=({wolf:5,king:4,fang:inPosition(u)?8:0}[u.id]||0);
    return value;
  }
  function defense(s,u){
    const shared=id=>living(s,u.side).some(v=>v!==u&&v.id===id&&inPosition(v)&&row(v.cell)===row(u.cell));
    let value=info(u).armor+(u.def||0)+(timed(s,u,'guard')||timed(s,u,'sunrise')?2:0)+Number(u.dawnGuard===s.round);
    if(belongs(u,'moon')&&shared('knight'))value+=2;
    if(info(u).race==='星月人'&&aura(s,'pact',u.side))value+=2;
    if(shared('marshal'))value+=2;
    if(shared('aurora'))value+=2;
    if(inPosition(u)){
      if(u.id==='knight')value+=3;
      if(u.id==='mech')value+=2;
      if((u.id==='twilight'||u.id==='lycan')&&moon(s,u.side))value+=3;
      if(u.id==='phoenix')value+=fireRank(s,u);
    }
    return value;
  }
  const order=s=>s.queue?s.queue.map(uid=>s.units.find(v=>v.uid===uid)).filter(Boolean):s.units.filter(u=>u.hp>0).sort((a,b)=>speed(s,b)-speed(s,a)||a.uid-b.uid);
  // Range is spent on occupied horizontal rows, including allies ahead of the attacker.
  function targets(s,u){
    const enemies=living(s,1-u.side);
    if(u.id==='king'&&eclipse(s))return enemies;
    const ranks=list=>[...new Set(list.map(x=>row(x.cell)))].sort((a,b)=>a-b);
    const inFront=ranks(living(s,u.side)).filter(r=>r<row(u.cell)).length;
    const reach=ranks(enemies).slice(0,Math.max(0,info(u).range-inFront));
    return enemies.filter(v=>reach.includes(row(v.cell)));
  }
  const targeted=key=>['smash','bind','burst','aim'].includes(key);
  const activeTargets=(s,u)=>targets(s,u);
  function planSkill(s,uid,target=0){
    const u=living(s,0).find(x=>x.uid===uid);
    if(!u||s.result||u.plan||!info(u).active)return false;
    const key=info(u).active, cost=actions[key][1];
    const available=activeTargets(s,u);
    if((key==='feast'&&(s.lp[0]<=1||occupied(s,0)>=9))||cost>s.sp||(targeted(key)&&!available.some(x=>x.uid===target))||
      (key==='volley'&&!available.length))return false;
    u.plan={target};s.sp-=cost;
    return true;
  }
  function refund(s,u){
    if(!u.plan)return false;
    s.sp+=actions[info(u).active][1];delete u.plan;
    return true;
  }
  function rankUp(u,tags){
    if(belongs(u,'beast')&&u.rank<2){u.rank++;tags.push('升階 '+u.rank);}
  }
  function activate(s,u,random){
    const key=info(u).active,[name]=actions[key],changes=[],tags=['主動',name];
    const pool=activeTargets(s,u);
    const victims=targeted(key)?pool.filter(x=>x.uid===u.plan.target):pool;
    if(((targeted(key)||key==='volley')&&!victims.length)||(key==='feast'&&(s.lp[0]<=1||occupied(s,0)>=9))){
      refund(s,u);
      return {...act(s,u,random),fallback:true};
    }
    delete u.plan;
    if(key==='promote'){
      for(const ally of living(s,0))rankUp(ally,[]);
    }else if(key==='lock'){
      const duration=moonTurns(s,u.side)+2;
      invokeMoon(s,u.side,duration,'lock');
      for(const v of living(s,u.side)){
        if(!belongs(v,'moon'))continue;
        v.lockAg=(v.lockAg||[]).filter(until=>until>=s.round);
        v.lockAg.push(s.round+1);
        const delta=Math.min(3,info(v).hp-v.hp);
        if(delta){v.hp+=delta;changes.push({uid:v.uid,delta});}
      }
      tags.push('暗系 AG +1','星月 +2 回合');
    }
    else if(key==='feast'){
      escort(s,'reaper',2);
      return {actor:u.uid,label:'銀夜公女・血宴',changes,sacrifice:true};
    }else if(key==='mend'){
      for(const v of living(s,0)){
        const delta=Math.min(info(v).hp-v.hp,12);
        if(delta){v.hp+=delta;changes.push({uid:v.uid,delta});}
      }
    }else if(key==='focus'){
      s.sp+=3;
    }else{
      const base=attack(s,u);
      for(const v of victims){
        const raw=key==='smash'?base+8:key==='bind'?base:(key==='burst'?base*2:key==='aim'?base:base+4)-defense(s,v);
        const hit=Math.max(0,Math.min(v.hp,raw));
        v.hp-=hit;changes.push({uid:v.uid,delta:-hit});
        if(!v.hp)rankUp(u,tags);
        else if(key==='bind')v.stun=s.round;
      }
    }
    return {actor:u.uid,label:info(u).name+'・'+tags.join(' '),changes};
  }
  function respond(s,v,condition,emit,source){
    if(!v||!v.hp||s.result||v.reacted===s.round||info(v).trigger!==condition)return;
    if(condition==='hit'&&!source?.hp)return;
    emit(react(s,v,source));
  }
  function hurtResponses(s,changes,emit){
    for(const {uid,delta} of changes)if(delta<0)respond(s,s.units.find(u=>u.uid===uid),'hurt',emit);
  }
  function react(s,v,source){
    const key=info(v).react, changes=[],tags=[reactions[key][0]];
    v.reacted=s.round;
    if(key==='flow')s[v.side?'enemySP':'sp']++;
    else if(key==='heal'){
      const delta=Math.min(3,info(v).hp-v.hp);
      v.hp+=delta;changes.push({uid:v.uid,delta,healing:true});
    }else if(key==='riposte'){
      const hit=Math.min(4,source.hp);
      source.hp-=hit;changes.push({uid:source.uid,delta:-hit});
      if(!source.hp)rankUp(v,tags);
    }else if(key==='slow')source.frozen=s.round+1;
    else if(key==='drain'){const k=v.side?'sp':'enemySP';s[k]=Math.max(0,s[k]-1);}
    else if(key==='charge')v.charged=s.round+1;
    return {trigger:v.uid,label:info(v).name+'・反應 '+tags.join(' '),changes};
  }
  function act(s,u,random){
    const c=info(u), changes=[], victims=targets(s,u), tags=[];
    const gain=amount=>{s.sp+=amount;};
    if(u.stun===s.round||u.stop>=s.round)return {actor:u.uid,label:c.name+'・停動',changes};
    if(victims.length&&!(u.id==='king'&&eclipse(s))){
      const chosen=victims.splice(Math.floor(random()*victims.length),1)[0];
      if(u.id!=='mage'||!inPosition(u))victims.length=0;
      victims.unshift(chosen);
    }
    if(u.id==='cleric'&&inPosition(u)){
      const missing=v=>info(v).hp-v.hp;
      const ally=living(s,0).sort((a,b)=>missing(b)-missing(a)||a.uid-b.uid)[0];
      if(missing(ally)){
        const delta=Math.min(missing(ally),9);
        ally.hp+=delta;changes.push({uid:ally.uid,delta});tags.push(c.skill);
      }
    }
    if(u.id==='oracle'&&inPosition(u)&&s.round%2===0){gain(1);tags.push('聖光供給');}
    if(!victims.length)tags.push('射程不足');
    if(u.id==='king'&&u.hp*2<=c.hp)tags.push('暴怒');
    if((u.id==='sprite'&&onEntry(s,u))||(u.id==='mage'&&victims.length>1)||
       (u.id==='king'&&eclipse(s))||(u.id==='witch'&&inPosition(u)&&s.grave[0].length)||
       (u.id==='sage'&&inPosition(u)&&chain(s)>=2)||((u.id==='wolf'||(u.id==='fang'&&inPosition(u)))&&u.hp*2<=c.hp))tags.push(c.skill);
    let shifted=false;
    for(const [i,v] of victims.entries()){
      let damage=i&&u.id==='mage'?4:attack(s,u);
      if(row(v.cell)===2&&u.id==='bat')damage+=3;
      if(row(v.cell)===2&&u.id==='veil'&&inPosition(u)&&moon(s,u.side))damage+=8;
      if(u.id==='lancer'&&inPosition(u)&&v.hp*2<=info(v).hp){damage+=10;tags.push(c.skill);}
      if(u.id==='archer'&&inPosition(u)&&(row(v.cell)>0||moon(s,u.side))){damage+=5;tags.push(c.skill);}
      const reckless=u.id==='lion'&&inPosition(u)&&!row(v.cell);
      if(reckless){damage+=9;tags.push(c.skill);}
      const hit=Math.min(v.hp,Math.max(0,damage-defense(s,v)));
      v.hp-=hit;
      changes.push({uid:v.uid,delta:-hit});
      if(reckless&&hit&&u.hp>1){
        const loss=Math.min(3,u.hp-1);
        u.hp-=loss;changes.push({uid:u.uid,delta:-loss});
      }
      if(u.id==='spy'&&onEntry(s,u)&&hit){
        v.stun=s.round;
        const pool=u.side?'sp':'enemySP';
        s[pool]=Math.max(0,s[pool]-2);tags.push('封影');
        if(moon(s,u.side)){s[u.side?'enemySP':'sp']++;tags.push('星月 +1 SP');}
      }
      if(!v.hp)rankUp(u,tags);
      if(v.hp&&u.id==='frost'&&inPosition(u)&&hit){v.frozen=s.round+1;tags.push(c.skill);}
      if(v.hp&&u.id==='tide'&&onEntry(s,u)&&hit&&v.id!=='king'&&vacant(s,1,v.cell+3)){
        v.cell+=3;shifted=true;tags.push(c.skill);
      }
    }
    return {actor:u.uid,label:c.name+'・'+(tags.join('／')||'攻擊'),changes,shifted};
  }
  // A single allowance per player. Old saves may already have spent it under any name.
  const recoveryUsed=(s,side)=>Object.values(s.recycled?.[side]||{}).some(n=>n>0);
  function recycle(s,u,emit){
    if(!u||!info(u).special?.recycle||u.token||recoveryUsed(s,u.side))return;
    const {side,id}=u,deck=side?s.pending:s.deck,grave=s.grave[side],fallen=side?s.enemyFallen:s.fallen;
    s.recycled??=[{},{}];
    const idx=grave.lastIndexOf(id);
    if(deck.includes(id)||idx<0)return;
    grave.splice(idx,1);
    const retired=fallen?.findIndex(v=>v.uid===u.uid);
    if(retired>=0)fallen.splice(retired,1);
    deck.push(id);s.recycled[side][id]=1;
    emit({label:info(u).name+'・復甦 ・ 回到牌庫',changes:[]});
  }
  function settle(s,emit,losses=[],closedRound=s.round,returned=[]){
    function collect(){
      const dead=s.units.filter(u=>!u.hp);
      s.units=s.units.filter(u=>u.hp>0);
      for(const u of [...dead,...returned.splice(0)]){
        if(u.token)continue;
        // A returned unit leaves play but neither closes nor costs LP.
        if(!u.hp&&(u.banish||info(u).faction==='free')){
          s.grave[u.side].push(u.id);
          losses.push([u.side,info(u).name+'入墓',u]);
        }else if(!u.hp){
          s.closed.push({uid:u.uid,id:u.id,cell:u.cell,side:u.side,round:closedRound});
        }
        if(u.id==='reaper'){
          const v=living(s,1-u.side).sort((a,b)=>a.hp-b.hp)[0],changes=[];
          const key=u.side?'sp':'enemySP';
          s[key]=Math.max(0,s[key]-2);
          if(v){const hit=Math.min(moon(s,u.side)?16:12,v.hp);v.hp-=hit;changes.push({uid:v.uid,delta:-hit});}
          emit({label:'冥夜劍士・離場 冥夜斬',changes});
          hurtResponses(s,changes,emit);
        }
      }
    }
    do{collect();}while(s.units.some(u=>!u.hp));
    while(losses.length&&!s.result){
      const [side,why,departed]=losses.shift(),i=6-s.lp[side], own=living(s,side),foes=living(s,1-side);
      s.lp[side]--;s.lpHit[side]=s.round;
      const key=s.support[side][i],changes=[];
      let label=(side?'敵':'我')+'方 LP −1・';
      if(s.pvp&&i<5&&key==null){
        // Pause deterministic replay until this LP effect becomes public.
        throw Object.assign(Error('等待支援結算'),{slot:i,owner:side});
      }
      if(!key){
        s.result=side?'win':'loss';
        emit({label:label+why,changes,lp:true});break;
      }
      label+='支援 '+(i+1)+' '+supports[key][0];
      const [,description,,effect,n]=supports[key];
      switch(effect){
        case 'supply':s[side?'enemySP':'sp']+=n;break;
        case 'drain':{
          const sp=side?'sp':'enemySP';s[sp]=Math.max(0,s[sp]-n);break;
        }
        case 'bastion':for(const u of own)u.def=(u.def||0)+n;break;
        case 'signal':case 'rally':case 'flame':
          if(effect==='signal')s[side?'enemySP':'sp']++;
          for(const u of own){
            u.power=(u.power||0)+n;
            if(effect==='rally')u.ag=(u.ag||0)+1;
          }break;
        case 'rush':for(const u of own)u.ag=(u.ag||0)+n;break;
        case 'slow':for(const u of foes)u.ag=(u.ag||0)-n;break;
        case 'rescue':case 'strike':case 'shelter':case 'pulse':case 'shock':{
          const harm=effect==='shock'||effect==='strike',missing=u=>info(u).hp-u.hp;
          let targets=harm?foes:own;
          if(effect==='rescue')targets=own.sort((a,b)=>missing(b)-missing(a)||a.uid-b.uid).slice(0,1);
          if(effect==='strike')targets=foes.sort((a,b)=>a.hp-b.hp||a.uid-b.uid).slice(0,1);
          for(const u of targets){
            if(effect==='shelter')u.def=(u.def||0)+1;
            const delta=harm?-Math.min(n,u.hp):Math.min(n,missing(u));
            u.hp+=delta;if(delta)changes.push({uid:u.uid,delta});
          }break;
        }
      }
      emit({label:side&&!s.pvp?'敵方 LP −1':label+' ・ '+description,changes,lp:true});
      recycle(s,departed,emit);
      hurtResponses(s,changes,emit);
      do{collect();}while(s.units.some(u=>!u.hp));
    }
  }
  const canChoose=(s,u)=>!u.side&&u.hp>0&&u.stun!==s.round&&!(u.stop>=s.round);
  const remaining=s=>s.queue?order(s).filter(u=>canChoose(s,u)):[];
  function advance(state,choice=null,random=Math.random,auto=false){
    if(state.result)return null;
    const s=structuredClone(state),events=[];
    function emit(event){
      const details=event.changes.map(change=>{
        const u=s.units.find(x=>x.uid===change.uid);
        return info(u).name+' '+hpText(change)+(u.hp?'':'（倒下）');
      });
      events.push({...event,log:event.label+'　'+details.join('、'),snapshot:structuredClone(s)});
    }
    function record(event){
      emit(event);
      const losses=event.direct?[[event.defender,'直攻']]:event.sacrifice?[[0,'夜宴獻祭']]:[];
      settle(s,emit,losses);
    }
    if(s.queue===null){
      if(choice)return null;
      for(const u of s.closed.slice())if(!u.side&&!s.result)release(s,u.uid,emit);
      if(s.pvp&&!s.prepared&&!s.result){
        s.prepared=true;s.control=1;
        return {state:s,events};
      }
      if(!s.pvp)computer(s,emit);
      s.queue=speedOrder(s,s.units,random).map(({u})=>u.uid);
    }
    if(choice&&(s.queue[0]!==choice.uid||!living(s,0).some(u=>u.uid===choice.uid&&canChoose(s,u))))return null;
    while(s.queue.length&&!s.result){
      const u=s.units.find(v=>v.uid===s.queue[0]);
      if(!u){s.queue.shift();continue;}
      if(s.pvp&&u.side&&u.stun!==s.round&&!(u.stop>=s.round)){
        s.control=1;
        return {state:s,events};
      }
      if(canChoose(s,u)&&!choice&&(!auto||(auto==='normal'&&undefended(s,1))))return {state:s,events};
      const riding=s.ride===u.uid;
      if(riding&&!choice&&auto)choice={type:'hold',uid:u.uid};
      if(riding&&!['move','hold'].includes(choice?.type))return null;
      const manualAttack=choice&&['attack','direct','skill'].includes(choice.type);
      const event=riding&&choice.type==='hold'
        ?{actor:u.uid,label:info(u).name+'・留在原位',changes:[]}:command(s,u,choice,random);
      if(!event)return null;
      choice=null;
      delete s.ride;
      s.queue.shift();
      record(event);
      const reaction=ev=>{
        record(ev);
        hurtResponses(s,ev.changes,emit);
      };
      if(event.from!=null)respond(s,u,'move',reaction);
      if(event.rest)respond(s,u,'rest',reaction);
      for(const hit of event.changes){
        const v=s.units.find(x=>x.uid===hit.uid);
        if(hit.delta<0&&v&&v.side!==u.side){
          respond(s,v,'hit',reaction,u);
          respond(s,v,'hurt',reaction);
        }
      }
      if(manualAttack&&!s.result&&!u.token&&info(u).special?.rider&&u.hp&&(event.direct||event.changes.length)&&occupied(s,0)<9){
        s.ride=u.uid;s.queue.unshift(u.uid);
        return {state:s,events};
      }
    }
    s.queue=null;
    if(!s.result){
      if(s.pvp){
        s.first=1-s.first;s.control=s.first;s.prepared=false;s.enemyPlayed=null;
      }
      s.round++;s.played=null;s.sp+=2;s.enemySP+=2;
      reveal(s,emit);
      if(!s.result)openRound(s,emit,random);
    }
    return {state:s,events};
  }
  const resolve=(s,random=Math.random)=>advance(s,null,random,true);
  const autoAttack=(s,random=Math.random)=>advance(s,null,random,'normal');
  const api={isHealing,hpText,world,recoveryUsed,conditions,reviveCost,autoAttack,cards,unitIds,heroes,entries,inPosition,remaining,pool,presets,supports,validDeck,validSupport,blocked,canPlay,fireRank,
    factions,groups,colors,openings,reactions,actions,quote,total,invest,deploy,advance,revive,release,revival,down,occupied,
    activeTargets,targeted,stages,magic,rows,cells,row,info,living,at,vacant,start,summon,movePreview,undefended,restHP,
    setSpell,spellTargets,speed,attack,defense,order,moon,moonLead,moonTurns,eclipse,targets,resolve};
  if(typeof module!=='undefined')module.exports=api;
  else root.Astral=api;
})(globalThis);
