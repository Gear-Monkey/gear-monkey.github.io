import {createNode as node} from "./ui.a1756bc911b0.mjs";
import {editorButton as button,simIcon} from "./simulation-editor-controls.a1756bc911b0.mjs";
import {simConsumeFields,simConsumeOptions} from "./simulation-config.a1756bc911b0.mjs";

const sections=[
 ["Potions",["resourcePotId","defensivePotId","offensivePotId","potions"]],
 ["Food, flasks & elixirs",["foodId","flaskId","elixirIds"]],
 ["Conjured items & utility",["conjuredId","conjuredItems","explosiveId","extraIds"]],
 ["Weapon imbues",["mhImbueId","ohImbueId","mhWeaponImbueId","ohWeaponImbueId"]],
 ["Item-swap imbues",["swapMhImbueId","swapOhImbueId","swapMhWeaponImbueId","swapOhWeaponImbueId"]]
];

export function simulationConsumablesEditor({metadata,player,classId,race,value,equipment}){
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
 function chosen(key){const active=value[key];return Array.isArray(active)?active:active?[active]:[];}
 function conflict(item){
  if(!item.groupKey)return;
  for(const key of ["elixirIds","extraIds"]){
   if(Array.isArray(value[key]))value[key]=value[key].filter(id=>id===item.id||db.get(id)?.groupKey!==item.groupKey);
  }
 }
 function apply(key,id){
  const field=fields.get(key),many=field[4];
  if(!many)value[key]=id;
  else{
   const active=new Set(chosen(key));
   if(!id)active.clear();
   else if(active.has(id))active.delete(id);
   else{
    const item=db.get(id);
    if(key==="elixirIds"||key==="extraIds"){
     conflict(item);
     for(const previous of active)if(item.groupKey&&db.get(previous)?.groupKey===item.groupKey)active.delete(previous);
    }
    active.add(id);
   }
   value[key]=[...active];
  }
  for(const slot of slots.keys())paint(slot);
 }
 function allowed(item,key){
  if((item.lvl??0)>60)return false;
  if(item.requiredProfession&&(ranks.get(item.requiredProfession)??0)<(item.reqProfRank||1))return false;
  if(item.raceAllowlist?.length&&!item.raceAllowlist.includes(raceId))return false;
  const weapon=metadata.weapons[equipment?.[key.startsWith("mh")?"main":key.startsWith("oh")?"off":"swap"]];
  if(weapon){
   const matches=(mask,bit)=>!mask||(bit!=null&&Boolean(mask&(1<<bit)));
   if(!matches(item.weaponSubclassMask,weapon.subclass)||!matches(item.weaponInventoryTypeMask,weapon.inventory))return false;
  }
  return true;
 }
 function paint(key){
  const slot=slots.get(key),label=fields.get(key)[1],active=chosen(key);
  const text=active.length===1?name(active[0]):active.length?active.length+" selected":"None";
  slot.replaceChildren(simIcon(metadata.itemIcons[active[0]]),node("span",{},[node("strong",{text:label}),node("small",{text})]));
  slot.title=active.map(name).join(", ")||label;
  slot.setAttribute("aria-label",label+" · "+text);
 }
 function openPicker(key,region){
  if(picker?.key===key){closePicker();return;}
  closePicker(false);
  const slot=slots.get(key),field=fields.get(key),many=field[4];
  let choices=simConsumeOptions(metadata.consumables,field,classId).filter(item=>allowed(item,key));
  for(const id of chosen(key))if(!choices.some(item=>item.id===id))choices.push({id,name:name(id),retained:true});
  choices=choices.sort((a,b)=>a.name.localeCompare(b.name));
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
    const label=item.retained?item.name+" (current pick)":item.name;
    const choice=button("",()=>{
     apply(key,item.id);
     if(!many)closePicker();
     else{draw();list.querySelector(`[data-consume-id="${item.id}"]`)?.focus({preventScroll:true});}
    },{"data-consume-id":item.id,"aria-pressed":selected});
    choice.append(simIcon(metadata.itemIcons[item.id]),node("span",{},[node("strong",{text:label}),
     ...(item.groupName?[node("small",{text:item.groupName})]:[])]));
    return choice;
   });
   list.replaceChildren(button(many?"Clear selections":"None",()=>{apply(key,0);if(many)draw();else closePicker();}),
    ...(results.length?results:[node("p",{class:"sim-adv-help",text:"No matching consumables."})]));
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
 }
 const panels=sections.map(([label,keys])=>{
  const region=node("div",{class:"sim-consume-slots"});
  for(const key of keys){
   const slot=button("",()=>openPicker(key,region),{class:"sim-consume-pick",id:"sim-consume-"+key,"aria-expanded":false});
   slots.set(key,slot);region.append(slot);paint(key);
  }
  return node("section",{class:"sim-consume-set"},[node("h3",{text:label}),region]);
 });
 return panels;
}
