import {createNode as node} from "./ui.c8fae21dd9f2.mjs";
import {editorButton as button,editorField,simHoverTooltip,simIcon} from "./simulation-editor-controls.c8fae21dd9f2.mjs";

const buffGroups=[
 ["Raid buffs","Attributes & health",["greaterBlessingOfKings","campFishBowl","markOfTheWild","campEnchantedLute","powerWordFortitude",
  "campFirstAidKit","arcaneIntellect","campIncenseCandle","prayerOfSpirit","campFactionBanner"]],
 ["Raid buffs","Weapon & attack power",["battleShout","furiousHowl","greaterBlessingOfMight","campLodestone","trueshotAura","strengthOfEarthTotem",
  "campSharpeningWheel","graceOfAirTotem","windfuryTotem","flametongueTotem"]],
 ["Raid buffs","Critical strikes",["leaderOfThePack","moonkinAura","campChair"]],
 ["Raid buffs","Mana & cooldowns",["greaterBlessingOfWisdom","campManaWell","innervates","powerInfusions"]],
 ["Raid buffs","Resistance & protection",["shadowProtection","shadowResistanceAura","fireResistanceAura","fireResistanceTotem",
  "frostResistanceAura","frostResistanceTotem","natureResistanceTotem","aspectOfTheWild","thorns"]],
 ["Party buffs","Auras & totems",["bloodPact","devotionAura","concentrationAura","retributionAura","manaSpringTotem","manaTideTotems","stoneskinTotem"]],
 ["Party buffs","Atiesh & other effects",["atieshMage","atieshWarlock","atieshDruid","atieshPriest","darkInspiration","admiralsHat","headmastersCharge"]]
];

const debuffGroups=[
 ["Enemy debuffs","Major armor reduction",["sunderArmor","exposeArmor"]],
 ["Enemy debuffs","Minor armor reduction",["faerieFire","curseOfRecklessness","dustCloud","armorShatter","punctureArmor"]],
 ["Enemy debuffs","Spell vulnerability & Judgements",["curseOfElements","judgementOfTheCrusader","judgementOfLight","judgementOfWisdom"]],
 ["Enemy debuffs","Attack power reduction",["demoralizingShout","demoralizingRoar","demoralizingScreech","hexOfWeakness","vindication","curseOfWeakness"]],
 ["Enemy debuffs","Attack speed & hit reduction",["thunderClap","thunderfury","insectSwarm","scorpidSting"]],
 ["Enemy debuffs","Physical damage",["huntersMark","giftOfArthas"]]
];

const strongestGroups=[
 ["greaterBlessingOfKings","campFishBowl"],["markOfTheWild","campEnchantedLute"],["powerWordFortitude","campFirstAidKit"],
 ["arcaneIntellect","campIncenseCandle"],["prayerOfSpirit","campFactionBanner"],["battleShout","furiousHowl"],
 ["greaterBlessingOfMight","campLodestone"],["strengthOfEarthTotem","campSharpeningWheel"],
 ["greaterBlessingOfWisdom","campManaWell"],["leaderOfThePack","moonkinAura","campChair"]
];
const tristates=["TristateEffectMissing","TristateEffectRegular","TristateEffectImproved"];

function statesFor(aura){
 if(aura.kind==="Boolean")return ["Off","On"];
 if(aura.kind==="Tristate")return ["Off","Regular","Improved"];
 return ["Off",...(aura.ranks??Array.from({length:aura.max},(_,index)=>String(index+1)))];
}

export function simulationAuraEditor({metadata,draft,debuffs,role}){
 const groups=debuffs?debuffGroups:buffGroups;
 const scopes=debuffs?["debuffs"]:["raidBuffs","playerBuffs","partyBuffs"];
 const rows=new Map();
 for(const scope of scopes)for(const aura of metadata.auras[scope])rows.set(aura.field,{...aura,scope});
 const root=node("div",{class:"sim-aura-editor"});
 const tips=new Map();
 const refreshTooltip=simHoverTooltip(root,"sim-aura-tooltip",anchor=>tips.get(anchor.dataset.simTooltip)?.());
 root.append(node("p",{class:"sim-adv-help",text:"Click an icon to toggle it or advance to the next rank. Right-click or press − to step back."}));

 function renderEffect(aura){
  const {field,label,kind,scope,variants=[]}=aura;
  const values=draft[scope];
  const names=statesFor(aura);
  const index=()=>{
   const value=values[field];
   return (kind==="Tristate"&&typeof value==="string"?tristates.indexOf(value):Number(value))||0;
  };
  const read=()=>Math.min(names.length-1,Math.max(0,index()));
  function write(state){
   values[field]=kind==="Boolean"?Boolean(state):kind==="Tristate"?tristates[state]:state;
   for(const paint of updates)paint();
   refreshTooltip();
  }
  const updates=[];
  const effectTiles=[];
  const tile=(name,choice)=>{
   const id="sim-"+scope+"-"+field+(choice?"-"+choice:"");
   const advance=delta=>{
    if(choice){
     if(read()===choice)write(0);
     else if(delta>0)write(choice);
    }else write((read()+delta+names.length)%names.length);
   };
   const control=button("",()=>advance(1),{id,class:"sim-aura-tile","data-sim-tooltip":id,"aria-label":name});
   control.addEventListener("contextmenu",event=>{event.preventDefault();advance(-1);});
   control.addEventListener("keydown",event=>{if(event.key==="-"||event.key==="Delete"){event.preventDefault();advance(-1);}});
   const variant=()=>variants[(choice??Math.max(1,read()))-1]??variants[0];
   const extra=field==="thorns"?rows.get("thornsSpellPower"):field==="retributionAura"?rows.get("retributionAuraSpellPower"):null;
   const power=extra?editorField(id+"-power",extra.label,node("input",{id:id+"-power",type:"number",min:0,step:"any",
    value:values[extra.field]??0,onInput:event=>{values[extra.field]=event.target.value===""?0:event.target.valueAsNumber;}})):null;
   const paint=()=>{
    const active=choice?read()===choice:read()>0;
    control.setAttribute("aria-pressed",String(active));
    control.replaceChildren(simIcon(variant()?.icon),node("span",{class:"sim-aura-label"},[
     node("strong",{text:name}),node("small",{text:choice?(active?"Active":"Off"):names[read()]})]));
    if(power)power.hidden=!active;
   };
   updates.push(paint);paint();
   tips.set(id,()=>{
    const text=(kind==="Tristate"?variants[0]:variant())?.text;
    const peers=strongestGroups.find(group=>group.includes(field));
    return [node("strong",{class:"sim-hover-name",text:name}),
     node("div",{text:choice?(read()===choice?"Active":"Off"):names[read()]}),
     ...(text?[node("div",{class:"sim-hover-effect",text})]:[]),
     ...(peers?[node("small",{class:"sim-hover-issue",text:"Only the strongest effect in this group applies."})]:[])];
   });
   return power?node("div",{class:"sim-aura-tile-settings"},[control,power]):control;
  };
  if(field==="punctureArmor"){
   for(let rank=1;rank<names.length;rank++)effectTiles.push(tile("Puncture Armor · "+names[rank],rank));
  }else effectTiles.push(tile(label));
  return effectTiles;
 }

 const sections=new Map();
 const taken=new Set();
 function addGroup(section,title,fields){
  const effects=fields.flatMap(id=>{
   const aura=rows.get(id);
   if(!aura||aura.kind==="Number"||id==="retributionAura"&&role!=="tank"&&!draft.partyBuffs[id])return [];
   taken.add(id);
   return renderEffect(aura);
  });
  if(!effects.length)return;
  if(!sections.has(section)){
   const cards=node("div",{class:"sim-aura-cards"});
   sections.set(section,cards);
   root.append(node("section",{class:"sim-aura-section"},[node("h3",{text:section}),cards]));
  }
  const tiles=node("div",{class:"sim-aura-tiles"},effects);
  sections.get(section).append(node("div",{class:"sim-aura-card"},[node("h4",{text:title}),tiles]));
 }
 for(const [section,title,fields] of groups)addGroup(section,title,fields);
 for(const scope of scopes){
  const fields=[...rows.values()].filter(aura=>aura.scope===scope&&!taken.has(aura.field)).map(aura=>aura.field);
  addGroup(debuffs?"Enemy debuffs":scope==="partyBuffs"?"Party buffs":"Raid buffs","Other effects",fields);
 }
 return [root];
}
