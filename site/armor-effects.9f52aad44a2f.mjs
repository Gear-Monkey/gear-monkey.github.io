export function armorSetId(item){
 const id=Number(item?.tooltipSetId);
 return id>=2098&&id<=2115&&!item?.tierOne?0:id;
}

// Each entry contains only what the specified number of pieces unlocks.
// The target and rotation are the same as for the Tier 1 comparisons.
const mana={mp5:8},spells={sp:18},hit={hit:2},attack={ap:30};
const passives={
 1:{3:{ap:20},5:{crit:1}},
 81:{3:{sp:23},5:{hit:1}},
 121:{3:{ap:10},5:hit},
 122:{2:{hit:.5},5:{sp:23}},
 123:{2:{ap:10},5:{crit:1.5}},
 124:{2:{def:3},5:{exp:2}},
 142:{4:{ap:14}},143:{2:hit},144:{2:{sp:20}},
 181:{3:spells,6:mana},182:{3:spells,6:mana},183:{3:spells,6:mana},
 184:{3:attack},185:{3:spells,6:mana},186:{3:attack,6:mana},
 187:{3:spells,6:mana},188:{3:spells,6:mana},189:{3:{str:15}},
 261:{3:{crit:1}},
 489:{2:{hit:1}},490:{2:{mp5:3}},491:{3:{sp:28}},
 1673:{3:mana,6:{sp:23}},1676:{6:{ap:40}},1778:{6:{str:20}},
 1968:{3:{str:20},5:hit},1972:{3:{spirit:10},6:{sp:8}},2135:{2:{armor:100},3:{def:5}}
};
const meleeCrit=new Set([467,468,469,471,483,484,486,487,488]);
const spellCrit=new Set([470,472,473,485]);

// WoWSims Forever v1.0.64. Buff durations are mean active seconds per
// 180-second fight. Resource rates are mana gained per five seconds.
const procStats={
 "hunter-bm":{186:{5:{mp5:19.20}},185:{5:{mp5:.53}},490:{3:{mp5:18.99}}},
 "hunter-mm":{186:{5:{mp5:19.33}},185:{5:{mp5:.30}},490:{3:{mp5:19.45}}},
 "warrior-fury":{1:{4:{haste:5*134.24/180}}},
 "warrior-arms":{1:{4:{haste:5*97.97/180}}},
 "paladin-ret":{1:{4:{haste:5*75.2/180}},188:{5:{sp:65*39.66/180}},1673:{4:{sp:65*40.24/180}},
  181:{5:{mp5:5.88}},182:{5:{mp5:5.88}},185:{5:{mp5:9.38}},186:{5:{mp5:18.55}},490:{3:{mp5:20.86}}},
 "shaman-enh":{1:{4:{haste:5*81.63/180}},187:{5:{sp:65*49.62/180}},
  181:{5:{mp5:19.01}},182:{5:{mp5:19.01}},185:{5:{mp5:10.59}},186:{5:{mp5:28.05}},490:{3:{mp5:20.74}}},
 "shaman-ele":{187:{5:{sp:65*27.97/180}},181:{5:{mp5:26.77}},182:{5:{mp5:26.77}},185:{5:{mp5:17.40}},490:{3:{mp5:.22}}}
};
// [incremental DPS, equivalent points] from matched gear with and without
// the named set effect. Stormshroud's 3-piece test retains its 2-piece bonus.
const resources={
 "warrior-fury":{189:{5:[5.24,18.88]},1778:{4:[6.17,21.30]}},
 "warrior-arms":{189:{5:[3.09,12.91]},1778:{4:[4.38,17.67]}},
 "rogue-swords":{184:{5:[20.38,66.18]},1676:{4:[20.03,62.60]},142:{3:[26.86,84.33]}},
 "rogue-daggers":{184:{5:[20.84,99.45]},1676:{4:[21.40,100.04]},142:{3:[41.68,192.68]}},
 // Soulforge's spell-power proc, isolated with matched pieces in WoWSims Forever v1.0.110.
 "paladin-shock":{1673:{4:[8.79,52.01]}}
};
// Direct damage per second measured separately from resource generation.
const directDamage={
 "paladin-ret":{122:.45,123:3.36,142:1.72},"shaman-enh":{122:1.05,123:4.50,142:2.25},
 "shaman-ele":{122:2.30},"rogue-swords":{142:4.33},"rogue-daggers":{142:5.16},
 "warrior-fury":{123:5.84,142:3.87},"warrior-arms":{123:3.20,142:2.06}
};

export function armorEffects(p,f,set){

 let stats=passives[set];
 if(meleeCrit.has(set)||spellCrit.has(set)){
  stats={2:{sta:5},3:spellCrit.has(set)?{spellCrit:1}:p.hunterSpec&&!p.meleeHunter||p.spellCaster?{}:{crit:1}};
 }
 if(set===489&&(!p.hunterSpec||p.meleeHunter)&&!p.spellCaster)stats={...stats,3:{crit:2}};
 if(!stats)return [];
 const effects={...stats,...procStats[f.profile]?.[set]};
 const gains=resources[f.profile]?.[set]||{};
 const direct=directDamage[f.profile]?.[set];
 const directPieces=set===142?2:3;
 if(direct)effects[directPieces]={};
 for(const count of Object.keys(gains))effects[count]??={};
 return Object.entries(effects).flatMap(([count,stats])=>{
  const pieces=Number(count);
  const effect={set,pieces,stats};
  if(gains[count])[effect.dps,effect.equivalent]=gains[count];
  if(direct&&pieces===directPieces){
   effect.dps=direct;
   effect.equivalent=direct*(p.spellCaster?100/(1021.905749-954.222047):14);
  }
  // Wildheart lists two separate three-piece bonuses in this order.
  return set===185&&pieces===3?[effect,{set,pieces,stats:attack}]:[effect];
 });
}

// The control keeps the preceding bonuses and adds 100 AP, RAP or spell power.
// Subtracting the preceding result isolates just this breakpoint, even for a loss.
export function measuredGain(before,after,control){
 const delta=after-before;
 return {dps:Number(delta.toFixed(2)),equivalent:Number((100*delta/(control-before)).toFixed(2))};
}
const specialEffects={
 // WoWSims Forever v1.0.71 paired Manaflare comparisons.
 "mage-arcane":{2098:{5:measuredGain(836.1248848858387,852.8987901812211,891.5757152460189)}},
 "mage-fire":{2098:{5:measuredGain(957.4321769485583,966.0511480048766,1027.7771219208145)}},
 "mage-frost":{2098:{5:measuredGain(890.5095865709591,925.964620331296,958.7108852387457)}},
 // WoWSims Forever v1.0.71 paired Life Tap comparisons.
 "warlock-aff":{2100:{5:measuredGain(993.2804264585563,994.6714941802983,1081.299491729434)}},
 "warlock-demo":{2100:{5:measuredGain(994.206292648951,999.4391644598024,1075.8992245795898)}},
 "warlock-destro":{2100:{5:measuredGain(943.955451125631,953.3760576267156,1024.9285978101673)}},
 // WoWSims Forever v1.0.71 paired Priest runs. Raid healing gains are healing power equivalents.
 "priest-disc":{2104:{5:{reference:"healing",equivalent:14.62}}},
 "priest-holy":{2104:{5:{reference:"healing",equivalent:24.77}}},
 "priest-shadow":{2105:{5:measuredGain(920.6231385945703,925.6430862699171,978.0466450560111)}},
 // WoWSims Forever v1.0.110. The Holy set's shorter cooldown left Holy Shock casts unchanged.
 "paladin-shock":{
  2106:{5:measuredGain(879.49987258,891.16486159,896.83152276)},
  2107:{5:measuredGain(812.58365739,812.58365739,829.25324319)}
 },
 // WoWSims Forever v1.0.70, paired 10,000-iteration Druid runs.
 "druid-balance":{2114:{5:measuredGain(852.715170142322,865.780731643557,929.722474370845)}},
 "druid-feral-cat":{2115:{5:measuredGain(806.6440254876095,819.9210558174059,831.613036510173)}},
 // The Bear preset scores DPS, damage taken and burst damage together.
 // Barkskin's gain is expressed in Stamina equivalents, with no DPS label.
 "druid-feral-bear":{2113:{5:{reference:"sta",equivalent:12.32}}},
 "hunter-bm":{2101:{5:measuredGain(959.767374,976.115506,981.087148)}},
 "hunter-mm":{2101:{5:measuredGain(980.972568,966.516240,1004.870903)}},
 "rogue-swords":{2099:{5:measuredGain(773.716179,781.361766,806.131702)}},
 "rogue-daggers":{2099:{5:measuredGain(653.768344,681.529386,675.745704)}},
 "warrior-fury":{2102:{5:measuredGain(827.887652,833.478019,858.016901)}},
 "warrior-arms":{2102:{5:measuredGain(813.154550,821.704759,838.607041)}},
 "paladin-ret":{2106:{5:measuredGain(974.292425,990.163080,994.243340)}},
 "shaman-enh":{2110:{5:measuredGain(1068.030838,1079.622669,1088.670232)}},
 "shaman-ele":{2111:{5:measuredGain(954.222047,956.846322,1021.905749)}}
};
const mmRotations={
 aimed:{5:measuredGain(955.518728,973.467310,978.710387)},
 multi:{5:measuredGain(929.383079,946.439467,953.376980)}
};
export function calibratedEffect(build,id,pieces,settings){
 if(build==="hunter-mm"&&Number(id)===2101&&Object.hasOwn(mmRotations,settings.shotOrder))return mmRotations[settings.shotOrder][pieces];
 return specialEffects[build]?.[id]?.[pieces];
}
