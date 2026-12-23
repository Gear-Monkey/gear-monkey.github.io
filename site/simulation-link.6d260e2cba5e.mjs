import {simulationSetup} from "./simulation.6d260e2cba5e.mjs";
import {wowSimsSettingsLink} from "./sets.6d260e2cba5e.mjs";

const apiVersion=4;
const textEncoder=new TextEncoder();
const append=(output,bytes)=>{for(const value of bytes)output.push(value);};

function appendVarint(output,number){
 let value=BigInt.asUintN(64,BigInt(number));
 while(value>=128n){output.push(Number(value&127n)|128);value>>=7n;}
 output.push(Number(value));
}

export function encodeSimSettings(schema,value){
 const enums=new Map(Object.entries(schema.enums).map(([type,values])=>[type,new Map(values)]));
 function message(type,object){
  const fields=schema.messages[type];
  if(!fields)throw new Error("Unknown WoWSims message "+type+".");
  const output=[];
  for(const [name,entry] of Object.entries(object)){
   if(entry==null)continue;
   const field=fields.find(([key])=>key===name);
   if(!field)throw new Error("Unsupported WoWSims setting "+type+"."+name+".");
   const [,kind,repeated,,number]=field;
   for(const value of repeated?entry:[entry])writeField(output,number,kind,value);
  }
  return output;
 }
 function writeField(output,number,kind,value){
  if(kind==="string"||Object.hasOwn(schema.messages,kind)){
   const bytes=kind==="string"?textEncoder.encode(value):message(kind,value);
   appendVarint(output,number*8+2);appendVarint(output,bytes.length);append(output,bytes);
   return;
  }
  if(kind==="double"||kind==="float"){
   const size=kind==="double"?8:4,bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
   if(size===8)view.setFloat64(0,value,true);
   else view.setFloat32(0,value,true);
   appendVarint(output,number*8+(size===8?1:5));append(output,bytes);
   return;
  }
  const numberValue=enums.has(kind)&&typeof value==="string"?enums.get(kind).get(value):value;
  if(numberValue===undefined)throw new Error("Unknown WoWSims choice "+value+".");
  if(!enums.has(kind)&&!(/^(?:u?int(?:32|64)|bool)$/.test(kind)))throw new Error("Unsupported WoWSims field type "+kind+".");
  appendVarint(output,number*8);appendVarint(output,numberValue);
 }
 return Uint8Array.from(message("IndividualSimSettings",value));
}

export function comparisonSettings(input,presets,consumables,onUseTrinkets){
 const {raid,encounter}=simulationSetup(input,presets,consumables,onUseTrinkets);
 const party=raid.parties[0],player=party.players[0];
 delete player.database;
 player.apiVersion=apiVersion;
 return {apiVersion,player,encounter,raidBuffs:raid.buffs??{},partyBuffs:party.buffs??{},debuffs:raid.debuffs??{},
  tanks:raid.tanks??[],targetDummies:raid.targetDummies??0,
  ...(input.role==="healer"?{healingSettings:{groupSize:(raid.targetDummies??0)+1}}:{})};
}

export function simulationComparisonLink(input,className,presets,schema,consumables,onUseTrinkets){
 const settings=encodeSimSettings(schema,comparisonSettings(input,presets,consumables,onUseTrinkets));
 return wowSimsSettingsLink(input.preset,className,settings,"gtrcmxe");
}
