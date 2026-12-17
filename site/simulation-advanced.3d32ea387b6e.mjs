import {createNode as node} from "./ui.3d32ea387b6e.mjs";
import {simulationVersion} from "./simulation.3d32ea387b6e.mjs";
import {applySimConfig,checkSimRotation,defaultSimConfig,simConsumeFields,simConsumeOptions,simDurationLimit,
 simEnemyTypes,simTalentIssue,simTalentString,simTargetLimit,talentPoints} from "./simulation-config.3d32ea387b6e.mjs";
import {simTimeline} from "./simulation-details.3d32ea387b6e.mjs";

const tabs=["Encounter","Talents","Consumables","Rotation","Detailed results"];
const resultsTabs=["Damage","Buffs","Debuffs","Casts","Resources","Timeline","Log"];
const classIds={warrior:1,paladin:2,hunter:3,rogue:4,priest:5,shaman:7,mage:8,warlock:9,druid:11};
const number=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
const pretty=value=>String(value??"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,char=>char.toUpperCase());
const fmt=value=>number.format(value);
let dataPromise;
function simEditorData(){
 const load=async file=>{
  const response=await fetch(new URL("./assets/wowsims/"+file,import.meta.url));
  if(!response.ok)throw new Error("Could not load simulator settings (HTTP "+response.status+").");
  return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
 };
 dataPromise??=Promise.all([load("sim-presets.json.gz?version="+encodeURIComponent(simulationVersion)),
  load("sim-advanced-"+simulationVersion+".json.gz")]).catch(error=>{dataPromise=null;throw error;});
 return dataPromise;
}

function tabButtons(element,labels,selected,prefix,panel,select){
 const buttons=labels.map((label,index)=>node("button",{type:"button",id:prefix+index,role:"tab",tabindex:index===selected?0:-1,
  "aria-controls":panel.id,"aria-selected":index===selected,text:label,onClick:()=>select(index),onKeydown:event=>{
   const next={ArrowLeft:(index+labels.length-1)%labels.length,ArrowRight:(index+1)%labels.length,Home:0,End:labels.length-1}[event.key];
   if(next===undefined)return;
   event.preventDefault();select(next);document.getElementById(prefix+next)?.focus();
  }}));
 element.replaceChildren(...buttons);
 panel.setAttribute("role","tabpanel");
 panel.setAttribute("aria-labelledby",prefix+selected);
}

function table(headers,rows,empty){
 if(!rows.length)return node("p",{class:"sim-adv-help",text:empty});
 return node("div",{class:"sim-adv-table",tabindex:0},[node("table",{},[
  node("thead",{},[node("tr",{},headers.map(text=>node("th",{scope:"col",text})))]),
  node("tbody",{},rows.map(row=>node("tr",{},row.map(text=>node("td",{text})))))] )]);
}

export function createSimAdvanced(dialog,api){
 const $=id=>dialog.querySelector("#"+id);
 const sheet=$("sim-advanced-sheet"),bar=$("sim-advanced-tabs"),status=$("sim-advanced-status");
 const presetList=$("sim-preset-list"),presetName=$("sim-preset-name"),actions=$("sim-advanced-actions");
 let context,metadata,preset,defaults,draft,rotationText,trees=[],tab=0,resultTab=0,trace=null,traceTask=null;
 const showStatus=(text="",error=false)=>{status.textContent=text;status.classList.toggle("error",error);};
 const cancelTrace=()=>{traceTask?.controller.abort();traceTask=null;};
 const button=(text,onClick,props={})=>node("button",{type:"button",text,onClick,...props});
 const field=(id,label,input)=>node("div",{class:"sim-adv-field"},[node("label",{for:id,text:label}),input]);
 const selectInput=(id,value,choices,change)=>{
  const select=node("select",{id,onChange:event=>change(event.target.value)},choices.map(([key,text])=>node("option",{value:key,text})));
  select.value=String(value);return select;
 };
 const numeric=(key,label,min,max,step=1)=>{
  const id="sim-opt-"+key;
  return field(id,label,node("input",{id,type:"number",min,max,step,value:draft[key],onInput:event=>{draft[key]=event.target.valueAsNumber;}}));
 };
 function labelAction(id){
  if(!id)return "Unknown action";
  const base=id.spellId?(metadata.spells[id.spellId]??"Spell #"+id.spellId):id.itemId?(metadata.items[id.itemId]??"Item #"+id.itemId):pretty(id.otherId?.replace(/^OtherAction/,""))||"Unknown action";
  return id.rank?base+" (rank "+id.rank+")":base;
 }
 function setDraft(options){
  draft=structuredClone(options??defaults);
  rotationText=JSON.stringify(draft.rotation,null,2);
 }
 function validate(){
  if(!draft)throw new Error("Wait for the simulator settings to load.");
  const issue=simTalentIssue(trees,draft.talents);
  if(issue&&draft.talents!==defaults.talents)throw new Error(issue);
  let rotation;
  try{rotation=JSON.parse(rotationText);}catch{throw new Error("Fix the rotation JSON before saving.");}
  const options={...draft,rotation:checkSimRotation(rotation)};
  const {raid,encounter}=structuredClone(preset);
  applySimConfig(raid,encounter,options);
  return options;
 }
 function saveDraft(){
  try{
   const options=validate();
   if(!api.save(context,JSON.stringify(options)===JSON.stringify(defaults)?null:options))throw new Error("The active gear set changed. Reopen Advanced simulation.");
   showStatus("Simulation settings saved for this gear set.");
   return true;
  }catch(error){showStatus(error.message,true);return false;}
 }
 function dirtyDraft(){
  const applied=api.current().options??defaults;
  try{return JSON.stringify({...draft,rotation:JSON.parse(rotationText)})!==JSON.stringify(applied);}
  catch{return true;}
 }
 function updatePresetList(selected=""){
  presetList.replaceChildren(node("option",{value:"",text:"Current settings"}),node("option",{value:"default",text:"WoWSims defaults"}),
   ...api.presets(context.spec).map(entry=>node("option",{value:"preset:"+entry.name,text:entry.name})));
  presetList.value=selected;
 }
 function selectTab(index){
  tab=index;showStatus();render();document.getElementById("sim-adv-tab-"+index)?.focus();
 }
 function render(){
  tabButtons(bar,tabs,tab,"sim-adv-tab-",sheet,selectTab);
  actions.hidden=tab===4||!draft;
  $("sim-advanced-presets").hidden=tab===4||!draft;
  if(!draft)return;
  const content=[renderEncounter,renderTalents,renderConsumables,renderRotation,renderResults][tab]();
  sheet.replaceChildren(...content);
 }
 function renderEncounter(){
  return [node("div",{class:"sim-adv-grid"},[
   numeric("duration","Fight time (seconds)",1,simDurationLimit,"any"),numeric("variation","Random variation (± seconds)",0,simDurationLimit,"any"),
   field("sim-enemy-type","Enemy type",selectInput("sim-enemy-type",draft.enemyType,
    simEnemyTypes.map(type=>[type,type==="MobTypeUnknown"?"Unspecified":type.replace("MobType","")]),value=>{draft.enemyType=value;})),
   numeric("count","Number of enemies",1,simTargetLimit)
  ])];
 }
 function renderTalents(){
  const points=talentPoints(trees,draft.talents);
  const spent=node("p",{class:"sim-adv-help",text:points.flat().reduce((sum,value)=>sum+value,0)+" / 51 points"});
  const update=()=>{const issue=simTalentIssue(trees,draft.talents);showStatus(issue,!!issue);};
  const code=node("input",{id:"sim-talent-string",type:"text",maxlength:122,spellcheck:false,value:draft.talents,onChange:event=>{
   const value=event.target.value.trim(),issue=simTalentIssue(trees,value);
   draft.talents=value;
   if(issue){showStatus(issue,true);return;}
   showStatus();render();
  }});
  const panels=trees.map((tree,i)=>{
   const rows=tree.talents.map((talent,j)=>{
    const id="sim-talent-"+i+"-"+j;
    const choices=Array.from({length:talent.max+1},(_,rank)=>[rank,rank+" / "+talent.max]);
    return node("div",{class:"sim-adv-talent-row"},[node("label",{for:id,text:talent.name}),
     selectInput(id,points[i][j],choices,value=>{
      points[i][j]=Number(value);draft.talents=simTalentString(points);code.value=draft.talents;
      spent.textContent=points.flat().reduce((sum,value)=>sum+value,0)+" / 51 points";
      update();
     })]);
   });
   return node("details",{},[node("summary",{text:tree.name}),...rows]);
  });
  panels.find((_,i)=>points[i].some(Boolean))?.setAttribute("open","");
  return [field("sim-talent-string","WoWSims talent string",code),spent,...panels];
 }
 function renderConsumables(){
  const single=[],swaps=[],multiple=[];
  for(const spec of simConsumeFields){
   const [key,label,,,multi]=spec,id="sim-consume-"+key;
   const choices=simConsumeOptions(metadata.consumables,spec,classIds[context.className]).filter(item=>(item.lvl??0)<=60)
    .sort((a,b)=>a.name.localeCompare(b.name));
   if(multi){
    const selected=new Set(draft.consumables[key]??[]);
    multiple.push(node("details",{},[node("summary",{text:label}),node("div",{class:"sim-adv-checks"},choices.map(item=>node("label",{},[
     node("input",{type:"checkbox",checked:selected.has(item.id)?"":null,onChange:event=>{
      if(event.target.checked)selected.add(item.id);else selected.delete(item.id);
      draft.consumables[key]=[...selected];
     }}),document.createTextNode(item.name)
    ])))]));
   }else{
    const value=draft.consumables[key]??0;
    const options=[[0,"None"],...choices.map(item=>[item.id,item.name])];
    if(value&&!choices.some(item=>item.id===value))options.push([value,metadata.items[value]??"Item #"+value]);
    const fields=key.startsWith("swap")?swaps:single;
    fields.push(field(id,label,selectInput(id,value,options,choice=>{draft.consumables[key]=Number(choice);})));
   }
  }
  return [node("div",{class:"sim-adv-grid"},single),node("details",{},[node("summary",{text:"Item-swap consumables"}),
   node("div",{class:"sim-adv-grid"},swaps)]),...multiple];
 }
 function currentRotation(){
  try{return checkSimRotation(JSON.parse(rotationText));}catch{showStatus("Fix the rotation JSON before editing its action list.",true);return null;}
 }
 function updateRotation(change){
  const rotation=currentRotation();
  if(!rotation)return;
  change(rotation);rotationText=JSON.stringify(rotation,null,2);showStatus();render();
 }
 function renderRotation(){
  let priority=[];
  try{priority=JSON.parse(rotationText)?.priorityList??[];}catch{}
  const list=node("ol",{class:"sim-adv-priority"},Array.isArray(priority)?priority.map((entry,i)=>{
   const action=entry?.action,group=action?.groupReference?.groupName;
   const name=group||labelAction(action?.castSpell?.spellId??action?.channelSpell?.spellId??action?.multidot?.spellId);
   const text=name!=="Unknown action"?name:pretty(Object.keys(action??{}).find(key=>key!=="condition"))||"Action";
   const move=delta=>updateRotation(rotation=>{const order=rotation.priorityList;const [row]=order.splice(i,1);order.splice(i+delta,0,row);});
   return node("li",{},[node("span",{text}),button(entry?.hide?"Enable":"Disable",()=>updateRotation(rotation=>{rotation.priorityList[i].hide=!entry.hide;}),{"aria-label":(entry?.hide?"Enable ":"Disable ")+text}),
    button("↑",()=>move(-1),{"aria-label":"Move "+text+" up",disabled:i===0?"":null}),
    button("↓",()=>move(1),{"aria-label":"Move "+text+" down",disabled:i===priority.length-1?"":null})]);
  }):[]);
  const spell=node("input",{id:"sim-rotation-spell",type:"number",min:1,step:1});
  const add=button("Add cast",()=>{
   if(!Number.isSafeInteger(spell.valueAsNumber)||spell.valueAsNumber<1){showStatus("Enter a numeric spell ID.",true);return;}
   updateRotation(rotation=>{rotation.type="TypeAPL";(rotation.priorityList??=[]).push({action:{castSpell:{spellId:{spellId:spell.valueAsNumber}}}});});
  });
  const json=node("textarea",{id:"sim-rotation-json",class:"sim-adv-rotation",spellcheck:false,onInput:event=>{rotationText=event.target.value;}});
  json.value=rotationText;
  return [list,node("div",{class:"sim-adv-actions"},[field("sim-rotation-spell","Spell ID",spell),add]),
   field("sim-rotation-json","WoWSims rotation JSON",json),node("p",{class:"sim-adv-help",text:"Edit conditions, prepull actions, groups, and variables in the rotation JSON."})];
 }

 function resultContent(result){
  const {details,iterations,duration}=result;
  const rank=(rows,index=0)=>[...(rows??[])].sort((a,b)=>b.values[index]-a.values[index]);
  const rowName=row=>[labelAction(row.id),row.unit];
  const perFight=value=>fmt(value/iterations);
  const uptime=value=>fmt(duration?100*value/iterations/duration:0)+"%";
  if(!details)return node("p",{text:"Run Sim DPS to fill in the detailed results."});
  switch(resultTab){
   case 0:{
    const total=details.damage.reduce((sum,row)=>sum+row.values[0],0);
    return table(["Action","Source","Avg damage","Share"],rank(details.damage).map(row=>[
     ...rowName(row),perFight(row.values[0]),fmt(total?100*row.values[0]/total:0)+"%"]),"No damage was recorded.");
   }
   case 1:case 2:{
    const rows=resultTab===1?details.buffs:details.debuffs;
    return table(["Aura","Unit","Uptime","Avg procs"],rank(rows).map(row=>[...rowName(row),uptime(row.values[0]),perFight(row.values[1])]),"No auras were recorded.");
   }
   case 3:return table(["Action","Source","Avg rotation casts","Avg cast events"],rank(details.casts,1).map(row=>[
    ...rowName(row),perFight(row.values[0]),perFight(row.values[1])]),"No casts were recorded.");
   case 4:return table(["Action","Source","Resource","Avg actual change","Avg lost to cap","Avg events"],rank(details.resources,2).map(row=>[
    ...rowName(row),pretty(row.type?.replace(/^ResourceType/,"")),perFight(row.values[1]),perFight(Math.max(0,row.values[0]-row.values[1])),perFight(row.values[2])]),"No resource changes were recorded.");
   default:return renderTrace(result);
  }
 }
 function renderTrace(result){
  if(!trace||trace.result!==result){
   if(!traceTask)loadTrace(result);
   return node("p",{role:"status",text:"Generating the first fight’s trace…"});
  }
  if(trace.error)return node("div",{},[node("p",{text:trace.error}),button("Retry",()=>{trace=null;render();})]);
  const caption=node("p",{class:"sim-adv-help",text:"First fight in the run · "+fmt(trace.duration)+" seconds"});
  if(resultTab===6){
   const log=node("pre",{class:"sim-adv-log",tabindex:0});log.textContent=trace.log||"No combat log was recorded.";
   return node("div",{},[caption,log]);
  }
  const eventTable=node("div");
  const events=simTimeline(trace.log);
  const show=(kind,start=0)=>{
   const selected=events.filter(event=>!kind||event.kind===kind),end=Math.min(start+100,selected.length);
   const rows=selected.slice(start,end).map(event=>[fmt(event.time),event.text.replace(/\{(SpellID|ItemID):\s*(\d+)(?:[^}]*)\}/g,
    (_,field,id)=>labelAction(field==="SpellID"?{spellId:Number(id)}:{itemId:Number(id)})),event.kind]);
   const pages=selected.length>100?[node("div",{class:"sim-adv-actions"},[
    button("Previous",()=>show(kind,start-100),{disabled:start===0?"":null}),
    node("span",{class:"sim-adv-help",text:fmt(start+1)+"–"+fmt(end)+" of "+fmt(selected.length)+" events"}),
    button("Next",()=>show(kind,end),{disabled:end===selected.length?"":null})])]:[];
   eventTable.replaceChildren(table(["Time (sec)","Event","Category"],rows,"No events in this category."),...pages);
  };
  show("");
  const filter=field("sim-timeline-filter","Events",selectInput("sim-timeline-filter","",[["","All events"],...["Casts","Auras","Resources","Damage","Other"].map(kind=>[kind,kind])],show));
  return node("div",{},[caption,filter,eventTable]);
 }
 async function loadTrace(result){
  const controller=new AbortController(),task={controller,result};traceTask=task;
  try{
   const sample=await api.trace(result,controller.signal);
   if(traceTask===task)trace={...sample,result};
  }catch(error){if(traceTask===task&&!controller.signal.aborted)trace={error:error.message,result};}
  finally{
   if(traceTask===task){traceTask=null;if(dialog.open&&tab===4&&resultTab>=5)render();}
  }
 }
 function renderResults(){
  const nav=node("div",{class:"sim-adv-tabs",role:"tablist","aria-label":"Result breakdown"}),panel=node("div",{id:"sim-result-breakdown"});
  tabButtons(nav,resultsTabs,resultTab,"sim-detail-tab-",panel,index=>{
   resultTab=index;render();document.getElementById("sim-detail-tab-"+index)?.focus();
  });
  const {result,running,error}=api.result();
  if(traceTask&&traceTask.result!==result)cancelTrace();
  panel.append(result?resultContent(result):node("p",{text:running?"Simulation running. The breakdown will appear when it finishes.":"Run Sim DPS to see the detailed results."}));
  const dirty=dirtyDraft();
  const controls=running?button("Cancel sim",()=>api.run()):button(dirty?"Save and Sim DPS":result?"Sim DPS again":"Sim DPS",()=>{
   if(!dirty||saveDraft())api.run();
  });
  const heading=result?node("p",{class:"sim-adv-help",text:fmt(result.iterations)+" fights · "+fmt(result.duration)+" sec average · WoWSims "+result.version+(running?" · Previous run":"")}):null;
  const notice=error?node("p",{class:"sim-adv-status error",role:"status",text:error}):null;
  return [controls,...(running?[node("p",{id:"sim-adv-live",role:"status",text:liveResult()})]:[]),
   ...(notice?[notice]:[]),...(heading?[heading]:[]),nav,panel];
 }
 function liveResult(){
  const {progress,result}=api.result();
  if(Number.isFinite(progress?.averageDps))return fmt(progress.averageDps)+" running average DPS · "+fmt(progress.iterations)+" fights";
  const previous=result?.metrics.find(([label])=>label==="DPS")?.[1];
  return Number.isFinite(previous)?fmt(previous)+" DPS from the previous run":"Starting simulation…";
 }

 presetList.addEventListener("change",()=>{
  const value=presetList.value;
  const preset=value.startsWith("preset:")?api.presets(context.spec).find(entry=>entry.name===value.slice(7)):null;
  if(preset)presetName.value=preset.name;
  else presetName.value="";
  setDraft(preset?.options??(value==="default"?defaults:api.current().options));
  showStatus();render();
 });
 $("sim-advanced-reset").addEventListener("click",()=>{
  setDraft(defaults);presetName.value="";updatePresetList("default");showStatus("Defaults loaded. Save to apply them to this set.");render();
 });
 $("sim-preset-save").addEventListener("click",()=>{
  if(!presetName.value.trim()){showStatus("Enter a preset name.",true);presetName.focus();return;}
  try{
   const saved=api.savePreset(context.spec,presetName.value,validate());
   if(!saved)throw new Error("Enter a preset name.");
   updatePresetList("preset:"+saved.name);showStatus("Preset saved. Use Save to apply these settings to this gear set.");
  }catch(error){showStatus(error.message,true);}
 });
 $("sim-advanced-form").addEventListener("submit",event=>{
  event.preventDefault();
  saveDraft();
 });
 dialog.addEventListener("close",cancelTrace);
 return {
  async open(initialTab=0){
   context=api.current();
   const session=context;
   tab=initialTab;resultTab=0;draft=null;trace=null;cancelTrace();presetName.value="";showStatus();render();
   sheet.replaceChildren(node("p",{text:"Loading simulator settings…"}));sheet.setAttribute("aria-busy","true");
   if(!dialog.open)dialog.showModal();
   try{
    const [presets,info]=await simEditorData();
    if(context!==session||!dialog.open)return;
    preset=presets[session.spec];metadata=info;trees=info.talents[session.className];
    if(!preset||!trees)throw new Error("No simulator settings are available for this spec.");
    defaults=defaultSimConfig(preset);setDraft(session.options);
    const selected=api.presets(session.spec).find(entry=>JSON.stringify(entry.options)===JSON.stringify(draft));
    updatePresetList(selected?"preset:"+selected.name:session.options?"":"default");
    if(selected)presetName.value=selected.name;
    render();
   }catch(error){if(context===session){sheet.replaceChildren();showStatus(error.message,true);}}
   finally{if(context===session)sheet.removeAttribute("aria-busy");}
  },
  refresh(){if(dialog.open&&draft&&tab===4)render();},
  progress(){const live=$("sim-adv-live");if(live)live.textContent=liveResult();}
 };
}
