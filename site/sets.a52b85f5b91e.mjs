import {selectedEnchant} from "./enchants.a52b85f5b91e.mjs";

export function readSharedBuild(hash) {
  if (!hash || hash.length > 250000) return null;
  try {
    const build = JSON.parse(decodeURIComponent(hash.slice(1)));
    if(!build?.settings||typeof build.settings.profile!=="string"||!Array.isArray(build.picks))return null;
    if(!build.picks.every(id=>id==null||Number.isSafeInteger(id)))return null;
    if(build.locks!=null&&!Array.isArray(build.locks))return null;
    return build;
  } catch {
    return null;
  }
}

export function buildLink(location, build) {
  const url = new URL(location);
  url.search = "";
  url.hash = encodeURIComponent(JSON.stringify(build));
  return url.href;
}

// While a saved set loads, keep missing IDs in untouched slots. An edit may
// change multiple positions (for example a ring swap or a two-hander).
export function pendingAfterEdit(ids,before,after){
  if(!ids)return null;
  const next=after.map((item,j)=>item?.id??(before[j]?null:ids[j]??null));
  return next.some((id,j)=>id&&!after[j])?next:null;
}

// One record per set lets two tabs edit different sets independently.
export function setLibrary(storage) {
  const prefix = "gm-set-v2:";
  const memory = new Map(),unsaved = new Set();
  function read(key) {
    if (!unsaved.has(key)) {
      try {
        const saved=storage?.getItem(key);
        if(storage)return saved==null?undefined:JSON.parse(saved);
      } catch {}
    }
    return memory.has(key)?JSON.parse(memory.get(key)):undefined;
  }
  function write(key, data) {
    const snapshot=JSON.stringify(data);
    memory.set(key,snapshot);
    try {
      if(storage){
        storage.setItem(key,snapshot);
        unsaved.delete(key);
        return;
      }
    } catch {}
    // A full or unavailable store may still return an older value.
    unsaved.add(key);
  }
  function list(profile) {
    const ids = read(prefix + "list:" + profile);
    return Array.isArray(ids) ? ids.filter(id => typeof id === "string") : [];
  }
  function create(build, name) {
    const profile = build.settings.profile;
    const id = crypto.randomUUID();
    write(prefix + id, {...build, name});
    write(prefix + "list:" + profile, [...list(profile), id]);
    return id;
  }
  function remove(profile,id){
    const ids=list(profile),index=ids.indexOf(id);
    if(index<0||read(prefix+id)?.settings?.profile!==profile)return undefined;
    for(const key of [prefix+id,wishlistKey(id),simOptionsKey(id)]){
      try {
        storage?.removeItem(key);
        unsaved.delete(key);
      } catch {
        unsaved.add(key);
      }
      memory.delete(key);
    }
    ids.splice(index,1);
    const next=ids[index]??ids[index-1]??null;
    write(prefix+"list:"+profile,ids);
    if(read(prefix+"active:"+profile)===id)write(prefix+"active:"+profile,next);
    return next;
  }
  // Keep personal progress out of share links, optimizer inputs and build autosaves.
  const wishlistKey=id=>prefix+"wishlist:"+id;
  function wishlist(id){
    const entries=read(wishlistKey(id)),items=new Map();
    if(Array.isArray(entries))for(const item of entries){
      if(Number.isSafeInteger(item?.id)&&item.id>0&&typeof item.name==="string"){
        items.set(item.id,{id:item.id,name:item.name,acquired:item.acquired===true});
      }
    }
    return items;
  }
  function updateWishlist(profile,id,{add=[],remove,itemId,acquired}){
    const items=wishlist(id);
    if(!list(profile).includes(id))return items;
    for(const item of add){
      if(item&&!items.has(item.id))items.set(item.id,{id:item.id,name:item.name,acquired:false});
    }
    if(items.has(itemId)&&typeof acquired==="boolean")items.get(itemId).acquired=acquired;
    if(remove!=null)items.delete(remove);
    write(wishlistKey(id),[...items.values()]);
    return items;
  }
  const weightPresetsKey=profile=>prefix+"weight-presets:"+profile;
  function weightPresets(profile){
    const entries=read(weightPresetsKey(profile));
    return Array.isArray(entries)?entries.filter(entry=>typeof entry?.id==="string"&&typeof entry.name==="string"&&
      entry.weights&&typeof entry.weights==="object"&&!Array.isArray(entry.weights)):[];
  }
  function saveWeightPreset(profile,preset,replaceId){
    const entries=weightPresets(profile);
    const index=replaceId?entries.findIndex(entry=>entry.id===replaceId):-1;
    if(replaceId&&index<0)return null;
    const baseName=preset.name.trim().slice(0,60);
    if(!baseName)return null;
    const used=new Set(entries.filter((_,j)=>j!==index).map(entry=>entry.name.toLowerCase()));
    let name=baseName;
    for(let number=2;used.has(name.toLowerCase());number++){
      const suffix=" ("+number+")";
      name=baseName.slice(0,60-suffix.length)+suffix;
    }
    const saved={id:replaceId||crypto.randomUUID(),name,tankPreset:preset.tankPreset,weights:preset.weights};
    if(index<0)entries.push(saved);
    else entries[index]=saved;
    write(weightPresetsKey(profile),entries);
    return saved;
  }
  function removeWeightPreset(profile,id){
    const entries=weightPresets(profile);
    write(weightPresetsKey(profile),entries.filter(entry=>entry.id!==id));
  }
  const simOptionsKey=id=>prefix+"simulation:"+id;
  const simPresetsKey=spec=>prefix+"simulation-presets:"+spec;
  function simOptions(id,spec){return read(simOptionsKey(id))?.[spec];}
  function saveSimOptions(profile,id,spec,options){
    if(!list(profile).includes(id))return false;
    const all=read(simOptionsKey(id))??{};
    if(options)all[spec]=options;
    else delete all[spec];
    write(simOptionsKey(id),all);
    return true;
  }
  function simPresets(spec){
    const entries=read(simPresetsKey(spec));
    return Array.isArray(entries)?entries.filter(preset=>typeof preset?.name==="string"&&preset.options):[];
  }
  function saveSimPreset(spec,name,options){
    const entries=simPresets(spec),label=name.trim().slice(0,60);
    if(!label)return null;
    const index=entries.findIndex(entry=>entry.name.toLowerCase()===label.toLowerCase());
    const preset={name:label,options};
    if(index<0)entries.push(preset);
    else entries[index]=preset;
    write(simPresetsKey(spec),entries);
    return preset;
  }
  return {
    list, create, remove, wishlist, updateWishlist, wishlistKey,
    weightPresets,saveWeightPreset,removeWeightPreset,weightPresetsKey,
    simOptions,saveSimOptions,simPresets,saveSimPreset,
    hasUnsaved: () => unsaved.size>0,
    get: id => read(prefix + id),
    put(id,build){
      // A render in another tab must not resurrect a deleted set.
      if(list(build.settings.profile).includes(id))write(prefix+id,build);
    },
    last: profile => read(prefix + "active:" + profile),
    lastSpec: className => read(prefix + "spec:" + className),
    profile: () => read(prefix + "profile"),
    legacy: () => read("gm-build-v1"),
    activate(profile, id, className) {
      write(prefix + "active:" + profile, id);
      write(prefix + "profile", profile);
      if(className)write(prefix + "spec:" + className, profile);
    }
  };
}

// WoWSims Forever's gear-only JSON envelope: player.equipment is the
// Gear category; omitted categories remain untouched in the importer.
// Slot order matches proto/common.proto ItemSlot (0..16).
// Suffix IDs are bonus-list IDs, not Gear Monkey's synthetic variant IDs.
// Source: wowsims/forever assets/database/db.json, item 10795.
const drakeclawSuffixIds=Object.freeze({
 "of the Eagle":13012,"of the Whale":13013,"of the Monkey":13014,
 "of the Bear":13015,"of the Boar":13016,"of the Wolf":13017,
 "of the Tiger":13018,"of Agility":13019,"of Stamina":13020,
 "of Strength":13021,"of Power":13022,"of the Beast":13023,
 "of the Bandit":13024,"of Holy Wrath":13025,"of the Champion":13026,
 "of the Defender":13027
});
const wowSimsSlots=["Head","Neck","Shoulder","Back","Chest","Wrist","Hands","Waist","Legs","Feet","Finger","Finger","Trinket","Trinket","Main Hand","Off Hand","Ranged"];
const wowSimsApiVersion=4;
export function wowSimsItems(profile,picks,pendingIds=null,allowEmpty=false,enchants=[]){
 const items=wowSimsSlots.map((slot,index)=>{
  const occurrence=wowSimsSlots.slice(0,index).filter(s=>s===slot).length;
  const candidates=profile.slots.flatMap((s,j)=>(s===slot||slot==="Ranged"&&s==="Relic"||slot==="Main Hand"&&s==="Two-Hand")?[j]:[]);
  const j=candidates[occurrence],item=picks[j];
  if(pendingIds?.[j]&&!item)throw new Error("Some saved gear has not loaded. Refresh the catalog and try again.");
  if(!item)return {};
  const id=item.baseItemId??item.id;
  if(!Number.isSafeInteger(id)||id<=0||id>2147483647)throw new Error("No valid WoWSims item ID for "+item.name+".");
  const spec={id};
  const enchant=selectedEnchant(item,profile,enchants[j]);
  if(enchant)spec.enchant=enchant.effectId;
  if(item.randomAffix||item.baseItemId){
   const suffix=id===10795?drakeclawSuffixIds[item.randomAffix]:undefined;
   if(!suffix)throw new Error("No verified WoWSims random suffix ID for "+item.name+".");
   spec.randomSuffix=suffix;
  }
  return spec;
 });
 if(!allowEmpty&&!items.some(i=>i.id))throw new Error("Equip at least one item to use WoWSims.");
 return items;
}
export function wowSimsExport(profile,picks,pendingIds=null,enchants=[]){
 return JSON.stringify({apiVersion:wowSimsApiVersion,player:{equipment:{items:wowSimsItems(profile,picks,pendingIds,false,enchants)}}},null,2);
}

// WoWSims groups several planner specs on the same simulator page.
const wowSimsPages={
 "paladin-ret":"retribution","paladin-shock":"retribution","paladin-prot":"protection","paladin-holy":"holy",
 "warrior-arms":"dps","warrior-fury":"dps","warrior-fury-2h":"dps","warrior-prot":"protection",
 "rogue-swords":"dps","rogue-daggers":"dps","rogue-sub":"dps",
 "shaman-ele":"elemental","shaman-enh":"enhancement","shaman-resto":"restoration",
 "hunter-bm":"dps","hunter-mm":"dps","hunter-surv":"dps",
 "druid-balance":"balance","druid-feral-cat":"feralcat","druid-feral-bear":"feralbear","druid-resto":"restoration",
 "priest-disc":"healer","priest-holy":"healer","priest-shadow":"dps",
 "warlock-aff":"dps","warlock-demo":"dps","warlock-destro":"dps",
 "mage-arcane":"dps","mage-fire":"dps","mage-frost":"dps"
};
const wowSimsClasses={Warrior:1,Paladin:2,Hunter:3,Rogue:4,Priest:5,Shaman:7,Mage:8,Warlock:9,Druid:11};

function varint(value){
 const bytes=[];
 while(value>=128){
  bytes.push((value&127)|128);
  value>>>=7;
 }
 bytes.push(value);
 return bytes;
}
const intField=(field,value)=>[...varint(field<<3),...varint(value)];
const messageField=(field,bytes)=>[...varint((field<<3)|2),...varint(bytes.length),...bytes];

// The WoWSims link wraps IndividualSimSettings in zlib deflate and standard base64.
// See proto/ui.proto, proto/api.proto, proto/common.proto and ui/sim/state/sim_links.ts.
export function wowSimsLink(profileId,profile,picks,pendingIds=null,enchants=[]){
 const page=wowSimsPages[profileId],classId=wowSimsClasses[profile.className];
 if(!page||!classId)throw new Error("WoWSims has no simulator page for this spec.");
 const items=wowSimsItems(profile,picks,pendingIds,false,enchants);
 const equipment=items.flatMap(({id,randomSuffix,enchant})=>messageField(1,[
  ...(id?intField(1,id):[]),
  ...(randomSuffix?intField(2,randomSuffix):[]),
  ...(enchant?intField(3,enchant):[])
 ]));
 const player=[...intField(54,wowSimsApiVersion),...intField(2,classId),...messageField(3,equipment)];
 const settings=Uint8Array.from([...intField(15,wowSimsApiVersion),...messageField(3,player)]);
 return wowSimsSettingsLink(profileId,profile.className,settings,"g");
}

export async function wowSimsSettingsLink(profileId,className,settings,categories){
 const page=wowSimsPages[profileId];
 if(!page)throw new Error("WoWSims has no simulator page for this spec.");
 const compressed=new Blob([settings]).stream().pipeThrough(new CompressionStream("deflate"));
 const bytes=new Uint8Array(await new Response(compressed).arrayBuffer());
 let hash="";
 for(let offset=0;offset<bytes.length;offset+=0x8000)hash+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
 const url=new URL("https://www.wowsims.com/forever/"+className.toLowerCase()+"/"+page+"/");
 url.searchParams.set("i",categories);
 url.hash=btoa(hash);
 return url.href;
}
