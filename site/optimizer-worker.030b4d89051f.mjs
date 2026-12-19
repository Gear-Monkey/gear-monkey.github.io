import {PROFILES,optimize} from "./engine.030b4d89051f.mjs";
self.onmessage=event=>{
 try{
  const {items,profile,settings,now,fixed,excluded}=event.data;
  const result=optimize(items,PROFILES[profile],settings,now,fixed,excluded);
  self.postMessage({result});
 }catch(err){self.postMessage({error:err.message||"Autofill failed"});}
};
