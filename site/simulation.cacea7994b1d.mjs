import {wowSimsItems} from "./sets.cacea7994b1d.mjs";
import {wowSimsRelease} from "./simulation-release.cacea7994b1d.mjs";

export const simulationVersion=wowSimsRelease.version;
export const simulationIterations=300;
const races={
 Human:"RaceHuman",Dwarf:"RaceDwarf","Night Elf":"RaceNightElf",Gnome:"RaceGnome",Orc:"RaceOrc",
 Undead:"RaceUndead",Tauren:"RaceTauren",Troll:"RaceTroll",
 "High Order Skyborne":"RaceHighOrderSkyborne","Windshaper Skyborne":"RaceWindshaperSkyborne"
};

export function simulationInput(settings,profile,picks,pendingIds){
 if(settings.profile==="druid-resto"){
  throw new Error("WoWSims has a gear planner for Restoration Druid. Its healing simulator is unavailable.");
 }
 const preset=settings.profile==="rogue-daggers"&&settings.rogueMode==="sub"?"rogue-sub":settings.profile;
 return {
  preset,role:profile.role,race:races[settings.race],
  items:wowSimsItems(profile,picks,pendingIds),
  names:Object.fromEntries(picks.filter(Boolean).map(item=>[item.baseItemId??item.id,item.name]))
 };
}

export function simulationRequest(input,presets,database){
 const preset=presets[input.preset];
 if(!preset||!input.race)throw new Error("This character has no WoWSims simulation preset.");
 const itemIds=[...new Set(input.items.flatMap(item=>item.id?[item.id]:[]))];
 const itemsById=new Map(database.items.map(item=>[item.id,item]));
 const missing=itemIds.filter(id=>!itemsById.has(id));
 if(missing.length){
  throw new Error("This WoWSims build is missing: "+missing.map(id=>input.names[id]||"item #"+id).join(", ")+".");
 }
 const suffixIds=new Set(input.items.map(item=>item.randomSuffix).filter(Boolean));
 const randomSuffixes=database.randomSuffixes.filter(suffix=>suffixIds.has(suffix.id));
 if(randomSuffixes.length!==suffixIds.size)throw new Error("This WoWSims build is missing an equipped item's random suffix.");

 const {raid,encounter}=structuredClone(preset);
 const player=raid.parties[0].players[0];
 // Only the active set supplies gear. The preset supplies talents, rotation and raid setup.
 player.race=input.race;
 player.equipment={items:input.items};
 player.database={
  items:itemIds.map(id=>itemsById.get(id)),randomSuffixes,
  itemEffectRandPropPoints:database.itemEffectRandPropPoints,
  consumables:database.consumables,spellEffects:database.spellEffects
 };
 return {raid,encounter,type:"SimTypeIndividual",simOptions:{iterations:simulationIterations,randomSeed:"12063"}};
}

export function simulationSummary(result,request,role){
 if(result?.error?.message)throw new Error(result.error.message.split("\n")[0]);
 const player=result?.raidMetrics?.parties?.[0]?.players?.[0];
 if(!player||result.iterationsDone!==request.simOptions.iterations){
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
  metrics,iterations:result.iterationsDone,duration:result.avgIterationDuration||request.encounter.duration,
  targets:request.encounter.targets.length
 };
}

class SimulationStartupError extends Error {}
let workerUrl=new URL("./simulation-worker.cacea7994b1d.mjs",import.meta.url);

export async function runSetSimulation(input,{signal,onRunning,onRetry}){
 try{
  return await runWorker(workerUrl,input,signal,onRunning);
 }catch(error){
  if(!(error instanceof SimulationStartupError))throw error;
  signal.throwIfAborted();
  // A tab can outlive its deployed bundle. The stable entry loads the current worker.
  const currentWorker=new URL("simulation-worker.mjs",import.meta.url);
  currentWorker.searchParams.set("retry",Date.now());
  onRetry?.();
  const result=await runWorker(currentWorker,input,signal,onRunning);
  workerUrl=currentWorker;
  return result;
 }
}

function runWorker(url,input,signal,onRunning){
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const worker=new Worker(url,{type:"module"});
  let running=false;
  const timer=setTimeout(()=>finish(reject,new Error("WoWSims timed out. Try running the set again.")),75000);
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
   if(data.running){running=true;onRunning();}
   else if(data.error)finish(reject,data.startup?new SimulationStartupError(data.error):new Error(data.error));
   else finish(resolve,data.result);
  };
  try{worker.postMessage(input);}
  catch(error){finish(reject,error);}
 });
}
