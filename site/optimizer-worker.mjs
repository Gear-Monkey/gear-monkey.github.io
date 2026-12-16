import {PROFILES,optimize} from "./engine.d0e978a60a95.mjs";
self.onmessage=event=>{
 try{
  const {items,profile,settings,now,fixed,excluded}=event.data;
  const result=optimize(items,PROFILES[profile],settings,now,fixed,excluded);
  self.postMessage({result});
 }catch(err){self.postMessage({error:err.message||"Autofill failed"});}
};
