import {createNode as node} from "./ui.da61776bd8db.mjs";
import {editorButton as button,simHoverTooltip,simIcon} from "./simulation-editor-controls.da61776bd8db.mjs";
import {simConsumeFields,simConsumeOptions} from "./simulation-config.da61776bd8db.mjs";
import {orderSimConsumables} from "./simulation-consumable-order.da61776bd8db.mjs";

const sections=[
 ["Potions",4,["resourcePotId","defensivePotId","offensivePotId","potions"]],
 ["Runes, gems & utility",1153,["conjuredId","conjuredItems"]],
 ["Explosives",24,["explosiveId","sideExplosives"]],
 ["Food, flasks & elixirs",0,["foodId","flaskId","elixirIds","extraIds"]]
];

const cooldownNames={4:"Potions",24:"Explosives",28:"Trinkets",59:"Drinks",79:"Oils",103:"Blasted Lands buffs",1153:"Runes, gems & utility",2593:"Elixirs"};
const cooldownText=({ms})=>ms>=60000?ms/60000+" min":ms/1000+" sec";

const liveTooltips=new Map();
function readItemTooltip(id){
 return fetch("https://nether.wowhead.com/forever/tooltip/item/"+id,{credentials:"omit",signal:AbortSignal.timeout(5000)})
  .then(response=>response.ok?response.json():null).then(data=>{
   if(!data?.tooltip||typeof data.tooltip!=="string")return null;
   const template=node("template");
   template.innerHTML=data.tooltip;
   template.content.querySelectorAll("script,style,noscript,.whtt-sellprice").forEach(element=>element.remove());
   template.content.querySelectorAll("br").forEach(element=>element.replaceWith("\n"));
   const lines=[...template.content.querySelectorAll("td")].flatMap(cell=>cell.textContent.split("\n"))
    .map(line=>line.replace(/\s+/g," ").trim()).filter(line=>line&&line!==data.name&&
     !/^(?:Sell Price|Max(?:imum)?\s+Stacks?|Stack Size)\b/i.test(line));
   return lines.length?{quality:data.quality,lines}:null;
  }).catch(()=>null);
}

const qualities=["#aaa","#fff","#1eff00","#62a9ff","#c184f4","#ff9a36","#e6cc80"];
// The draughts require a battleground. The runeshard signals a quest NPC.
const unavailableInEncounter=new Set([17348,17349,17351,17352,276145]);
const localLines=info=>{
 if(!info)return [];
 return [info.level&&"Item Level "+info.level,({1:"Binds when picked up",2:"Binds when equipped",3:"Binds when used"})[info.bind],
  info.unique===1?"Unique":info.unique>1?"Unique ("+info.unique+")":"",info.requiredLevel&&"Requires Level "+info.requiredLevel,
  ...info.effects.map(({trigger,text,cooldown})=>{
   const label=({0:"Use",1:"Equip",2:"Chance on hit"})[trigger];
   const time=cooldown>=60000?cooldown/60000+" min":cooldown/1000+" sec";
   return (label?label+": ":"")+text+(cooldown>=1000?" ("+time+" cooldown)":"");
  }),info.flavor].filter(Boolean);
};

export function simulationConsumablesEditor({metadata,player,classId,race,value,equipment,order}){
 const db=new Map(metadata.consumables.map(item=>[item.id,item]));
 const available=new Map();
 const fields=new Map(simConsumeFields.map(field=>[field[0],field]));
 const professions=new Map(metadata.apl.enums.Profession??[]);
 const raceId=new Map(metadata.apl.enums.Race??[]).get("Race"+race.replace(/[^A-Za-z]/g,""));
 const name=id=>db.get(id)?.name??metadata.items[id]??"Item #"+id;
 const ranks=new Map([1,2].map(index=>{
  const profession=player["profession"+index];
  return [professions.get(profession)??profession,player["prof"+index+"Rank"]||300];
 }));
 const slots=new Map();
 let picker=null;
 const root=node("div");
 const refreshTooltip=simHoverTooltip(root,"sim-consumable-tooltip",anchor=>{
  const id=Number(anchor.dataset.simTooltip),item=db.get(id),info=item?.tooltip;
  if(!liveTooltips.has(id)){
   const entry={data:null};liveTooltips.set(id,entry);
   readItemTooltip(id).then(data=>{entry.data=data;if(root.isConnected)refreshTooltip();});
  }
  const live=liveTooltips.get(id).data;
  const title=node("strong",{class:"sim-hover-name",text:name(id)});
  title.style.color=qualities[live?.quality??info?.quality]??qualities[1];
  const lines=[...(live?.lines??localLines(info))];
  if(item?.sharedCooldown){
   const cd=item.sharedCooldown,label=cooldownNames[cd.category];
   lines.push("Shared cooldown · "+cooldownText(cd)+(label?" · "+label:""));
  }
  return [node("div",{class:"sim-hover-item"},[simIcon(metadata.itemIcons[id]),title]),
   ...lines.map(text=>node("div",{class:/^(Use|Equip|Chance on hit):/.test(text)?"sim-hover-effect":"",text}))];
 });
 const isExplosive=id=>db.get(id)?.type===5;
 const extraField=key=>key==="extraIds"||key==="sideExplosives";
 const belongsTo=(key,id)=>isExplosive(id)===(key==="sideExplosives");
 function chosen(key){
  if(extraField(key))return (value.extraIds??[]).filter(id=>belongsTo(key,id));
  const active=value[key];
  return Array.isArray(active)?active:active?[active]:[];
 }
 function writeMany(key,ids){
  if(extraField(key))value.extraIds=[...(value.extraIds??[]).filter(id=>!belongsTo(key,id)),...ids];
  else value[key]=ids;
 }
 function conflict(key,item){
  if(!item?.groupKey)return;
  for(const other of ["foodId","elixirIds","extraIds"]){
   if(other===key)continue;
   const keep=chosen(other).filter(id=>db.get(id)?.groupKey!==item.groupKey);
   if(Array.isArray(value[other]))writeMany(other,keep);
   else if(value[other]&&!keep.length)value[other]=0;
  }
 }
 function apply(key,id){
  const field=fields.get(key),many=field[4];
  if(!many){
   if(id&&key==="foodId")conflict(key,db.get(id));
   if(id&&key==="conjuredId"&&chosen("conjuredItems").includes(id))writeMany("conjuredItems",chosen("conjuredItems").filter(other=>other!==id));
   if(id&&key==="explosiveId"&&chosen("sideExplosives").includes(id))writeMany("sideExplosives",chosen("sideExplosives").filter(other=>other!==id));
   value[key]=id;
  }
  else{
   const active=new Set(chosen(key));
   if(!id)active.clear();
   else if(active.has(id))active.delete(id);
   else{
    const item=db.get(id);
    if(key==="elixirIds"||key==="extraIds"){
     conflict(key,item);
     for(const previous of active)if(item.groupKey&&db.get(previous)?.groupKey===item.groupKey)active.delete(previous);
    }
    active.add(id);
   }
   writeMany(key,[...active]);
  }
  for(const slot of slots.keys())paint(slot);
  refreshTooltip();
 }
 function allowed(item,key){
  if(unavailableInEncounter.has(item.id)||item.id===14894&&equipment?.neck!==1315)return false;
  if((item.tooltip?.requiredLevel??0)>60)return false;
  if(item.requiredProfession&&(ranks.get(item.requiredProfession)??0)<(item.reqProfRank||1))return false;
  if(item.raceAllowlist?.length&&!item.raceAllowlist.includes(raceId))return false;
  if(/^(mh|oh)/.test(key)){
   const hand=key.startsWith("mh")?"main":"off";
   const weapon=metadata.weapons[equipment?.[hand]];
   if(!weapon)return false;
   const matches=(mask,bit)=>!mask||(bit!=null&&Boolean(mask&(1<<bit)));
   if(!matches(item.weaponSubclassMask,weapon.subclass)||!matches(item.weaponInventoryTypeMask,weapon.inventory))return false;
  }
  return true;
 }
 function availableFor(key){
  if(!available.has(key))available.set(key,simConsumeOptions(metadata.consumables,fields.get(key),classId).filter(item=>allowed(item,key)));
  return available.get(key);
 }
 function paint(key){
  const {slot,items,label,hand}=slots.get(key),active=chosen(key);
  const text=active.length===1?name(active[0]):active.length?active.length+" selected":"None";
  slot.replaceChildren(simIcon(metadata.itemIcons[active[0]]),node("span",{},[node("strong",{text:label}),node("small",{text})]));
  if(active.length===1)slot.dataset.simTooltip=active[0];
  else delete slot.dataset.simTooltip;
  items.replaceChildren(...(active.length>1?active.map(id=>button("",()=>slot.click(),{class:"sim-consume-chip",
   "data-sim-tooltip":id,"aria-label":name(id)})):[]));
  for(const [index,chip] of [...items.children].entries())chip.append(simIcon(metadata.itemIcons[active[index]]));
  items.hidden=active.length<2;
  slot.setAttribute("aria-label",[hand,label,text].filter(Boolean).join(" · "));
 }
 function openPicker(key,region){
  if(picker?.key===key){closePicker();return;}
  closePicker(false);
  const {slot,label,hand}=slots.get(key),field=fields.get(key),many=field[4];
  const primary=key==="conjuredItems"?value.conjuredId:key==="sideExplosives"?value.explosiveId:0;
  let choices=availableFor(key).filter(item=>item.id!==primary);
  for(const id of chosen(key))if(!choices.some(item=>item.id===id))choices.push({id,name:name(id),retained:true});
  const speed=metadata.weapons[equipment?.[key.startsWith("oh")?"off":"main"]]?.speed;
  choices=orderSimConsumables(choices,key,{...order,weaponSpeed:speed});
  const nameCounts=new Map();
  for(const item of choices)nameCounts.set(item.name,(nameCounts.get(item.name)??0)+1);
  const heading=node("strong",{text:[hand,label].filter(Boolean).join(" · ")});
  const list=node("div",{class:"sim-choice-list"});
  const search=node("input",{type:"search",placeholder:"Search "+label.toLowerCase(),"aria-label":"Search "+label,onInput:draw});
  const panel=node("div",{class:"sim-consume-picker",id:"sim-consume-picker"},[
   node("div",{class:"sim-adv-talent-bar"},[heading,button("Done",()=>closePicker())]),search,list
  ]);
  region.append(panel);picker={key,panel,slot};slot.setAttribute("aria-expanded","true");
  function draw(){
   const active=new Set(chosen(key)),query=search.value.trim().toLowerCase();
   const items=choices.filter(item=>item.name.toLowerCase().includes(query)||item.groupName?.toLowerCase().includes(query));
   const results=items.map(item=>{
    const selected=active.has(item.id);
    const label=item.retained?item.name+" (unavailable for this setup)":item.name;
    const choice=button("",()=>{
     apply(key,item.id);
     if(!many)closePicker();
     else{draw();list.querySelector(`[data-consume-id="${item.id}"]`)?.focus({preventScroll:true});}
    },{class:"sim-consume-choice","data-consume-id":item.id,"data-sim-tooltip":item.id,"aria-pressed":selected});
    const detail=nameCounts.get(item.name)>1?item.tooltip?.effects[0]?.text:"";
    choice.append(simIcon(metadata.itemIcons[item.id]),node("span",{class:"sim-consume-choice-name"},[node("strong",{text:label}),
     ...(detail?[node("small",{text:detail})]:[])]));
    if(item.groupName)choice.append(node("small",{class:"sim-consume-choice-category",text:item.groupName}));
    return {item,choice};
   });
   const grouped=[];
   if(key==="extraIds"){
    const groups=new Map();
    for(const {item,choice} of results){
     const cd=item.sharedCooldown;
     const name=cd?(cooldownNames[cd.category]??"Shared cooldown")+" · "+cooldownText(cd):"Independent use";
     if(!groups.has(name))groups.set(name,[]);
     groups.get(name).push(choice);
    }
    for(const [name,options] of groups)grouped.push(node("div",{class:"sim-consume-choice-group",role:"group","aria-label":name},[
     node("strong",{text:name}),...options]));
   }else for(const {choice} of results)grouped.push(choice);
   list.replaceChildren(button(many?"Clear selections":"None",()=>{apply(key,0);if(many)draw();else closePicker();}),
    ...(grouped.length?grouped:[node("p",{class:"sim-adv-help",text:"No matching consumables."})]));
   refreshTooltip();
  }
  panel.addEventListener("keydown",event=>{
   if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closePicker();}
  });
  draw();search.focus();
 }
 function closePicker(focus=true){
  if(!picker)return;
  const {panel,slot}=picker;picker=null;panel.remove();slot.setAttribute("aria-expanded","false");
  if(focus)slot.focus({preventScroll:true});
  refreshTooltip();
 }
 function addSlot(key,parent,region,hand){
  const classImbue={4:"Poison",8:"Imbue scroll",9:"Firestone or spellstone"};
  const label=key.includes("WeaponImbue")?(classImbue[classId]??fields.get(key)[1]):fields.get(key)[1];
  const slot=button("",()=>openPicker(key,region),{class:"sim-consume-pick",id:"sim-consume-"+key,"aria-expanded":false});
  const items=node("div",{class:"sim-consume-chips"});
  slots.set(key,{slot,items,label,hand});parent.append(node("div",{class:"sim-consume-slot"},[slot,items]));paint(key);
 }
 for(const [label,category,keys] of sections){
  const region=node("div",{class:"sim-consume-slots"});
  for(const key of keys){
   if(availableFor(key).length||chosen(key).length)addSlot(key,region,region);
  }
  const times=keys.flatMap(key=>availableFor(key)).flatMap(({sharedCooldown:cd})=>cd?.category===category?[cd.ms]:[]);
  const min=times.length?Math.min(...times):0,max=times.length?Math.max(...times):0;
  const shared=min?(min===max?cooldownText({ms:min}):cooldownText({ms:min})+" to "+cooldownText({ms:max}))+" shared cooldown":"";
  if(region.childElementCount)root.append(node("section",{class:"sim-consume-set"},[
   node("div",{class:"sim-consume-heading"},[node("h3",{text:label}),...(shared?[node("small",{text:shared})]:[])]),region]));
 }
 const weapons=node("div",{class:"sim-consume-slots"});
 for(const [hand,weapon,keys] of [["Main hand",equipment?.main,["mhImbueId","mhWeaponImbueId"]],
  ["Off hand",equipment?.off,["ohImbueId","ohWeaponImbueId"]]]){
  const applicable=keys.filter(key=>availableFor(key).length);
  if(!applicable.length)continue;
  const card=node("div",{class:"sim-imbue-hand"},[
   node("div",{class:"sim-imbue-hand-title"},[node("strong",{text:hand}),node("small",{text:name(weapon)})])]);
  for(const key of applicable)addSlot(key,card,weapons,hand);
  weapons.append(card);
 }
 if(weapons.childElementCount)root.append(node("section",{class:"sim-consume-set"},[node("h3",{text:"Weapon imbues"}),weapons]));
 return [root];
}
