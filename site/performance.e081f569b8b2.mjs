// Shared by the browser, the Vercel function and its CDN response.
export const catalogLifetime=4*60*60*1000;
export const plannerCatalogSchema=25;
// Cache only public item data; no character builds or settings are written here.
const cacheName="gm-catalog-v"+plannerCatalogSchema;
export function catalogCache(storage){
 const open=async()=>{try{return await (storage??globalThis.caches)?.open(cacheName);}catch{return null;}};
 const key=pid=>"/__gm_catalog_v"+plannerCatalogSchema+"?profile="+encodeURIComponent(pid);
 return {
  async read(pid){try{const cache=await open(),response=await cache?.match(key(pid));return response?await response.json():null;}catch{return null;}},
  async write(pid,data){try{const cache=await open();if(cache)await cache.put(key(pid),new Response(JSON.stringify(data),{headers:{"Content-Type":"application/json"}}));}catch{}}
 };
}
// Worker uses the same engine, not an approximate score or alternate optimizer.
export function runAutofill(payload,fallback,WorkerClass=globalThis.Worker){
 if(!WorkerClass)return Promise.resolve().then(fallback);
 return new Promise((resolve,reject)=>{
  let worker;
  try{worker=new WorkerClass(new URL("./optimizer-worker.e081f569b8b2.mjs",import.meta.url),{type:"module"});}
  catch{Promise.resolve().then(fallback).then(resolve,reject);return;}
  let finished=false;
  const finish=(fn,value)=>{
   if(finished)return;
   finished=true;worker.terminate();fn(value);
  };
  const useFallback=()=>finish(()=>Promise.resolve().then(fallback).then(resolve,reject));
  worker.onmessage=event=>{
   if(event.data?.error)finish(reject,new Error(event.data.error));
   else if(event.data?.result!==undefined)finish(resolve,event.data.result);
   else useFallback();
  };
  worker.onerror=event=>{event.preventDefault?.();useFallback();};
  worker.onmessageerror=useFallback;
  try{worker.postMessage(payload);}catch{useFallback();}
 });
}
