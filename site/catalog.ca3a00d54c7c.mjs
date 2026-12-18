import {guideItems, guideAcquisition, craftRestrictions, supplementalItems, reviewedDiscoveries, pixXizzixRoutes} from "./guide-data.ca3a00d54c7c.mjs";
const guidesById=new Map();
for(const [guide,ids] of Object.entries(guideItems)){
 for(const id of ids){
  if(!guidesById.has(id))guidesById.set(id,[]);
  guidesById.get(id).push(guide);
 }
}

export const SOURCE="https://raw.githubusercontent.com/Napalmsteak/WoW-Classic-Item-Caches/main/Forever%20Cache.json";
export const SOURCE_REGISTRY="https://raw.githubusercontent.com/Napalmsteak/WoW-Classic-Item-Caches/main/itemDatabaseSources.json";
export const REVIEWED_AT='2026-12-09';
export const APPROVALS=[[12640,"Crafted","Blacksmithing","Blacksmithing / auction house","lionheart-helm"],[252483,"Crafted","Leatherworking","Leatherworking / auction house","dawn-armor"],[252484,"Crafted","Leatherworking","Leatherworking / auction house","timbermaw-tunic"],[252486,"Crafted","Leatherworking","Leatherworking / auction house","ironfeather-leggings"],[12632,"Crafted","Leatherworking","Leatherworking / auction house","storm-gauntlets"],[12936,"Dungeon","Blackrock Spire","Blackrock Spire · Warchief Rend Blackhand","battleborn-armbraces"],[12592,"Dungeon","Blackrock Spire","Blackrock Spire · General Drakkisath","blackblade-of-shahram"],[17713,"Dungeon","Maraudon","Maraudon · Princess Theradras","blackstone-ring"],[13142,"Dungeon","Blackrock Spire","Blackrock Spire · General Drakkisath","brigam-girdle"],[13340,"Dungeon","Stratholme","Stratholme · Baron Rivendare","cape-of-the-black-baron"],[12587,"Dungeon","Blackrock Spire","Blackrock Spire · Warchief Rend Blackhand","eye-of-rend"],[11815,"Dungeon","Blackrock Depths","Blackrock Depths · Emperor Dagran Thaurissan","hand-of-justice"],[12927,"Dungeon","Blackrock Spire","Blackrock Spire · Pyroguard Emberseer","truestrike-shoulders"],[22411,"Dungeon","Stratholme","Stratholme · Baron Rivendare","helm-of-the-executioner"],[13213,"Dungeon","Blackrock Spire","Blackrock Spire · Mother Smolderweb","smolderwebs-eye"],[22339,"Dungeon","Blackrock Spire","Blackrock Spire · Lord Valthalak (Tier 0.5 summon)","rune-band-of-wizardry",{"tier05Required":true}],[14616,"Dungeon","Scholomance","Scholomance · Lord Alexei Barov","bloodmail-boots"],[18722,"Dungeon","Stratholme","Stratholme · Magistrate Barthilas","death-grips"],[16728,"Dungeon","Stratholme","Stratholme · Baron Rivendare","lightforge-legplates"],[15411,"Quest","Quest Rewards","In Dreams · both factions","mark-of-fordring"],[22150,"Quest","Quest Rewards","Falrin's Vendetta · Dire Maul","beads-of-ogre-might"],[13965,"Quest","Quest Rewards","General Drakkisath's Demise / For The Horde! · Blackrock Spire","blackhands-breadth",{"split":true}],[270275,"Quest","Quest Rewards","Saving Sharpbeak · The Hinterlands","cleansed-vilebranch-medallion",{"faction":"Alliance"}],[19120,"Quest","Quest Rewards","Job Opening: Guard Captain of Revantusk Village","rune-of-the-guard-captain",{"faction":"Horde"}],[19325,"Reputation","Stormpike Guard","Alterac Valley · Stormpike Guard / Frostwolf Clan · Exalted","don-julios-band",{"rep":5,"uniqueGroup":"Band of Don"}],[19323,"Reputation","Stormpike Guard","Alterac Valley · Stormpike Guard / Frostwolf Clan · Exalted","the-unstoppable-force",{"rep":5}],[23203,"Drop","Drops","Risen Warrior / auction house","libram-of-fervor"],[226975,"Vendor","Vendors","Deliana · Ironforge · Tier 0.5 completion","soulforge-gauntlets",{"faction":"Alliance","tier05":true}],[272578,"PvP","Unknown source","Brave Stonehide · Orgrimmar · Rank 3","premier-sergeants-cloak",{"rank":3,"faction":"Horde"}]];
export function normalize(raw, records){
 const byId=new Map(raw.map(x=>[x.itemId,x])),items=[];
 const clean=s=>s.replace(/<!--[\s\S]*?-->/g,"").replace(/<br\s*\/?>/gi,"\n").replace(/<\/(?:tr|table|div)>/gi,"\n").replace(/<[^>]*>/g," ").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,"&").replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").trim();
 for(const [id,type,expected,label,slug,o={}] of records){
  const x=byId.get(id);
  if(!x||x.itemExpansion!=="Forever"||!x.sourceLabels?.includes(expected)||!x.sourcePhases?.includes(1)||!x.tooltipHtml||!x.name||/^\[|test item|deprecated|unused|not obtainable/i.test(x.name))continue;
  if(x.sourceLabels.some(v=>/Hyjal|Barrow Deeps|Onyxia|Molten Core|Blackwing Lair|Ahn.Qiraj|Naxxramas|Zul.Gurub/i.test(v)))continue;
  const h=x.tooltipHtml,t=clean(h);const statPart=generalUseText(t).split(/(?:Sell Price:|\(\d+\/\d+\)|\(2\) Set\s*:)/i)[0];
  const match=h.match(/<table width="100%"><tr><td>([^<]+)<\/td>(?:<th>[\s\S]*?<span class="q1">([^<]*)<\/span>[\s\S]*?<\/th>)?/);
  if(!match)continue;
  const slot=match[1],sub=match[2]||"";
  if(!["Head","Neck","Shoulder","Back","Chest","Wrist","Hands","Waist","Legs","Feet","Finger","Trinket","Two-Hand","Relic"].includes(slot))continue;
  const cls=h.match(/<div class="wowhead-tooltip-item-classes">([\s\S]*?)<\/div>/);
  const classes=cls?ALL_CLASSES.filter(c=>clean(cls[1]).includes(c)):slot==="Relic"&&sub==="Libram"?["Paladin"]:[...ALL_CLASSES];
  if(!classes.includes("Paladin"))continue;
  const req=t.match(/Requires Level\s+(\d+)/i);if(req&&+req[1]>60)continue;
  const quality=+(h.match(/<b class="q(\d)">/)||[])[1];if(!Number.isInteger(quality)||quality<2)continue;
  const stats={};for(const [key,name] of Object.entries({str:"Strength",agi:"Agility",int:"Intellect",sta:"Stamina",spirit:"Spirit",ap:"Attack Power"})){
   const m=statPart.match(new RegExp("([+\\-−]\\d+(?:\\.\\d+)?)\\s+"+name+"\\b","i"));if(m)stats[key]=Number(m[1].replace("−","-"));
  }
  for(const [key,re] of Object.entries({hit:/Improves your chance to hit by\s+([\d.]+)%/i,crit:/Improves your chance to get a critical strike(?: with melee and ranged attacks)? by\s+([\d.]+)%/i,haste:/Increases your attack speed by\s+([\d.]+)%/i,exp:/Reduces chance to be Dodged or Parried by\s+([\d.]+)%/i,sp:/(?:magical spells and effects by up to\s+([\d.]+)|\+([\d.]+)\s+Spell Power)/i,dps:/([\d.]+) damage per second/i})){
    const m=statPart.match(re);if(m){const v=Number(m[1]||m[2]);if(Number.isFinite(v))stats[key]=v;}
  }
  const evidence="https://foreverdb.net/item/"+id+"-"+slug;
  const route={type,label,verified:true,rank:o.rank||0,rep:o.rep||0,faction:o.faction||"Both",raidDependencies:[],evidence,...(type==="Quest"?{questVerified:true,...(o.classNames?{classNames:o.classNames}:{})}:{})};
  const routes=o.split?[{...route,faction:"Alliance",label:"General Drakkisath's Demise · Blackrock Spire"},{...route,faction:"Horde",label:"For The Horde! · Blackrock Spire"}]:[route];
  items.push({id,name:x.name,version:"Forever",approved:true,slot,quality,classes,faction:o.faction||"Both",armor:["Cloth","Leather","Mail","Plate"].includes(sub)&&slot!=="Back"?sub:null,weapon:slot==="Two-Hand"?sub:null,tier05:!!o.tier05,tier05Required:!!o.tier05Required,uniqueGroup:o.uniqueGroup||(/Unique(?:-Equipped)?\b/.test(t)?String(id):null),stats,routes,icon:/^[a-z0-9_]+$/i.test(x.iconName)?x.iconName:"inv_misc_questionmark",tooltip:t,updatedAt:x.lastUpdatedAt||null,evidence:[evidence]});
 }
 return items;
}
export const SEED=[{"id":12640,"name":"Lionheart Helm","version":"Forever","approved":true,"slot":"Head","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":18,"hit":2,"crit":2},"routes":[{"type":"Crafted","label":"Blacksmithing / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12640-lionheart-helm"}],"icon":"inv_helmet_36","tooltip":"Lionheart Helm\nItem Level 61\nBinds when equipped Head Plate\n\n565 Armor\n+18 Strength\nDurability 100 / 100\n\nRequires Level 56\nEquip: Improves your chance to hit by 2.0%.\nEquip: Improves your chance to get a critical strike by 2.0%.\nSell Price: 2 18 94","updatedAt":"2026-11-27T18:08:59.946Z","evidence":["https://foreverdb.net/item/12640-lionheart-helm"]},{"id":252483,"name":"Dawn Armor","version":"Forever","approved":true,"slot":"Chest","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"agi":37,"hit":1,"crit":1},"routes":[{"type":"Crafted","label":"Leatherworking / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/252483-dawn-armor"}],"icon":"inv_chest_leather_08","tooltip":"Dawn Armor\nItem Level 61\nBinds when equipped Chest Leather\n\n187 Armor\n+37 Agility\nDurability 120 / 120\n\nRequires Level 56\nEquip: Improves your chance to hit by 1.0%.\nEquip: Improves your chance to get a critical strike by 1.0%.\nSell Price: 3 32 56","updatedAt":"2026-11-27T18:06:50.450Z","evidence":["https://foreverdb.net/item/252483-dawn-armor"]},{"id":252484,"name":"Timbermaw Tunic","version":"Forever","approved":true,"slot":"Chest","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":33,"agi":18,"crit":1},"routes":[{"type":"Crafted","label":"Leatherworking / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/252484-timbermaw-tunic"}],"icon":"inv_chest_fur","tooltip":"Timbermaw Tunic\nItem Level 61\nBinds when equipped Chest Leather\n\n187 Armor\n+33 Strength\n+18 Agility\nDurability 120 / 120\n\nRequires Level 56\nEquip: Improves your chance to get a critical strike by 1.0%.\nSell Price: 3 33 84","updatedAt":"2026-11-27T18:11:15.808Z","evidence":["https://foreverdb.net/item/252484-timbermaw-tunic"]},{"id":252486,"name":"Ironfeather Leggings","version":"Forever","approved":true,"slot":"Legs","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"int":18,"crit":1,"sp":38},"routes":[{"type":"Crafted","label":"Leatherworking / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/252486-ironfeather-leggings"}],"icon":"inv_pants_leather_26","tooltip":"Ironfeather Leggings\nItem Level 61\nBinds when equipped Legs Leather\n\n164 Armor\n+18 Intellect\nDurability 90 / 90\n\nRequires Level 56\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: Increases damage and healing done by magical spells and effects by up to 38 .\nSell Price: 3 36 39","updatedAt":"2026-11-27T18:08:32.098Z","evidence":["https://foreverdb.net/item/252486-ironfeather-leggings"]},{"id":12632,"name":"Storm Gauntlets","version":"Forever","approved":true,"slot":"Hands","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Mail","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"sta":7,"hit":1,"sp":18},"routes":[{"type":"Crafted","label":"Leatherworking / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12632-storm-gauntlets"}],"icon":"inv_gauntlets_30","tooltip":"Storm Gauntlets\nItem Level 59\nBinds when equipped Hands Mail\n\n218 Armor\n+7 Stamina\nDurability 40 / 40\n\nRequires Level 54\nEquip: Improves your chance to hit by 1.0%.\nEquip: Increases damage and healing done by magical spells and effects by up to 18 .\n\nEquip: Adds 3 Lightning damage to your melee attacks.\nSell Price: 1 40 99","updatedAt":"2026-11-27T18:11:00.312Z","evidence":["https://foreverdb.net/item/12632-storm-gauntlets"]},{"id":12936,"name":"Battleborn Armbraces","version":"Forever","approved":true,"slot":"Wrist","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"spirit":7,"hit":1,"crit":1},"routes":[{"type":"Dungeon","label":"Blackrock Spire · Warchief Rend Blackhand","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12936-battleborn-armbraces"}],"icon":"inv_bracer_17","tooltip":"Battleborn Armbraces\nItem Level 63\nBinds when picked up Wrist Plate\n\n287 Armor\n+7 Spirit\nDurability 45 / 45\n\nRequires Level 58\nEquip: Improves your chance to hit by 1.0%.\nEquip: Improves your chance to get a critical strike by 1.0%.\nSell Price: 2 2 69\nDropped by: Warchief Rend Blackhand\nDrop Chance: 17.34%","updatedAt":"2026-11-27T18:05:32.076Z","evidence":["https://foreverdb.net/item/12936-battleborn-armbraces"]},{"id":12592,"name":"Blackblade of Shahram","version":"Forever","approved":true,"slot":"Two-Hand","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Sword","tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"dps":59.43},"routes":[{"type":"Dungeon","label":"Blackrock Spire · General Drakkisath","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12592-blackblade-of-shahram"}],"icon":"inv_sword_29","tooltip":"Blackblade of Shahram\nItem Level 63\nBinds when picked up Two-Hand Sword\n\n\n166 - 250 Damage\nSpeed 3.50\n\n\n(59.43 damage per second)\nDurability 120 / 120\n\nRequires Level 58\nChance on hit: Summons the infernal spirit of Shahram.\nSell Price: 9 59 71\nDropped by: General Drakkisath\nDrop Chance: 1.64%","updatedAt":"2026-11-27T18:05:32.065Z","evidence":["https://foreverdb.net/item/12592-blackblade-of-shahram"]},{"id":17713,"name":"Blackstone Ring","version":"Forever","approved":true,"slot":"Finger","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"17713","stats":{"sta":6,"ap":20,"hit":1},"routes":[{"type":"Dungeon","label":"Maraudon · Princess Theradras","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/17713-blackstone-ring"}],"icon":"inv_jewelry_ring_17","tooltip":"Blackstone Ring\nItem Level 54\nBinds when picked up\nUnique-Equipped Finger\n\n+6 Stamina\n\nRequires Level 49\nEquip: Improves your chance to hit by 1.0%.\nEquip: +20 Attack Power.\nSell Price: 1 42 95\nDropped by: Princess Theradras\nDrop Chance: 44.39%","updatedAt":"2026-11-27T18:06:05.619Z","evidence":["https://foreverdb.net/item/17713-blackstone-ring"]},{"id":13142,"name":"Brigam Girdle","version":"Forever","approved":true,"slot":"Waist","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":14,"sta":18,"hit":1},"routes":[{"type":"Dungeon","label":"Blackrock Spire · General Drakkisath","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/13142-brigam-girdle"}],"icon":"inv_belt_33","tooltip":"Brigam Girdle\nItem Level 63\nBinds when picked up Waist Plate\n\n369 Armor\n+14 Strength\n+18 Stamina\nDurability 45 / 45\n\nRequires Level 58\nEquip: Improves your chance to hit by 1.0%.\nSell Price: 2 2 69\nDropped by: General Drakkisath\nDrop Chance: 21.69%","updatedAt":"2026-11-27T18:06:21.293Z","evidence":["https://foreverdb.net/item/13142-brigam-girdle"]},{"id":13340,"name":"Cape of the Black Baron","version":"Forever","approved":true,"slot":"Back","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"agi":15,"ap":20},"routes":[{"type":"Dungeon","label":"Stratholme · Baron Rivendare","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/13340-cape-of-the-black-baron"}],"icon":"inv_misc_cape_20","tooltip":"Cape of the Black Baron\nItem Level 63\nBinds when picked up Back\n\n45 Armor\n+15 Agility\n\nRequires Level 58\nEquip: +20 Attack Power.\nSell Price: 1 72 74\nDropped by: Baron Rivendare\nDrop Chance: 13.86%","updatedAt":"2026-11-27T18:06:26.206Z","evidence":["https://foreverdb.net/item/13340-cape-of-the-black-baron"]},{"id":12587,"name":"Eye of Rend","version":"Forever","approved":true,"slot":"Head","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":15,"sta":17,"hit":0.5,"crit":1.5},"routes":[{"type":"Dungeon","label":"Blackrock Spire · Warchief Rend Blackhand","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12587-eye-of-rend"}],"icon":"inv_helmet_46","tooltip":"Eye of Rend\nItem Level 63\nBinds when picked up Head Leather\n\n143 Armor\n+15 Strength\n+17 Stamina\nDurability 60 / 60\n\nRequires Level 58\nEquip: Improves your chance to hit by 0.5%.\nEquip: Improves your chance to get a critical strike by 1.5%.\nSell Price: 2 16 51\nDropped by: Warchief Rend Blackhand\nDrop Chance: 15.03%","updatedAt":"2026-11-27T18:05:32.076Z","evidence":["https://foreverdb.net/item/12587-eye-of-rend"]},{"id":11815,"name":"Hand of Justice","version":"Forever","approved":true,"slot":"Trinket","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"11815","stats":{"ap":12},"routes":[{"type":"Dungeon","label":"Blackrock Depths · Emperor Dagran Thaurissan","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/11815-hand-of-justice"}],"icon":"inv_jewelry_talisman_01","tooltip":"Hand of Justice\nItem Level 58\nBinds when picked up\nUnique-Equipped Trinket\n\n\n\nRequires Level 53\nEquip: +12 Attack Power.\n\nEquip: 1% chance on Melee hit to gain 1 extra attack. Attacks against Dwarves are 3 times as likely to activate this effect. (Proc chance: 3%, 2s cooldown)\nSell Price: 1 80 47\nDropped by: Emperor Dagran Thaurissan\nDrop Chance: 16.23%","updatedAt":"2026-11-27T18:08:04.695Z","evidence":["https://foreverdb.net/item/11815-hand-of-justice"]},{"id":12927,"name":"Truestrike Shoulders","version":"Forever","approved":true,"slot":"Shoulder","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"sta":10,"ap":24,"hit":1.5},"routes":[{"type":"Dungeon","label":"Blackrock Spire · Pyroguard Emberseer","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12927-truestrike-shoulders"}],"icon":"inv_shoulder_10","tooltip":"Truestrike Shoulders\nItem Level 61\nBinds when picked up Shoulder Leather\n\n129 Armor\n+10 Stamina\nDurability 60 / 60\n\nRequires Level 56\nEquip: Improves your chance to hit by 1.5%.\nEquip: +24 Attack Power.\nSell Price: 1 96 38\nDropped by: Pyroguard Emberseer\nDrop Chance: 19.26%","updatedAt":"2026-11-27T18:05:32.065Z","evidence":["https://foreverdb.net/item/12927-truestrike-shoulders"]},{"id":22411,"name":"Helm of the Executioner","version":"Forever","approved":true,"slot":"Head","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":15,"sta":23,"hit":1.5},"routes":[{"type":"Dungeon","label":"Stratholme · Baron Rivendare","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/22411-helm-of-the-executioner"}],"icon":"inv_helmet_01","tooltip":"Helm of the Executioner\nItem Level 63\nBinds when picked up Head Plate\n\n534 Armor\n+15 Strength\n+23 Stamina\nDurability 80 / 80\n\nRequires Level 58\nEquip: Improves your chance to hit by 1.5%.\nSell Price: 3 1 73\nDropped by: Baron Rivendare\nDrop Chance: 17.41%","updatedAt":"2026-11-27T18:05:32.076Z","evidence":["https://foreverdb.net/item/22411-helm-of-the-executioner"]},{"id":13213,"name":"Smolderweb's Eye","version":"Forever","approved":true,"slot":"Trinket","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"13213","stats":{"hit":1},"routes":[{"type":"Dungeon","label":"Blackrock Spire · Mother Smolderweb","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/13213-smolderwebs-eye"}],"icon":"inv_misc_gem_pearl_01","tooltip":"Smolderweb's Eye\nItem Level 60\nBinds when picked up\nUnique-Equipped Trinket\n\n+5 Nature Resistance\n\nRequires Level 55\nEquip: Improves your chance to hit by 1.0%.\n\nUse: Remove 1 Disarm effect from target ally. (8 Min Cooldown)\nSell Price: 1 98 96\nDropped by: Mother Smolderweb\nDrop Chance: 25.04%","updatedAt":"2026-11-27T18:10:47.213Z","evidence":["https://foreverdb.net/item/13213-smolderwebs-eye"]},{"id":22339,"name":"Rune Band of Wizardry","version":"Forever","approved":true,"slot":"Finger","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":true,"uniqueGroup":"22339","stats":{"sta":7,"hit":1,"sp":13},"routes":[{"type":"Dungeon","label":"Blackrock Spire · Lord Valthalak (Tier 0.5 summon)","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/22339-rune-band-of-wizardry"}],"icon":"inv_jewelry_ring_35","tooltip":"Rune Band of Wizardry\nItem Level 63\nBinds when picked up\nUnique-Equipped Finger\n\n+7 Stamina\n+7 Arcane Resistance\n\nRequires Level 58\nEquip: Improves your chance to hit by 1.0%.\nEquip: Increases damage and healing done by magical spells and effects by up to 13 .\nSell Price: 2 30 33\nDropped by: Lord Valthalak\nDrop Chance: 16.67%","updatedAt":"2026-11-27T18:05:32.066Z","evidence":["https://foreverdb.net/item/22339-rune-band-of-wizardry"]},{"id":14616,"name":"Bloodmail Boots","tooltipSetId":"123","setMembers":[{"ids":[14614],"name":"Bloodmail Belt"},{"ids":[14616],"name":"Bloodmail Boots"},{"ids":[14615],"name":"Bloodmail Gauntlets"},{"ids":[14611],"name":"Bloodmail Hauberk"},{"ids":[14612],"name":"Bloodmail Legguards"}],"version":"Forever","approved":true,"slot":"Feet","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Mail","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":9,"agi":8,"int":10,"sta":10,"hit":1},"routes":[{"type":"Dungeon","label":"Scholomance · Lord Alexei Barov","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/14616-bloodmail-boots"}],"icon":"inv_boots_01","tooltip":"Bloodmail Boots\nItem Level 61\nBinds when picked up Feet Mail\n\n247 Armor\n+9 Strength\n+8 Agility\n+10 Stamina\n+10 Intellect\nDurability 60 / 60\n\nRequires Level 56\nEquip: Improves your chance to hit by 1.0%.\n\nBloodmail Regalia (0/5) Bloodmail Belt\nBloodmail Boots\nBloodmail Gauntlets\nBloodmail Hauberk\nBloodmail Legguards\n\n(2) Set : +10 Attack Power.\n(3) Set : Grants your melee attacks a chance to wound the target, causing them to Bleed for 70 damage over 10 sec.\n(4) Set : +5 All Resistances.\n(5) Set : Improves your chance to get a critical strike by 1.5%.\nSell Price: 2 36 7","updatedAt":"2026-11-27T18:05:32.067Z","evidence":["https://foreverdb.net/item/14616-bloodmail-boots"]},{"id":18722,"name":"Death Grips","version":"Forever","approved":true,"slot":"Hands","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":22,"hit":0.5},"routes":[{"type":"Dungeon","label":"Stratholme · Magistrate Barthilas","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/18722-death-grips"}],"icon":"inv_gauntlets_13","tooltip":"Death Grips\nItem Level 62\nBinds when picked up Hands Plate\n\n404 Armor\n+22 Strength\nDurability 45 / 45\n\nRequires Level 57\nEquip: Improves your chance to hit by 0.5%.\n\nEquip: Immune to Disarm.\nSell Price: 1 93 3\nDropped by: Magistrate Barthilas\nDrop Chance: 14.67%","updatedAt":"2026-11-27T18:06:51.948Z","evidence":["https://foreverdb.net/item/18722-death-grips"]},{"id":16728,"name":"Lightforge Legplates","tooltipSetId":"188","setMembers":[{"ids":[16723],"name":"Lightforge Belt"},{"ids":[16725],"name":"Lightforge Boots"},{"ids":[16722],"name":"Lightforge Bracers"},{"ids":[16726],"name":"Lightforge Breastplate"},{"ids":[16724],"name":"Lightforge Gauntlets"},{"ids":[16728],"name":"Lightforge Legplates"},{"ids":[16729],"name":"Lightforge Spaulders"},{"ids":[16727],"name":"Lightforge Helm"}],"version":"Forever","approved":true,"slot":"Legs","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":20,"agi":9,"int":12,"sta":14},"routes":[{"type":"Dungeon","label":"Stratholme · Baron Rivendare","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/16728-lightforge-legplates"}],"icon":"inv_pants_04","tooltip":"Lightforge Legplates\nItem Level 61\nBinds when picked up Legs Plate\n\n557 Armor\n+20 Strength\n+9 Agility\n+14 Stamina\n+12 Intellect\nRestores +3 mana per 5 sec.\nDurability 100 / 100\n\nRequires Level 56\n\nLightforge Armor (0/8) Lightforge Belt\nLightforge Boots\nLightforge Bracers\nLightforge Breastplate\nLightforge Gauntlets\nLightforge Legplates\nLightforge Spaulders\nLightforge Helm\n\n(2) Set : +8 All Resistances.\n(3) Set : Increases damage and healing done by magical spells and effects by up to 18.\n(4) Set : When struck by a harmful spell, has a 7% chance of Silencing the caster for 3 sec. Can only occur once every 60 sec. (Proc chance: 7%, 1m cooldown)\n(5) Set : Chance on melee autoattack and spellcast to increase your damage and healing done by magical spells and effects by up to 65 for 10 sec.\n(6) Set : Restores 8 mana per 5 sec.\nSell Price: 3 65 60\nDropped by: Baron Rivendare\nDrop Chance: 8.80%","updatedAt":"2026-11-27T18:08:59.713Z","evidence":["https://foreverdb.net/item/16728-lightforge-legplates"]},{"id":15411,"name":"Mark of Fordring","version":"Forever","approved":true,"slot":"Neck","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"ap":26,"crit":1},"routes":[{"type":"Quest","label":"In Dreams · both factions","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/15411-mark-of-fordring","questVerified":true}],"icon":"inv_jewelry_talisman_07","tooltip":"Mark of Fordring\nItem Level 63\nBinds when picked up Neck\n\n\n\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: +26 Attack Power.\nSell Price: 2 30 33","updatedAt":"2026-11-27T18:05:32.066Z","evidence":["https://foreverdb.net/item/15411-mark-of-fordring"]},{"id":22150,"name":"Beads of Ogre Might","version":"Forever","approved":true,"slot":"Neck","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"sta":7,"ap":24,"hit":1},"routes":[{"type":"Quest","label":"Falrin's Vendetta · Dire Maul","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/22150-beads-of-ogre-might","questVerified":true}],"icon":"inv_jewelry_amulet_05","tooltip":"Beads of Ogre Might\nItem Level 63\nBinds when picked up Neck\n\n+7 Stamina\n\nEquip: Improves your chance to hit by 1.0%.\nEquip: +24 Attack Power.\nSell Price: 1 2 83","updatedAt":"2026-11-27T18:05:59.370Z","evidence":["https://foreverdb.net/item/22150-beads-of-ogre-might"]},{"id":13965,"name":"Blackhand's Breadth","version":"Forever","approved":true,"slot":"Trinket","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"13965","stats":{"crit":1},"routes":[{"type":"Quest","label":"General Drakkisath's Demise · Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Alliance","raidDependencies":[],"evidence":"https://foreverdb.net/item/13965-blackhands-breadth","questVerified":true},{"type":"Quest","label":"For The Horde! · Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Horde","raidDependencies":[],"evidence":"https://foreverdb.net/item/13965-blackhands-breadth","questVerified":true}],"icon":"inv_misc_armorkit_09","tooltip":"Blackhand's Breadth\nItem Level 63\nBinds when picked up\nUnique-Equipped Trinket\n\n\n\nEquip: Improves your chance to get a Critical Strike with Melee and Ranged attacks by 1.0%.\n\nUse: Marks your target, increasing your Critical Strike chance against them by 5% for 20 sec. This effect is doubled against Orcs and Ogres. (5 Min Cooldown)\nSell Price: 2 30 33","updatedAt":"2026-11-27T18:06:05.475Z","evidence":["https://foreverdb.net/item/13965-blackhands-breadth"]},{"id":270275,"name":"Cleansed Vilebranch Medallion","version":"Forever","approved":true,"slot":"Trinket","quality":2,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Alliance","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"270275","stats":{"ap":14,"hit":0.7},"routes":[{"type":"Quest","label":"Saving Sharpbeak · The Hinterlands","verified":true,"rank":0,"rep":0,"faction":"Alliance","raidDependencies":[],"evidence":"https://foreverdb.net/item/270275-cleansed-vilebranch-medallion","questVerified":true}],"icon":"inv_misc_coin_09","tooltip":"Cleansed Vilebranch Medallion\nItem Level 51\nBinds when picked up\nUnique-Equipped Trinket\n\n\n\nEquip: Improves your chance to hit by 0.7%.\n\nEquip: +14 Attack Power. This effect is tripled in Forest and Grassland areas.\nSell Price: 95 40","updatedAt":"2026-11-27T18:06:36.293Z","evidence":["https://foreverdb.net/item/270275-cleansed-vilebranch-medallion"]},{"id":19120,"name":"Rune of the Guard Captain","version":"Forever","approved":true,"slot":"Trinket","quality":2,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Horde","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"19120","stats":{"ap":14,"hit":0.7},"routes":[{"type":"Quest","label":"Job Opening: Guard Captain of Revantusk Village","verified":true,"rank":0,"rep":0,"faction":"Horde","raidDependencies":[],"evidence":"https://foreverdb.net/item/19120-rune-of-the-guard-captain","questVerified":true}],"icon":"inv_misc_rune_07","tooltip":"Rune of the Guard Captain\nItem Level 51\nBinds when picked up\nUnique-Equipped Trinket\n\n\n\nEquip: Improves your chance to hit by 0.7%.\n\nEquip: +14 Attack Power. This effect is tripled in Forest and Grassland areas.\nSell Price: 1 2","updatedAt":"2026-11-27T18:10:15.015Z","evidence":["https://foreverdb.net/item/19120-rune-of-the-guard-captain"]},{"id":19325,"name":"Don Julio's Band","version":"Forever","approved":true,"slot":"Finger","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"Band of Don","stats":{"sta":10,"ap":14,"hit":1,"crit":1},"routes":[{"type":"Reputation","label":"Alterac Valley · Stormpike Guard / Frostwolf Clan · Exalted","verified":true,"rank":0,"rep":5,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/19325-don-julios-band"}],"icon":"inv_jewelry_ring_35","tooltip":"Don Julio's Band\nItem Level 60\nBinds when picked up Finger\n\n+10 Stamina\n\nRequires Level 55\nRequires Stormpike Guard - Exalted\nRequires Frostwolf Clan - Exalted\nEquip: Improves your chance to hit by 1.0%.\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: +14 Attack Power.\nSell Price: 18 88 88","updatedAt":"2026-11-27T18:07:00.896Z","evidence":["https://foreverdb.net/item/19325-don-julios-band"]},{"id":19323,"name":"The Unstoppable Force","version":"Forever","approved":true,"slot":"Two-Hand","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Mace","tier05":false,"tier05Required":false,"uniqueGroup":"19323","stats":{"str":18,"sta":17,"crit":2,"dps":56.53},"routes":[{"type":"Reputation","label":"Alterac Valley · Stormpike Guard / Frostwolf Clan · Exalted","verified":true,"rank":0,"rep":5,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/19323-the-unstoppable-force"}],"icon":"inv_hammer_13","tooltip":"The Unstoppable Force\nItem Level 60\nBinds when picked up\nUnique Two-Hand Mace\n\n\n152 - 255 Damage\nSpeed 3.60\n\n\n(56.53 damage per second)\n+18 Strength\n+17 Stamina\nDurability 120 / 120\n\nRequires Level 55\nRequires Stormpike Guard - Exalted\nRequires Frostwolf Clan - Exalted\nEquip: Improves your chance to get a critical strike by 2.0%.\n\nChance on hit: Stuns target for 1 sec.\nSell Price: 31 29 80","updatedAt":"2026-11-27T18:11:11.505Z","evidence":["https://foreverdb.net/item/19323-the-unstoppable-force"]},{"id":23203,"name":"Libram of Fervor","version":"Forever","approved":true,"slot":"Relic","quality":3,"classes":["Paladin"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"23203","stats":{},"routes":[{"type":"Drop","label":"Risen Warrior / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/23203-libram-of-fervor"}],"icon":"inv_relics_libramoftruth","tooltip":"Libram of Fervor\nItem Level 65\nBinds when equipped\nUnique Relic Libram\n\n\n\nRequires Level 60\nEquip: Increases the melee attack power bonus of your Seal of the Crusader by 48 and the Holy damage increase of your Judgement of the Crusader by 33.\nSell Price: 1 91 38","updatedAt":"2026-11-27T18:08:55.922Z","evidence":["https://foreverdb.net/item/23203-libram-of-fervor"]},{"id":226975,"name":"Soulforge Gauntlets","tooltipSetId":"1673","setMembers":[{"ids":[226999,226974,226983,226991],"name":"Soulforge Boots"},{"ids":[227000,226973,226984,226992],"name":"Soulforge Chest"},{"ids":[226998,226975,226982,226990],"name":"Soulforge Gloves"},{"ids":[226997,226976,226981,226989],"name":"Soulforge Helm"},{"ids":[226996,226972,226980,226988],"name":"Soulforge Legs"},{"ids":[226995,226969,226979,226987],"name":"Soulforge Shoulders"},{"ids":[226994,226971,226978,226986],"name":"Soulforge Waist"},{"ids":[226993,226970,226977,226985],"name":"Soulforge Wrists"}],"version":"Forever","approved":true,"slot":"Hands","quality":4,"classes":["Paladin"],"faction":"Alliance","armor":"Plate","weapon":null,"tier05":true,"tier05Required":false,"uniqueGroup":null,"stats":{"str":9,"int":10,"sta":10,"crit":1,"sp":9},"routes":[{"type":"Vendor","label":"Deliana · Ironforge · Tier 0.5 completion","verified":true,"rank":0,"rep":0,"faction":"Alliance","raidDependencies":[],"evidence":"https://foreverdb.net/item/226975-soulforge-gauntlets"}],"icon":"inv_gauntlets_19","tooltip":"Soulforge Gauntlets\nItem Level 55\nBinds when picked up Hands Plate\n\n393 Armor\n+9 Strength\n+10 Stamina\n+10 Intellect\nDurability 55 / 55 Classes: Paladin\n\n\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: Increases damage and healing done by magical spells and effects by up to 9 .\n\nSoulforge Armor (0/8) Soulforge Boots\nSoulforge Chest\nSoulforge Gloves\nSoulforge Helm\nSoulforge Legs\nSoulforge Shoulders\nSoulforge Waist\nSoulforge Wrists\n\n(2) Set : +8 All Resistances.\n(3) Set : Restores 8 mana per 5 sec.\n(4) Set : Chance on melee autoattack and spellcast to increase your damage and healing done by magical spells and effects by up to 65 for 10 sec.\n(5) Set : When struck by a harmful spell, has a 7% chance of Silencing the caster for 3 sec. Can only occur once every 60 sec. (Proc chance: 7%, 1m cooldown)\n(6) Set : Increases damage and healing done by magical spells and effects by up to 23.\nSell Price: 1 83 67","updatedAt":"2026-11-27T18:10:50.866Z","evidence":["https://foreverdb.net/item/226975-soulforge-gauntlets"]},{"id":272578,"name":"Premier Sergeant's Cloak","version":"Forever","approved":true,"slot":"Back","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Horde","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"stats":{"str":8,"agi":8,"int":8,"sta":8,"spirit":8},"routes":[{"type":"PvP","label":"Brave Stonehide · Orgrimmar · Rank 3","verified":true,"rank":3,"rep":0,"faction":"Horde","raidDependencies":[],"evidence":"https://foreverdb.net/item/272578-premier-sergeants-cloak"}],"icon":"inv_misc_cape_07","tooltip":"Premier Sergeant's Cloak\nItem Level 60\nBinds when picked up Back\n\n43 Armor\n+8 Strength\n+8 Agility\n+8 Stamina\n+8 Intellect\n+8 Spirit\n\nRequires Level 55\nRequires Sergeant (Rank 3)","updatedAt":"2026-11-27T18:09:50.337Z","evidence":["https://foreverdb.net/item/272578-premier-sergeants-cloak"]}];


// Full Forever cache import. The original 29 reviewed items are only the offline fallback.
// Source rules are intentionally conservative: a missing acquisition requirement is not
// evidence that a quest, craft, PvP item or vendor is accessible.
export const GUIDE="https://www.wowhead.com/forever/guide/classes/paladin/retribution/bis-gear";
const ALL_CLASSES=["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"];
const EQUIP_SLOTS=["Head","Neck","Shoulder","Back","Chest","Wrist","Hands","Waist","Legs","Feet","Finger","Trinket","Two-Hand","One-Hand","Main Hand","Off Hand","Ranged","Relic"];
const ARMOR=["Cloth","Leather","Mail","Plate"];
const RAIDS_RX=/Barrow Deeps|Hyjal Summit|Onyxia(?:'s Lair)?|Molten Core|Blackwing Lair|Ahn.Qiraj|Naxxramas|Zul.Gurub|Malleable Essence of Nature|Justice Battlegear/i;
const raidName=s=>/Barrow Deeps/i.test(s)?"The Barrow Deeps":/Hyjal Summit/i.test(s)?"Hyjal Summit":/Onyxia/i.test(s)?"Onyxia's Lair":null;
// Current Soulforge IDs referenced by the Forever Ret guide, not identically named legacy items.
const currentSoulforge=new Set([226969,226970,226971,226972,226973,226974,226975,226976]);
// Tank variants have distinct current Forever names; do not reinstate the old Classic IDs.
const tankSoulforge=new Set(["Soulforge Wristguards","Soulforge Waistguard","Soulforge Pauldrons","Soulforge Legguards","Soulforge Faceguard","Soulforge Handguards","Soulforge Sabatons","Soulforge Chestguards"]);
const currentSoulforgeItem=(id,name)=>currentSoulforge.has(id)||tankSoulforge.has(name)&&id>=226985&&id<=226992||id>=226977&&id<=226984&&/^Soulforge /.test(name);
const PROT_GUIDE="https://www.wowhead.com/forever/guide/classes/paladin/protection/bis-gear";
const tierRX=/\bSoulforge\b|\bDarkmantle\b|\bBeastmaster\b|\bDeathmist\b|\bFeralheart\b|\bFive Thunders\b|\bHeroism\b|\bSorcerer.s\b|\bVirtuous\b/i;
const summonRX=/Theldren|Lord Valthalak|Mor Grayhoof|Isalien|Kormok|Jarien|Sothos|Executor Asharell/i;
const questRewardRX=/^Beads of Ogre (?:Might|Mojo)$/i;
const tierQuestRX=/Falrin.s Vendetta|An Earnest Proposition|Just Compensation|Anthion.s Parting Words|Saving the Best for Last|Tier 0\.5 completion/i;
const repLevels={"Neutral":1,"Friendly":2,"Honored":3,"Revered":4,"Exalted":5};
const factionFor=s=>/Stormpike Guard|Silverwing Sentinels|League of Arathor|Theramore Expeditionary Force|Alliance/i.test(s)?"Alliance":/Frostwolf Clan|Warsong Outriders|The Defilers|Darkspear Raiders|Horde/i.test(s)?"Horde":"Both";
const cleanTooltip=s=>s.replace(/<!--[\s\S]*?-->/g,"").replace(/<br\s*\/?>/gi,"\n").replace(/<\/(?:tr|table|div|p)>/gi,"\n").replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,"&").replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").trim();

const priorityGroups=[
 [5,["Lionheart Helm","Arcanoweave Cloak","Timbermaw Tunic","Pristine Scorpid Leggings","Nacreous Shell Necklace","Don Julio's Band","Channeler's Ring","Heart of Wyrmthalak","Blackhand's Breadth","Adaptive Combat Assistant","Darkmoon Card: Maelstrom","Hand of Justice","Destiny","Libram of Fervor"]],
 [4,["Stalwart Helm","Howler's Furs","Dawn Armor","Theramore Gauntlets","Heartflame Gauntlets","Belt of the Archmage","Vindicator's Belt","Ironfeather Leggings","Sentinel's Lamellar Legguards","Furbolg Berserker's Boots","Mark of Fordring","Amulet of the Darkmoon","Blackblade of Shahram","Libram of Law"]],
 [3,["Mask of the Unforgiven","Helm of the Executioner","Truestrike Shoulders","Lightforge Spaulders","Heliotrope Cloak","Vambraces of the Sadist","Gordok's Gauntlets","Storm Gauntlets","Bloodmail Gauntlets","Omokk's Girth Restrainer","Handcrafted Mastersmith Leggings","Cloudkeeper Legplates","Bloodmail Boots","Beads of Ogre Might","Rune Band of Wizardry","Highborne Research Tablet","The Blackrock Slicer","Blackhand Doomsaw","Demonshear","Malown's Slam","Taran Icebreaker","The Unstoppable Force","Flameslash Crescent","Stoneslayer"]],
 [2,["Eye of Rend","Battleborn Armbraces","Death Grips","Brigam Girdle","Devilsaur Leggings","Blackstone Ring","Tarnished Elven Ring","Smolderweb's Eye","Arcanite Reaper","Arcanite Champion","Hammer of the Titans","Stormcarver"]],
 [1,["Rune of the Guard Captain","Jewel of the Guard Captain","Manual Crowd Pummeler"]]
];
const priorityByName=new Map(priorityGroups.flatMap(([rank,names])=>names.map(n=>[n,rank])));
const guideRoutes=new Map();
function addGuide(names,type,label,extra={}){for(const name of names)guideRoutes.set(name,{type,label,...extra});}
// Only guide-confirmed pre-raid routes, separate from comprehensive item discovery.
addGuide(["Stalwart Helm"],"Crafted","Blacksmithing");
addGuide(["Black Dragonscale Helm","Blue Dragonscale Helm","Outlaw's Collar","Pristine Scorpid Leggings","Devilsaur Gauntlets","Devilsaur Leggings","Stormshroud Gloves","Might of the Timbermaw","Warbear Woolies"],"Crafted","Leatherworking");
addGuide(["Belt of the Archmage","Mantle of the Timbermaw"],"Crafted","Tailoring");
addGuide(["Arcanite Champion","Arcanite Reaper","Hammer of the Titans","Stormcarver"],"Crafted","Blacksmithing");
addGuide(["Arcanoweave Cloak","Howler's Furs","Stalwart Cloak","Vindicator's Belt","Channeler's Ring","Cutthroat's Signet","Adaptive Combat Assistant","Libram of Law"],"Vendor","Pix Xizzix · Tarnished Undermine Real");
addGuide(["Destiny","Taran Icebreaker","Brain Hacker","Cloudkeeper Legplates","Lady Maye's Pendant"],"Drop","World drop · bind on equip");
addGuide(["Heart of Wyrmthalak"],"Dungeon","Blackrock Spire · Overlord Wyrmthalak");
addGuide(["Gordok's Gauntlets"],"Quest","Unfinished Gordok Business · Dire Maul",{questVerified:true});
addGuide(["Omokk's Girth Restrainer"],"Quest","Warlord's Command / Maxwell's Mission",{questVerified:true,splitQuest:true});
addGuide(["Amulet of the Darkmoon"],"Quest","1200 Tickets - Amulet of the Darkmoon",{questVerified:true});
addGuide(["Soulforge Bracers"],"Quest","An Earnest Proposition",{questVerified:true,classNames:["Paladin"]});
addGuide(["Soulforge Belt","Soulforge Gauntlets"],"Quest","Just Compensation",{questVerified:true,classNames:["Paladin"]});
addGuide(["Soulforge Legplates","Soulforge Spaulders","Soulforge Warboots","Soulforge Boots"],"Quest","Anthion's Parting Words",{questVerified:true,classNames:["Paladin"]});
addGuide(["Soulforge Greathelm","Soulforge Helm","Soulforge Breastplate"],"Quest","Saving the Best for Last",{questVerified:true,classNames:["Paladin"]});
addGuide(["Theramore Gauntlets","Theramore Pauldrons"],"Reputation","Theramore Expeditionary Force · Exalted",{rep:5,faction:"Alliance"});
addGuide(["Darkspear Epaulets"],"Reputation","Darkspear Raiders · Exalted",{rep:5,faction:"Horde"});
addGuide(["Highlander's Lamellar Spaulders"],"Reputation","League of Arathor · Exalted",{rep:5,faction:"Alliance"});
addGuide(["Defiler's Lamellar Spaulders"],"Reputation","The Defilers · Exalted",{rep:5,faction:"Horde"});
addGuide(["Highlander's Lamellar Girdle"],"Reputation","League of Arathor · Honored",{rep:3,faction:"Alliance"});
addGuide(["Defiler's Lamellar Girdle"],"Reputation","The Defilers · Honored",{rep:3,faction:"Horde"});
addGuide(["Highlander's Lamellar Greaves"],"Reputation","League of Arathor · Revered",{rep:4,faction:"Alliance"});
addGuide(["Defiler's Lamellar Greaves"],"Reputation","The Defilers · Revered",{rep:4,faction:"Horde"});
addGuide(["Sentinel's Lamellar Legguards"],"Reputation","Silverwing Sentinels · Exalted",{rep:5,faction:"Alliance"});
addGuide(["Outrider's Plate Legguards"],"Reputation","Warsong Outriders · Exalted",{rep:5,faction:"Horde"});

function addProtGuide(names,type,label,extra={}){for(const name of names)if(!guideRoutes.has(name))guideRoutes.set(name,{type,label,evidence:PROT_GUIDE,...extra});}
addProtGuide(["Sageblade","Enriched Thorium Helm","Enriched Thorium Breastplate","Enriched Thorium Leggings","Warder's Pauldrons","Warder's Wristguards","Warder's Gloves","Warder's Sabatons","Blessed Plate Bracers","Stronghold Gauntlets"],"Crafted","Blacksmithing");
addProtGuide(["Ring of Awareness","Defender's Grip Stabilizer"],"Vendor","Pix Xizzix · Tarnished Undermine Real");
addProtGuide(["Hand of Edward the Odd","Flurry Axe","Stockade Pauldrons","Medallion of Grand Marshal Morris","The Lion Horn of Stormwind","Blackskull Shield","Skullflame Shield"],"Drop","World drop · bind on equip");
addProtGuide(["The Immovable Object"],"Reputation","Stormpike Guard / Frostwolf Clan · Exalted",{rep:5,faction:"Both"});
addProtGuide(["Soulforge Wristguards"],"Quest","An Earnest Proposition",{questVerified:true,classNames:["Paladin"]});
addProtGuide(["Soulforge Waistguard","Soulforge Handguards"],"Quest","Just Compensation",{questVerified:true,classNames:["Paladin"]});
addProtGuide(["Soulforge Legguards","Soulforge Pauldrons","Soulforge Sabatons"],"Quest","Anthion's Parting Words",{questVerified:true,classNames:["Paladin"]});
addProtGuide(["Soulforge Faceguard","Soulforge Chestguards"],"Quest","Saving the Best for Last",{questVerified:true,classNames:["Paladin"]});
addProtGuide(["Steadfast Libram","Tenets of the Silver Hand"],"Crafted","Enchanting");

// Verified sources from the Forever Fury guide and its linked item and quest pages.
const FURY_GUIDE="https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear";
const furyGuideRoutes=new Map();
function addFuryGuide(ids,type,label,extra={}){
 for(const id of ids)furyGuideRoutes.set(id,{type,label,evidence:FURY_GUIDE,...extra});
}
addFuryGuide([12640,22384],"Crafted","Blacksmithing");
addFuryGuide([15062,15063,19049,252483,252484],"Crafted","Leatherworking");
addFuryGuide([272414,272408,272437],"Vendor","Pix Xizzix · Tarnished Undermine Real");
addFuryGuide([871,6622,14551],"Drop","World drop · bind on equip");
addFuryGuide([19104],"Reputation","Stormpike Guard · Revered",{rep:4,faction:"Alliance"});
addFuryGuide([19103],"Reputation","Frostwolf Clan · Revered",{rep:4,faction:"Horde"});
addFuryGuide([19325],"Reputation","Stormpike Guard or Frostwolf Clan · Exalted",{rep:5,faction:"Both"});
addFuryGuide([19578],"Reputation","Silverwing Sentinels or Warsong Outriders · Exalted",{rep:5,faction:"Both"});
addFuryGuide([22651],"Reputation","Warsong Outriders · Exalted",{rep:5,faction:"Horde"});
addFuryGuide([22672],"Reputation","Silverwing Sentinels · Exalted",{rep:5,faction:"Alliance"});
addFuryGuide([272095],"Reputation","Darkspear Raiders · Exalted",{rep:5,faction:"Horde"});
addFuryGuide([20517,20521],"Quest","Voodoo Feathers · Sunken Temple",{questVerified:true,classNames:["Warrior"]});
addFuryGuide([226857,226859,226861],"Quest","Dungeon Tier 0.5 · Warrior quest chain",{questVerified:true,classNames:["Warrior"]});
addFuryGuide([15411],"Quest","In Dreams · Western Plaguelands",{questVerified:true});
addFuryGuide([12548],"Quest","The Princess's Surprise · Blackrock Depths",{questVerified:true,faction:"Alliance"});
addFuryGuide([13209],"Quest","The Active Agent · Stratholme",{questVerified:true});
addFuryGuide([260205],"Quest","Your Final Reward",{questVerified:true,faction:"Alliance",evidence:"https://www.wowhead.com/forever/quest=89053"});
addFuryGuide([15806],"Quest","Kirtonos the Herald · Scholomance",{questVerified:true,evidence:"https://www.wowhead.com/forever/quest=5384/kirtonos-the-herald"});
addFuryGuide([19107],"Quest","Hero of the Stormpike or Hero of the Frostwolf · Alterac Valley",{questVerified:true,evidence:"https://www.wowhead.com/forever/guide/pvp/alterac-valley-overview-guide"});

export const creatureBonus = /\b(?:against|versus|vs\.?|to|on)\s+(?:(?:all|the)\s+)?(?:undead|demons?|beasts?|dragonkin|dragons?|elementals?|giants?|humanoids?|mechanicals?|critters?|aberrations?)\b/i;
export function generalUseText(t){
 return t.split(/\n|(?<=\.)\s+(?=[A-Z+])|(?=Equip:|Use:|Chance on hit:)/).filter(line=>!creatureBonus.test(line)).join("\n");
}
// The legacy Bronze Dragonflight signets require AQ40 reputation. A generic
// reputation label is not an independent non-raid acquisition route.
export const AQ40="Temple of Ahn'Qiraj";
export function isAQ40Signet(item){
 return !!item&&/^Signet Ring of the Bronze Dragonflight$/i.test(item.name||"");
}
export function raidGatedItem(item){
 if(!isAQ40Signet(item))return item;
 if(item.raidHints&&item.routes?.every(route=>route.raidDependencies?.includes(AQ40)))return item;
 return {...item,raidHints:true,routes:(item.routes||[]).map(route=>({
  ...route,raidDependencies:[...new Set([...(route.raidDependencies||[]),AQ40])]
 }))};
}
// Reviewed Forever suffix templates: https://www.azebott.com/item/10795-drakeclaw-band
// Keep a stable planner-only ID per roll; never use it as a game item ID.
const drakeclawRolls=[
 [1,"of the Eagle",{int:10,sta:10}],[2,"of the Whale",{spirit:10,sta:10}],
 [3,"of the Monkey",{agi:10,sta:10}],[4,"of the Bear",{str:10,sta:10}],
 [5,"of the Boar",{str:10,spirit:10}],[6,"of the Wolf",{agi:10,spirit:10}],
 [7,"of the Tiger",{agi:10,str:10}],[8,"of Agility",{agi:14}],
 [9,"of Stamina",{sta:14}],[10,"of Strength",{str:14}],
 [11,"of Power",{ap:29}],[12,"of the Beast",{agi:5,str:4,sta:9}],
 [13,"of the Bandit",{agi:4,sta:9,ap:10}],[14,"of Holy Wrath",{holyPower:21}],
 [15,"of the Champion",{str:5,sta:9,def:3}],
 [16,"of the Defender",{sta:9,def:3,sp:5}]
];
const drakeclawStatNames={str:"Strength",agi:"Agility",sta:"Stamina",int:"Intellect",spirit:"Spirit"};
export function expandRandomAffixes(item){
 if(item?.id!==10795||item.randomAffix||!item.approved)return [item];
 const baseStats={...item.stats,def:Number(item.stats?.def)||4};
 return drakeclawRolls.map(([key,suffix,bonus])=>{
  const stats={...baseStats};
  for(const [k,v] of Object.entries(bonus))stats[k]=(stats[k]||0)+v;
  const name=item.name+" "+suffix;
  const lines=Object.entries(bonus).filter(([k])=>drakeclawStatNames[k]).map(([k,v])=>"+"+v+" "+drakeclawStatNames[k]);
  const effects=["Equip: Increased Defense +"+stats.def+"."];
  if(bonus.ap)effects.push("Equip: +"+bonus.ap+" Attack Power.");
  if(bonus.sp)effects.push("Equip: Increases damage and healing done by magical spells and effects by up to "+bonus.sp+".");
  if(bonus.holyPower)effects.push("Equip: Increases damage done by Holy spells and effects by up to "+bonus.holyPower+".");
  const tooltip=[name,"Item Level "+(item.itemLevel||54),"Binds when picked up","Finger",...lines,"Requires Level "+(item.requiredLevel||49),...effects].join("\n");
  return {...item,id:1000000000000+10795*100+key,baseItemId:10795,randomAffix:suffix,name,stats,tooltip,affixEvidence:"https://www.azebott.com/item/10795-drakeclaw-band"};
 });
}
const skaldrenoxDrop=route=>
 (route.type==="Drop"||route.type==="WorldBoss")&&/\bPrince Skaldrenox\b/i.test((route.label||"")+" "+(route.boss||""));
function skaldrenoxGatedItem(item){
 const needsReputation=route=>skaldrenoxDrop(route)&&!(route.repFaction==="Cenarion Circle"&&route.rep>=4);
 if(!item?.routes?.some(needsReputation))return item;
 return {...item,routes:item.routes.map(route=>{
  if(!needsReputation(route))return route;
  // Lords of the Council supplies the Ring of Lordship for the standard summon.
  return {...route,rep:Math.max(4,route.rep||0),repFaction:"Cenarion Circle",
   label:route.label+" · Revered with Cenarion Circle for the summon",
   repEvidence:"https://www.wowhead.com/forever/quest=8341/lords-of-the-council"};
 })};
}
const supplementalStats=[
 ["rap",/ranged attack power/i],["holyPower",/holy (?:spells?|damage)/i],["healing",/healing done by|Healing Power/i],
 ["arcanePower",/Arcane (?:spells|(?:Spell )?Damage)/i],["frostPower",/Frost (?:spells|(?:Spell )?Damage)/i],
 ["shadowPower",/Shadow (?:spells|(?:Spell )?Damage)/i],["feralSkill",/Feral Combat(?: Skill)?\s*(?:by|\+)/i],
 ["feralAP",/Feral Attack Power|attack power by\s+[\d.]+\s+in (?:Cat|Bear|Dire Bear)/i],
 ["armorPen",/Armor Penetration|ignore.*armor/i]
];
export function isDarkmoonCard(item){
 return item.slot==="Trinket"&&item.quality===4&&/^Darkmoon Card:/i.test(item.name);
}

export function generalUseItem(item){
 item=skaldrenoxGatedItem(raidGatedItem(item));
 const tooltip=item?.tooltip;
 if(!tooltip)return item;
 let clean,stats=item.stats;
 if(stats)for(const [key,label] of supplementalStats){
  if(stats[key]!==undefined||!label.test(tooltip))continue;
  clean??=parseStats(tooltip);
  if(clean[key]===undefined)continue;
  if(stats===item.stats)stats={...stats};
  stats[key]=clean[key];
 }
 if(creatureBonus.test(tooltip)){
  clean??=parseStats(tooltip);
  const original=parseStats(tooltip,false);
  const conditional=tooltip.split("\n").filter(line=>creatureBonus.test(line)).join("\n");
  if(/attack power/i.test(conditional))original.ap=NaN;
  if(/spell (?:power|damage)|magical spells/i.test(conditional))original.sp=NaN;
  for(const key of Object.keys(original)){
   if(original[key]===clean[key]||stats?.[key]===clean[key])continue;
   if(stats===item.stats)stats={...stats};
   if(clean[key]===undefined)delete stats[key];
   else stats[key]=clean[key];
  }
 }
 return stats===item.stats?item:{...item,stats};
}
export function parseStats(t,filterCreatures=true){
 if(filterCreatures)t=generalUseText(t);
 const stats={};
 // Item set lines, sell price and triggered/temporary effects are not passive stats.
 const passive=t.split(/(?:\(\d+\/\d+\)|\(\d+\)\s*Set\s*:|Sell Price:|Dropped by:)/i)[0];
 const s=passive.split("\n").filter(line=>!/(?:\bUse:|\bChance on hit:|\bChance on melee|\bchance to (?:gain|increase|grant)|\bfor \d+ sec|\bwhen struck|\bon successful)/i.test(line)).join("\n");
 for(const [k,name] of Object.entries({str:"Strength",agi:"Agility",int:"Intellect",sta:"Stamina",spirit:"Spirit",ap:"Attack Power"})){
  const m=s.match(new RegExp("([+\\-−]\\d+(?:\\.\\d+)?)\\s+"+name+"\\b","i"));if(m)stats[k]=Number(m[1].replace("−","-"));
 }
 const patterns={hit:/Improves your chance to hit by\s+([\d.]+)%/i,crit:/Improves your chance to get a critical strike(?: with melee and ranged attacks)? by\s+([\d.]+)%/i,haste:/(?:Increases your attack speed|Increases your haste) by\s+([\d.]+)%/i,exp:/(?:Reduces (?:the )?chance to be (?:Dodged or Parried|dodged and parried)|Increases your expertise) by\s+([\d.]+)%/i,sp:/(?:magical spells and effects by up to\s+([\d.]+)|([+\-−][\d.]+)\s+Spell (?:Power|Damage))/i,dps:/([\d.]+) damage per second/i,pen:/(?:([+\-−][\d.]+)\s+Spell Piercing|(?:Increases your spell piercing|Reduces your target.s magical resistances) by\s+([\d.]+))/i};
 patterns.rap=/(?:([+\-−]\d+(?:\.\d+)?)\s+Ranged Attack Power\b|Increases (?:your )?ranged attack power by\s+(\d+(?:\.\d+)?))/i;
 patterns.spellCrit=/Improves your chance to get a critical strike with spells by\s+([\d.]+)%/i;
 patterns.feralAP=/(?:\+([\d.]+)\s+Feral Attack Power|Increases? (?:your )?attack power by\s+([\d.]+)\s+in (?:Cat|Bear|Dire Bear)(?: Form)?\b)/i;
 patterns.feralSkill=/(?:Increased|Increases (?:your )?)\s*Feral Combat(?: Skill)?\s*(?:by\s+|\+)([\d.]+)/i;
 patterns.armorPen=/(?:\+([\d.]+)\s+Armor Penetration|Your attacks ignore\s+([\d.]+)\s+of (?:your target's )?armor)/i;
 for(const [key,school] of [["naturePower","Nature"],["firePower","Fire"],["frostPower","Frost"],["holyPower","Holy"],["arcanePower","Arcane"],["shadowPower","Shadow"]]){
  const bonus=s.match(new RegExp("(?:Increases damage done by "+school+" spells and effects by up to (\\d+)|\\+(\\d+) "+school+" (?:Spell )?Damage\\b)","i"));
  if(bonus)stats[key]=Number(bonus[1]||bonus[2]);
 }
 patterns.boltDamage=/Increases damage done by Chain Lightning and Lightning Bolt by up to (\d+)/i;
 patterns.boltCrit=/Increases the critical strike chance of (?:your )?Lightning Bolt by ([\d.]+)%/i;
 patterns.shockDamage=/Increases the damage of your Shock spells by ([\d.]+)%/i;
 for(const [k,re] of Object.entries(patterns)){const m=s.match(re);if(m){const v=Number((m[1]||m[2]).replace("−","-"));if(Number.isFinite(v))stats[k]=v;}}
 for(const m of s.matchAll(/(?:Increases your skill (?:in|with)|Increases (?:your )?|Increased)\s*(?:two-handed\s+)?(axes|swords|maces|polearms|daggers|staves|fist weapons)(?:\s+skill)?\s*(?:by\s+|\+)([\d.]+)/gi)){
  const type={axes:"Axe",swords:"Sword",maces:"Mace",polearms:"Polearm",daggers:"Dagger",staves:"Staff","fist weapons":"Fist Weapon"}[m[1].toLowerCase()];if(type)stats["skill:"+type]=+m[2];
 }
 // Passive mitigation and resource stats, never count set or proc lines.
 const armor=[...s.matchAll(/(?:^|\n|[ \t])([+\-−]?\d+(?:\.\d+)?)\s+Armor\b/gi)].map(m=>Number(m[1].replace("−","-")));
 if(armor.length)stats.armor=armor.reduce((a,b)=>a+b,0);
 const tankPatterns={def:/Increased Defen[cs]e\s*([+\-−]?\d+(?:\.\d+)?)|([+\-−]\d+(?:\.\d+)?)\s+Defen[cs]e\b/i,block:/Increases your chance to Block(?: attacks with a shield)? by\s+([\d.]+)%/i,dodge:/Increases your chance to Dodge(?: an attack)? by\s+([\d.]+)%/i,parry:/Increases your chance to Parry(?: an attack)? by\s+([\d.]+)%/i,mp5:/Restores\s+\+?([\d.]+)\s+mana per\s+5\s+sec/i};
 for(const [k,re] of Object.entries(tankPatterns)){const m=s.match(re);if(m){const v=Number((m[1]||m[2]).replace("−","-"));if(Number.isFinite(v))stats[k]=v;}}
 const blockValues=[...s.matchAll(/(?:^|\n|[ \t])([+\-−]?\d+(?:\.\d+)?)\s+Block(?: Value)?(?=\s|\.|$)/gi)].map(m=>Number(m[1].replace("−","-")));
 if(blockValues.length)stats.blockValue=blockValues.reduce((a,b)=>a+b,0);
 const healing=s.match(/Increases healing done by up to\s+([\d.]+)\s+and damage done by up to\s+([\d.]+)/i);
 if(healing){stats.healing=+healing[1];stats.sp=+healing[2];}
 else {const pure=s.match(/(?:Increases healing done by(?: spells and effects)?(?: by)? up to\s+([\d.]+)|\+([\d.]+)\s+Healing Power\b)/i);if(pure)stats.healing=Number(pure[1]||pure[2]);}
 const spellDamageAndHealing=s.match(/Increases spell damage and healing by up to\s+([\d.]+)/i);
 if(spellDamageAndHealing)stats.sp=+spellDamageAndHealing[1];
 return stats;
}
// A tooltip in a client database does not prove an item is obtainable.
const templateName=/^\s*\d+\s*[-_:]?\s*(?:Poor|Common|Uncommon|Rare|Epic|Legendary|Artifact|Green|Blue|Purple|White|Orange|Grey|Gray)\b/i;
const testName=/^\s*(?:\[|<)|\b(?:GM|QA|DEV|DEBUG|TEST|TESTING|DUMMY|PLACEHOLDER|DEPRECATED|UNUSED|UNOBTAINABLE|DEVELOPER|INTERNAL USE)(?:['’]s)?\b|\bnot (?:obtainable|available to players)\b/i;
const unavailableText=/\b(?:this item is not available to players|not available to players|not obtainable by players|for (?:gm|developer|internal|testing) use only|do not use)\b/i;
// Dated availability review; do not treat a recipe tooltip as proof of current acquisition.
const heldItems=new Map([[22385,{checkedAt:"2026-12-09",url:GUIDE,reason:"Current acquisition not confirmed; recipe existence alone is insufficient."}]]);
const comparableName=s=>cleanTooltip(String(s||"")).replace(/&#(?:x([0-9a-f]+)|(\d+));/gi,(_,h,d)=>{const n=h?parseInt(h,16):+d;return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):"";}).replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&apos;|&rsquo;|’/gi,"'").replace(/&nbsp;/gi," ").replace(/\s+/g," ").trim().toLowerCase();
export function playerRecordReason(x){
 if(!x||x.itemExpansion!=="Forever"||!Number.isSafeInteger(x.itemId)||x.itemId<=0||!x.name||typeof x.tooltipHtml!=="string")return "invalid-record";
 if(templateName.test(x.name)||testName.test(x.name)||x.isDeprecated===true||x.deprecated===true||x.isTestItem===true||x.isGMItem===true||x.unobtainable===true||x.availableToPlayers===false||x.obtainable===false||/^(?:deprecated|unobtainable|test|gm|not available to players)$/i.test(String(x.availability||"")))return "non-player-item";
 if(unavailableText.test(cleanTooltip(x.tooltipHtml))||/^(?:Item\s*#?\s*\d+|Unknown Item)$/i.test(x.name.trim()))return "non-player-item";
 const url=String(x.itemUrl||"").match(/^https:\/\/(?:www\.)?wowhead\.com\/forever\/item(?:=|%3d)(\d+)(?:[/?#]|$)/i);
 if(!url||Number(url[1])!==x.itemId)return "wrong-item-provenance";
 const title=x.tooltipHtml.match(/<b class="q\d">([\s\S]*?)<\/b>/i);
 if(!title||comparableName(title[1])!==comparableName(x.name))return "tooltip-identity-mismatch";
 return null;
}
export function auditCacheRecords(raw,registry=null){
 const sourceMap=Array.isArray(registry)?new Map(registry.filter(r=>r.expansion==="Forever").map(r=>[r.key,r])):null;
 if(sourceMap&&!sourceMap.size)throw Error("Empty Forever source registry");
 const records=[],rejected={};let unmatchedSourceRefs=0;
 for(const x of raw){
  const reason=playerRecordReason(x);
  if(reason){rejected[reason]=(rejected[reason]||0)+1;continue;}
  if(!sourceMap){records.push(x);continue;}
  const keys=[],labels=[],types=[],phases=[];
  for(let j=0;j<(Array.isArray(x.sourceKeys)?x.sourceKeys.length:0);j++){
   const r=sourceMap.get(x.sourceKeys[j]);
   // The cache deduplicates each metadata array independently. The registry
   // entry for this key supplies the association between label, type and phase.
   if(!r||!x.sourceLabels?.includes(r.name)||!x.sourceTypes?.includes(r.type)||!x.sourcePhases?.includes(r.phase)){unmatchedSourceRefs++;continue;}
   keys.push(r.key);labels.push(r.name);types.push(r.type);phases.push(r.phase);
  }
  records.push({...x,sourceKeys:keys,sourceLabels:labels,sourceTypes:types,sourcePhases:phases});
 }
 return {records,rejected,unmatchedSourceRefs};
}
const genericLabel=/^(?:Unknown source|Other(?: sources?)?|Achievement|Drops?|Quest Rewards?|Vendors?|PvP)$/i;
function hasConcreteSource(x){
 return (x.sourceLabels||[]).some((label,j)=>typeof label==="string"&&label.trim()&&!genericLabel.test(label.trim())&&["Dungeon","Crafted","Reputation","Vendor","Quest","Drop","PvP","WorldBoss"].includes(x.sourceTypes?.[j])&&x.sourcePhases?.[j]===1);
}
export function isResearchCandidate(i){return i?.version==="Forever"&&i.approved===false&&(i.guideSources?.length>0||i.sourceLead===true&&!i.raidHints);}
export function isPublishedGear(i){return i?.approved===true||isResearchCandidate(i);}
// All in-scope, identity-validated equipment stays available for catalog review.
// This is deliberately broader than verified acquisition and never grants eligibility.
// Keep random green gear only when a class BiS guide explicitly lists its base ID.
export function randomGreenAllowed(i,className=null){
 if(!i||Number(i.quality)!==2||!(i.randomAffix||i.randomEnchantment||/random enchantment/i.test(i.tooltip||"")))return true;
 const links=guidesById.get(i.baseItemId||i.id)||[];
 if(!className)return links.length>0;
 const key=String(className).toLowerCase();
 return links.some(url=>new RegExp("(?:[/=\\-])"+key+"(?:[/&?\\-]|$)","i").test(url));
}
export function isCatalogGear(i){return i?.version==="Forever"&&Number.isSafeInteger(i.id)&&EQUIP_SLOTS.includes(i.slot)&&Array.isArray(i.classes)&&i.classes.length>0&&i.stats&&Array.isArray(i.routes)&&randomGreenAllowed(i);}
export function catalogLevelScope(i,{exception=false,questReward=false,questLevels=[]}={}){
 const req=i.requiredLevel,ilvl=i.itemLevel;
 if(Number.isFinite(req)&&req>60)return "above-level-cap";
 if(exception||["Trinket","Relic"].includes(i.slot))return "exception";
 if(req>=40||ilvl>=45)return "in-scope";
 if(req==null&&questReward){
  if(questLevels.some(level=>Number.isInteger(level)&&level>=40&&level<=60))return "quest-level";
  // The upstream quest bucket does not give quest IDs, minimum levels or chains.
  // A missing requirement is unknown, not level zero.
  return "quest-level-unverified";
 }
 if(req==null&&ilvl==null)return "level-unverified";
 return "below-level-floor";
}
function parseItem(x){
 if(!x||x.itemExpansion!=="Forever")return null;
 // Recipes contain the tooltip of their product: never treat the recipe itself as equipment.
 if(x.sourceTypes?.includes("Recipe")||/^(?:Formula|Pattern|Plans|Recipe|Schematic|Design):/i.test(x.name)||/^\d+\s+(?:Green|Blue|Purple|White|Orange)\b/i.test(x.name))return null;
 if(/^Darkmantle\b/i.test(x.name)&&x.itemId>=22002&&x.itemId<=22009)return null;
 if(/^Soulforge\b/i.test(x.name)&&!currentSoulforgeItem(x.itemId,x.name))return null;
 const h=x.tooltipHtml,t=cleanTooltip(h),q=+(h.match(/<b class="q(\d)">/)||[])[1];
 if(!Number.isInteger(q)||q<1||q>5)return null;
 const m=h.match(/<table\s+width=["']100%["']>\s*<tr>\s*<td>([^<]+)<\/td>(?:\s*<th>[\s\S]*?<span class="q1">([^<]*)<\/span>[\s\S]*?<\/th>)?/i);
 if(!m)return null;
 let slot=m[1].trim(),sub=(m[2]||"").trim();if(slot==="Robe")slot="Chest";if(slot==="Thrown"){slot="Ranged";sub="Thrown";}if(slot==="Shield"){slot="Off Hand";sub="Shield";}if(slot==="Off Hand"&&/^Shields?$/i.test(sub))sub="Shield";if(["Libram","Totem","Idol"].includes(slot)){sub=slot;slot="Relic";}
 if(/^held in off.hand$/i.test(slot)){slot="Off Hand";sub="Held In Off-hand";}
 if(!EQUIP_SLOTS.includes(slot))return null;
 const requiredLevel=Number(t.match(/Requires Level\s+(\d+)/i)?.[1])||null,itemLevel=Number(t.match(/Item Level\s+(\d+)/i)?.[1])||null;
 if(requiredLevel>60)return null;
 const cls=h.match(/<div class="wowhead-tooltip-item-classes">([\s\S]*?)<\/div>/i);
 const classText=cls?cleanTooltip(cls[1]):(t.match(/Classes:\s*([^\n]+)/i)||[])[1]||"";
 const classes=classText?ALL_CLASSES.filter(c=>new RegExp("\\b"+c+"\\b","i").test(classText)):[...ALL_CLASSES];
 if(!classes.length)return null;
 if(slot==="Relic"){const allowed={Libram:"Paladin",Totem:"Shaman",Idol:"Druid"}[sub];if(allowed){const a=classes.filter(c=>c===allowed);classes.splice(0,classes.length,...a);}}
 if(!classes.length)return null;
 const isWeapon=["Two-Hand","One-Hand","Main Hand","Off Hand","Ranged"].includes(slot);
 const tier05=tierRX.test(x.name)||tierRX.test(t.match(/([^\n]+)\s+\(\d+\/\d+\)/)?.[1]||"")||questRewardRX.test(x.name);
 const tier05Required=summonRX.test([...(Array.isArray(x.bossNames)?x.bossNames:[x.bossNames]),...(x.sourceLabels||[]),t.match(/Dropped by:[^\n]+/gi)?.join(" ")].filter(Boolean).join(" "));
 const rankText=t.match(/Requires (?:PvP |Honor )?Rank\s*(\d+)/i);
 const rankNames=["Private|Scout","Corporal|Grunt","Sergeant","Master Sergeant|Senior Sergeant","Sergeant Major|First Sergeant","Knight|Stone Guard","Knight-Lieutenant|Blood Guard","Knight-Captain|Legionnaire","Knight-Champion|Centurion","Lieutenant Commander|Champion","Commander|Lieutenant General","Marshal|General","Field Marshal|Warlord","Grand Marshal|High Warlord"];
 // Match whole requirement line, not item's name. Named ranks are handled explicitly.
 const namedRank=t.split("\n").map(line=>line.match(/^Requires\s+(.+)$/i)?.[1]?.trim()).find(v=>v&&rankNames.some(r=>new RegExp("^(?:"+r+")$","i").test(v)));
 const rank=rankText?+rankText[1]:namedRank?rankNames.findIndex(r=>new RegExp("^(?:"+r+")$","i").test(namedRank))+1:0;
 const reqRep=t.match(/Requires\s+([^\n]+?)\s*[-–:]\s*(Neutral|Friendly|Honored|Revered|Exalted)\b/i);
 const rep=reqRep?repLevels[Object.keys(repLevels).find(k=>k.toLowerCase()===reqRep[2].toLowerCase())]:0;
 const evidence="https://www.wowhead.com/forever/item="+x.itemId;
 const priorityRank=priorityByName.get(x.name)||(/^Soulforge\b/.test(x.name)?4:0);
 return {id:x.itemId,name:x.name,version:"Forever",approved:false,slot,quality:q,classes,faction:factionFor(reqRep?.[1]||""),armor:ARMOR.includes(sub)&&slot!=="Back"?sub:null,weapon:isWeapon?sub:null,tier05,tier05Required,uniqueGroup:(t.match(/Unique-Equipped:\s*([^\n(]+?)\s*\(1\)/i)?.[1]?.trim()||(/\bUnique(?:-Equipped)?\b/.test(t)?String(x.itemId):null)),setKey:[15062,15063].includes(x.itemId)?"devilsaur":[12939,12940].includes(x.itemId)?"dalrend":currentSoulforgeItem(x.itemId,x.name)?"soulforge":/^Deathbone (?:Chestplate|Girdle|Gauntlets|Legguards|Sabatons)$/.test(x.name)?"deathbone":null,stats:parseStats(t),routes:[],icon:/^[a-z0-9_]+$/i.test(x.iconName||"")?x.iconName:"inv_misc_questionmark",tooltip:t,updatedAt:x.lastUpdatedAt||null,evidence:[evidence],itemLevel,requiredLevel,rank,rep,repFaction:reqRep?.[1]||"",speed:+(t.match(/Speed\s+([\d.]+)/i)||[])[1]||0,priorityRank,wowheadUrl:evidence,dataOrigin:"wowhead-forever-cache",sourceLead:hasConcreteSource(x),sourceLabels:x.sourceLabels||[],sourceTypes:x.sourceTypes||[],bossNames:[...new Set((Array.isArray(x.bossNames)?x.bossNames:[x.bossNames]).filter(v=>typeof v==="string"&&v.trim()).map(v=>v.trim()))],raidHints:RAIDS_RX.test((x.sourceLabels||[]).join(" ")+" "+x.name+" "+t)};
}
function makeRoute(i,type,label,extra={}){
 return {type,label,verified:true,rank:i.rank,rep:i.rep,faction:i.faction,raidDependencies:[],evidence:i.evidence[0],confidence:"database",...extra};
}
function independentVendorOrDungeon({type,label,raidDependencies}){
 return (type==="Vendor"||type==="Dungeon")&&typeof label==="string"&&!!label.trim()&&!raidDependencies?.length&&
  !RAIDS_RX.test(label)&&!genericLabel.test(label.trim())&&!/^dungeons?$/i.test(label.trim());
}
export function withGuideSupplements(raw){
 const inputById=new Map(raw.map(x=>[x.itemId,x]));
 for(const supplement of supplementalItems){
  const cached=inputById.get(supplement.itemId);
  if(!cached||cached.name===supplement.previousName&&playerRecordReason(cached)==="tooltip-identity-mismatch"){
   inputById.set(supplement.itemId,{...cached,...supplement});
  }
 }
 return [...inputById.values()];
}
// Season One class sets use six-piece rosters; crafted alternatives have
// their own IDs and share the Artisan's Tier equip limit.
export const tierOneSetId=html=>{
 const id=Number(String(html||"").match(/\/item-set=(\d+)/)?.[1]);
 return id>=2098&&id<=2115?id:null;
};
const tierOneGuide="https://www.wowhead.com/forever/guide/season-1-tier-set-bonus-appearance-overview";
const tierOneCraftGuide="https://www.wowhead.com/forever/guide/reputation/guardians-of-hyjal-quests-quartermaster-rewards";
const tierOneTokens={
 Head:["Onyxia's Lair","Onyxia"],
 Shoulder:["Hyjal Summit","Kathris the Haunted"],
 Chest:["Hyjal Summit","The Wild King"],
 Hands:["The Barrow Deeps","Ravus"],
 Legs:["The Barrow Deeps","Sonya Darkhallow","https://foreverjournal.pro/raid/barrow-deeps"],
 Feet:["Hyjal Summit","Tracker Stillwind"]
};
// The turn-in quests identify the pieces independently of where the tokens drop.
const tierOneTurnIns={
 Head:{piece:"Helm",Warden:279031,Sentinel:279032,Harbinger:279033,quest:"The Eyes of the Spire",zone:"Upper Blackrock Spire"},
 Shoulder:{piece:"Pauldrons",Warden:279028,Sentinel:279029,Harbinger:279030,quest:"The Weight of the World",zone:"Stratholme (both sides)"},
 Chest:{piece:"Chestguard",Warden:279024,Sentinel:279025,Harbinger:279026,quest:"Heart of Flesh, Heart of Stone",zone:"Shaper's Terrace"},
 Hands:{piece:"Gloves",Warden:279034,Sentinel:279035,Harbinger:279036,quest:"Blood Pact",zone:"Dire Maul West"},
 Legs:{piece:"Leggings",Warden:279037,Sentinel:279038,Harbinger:279039,quest:"A Kingly Tribute",zone:"Dire Maul North"},
 Feet:{piece:"Boots",Warden:279040,Sentinel:279041,Harbinger:279042,quest:"The Path of Frost",zone:"Scholomance"}
};
const tokenClasses={Warden:["Hunter","Mage","Druid"],Sentinel:["Paladin","Rogue","Priest"],Harbinger:["Warrior","Shaman","Warlock"]};
function tierOneTurnIn(i){
 const turnIn=tierOneTurnIns[i.slot];
 if(!turnIn||!i.setMembers?.some(m=>m.ids[0]===i.id))return null;
 const group=Object.keys(tokenClasses).find(g=>tokenClasses[g].includes(i.classes[0]));
 if(!group)return null;
 const id=turnIn[group];
 return {id,name:"Corrupted "+turnIn.piece+" of the "+group,quest:turnIn.quest,zone:turnIn.zone,
  evidence:"https://www.wowhead.com/forever/item="+id,questEvidence:"https://wowforeverraid.com/tier-tokens",
  raidTBD:!tierOneTokens[i.slot]};
}
function tierOneRoutes(i,x,recipes){
 const set=tierOneSetId(x.tooltipHtml);
 if(!set||i.classes.length!==1||i.quality!==4||i.requiredLevel!==60)return null;
 const crafted=/Unique-Equipped:\s*Artisan.s Tier\s*\(1\)/i.test(i.tooltip);
 i.tierOne=true;i.tierOneVariant=crafted?"crafted":"dropped";i.raidHints=true;
 const knownStats=["str","agi","sta","int","spirit","ap","sp","healing","def","crit","hit"].some(k=>Number(i.stats[k])>0);
 if(crafted){
  i.uniqueGroup="Artisan's Tier";
  const recipe=recipes.get(i.id);
  if(!knownStats||!recipe)return [];
  const profession=x.sourceLabels.find(n=>/^(?:Blacksmithing|Leatherworking|Tailoring)$/.test(n));
  if(!profession)return [];
  // BoE pieces can be acquired from another crafter; recipe reputation is
  // not a restriction on the buyer. Either raid supplies the essence.
  return ["The Barrow Deeps","Hyjal Summit"].map(raid=>makeRoute(i,"Crafted",profession+" · Malleable Essence of Nature · "+raid,{raidDependencies:[raid],evidence:tierOneCraftGuide,recipeEvidence:recipe.itemUrl,confidence:"guide"}));
 }
 if(!knownStats||!/Binds when picked up/i.test(i.tooltip))return [];
 const turnIn=tierOneTurnIn(i);
 if(turnIn){
  i.tierOneToken=turnIn;
  i.sourceTypes=["Raid"];
  i.sourceLabels=[turnIn.name+" · "+turnIn.quest+" · "+turnIn.zone];
  i.evidence.push(turnIn.evidence,turnIn.questEvidence);
  if(turnIn.raidTBD)i.acquisitionNote="Requires "+turnIn.name+". The token's drop location is unknown.";
 }
 const token=tierOneTokens[i.slot];
 if(!token)return [];
 const [raid,boss,dropEvidence]=token;
 const evidence=dropEvidence||(i.slot==="Hands"&&turnIn?turnIn.evidence:tierOneGuide);
 return [makeRoute(i,"Raid",raid+" · "+boss,{raidDependencies:[raid],boss,tokenQuest:tierOneTurnIns[i.slot].quest,classNames:i.classes,confidence:"guide",evidence})];
}

export function normalizeAll(raw,registry=null,audit=null){
 const checked=auditCacheRecords(raw,registry);if(audit){audit.rejected=checked.rejected;audit.unmatchedSourceRefs=checked.unmatchedSourceRefs;audit.identityMatched=checked.records.length;}
 // Some tooltips print placeholder names. Other items in the same set carry
 // the full roster, including IDs of interchangeable versions of a piece.
 const setRosters=new Map();
 const setIdOf=html=>html.match(/\/item-set=(\d+)/)?.[1];
 for(const record of raw){
  if(record?.itemExpansion!=="Forever"||typeof record.tooltipHtml!=="string")continue;
  const id=setIdOf(record.tooltipHtml);
  if(!id)continue;
  const members=Array.from(record.tooltipHtml.matchAll(/<!--si([\d:]+)--><a\b[^>]*>([^<]+)<\/a>/g),m=>({ids:m[1].split(":").map(Number),name:cleanTooltip(m[2])}));
  if(members.length>(setRosters.get(id)?.length||0))setRosters.set(id,members);
 }
 // Validate the recipe-to-product link and raid reagent before adding a craft.
 const tierRecipes=new Map();
 for(const recipe of checked.records){
  if(!recipe.sourceTypes?.includes("Recipe")||!tierOneSetId(recipe.tooltipHtml)||!recipe.tooltipHtml.includes("/item=274030/"))continue;
  const product=recipe.tooltipHtml.match(/<span class="q4"><a href="\/forever\/item=(\d+)(?:\/[^"]*)?"/i);
  if(product)tierRecipes.set(Number(product[1]),recipe);
 }
 raw=checked.records;
 const reviewed=new Map(normalize(raw,APPROVALS).map(i=>[i.id,i]));
 const result=[];
 if(audit){audit.scopeCounts={};audit.parseExcluded=0;audit.belowLevelFloor=0;}
 for(const x of raw){
  const i=parseItem(x);if(!i){if(audit)audit.parseExcluded++;continue;}
  const setId=setIdOf(x.tooltipHtml);
  if(setId){i.tooltipSetId=setId;i.setMembers=setRosters.get(setId);}
  i.guideSources=guidesById.get(i.id);
  if(!randomGreenAllowed(i)){if(audit)audit.randomGreenExcluded=(audit.randomGreenExcluded||0)+1;continue;}
  const questReward=x.sourceTypes?.includes("Quest")||(guideAcquisition[i.id]||[]).some(r=>r.type==="Quest");
  const questLevels=(guideAcquisition[i.id]||[]).filter(r=>r.type==="Quest"&&r.questVerified===true).map(r=>Math.max(r.questMinLevel||0,r.prerequisiteMinLevel||0));
  i.levelScope=catalogLevelScope(i,{exception:!!(i.priorityRank||reviewed.has(i.id)||i.guideSources?.length||heldItems.has(i.id)),questReward,questLevels});
  if(audit)audit.scopeCounts[i.levelScope]=(audit.scopeCounts[i.levelScope]||0)+1;
  if(i.levelScope==="below-level-floor"||i.levelScope==="above-level-cap"){if(audit)audit.belowLevelFloor++;continue;}
  const levelPending=i.levelScope==="quest-level-unverified"||i.levelScope==="level-unverified";
  const hold=heldItems.get(i.id);
  if(hold){
   i.acquisitionNote=hold.reason;
   result.push(i);
   continue;
  }
  if(levelPending){
   i.acquisitionNote=i.levelScope==="quest-level-unverified"?"Quest minimum level or prerequisite chain needs verification.":"Item level and required character level are unverified.";
   result.push(i);continue;
  }
  const explicit=reviewed.get(i.id);
  if(explicit){i.routes.push(...explicit.routes);i.faction=explicit.faction;i.tier05||=explicit.tier05;i.tier05Required||=explicit.tier05Required;i.uniqueGroup=i.uniqueGroup||explicit.uniqueGroup;i.stats={...explicit.stats,...i.stats};i.evidence=explicit.evidence;}
  const labels=x.sourceLabels||[],types=x.sourceTypes||[],phases=x.sourcePhases||[];
  const hasCurrent=phases.includes(1);
  const unknownRank=/Requires (?:Honor|PvP|Military) Rank/i.test(i.tooltip)&&!i.rank;
  const unknownRep=/Requires [^\n]*(?:Honored|Revered|Exalted|Friendly)/i.test(i.tooltip)&&!i.rep;
  if(!unknownRank&&!unknownRep){
   for(let k=0;k<labels.length;k++){
    const label=String(labels[k]||""),type=types[k],raid=raidName(label);
    // Raid availability is enforced by the raid selection and release date in the engine.
    if(type==="Raid"&&raid&&(phases[k]===1||phases[k]===2)){i.routes.push(makeRoute(i,"Raid",label,{raidDependencies:[raid]}));continue;}
    if(phases[k]!==1)continue;
    // Direct dungeon source is explicit in the cache. Generic quest, vendor, PvP,
    // world drop and crafted buckets do not establish the necessary restrictions.
    if(type==="Dungeon"&&independentVendorOrDungeon({type,label})){
     i.routes.push(makeRoute(i,type,label));
     continue;
    }
    if(RAIDS_RX.test(label)||i.raidHints)continue;
    if(type==="Drop"&&/\b(?:world drops?|rare elites)\b/i.test(label)&&/Binds when equipped/i.test(i.tooltip))i.routes.push(makeRoute(i,"Drop",label));
    if(type==="Reputation"&&i.rep&&label&&label!=="Unknown source")i.routes.push(makeRoute(i,"Reputation",label,{faction:factionFor(label)}));
    if(type==="PvP"&&i.rank&&i.faction!=="Both")i.routes.push(makeRoute(i,"PvP",label));
   }
   const g=guideRoutes.get(i.name);
   if(hasCurrent&&g&&(!i.raidHints||independentVendorOrDungeon(g))&&i.classes.includes("Paladin")){
    const route=makeRoute(i,g.type,g.label,{...g,evidence:g.evidence||GUIDE,confidence:"guide",rank:i.rank,rep:Math.max(i.rep,g.rep||0),faction:g.faction||i.faction});
    i.routes.push(route);
   }
   const fury=furyGuideRoutes.get(i.id);
   if(hasCurrent&&fury&&(!i.raidHints||independentVendorOrDungeon(fury))&&i.classes.includes("Warrior")){
    if(fury.faction==="Both")i.faction="Both";
    i.routes.push(makeRoute(i,fury.type,fury.label,{...fury,confidence:"guide",rep:Math.max(i.rep,fury.rep||0),faction:fury.faction||i.faction}));
   }
  }
  if(craftRestrictions[i.id])i.routes=i.routes.filter(r=>r.type!=="Crafted");
  if(!unknownRank&&!unknownRep){
   for(const route of guideAcquisition[i.id]||[]){
    if(i.raidHints&&!route.raidDependencies?.length&&!independentVendorOrDungeon(route))continue;
    i.routes.push(makeRoute(i,route.type,route.label,{...route,confidence:"guide",rank:Math.max(i.rank,route.rank||0),rep:Math.max(i.rep,route.rep||0)}));
   }
   const pixRoute=pixXizzixRoutes.get(i.id);
   if(pixRoute){
    i.routes=i.routes.filter(route=>route.type!=="Vendor"||(route.vendorId!==pixRoute.vendorId&&!/^Pix Xizzix\b/i.test(route.label)));
    i.routes.push(makeRoute(i,pixRoute.type,pixRoute.label,pixRoute));
   }
  }
  const tierRoutes=tierOneRoutes(i,x,tierRecipes);
  if(tierRoutes!==null){
   // Ignore generic/legacy source labels for these new sets.
   i.routes=tierRoutes;
   if(!tierRoutes.length&&!i.acquisitionNote)i.acquisitionNote="Tier 1 acquisition or current stats require verification.";
  }
  // Generic dungeon labels may conceal a summon boss; keep them flagged unless
  // explicit boss information establishes a separate, ordinary acquisition route.
  i.routes=i.routes.map(r=>{
   const drop=r.type==="Dungeon"||r.type==="Drop";
   const namedOtherBoss=drop&&r.label.includes(" · ")&&!summonRX.test(r.label)&&!/Tier 0\.5 summon/i.test(r.label);
   const tier05Boss=r.tier05Boss===true||drop&&(summonRX.test(r.label)||/Tier 0\.5 summon/i.test(r.label)||i.tier05Required&&!namedOtherBoss);
   const tier05QuestReward=i.tier05||((r.type==="Quest"||r.type==="Vendor")&&tierQuestRX.test(r.label));
   const boeWorldEpic=r.boeWorldEpic===true||isDarkmoonCard(i)||i.quality===4&&/\bBinds when equipped\b/i.test(i.tooltip)&&r.type==="Drop"&&/\b(?:world drops?|rare elites?)\b/i.test(r.label);
   return {...r,tier05Boss,tier05QuestReward,boeWorldEpic};
  });
  i.routes=i.routes.filter((r,k,a)=>a.findIndex(z=>z.type===r.type&&z.label===r.label&&z.faction===r.faction&&String(z.classNames||[])===String(r.classNames||[]))===k);
  // Both battleground quartermasters sell these same IDs. The tooltip names
  // only one faction's reputation, so keep the faction on each purchase route.
  if([19321,19587,19595].includes(i.id)&&["Alliance","Horde"].every(side=>i.routes.some(r=>r.type==="Reputation"&&r.faction===side)))i.faction="Both";
  i.approved=i.routes.length>0;
  if(!i.approved&&!i.acquisitionNote)i.acquisitionNote="Acquisition source or its restrictions require verification.";
  result.push(i);
 }
 return [...new Map(result.map(i=>[i.id,skaldrenoxGatedItem(raidGatedItem(i))])).values()];
}

// Reviewed Fury fallback from the WoW Forever cache and the guide routes above.
export const FURY_SEED=[
 {"id":12640,"name":"Lionheart Helm","version":"Forever","approved":true,"slot":"Head","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":18,"hit":2,"crit":2,"armor":565},"speed":0,"routes":[{"type":"Crafted","label":"Blacksmithing / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12640-lionheart-helm","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false},{"type":"Crafted","label":"Blacksmithing","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_helmet_36","tooltip":"Lionheart Helm\nItem Level 61\nBinds when equipped Head Plate\n\n565 Armor\n+18 Strength\nDurability 100 / 100\n\nRequires Level 56\nEquip: Improves your chance to hit by 2.0%.\nEquip: Improves your chance to get a critical strike by 2.0%.\nSell Price: 2 18 94"},
 {"id":15411,"name":"Mark of Fordring","version":"Forever","approved":true,"slot":"Neck","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"ap":26,"crit":1},"speed":0,"routes":[{"type":"Quest","label":"In Dreams · both factions","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/15411-mark-of-fordring","questVerified":true,"tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false},{"type":"Quest","label":"In Dreams · Western Plaguelands","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","questVerified":true,"tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_jewelry_talisman_07","tooltip":"Mark of Fordring\nItem Level 63\nBinds when picked up Neck\n\n\n\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: +26 Attack Power.\nSell Price: 2 30 33"},
 {"id":22241,"name":"Dark Warder's Pauldrons","version":"Forever","approved":true,"slot":"Shoulder","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":11,"agi":17,"sta":7,"armor":122},"speed":0,"routes":[{"type":"Dungeon","label":"Blackrock Depths","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=22241","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_shoulder_07","tooltip":"Dark Warder's Pauldrons\nItem Level 57\nBinds when picked up Shoulder Leather\n\n122 Armor\n+11 Strength\n+17 Agility\n+7 Stamina\nDurability 60 / 60\n\nRequires Level 52\nSell Price: 1 60 4\nDropped by: Warder Stilgiss\nDrop Chance: 26.53%"},
 {"id":272414,"name":"Howler's Furs","version":"Forever","approved":true,"slot":"Back","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"sta":8,"ap":28,"hit":1,"armor":46},"speed":0,"routes":[{"type":"Vendor","label":"Pix Xizzix · Tarnished Undermine Real","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/paladin/retribution/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_misc_cape_10","tooltip":"Howler's Furs\nItem Level 65\nBinds when picked up Back\n\n46 Armor\n+8 Stamina\n\nRequires Level 60\nEquip: Improves your chance to hit by 1.0%.\nEquip: +28 Attack Power.\nSell Price: 1 95 13"},
 {"id":252484,"name":"Timbermaw Tunic","version":"Forever","approved":true,"slot":"Chest","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":33,"agi":18,"crit":1,"armor":187},"speed":0,"routes":[{"type":"Crafted","label":"Leatherworking / auction house","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/252484-timbermaw-tunic","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false},{"type":"Crafted","label":"Leatherworking","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_chest_fur","tooltip":"Timbermaw Tunic\nItem Level 61\nBinds when equipped Chest Leather\n\n187 Armor\n+33 Strength\n+18 Agility\nDurability 120 / 120\n\nRequires Level 56\nEquip: Improves your chance to get a critical strike by 1.0%.\nSell Price: 3 33 84"},
 {"id":12936,"name":"Battleborn Armbraces","version":"Forever","approved":true,"slot":"Wrist","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"spirit":7,"hit":1,"crit":1,"armor":287},"speed":0,"routes":[{"type":"Dungeon","label":"Blackrock Spire · Warchief Rend Blackhand","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12936-battleborn-armbraces","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false},{"type":"Dungeon","label":"Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/12936-battleborn-armbraces","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_bracer_17","tooltip":"Battleborn Armbraces\nItem Level 63\nBinds when picked up Wrist Plate\n\n287 Armor\n+7 Spirit\nDurability 45 / 45\n\nRequires Level 58\nEquip: Improves your chance to hit by 1.0%.\nEquip: Improves your chance to get a critical strike by 1.0%.\nSell Price: 2 2 69\nDropped by: Warchief Rend Blackhand\nDrop Chance: 17.34%"},
 {"id":15063,"name":"Devilsaur Gauntlets","tooltipSetId":"143","setMembers":[{"ids":[15062],"name":"Devilsaur Leggings"},{"ids":[15063],"name":"Devilsaur Gauntlets"}],"version":"Forever","approved":true,"slot":"Hands","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":"devilsaur","stats":{"sta":9,"ap":28,"crit":1,"armor":103},"speed":0,"routes":[{"type":"Crafted","label":"Leatherworking","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/paladin/retribution/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_gauntlets_26","tooltip":"Devilsaur Gauntlets\nItem Level 58\nBinds when equipped Hands Leather\n\n103 Armor\n+9 Stamina\nDurability 35 / 35\n\nRequires Level 53\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: +28 Attack Power.\n\nDevilsaur Armor (0/2) Devilsaur Leggings\nDevilsaur Gauntlets\n\n(2) Set : Improves your chance to hit by 2.0%.\nSell Price: 1 17 1"},
 {"id":272403,"name":"Valiant's Waistguard","version":"Forever","approved":true,"slot":"Waist","quality":4,"classes":["Warrior"],"faction":"Both","armor":"Plate","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":14,"agi":24,"sta":11,"armor":385},"speed":0,"routes":[{"type":"Vendor","label":"Pix Xizzix – Booty Bay · 100 Tarnished Undermine Reals","vendorId":227853,"verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://foreverdb.net/item/272403-valiants-waistguard","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_belt_33","tooltip":"Valiant's Waistguard\nItem Level 60\nBinds when picked up Waist Plate\n\n385 Armor\n+14 Strength\n+24 Agility\n+11 Stamina\nDurability 55 / 55 Classes: Warrior\n\n\nRequires Level 60\nSell Price: 5"},
 {"id":15062,"name":"Devilsaur Leggings","tooltipSetId":"143","setMembers":[{"ids":[15062],"name":"Devilsaur Leggings"},{"ids":[15063],"name":"Devilsaur Gauntlets"}],"version":"Forever","approved":true,"slot":"Legs","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Leather","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":"devilsaur","stats":{"sta":12,"ap":46,"crit":1,"armor":148},"speed":0,"routes":[{"type":"Crafted","label":"Leatherworking","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/paladin/retribution/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_pants_wolf","tooltip":"Devilsaur Leggings\nItem Level 60\nBinds when equipped Legs Leather\n\n148 Armor\n+12 Stamina\nDurability 75 / 75\n\nRequires Level 55\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: +46 Attack Power.\n\nDevilsaur Armor (0/2) Devilsaur Leggings\nDevilsaur Gauntlets\n\n(2) Set : Improves your chance to hit by 2.0%.\nSell Price: 2 57 9"},
 {"id":226857,"name":"Battleboots of Heroism","tooltipSetId":"1778","setMembers":[{"ids":[226879,226857,226871],"name":"Boots of Heroism"},{"ids":[226880,226862,226872],"name":"Chest of Heroism"},{"ids":[226878,226861,226870],"name":"Gloves of Heroism"},{"ids":[226877,226860,226869],"name":"Helm of Heroism"},{"ids":[226876,226859,226868],"name":"Legs of Heroism"},{"ids":[226875,226858,226867],"name":"Shoulders of Heroism"},{"ids":[226874,226864,226866],"name":"Waist of Heroism"},{"ids":[226873,226863,226865],"name":"Wrists of Heroism"}],"version":"Forever","approved":true,"slot":"Feet","quality":4,"classes":["Warrior"],"faction":"Both","armor":"Plate","weapon":null,"tier05":true,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":20,"sta":20,"hit":1,"armor":470},"speed":0,"routes":[{"type":"Quest","label":"Dungeon Tier 0.5 · Warrior quest chain","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","questVerified":true,"classNames":["Warrior"],"tier05Boss":false,"tier05QuestReward":true,"boeWorldEpic":false}],"icon":"inv_boots_plate_03","tooltip":"Battleboots of Heroism\nItem Level 60\nBinds when picked up Feet Plate\n\n470 Armor\n+20 Strength\n+20 Stamina\nDurability 75 / 75 Classes: Warrior\n\n\nEquip: Improves your chance to hit by 1.0%.\n\nBattlegear of Heroism (0/8) Boots of Heroism\nChest of Heroism\nGloves of Heroism\nHelm of Heroism\nLegs of Heroism\nShoulders of Heroism\nWaist of Heroism\nWrists of Heroism\n\n(2) Set : +8 All Resistances.\n(3) Set : Restores 15 health per 5 sec.\n(4) Set : Chance on melee attack to heal for 88 to 132 and generate 10 Rage\n(5) Set : When struck in combat, has a 10% chance to remove a Disarm effect from yourself. Can only occur once every 60 sec. (Proc chance: 10%, 1m cooldown)\n(6) Set : +20 Strength.\nSell Price: 3 52 67"},
 {"id":272408,"name":"Cutthroat's Signet","version":"Forever","approved":true,"slot":"Finger","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"272408","setKey":null,"stats":{"agi":14,"sta":8,"hit":1},"speed":0,"routes":[{"type":"Vendor","label":"Pix Xizzix · Tarnished Undermine Real","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/paladin/retribution/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_jewelry_ring_01","tooltip":"Cutthroat's Signet\nItem Level 65\nBinds when picked up\nUnique Finger\n\n+14 Agility\n+8 Stamina\n\nRequires Level 60\nEquip: Improves your chance to hit by 1.0%.\nSell Price: 2 54 57"},
 {"id":13098,"name":"Painweaver Band","version":"Forever","approved":true,"slot":"Finger","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"sta":9,"ap":12,"crit":1},"speed":0,"routes":[{"type":"Dungeon","label":"Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=13098","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_jewelry_ring_18","tooltip":"Painweaver Band\nItem Level 63\nBinds when picked up Finger\n\n+9 Stamina\n\nRequires Level 58\nEquip: Improves your chance to get a critical strike by 1.0%.\nEquip: +12 Attack Power.\nSell Price: 2 30 33\nDropped by: General Drakkisath\nDrop Chance: 22.83%"},
 {"id":13209,"name":"Seal of the Dawn","version":"Forever","approved":true,"slot":"Trinket","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"Trinket of the Dawn","setKey":null,"stats":{"ap":78},"speed":0,"routes":[{"type":"Quest","label":"The Active Agent · Stratholme","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","questVerified":true,"tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_misc_armorkit_18","tooltip":"Seal of the Dawn\nItem Level 61\nBinds when picked up\nUnique-Equipped: Trinket of the Dawn (1) Trinket\n\n\n\nEquip: +78 Attack Power against Undead. Allows the acquisition of Scourgestones on behalf of the Argent Dawn."},
 {"id":22321,"name":"Heart of Wyrmthalak","version":"Forever","approved":true,"slot":"Trinket","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":"22321","setKey":null,"stats":{},"speed":0,"routes":[{"type":"Dungeon","label":"Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=22321","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false},{"type":"Dungeon","label":"Blackrock Spire · Overlord Wyrmthalak","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/paladin/retribution/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_misc_gem_bloodstone_01","tooltip":"Heart of Wyrmthalak\nItem Level 61\nBinds when picked up\nUnique-Equipped Trinket\n\n+13 Fire Resistance\n\nRequires Level 56\nEquip: Melee and Ranged attacks have a chance to deal 112 to 168 Fire damage. Deals 3 times as much damage to Orcs.\nSell Price: 2 8 91\nDropped by: Overlord Wyrmthalak\nDrop Chance: 15.25%"},
 {"id":22384,"name":"Persuader","version":"Forever","approved":true,"slot":"One-Hand","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Mace","tier05":false,"tier05Required":false,"uniqueGroup":"22384","setKey":null,"stats":{"hit":1,"crit":1,"dps":45.71},"speed":2.8,"routes":[{"type":"Crafted","label":"Blacksmithing","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_hammer_08","tooltip":"Persuader\nItem Level 63\nBinds when equipped\nUnique-Equipped One-Hand Mace\n\n\n89 - 167 Damage\nSpeed 2.80\n\n\n(45.71 damage per second)\nDurability 105 / 105\n\nRequires Level 58\nEquip: Improves your chance to hit by 1.0%.\nEquip: Improves your chance to get a critical strike by 1.0%.\nSell Price: 8 5 54"},
 {"id":11684,"name":"Ironfoe","version":"Forever","approved":true,"slot":"Main Hand","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Mace","tier05":false,"tier05Required":false,"uniqueGroup":"11684","setKey":null,"stats":{"dps":43.54},"speed":2.4,"routes":[{"type":"Dungeon","label":"Blackrock Depths","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=11684","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"spell_frost_frostbrand","tooltip":"Ironfoe\nItem Level 60\nBinds when picked up\nUnique-Equipped Main Hand Mace\n\n\n73 - 136 Damage\nSpeed 2.40\n\n\n(43.54 damage per second)\nDurability 105 / 105\n\nRequires Level 55\nEquip: Attacks have a chance to grant 2 extra attacks on your next swing. Attacks against Orcs are 2 times as likely to activate this effect. (Proc chance: 6%, 100ms cooldown)\nSell Price: 6 63 22\nDropped by: Emperor Dagran Thaurissan\nDrop Chance: 1.26%"},
 {"id":12939,"name":"Dal'Rend's Tribal Guardian","tooltipSetId":"41","setMembers":[{"ids":[12940],"name":"Dal'Rend's Sacred Charge"},{"ids":[12939],"name":"Dal'Rend's Tribal Guardian"}],"version":"Forever","approved":true,"slot":"Off Hand","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Sword","tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":"dalrend","stats":{"dps":41.39,"armor":100,"def":7},"speed":1.8,"routes":[{"type":"Dungeon","label":"Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=12939","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_sword_40","tooltip":"Dal'Rend's Tribal Guardian\nItem Level 63\nBinds when picked up Off Hand Sword\n\n\n52 - 97 Damage\nSpeed 1.80\n\n\n(41.39 damage per second)\n+100 Armor\nDurability 90 / 90\n\nRequires Level 58\nEquip: Increased Defense +7.\n\nDal'Rend's Arms (0/2) Dal'Rend's Sacred Charge\nDal'Rend's Tribal Guardian\n\n(2) Set : +50 Attack Power.\nSell Price: 5 75 82\nDropped by: Warchief Rend Blackhand\nDrop Chance: 18.31%"},
 {"id":12940,"name":"Dal'Rend's Sacred Charge","tooltipSetId":"41","setMembers":[{"ids":[12940],"name":"Dal'Rend's Sacred Charge"},{"ids":[12939],"name":"Dal'Rend's Tribal Guardian"}],"version":"Forever","approved":true,"slot":"Main Hand","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Sword","tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":"dalrend","stats":{"str":4,"crit":1,"dps":41.43},"speed":2.8,"routes":[{"type":"Dungeon","label":"Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=12940","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_sword_43","tooltip":"Dal'Rend's Sacred Charge\nItem Level 63\nBinds when picked up Main Hand Sword\n\n\n81 - 151 Damage\nSpeed 2.80\n\n\n(41.43 damage per second)\n+4 Strength\nDurability 90 / 90\n\nRequires Level 58\nEquip: Improves your chance to get a critical strike by 1.0%.\n\nDal'Rend's Arms (0/2) Dal'Rend's Sacred Charge\nDal'Rend's Tribal Guardian\n\n(2) Set : +50 Attack Power.\nSell Price: 5 75 82\nDropped by: Warchief Rend Blackhand\nDrop Chance: 14.81%"},
 {"id":15806,"name":"Mirah's Song","version":"Forever","approved":true,"slot":"One-Hand","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Sword","tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":9,"agi":9,"dps":40},"speed":1.8,"routes":[{"type":"Quest","label":"Kirtonos the Herald · Scholomance","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/quest=5384/kirtonos-the-herald","confidence":"guide","questVerified":true,"tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_sword_34","tooltip":"Mirah's Song\nItem Level 61\nBinds when picked up One-Hand Sword\n\n\n50 - 94 Damage\nSpeed 1.80\n\n\n(40.00 damage per second)\n+9 Strength\n+9 Agility\nRestores +8 health per 5 sec.\nDurability 90 / 90\n\nSell Price: 5 22 29"},
 {"id":14551,"name":"Edgemaster's Handguards","version":"Forever","approved":true,"slot":"Hands","quality":4,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":"Mail","weapon":null,"tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"exp":1,"skill:Axe":1,"skill:Dagger":1,"skill:Sword":1,"armor":201},"speed":0,"routes":[{"type":"Drop","label":"World drop · bind on equip","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/classes/warrior/fury/bis-gear","confidence":"guide","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":true}],"icon":"inv_gauntlets_30","tooltip":"Edgemaster's Handguards\nItem Level 49\nBinds when equipped Hands Mail\n\n201 Armor\nDurability 50 / 50\n\nRequires Level 44\nEquip: Reduces chance to be Dodged or Parried by 1.0%.\nEquip: +1 Weapon Damage.\nEquip: Increased Axes +1.\nEquip: Increased Daggers +1.\nEquip: Increased Swords +1.\nSell Price: 1 4 83"},
 {"id":12651,"name":"Blackcrow","version":"Forever","approved":true,"slot":"Ranged","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Crossbow","tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"agi":3,"hit":0.9,"dps":30.31},"speed":3.2,"routes":[{"type":"Dungeon","label":"Blackrock Spire","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/item=12651","confidence":"database","tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_weapon_crossbow_04","tooltip":"Blackcrow\nItem Level 59\nBinds when picked up Ranged Crossbow\n\n\n77 - 117 Damage\nSpeed 3.20\n\n\n(30.31 damage per second)\n+3 Agility\nDurability 75 / 75\n\nRequires Level 54\nEquip: Improves your chance to hit by 0.9%.\nSell Price: 3 55 29\nDropped by: Shadow Hunter Vosh'gajin\nDrop Chance: 13.49%"},
 {"id":19107,"name":"Bloodseeker","version":"Forever","approved":true,"slot":"Ranged","quality":3,"classes":["Warrior","Paladin","Hunter","Rogue","Priest","Shaman","Mage","Warlock","Druid"],"faction":"Both","armor":null,"weapon":"Crossbow","tier05":false,"tier05Required":false,"uniqueGroup":null,"setKey":null,"stats":{"str":8,"agi":7,"dps":32.27},"speed":3.3,"routes":[{"type":"Quest","label":"Hero of the Stormpike or Hero of the Frostwolf · Alterac Valley","verified":true,"rank":0,"rep":0,"faction":"Both","raidDependencies":[],"evidence":"https://www.wowhead.com/forever/guide/pvp/alterac-valley-overview-guide","confidence":"guide","questVerified":true,"tier05Boss":false,"tier05QuestReward":false,"boeWorldEpic":false}],"icon":"inv_weapon_crossbow_07","tooltip":"Bloodseeker\nItem Level 63\nBinds when picked up Ranged Crossbow\n\n\n85 - 128 Damage\nSpeed 3.30\n\n\n(32.27 damage per second)\n+8 Strength\n+7 Agility\nDurability 75 / 75\n\nSell Price: 4 41 71"}
];

// Keep the independent, source-reviewed discovery supplement available in both live and offline catalogs.
export function realItemIcon(icon){
 return typeof icon==="string"&&/^[a-z0-9_]+$/i.test(icon)&&!/^inv_misc_questionmark$|^unknown(?:_|$)/i.test(icon);
}
export function retainItemIcon(item,other){
 return !realItemIcon(item.icon)&&other?.name===item.name&&realItemIcon(other.icon)?{...item,icon:other.icon.toLowerCase()}:item;
}
export function mergeCatalogReview(previous,review){
 if(!review.raidHints&&previous?.approved)return retainItemIcon(previous,review);
 const item=retainItemIcon(review,previous);
 if(!previous?.approved||!item.raidHints||item.tierOne||previous.tierOne||isAQ40Signet(item)||
    previous.name!==item.name||previous.slot!==item.slot||previous.weapon!==item.weapon||previous.armor!==item.armor)return item;
 // Raid reviews replace the item record. Preserve independently verified
 // vendor and dungeon routes for the same item from the earlier catalog.
 const additional=previous.routes.filter(route=>route.verified===true&&route.evidence&&Array.isArray(route.raidDependencies)&&
  independentVendorOrDungeon(route)&&!item.routes.some(existing=>existing.verified===true&&independentVendorOrDungeon(existing)&&
   existing.type===route.type&&existing.label===route.label&&existing.faction===route.faction&&
   existing.rank===route.rank&&existing.rep===route.rep&&existing.repFaction===route.repFaction&&
   String(existing.classNames||[])===String(route.classNames||[])&&String(existing.raceNames||[])===String(route.raceNames||[])));
 if(!additional.length)return item;
 return {...item,routes:[...item.routes,...additional],
  sourceLabels:[...new Set([...(item.sourceLabels||[]),...additional.map(route=>route.label)])],
  sourceTypes:[...new Set([...(item.sourceTypes||[]),...additional.map(route=>route.type)])],
  evidence:[...new Set([...(item.evidence||[]),...additional.map(route=>route.evidence)])]};
}
export function mergeReviewedDiscoveries(rows){
 const byId=new Map(rows.map(i=>[i.id,i]));
 for(const review of reviewedDiscoveries){
  byId.set(review.id,mergeCatalogReview(byId.get(review.id),review));
 }
 return [...byId.values()];
}

