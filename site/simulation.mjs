import {wowSimsItems} from "./sets.6b0bdd418b12.mjs";
import {wowSimsRelease} from "./simulation-release.6b0bdd418b12.mjs";
import {simulationResultCache} from "./simulation-cache.6b0bdd418b12.mjs";
import {applySimConfig,simItemAvailable} from "./simulation-config.6b0bdd418b12.mjs";
import {collectSimDetails} from "./simulation-details.6b0bdd418b12.mjs";

export const simulationVersion=wowSimsRelease.version;
export const simulationTargetErrorPct=0.1;
export const simulationCacheBuild="a3111a0d41314cb0d062b5481eb66b0b8f8b01a50732db1ead1c81778e6079ad";
const simulationMaxIterations=100_000;
const precisionMetrics={tank:"PrecisionMetricTps",healer:"PrecisionMetricHps"};
const partyBuffItems={darkspear:[12802]};
const debuffItems={armorShatter:[12798],punctureArmor:[13204,13286,9485]};
const races={
 Human:"RaceHuman",Dwarf:"RaceDwarf","Night Elf":"RaceNightElf",Gnome:"RaceGnome",Orc:"RaceOrc",
 Undead:"RaceUndead",Tauren:"RaceTauren",Troll:"RaceTroll",
 "High Order Skyborne":"RaceHighOrderSkyborne","Windshaper Skyborne":"RaceWindshaperSkyborne"
};
// WoWSims' proto IDs, also used in consumable class, race and skill requirements.
const classIds={ClassWarrior:1,ClassPaladin:2,ClassHunter:3,ClassRogue:4,ClassPriest:5,ClassShaman:7,ClassMage:8,ClassWarlock:9,ClassDruid:11};
const raceIds=["RaceUnknown","RaceBloodElf","RaceDwarf","RaceGnome","RaceHuman","RaceNightElf","RaceOrc","RaceTauren",
 "RaceTroll","RaceUndead","RaceHighOrderSkyborne","RaceWindshaperSkyborne"];
const professionIds=["ProfessionUnknown","Alchemy","Blacksmithing","Enchanting","Engineering","Herbalism","Inscription",null,"Leatherworking","Mining","Skinning","Tailoring"];
const rotationConsumableFields={1:["potions","resourcePotId","defensivePotId","offensivePotId"],12:["conjuredItems","conjuredId"]};

function addRotationConsumables(player,items){
 const referenced=new Set();
 function collect(node){
  if(!node||typeof node!=="object"||node.hide===true)return;
  if(Number.isSafeInteger(node.itemId))referenced.add(node.itemId);
  Object.values(node).forEach(collect);
 }
 collect(player.rotation);
 if(!referenced.size)return;
 const classId=classIds[player.class]??player.class,raceId=typeof player.race==="string"?raceIds.indexOf(player.race):player.race;
 const skills=new Map([1,2].map(index=>{
  const profession=player["profession"+index];
  return [typeof profession==="string"?professionIds.indexOf(profession):profession,player["prof"+index+"Rank"]||300];
 }));
 for(const item of items){
  const fields=rotationConsumableFields[item.type];
  if(!fields||!referenced.has(item.id)||item.classAllowlist?.length&&!item.classAllowlist.includes(classId)||
   item.raceAllowlist?.length&&!item.raceAllowlist.includes(raceId)||item.requiredProfession&&(skills.get(item.requiredProfession)??0)<(item.reqProfRank||1))continue;
  if(!simItemAvailable(item.id,player.equipment.items[1]?.id))continue;
  const consumes=player.consumables??={};
  if(fields.some(key=>[consumes[key]].flat().includes(item.id)))continue;
  // The upstream UI registers legal alternatives so explicit item casts in an APL can resolve.
  (consumes[fields[0]]??=[]).push(item.id);
 }
}

function addDefaultTrinketActions(player,onUseTrinkets){
 const {rotation}=player;
 if(!rotation?.priorityList)return;
 const actions=[...rotation.priorityList,...(rotation.groups??[]).flatMap(group=>group.actions??[])].filter(row=>!row.hide).map(row=>row.action);
 if(actions.some(action=>action?.autocastOtherCooldowns))return;
 const handled=new Set(actions.map(action=>action?.castSpell?.spellId?.itemId));
 const picked=player.equipment.items.slice(12,14).flatMap(({id}={})=>id?[id]:[]);
 const additions=[...new Set(picked)].filter(id=>onUseTrinkets.has(id)&&!handled.has(id));
 rotation.priorityList.unshift(...additions.map(itemId=>({action:{castSpell:{spellId:{itemId}}}})));
}

export function simPresetId(settings){
 if(settings.profile==="warrior-fury"&&settings.twoHandMode)return "warrior-fury-2h";
 return settings.profile==="rogue-daggers"&&settings.rogueMode==="sub"?"rogue-sub":settings.profile;
}

export function simulationInput(settings,profile,picks,pendingIds,custom,allowEmpty=false){
 if(settings.profile==="druid-resto"){
  throw new Error("WoWSims has a gear planner for Restoration Druid. Its healing simulator is unavailable.");
 }
 return {
  preset:simPresetId(settings),role:profile.role,race:races[settings.race],front:settings.front,custom,
  items:wowSimsItems(profile,picks,pendingIds,allowEmpty,settings.enchants),
  names:Object.fromEntries(picks.filter(Boolean).map(item=>[item.baseItemId??item.id,item.name]))
 };
}

export function simulationSetup(input,presets,consumables=[],onUseTrinkets=new Set()){
 const preset=presets[input.preset];
 if(!preset||!input.race)throw new Error("This character has no WoWSims simulation preset.");
 const {raid,encounter}=structuredClone(preset);
 applySimConfig(raid,encounter,structuredClone(input.custom));
 const player=raid.parties[0].players[0];
 player.race=input.race;
 if(typeof input.front==="boolean")player.inFrontOfTarget=input.front;
 player.equipment={items:input.items};
 const defaultRotation=preset.raid.parties[0].players[0].rotation;
 if(!input.custom?.rotation||JSON.stringify(input.custom.rotation)===JSON.stringify(defaultRotation))addDefaultTrinketActions(player,onUseTrinkets);
 addRotationConsumables(player,consumables);
 return {raid,encounter};
}

export function simulationRequest(input,presets,database,iterations){
 const itemIds=[...new Set(input.items.flatMap(item=>item.id?[item.id]:[]))];
 const itemsById=new Map(database.items.map(item=>[item.id,item]));
 const missing=itemIds.filter(id=>!itemsById.has(id));
 if(missing.length){
  throw new Error("This WoWSims build is missing: "+missing.map(id=>input.names[id]||"item #"+id).join(", ")+".");
 }
 const trinkets=new Set(itemIds.filter(id=>{
  const item=itemsById.get(id);
  return item.type===12&&item.itemEffects?.some(effect=>effect.onUse);
 }));
 const {raid,encounter}=simulationSetup(input,presets,database.consumables,trinkets);
 const suffixIds=new Set(input.items.map(item=>item.randomSuffix).filter(Boolean));
 const randomSuffixes=database.randomSuffixes.filter(suffix=>suffixIds.has(suffix.id));
 if(randomSuffixes.length!==suffixIds.size)throw new Error("This WoWSims build is missing an equipped item's random suffix.");
 const enchantIds=new Set(input.items.map(item=>item.enchant).filter(Boolean));
 const enchants=enchantIds.size?(database.enchants??[]).filter(enchant=>enchantIds.has(enchant.effectId)):[];
 if(new Set(enchants.map(enchant=>enchant.effectId)).size!==enchantIds.size){
  throw new Error("This WoWSims build is missing an equipped enchant.");
 }

 const party=raid.parties[0],player=party.players[0];
 const carriedItems=new Set(itemIds);
 for(const [effects,items] of [[party.buffs,partyBuffItems],[raid.debuffs,debuffItems]]){
  for(const [field,ids] of Object.entries(items))if(effects?.[field])for(const id of ids){
   if(itemsById.has(id))carriedItems.add(id);
  }
 }
 player.database={
  items:[...carriedItems].map(id=>itemsById.get(id)),randomSuffixes,enchants,
  itemEffectRandPropPoints:database.itemEffectRandPropPoints,
  consumables:database.consumables,spellEffects:database.spellEffects
 };
 const simOptions={iterations:iterations??simulationMaxIterations,randomSeed:"12063"};
 if(iterations===undefined){
  simOptions.precision={targetErrorPct:simulationTargetErrorPct,metric:precisionMetrics[input.role]??"PrecisionMetricDps"};
 }
 return {raid,encounter,type:"SimTypeIndividual",simOptions};
}

export function simulationSummary(result,request,role){
 if(result?.error?.message)throw new Error(result.error.message.split("\n")[0]);
 const player=result?.raidMetrics?.parties?.[0]?.players?.[0];
 const {iterations:limit,precision}=request.simOptions;
 const completed=result?.iterationsDone,errorPct=result?.errorPct;
 const validCount=Number.isInteger(completed)&&completed>0&&completed<=limit;
 const reachedTarget=precision&&Number.isFinite(errorPct)&&errorPct>=0&&errorPct<=precision.targetErrorPct;
 const validPrecision=!precision||Number.isFinite(errorPct)&&errorPct>=0;
 if(!player||!validCount||!validPrecision||(!reachedTarget&&completed!==limit)){
  throw new Error("WoWSims could not finish this simulation.");
 }
 const dps=player.dps;
 // The WoWSims DPS readout displays the player's mean and per-iteration standard deviation.
 const deviation=Number.isFinite(dps?.stdev)&&dps.stdev>=0?dps.stdev:null;
 const dpsMetric=["DPS",dps?.avg,deviation];
 const metrics=role==="healer"?[["HPS",player.hps?.avg]]:
  role==="tank"?[["TPS",player.threat?.avg],["Damage taken / sec",player.dtps?.avg],dpsMetric]:[dpsMetric];
 if(metrics.some(([,value])=>!Number.isFinite(value)))throw new Error("WoWSims returned incomplete results.");
 return {
  metrics,details:result.details??collectSimDetails(result),iterations:completed,duration:result.avgIterationDuration||request.encounter.duration,
  ...(precision?{precision:{errorPct,targetErrorPct:precision.targetErrorPct,reachedTarget}}:{}),
  targets:request.encounter.targets.length
 };
}

class SimulationStartupError extends Error {}
let workerUrl=new URL("./simulation-worker.6b0bdd418b12.mjs",import.meta.url);
let activeCacheBuild=simulationCacheBuild;
const resultCache=new Map();
const diskResults=simulationResultCache();

function currentWorkerUrl(){
 const url=new URL("simulation-worker.mjs",import.meta.url);
 url.searchParams.set("retry",Date.now());
 return url;
}

export async function runSimulationTrace(input,signal,expected){
 return runSimulatorTool({...input,trace:true,expected:{version:expected.version,cacheBuild:expected.cacheBuild}},signal);
}

export function runSimulationSpellbook(input,signal){return runSimulatorTool({...input,spellbook:true},signal);}

async function runSimulatorTool(input,signal){
 try{return await runWorker(workerUrl,input,signal,()=>{});}
 catch(error){
  if(!(error instanceof SimulationStartupError))throw error;
  signal.throwIfAborted();
  return runWorker(currentWorkerUrl(),input,signal,()=>{});
 }
}

function rememberResult(key,result){
 if(resultCache.size>=32)resultCache.delete(resultCache.keys().next().value);
 resultCache.set(key,result);
}

export async function runSetSimulation(input,{signal,onRunning,onRetry,onProgress}){
 signal.throwIfAborted();
 const key=JSON.stringify([input.preset,input.role,input.race,input.front,input.items,input.custom]);
 const cached=resultCache.get(key)??await diskResults.read(activeCacheBuild,key);
 signal.throwIfAborted();
 if(cached){
  if(!resultCache.has(key))rememberResult(key,cached);
  return {...cached,cached:true};
 }
 let result;
 try{
  result=await runWorker(workerUrl,input,signal,onRunning,onProgress);
 }catch(error){
  if(!(error instanceof SimulationStartupError))throw error;
  signal.throwIfAborted();
  // A tab can outlive its deployed bundle. The stable entry loads the current worker.
  const currentWorker=currentWorkerUrl();
  onRetry?.();
  result=await runWorker(currentWorker,input,signal,onRunning,onProgress);
  workerUrl=currentWorker;
  resultCache.clear();
 }
 if(result.precision){
  if(result.cacheBuild!==activeCacheBuild)resultCache.clear();
  activeCacheBuild=result.cacheBuild;
  rememberResult(key,result);
  await diskResults.write(activeCacheBuild,key,result);
 }
 return result;
}

function runWorker(url,input,signal,onRunning,onProgress){
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const worker=new Worker(url,{type:"module"});
  let running=false;
  const timer=setTimeout(()=>finish(reject,new SimulationStartupError("WoWSims took too long to load. Try running the set again.")),75000);
  const abort=()=>finish(reject,signal.reason);
  function finish(callback,value){
   clearTimeout(timer);
   signal.removeEventListener("abort",abort);
   worker.terminate();
   callback(value);
  }
  signal.addEventListener("abort",abort,{once:true});
  worker.onerror=event=>{
   event.preventDefault();
   const error=running?new Error("The WoWSims engine stopped while running this set."):
    new SimulationStartupError("The WoWSims engine could not start. Try again.");
   finish(reject,error);
  };
  worker.onmessage=({data})=>{
   if(data.running){running=true;clearTimeout(timer);onRunning();}
   else if(data.progress)onProgress?.(data.progress);
   else if(data.error)finish(reject,data.startup?new SimulationStartupError(data.error):new Error(data.error));
   else finish(resolve,data.result);
  };
  try{worker.postMessage(input);}
  catch(error){finish(reject,error);}
 });
}
