const cacheName="gm-simulation-results-v1";
const maxResults=64;

export function simulationResultCache(storage,base=new URL("./__gm_sim_result",import.meta.url)){
 const key=async(build,gear)=>{
  const url=new URL(base);
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(gear));
  url.search=new URLSearchParams({build,gear:[...new Uint8Array(hash)].map(byte=>byte.toString(16).padStart(2,"0")).join("")});
  return url.href;
 };
 return {
  async read(build,gear){
   if(!build)return null;
   try{
    const cache=await (storage??globalThis.caches)?.open(cacheName);
    const response=cache&&await cache.match(await key(build,gear));
    const result=response&&await response.json();
    return result?.cacheBuild===build&&result.precision&&Array.isArray(result.metrics)?result:null;
   }catch{return null;}
  },
  async write(build,gear,result){
   if(!build)return;
   try{
    const cache=await (storage??globalThis.caches)?.open(cacheName);
    if(!cache)return;
    await cache.put(await key(build,gear),new Response(JSON.stringify(result),{headers:{"Content-Type":"application/json"}}));
    const keys=await cache.keys();
    if(keys.length>maxResults)await Promise.all(keys.slice(0,keys.length-maxResults).map(key=>cache.delete(key)));
   }catch{}
  }
 };
}
