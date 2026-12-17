import {simulationRequest,simulationSummary,simulationVersion} from "./simulation.4c2623930ef4.mjs";

async function asset(name){
 const file=name==="sim-presets"?"sim-presets.json.gz":
  name+"-"+simulationVersion+(name==="engine"?".wasm":".json")+".gz";
 const url=new URL("./assets/wowsims/"+file,import.meta.url);
 const response=await fetch(url);
 if(!response.ok)throw new Error("Could not load the WoWSims "+name+" (HTTP "+response.status+").");
 return new Response(response.body.pipeThrough(new DecompressionStream("gzip")));
}

async function startEngine(){
 const runtime=new URL("./assets/wowsims/wasm_exec-"+simulationVersion+".js",import.meta.url);
 const [data]=await Promise.all([asset("engine"),import(runtime.href)]);
 const go=new globalThis.Go();
 const {instance}=await WebAssembly.instantiate(await data.arrayBuffer(),go.importObject);
 const ready=Promise.withResolvers();
 globalThis.wasmready=ready.resolve;
 go.run(instance).then(()=>ready.reject(new Error("The WoWSims engine stopped.")),ready.reject);
 await ready.promise;
}

self.onmessage=async({data:input})=>{
 try{
  const [presets,database]=await Promise.all([
   asset("sim-presets").then(response=>response.json()),
   asset("sim-data").then(response=>response.json())
  ]);
  const request=simulationRequest(input,presets,database);
  await startEngine();
  self.postMessage({running:true});
  const raw=globalThis.raidSimJson(JSON.stringify(request));
  const result=simulationSummary(raw?JSON.parse(raw):null,request,input.role);
  self.postMessage({result});
 }catch(error){
  self.postMessage({error:error.message||"WoWSims could not run this set."});
 }
};
