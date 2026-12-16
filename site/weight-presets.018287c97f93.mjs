import {defaultStatWeights,MAX_STAT_WEIGHT,supportsOptionalStatWeight,tankPreset,tierOneAbilityWeights} from "./engine.018287c97f93.mjs";

const FORMAT="gear-monkey-weights";
export const MAX_WEIGHT_IMPORT_LENGTH=160000;
const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const nameOf=(name,fallback)=>typeof name==="string"?name.trim().replace(/\s+/g," ").slice(0,60)||fallback:fallback;
const keyOf=name=>name.toLowerCase().replace(/[^a-z0-9]/g,"");
const supportedValue=value=>typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=MAX_STAT_WEIGHT;

export function exportWeightPreset(profile,preset){
 return JSON.stringify({format:FORMAT,version:1,name:preset.name,profile,tankPreset:preset.tankPreset,weights:preset.weights},null,2);
}

const aliases={
 str:["strength","str"],agi:["agility","agi"],sta:["stamina","sta"],int:["intellect","int"],spirit:["spirit"],
 ap:["attackPower","ap","meleeAttackPower"],rap:["rangedAttackPower","rap"],
 feralAP:["feralAttackPower","feralAp"],feralSkill:["feralCombatSkill","feralSkill"],
 sp:["spellDamage","spellPower","sp"],healing:["healing","healingPower","bonusHealing"],
 mp5:["mp5","manaPer5","manaPer5Sec"],pen:["spellPen","spellPenetration","spellPiercing"],
 arcanePower:["arcaneDamage","arcaneSpellDamage","arcanePower"],firePower:["fireDamage","fireSpellDamage","firePower"],
 frostPower:["frostDamage","frostSpellDamage","frostPower"],
 naturePower:["natureDamage","natureSpellDamage","naturePower"],holyPower:["holyDamage","holySpellDamage","holyPower"],
 shadowPower:["shadowDamage","shadowSpellDamage","shadowPower"],
 armor:["armor","armorBonus","bonusArmor"],armorPen:["armorPenetration","armorPen"],
 def:["defense","defenseRating","defenseSkill","def"],dodge:["dodge","dodgeRating","dodgeChance"],
 parry:["parry","parryRating","parryChance"],block:["block","blockRating","blockChance"],
 blockValue:["blockValueBonus","blockValue"],exp:["expertise","expertiseRating","exp"],
 overcapHit:["overcapHit"],overcapExp:["overcapExp"],overcapDefense:["overcapDefense"],weaponSkill:["weaponSkill"]
};

function numeric(value){
 if(typeof value==="number")return value;
 if(typeof value==="string"&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))return Number(value);
 return NaN;
}

function pawnWeights(text){
 const match=text.match(/^\(\s*Pawn\s*:\s*v1\s*:\s*"([^"]+)"\s*:\s*(.+)\)\s*$/is);
 if(!match)throw new Error("Paste the complete Pawn v1 scale, including its parentheses.");
 const entries=match[2].split(",").filter(pair=>pair.trim()).map(pair=>{
  const part=pair.match(/^\s*([a-z0-9]+)\s*=\s*(\S.*?)\s*$/i);
  if(!part)throw new Error("The Pawn scale contains an invalid stat line.");
  return [part[1],part[2]];
 });
 return {source:"Pawn",name:match[1],entries};
}

function sixtyLink(text){
 let url;
 try{url=new URL(text);}catch{throw new Error("The Sixty Upgrades link is invalid.");}
 if(!["sixtyupgrades.com","www.sixtyupgrades.com"].includes(url.hostname)||
    !/^\/(?:forever\/|era\/|classic\/)?ep\/import\/?$/i.test(url.pathname)){
  throw new Error("Use a Sixty Upgrades Forever or Classic Equivalency Points import link.");
 }
 return {source:"Sixty Upgrades",name:url.searchParams.get("name"),entries:[...url.searchParams]};
}

function sixtyJSON(raw,pointIndex){
 const containers=["weights","statWeights","epWeights","statValues","points","values","equivalencyPoints","ep"];
 const gear=["items","equipment","gear","character","sets","buffs"].some(key=>Object.hasOwn(raw,key));
 // The Sixty Upgrades gear-set export puts weights under points[].stats.
 const profiles=Array.isArray(raw.points)?raw.points.filter(point=>record(point?.stats)):[];
 if(profiles.length){
  const profile=profiles[pointIndex]??profiles[0];
  return {source:"Sixty Upgrades",name:profile.name,entries:Object.entries(profile.stats),
   choices:profiles.map((point,index)=>nameOf(point.name,"Profile "+(index+1)))};
 }
 let table=containers.map(key=>raw[key]).find(value=>record(value)||Array.isArray(value));
 if(record(table))table=containers.map(key=>table[key]).find(value=>record(value)||Array.isArray(value))??table;
 if((!table||Array.isArray(table)&&!table.length)&&gear){
  throw new Error("This gear export has no weight profile. Use an Equivalency Points export or link.");
 }
 if(!table&&record(raw.stats))table=raw.stats;
 const entries=Array.isArray(table)?table.flatMap(entry=>{
  if(Array.isArray(entry)&&typeof entry[0]==="string")return [[entry[0],entry[1]]];
  if(!record(entry))return [];
  const stat=entry.stat??entry.statId??entry.key??entry.type??entry.id??entry.name;
  return typeof stat==="string"?[[stat,entry.weight??entry.value??entry.ep]]:[];
 }):Object.entries(table??raw);
 return {source:"Sixty Upgrades",name:raw.name,entries};
}

function externalWeights(data,p,settings){
 const fields=defaultStatWeights(p,settings.tankPreset);
 const values=new Map(data.entries.map(([label,raw])=>[keyOf(label),{label,raw,value:numeric(raw)}]));
 const used=new Set();
 const mapped={};
 const take=(...names)=>{
  const candidates=names.map(keyOf).map(key=>values.get(key)).filter(Boolean);
  const recognized=candidates.filter(entry=>supportedValue(entry.value));
  const selected=recognized.find(entry=>entry.value!==0)??recognized[0];
  if(selected)used.add(selected);
  return selected?.value;
 };
 const usable=key=>Object.hasOwn(fields,key)||supportsOptionalStatWeight(key);
 const put=(key,value)=>{if(supportedValue(value)&&usable(key))mapped[key]=value;};
 for(const [key,names] of Object.entries(aliases))if(usable(key))put(key,take(...names));

 const spellRole=p.spellCaster||p.role==="healer";
 if(usable("hit")){
  const hit=take("hit","hitRating","hitChance","meleeHit","meleeHitRating","rangedHit");
  const spell=spellRole?take("spellHit","spellHitRating"):undefined;
  put("hit",spellRole&&spell>0?spell:hit??spell);
 }
 if(usable("crit")||usable("spellCrit")){
  const crit=take("crit","critRating","critChance","meleeCrit","meleeCritRating","rangedCrit");
  const spell=usable("spellCrit")||spellRole?take("spellCrit","spellCritRating"):undefined;
  put("crit",spellRole&&!(crit>0)?spell??crit:crit);
  put("spellCrit",spell??crit);
 }
 if(usable("haste")){
  const haste=take("haste","hasteRating","meleeHaste","rangedHaste");
  const spell=spellRole?take("spellHaste","spellHasteRating"):undefined;
  put("haste",spellRole&&!(haste>0)?spell??haste:haste);
 }
 if(usable("rap")&&mapped.rap===undefined&&data.source==="Sixty Upgrades")put("rap",mapped.ap);
 if(usable("healing")&&mapped.healing===undefined)put("healing",take("spellPower","spellDamage","sp"));

 if(usable("dps")){
  const dps=take("dps","weaponDps");
  const ranged=p.hunterSpec&&!p.meleeHunter;
  const special=ranged?take("rangedDps"):take("meleeDps","mainHandDps");
  if(dps!==undefined||special!==undefined){
   put("dps",data.source==="Pawn"?(dps??0)+(special??0):(special??dps));
  }
  if(usable("offhandDps")){
   const offhand=values.get("offhanddps");
   if(data.source==="Pawn"){
    // Pawn scores OffHandDps in addition to the general and melee DPS weights.
    if(Number.isFinite(offhand?.value)&&supportedValue((dps??0)+(special??0)+offhand.value)){
     used.add(offhand);
     put("offhandDps",(dps??0)+(special??0)+offhand.value);
    }else if(!offhand&&(dps!==undefined||special!==undefined))put("offhandDps",(dps??0)+(special??0));
   }else put("offhandDps",take("offHandDps"));
  }
 }

 if(!Object.keys(mapped).length)throw new Error("No weights in this import match the selected specialization.");
 const weights={...Object.fromEntries(Object.keys(fields).map(key=>[key,0])),...mapped};
 const metadata=new Set(["class","spec","name","id","label","version","format","profile","tankpreset"]);
 const skipped=[...values.entries()].filter(([key,entry])=>!metadata.has(key)&&!used.has(entry)&&
  (entry.value!==0||!Number.isFinite(entry.value))).map(([,entry])=>entry.label);
 return {source:data.source,name:nameOf(data.name,data.source+" weights"),tankPreset:tankPreset(p,settings.tankPreset),weights,mapped,skipped,choices:data.choices};
}

export function importWeightPreset(rawText,p,settings,pointIndex=0){
 const text=String(rawText??"").trim().replace(/^\ufeff/,"");
 if(!text||text.length>MAX_WEIGHT_IMPORT_LENGTH)throw new Error("Paste a weight export under 160,000 characters.");
 if(/^\(\s*Pawn\s*:/i.test(text))return externalWeights(pawnWeights(text),p,settings);
 if(/^https?:\/\//i.test(text))return externalWeights(sixtyLink(text),p,settings);
 let raw;
 try{raw=JSON.parse(text);}catch{throw new Error("Paste a Gear Monkey or Sixty Upgrades JSON export, a Sixty Upgrades EP link, or a Pawn scale.");}
 if(!record(raw))throw new Error("The weights export must be a JSON object.");
 if(raw.format!==FORMAT)return externalWeights(sixtyJSON(raw,pointIndex),p,settings);
 if(raw.version!==1||!record(raw.weights))throw new Error("This Gear Monkey weights version is unsupported.");
 if(raw.profile!==settings.profile)throw new Error("Switch to the specialization in the export to import this preset.");
 const preset=tankPreset(p,raw.tankPreset);
 const stats=defaultStatWeights(p,preset),abilities=tierOneAbilityWeights(p,{},settings);
 const weights={},skipped=[];
 for(const [key,value] of Object.entries(raw.weights)){
  if((Object.hasOwn(stats,key)||Object.hasOwn(abilities,key)||supportsOptionalStatWeight(key))&&supportedValue(value))weights[key]=value;
  else skipped.push(key);
 }
 if(!Object.keys(weights).length)throw new Error("This preset contains no usable weights.");
 return {source:"Gear Monkey",name:nameOf(raw.name,"Imported preset"),tankPreset:preset,weights,mapped:weights,skipped};
}
