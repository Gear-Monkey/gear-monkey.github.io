import {simulationRequest,simulationSummary,simulationVersion} from "./simulation.cacea7994b1d.mjs";

const retry=new URL(import.meta.url).searchParams.get("retry");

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

async function startEngine(){
 const runtime=new URL("./assets/wowsims/wasm_exec-"+simulationVersion+".js",import.meta.url);
 if(retry)runtime.searchParams.set("retry",retry);
 const [data]=await Promise.all([asset("engine"),import(runtime.href)]);
 const go=new globalThis.Go();
 const {instance}=await WebAssembly.instantiate(await data.arrayBuffer(),go.importObject);
 const ready=Promise.withResolvers();
 globalThis.wasmready=ready.resolve;
 go.run(instance).then(()=>ready.reject(new Error("The WoWSims engine stopped.")),ready.reject);
 await ready.promise;
}

self.onmessage=async({data:input})=>{
 let startup=true;
 try{
  const [presets,database]=await Promise.all([
   asset("sim-presets").then(response=>response.json()),
   asset("sim-data").then(response=>response.json())
  ]);
  startup=false;
  const request=simulationRequest(input,presets,database);
  startup=true;
  await startEngine();
  startup=false;
  self.postMessage({running:true});
  const raw=globalThis.raidSimJson(JSON.stringify(request));
  const result=simulationSummary(raw?JSON.parse(raw):null,request,input.role);
  self.postMessage({result:{...result,version:simulationVersion}});
 }catch(error){
  self.postMessage({error:error.message||"WoWSims could not run this set.",startup});
 }
};
