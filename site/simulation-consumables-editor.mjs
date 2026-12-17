import {createNode as node} from "./ui.cfdf4b67ea57.mjs";
import {editorButton as button,simHoverTooltip,simIcon} from "./simulation-editor-controls.cfdf4b67ea57.mjs";
import {simConsumeFields,simConsumeOptions} from "./simulation-config.cfdf4b67ea57.mjs";
import {orderSimConsumables} from "./simulation-consumable-order.cfdf4b67ea57.mjs";

const sections=[
 ["Potions",["resourcePotId","defensivePotId","offensivePotId","potions"]],
 ["Food, flasks & elixirs",["foodId","flaskId","elixirIds"]],
 ["Conjured items & utility",["conjuredId","conjuredItems","explosiveId","extraIds"]],
 ["Weapon imbues",["mhImbueId","ohImbueId","mhWeaponImbueId","ohWeaponImbueId"]],
 ["Item-swap imbues",["swapMhImbueId","swapOhImbueId","swapMhWeaponImbueId","swapOhWeaponImbueId"]]
];

const liveTooltips=new Map();
function readItemTooltip(id){
 return fetch("https://nether.wowhead.com/forever/tooltip/item/"+id,{credentials:"omit",signal:AbortSignal.timeout(5000)})
  .then(response=>response.ok?response.json():null).then(data=>{
   if(!data?.tooltip||typeof data.tooltip!=="string")return null;
   const template=node("template");
   template.innerHTML=data.tooltip;
   template.content.querySelectorAll("script,style,noscript").forEach(element=>element.remove());
   template.content.querySelectorAll("br").forEach(element=>element.replaceWith("\n"));
   const lines=[...template.content.querySelectorAll("td")].flatMap(cell=>cell.textContent.split("\n"))
    .map(line=>line.replace(/\s+/g," ").trim()).filter(line=>line&&line!==data.name);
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
  const id=Number(anchor.dataset.simTooltip),info=db.get(id)?.tooltip;
  if(!liveTooltips.has(id)){
   const entry={data:null};liveTooltips.set(id,entry);
   readItemTooltip(id).then(data=>{entry.data=data;if(root.isConnected)refreshTooltip();});
  }
  const live=liveTooltips.get(id).data;
  const title=node("strong",{class:"sim-hover-name",text:name(id)});
  title.style.color=qualities[live?.quality??info?.quality]??qualities[1];
  const lines=live?.lines??localLines(info);
  return [node("div",{class:"sim-hover-item"},[simIcon(metadata.itemIcons[id]),title]),
   ...lines.map(text=>node("div",{class:/^(Use|Equip|Chance on hit):/.test(text)?"sim-hover-effect":"",text}))];
 });
 function chosen(key){const active=value[key];return Array.isArray(active)?active:active?[active]:[];}
 function conflict(key,item){
  if(!item?.groupKey)return;
  for(const other of ["foodId","elixirIds","extraIds"]){
   if(other===key)continue;
   const keep=chosen(other).filter(id=>db.get(id)?.groupKey!==item.groupKey);
   if(Array.isArray(value[other]))value[other]=keep;
   else if(value[other]&&!keep.length)value[other]=0;
  }
 }
 function apply(key,id){
  const field=fields.get(key),many=field[4];
  if(!many){
   if(id&&key==="foodId")conflict(key,db.get(id));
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
   value[key]=[...active];
  }
  for(const slot of slots.keys())paint(slot);
  refreshTooltip();
 }
 function allowed(item,key){
  if(unavailableInEncounter.has(item.id)||item.id===14894&&equipment?.neck!==1315)return false;
  if((item.tooltip?.requiredLevel??0)>60)return false;
  if(item.requiredProfession&&(ranks.get(item.requiredProfession)??0)<(item.reqProfRank||1))return false;
  if(item.raceAllowlist?.length&&!item.raceAllowlist.includes(raceId))return false;
  if(/^(mh|oh|swap)/.test(key)){
   const hand=key.startsWith("mh")?"main":key.startsWith("oh")?"off":key.startsWith("swapMh")?"swapMain":"swapOff";
   const weapon=metadata.weapons[equipment?.[hand]];
   if(!weapon)return false;
   const matches=(mask,bit)=>!mask||(bit!=null&&Boolean(mask&(1<<bit)));
   if(!matches(item.weaponSubclassMask,weapon.subclass)||!matches(item.weaponInventoryTypeMask,weapon.inventory))return false;
  }
  return true;
 }
 function paint(key){
  const {slot,items}=slots.get(key),label=fields.get(key)[1],active=chosen(key);
  const text=active.length===1?name(active[0]):active.length?active.length+" selected":"None";
  slot.replaceChildren(simIcon(metadata.itemIcons[active[0]]),node("span",{},[node("strong",{text:label}),node("small",{text})]));
  if(active.length===1)slot.dataset.simTooltip=active[0];
  else delete slot.dataset.simTooltip;
  items.replaceChildren(...(active.length>1?active.map(id=>button("",()=>slot.click(),{class:"sim-consume-chip",
   "data-sim-tooltip":id,"aria-label":name(id)})):[]));
  for(const [index,chip] of [...items.children].entries())chip.append(simIcon(metadata.itemIcons[active[index]]));
  items.hidden=active.length<2;
  slot.setAttribute("aria-label",label+" · "+text);
 }
 function openPicker(key,region){
  if(picker?.key===key){closePicker();return;}
  closePicker(false);
  const {slot}=slots.get(key),field=fields.get(key),many=field[4];
  let choices=simConsumeOptions(metadata.consumables,field,classId).filter(item=>allowed(item,key));
  for(const id of chosen(key))if(!choices.some(item=>item.id===id))choices.push({id,name:name(id),retained:true});
  const hand=key.startsWith("swapMh")?"swapMain":key.startsWith("swapOh")?"swapOff":key.startsWith("oh")?"off":"main";
  choices=orderSimConsumables(choices,key,{...order,weaponSpeed:metadata.weapons[equipment?.[hand]]?.speed});
  const nameCounts=new Map();
  for(const item of choices)nameCounts.set(item.name,(nameCounts.get(item.name)??0)+1);
  const heading=node("strong",{text:field[1]});
  const list=node("div",{class:"sim-choice-list"});
  const search=node("input",{type:"search",placeholder:"Search "+field[1].toLowerCase(),"aria-label":"Search "+field[1],onInput:draw});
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
    },{"data-consume-id":item.id,"data-sim-tooltip":item.id,"aria-pressed":selected});
    const detail=item.groupName||(nameCounts.get(item.name)>1?item.tooltip?.effects[0]?.text:"");
    choice.append(simIcon(metadata.itemIcons[item.id]),node("span",{},[node("strong",{text:label}),
     ...(detail?[node("small",{text:detail})]:[])]));
    return choice;
   });
   list.replaceChildren(button(many?"Clear selections":"None",()=>{apply(key,0);if(many)draw();else closePicker();}),
    ...(results.length?results:[node("p",{class:"sim-adv-help",text:"No matching consumables."})]));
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
 for(const [label,keys] of sections){
  const region=node("div",{class:"sim-consume-slots"});
  for(const key of keys){
   if(key.startsWith("swap")&&!equipment?.swapMain&&!equipment?.swapOff&&!chosen(key).length)continue;
   const slot=button("",()=>openPicker(key,region),{class:"sim-consume-pick",id:"sim-consume-"+key,"aria-expanded":false});
   const items=node("div",{class:"sim-consume-chips"});
   slots.set(key,{slot,items});region.append(node("div",{class:"sim-consume-slot"},[slot,items]));paint(key);
  }
  if(region.childElementCount)root.append(node("section",{class:"sim-consume-set"},[node("h3",{text:label}),region]));
 }
 return [root];
}
