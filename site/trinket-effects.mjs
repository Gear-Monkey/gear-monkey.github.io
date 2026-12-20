import {trinketReference} from "./trinket-reference.007ab09b6306.mjs";

function referenceId(settings){
 if(settings.profile==="warrior-fury"&&settings.twoHandMode)return "warrior-fury-2h";
 if(settings.profile==="rogue-daggers"&&settings.rogueMode==="sub")return "rogue-sub";
 return settings.profile;
}

export function trinketEquipmentGroup(item){
 return trinketReference.unique[item.baseItemId??item.id];
}

function directStatValue(stats,profile){
 const {weights,role}=profile;
 let points=Object.entries(stats).reduce((sum,[stat,amount])=>sum+amount*(weights[stat]??0),0);
 // Generic spell power also heals. Count overlapping grants once for a healer.
 if(role==="healer")points+=(Math.max(stats.healing??0,stats.sp??0)-(stats.healing??0))*(weights.healing??0);
 return points;
}

function soloCoverage(trinket,duration){
 const extraUses=Math.floor((duration-1)/trinket.cooldown);
 return extraUses*trinket.duration+Math.min(trinket.duration,duration-extraUses*trinket.cooldown);
}

function shareCooldown(first,second,duration){
 const ready=[0,0],trinkets=[first,second];
 let shared=0,points=0;
 while(shared<duration){
  const index=ready[0]<=shared||ready[0]<=ready[1]?0:1;
  const time=Math.max(shared,ready[index]);
  if(time>=duration)break;
  const trinket=trinkets[index];
  points+=trinket.pointsPerMs*Math.min(trinket.duration,duration-time);
  ready[index]=time+trinket.cooldown;
  shared=time+trinket.lockout;
 }
 return points;
}

export function trinketEffectValue(items,profile,settings){
 if(!items.length||settings.trinketRawStats)return 0;
 const spec=referenceId(settings),reference=trinketReference.profiles[spec];
 const professions=trinketReference.professions[spec],{weights}=profile;
 const referenceDuration=trinketReference.duration;
 const seconds=settings.trinketFightSeconds;
 const duration=Number.isFinite(seconds)&&seconds>=1?Math.min(seconds,3600)*1000:referenceDuration;
 const effects=items.map(item=>{
  const id=item.baseItemId??item.id;
  const requirement=trinketReference.requirements[id];
  if(requirement&&!professions?.includes(requirement))return {points:0};
  const [output,mitigation]=reference?.items[id]??[0,0];
  const points=output*(weights[reference?.stat]??0)+mitigation*(weights.armor??0);
  const cooldown=trinketReference.cooldowns[id];
  if(!cooldown)return {points};
  const power=cooldown.stats?Math.max(0,directStatValue(cooldown.stats,profile)):
   points*referenceDuration/soloCoverage(cooldown,referenceDuration);
  const pointsPerMs=power/duration;
  return {...cooldown,points:pointsPerMs*soloCoverage(cooldown,duration),pointsPerMs};
 });
 const [first,second]=effects;
 if(first?.category&&first.category===second?.category&&first.points>0&&second.points>0){
  return Math.max(shareCooldown(first,second,duration),shareCooldown(second,first,duration));
 }
 return effects.reduce((sum,effect)=>sum+effect.points,0);
}
