import {enchantReference} from "./enchant-reference.c404592118c8.mjs";

const guidePage=(className,spec,role)=>"https://www.wowhead.com/forever/guide/classes/"+className+"/"+spec+"/enchants-consumables-pve-"+role;
const furyGuide=guidePage("warrior","fury","dps"),protGuide=guidePage("warrior","protection","tank");
const rogueGuide=guidePage("rogue","combat","dps");
const guideSources={
 1900:{"warrior-fury":furyGuide,"warrior-prot":protGuide,"rogue-swords":rogueGuide,"paladin-ret":guidePage("paladin","retribution","dps"),
  "shaman-enh":guidePage("shaman","enhancement","dps")},
 36:{"warrior-prot":protGuide},
 1704:{"warrior-prot":protGuide},
 8216:{"druid-resto":guidePage("druid","restoration","healer"),"shaman-resto":guidePage("shaman","restoration","healer"),
  "priest-disc":guidePage("priest","discipline","healer"),"priest-holy":guidePage("priest","holy","healer")},
 8217:{"paladin-holy":guidePage("paladin","holy","healer"),"mage-frost":guidePage("mage","frost","dps"),
  "warlock-aff":guidePage("warlock","affliction","dps"),"warlock-destro":guidePage("warlock","destruction","dps")}
};

export function enchantProcEstimate(enchant,item,slot,profile,settings,spirit){
 const {effectId:id}=enchant,guide=guideSources[id]?.[settings.profile];
 if(!enchant.procKind)return {points:0};
 if(id===912&&settings.enchantEnemyType!=="MobTypeDemon"){
  return {points:0,detail:"Demonslaying gains EP against Demon targets in Advanced simulation settings."};
 }
 const spec=settings.profile==="warrior-fury"&&settings.twoHandMode?"warrior-fury-2h":
  settings.profile==="rogue-daggers"&&settings.rogueMode==="sub"?"rogue-sub":settings.profile;
 const reference=enchantReference[spec];
 const hand=item.weapon==="Shield"?"shield":slot==="Off Hand"?"off":slot==="Chest"?"chest":"main";
 const row=reference?.[hand];
 const {weights}=profile;
 const effect=row?.[id];
 let points=(effect?.[0]??0)*(weights[reference?.stat]??0)+(effect?.[1]??0)*(weights.armor??0);
 let detail=effect?"Proc EP estimated from a WoWSims Forever reference fight.":"Reference estimate: 0 EP for this effect.";
 if(id===1900&&row?.strength!==undefined){
  points=row.strength*(weights.str??0)+(effect?.[1]??0)*(weights.armor??0);
 }
 if(id===8216&&profile.role==="healer"){
  const uptime=row?.insight??(spec==="druid-resto"?0.2:0);
  points=Math.max(points,uptime*spirit*(weights.spirit??0));
  detail=uptime?"Insight’s EP includes an estimate for its mana sustain from Spirit.":detail;
 }
 return {points,guide,detail};
}
