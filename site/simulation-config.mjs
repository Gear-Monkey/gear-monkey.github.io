export const simEnemyTypes=["Unknown","Beast","Demon","Dragonkin","Elemental","Giant","Humanoid","Mechanical","Undead"].map(name=>"MobType"+name);
export const simTargetLimit=20;
export const simDurationLimit=3600;
export const simTalentLimit=51;
export const simRotationLimit=128000;
export const simConsumeFields=[
 ["resourcePotId","Resource potion",1,1],["defensivePotId","Defensive potion",1,2],["offensivePotId","Offensive potion",1,3],
 ["flaskId","Flask",2],["foodId","Food",3],["conjuredId","Conjured item",12],["explosiveId","Explosive",5],
 ["mhImbueId","Main-hand stone or oil",6],["ohImbueId","Off-hand stone or oil",6],
 ["mhWeaponImbueId","Main-hand weapon imbue",13],["ohWeaponImbueId","Off-hand weapon imbue",13],
 ["swapMhImbueId","Swap main-hand stone or oil",6],["swapOhImbueId","Swap off-hand stone or oil",6],
 ["swapMhWeaponImbueId","Swap main-hand imbue",13],["swapOhWeaponImbueId","Swap off-hand imbue",13],
 ["potions","Additional available potions",1,0,true],["conjuredItems","Additional available conjured items",12,0,true],
 ["elixirIds","Elixirs",11,0,true],["extraIds","Other consumables",[4,5,7,8,9,10],0,true]
];

export function defaultSimConfig(preset){
 const {encounter,raid}=preset;
 const player=raid.parties[0].players[0];
 return {duration:encounter.duration,variation:encounter.durationVariation??0,count:encounter.targets.length,
  enemyType:encounter.targets[0]?.mobType??"MobTypeUnknown",talents:player.talentsString??"",
  consumables:structuredClone(player.consumables??{}),rotation:structuredClone(player.rotation)};
}

export function talentPoints(trees,string){
 const parts=string.split("-");
 return trees.map((tree,i)=>tree.talents.map((_,j)=>Number(parts[i]?.[j])||0));
}

export function simTalentString(points){
 return points.map(tree=>tree.join("").replace(/0+$/,"")).join("-").replace(/-+$/,"");
}

export function simTalentIssue(trees,string){
 if(typeof string!=="string"||!/^[0-9]*(-[0-9]*){0,2}$/.test(string))return "Enter a valid WoWSims talent string.";
 const parts=string.split("-");
 const points=talentPoints(trees,string);
 if(parts.some((part,i)=>part.length>(trees[i]?.talents.length??0)))return "The talent string does not match this class.";
 if(points.flat().reduce((sum,rank)=>sum+rank,0)>simTalentLimit)return "Level 60 allows 51 talent points.";
 for(let i=0;i<trees.length;i++){
  const {talents}=trees[i],ranks=points[i];
  for(let j=0;j<talents.length;j++){
   const {name,row,max,requires}=talents[j],rank=ranks[j];
   if(rank>max)return name+" allows at most "+max+" points.";
   if(!rank)continue;
   const below=talents.reduce((sum,t,k)=>sum+(t.row<row?ranks[k]:0),0);
   if(below<row*5)return name+" requires "+row*5+" points in earlier tiers.";
   if(requires!=null&&ranks[requires]<talents[requires].max)return name+" requires "+talents[requires].name+" at max rank.";
  }
 }
 return "";
}

export function simConsumeOptions(consumables,field,classId){
 const [key, ,types,potionClass]=field;
 return consumables.filter(item=>[types].flat().includes(item.type)&&
  (item.type!==5||Boolean(item.sideExplosive)===(key==="extraIds"))&&
  (!potionClass||item.potionClasses?.includes(potionClass))&&(!item.classAllowlist?.length||item.classAllowlist.includes(classId)));
}

export function checkSimRotation(rotation,{draft=false}={}){
 if(!rotation||Array.isArray(rotation)||typeof rotation!=="object"||JSON.stringify(rotation).length>simRotationLimit){
  throw new Error("Enter a WoWSims rotation object within the size limit.");
 }
 if(rotation.type!=="TypeAPL"&&rotation.type!==3)throw new Error("Use a WoWSims TypeAPL rotation.");
 const fields=new Set(["type","simple","priorityList","prepullActions","groups","valueVariables"]);
 const unknown=Object.keys(rotation).find(field=>!fields.has(field));
 if(unknown)throw new Error("Unknown WoWSims rotation field: "+unknown+".");
 for(const field of ["priorityList","prepullActions","groups","valueVariables"]){
  if(rotation[field]!=null&&(!Array.isArray(rotation[field])||rotation[field].some(row=>!row||typeof row!=="object"||Array.isArray(row)))){
   throw new Error(field+" must be an array of rotation entries.");
  }
 }
 if(draft)return rotation;
 for(const rows of [rotation.priorityList??[],rotation.prepullActions??[],...(rotation.groups??[]).map(group=>group.actions??[])]){
  if(!Array.isArray(rows)||rows.some(row=>!row||!row.hide&&(!row.action||typeof row.action!=="object"||
   Array.isArray(row.action)||Object.keys(row.action).every(key=>key==="condition")))){
   throw new Error("Each enabled rotation entry needs a WoWSims action.");
  }
 }
 const groupNames=(rotation.groups??[]).map(group=>group.name?.trim());
 if(groupNames.some(name=>!name)||new Set(groupNames).size!==groupNames.length)throw new Error("Give each action group a unique name.");
 return rotation;
}

export function applySimConfig(raid,encounter,config){
 if(!config)return;
 const {duration,variation,count,enemyType,talents,consumables,rotation}=config;
 if(!Number.isFinite(duration)||duration<1||duration>simDurationLimit||!Number.isFinite(variation)||variation<0||variation>=duration){
  throw new Error("Enter a fight length and a variation smaller than the fight length.");
 }
 if(!Number.isInteger(count)||count<1||count>simTargetLimit||!simEnemyTypes.includes(enemyType))throw new Error("Choose a valid enemy type and count.");
 if(typeof talents!=="string"||!/^\d{0,40}(-\d{0,40}){0,2}$/.test(talents)||[...talents].reduce((sum,char)=>sum+(Number(char)||0),0)>simTalentLimit){
  throw new Error("The talent build is invalid.");
 }
 if(!consumables||Array.isArray(consumables)||typeof consumables!=="object"||Object.values(consumables).some(value=>
  ![value].flat().every(id=>Number.isSafeInteger(id)&&id>=0)))throw new Error("The consumable selections are invalid.");
 const player=raid.parties[0].players[0];
 player.talentsString=talents;
 player.consumables=consumables;
 player.rotation=checkSimRotation(rotation);
 encounter.duration=duration;
 encounter.durationVariation=variation;
 const targets=encounter.targets;
 encounter.targets=Array.from({length:count},(_,index)=>{
  const target=structuredClone(targets[index]??targets[0]);
  if(index>=targets.length)target.name=(target.name??"Enemy")+" "+(index+1);
  target.mobType=enemyType;
  return target;
 });
}
