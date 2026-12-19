import {createNode as node} from "./ui.e7e43418477f.mjs";
import {editorButton as button,editorField as field,editorSelect as select,simIcon} from "./simulation-editor-controls.e7e43418477f.mjs";
import {checkSimRotation} from "./simulation-config.e7e43418477f.mjs";

const pretty=value=>String(value??"").replace(/([a-z\d])([A-Z])/g,"$1 $2").replace(/^./,char=>char.toUpperCase());
const sections=[
 ["priorityList","Priority","action","APLListItem"],["prepullActions","Prepull","prepull action","APLPrepullAction"],
 ["groups","Action groups","group","APLGroup"],["valueVariables","Variables","variable","APLValueVariable"]
];
const defaults={APLListItem:{action:{}},APLPrepullAction:{action:{},doAtValue:{const:{val:"-1s"}}},APLGroup:{name:"",actions:[]},APLValueVariable:{name:"",value:{}}};
const primitive=/^(?:u?int32|fixed32|sfixed32|sint32|double|float)$/;
const largeInteger=/^(?:u?int64|fixed64|sfixed64|sint64)$/;
const enumNames={OpEq:"Equals",OpNe:"Does not equal",OpLt:"Less than",OpLe:"At most",OpGt:"Greater than",OpGe:"At least"};
const fieldNames={op:"Operator",lhs:"Left operand",rhs:"Right operand",val:"Value",vals:"Values",spellId:"Ability",auraId:"Aura",
 doAtValue:"Time before pull",cmp:"Compare",const:"Constant",variableRef:"Variable",and:"All conditions",or:"Any condition",not:"Negate"};
const fieldName=key=>fieldNames[key]??pretty(key);
const actionKey=action=>Object.keys(action??{}).find(key=>key!=="condition");
const higher=(label,value)=>value==null||value===""?label:label+" · "+value;

function renameGroupReferences(value,previous,next){
 if(!value||typeof value!=="object"||!previous||previous===next)return;
 if(value.groupReference?.groupName===previous)value.groupReference.groupName=next;
 if(value.actionGroupUsed?.name===previous)value.actionGroupUsed.name=next;
 for(const child of Object.values(value))renameGroupReferences(child,previous,next);
}

export function rotationBook(rotation){
 const ids=new Map();
 function visit(value){
  if(!value||typeof value!=="object")return;
  if(typeof value.spellId==="number"||typeof value.itemId==="number"||Object.hasOwn(value,"otherId")){
   const {spellId,itemId,otherId,tag,rank}=value;
   const id={spellId,itemId,otherId,tag,rank};
   ids.set(JSON.stringify(id),{id,source:"Preset"});
  }
  Object.values(value).forEach(visit);
 }
 visit(rotation);
 return [...ids.values()];
}

export function rotationSchemaIssue(schema,rotation){
 function validate(type,value,path){
  if(value==null)return "";
  if(Object.hasOwn(schema.enums,type)){
   return schema.enums[type].some(([name,n])=>value===name||value===n)?"":path+" has an invalid choice.";
  }
  const fields=schema.messages[type];
  if(!fields){
   if(type==="bool"&&typeof value!=="boolean"||primitive.test(type)&&(typeof value!=="number"||!Number.isFinite(value))||
      type==="string"&&typeof value!=="string"||largeInteger.test(type)&&!/^-?\d+$/.test(String(value)))return path+" has an invalid value.";
   return "";
  }
  if(typeof value!=="object"||Array.isArray(value))return path+" must be an object.";
  const selected=new Set();
  for(const [key,entry] of Object.entries(value)){
   const field=fields.find(([name])=>name===key);
   if(!field)return path+" has an unknown field, "+key+".";
   const [,subtype,repeated,group]=field;
   if(group&&entry!=null){
    if(selected.has(group))return path+" can only use one "+pretty(group).toLowerCase()+" at a time.";
    selected.add(group);
   }
   const child=path+" › "+pretty(key);
   if(repeated&&entry!=null&&!Array.isArray(entry))return child+" must be a list.";
   const values=repeated?entry??[]:[entry];
   for(const [i,item] of values.entries()){
    const issue=validate(subtype,item,repeated?child+" "+(i+1):child);
    if(issue)return issue;
   }
  }
  return "";
 }
 return validate("APLRotation",rotation,"Rotation");
}

export function simulationRotationEditor({metadata,getText,setText,status,book=[],loadBook,describe,iconFor}){
 const {messages,enums}=metadata.apl;
 let selected=0,openRow=-1,dragged=null,rotation,serial=0,available=book,engineBook=false;
 const searches=new Map();
 const body=node("div"),tabs=node("div",{class:"sim-adv-tabs",role:"tablist","aria-label":"Rotation sections"});
 const raw=node("textarea",{id:"sim-rotation-json",class:"sim-adv-rotation",spellcheck:false,onInput:event=>setText(event.target.value)});
 raw.value=getText();
 const rawDetails=node("details",{class:"sim-apl-raw"},[node("summary",{text:"WoWSims rotation JSON"}),
  field("sim-rotation-json","WoWSims rotation JSON",raw),button("Apply JSON",()=>{
   if(read()){openRow=-1;status();render();}
  })]);
 const head=node("div",{class:"sim-adv-talent-bar"},[node("strong",{text:"Action priority list"})]);
 if(loadBook)head.append(node("small",{text:"Loading available abilities…"}));
 function read(){
  try{rotation=checkSimRotation(JSON.parse(getText()),{draft:true});return true;}
  catch(error){status(error.message,true);return false;}
 }
 function notify(){raw.value=JSON.stringify(rotation,null,2);setText(raw.value);status();}
 function alter(update,nextRow=openRow){
  if(!read())return;
  update(rotation[sections[selected][0]]??=[]);openRow=nextRow;notify();render();
 }
 function identifier(){return "sim-apl-field-"+(++serial);}
 function input(type,id,value,onChange){
  if(type==="bool")return node("input",{id,type:"checkbox",checked:value?"":null,onChange:event=>onChange(event.target.checked)});
  if(enums[type])return select(id,value,[ ["","Default"],...enums[type].map(([key,n])=>[typeof value==="number"?n:key,enumNames[key]??pretty(key)])],choice=>
   onChange(choice===""?undefined:typeof value==="number"?Number(choice):choice));
  if(primitive.test(type))return node("input",{id,type:"number",value,step:/float|double/.test(type)?"any":1,onChange:event=>{
   onChange(Number.isFinite(event.target.valueAsNumber)?event.target.valueAsNumber:undefined);
  }});
  if(largeInteger.test(type))return node("input",{id,type:"text",inputmode:"numeric",pattern:"-?[0-9]+",value,onChange:event=>{
   if(event.target.value&&!/^-?\d+$/.test(event.target.value)){status("Enter a whole number.",true);return;}
   onChange(event.target.value||undefined);
  }});
  return node("input",{id,type:"text",value,onChange:event=>onChange(event.target.value||undefined)});
 }
 function actionIdEditor(value,apply,id,castType=""){
  const root=node("div",{class:"sim-apl-fields"});
  const mode=Object.hasOwn(value,"itemId")?"itemId":Object.hasOwn(value,"otherId")?"otherId":"spellId";
  const modeId=id+"-kind";
  const kind=select(modeId,mode,[["spellId","Spell"],["itemId","Item"],["otherId","Built-in action"]],next=>{
   apply(next==="otherId"?{otherId:"OtherActionNone"}:{});modePanel(next,{});
  });
  const content=node("div",{class:"sim-apl-fields"});
  function modePanel(mode,value){
   if(mode==="otherId"){
    content.replaceChildren(field(id,"Built-in action",input("OtherAction",id,value.otherId,otherId=>apply({...value,otherId}))));
    return;
   }
   const label=mode==="itemId"?"Item":"Spell";
   const chosen=node("strong",{text:describe(value)||""});
   const choices=node("div",{class:"sim-choice-list"});
   const rankId=id+"-rank",tagId=id+"-tag",searchId=id+"-search";
   const rank=input("int32",rankId,value.rank,n=>{value.rank=n;apply({...value});});
   const tag=input("int32",tagId,value.tag,n=>{value.tag=n;apply({...value});});
   const typed=input("int32",id,value[mode],n=>{value[mode]=n;apply({...value});chosen.textContent=describe(value);});
   const search=node("input",{id:searchId,type:"search",placeholder:"Search "+label.toLowerCase()+"s",onInput:draw});
   searches.set(search,draw);
   function draw(){
    const query=search.value.trim().toLowerCase();
    const matches=available.filter(entry=>entry.id?.[mode]&&(!castType||!engineBook||entry.castable&&
     (castType!=="APLActionChannelSpell"||entry.channeled)&&(castType!=="APLActionCastFriendlySpell"||entry.friendly)&&
     (selected!==0||!entry.prepullOnly)&&(selected!==1||!entry.encounterOnly))&&
     (!query||describe(entry.id).toLowerCase().includes(query)||String(entry.id[mode])===query)).slice(0,24);
    choices.replaceChildren(...(matches.length?matches.map(entry=>{
     const option=button("",()=>{
      value={...entry.id};apply(value);typed.value=String(value[mode]??"");rank.value=String(value.rank??"");tag.value=String(value.tag??"");
      chosen.textContent=describe(value);search.value="";choices.replaceChildren();search.focus();
     },{"aria-label":describe(entry.id)});
     option.append(simIcon(iconFor(entry.id)),node("span",{text:higher(describe(entry.id),entry.source)}));return option;
    }):[node("p",{class:"sim-adv-help",text:"No matching abilities. Enter an ID to use another "+label.toLowerCase()+"."})]));
   }
   search.addEventListener("focus",draw);
   content.replaceChildren(chosen,field(searchId,"Find "+label.toLowerCase(),search),choices,node("div",{class:"sim-adv-grid"},[
    field(id,label+" ID",typed),field(rankId,"Rank",rank),field(tagId,"Tag",tag)
   ]));
  }
  root.append(field(modeId,"Action source",kind),content);modePanel(mode,value);return root;
 }

 function editor(type,object,replace){
  const root=node("div",{class:"sim-apl-fields"});
  if(type==="ActionID")return actionIdEditor(object,replace,identifier());
  const definitions=messages[type]??[];
  function assign(key,value){if(value===undefined)delete object[key];else object[key]=value;replace(object);}
  function fieldOf([key,subtype,repeated],container){
   const id=identifier(),label=fieldName(key);
   if(repeated){
    const box=node("details",{class:"sim-apl-block"},[node("summary",{text:higher(label,object[key]?.length??0)})]);
    const drop=node("div",{class:"sim-apl-fieldlist"});box.append(drop);
    function list(){
     const values=object[key]??[];
     drop.replaceChildren(...values.map((entry,index)=>{
      const wrapper=node("div",{class:"sim-apl-block"});
      const set=value=>{values[index]=value;assign(key,values);};
      wrapper.append(messages[subtype]?editor(subtype,entry??{},set):field(id+"-"+index,label+" "+(index+1),input(subtype,id+"-"+index,entry,set)),
       button("Remove",()=>{values.splice(index,1);assign(key,values);list();},{"aria-label":"Remove "+label.toLowerCase()+" "+(index+1)}));
      return wrapper;
     }),button("Add "+label.toLowerCase(),()=>{values.push(messages[subtype]?{}:enums[subtype]?.[0]?.[0]??(primitive.test(subtype)?0:""));assign(key,values);list();}));
     box.firstElementChild.textContent=higher(label,values.length);
    }
    box.addEventListener("toggle",()=>{if(box.open&&!drop.childElementCount)list();});
    container.append(box);return;
   }
   if(subtype==="ActionID"){
    const castType=/^APLAction(?:CastSpell|CastFriendlySpell|ChannelSpell|Multidot|StrictMultidot|Multishield)$/.test(type)?type:"";
    container.append(node("div",{class:"sim-apl-block"},[node("strong",{text:label}),actionIdEditor(object[key]??{},next=>assign(key,next),id,castType)]));return;
   }
   if(messages[subtype]){
    const sub=node("div",{class:"sim-apl-fields"});container.append(sub);
    function populate(expand=false){
     const value=object[key];
     if(!value){sub.replaceChildren(button("Add "+label.toLowerCase(),()=>{assign(key,{});populate(true);}));return;}
     const details=node("details",{class:"sim-apl-block",open:expand?"":null},[node("summary",{text:label})]);
     const child=node("div",{class:"sim-apl-fieldlist"});
     function load(){if(!child.childElementCount)child.append(editor(subtype,value,next=>assign(key,next)),
      button("Clear "+label.toLowerCase(),()=>{assign(key,undefined);populate();}));}
     details.append(child);details.addEventListener("toggle",()=>{if(details.open)load();});
     if(expand)load();sub.replaceChildren(details);
    }
    populate(key==="action");return;
   }
   if(type==="APLActionGroupReference"&&key==="groupName"&&rotation.groups?.length){
    const names=[...new Set(rotation.groups.map(group=>group.name).filter(Boolean))];
    if(object[key]&&!names.includes(object[key]))names.push(object[key]);
    container.append(field(id,label,select(id,object[key],[["","Choose a group"],...names.map(name=>[name,name])],value=>assign(key,value||undefined))));
   }else container.append(field(id,label,input(subtype,id,object[key],value=>assign(key,value))));
  }
  for(const group of new Set(definitions.map(([, , ,group])=>group).filter(Boolean))){
   const choices=definitions.filter(([, , ,name])=>name===group);
   const id=identifier(),panel=node("div",{class:"sim-apl-fields"});
   const types=[["","Choose "+(group==="action"?"an action":"a value")],
    ...choices.filter(([key])=>key!=="customRotation"||Object.hasOwn(object,key)).map(([key])=>[key,fieldName(key)])];
   let active=choices.find(([key])=>Object.hasOwn(object,key));
   root.append(field(id,group==="action"?"Action type":group==="value"?"Value type":pretty(group),select(id,active?.[0],types,key=>{
    for(const [kind] of choices)delete object[kind];
    active=choices.find(([kind])=>key===kind);
    if(active)object[key]=messages[active[1]]?{}:enums[active[1]]?.[0]?.[0];
    replace(object);draw();
   })),panel);
   function draw(){
    panel.replaceChildren();
    if(!active)return;
    const [key,subtype]=active;
    if(messages[subtype])panel.append(editor(subtype,object[key]??{},value=>assign(key,value)));
    else fieldOf(active,panel);
   }
   draw();
  }
  for(const definition of definitions){
   if(!definition[3]&&!['hide','uuid'].includes(definition[0]))fieldOf(definition,root);
  }
  return root;
 }

 function describeRow(entry,section){
  if(section==="groups"||section==="valueVariables")return {title:entry.name||"Unnamed entry",hint:section==="groups"?(entry.actions?.length??0)+" actions":pretty(Object.keys(entry.value??{})[0])};
  const action=entry.action??{},kind=actionKey(action),config=action[kind];
  const id=config?.spellId??config?.auraId;
  const time=entry.doAtValue?.const?.val;
  const condition=action.condition&&briefValue(action.condition);
  return {title:config?.groupName||(id?describe(id):pretty(kind))||"Choose an action",id,
   hint:[time,kind?pretty(kind):null,condition?"If "+condition.toLowerCase():null].filter(Boolean).join(" · ")};
 }
 function briefValue(value,depth=0){
  const key=Object.keys(value??{}).find(name=>name!=="uuid");
  if(!key)return "";
  const details=value[key];
  if(key==="const")return details?.val??"Constant";
  if(key==="variableRef")return details?.name||"Variable";
  if(key==="cmp"&&depth<1){
   const left=briefValue(details?.lhs,depth+1),right=briefValue(details?.rhs,depth+1);
   if(left&&right)return [left,enumNames[details.op]?.toLowerCase()??"compared to",right].join(" ");
  }
  if(details?.spellId||details?.auraId)return fieldName(key)+" · "+describe(details.spellId??details.auraId);
  return fieldName(key);
 }
 function render(){
  searches.clear();
  const [key,title,singular,type]=sections[selected];
  tabs.replaceChildren(...sections.map((section,index)=>button(section[1],()=>{
   if(!read())return;
   selected=index;openRow=-1;render();tabs.children[index].focus();
  },{role:"tab","aria-selected":index===selected})));
  const list=node("ol",{class:"sim-apl-list","aria-label":title});
  for(const [i,entry] of (rotation[key]??[]).entries()){
   const summary=describeRow(entry,key);
   const row=node("li",{class:"sim-apl-row","data-inactive":!!entry.hide});
   const group=node("div",{class:"sim-apl-toolbar"});
   const edit=button("",()=>{if(!read())return;openRow=openRow===i?-1:i;render();body.querySelectorAll(".sim-apl-summary")[i]?.focus({preventScroll:true});},
    {class:"sim-apl-summary","aria-expanded":openRow===i});
   edit.append(simIcon(iconFor(summary.id)),node("span",{},[node("strong",{text:summary.title}),...(summary.hint?[node("small",{text:summary.hint})]:[])]));
   const move=(target)=>alter(rows=>{const [moved]=rows.splice(i,1);rows.splice(target,0,moved);},target);
   const movable=button("↕",()=>{}, {draggable:true,title:"Drag to reorder", "aria-label":"Drag to reorder "+summary.title});
   movable.addEventListener("dragstart",event=>{dragged=i;event.dataTransfer.setData("text/plain",String(i));event.dataTransfer.effectAllowed="move";});
   movable.addEventListener("dragend",()=>{dragged=null;});
   row.addEventListener("dragover",event=>{if(dragged!==null)event.preventDefault();});
   row.addEventListener("drop",event=>{
    if(dragged===null)return;event.preventDefault();const from=dragged;dragged=null;
    if(i!==from)alter(rows=>{const [item]=rows.splice(from,1);rows.splice(i,0,item);},i);
   });
   const sorted=rotation[key]??[];
   group.append(movable,edit,
    ...(key==="priorityList"||key==="prepullActions"?[button(entry.hide?"Enable":"Disable",()=>alter(rows=>{rows[i].hide=!rows[i].hide;}),
     {"aria-label":(entry.hide?"Enable ":"Disable ")+summary.title})]:[]),
    button("↑",()=>move(i-1),{"aria-label":"Move "+summary.title+" up",disabled:i===0?"":null}),
    button("↓",()=>move(i+1),{"aria-label":"Move "+summary.title+" down",disabled:i===sorted.length-1?"":null}));
   row.append(group);
   let originalName=entry.name;
   if(openRow===i)row.append(node("div",{class:"sim-apl-editor"},[
    editor(type,entry,next=>{
     if(key==="groups"&&next.name&&next.name!==originalName){
      renameGroupReferences(rotation,originalName,next.name);
      originalName=next.name;
     }
     rotation[key][i]=next;
     const updated=describeRow(next,key),title=edit.querySelector("strong"),hint=edit.querySelector("small");
     title.textContent=updated.title;
     if(hint)hint.textContent=updated.hint??"";
     notify();
    }),node("div",{class:"sim-adv-actions"},[
     button("Duplicate",()=>alter(rows=>{
      const copy=structuredClone(rows[i]);
      if(key==="groups"||key==="valueVariables"){
       const original=copy.name,base=(original||singular)+" copy";
       copy.name=base;
       for(let n=2;rows.some(row=>row.name===copy.name);n++)copy.name=base+" "+n;
       if(key==="groups")renameGroupReferences(copy,original,copy.name);
      }
      rows.splice(i+1,0,copy);
     },i+1)),
     button("Remove",()=>alter(rows=>rows.splice(i,1),-1))
    ])
   ]));
   list.append(row);
  }
  const add=button("Add "+singular,()=>alter(rows=>rows.push(structuredClone(defaults[type])),(rotation[key]?.length??0)));
  body.replaceChildren(list,add);
 }
 if(read())render();
 if(loadBook)loadBook().then(entries=>{
  const unique=new Map();
  for(const entry of [...entries,...book]){
   const {spellId,itemId,otherId,tag,rank}=entry.id;
   const key=JSON.stringify([spellId,itemId,otherId,tag??0,rank??0]);
   if(!unique.has(key))unique.set(key,entry);
  }
  available=[...unique.values()];engineBook=true;head.lastElementChild?.remove();
  for(const [search,draw] of searches)if(search.isConnected&&(search.value||document.activeElement===search))draw();
 },()=>{if(head.lastElementChild?.tagName==="SMALL")head.lastElementChild.textContent="Showing abilities from this spec’s preset.";});
 return [head,tabs,body,rawDetails];
}
