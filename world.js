// Art identifiers are independent of gameplay IDs. Never reuse an archived index.
(function(root){
  'use strict';
  const archive=[
    ['sprite','星火精靈'],
    ['knight','月影騎士'],
    ['mage','風語術士'],
    ['cleric','晨曦祭司'],
    ['archer','夜羽弓手'],
    ['lancer','緋龍槍姬'],
    ['slime','迷途史萊姆'],
    ['imp','荒原小妖'],
    ['bat','星蝕蝙蝠'],
    ['wolf','裂爪獸'],
    ['golem','幽光魔像'],
    ['king','蝕日魔王'],
    ['marshal','聖壁軍團長'],
    ['oracle','天翼司令'],
    ['witch','月冕女巫'],
    ['reaper','冥夜劍士'],
    ['spy','影縛密探'],
    ['lion','赤鬃獅王'],
    ['fang','戰狼勇士'],
    ['tide','潮汐賢者'],
    ['sage','晶律學士'],
    ['frost','霜晶使者'],
    ['owl','時輪機鴞'],
    ['mech','鋼鐵衛兵'],
    ['gun','魔導龍砲'],
    ['whale','異界星鯨'],
    ['twilight','日月聖騎'],
    ['phoenix','焰翼騎士'],
    ['aurora','極光聖使'],
    ['fiend','冥火戰獸'],
    ['veil','幽晶魔女'],
    ['wyrm','霜焰龍槍'],
    ['titan','日輪巨神'],
    ['judge','天秤裁決官'],
    ['duchess','銀夜公女'],
    ['lycan','噬月狼衛'],
    ['doll','魔偶少女'],
    ['chief','赤旗傭兵王'],
    ['raider','荒原獵首'],
    ['cap','赤蕈巨靈'],
    ['cavalier','蒼晶騎士'],
    ['admiral','冥航提督'],
    ['dawn','晨曦禱歌'],
    ['verdict','天秤裁決'],
    ['night','永夜帷幕'],
    ['rebirth','靈芯重啟'],
    ['meteor','隕火'],
    ['blaze','烈刃戰歌'],
    ['return','潮汐回溯'],
    ['stop','零度時停'],
    ['break','星晶分解'],
    ['wind','流風'],
  ];
  const courts='oracle knight cleric marshal titan judge twilight aurora duchess lycan witch archer pact spy doll veil'.split(' ');
  const caravans='chief lion fang sprite lancer raider cap phoenix admiral sage mage cavalier tide frost lantern wyrm'.split(' ');
  const sets=[
    ['cards',4,3],['empires',5,2],['conflux',5,2],['legends',5,2],['arcana',5,2],
    ['courts',4,4],['caravans',4,4]
  ];
  const frames=sets.flatMap(([sheet,w,h])=>Array.from({length:w*h},(_,i)=>({
    sheet,x:(i%w)*100/(w-1),y:Math.floor(i/w)*100/(h-1)
  })));
  const remakes=[...courts,...caravans];
  const artId=id=>remakes.includes(id)?archive.length+remakes.indexOf(id):archive.findIndex(([k])=>k===id);
  const markup=index=>{
    const f=frames[index];
    if(!f)return '';
    return '<span aria-hidden="true" class="art '+(f.sheet==='cards'?'':'extra ')+f.sheet+'" style="--x:'+f.x+'%;--y:'+f.y+'%"></span>';
  };
  const nations={
    holy:['白城的誓言','神聖王國以人類為主，主張封閉魔界通道，長年與星月帝國對峙。星門危及平民時，兩國守軍會依舊約交換信號、共同守城。'],
    moon:['同一輪月下','星月人是人類的一支，世代相信星月神居於星界。人類與魔物、魔王、媚魔共同在月下立誓。王國視魔界為威脅，帝國卻把守約者當鄰人。'],
    beast:['烈日與赤旗','獸人、翼人和龍人等各族共舉赤旗。少數混血能入部落，純人類常被拒於營外。族人好鬥、見危就衝，救人時也常把事情弄得更糟。'],
    crystal:['一帆四港','精靈、妖精、矮人、地精、人魚、樹人與雪女共營商路。商會求安穩，避戰也不替各國運兵。即使兩軍交鋒，糧、藥和家書仍要送達。']
  };
  const people={
    oracle:['人類','她把兩國的撤離旗語抄在盾背。城門落下以前，守軍還有一次放人進來的機會。'],
    knight:['人類','日落前，盾的左半邊刻著王徽。日落後，右半邊反射狼衛的月光。'],
    cleric:['人類','每份藥包有兩條繃帶。她說傷口分不清兩國的邊界。'],
    marshal:['人類','他記得上一次和帝國並肩作戰，也記得那次停戰只維持了六個鐘頭。'],
    titan:['人類','年邁的國王以日輪為印。封門令和開門令，都是這枚印蓋的。'],
    judge:['人類','所有臨時盟約她都讀兩遍。第二遍，專找沒被寫進去的人。'],
    duchess:['星月人','公女相信星月神聽得見每一個名字，包括沒有王國戶籍的名字。'],
    lycan:['魔物','牠曾被白城衛士趕出城。如今每到新月，仍會在城外替迷途的人引路。'],
    witch:['星月人','她把眾人的禱詞繫在月冕上，好替最後一艘渡船留住月色。'],
    archer:['星月人','箭羽染上銀粉，航船便能循著她的箭路靠岸。'],
    reaper:['魔族','離開夜廷前，他將劍留下，好讓下一任守衛還能循聲拔劍。'],
    spy:['媚魔','她聽得出誓言缺了哪一個字，卻從不替人把話說完。'],
    doll:['魔偶','針腳連起兩個身體。醒來時，她們都記得昨晚同一個夢。'],
    pact:['魔王','他曾以王冠向星月神起誓，願為族民承擔過錯。吞食星曆的蝕日魔王正是他的舊敵。'],
    chief:['獸人','戰酋替救回的商隊扛了一整車鹽。弄斷橋的賠款，他還得扛上三年。'],
    lion:['獅人','他擋在部落前面時，先裂開的總是自己的鎧甲。'],
    fang:['狼人','戰狼的勝負以背回多少傷員來算。'],
    sprite:['翼人','她的信號火點得又快又亮。上回整片草原都看見了。'],
    lancer:['龍人','她的槍尖淬過龍焰。熔開鎖鏈容易，保住鎖鏈後的門難。'],
    raider:['猞猁混血','她有一半人類血統，得在兩座城門前各解釋一次自己的出身。'],
    cap:['牛頭人','一對牛角撐起半座橋，餘下的重量交給身後的同伴。'],
    admiral:['樹人','船長比他的船老三百歲。每到靠岸時節，枝頭便長出下一港的花。'],
    sage:['地精','帳房把四方的度量衡刻在算珠上，還留了一顆讓利給老客。'],
    mage:['精靈','她管船帆和風向。遇上戰艦，風向就總有些不巧。'],
    cavalier:['矮人','收費按箱算，護送按人頭算。遇上打劫的，他一律算在帳外。'],
    tide:['人魚','她記得每一道暗潮的位置，比任何航圖都準。'],
    frost:['雪女','她把冰霜織成保冷的綾，讓山裡的藥草安穩渡海。'],
    lantern:['妖精','兩種顏色的通行旗一碰，燈裡就多出一枚銅幣。'],
    twilight:['人類','兩國各給了他一面旗。他將兩根旗杆綁在一起，做成一副擔架。'],
    phoenix:['翼人','王國的鎧甲在烈陽下閃亮。每一片翎羽都替兩族擋過箭。'],
    aurora:['人類','她從白城帶來藥箱，向颯瀾商會借了一條能進入戰區的船。'],
    fiend:['魔獸','赤旗替牠擋風，月光替牠照路。'],
    veil:['人魚','她在深水中傳唱星月頌，讓商船在陰天也能辨出方向。'],
    wyrm:['龍人','封凍的海路上，商會請來了最擅長控制火候的龍槍手。'],
    owl:['機巧','牠的分針總比鐘樓多走一格。'],mech:['機巧','關閉多年的港口，仍有人值勤。'],
    gun:['機巧','砲膛上刻著一段古老的航線。'],whale:['星獸','牠歌唱時，四港的潮水一同上升。'],
    king:['魔王','以被世人遺忘的日子為食，曾偽造帝國敕令。牠與守誓魔王分屬敵對的魔界領地。']
  };
  const api={nations,people,archive,remakes,frames,artId,markup};
  if(typeof module!=='undefined')module.exports=api;else root.AstralWorld=api;
})(globalThis);
