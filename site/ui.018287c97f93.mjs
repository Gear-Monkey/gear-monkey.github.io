import {creatureBonus,parseStats,realItemIcon} from "./catalog.018287c97f93.mjs";
// Prefer saved original game artwork; external access is only a fallback.
export function itemIconCandidates(item,cached=new Set(),reviewedIcons={}){
 const base="./assets/item-icons/",urls=[],id=Number(item.baseItemId||item.id);
 if(Number.isSafeInteger(id)&&id>0&&cached.has("item-"+id+".jpg"))urls.push(base+"item-"+id+".jpg");
 if(realItemIcon(item.icon)){
  const file=item.icon.toLowerCase()+".jpg";
  if(cached.has(file))urls.push(base+file);
  if(!/^\d+\.jpg$/.test(file))urls.push("https://wow.zamimg.com/images/wow/icons/medium/"+file);
 }else{
  // Older browser catalogs may still have a placeholder for a reviewed item.
  const file=reviewedIcons[id];
  if(typeof file==="string"&&cached.has(file))urls.push(base+file);
 }
 urls.push(base+"missing.svg");
 return [...new Set(urls)];
}
// Keep hover panels on screen and clear of the item when either side has room.
export function itemTooltipPosition(rect,width,height,viewportWidth,viewportHeight){
 const margin=8,gap=10,right=rect.right+gap,left=rect.left-width-gap;
 const x=right+width<=viewportWidth-margin?right:left>=margin?left:right;
 return {left:Math.max(margin,Math.min(x,viewportWidth-width-margin)),top:Math.max(margin,Math.min(rect.top,viewportHeight-height-margin))};
}
// Follow the pointer with a gap; flip before crossing either viewport edge.
export function pointerTooltipPosition(x,y,width,height,viewportWidth,viewportHeight){
 const margin=8,gap=16;
 const axis=(point,size,extent)=>{
  const forward=point+gap,backward=point-size-gap;
  const preferred=forward+size<=extent-margin?forward:backward>=margin?backward:forward;
  return Math.max(margin,Math.min(preferred,extent-size-margin));
 };
 return {left:axis(x,width,viewportWidth),top:axis(y,height,viewportHeight)};
}
// Keep catalog identifiers and numeric ranges intact while formatting player-facing text.
export function displayText(value){
 return String(value??"").replace(/(?<=\p{L})[-‐‑](?=[\p{L}\d])|(?<=\d)[-‐‑](?=\p{L})/gu," ")
  .replace(/(?<=\p{L}) +[-–—] +(?=\p{L})/gu," · ");
}
// DOM event names are case-sensitive: onClick must register "click".
export function createNode(tag,props={},children=[],doc=document){
 const element=doc.createElement(tag);
 for(const [key,value] of Object.entries(props)){
  if(key==="text")element.textContent=displayText(value);
  else if(key==="class")element.className=value;
  else if(key.startsWith("on")&&typeof value==="function")element.addEventListener(key.slice(2).toLowerCase(),value);
  else if(value!==null&&value!==undefined){
   const isLabel=key==="title"||key==="aria-label"||key==="alt"||key==="data-dps";
   element.setAttribute(key,isLabel?displayText(value):String(value));
  }
 }
 for(const child of children)element.append(child);
 return element;
}

// One persistent listener handles the entire row, including blank space and children.
// Replacing rows during a render does not replace the listener.
export function bindGearSlots(gear,onToggle,onRemove,onLock=()=>{}){
 gear.addEventListener("click",event=>{
  const target=event.target?.closest?event.target:event.target?.parentElement;
  const row=target?.closest("[data-gear-slot]");
  if(!row||!gear.contains(row))return;
  const index=Number(row.getAttribute("data-gear-slot"));
  if(!Number.isSafeInteger(index)||index<0)return;
  if(target.closest("[data-slot-lock]")){
   event.preventDefault();event.stopPropagation();onLock(index);return;
  }
  if(target.closest("[data-slot-remove]")){
   event.preventDefault();event.stopPropagation();onRemove(index);return;
  }
  if(target.closest("a"))return;
  if(onToggle){event.preventDefault();event.stopPropagation();onToggle(index);}
 });
}

export function weaponSpeed(item){
 const speed=Number(item?.speed)||Number(item?.tooltip?.match(/\bSpeed\s+([\d.]+)/i)?.[1]);
 return Number.isFinite(speed)&&speed>0?speed:0;
}
export function formatItemStats(item,names,format=String,weaponOnly=false){
 const stats=Object.entries(item.stats||{}).filter(([k,v])=>v!==0&&(!weaponOnly||k==="dps")).map(([k,v])=>
  ["hit","exp","crit","haste","block","dodge","parry"].includes(k)?format(v)+"% "+(names[k]||k).replace(" %",""):
  format(v)+" "+(names[k]||k));
 if(!weaponOnly){
  for(const line of (item.tooltip||"").split(/\n|(?=Equip:|Use:|Chance on hit:)/)){
   if(!creatureBonus.test(line))continue;
   const types=[...line.matchAll(/\b(undead|demons?|beasts?|dragonkin|dragons?|elementals?|giants?|humanoids?|mechanicals?|critters?|aberrations?)\b/gi)].map(m=>m[0][0].toUpperCase()+m[0].slice(1).toLowerCase());
   const label=[...new Set(types)].join(" / ");
   const conditional=parseStats(line,false);
   for(const [k,v] of Object.entries(conditional)){
    if(!v)continue;
    const percent=["hit","exp","crit","haste","block","dodge","parry"].includes(k);
    stats.push(format(v)+(percent?"%":"")+" "+(names[k]||k).replace(" %","")+" vs "+label);
   }
  }
 }
 const speed=weaponSpeed(item);
 if(speed>0)stats.push(speed.toFixed(2)+" Weapon speed");
 return stats.join(" · ")||(weaponOnly?"":"Special effect");
}

// Some cached sets list a creature-specific bonus and a permanent stat
// increase on separate lines at the same breakpoint, in either order.
export function matchBonusValues(bonuses,effects){
 const pending=effects.slice();
 const conditional=b=>creatureBonus.test(b.effect)||/when fighting\b/i.test(b.effect);
 return bonuses.map(bonus=>{
  if(conditional(bonus)&&effects.some(e=>e.pieces===bonus.required)&&
     bonuses.some(b=>b.required===bonus.required&&!conditional(b)))return {points:0};
  const index=pending.findIndex(e=>e.pieces===bonus.required);
  return index<0?null:pending.splice(index,1)[0];
 });
}

export function equippedSetBonuses(items,effects=[]){
 const sets=new Map();
 for(const item of items){
  if(!item?.tooltip)continue;
  const set=itemTooltip(item,items).set;
  if(!set)continue;
  const key=item.tooltipSetId||set.name;
  if(!sets.has(key))sets.set(key,{name:set.name,bonuses:new Map(),effects:effects.filter(e=>e.set===Number(key))});
  const group=sets.get(key);
  const values=matchBonusValues(set.bonuses,group.effects);
  for(const [index,bonus] of set.bonuses.entries()){
   if(!bonus.active||group.bonuses.has(bonus.text))continue;
   const active={pieces:bonus.required,text:bonus.effect};
   if(item.tierOne&&[3,5].includes(bonus.required))active.abilityKey="tier"+key+"p"+bonus.required;
   if(values[index])active.value=values[index];
   group.bonuses.set(bonus.text,active);
  }
 }
 return [...sets.values()].filter(set=>set.bonuses.size).map(set=>({
  name:set.name,bonuses:[...set.bonuses.values()].sort((a,b)=>a.pieces-b.pieces)
 }));
}

export function formatTooltipStats(text){
 return String(text).replace(/(^|[\s:])\+(?=\d)/g,"$1");
}

// Tooltip effects can be bare stats or prose, not just "Equip:" lines.
// Use the same classification for all item sources; never color requirements or loot sources.
const tooltipSpecialName="(?:(?:(?:Melee|Ranged|Spell|Physical|Holy|Fire|Frost|Arcane|Nature|Shadow)\\s+)*(?:Attack Power|Spell Power|Spell Damage|Damage and Healing|Healing Power|Healing Done|Hit(?: Chance| Rating)?|Crit(?:ical Strike)?(?: Chance| Rating)?|Haste(?: Rating)?|Expertise(?: Rating)?|Defense(?: Skill| Rating)?|Dodge(?: Chance| Rating)?|Parry(?: Chance| Rating)?|Block Chance|Block Rating|Piercing|Penetration|Weapon Skill)|(?:Mana|Health) (?:per 5|Regeneration)|MP5|HP5|(?:Sword|Axe|Mace|Dagger|Fist Weapon|Polearm|Staff|Bow|Gun|Crossbow|Two-Handed (?:Sword|Axe|Mace)) Skill)";
const numericSpecial=new RegExp("^\\s*(?:[+\\-−]?\\d[\\d,]*(?:\\.\\d+)?\\s*%?\\s+"+tooltipSpecialName+"\\b|"+tooltipSpecialName+"\\s*[:+−-]?\\s*\\d)","i");
export function tooltipStatKind(text){
 const line=String(text??"").trim();
 if(/^(?:Dropped by|Sold by|Drop Chance|Source|Quest Reward|Reward from)\s*:/i.test(line))return "source";
 if(/^(?:Requires\b|Classes\s*:|Races\s*:|Durability\b|Item Level\b|Binds\b|Soulbound\b|Unique\b|Sell Price\s*:|["“])/i.test(line))return "normal";
 if(/^(?:Equip|Use|Chance on hit|Chance on melee hit|Chance on ranged hit|Chance on spell hit|Chance on spellcast|Proc)\s*:/i.test(line)||numericSpecial.test(line))return "special";
 if(/^(?:Restores?|Regenerates?)\s+[+\-−]?\d[\d,]*(?:\.\d+)?\s+(?:mana|health|energy|rage)\s+(?:per|every)\s+\d/i.test(line))return "special";
 if(/^(?:Increases?|Increased|Improves?|Reduces?|Decreases?|Grants?|Adds?|Provides?|Your\s+(?:melee|ranged|spell|attacks?)|When\s+(?:struck|you)|On\s+(?:hit|cast|critical)|Chance\s+to)\b/i.test(line)&&/\b(?:damage|healing|attack power|spell power|critical|hit|haste|expertise|defense|dodge|parry|block|skill|mana|health|resistances?|speed|chance|cooldown|cost|duration|armor|threat|proc)\b/i.test(line))return "special";
 return "normal";
}
// Imported tooltips occasionally put requirements directly after a stat.
// Split these before coloring so class restrictions and source text stay white.
const isTooltipDevNote=line=>/^\s*(?:Full tooltip details not yet verified\.?|(?:Equip:\s*)?Additional effects or conditional bonuses\b)/i.test(line);
export function tooltipDisplayLines(text){
 return String(text??"").split(/\r?\n/).flatMap(line=>{
  if(isTooltipDevNote(line)||/^\s*(?:Item Level\b|Sell Price\s*:|Vendor (?:Price|Value)\s*:)/i.test(line))return [];
  if(/^\s*(?:Dropped by|Sold by|Drop Chance|Source|Quest Reward|Reward from)\s*:/i.test(line))return [line];
  return line.split(/\s+(?=(?:Equip|Use|Chance on hit|Classes|Races|Dropped by|Sold by|Drop Chance)\s*:|Requires (?:Level|[A-Z])\b)/g);
 });
}

// Native item tooltip only: match the supplied WoW reference, preserving signs.
export function nativeTooltipLine(text){
 return String(text??"").replace(/^(\d+(?:\.\d+)?)\s+((?:Strength|Agility|Stamina|Intellect|Spirit|(?:Arcane|Fire|Frost|Nature|Shadow|Holy) Resistance)\b)/i,"+$1 $2");
}
export const tooltipClassColors={Warrior:"#c79c6e",Paladin:"#f58cba",Hunter:"#abd473",Rogue:"#fff569",Priest:"#ffffff",Shaman:"#0070de",Mage:"#69ccf0",Warlock:"#9482c9",Druid:"#ff7d0a"};

// Expand abbreviated passive stats, retaining original native effect text and
// Use / Chance on hit prefixes. Values are taken from the supplied tooltip only.
export function nativeEquipDescription(text){
 const raw=String(text??"").trim();
 if(/^(?:Use|Chance on (?:melee |ranged |spell )?hit|Chance on spellcast|Proc)\s*:/i.test(raw))return raw;
 const line=raw.replace(/^Equip:\s*/i,"");
 const m=line.match(/^([+\-−]?\d+(?:\.\d+)?)(%?)\s+(.+?)\.?$/);
 if(m){
  const [,value,pct,label]=m,v=value.replace(/^\+/,""),n=v+pct,k=label.toLowerCase();
  const descriptions={
   "attack power":"Increases attack power by "+v+".",
   "ranged attack power":"Increases ranged attack power by "+v+".",
   "hit":"Improves your chance to hit by "+n+".",
   "hit chance":"Improves your chance to hit by "+n+".",
   "melee hit":"Improves your chance to hit by "+n+".",
   "spell hit":"Improves your chance to hit with spells by "+n+".",
   "critical strike":"Improves your chance to get a critical strike by "+n+".",
   "critical strike chance":"Improves your chance to get a critical strike by "+n+".",
   "melee crit":"Improves your chance to get a critical strike by "+n+".",
   "spell crit":"Improves your chance to get a critical strike with spells by "+n+".",
   "expertise":"Reduces chance to be Dodged or Parried by "+n+".",
   "defense":"Increased Defense "+v+".",
   "dodge":"Increases your chance to dodge by "+n+".",
   "parry":"Increases your chance to parry by "+n+".",
   "haste":"Increases your attack speed by "+n+".",
   "spell power":"Increases damage and healing done by magical spells and effects by up to "+v+".",
   "spell damage":"Increases spell damage by up to "+v+".",
   "healing":"Increases healing done by up to "+v+".",
   "healing power":"Increases healing done by up to "+v+".",
   "mana per 5 sec":"Restores "+v+" mana per 5 sec.",
   "health per 5 sec":"Restores "+v+" health per 5 sec.",
   "mp5":"Restores "+v+" mana per 5 sec.",
   "hp5":"Restores "+v+" health per 5 sec.",
   "pen":"Your spells pierce "+v+" Magical Resistance.",
   "spell penetration":"Your spells pierce "+v+" Magical Resistance."
  };
  if(descriptions[k])return "Equip: "+descriptions[k];
 }
 return /^Equip:/i.test(raw)?raw:"Equip: "+raw;
}

// Render base attributes and requirements before the green equip/use block.
export function tooltipBodyGroups(text){
 const base=[],effects=[],footer=[];
 let section=base;
 for(const raw of tooltipDisplayLines(text)){
  const line=raw.trim();
  if(!line)continue;
  const kind=tooltipStatKind(line);
  if(kind==="source"||/^["“]/.test(line)){
   footer.push(line);section=footer;
  }else if(kind==="special"){
   effects.push(nativeEquipDescription(line));section=effects;
  }else if(/^(?:[+\-−]?\d[\d,.]*\s+(?:Strength|Agility|Stamina|Intellect|Spirit|Armor|Block|(?:Arcane|Fire|Frost|Nature|Shadow|Holy) Resistance)\b|(?:Requires|Classes:|Races:|Durability|Speed|Item Level)\b|\(?[\d.]+\s+damage per second|[\d.]+\s*[-–]\s*[\d.]+\s+Damage\b)/i.test(line)){
   base.push(line);
  }else section.push(line);
 }
 return [base,effects,footer];
}

// Presentation only: start a new line after a sentence, without splitting
// decimals, existing line breaks or common abbreviations within a sentence.
export function tooltipSentenceBreaks(text){
 return String(text??"").replace(/\.[ \t]+(?=\S)/g,(match,offset,source)=>{
  const before=source.slice(0,offset+1);
  const after=source.slice(offset+match.length);
  if(/\b(?:vs|e\.g|i\.e|Mr|Mrs|Dr|No|St|lvl)\.$/i.test(before))return match;
  if(/\b(?:sec|min|hr|yd|approx|etc)\.$/i.test(before)&&/^[a-z0-9]/.test(after))return match;
  return ".\n";
 });
}

// Compact EP-only comparison tooltip. Power, EHP and DPS are signed
// differences versus the current equipped set.
export function epTooltipText({value,damage,comparison,powers=[],ehp=null},format=String){
 const signed=(n,formatter=format)=>(n>0?"+":n<0?"−":"")+formatter(Math.abs(n));
 const lines=["Equivalency Points :-",signed(value)+" EP"];
 if(ehp?.every(Number.isFinite)){
  lines.push("","Effective Health","EHP : "+signed(Math.round(ehp[0])),"EHP VS lvl 63 : "+signed(Math.round(ehp[1])));
 }
 const order={"SP":0,"Holy SP":1,"Nature SP":2,"Fire SP":3,"AP":4,"Ranged AP":5};
 const offensive=powers.filter(([,amount])=>amount!==0).slice().sort(([a],[b])=>(order[a]??9)-(order[b]??9));
 if(Number.isFinite(damage)||offensive.length){
  lines.push("","Est DPS and offensive stats");
  if(Number.isFinite(damage))lines.push(signed(damage,n=>n.toFixed(1))+" Est. DPS vs "+comparison);
  if(offensive.length)lines.push(offensive.map(([label,amount])=>signed(amount)+" "+label).join(" , "));
 }
 return lines.join("\n");
}

// Keep arbitrary decimal input valid while the arrows adjust by exactly 0.1.
export function stepWeight(value,direction,max){
 const n=Number.isFinite(value)?value:0;
 return Math.min(max,Math.max(0,Number((n+Math.sign(direction)*0.1).toPrecision(15))));
}

// Compare whole source names so similarly named quests and locations stay distinct.
function sourceParts(label){
 return new Set(label.toLowerCase().replace(/\s+/g," ").replace(/[\u2019\u2018]/g,"'")
  .replace(/\b(honored|revered|exalted|friendly|neutral) with /g,"$1 \u00b7 ")
  .replace(/:\s*requires\s+/g," \u00b7 ").replace(/\s+vendor:\s*$/,"")
  .split(/[\u00b7()\/]|\s+-\s+|\s+or\s+/).map(part=>part.trim().replace(/^the\s+|[,.:]+$/g,"")).filter(Boolean));
}
function groupSourceLabels(labels){
 const groups=new Map();
 for(const label of labels){
  const detail=label.match(/^(.+?)\s+\u00b7\s+(.+)$/)||label.match(/^(.+?)\s+\(([^()]+)\)$/);
  const name=detail?detail[1]:label;
  if(!groups.has(name))groups.set(name,{label,details:new Set()});
  if(detail)groups.get(name).details.add(detail[2]);
 }
 return [...groups].map(([name,{label,details}])=>{
  if(details.size<2)return label;
  const both=details.delete("both factions");
  return name+" \u00b7 "+[...details].join(" / ")+(both?" (both factions)":"");
 });
}
function dropRoute(entry){
 return entry.type==="Dungeon"||entry.type==="Raid";
}
function bossSourceLabel(label){
 const parts=label.split(/\s*\u00b7\s*/);
 return parts.length===2&&!/^(?:trash|multiple NPCs|multiple bosses|various bosses)$/i.test(parts[1])?parts[1]+" - "+parts[0]:label;
}
function tooltipSourceLines(item,lines){
 const labels=item.routes?.length?item.routes:(item.sourceLabels||[]).map((label,index)=>({label,type:item.sourceTypes?.[index]}));
 const entries=labels.filter(r=>r.label).flatMap(r=>r.label.split(/(?<=\))\s+\/\s+(?=[^/]+\()/).map(label=>({type:r.type,label:label.trim(),parts:sourceParts(label)})));
 // Upstream bossNames is a list of bosses, not a parallel array of locations.
 // Pair a boss with a dungeon only when the item has one possible instance,
 // or when a reviewed route already contains that exact boss/location pair.
 const bossNames=[...new Set((item.bossNames||[]).filter(b=>typeof b==="string"&&b.trim()).map(b=>b.trim()))];
 const structured=(item.sourceLabels||[]).map((label,index)=>({label,type:item.sourceTypes?.[index]}));
 const allDropRoutes=[...structured,...labels].filter(r=>dropRoute(r)&&r.label);
 const instances=new Map();
 for(const route of allDropRoutes){
  const location=route.label.split(/\s*\u00b7\s*/)[0].trim();
  if(location)instances.set(location.toLowerCase(),{label:location,type:route.type});
 }
 const hasOtherDrop=[...structured,...labels].some(r=>r.type==="Drop"||r.type==="WorldBoss");
 for(const boss of bossNames){
  const parts=sourceParts(boss);
  const matched=entries.some(entry=>dropRoute(entry)&&entry.label.includes("\u00b7")&&[...parts].every(part=>sourceParts(entry.label.split(/\s*\u00b7\s*/)[1]).has(part)));
  if(matched)continue;
  if(instances.size===1&&!hasOtherDrop){
   const {label:location,type}=instances.values().next().value;
   const label=location+" \u00b7 "+boss;
   entries.push({type,label,parts:sourceParts(label)});
  }else if(!entries.some(entry=>[...parts].every(part=>entry.parts.has(part)))){
   // Preserve a known boss without claiming an unverified dungeon pairing.
   entries.push({type:"Boss",label:boss,parts});
  }
 }
 const sources=entries.filter((entry,index)=>entry.parts.size&&!entries.some((other,n)=>
  (other.parts.size>entry.parts.size||other.parts.size===entry.parts.size&&n<index)&&
  [...entry.parts].every(part=>other.parts.has(part))));
 const locations=entries.filter(entry=>dropRoute(entry)&&!entry.label.includes("\u00b7"));
 const uniqueLocations=[...new Set(locations.map(entry=>entry.label))];
 const used=new Set();
 const seen=new Set(),seenChances=new Set();
 const body=[];
 let lastDrop="";
 for(let line of lines){
  // Sell price is not useful for equipment planning; leave acquisition and drop chances intact.
  if(/^Sell Price\s*:/i.test(line))continue;
  line=line.replace(/\s*Sell Price:\s*(?:\d+\s*)+(?=$|(?:Dropped by|Sold by|Drop Chance):)/i,"").trim();
  if(/^Drop Chance:/i.test(line)){
   const key=lastDrop+":"+line.toLowerCase();
   if(!seenChances.has(key)){body.push(line);seenChances.add(key);}
   continue;
  }
  const match=line.match(/^(Dropped by|Sold by):\s*(.+)$/i);
  if(!match){body.push(line);continue;}
  const names=sourceParts(match[2]);
  const isDrop=match[1].toLowerCase()==="dropped by";
  const source=sources.find(entry=>[...names].every(name=>entry.parts.has(name)));
  let rendered=line;
  if(source){
   used.add(source);
   const parts=source.label.split(/\s*\u00b7\s*/);
   if(isDrop&&parts.length===2&&[...names].every(name=>sourceParts(parts[1]).has(name)||sourceParts(parts[0]).has(name))){
    rendered="Dropped by: "+bossSourceLabel(source.label);
   }else if(source.parts.size!==names.size){
    if(parts.length===2&&parts[1].toLowerCase()===match[2].toLowerCase())rendered=line+" ("+parts[0]+")";
    else rendered=source.label;
   }
  }else if(isDrop&&uniqueLocations.length===1){
   // Some cache entries provide just the dungeon route and the boss in the tooltip.
   const location=uniqueLocations[0];
   const locationEntries=sources.filter(entry=>entry.label===location);
   if(locationEntries.length){
    const qualified=sourceParts(match[2]).has(location.toLowerCase());
    if(qualified){
     // Normalize an already qualified raw source without repeating the dungeon.
     const suffix=match[2].match(/^(.+?)\s+\(([^()]+)\)$/);
     if(suffix&&suffix[2].toLowerCase()===location.toLowerCase())rendered="Dropped by: "+suffix[1]+" - "+location;
    }else rendered="Dropped by: "+match[2]+" - "+location;
    locationEntries.forEach(entry=>used.add(entry));
   }
  }
  if(isDrop)lastDrop=rendered.toLowerCase();
  const key=rendered.toLowerCase();
  if(!seen.has(key)){body.push(rendered);seen.add(key);}
 }
 const remaining=sources.filter(entry=>!used.has(entry)).map(entry=>dropRoute(entry)?bossSourceLabel(entry.label):entry.label);
 const token=item.tierOneToken;
 if(token){
  const tokenSources=token.raidTBD?[]:groupSourceLabels(remaining);
  tokenSources.push(token.name,token.quest+" · "+token.zone,"Loren Ravenlock · Mount Hyjal");
  if(token.raidTBD)tokenSources.push("Token drop location unknown");
  return {lines:body,sources:tokenSources};
 }
 return {lines:body,sources:groupSourceLabels(remaining)};
}

// Reviewed guide summaries are not native tooltips. Render known fields in
// game order without inventing bind type, durability, weapon damage or procs.
export function isCompactTooltip(item){
 const rows=String(item.tooltip||"").split(/\r?\n/);
 return rows[0]===item.name&&/^Item Level \d+$/.test(rows[1]||"")&&
  (rows[2]?.includes(" · ")||rows[2]===item.slot)&&
  rows.slice(3).some(l=>/^\d+(?:\.\d+)?%?\s+(?:Healing|Spell Damage|DPS|Hit|Critical Strike|Expertise|Defense|Attack Power|Armor|Stamina|Strength|Agility|Intellect|Spirit)\b|^Equip: Additional effects or conditional bonuses/i.test(l));
}
export function nativeTooltipText(item){
 if(!isCompactTooltip(item))return item.tooltip||"";
 const rows=item.tooltip.split(/\r?\n/),header=rows[2].replace(/\s+·\s+/g," ")+(rows[2]===item.slot&&item.slot==="Relic"?(" "+({Paladin:"Libram",Shaman:"Totem",Druid:"Idol"}[item.classes?.length===1?item.classes[0]:""]||"")).trimEnd():"");
 const armor=[],attributes=[],damage=[],effects=[],other=[];
 let healing=null,spell=null;
 const resist={arcaneRes:"Arcane Resistance",fireRes:"Fire Resistance",frostRes:"Frost Resistance",natureRes:"Nature Resistance",shadowRes:"Shadow Resistance"};
 const school={arcanePower:"Arcane",firePower:"Fire",frostPower:"Frost",naturePower:"Nature",shadowPower:"Shadow",holyPower:"Holy"};
 for(const line of rows.slice(3)){
  if(isTooltipDevNote(line))continue;
  const m=line.match(/^([+-]?\d+(?:\.\d+)?)(%?)\s+(.+)$/);
  if(!m){if(/^Speed\s/.test(line))damage.push(line);else if(line)other.push(line);continue;}
  const [,v,p,k]=m,n=v+p;
  if(k==="Armor"||k==="Block Value"){armor.push(v+" "+(k==="Block Value"?"Block":k));continue;}
  if(k==="DPS"){damage.push("("+v+" damage per second)");continue;}
  if(/^(Strength|Agility|Stamina|Intellect|Spirit)$/.test(k)||resist[k]){attributes.push(v+" "+(resist[k]||k));continue;}
  if(k==="Healing"){healing=v;continue;}
  if(k==="Spell Damage"){spell=v;continue;}
  const effect={
   "Attack Power":"Increases attack power by "+v+".",
   "Hit":"Improves your chance to hit by "+n+".",
   "Critical Strike":"Improves your chance to get a critical strike by "+n+".",
   "Expertise":"Reduces chance to be Dodged or Parried by "+n+".",
   "Defense":"Increased Defense "+v+".",
   "Dodge":"Increases your chance to dodge by "+n+".",
   "Parry":"Increases your chance to parry by "+n+".",
   "pen":"Your spells pierce "+v+" Magical Resistance.",
   "Mana per 5 sec":"Restores "+v+" mana per 5 sec.",
   "Health per 5 sec":"Restores "+v+" health per 5 sec."
  }[k]||(school[k]?"Increases "+school[k]+" spell damage by "+v+".":null);
  if(effect)effects.push("Equip: "+effect);else other.push(line);
 }
 if(healing!==null&&spell!==null&&healing===spell)effects.push("Equip: Increases damage and healing done by magical spells and effects by up to "+spell+".");
 else {
  if(healing!==null)effects.push("Equip: Increases healing done by up to "+healing+".");
  if(spell!==null)effects.push("Equip: Increases spell damage by up to "+spell+".");
 }
 const speed=damage.filter(l=>/^Speed /.test(l)),dps=damage.filter(l=>!/^Speed /.test(l));
 const classes=Array.isArray(item.classes)&&item.classes.length>0&&item.classes.length<9?["Classes: "+item.classes.join(", ")]:[];
 const requires=Number(item.requiredLevel)>0?["Requires Level "+item.requiredLevel]:[];
 return [rows[0],rows[1],header,...speed,...dps,...armor,...attributes,...classes,...requires,...effects,...other].join("\n");
}

const setHeader=/^(.+?)\s+\(\d+\/(\d+)\)(?:[ \t]+(.*))?$/;
export function itemTooltip(item,equipped){
 const {lines,sources}=tooltipSourceLines(item,nativeTooltipText(item).split(/\r?\n/).map(line=>line.trim()).filter(line=>!/^Item Level\s+\d+\s*$|^Vendor (?:Price|Value)\s*:/i.test(line)));
 if(lines[0]===item.name)lines.shift();
 const body=[],header=[];
 const binding=/\b(?:Binds when (?:picked up|equipped|used)|Soulbound|Binds to account)\b/i;
 let bind="",slot=item.slot,type=item.armor||item.weapon||"",inHeader=true;
 for(let line of lines){
  if(inHeader){
   line=line.replace(/^Item Level\s+\d+\s*/i,"");
   const match=line.match(binding);
   if(match){bind=match[0];line=line.replace(bind,"").trim();}
   if(!line)continue;
   const slotAt=item.slot&&line.match(/(?:^|\s)(Head|Neck|Shoulder|Back|Chest|Robe|Wrist|Hands|Waist|Legs|Feet|Finger|Trinket|Two-Hand|One-Hand|Main Hand|Off Hand|Ranged|Thrown|Relic|Shield|Libram|Idol|Totem)(?:\s+([\w -]+))?$/i);
   if(slotAt){
    const prefix=line.slice(0,slotAt.index).trim();
    if(prefix)header.push(prefix);
    slot=slotAt[1];type=slotAt[2]||type;
    inHeader=false;continue;
   }
   if(/^(?:Unique\b|Crafted$|Sanctified$)/.test(line)){header.push(line);continue;}
   inHeader=false;
  }
  body.push(line);
 }
 while(body.length&&!body[0])body.shift();
 const index=body.findIndex(line=>setHeader.test(line));
 if(index<0)return {bind,slot,type,header,sources,body};
 const [_,name,total,first]=body[index].match(setHeader);
 const tail=body.slice(index+1);
 const names=first?[first]:[];
 while(names.length<Number(total)&&tail.length){
  if(/^\(\d+\)\s*Set|^Sell Price:|^Dropped by:/i.test(tail[0]))break;
  const line=tail.shift();if(line)names.push(line);
 }
 const members=item.setMembers?.length===Number(total)?item.setMembers:names.map(name=>({name,ids:[]}));
 const unidentified=new Map();
 const pieces=members.map(member=>({name:member.name,equipped:false}));
 for(const piece of equipped){
  if(!piece)continue;
  if(item.tooltipSetId&&piece.tooltipSetId&&item.tooltipSetId!==piece.tooltipSetId)continue;
  // A related ID can itself be the primary ID of another piece in the set.
  let index=members.findIndex(member=>piece.id!=null&&member.ids[0]===piece.id);
  if(index<0)index=members.findIndex(member=>member.ids.includes(piece.id));
  if(index<0&&piece.tooltip?.split("\n").some(line=>line.trim().match(setHeader)?.[1]===name)){
   index=members.findIndex(member=>member.name===piece.name);
  }
  if(index<0&&item.tooltipSetId&&item.tooltipSetId===piece.tooltipSetId){
   // Some upstream armor rosters only identify a piece as "Item #...".
   const key=piece.id??piece.name;
   index=unidentified.get(key)??members.findIndex((member,n)=>/^Item #\d+$/.test(member.name)&&!pieces[n].equipped);
   if(index>=0)unidentified.set(key,index);
  }
  if(index>=0)pieces[index]={name:piece.name,equipped:true};
 }
 const count=pieces.filter(piece=>piece.equipped).length;
 const bonuses=[];
 while(tail.length){
  if(!tail[0]){tail.shift();continue;}
  const bonus=tail[0].match(/^\((\d+)\)\s*Set\s*:\s*(.*)/i);
  if(!bonus)break;
  const required=Number(bonus[1]);
  bonuses.push({text:tail.shift(),effect:bonus[2].trim(),required,active:count>=required});
 }
 return {bind,slot,type,header,sources,body:body.slice(0,index),set:{name,total:Number(total),count,pieces,bonuses},tail};
}
