// Level-60 Forever talent names, rank limits, rows and prerequisites from WoWSims v1.0.35:
// https://github.com/wowsims/forever/blob/v1.0.35/ui/sim/talents/trees/hunter.json
const trees=[
 {name:"Beast Mastery",talents:[
  ["deadlyAspects","Deadly Aspects",0,5,19552],
  ["enduranceTraining","Endurance Training",0,5,19583],
  ["focusedFire","Focused Fire",1,2,1223755],
  ["improvedAspectOfTheMonkey","Improved Aspect of the Monkey",1,3,19549],
  ["improvedRevivePet","Improved Revive Pet",1,2,24443],
  ["pathfinding","Pathfinding",2,2,19559],
  ["bestialSwiftness","Bestial Swiftness",2,1,19596],
  ["unleashedFury","Unleashed Fury",2,5,19616],
  ["improvedMendPet","Improved Mend Pet",3,2,19572],
  ["ferocity","Ferocity",3,5,19598],
  ["summonHawk","Summon Hawk",3,1,1293241],
  ["spiritBond","Spirit Bond",4,2,19578],
  ["intimidation","Intimidation",4,1,19577,"bestialSwiftness"],
  ["bestialDiscipline","Bestial Discipline",4,2,19590],
  ["frenzy","Frenzy",5,5,19621,"ferocity"],
  ["bestialWrath","Bestial Wrath",6,1,19574,"intimidation"]
 ]},
 {name:"Marksmanship",talents:[
  ["hawkEye","Hawk Eye",0,3,19498],
  ["improvedConcussiveShot","Improved Concussive Shot",0,5,19407],
  ["lethalAttacks","Lethal Attacks",0,5,19426],
  ["improvedStings","Improved Stings",1,3,1310661],
  ["efficiency","Efficiency",1,5,19416],
  ["carefulAim","Careful Aim",1,5,1223984],
  ["rapidKilling","Rapid Killing",2,2,415405],
  ["improvedArcaneShot","Improved Arcane Shot",2,5,19454],
  ["loneWolf","Lone Wolf",2,1,415370],
  ["trueshotAura","Trueshot Aura",3,1,1299346],
  ["mortalShots","Mortal Shots",3,5,19485,"carefulAim"],
  ["rapidRecuperation","Rapid Recuperation",4,2,1223987,"rapidKilling"],
  ["barrage","Barrage",4,3,19461],
  ["scatterShot","Scatter Shot",4,1,19503],
  ["rangedWeaponSpecialization","Ranged Weapon Specialization",5,5,19507],
  ["sniperShot","Sniper Shot",6,1,1310687,"trueshotAura"]
 ]},
 {name:"Survival",talents:[
  ["improvedTracking","Improved Tracking",0,5,24293],
  ["deflection","Deflection",0,5,19295],
  ["entrapment","Entrapment",1,5,19184],
  ["savageStrikes","Savage Strikes",1,2,19159],
  ["survivalist","Survivalist",1,5,19255],
  ["improvedWingClip","Improved Wing Clip",1,3,19228],
  ["cleverTraps","Clever Traps",2,2,19239],
  ["surefooted","Surefooted",2,3,19290],
  ["deterrence","Deterrence",2,1,19263],
  ["survivalTactics","Survival Tactics",3,2,19376],
  ["predatorsEdge","Predator's Edge",3,5,1310627],
  ["counterattack","Counterattack",3,1,19306,"deterrence"],
  ["resourcefulness","Resourcefulness",4,2,440529],
  ["exposePrey","Expose Prey",4,2,1310532],
  ["survivalistsDiscipline","Survivalist's Discipline",4,2,1310496],
  ["striderKick","Strider Kick",4,1,1317257],
  ["lightningReflexes","Lightning Reflexes",5,5,19168],
  ["laceratingStrikes","Lacerating Strikes",6,1,1310533,"exposePrey"]
 ]}
];
export const hunterTrees=trees.map(tree=>({...tree,talents:tree.talents.map(([key,name,row,max,spell,requires])=>({key,name,row,max,spell,requires}))}));
// The sim's level-60 BM and MM PvE presets, in client talent order.
const presets={bm:"5320001505101251-00530502014",mm:"502-0053552501520051-5",sv:"50230005001-005005-500230230050220100"};
export function hunterPreset(spec){
 const parts=presets[spec].split("-");
 const ranks={};
 hunterTrees.forEach((tree,j)=>tree.talents.forEach(({key},k)=>{
  const value=Number(parts[j]?.[k]||0);if(value)ranks[key]=value;
 }));
 return ranks;
}
export const spentRanks=ranks=>Object.values(ranks).reduce((sum,rank)=>sum+rank,0);
export function validHunterRanks(ranks){
 if(!ranks||typeof ranks!=="object"||Array.isArray(ranks))return false;
 const known=new Set();let total=0;
 for(const tree of hunterTrees){
  const rows=Array(7).fill(0);
  for(const t of tree.talents){
   known.add(t.key);const rank=ranks[t.key]??0;
   if(!Number.isInteger(rank)||rank<0||rank>t.max)return false;
   if(!rank)continue;
   if(rows.slice(0,t.row).reduce((a,b)=>a+b,0)<5*t.row)return false;
   if(t.requires&&ranks[t.requires]!==tree.talents.find(s=>s.key===t.requires).max)return false;
   rows[t.row]+=rank;total+=rank;
  }
 }
 return total<=51&&Object.keys(ranks).every(key=>known.has(key));
}
