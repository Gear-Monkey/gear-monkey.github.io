import {simulationCacheBuild,simulationRequest,simulationSummary,simulationVersion} from "./simulation.a1756bc911b0.mjs";
import {runPrecisionBlocks,simulationBlock} from "./simulation-precision.a1756bc911b0.mjs";

const workerUrl=new URL(import.meta.url);
const retry=workerUrl.searchParams.get("retry");

async function asset(name){
 const file=name==="sim-presets"?"sim-presets.json.gz":
  name+"-"+simulationVersion+(name==="engine"?".wasm":".json")+".gz";
 const url=new URL("./assets/wowsims/"+file,import.meta.url);
 if(name==="sim-presets")url.searchParams.set("version",simulationVersion);
 if(retry)url.searchParams.set("retry",retry);
 const response=await fetch(url);
 if(!response.ok)throw new Error("Could not load the WoWSims "+name+" (HTTP "+response.status+").");
 return new Response(response.body.pipeThrough(new DecompressionStream("gzip")));
}

async function startEngine(module){
 const runtime=new URL("./assets/wowsims/wasm_exec-"+simulationVersion+".js",import.meta.url);
 if(retry)runtime.searchParams.set("retry",retry);
 await import(runtime.href);
 const go=new globalThis.Go();
 const instance=await WebAssembly.instantiate(module,go.importObject);
 const ready=Promise.withResolvers();
 globalThis.wasmready=ready.resolve;
 go.run(instance).then(()=>ready.reject(new Error("The WoWSims engine stopped.")),ready.reject);
 await ready.promise;
}

function simulate(request){
 const raw=globalThis.raidSimJson(JSON.stringify(request));
 if(!raw)throw new Error("WoWSims could not read these settings. Check the rotation JSON and try again.");
 return JSON.parse(raw);
}

function sendToWorker(worker,input){
 return new Promise((resolve,reject)=>{
  worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data);
  worker.onerror=event=>{event.preventDefault();reject(new Error("A WoWSims worker stopped."));};
  worker.postMessage(input);
 });
}

async function startBlockWorker({data:{module,request}}){
 try{
  await startEngine(module);
  self.onmessage=({data:{offset,iterations}})=>{
   try{self.postMessage(simulationBlock(request,offset,iterations,simulate));}
   catch(error){self.postMessage({error:error.message});}
  };
  self.postMessage({ready:true});
 }catch(error){self.postMessage({error:error.message});}
}

async function simulateSet({data:input}){
 let startup=true;
 const workers=[];
 const closeWorkers=()=>{for(const worker of workers.splice(0))worker.terminate();};
 try{
  if(input.trace&&(input.expected?.version!==simulationVersion||input.expected?.cacheBuild!==simulationCacheBuild)){
   startup=false;
   throw new Error("WoWSims updated. Rerun this gear set to generate a matching timeline and log.");
  }
  const [presets,database]=await Promise.all([
   asset("sim-presets").then(response=>response.json()),
   asset("sim-data").then(response=>response.json())
  ]);
  startup=false;
  const request=simulationRequest(input,presets,database,input.trace||input.spellbook?1:undefined);
  startup=true;
  const module=await WebAssembly.compile(await (await asset("engine")).arrayBuffer());
  if(input.spellbook){
   await startEngine(module);
   startup=false;
   self.postMessage({running:true});
   const log=console.log;
   let raw;
   // The JSON bridge logs the whole player database during ComputeStats.
   console.log=(...args)=>{if(!String(args[0]).includes("Compute stats request:"))log(...args);};
   try{raw=globalThis.computeStatsJson(JSON.stringify({raid:request.raid,encounter:request.encounter,skipRotation:true}));}
   finally{console.log=log;}
   const stats=raw?JSON.parse(raw):null;
   const info=stats?.raidStats?.parties?.[0]?.players?.[0]?.metadata;
   if(stats?.errorResult||!info)throw new Error("WoWSims could not load abilities for this build.");
   const category=entry=>entry.category?.replace(/^ActionCategory(Unknown)?/,"").replace(/([a-z])([A-Z])/g,"$1 $2");
   const spells=(info.spells??[]).filter(spell=>spell.id).map(spell=>({id:spell.id,source:category(spell)||"Spell",castable:spell.isCastable,
    channeled:spell.isChanneled,friendly:spell.isFriendly,prepullOnly:spell.prepullOnly,encounterOnly:spell.encounterOnly}));
   const auras=(info.auras??[]).filter(aura=>aura.id).map(aura=>({id:aura.id,source:category(aura)||"Aura"}));
   self.postMessage({result:[...spells,...auras]});
   return;
  }
  if(input.trace){
   await startEngine(module);
   startup=false;
   self.postMessage({running:true});
   request.simOptions.debug=true;
   const trace=simulate(request);
   simulationSummary(trace,request,input.role);
   self.postMessage({result:{log:trace.logs??"",duration:trace.firstIterationDuration||trace.avgIterationDuration}});
   return;
  }
  const count=Math.min(12,Math.floor((self.navigator.hardwareConcurrency??1)*0.75));
  // Use the native full run for healing or health-based encounters, which can need a presim.
  const incremental=input.role!=="healer"&&!request.encounter.useHealth;
  if(count>1&&incremental){
   const url=new URL(workerUrl);
   url.searchParams.set("block","1");
   try{
    for(let i=0;i<count;i++)workers.push(new Worker(url,{type:"module"}));
    await Promise.all(workers.map(worker=>sendToWorker(worker,{module,request})));
   }catch{closeWorkers();}
  }
  if(workers.length===0)await startEngine(module);
  startup=false;
  self.postMessage({running:true});
  const blocks=workers.length?workers.map(worker=>(offset,iterations)=>sendToWorker(worker,{offset,iterations})):
   [(offset,iterations)=>simulationBlock(request,offset,iterations,simulate)];
  const resultData=incremental?
   await runPrecisionBlocks(request,blocks,progress=>self.postMessage({progress})):simulate(request);
  const result=simulationSummary(resultData,request,input.role);
  self.postMessage({result:{...result,version:simulationVersion,cacheBuild:simulationCacheBuild}});
 }catch(error){
  self.postMessage({error:error.message||"WoWSims could not run this set.",startup});
 }finally{
  closeWorkers();
 }
}

self.onmessage=workerUrl.searchParams.has("block")?startBlockWorker:simulateSet;
