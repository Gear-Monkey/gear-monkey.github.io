import {enchantData} from "./assets/wowsims/enchant-data.cce01cade75f.mjs";

const classIds={Warrior:1,Paladin:2,Hunter:3,Rogue:4,Priest:5,Shaman:7,Mage:8,Warlock:9,Druid:11};
const itemTypes={Head:1,Neck:2,Shoulder:3,Back:4,Chest:5,Wrist:6,Hands:7,Waist:8,Legs:9,Feet:10,Finger:11,Trinket:12,
 "Main Hand":13,"Off Hand":13,"One-Hand":13,"Two-Hand":13,Ranged:14,Relic:14};
const scopeWeapons=new Set(["Bow","Crossbow","Gun"]);
const enchantsById=new Map(),enchantsByType=new Map();
const enchantedItems=new WeakMap();
for(const enchant of enchantData){
 const row=enchantsById.get(enchant.effectId)??[];
 row.push(enchant);
 enchantsById.set(enchant.effectId,row);
 for(const type of new Set([enchant.type,...(enchant.extraTypes??[])])){
  const options=enchantsByType.get(type)??[];
  options.push(enchant);
  enchantsByType.set(type,options);
 }
}

function applies(enchant,item,profile){
 const {enchantType:type}=enchant;
 return (!enchant.classAllowlist?.length||enchant.classAllowlist.includes(classIds[profile.className]))&&
  (type!==1||item.slot==="Two-Hand")&&(type!==4||item.weapon==="Staff")&&
  (type===2)===(item.weapon==="Shield")&&(type===5)===(item.weapon==="Held In Off-hand")&&
  (enchant.type!==14||scopeWeapons.has(item.weapon));
}

export function enchantOptions(item,profile){
 return item?(enchantsByType.get(itemTypes[item.slot])??[]).filter(enchant=>applies(enchant,item,profile)):[];
}

export function selectedEnchant(item,profile,id){
 if(!item||!id)return undefined;
 const type=itemTypes[item.slot];
 return enchantsById.get(id)?.find(enchant=>(enchant.type===type||enchant.extraTypes?.includes(type))&&applies(enchant,item,profile));
}

export function savedEnchants(value,count){
 if(!Array.isArray(value))return [];
 return value.slice(0,count).map(id=>enchantsById.has(id)?id:null);
}

export function enchantLabel(enchant,{short=false,disambiguate=false}={}){
 const {name,description}=enchant;
 if(description&&description!==name&&(disambiguate||/\barcanum\b/i.test(name)))return name+" · "+description;
 return short&&description?description:name;
}

const statKeys=["str","agi","sta","int","healing","sp","arcanePower","firePower","frostPower","holyPower","naturePower","shadowPower",
 "pen","spirit","ap","rap","feralAP","hit","crit","haste","armorPen","exp","def","block","blockValue","dodge","parry",
 "armor","armor","health","mana","mp5","arcaneRes","fireRes","frostRes","natureRes","shadowRes",null,"armor","hp5"];
const ratingScale={17:10,18:14,19:10,21:10};

export function enchantStats(enchant,item,profile){
 const stats={};
 if(!enchant)return stats;
 function add(stat,value){
  if(stat&&value)stats[stat]=(stats[stat]??0)+value;
 }
 for(const [index,value] of Object.entries(enchant.stats??{}))add(statKeys[index],value/(ratingScale[index]??1));
 const pseudo=enchant.pseudoStats??{};
 const spell=profile.spellCaster||profile.role==="healer",ranged=profile.hunterSpec&&!profile.meleeHunter;
 add("hit",pseudo[spell?13:ranged?24:12]);
 add("crit",!spell&&pseudo[ranged?25:14]);
 add("spellCrit",pseudo[15]);
 add("haste",pseudo[spell?22:ranged?21:20]);
 add("dodge",pseudo[4]);add("parry",pseudo[5]);add("block",pseudo[16]);add("exp",pseudo[27]);
 add("feralSkill",pseudo[37]);
 if(item.speed>0)add("dps",(enchant.weaponDamage??0)/item.speed);
 return stats;
}

export function withEnchant(item,profile,id){
 const enchant=selectedEnchant(item,profile,id);
 if(!enchant)return item;
 const key=[id,profile.className,profile.role,!!profile.spellCaster,!!profile.hunterSpec,!!profile.meleeHunter].join("|");
 let versions=enchantedItems.get(item);
 if(!versions)enchantedItems.set(item,versions=new Map());
 if(versions.has(key))return versions.get(key);
 const bonus=enchantStats(enchant,item,profile);
 const stats={...item.stats};
 for(const [stat,value] of Object.entries(bonus))stats[stat]=(stats[stat]??0)+value;
 if(profile.role==="healer"&&(bonus.healing||bonus.sp)){
  stats.healing=Math.max(item.stats.healing??0,item.stats.sp??0)+Math.max(bonus.healing??0,bonus.sp??0);
 }
 const result={...item,stats};
 versions.set(key,result);
 return result;
}
