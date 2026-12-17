import {createNode as node} from "./ui.bcb04cb49a6c.mjs";
import {simulationCacheBuild,simulationVersion} from "./simulation.bcb04cb49a6c.mjs";
import {applySimConfig,checkSimRotation,defaultSimConfig,simDurationLimit,simEnemyLevels,simEnemyTypes,simTalentIssue,simTargetLimit} from "./simulation-config.bcb04cb49a6c.mjs";
import {simulationTalentEditor} from "./simulation-talent-editor.bcb04cb49a6c.mjs";
import {simulationConsumablesEditor} from "./simulation-consumables-editor.bcb04cb49a6c.mjs";
import {rotationBook,rotationSchemaIssue,simulationRotationEditor} from "./simulation-rotation-editor.bcb04cb49a6c.mjs";
import {simTimeline} from "./simulation-details.bcb04cb49a6c.mjs";

const tabs=["Encounter","Talents","Consumables","Buffs","Debuffs","Rotation","Detailed results"];
const resultsIndex=tabs.indexOf("Detailed results");
const resultsTabs=["Damage","Buffs","Debuffs","Casts","Resources","Timeline","Log"];
const classIds={warrior:1,paladin:2,hunter:3,rogue:4,priest:5,shaman:7,mage:8,warlock:9,druid:11};
const number=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
const pretty=value=>String(value??"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,char=>char.toUpperCase());
const fmt=value=>number.format(value);
let dataPromise;
function simEditorData(){
 const load=async file=>{
  const url=new URL("./assets/wowsims/"+file,import.meta.url);
  url.searchParams.set("build",simulationCacheBuild??simulationVersion);
  const response=await fetch(url);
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
 let classBook=[],spellbook=null;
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
  draft=structuredClone({...defaults,...options});
  rotationText=JSON.stringify(draft.rotation,null,2);
 }
 function validate(){
  if(!draft)throw new Error("Wait for the simulator settings to load.");
  const issue=simTalentIssue(trees,draft.talents);
  if(issue&&draft.talents!==defaults.talents)throw new Error(issue);
  let rotation;
  try{rotation=JSON.parse(rotationText);}catch{throw new Error("Fix the rotation JSON before saving.");}
  const aplIssue=rotationSchemaIssue(metadata.apl,rotation);
  if(aplIssue)throw new Error(aplIssue);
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
  const applied={...defaults,...api.current().options};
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
  actions.hidden=tab===resultsIndex||!draft;
  $("sim-advanced-presets").hidden=tab===resultsIndex||!draft;
  if(!draft)return;
  const content=[renderEncounter,renderTalents,renderConsumables,()=>renderAuras([["raidBuffs","Raid buffs"],
   ["partyBuffs","Party buffs"],["playerBuffs","Personal buffs"]]),()=>renderAuras([["debuffs","Enemy debuffs"]]),renderRotation,renderResults][tab]();
  sheet.replaceChildren(...content);
 }
 function renderEncounter(){
  return [node("div",{class:"sim-adv-grid"},[
   numeric("duration","Fight time (seconds)",1,simDurationLimit,"any"),numeric("variation","Random variation (± seconds)",0,simDurationLimit,"any"),
   field("sim-enemy-type","Enemy type",selectInput("sim-enemy-type",draft.enemyType,
    simEnemyTypes.map(type=>[type,type==="MobTypeUnknown"?"Unspecified":type.replace("MobType","")]),value=>{draft.enemyType=value;})),
   field("sim-enemy-level","Mob level",selectInput("sim-enemy-level",draft.enemyLevel,
    simEnemyLevels.map(level=>[level,String(level)]),value=>{draft.enemyLevel=Number(value);})),
   numeric("count","Number of enemies",1,simTargetLimit)
  ])];
 }
 function renderTalents(){
  return simulationTalentEditor({trees,spells:metadata.spellIcons,value:draft.talents,
   change:value=>{draft.talents=value;},status:showStatus,weaponSpeed:metadata.weapons[context.equipment?.main]?.speed});
 }
 function renderConsumables(){
  return simulationConsumablesEditor({metadata,player:preset.raid.parties[0].players[0],classId:classIds[context.className],
   race:context.race,value:draft.consumables,equipment:context.equipment,
   order:{...context.consumableOrder,enemyType:draft.enemyType,enemyLevel:draft.enemyLevel}});
 }
 function renderAuras(groups){
  return groups.map(([scope,title])=>{
   const effects=draft[scope];
   const controls=metadata.auras[scope].map(({field:key,label,kind,ranks,max})=>{
    const id="sim-"+scope+"-"+key,current=effects[key];
    const write=value=>{effects[key]=value;};
    if(kind==="Boolean")return node("label",{class:"sim-aura-toggle",for:id},[
     node("input",{id,type:"checkbox",checked:current?"":null,onChange:event=>write(event.target.checked)}),node("span",{text:label})]);
    if(kind==="Number")return field(id,label,node("input",{id,type:"number",min:0,step:"any",value:current??0,
     onInput:event=>write(event.target.value===""?0:event.target.valueAsNumber)}));
    if(kind==="Tristate"){
     const states=["Missing","Regular","Improved"].map((name,index)=>["TristateEffect"+name,index?name:"Off"]);
     return field(id,label,selectInput(id,typeof current==="number"?states[current]?.[0]:current??states[0][0],states,write));
    }
    const levels=ranks??Array.from({length:max},(_,index)=>String(index+1));
    return field(id,label,selectInput(id,current??0,[[0,"Off"],...levels.map((text,index)=>[index+1,text])],value=>write(Number(value))));
   });
   return node("section",{class:"sim-consume-set"},[node("h3",{text:title}),node("div",{class:"sim-adv-grid"},controls)]);
  });
 }
 function renderRotation(){
  const options={...draft,rotation:defaults.rotation};
  const key=JSON.stringify(options);
  const loadBook=()=>{
   if(spellbook?.key!==key){
    spellbook?.controller.abort();
    const controller=new AbortController();
    spellbook={key,controller,promise:Promise.resolve().then(()=>api.spellbook(options,controller.signal))};
   }
   return spellbook.promise;
  };
  return simulationRotationEditor({metadata,getText:()=>rotationText,setText:text=>{rotationText=text;},status:showStatus,
   book:classBook,loadBook,describe:labelAction,iconFor:id=>id?.spellId?metadata.spellIcons[id.spellId]:metadata.itemIcons[id?.itemId]});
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
   if(traceTask===task){traceTask=null;if(dialog.open&&tab===resultsIndex&&resultTab>=5)render();}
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
 dialog.addEventListener("close",()=>{cancelTrace();spellbook?.controller.abort();spellbook=null;});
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
    classBook=rotationBook(Object.entries(presets).filter(([spec])=>spec.startsWith(session.className+"-"))
     .map(([,value])=>value.raid.parties[0].players[0].rotation));
   const selected=api.presets(session.spec).find(entry=>JSON.stringify({...defaults,...entry.options})===JSON.stringify(draft));
    updatePresetList(selected?"preset:"+selected.name:session.options?"":"default");
    if(selected)presetName.value=selected.name;
    render();
   }catch(error){if(context===session){sheet.replaceChildren();showStatus(error.message,true);}}
   finally{if(context===session)sheet.removeAttribute("aria-busy");}
  },
  refresh(){if(dialog.open&&draft&&tab===resultsIndex)render();},
  progress(){const live=$("sim-adv-live");if(live)live.textContent=liveResult();}
 };
}
