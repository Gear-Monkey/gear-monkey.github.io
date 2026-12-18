import {PROFILES,optimize} from "./engine.ca3a00d54c7c.mjs";
self.onmessage=event=>{
 try{
  const {items,profile,settings,now,fixed,excluded}=event.data;
  const result=optimize(items,PROFILES[profile],settings,now,fixed,excluded);
  self.postMessage({result});
 }catch(err){self.postMessage({error:err.message||"Autofill failed"});}
};
