export function simDetailTotals(){
 return {damage:new Map(),casts:new Map(),buffs:new Map(),debuffs:new Map(),resources:new Map()};
}

function addRow(group,unit,id,values,type){
 if(!values.some(value=>value!==0))return;
 const key=JSON.stringify([unit,id,type]);
 const row=group.get(key);
 if(row)values.forEach((value,index)=>{row.values[index]+=value;});
 else group.set(key,{unit,id,type,values});
}

export function mergeSimDetails(totals,details){
 if(details)for(const [name,group] of Object.entries(details)){
  for(const {unit,id,values,type} of group)addRow(totals[name],unit,id,values,type);
 }
}

export function simDetailRows(totals){
 return Object.fromEntries(Object.entries(totals).map(([key,rows])=>[key,[...rows.values()]]));
}

export function collectSimDetails(result){
 const totals=simDetailTotals();
 const iterations=result.iterationsDone;
 const targets=result.encounterMetrics?.targets??[];
 const player=result.raidMetrics?.parties?.[0]?.players?.[0];
 if(!player)return simDetailRows(totals);
 const enemyIndexes=new Set(targets.map(target=>target.unitIndex));
 function collect(unit,name){
  for(const action of unit.actions??[]){
   let damage=0,casts=0,pressed=0;
   for(const target of action.targets??[]){
    if(enemyIndexes.has(target.unitIndex))damage+=target.damage??0;
    casts+=target.casts??0;
    pressed+=target.manualCasts??0;
   }
   if(damage>0)addRow(totals.damage,name,action.id,[damage]);
   addRow(totals.casts,name,action.id,[pressed,casts]);
  }
  for(const aura of unit.auras??[])addRow(totals.buffs,name,aura.id,[(aura.uptimeSecondsAvg??0)*iterations,(aura.procsAvg??0)*iterations]);
  for(const resource of unit.resources??[])addRow(totals.resources,name,resource.id,[resource.gain??0,resource.actualGain??0,resource.events??0],resource.type);
  for(const pet of unit.pets??[])collect(pet,pet.name||"Pet");
 }
 collect(player,player.name||"Player");
 targets.forEach((target,index)=>{
  for(const aura of target.auras??[])addRow(totals.debuffs,"Enemy "+(index+1),aura.id,[(aura.uptimeSecondsAvg??0)*iterations,(aura.procsAvg??0)*iterations]);
 });
 return simDetailRows(totals);
}

export function simTimeline(log){
 const events=[];
 for(const line of log.split("\n")){
  const match=line.match(/^\[(-?\d+(?:\.\d+)?)\]\s*(.+)$/);
  if(!match||/\[DEBUG\]|Dynamic stat change/.test(match[2]))continue;
  const text=match[2];
  let kind="Other";
  if(/\b(?:cast(?:s|ing)?|cast complete|channel(?:ing)?)\b/i.test(text))kind="Casts";
  else if(/Aura (?:gained|faded|refreshed|stacks)/.test(text))kind="Auras";
  else if(/\b(?:mana|rage|energy|focus)\b/i.test(text))kind="Resources";
  else if(/\b(?:Hit|Crit|Tick|damage|Dodge|Miss|Glance|Crush|Parry|Block)\b/i.test(text))kind="Damage";
  events.push({time:Number(match[1]),text,kind});
 }
 return events;
}
