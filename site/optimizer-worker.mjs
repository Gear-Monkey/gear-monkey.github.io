import {PROFILES,optimize} from "./engine.4d1e8139d6f7.mjs";
self.onmessage=event=>{
 try{
  const {items,profile,settings,now,fixed,excluded}=event.data;
  const result=optimize(items,PROFILES[profile],settings,now,fixed,excluded);
  self.postMessage({result});
 }catch(err){self.postMessage({error:err.message||"Autofill failed"});}
};
