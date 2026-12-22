import {simEnemyTypes} from "./simulation-config.67318c4bbb58.mjs";

// Indexed by the WoWSims Stat enum. Gear Monkey weights hit, crit, haste, and expertise per percent.
const stats=["str","agi","sta","int","healing","sp","arcanePower","firePower","frostPower","holyPower","naturePower",
 "shadowPower","pen","spirit","ap","rap","feralAP","hit","crit","haste","armorPen","exp","def","block","blockValue",
 "dodge","parry","armor","armor","health","mana","mp5","arcaneRes","fireRes","frostRes","natureRes","shadowRes","weaponDamage","armor","hp5"];
const ratingScale={17:10,18:14,19:10,21:10};

export function orderSimConsumables(items,key,{weights,channel,resource,enemyType,enemyLevel,weaponSpeed}){
 const mobType=simEnemyTypes.indexOf(enemyType);
 const crit=channel==="spell"?(weights.spellCrit??weights.crit):weights.crit;
 const weaponWeight=channel==="ranged"?0:key.startsWith("oh")?(weights.offhandDps??weights.dps):weights.dps;
 const statValue=(index,value)=>{
  if(index===37)return weaponSpeed>0?value/weaponSpeed*(weaponWeight??0):0;
  const weight=index===18?crit:weights[stats[index]];
  return value*(weight??0)/(ratingScale[index]??1);
 };
 const score=item=>{
  const {power}=item;
  if(item.retained||!power)return [-1,0,0];
  const {effect,stats:base,pseudo,against,weaponDamage,stun,damage}=power;
  let ep=base.reduce((sum,value,index)=>sum+statValue(index,value),0)+statValue(37,weaponDamage);
  for(const {mobTypes,stats:conditional} of against){
   if(mobTypes.includes(mobType))for(const [index,value] of Object.entries(conditional))ep+=statValue(Number(index),value);
  }
  const [hit,critPercent,haste]=({spell:[13,15,22],ranged:[24,25,21],melee:[12,14,20]})[channel];
  ep+=(pseudo[hit]??0)*(weights.hit??0)+(pseudo[critPercent]??0)*(crit??0)+(pseudo[haste]??0)*(weights.haste??0);
  ep+=(pseudo[4]??0)*(weights.dodge??0)+(pseudo[5]??0)*(weights.parry??0)+(pseudo[27]??0)*(weights.exp??0);
  const damageDone=stun&&enemyLevel>=63?0:damage;
  if(key==="explosiveId"||key==="sideExplosives")return [damageDone,ep,item.lvl??0];
  if(["resourcePotId","conjuredId","conjuredItems","potions"].includes(key)){
   return [effect[resource]??0,ep,effect.health??0];
  }
  if(key==="defensivePotId")return [ep,effect.health??0,effect.absorb??0];
  return [ep,damageDone,effect[resource]??0];
 };
 return items.map(item=>({item,rank:score(item)})).sort((a,b)=>{
  const [first,second,third]=a.rank,[higher,next,last]=b.rank;
  return higher-first||next-second||last-third||(b.item.lvl??0)-(a.item.lvl??0)||a.item.name.localeCompare(b.item.name);
 }).map(row=>row.item);
}
