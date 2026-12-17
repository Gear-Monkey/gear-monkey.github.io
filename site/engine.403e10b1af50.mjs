import {armorSetId,armorEffects,calibratedEffect} from "./armor-effects.403e10b1af50.mjs";
import {rogueProcDps} from "./rogue-procs.403e10b1af50.mjs";
import {generalUseItem,isAQ40Signet,raidGatedItem,randomGreenAllowed,isDarkmoonCard} from "./catalog.403e10b1af50.mjs";
import {trinketGuides} from "./guide-data.403e10b1af50.mjs";
import {trinketEffectValue,trinketEquipmentGroup} from "./trinket-effects.403e10b1af50.mjs";
import {hunterPreset} from "./hunter-talents.403e10b1af50.mjs";
import {withEnchant} from "./enchants.403e10b1af50.mjs";
import {enchantProcEstimate} from "./enchant-effects.403e10b1af50.mjs";
// Gear Monkey: spec-independent eligibility and set optimization.
export const RAIDS = Object.freeze({
  "The Barrow Deeps": "2026-12-09T23:00:00Z",
  "Hyjal Summit": "2026-12-09T23:00:00Z",
  "Onyxia's Lair": "2026-12-09T23:00:00Z"
});
export const TYPES = ["Dungeon","Quest","Crafted","Vendor","Drop","Reputation","PvP"];
export const REPS = ["No reputation grind","Neutral","Friendly","Honored","Revered","Exalted"];
export const PROFILES = {
  "paladin-ret": {
    className:"Paladin", name:"Retribution", level:60, classIcon:"classicon_paladin", specIcon:"spell_holy_auraoflight",
    races:{Human:{faction:"Alliance",hit:0,baseAgility:65,icon:"achievement_character_human_male"},Dwarf:{faction:"Alliance",hit:1,baseAgility:61,icon:"achievement_character_dwarf_male"},Undead:{faction:"Horde",hit:0,baseAgility:63,icon:"achievement_character_undead_male"}},
    armor:["Cloth","Leather","Mail","Plate"],
    slots:["Head","Neck","Shoulder","Back","Chest","Wrist","Hands","Waist","Legs","Feet","Finger","Finger","Trinket","Trinket","Main Hand","Off Hand","Relic"],
    preferTwoHand:true,twoHandWeapons:["Axe","Mace","Sword","Polearm"],weapons:[], talent:{name:"Precision",max:3,hitPerPoint:1},
    meleeHit:8,spellHit:17,expertiseBehind:6.5,expertiseFront:14,
    weights:{str:2.4,agi:1.9,int:1.5,ap:1,sp:1.9,crit:37.6,haste:36.9,dps:14,pen:.5,mp5:.003},
    hitWeight:71.4,expertiseWeight:52.9,
    // Additional spell hit has residual value, but the guide provides no reliable separate weight.
    overcapHitWeight:14.28,weaponSkillWeight:32,
    // 20% residual hit is a tunable modeling assumption, not a published guide weight.
    source:"https://www.wowhead.com/forever/guide/classes/paladin/retribution/stat-priority-pve-dps",
    // Set bonuses/procs require separate verified simulation models. Do not invent AP values.
    setBonuses:[{key:"soulforge",pieces:6,stats:{sp:23}}]
  }
};
// Protection threat ratios are from the Forever stat-priority guide; the
// survival/utility coefficients are editable modeling estimates, not published ratios.
export const TANK_PRESETS=["defensive","balanced","offensive"];
const protThreat={sp:1,hit:21,overcapHit:9,exp:15,overcapExp:7.5,crit:12,haste:7,pen:0};
const protPresets={
 defensive:{...protThreat,sta:4,def:3.2,overcapDefense:2.56,agi:1.1,block:16,parry:14,dodge:12,blockValue:.6,str:.6,int:.15,ap:.12,dps:2,mp5:.25,weaponSkill:3,spirit:0},
 balanced:{...protThreat,sta:2,def:1.5,overcapDefense:1.2,agi:.5,block:8,parry:7,dodge:6,blockValue:.3,str:.4,int:.1,ap:.15,dps:3,mp5:.2,weaponSkill:4,spirit:0},
 offensive:{...protThreat,sta:.8,def:.5,overcapDefense:.4,agi:.25,block:3,parry:2,dodge:1.8,blockValue:.12,str:.4,int:.1,ap:.2,dps:3,mp5:.15,weaponSkill:4,spirit:0}
};
PROFILES["paladin-ret"].role="dps";
// Paired WoWSims Forever v1.0.71 runs of the Holy Shock preset, normalized to 1 AP.
PROFILES["paladin-shock"]={
 ...PROFILES["paladin-ret"],name:"Shockadin",specIcon:"spell_holy_searinglight",
 talent:{name:"Divine Precision",max:2,hitPerPoint:0,spellHitPerPoint:4},
 weights:{str:2.46,agi:1.80,int:1.61,ap:1,sp:2.25,holyPower:1.88,crit:40.34,spellCrit:7.51,haste:23.83,dps:14.16,mp5:0,pen:.73,armorPen:.219},
 hitWeight:68.4,overcapHitWeight:13.4,expertiseWeight:48.64,weaponSkillWeight:28.8,weaponSpeedFactor:.30,
 source:"https://github.com/wowsims/forever/blob/v1.0.71/ui/specs/paladin/retribution/builds/holy_shock.siml"
};
PROFILES["paladin-prot"]={
 ...PROFILES["paladin-ret"],name:"Protection",role:"tank",specIcon:"spell_holy_devotionaura",
 preferTwoHand:false,twoHandWeapons:[],
 weapons:["Axe","Mace","Sword"],offhandWeapons:["Shield"],tankPresets:protPresets,
 source:"https://www.wowhead.com/forever/guide/classes/paladin/protection/stat-priority-pve-tank",
 baseDefense:300,defenseCap:440,defaultBonusDefense:20,
 // Same-level melee and level-60 Paladin baselines: https://github.com/wowsims/forever/blob/master/sim/core/base_stats.go
 baseAvoidance:{dodge:.7,parry:5,miss:5,block:5},dodgePerAgility:.0506,
 weights:{},hitWeight:21,overcapHitWeight:9,expertiseWeight:15,overcapExpWeight:7.5,weaponSkillWeight:4,
 setBonuses:[{key:"soulforge",pieces:3,stats:{mp5:8}},{key:"soulforge",pieces:6,stats:{sp:23}},
 {key:"deathbone",pieces:2,stats:{def:3}},{key:"deathbone",pieces:5,stats:{exp:2}}]
};
const furyWeapons=["Axe","Dagger","Fist Weapon","Mace","Sword"];
PROFILES["warrior-fury"]={
 className:"Warrior",name:"Fury",role:"dps",level:60,dualWield:true,twoHandOption:true,twoHandDefault:false,
 classIcon:"classicon_warrior",specIcon:"ability_warrior_innerrage",
 races:{
  Human:{faction:"Alliance",hit:0,icon:"achievement_character_human_male"},
  Dwarf:{faction:"Alliance",hit:1,icon:"achievement_character_dwarf_male"},
  "Night Elf":{faction:"Alliance",hit:0,icon:"achievement_character_nightelf_male"},
  Gnome:{faction:"Alliance",hit:0,icon:"achievement_character_gnome_male"},
  "High Order Skyborne":{faction:"Alliance",hit:0,icon:"achievement_character_bloodelf_male"},
  Orc:{faction:"Horde",hit:0,icon:"achievement_character_orc_male"},
  Undead:{faction:"Horde",hit:0,icon:"achievement_character_undead_male"},
  Tauren:{faction:"Horde",hit:0,icon:"achievement_character_tauren_male"},
  Troll:{faction:"Horde",hit:0,icon:"achievement_character_troll_male"},
  "Windshaper Skyborne":{faction:"Horde",hit:0,icon:"achievement_character_bloodelf_male"}
 },
 armor:[...PROFILES["paladin-ret"].armor],
 slots:PROFILES["paladin-ret"].slots.map(slot=>slot==="Relic"?"Ranged":slot),
 weapons:furyWeapons,offhandWeapons:furyWeapons,rangedWeapons:["Bow","Crossbow","Gun","Thrown"],
 talent:{name:"Furious Precision",max:3,hitPerPoint:0,offhandHit:[0,4,7,10]},
 meleeHit:8,dualWieldMissPenalty:19,expertiseBehind:6.5,expertiseFront:14,
 source:"https://www.wowhead.com/forever/guide/classes/warrior/fury/stat-priority-pve-dps",
 // Editable AP-equivalent weights estimated from Wowhead's ordering.
 weights:{str:2,agi:1.6,ap:1,crit:32,haste:10,dps:12.59,offhandDps:2.66},
 hitWeight:60,overcapHitWeight:12,expertiseWeight:42,weaponSkillWeight:24,
 setBonuses:[{key:"devilsaur",pieces:2,stats:{hit:2}}]
};
const warrior=PROFILES["warrior-fury"];
const warriorAgility={Human:80,Dwarf:76,"Night Elf":85,Gnome:83,"High Order Skyborne":84,Orc:77,Undead:78,Tauren:75,Troll:82,"Windshaper Skyborne":83};
const singleWeaponWarrior={
 className:"Warrior",role:"dps",level:60,classIcon:warrior.classIcon,armor:warrior.armor,
 races:Object.fromEntries(Object.entries(warrior.races).map(([race,data])=>[race,{...data,baseAgility:warriorAgility[race],dodge:race==="Night Elf"?1:0}])),
 rangedWeapons:warrior.rangedWeapons,meleeHit:8,expertiseBehind:6.5,expertiseFront:14,
 damageEstimate:"main-hand auto-attacks, before armor",setBonuses:warrior.setBonuses
};
PROFILES["warrior-arms"]={
 ...singleWeaponWarrior,name:"Arms",specIcon:"ability_warrior_savageblow",
 slots:PROFILES["paladin-ret"].slots.map(s=>s==="Relic"?"Ranged":s),
 preferTwoHand:true,weapons:[],twoHandWeapons:["Axe","Mace","Sword","Polearm","Staff"],
 talent:{name:"Two-Handed Weapon Specialization",max:5,hitPerPoint:0,damagePerPoint:.01,effect:"% two-hand damage"},
 weights:{str:2,agi:1.35,ap:1,crit:32,haste:12,dps:17},hitWeight:60,overcapHitWeight:1,dualWieldMissPenalty:warrior.dualWieldMissPenalty,expertiseWeight:48,weaponSkillWeight:24,
 source:"https://www.wowhead.com/forever/guide/classes/warrior/arms/stat-priority-pve-dps"
};
// Offensive AP equivalents follow Wowhead's Forever Protection guide. Mitigation weights are editable estimates.
const warriorThreat={hit:60,overcapHit:0,exp:115,overcapExp:46,crit:34,haste:21,str:2,ap:1,dps:14,weaponSkill:20};
PROFILES["warrior-prot"]={
 ...singleWeaponWarrior,name:"Protection",role:"tank",specIcon:"inv_shield_06",slots:warrior.slots,
 weapons:furyWeapons,offhandWeapons:["Shield"],
 talent:{name:"Shield Specialization",max:5,hitPerPoint:0,blockPerPoint:1,effect:"% shield block"},
 weights:{},hitWeight:60,expertiseWeight:115,weaponSkillWeight:20,
 baseDefense:300,defenseCap:440,defaultBonusDefense:20,
 baseAvoidance:{dodge:0,parry:5,miss:5,block:5},dodgePerAgility:.05,
 tankPresets:{
  defensive:{...warriorThreat,sta:12,def:8,overcapDefense:3,armor:.23,agi:3,parry:22,dodge:20,block:8,blockValue:2},
  balanced:{...warriorThreat,sta:6,def:4,overcapDefense:2,armor:.13,agi:2,parry:14,dodge:12,block:5,blockValue:1.8},
  offensive:{...warriorThreat,sta:2.5,def:1.2,overcapDefense:.6,armor:.04,agi:1.7,parry:5,dodge:4,block:2,blockValue:1.5}
 },
 source:"https://www.wowhead.com/forever/guide/classes/warrior/protection/stat-priority-pve-tank"
};
// Editable AP-equivalent estimates from Forever guide priorities, not simulations.
const rogueBase={
 className:"Rogue",role:"dps",level:60,dualWield:true,classIcon:"classicon_rogue",
 races:Object.fromEntries(Object.entries(PROFILES["warrior-fury"].races).filter(([race])=>race!=="Tauren")),
 armor:["Cloth","Leather"],slots:[...PROFILES["warrior-fury"].slots],
 rangedWeapons:["Bow","Crossbow","Gun","Thrown"],talent:{name:"Precision",max:3,hitPerPoint:1},
 meleeHit:8,spellHit:17,dualWieldMissPenalty:19,expertiseBehind:6.5,expertiseFront:14,
 weaponSkillCap:8,hitWeight:60,overcapHitWeight:24,expertiseWeight:50,weaponSkillWeight:35,
 weights:{str:1.1,agi:2.4,ap:1,crit:32,haste:32,dps:14,offhandDps:5},
 setBonuses:[{key:"devilsaur",pieces:2,stats:{hit:2}}]
};
PROFILES["rogue-swords"]={...rogueBase,name:"Swords",specIcon:"ability_backstab",
 weapons:["Sword","Axe","Mace","Fist Weapon"],offhandWeapons:["Sword","Axe","Mace","Fist Weapon","Dagger"],
 source:"https://www.wowhead.com/forever/guide/classes/rogue/combat/stat-priority-pve-dps"};
PROFILES["rogue-daggers"]={...rogueBase,name:"Daggers",specIcon:"ability_stealth",specIconSecondary:"ability_rogue_eviscerate",
 weapons:["Dagger"],offhandWeapons:["Dagger"],overcapHitWeight:30,
 source:"https://www.wowhead.com/forever/guide/classes/rogue/assassination/stat-priority-pve-dps"};
const shamanBase={
 className:"Shaman",classIcon:"classicon_shaman",role:"dps",level:60,
 races:Object.fromEntries(["Dwarf","Orc","Tauren","Troll","Windshaper Skyborne"].map(name=>[name,warrior.races[name]])),
 slots:PROFILES["paladin-prot"].slots,armor:["Cloth","Leather","Mail"],
 weapons:["Axe","Mace","Dagger","Fist Weapon"],twoHandWeapons:["Axe","Mace","Staff"],offhandWeapons:["Shield","Held In Off-hand"],
 talent:{name:"Tidal Focus",max:5,hitPerPoint:1},meleeHit:8,spellHit:17,weaponSkillWeight:0
};
// Editable estimates follow the Forever guides' stat priorities.
PROFILES["shaman-ele"]={...shamanBase,name:"Elemental",specIcon:"spell_nature_lightning",spellCaster:true,trinketGuide:trinketGuides["shaman-ele"],
 expertiseBehind:0,expertiseFront:0,hitWeight:15,expertiseWeight:0,
 weights:{sp:1,naturePower:.8,firePower:.2,boltDamage:.8,boltCrit:9,shockDamage:1.5,crit:12,spellCrit:12,haste:16,pen:1.1,int:.28,spirit:.08,mp5:.7},
 damageEstimate:"rank 10 Lightning Bolt, before resistance",
 source:"https://www.wowhead.com/forever/guide/classes/shaman/elemental/stat-priority-pve-dps"};
PROFILES["shaman-enh"]={...shamanBase,name:"Enhancement",twoHandOption:true,specIcon:"spell_nature_lightningshield",trinketGuide:trinketGuides["shaman-enh"],
 expertiseBehind:6.5,expertiseFront:14,hitWeight:65,expertiseWeight:50,overcapHitWeight:14,apPerInt:1,maelstromSpellHit:[0,1,3,5,7,9],
 weights:{str:2,agi:1.2,int:2.1,ap:1,sp:1.7,naturePower:1,firePower:.7,boltDamage:.4,boltCrit:3,shockDamage:5,crit:38,haste:28,dps:14,pen:1.3,spirit:.1,mp5:.25},
 damageEstimate:"main-hand auto-attacks, before armor",
 source:"https://www.wowhead.com/forever/guide/classes/shaman/enhancement/stat-priority-pve-dps"};
const hunterInt={Human:65,Dwarf:64,"Night Elf":65,"High Order Skyborne":69,Orc:62,Tauren:60,Troll:61,"Windshaper Skyborne":64};
const hunterBase={
 className:"Hunter",classIcon:"classicon_hunter",role:"dps",level:60,slots:warrior.slots,twoHandOption:true,twoHandDefault:false,
 races:Object.fromEntries(Object.entries(hunterInt).map(([name,baseInt])=>[name,{...warrior.races[name],baseAgility:warriorAgility[name]+45,baseInt}])),
 armor:["Cloth","Leather","Mail"],weapons:["Axe","Sword","Dagger","Fist Weapon"],twoHandWeapons:["Axe","Sword","Staff","Polearm"],
 offhandWeapons:["Axe","Sword","Dagger","Fist Weapon"],rangedWeapons:["Bow","Gun","Crossbow"],
 talent:{name:"Surefooted",max:0,hitPerPoint:0},meleeHit:8,expertiseBehind:0,expertiseFront:0,
 expertiseWeight:0,weaponSkillWeight:0,hitWeight:60,damageEstimate:"Auto Shot before armor; excludes pet and abilities",
 setBonuses:warrior.setBonuses
};
PROFILES["hunter-bm"]={...hunterBase,hunterSpec:"bm",name:"Beast Mastery",specIcon:"ability_hunter_beasttaming",trinketGuide:trinketGuides["hunter-bm"],
 weights:{agi:2.75,int:.4,ap:1,rap:1,crit:36,haste:23,dps:14,spirit:.1,mp5:1},
 source:"https://www.wowhead.com/forever/guide/classes/hunter/beast-mastery/stat-priority-pve-dps"};
PROFILES["hunter-mm"]={...hunterBase,hunterSpec:"mm",name:"Marksmanship",specIcon:"ability_marksmanship",trinketGuide:trinketGuides["hunter-mm"],
 weights:{agi:2.6,int:.4,ap:1,rap:1,crit:32,haste:22,dps:17,spirit:.1,mp5:1.5},
 source:"https://www.wowhead.com/forever/guide/classes/hunter/marksmanship/stat-priority-pve-dps"};
// Guide-based editable weights; the guides provide priorities rather than measured EP ratios.
PROFILES["paladin-holy"]={...PROFILES["paladin-prot"],name:"Holy",role:"healer",specIcon:"spell_holy_holybolt",
 tankPresets:undefined,baseDefense:undefined,defenseCap:undefined,defaultBonusDefense:0,
 weapons:["Axe","Mace","Sword"],offhandWeapons:["Shield","Held In Off-hand"],twoHandWeapons:PROFILES["paladin-ret"].twoHandWeapons,
 talent:{name:"Divine Precision",max:0,hitPerPoint:0},meleeHit:0,spellHit:0,hitWeight:0,overcapHitWeight:0,expertiseBehind:0,expertiseFront:0,expertiseWeight:0,overcapExpWeight:0,weaponSkillWeight:0,
 weights:{healing:1,int:.8,crit:12,spellCrit:12,spirit:.45,mp5:.45,haste:5,sta:.15},
 setBonuses:[],source:"https://www.wowhead.com/forever/guide/classes/paladin/holy/stat-priority-pve-healer"};
PROFILES["shaman-resto"]={...shamanBase,name:"Restoration",role:"healer",specIcon:"spell_nature_magicimmunity",
 talent:{name:"Mindfulness",max:0,hitPerPoint:0},meleeHit:0,spellHit:0,hitWeight:0,overcapHitWeight:0,expertiseBehind:0,expertiseFront:0,expertiseWeight:0,
 weights:{healing:1,crit:10,spellCrit:10,int:.6,mp5:.5,spirit:.35,haste:6,sta:.15},
 source:"https://www.method.gg/wow-forever/class-guides/restoration-shaman/bis-gear-and-stats"};
PROFILES["hunter-surv"]={...hunterBase,hunterSpec:"sv",meleeHunter:true,name:"Survival",specIcon:"ability_hunter_swiftstrike",
 expertiseBehind:6.5,expertiseFront:14,expertiseWeight:30,weaponSkillWeight:0,damageEstimate:"Melee auto-attacks before armor; excludes traps and pet",
 weights:{agi:2.5,int:.4,str:1.1,ap:1,rap:0,crit:36,haste:30,dps:17,spirit:.1,sta:.05},
 source:"https://www.wowhead.com/forever/guide/classes/hunter/survival/stat-priority-pve-dps"};
const druidSimSource="https://github.com/wowsims/forever/tree/v1.0.70/ui/specs/druid";
const druidBase={
 className:"Druid",classIcon:"classicon_druid",role:"dps",level:60,
 races:Object.fromEntries(["Night Elf","High Order Skyborne","Tauren","Windshaper Skyborne"].map(name=>[
  name,{...singleWeaponWarrior.races[name],baseAgility:warriorAgility[name]-20}
 ])),
 armor:["Cloth","Leather"],slots:PROFILES["paladin-ret"].slots,
 weapons:["Dagger","Fist Weapon","Mace"],twoHandWeapons:["Mace","Polearm","Staff"],offhandWeapons:["Held In Off-hand"],
 talent:{name:"Nature's Reach",max:2,hitPerPoint:2},meleeHit:8,spellHit:17,
 expertiseBehind:0,expertiseFront:0,expertiseWeight:0,weaponSkillWeight:0
};
// WoWSims rating coefficients are converted to the planner's percentage units.
PROFILES["druid-balance"]={...druidBase,name:"Balance",specIcon:"spell_nature_starfall",spellCaster:true,
 weights:{sp:1,arcanePower:.62,naturePower:.38,int:.23,spirit:.02,mp5:.08,crit:10.08,spellCrit:10.08,haste:10},
 hitWeight:11.5,idolOrder:[272430],source:druidSimSource
};
PROFILES["druid-feral-cat"]={...druidBase,name:"Feral Cat",specIcon:"ability_druid_catform",feralForm:"cat",defaultTalent:1,
 weights:{str:.598,agi:.677,int:.051,spirit:.021,ap:.245,feralAP:.245,crit:7.424,haste:2.071,dps:2.168,
  armorPen:.083,feralSkill:4.838,mp5:.072},
 hitWeight:5.751,expertiseWeight:5.498,expertiseBehind:6.5,expertiseFront:14,
 idolOrder:[220606,272427,22397,263411],source:druidSimSource
};
const bearThreat={str:.459,ap:.209,feralAP:.209,dps:2.923,crit:4.83,haste:1.492,hit:7.335,exp:21.49,
 armorPen:.073,feralSkill:6.772,overcapHit:0,weaponSkill:0};
PROFILES["druid-feral-bear"]={...druidBase,name:"Feral Bear",role:"tank",specIcon:"ability_racial_bearform",feralForm:"bear",
 talent:{name:"Natural Reaction",max:5,hitPerPoint:0,dodgePerPoint:2},
 weights:{},hitWeight:7.335,expertiseWeight:21.49,expertiseBehind:6.5,expertiseFront:14,
 baseDefense:300,defenseCap:440,baseAvoidance:{dodge:.9,miss:5},dodgePerAgility:.05,
 tankPresets:{
  defensive:{...bearThreat,sta:2.22,armor:.404,agi:.66,def:2.81,overcapDefense:1.62,dodge:5.34},
  balanced:{...bearThreat,sta:1.111,armor:.202,agi:.440,def:1.871,overcapDefense:1.08,dodge:2.67},
  offensive:{...bearThreat,sta:.56,armor:.101,agi:.33,def:.936,overcapDefense:.54,dodge:1.34}
 },
 idolOrder:[279251,23198,263411,272428],source:druidSimSource
};
// WoWSims does not simulate Restoration healing, so use published healing weights.
PROFILES["druid-resto"]={...druidBase,name:"Restoration",role:"healer",specIcon:"spell_nature_rejuvenation",
 talent:{name:"Gift of Nature",max:0,hitPerPoint:0},meleeHit:0,spellHit:0,hitWeight:0,
 weights:{healing:1,int:1.74,spirit:.99,mp5:2.35,crit:9.8,spellCrit:9.8,haste:12.8,sta:.05,armor:.005},
 idolOrder:[272429,279250,22398],source:"https://naowh.gg/forever/stat-weights#druid"
};
const priestSimSource="https://github.com/wowsims/forever/tree/v1.0.71/ui/specs/priest";
const clothCaster={
 level:60,armor:["Cloth"],slots:warrior.slots,twoHandWeapons:["Staff"],
 offhandWeapons:["Held In Off-hand"],rangedWeapons:["Wand"],
 expertiseBehind:0,expertiseFront:0,expertiseWeight:0
};
const priestBase={
 ...clothCaster,className:"Priest",classIcon:"classicon_priest",source:priestSimSource,
 races:Object.fromEntries(["Human","Dwarf","Night Elf","Gnome","Undead","Troll"].map(race=>[race,warrior.races[race]])),
 weapons:["Dagger","Mace"],talent:{name:"",max:0,hitPerPoint:0},meleeHit:0,spellHit:0,hitWeight:0
};
// The healing presets use raid-healing weights. Gear Monkey uses percentage points for crit and haste.
PROFILES["priest-disc"]={...priestBase,name:"Discipline",role:"healer",specIcon:"spell_holy_powerwordshield",
 weights:{healing:1,int:.20,spirit:.10,mp5:.19,crit:6.72,spellCrit:6.72,haste:1}
};
PROFILES["priest-holy"]={...priestBase,name:"Holy",role:"healer",specIcon:"spell_holy_guardianspirit",
 weights:{healing:1,int:.30,spirit:.25,mp5:.60,crit:3.22,spellCrit:3.22,haste:4.8}
};
PROFILES["priest-shadow"]={...priestBase,name:"Shadow",role:"dps",specIcon:"spell_shadow_shadowwordpain",
 spellCaster:true,spellSchools:["Shadow"],spellPowerDps:.55335,spellHit:17,hitWeight:12,
 talent:{name:"Shadow Focus",max:5,hitPerPoint:1,effect:"% Shadow spell hit"},
 weights:{sp:1,shadowPower:1,pen:2.49,int:.26,mp5:.01,crit:13.86,spellCrit:13.86,haste:0}
};
const warlockBase={
 ...clothCaster,className:"Warlock",classIcon:"classicon_warlock",role:"dps",spellCaster:true,spellHit:17,
 source:"https://github.com/wowsims/forever/tree/v1.0.71/ui/specs/warlock/dps",
 races:Object.fromEntries(["Human","Gnome","Orc","Undead","Troll"].map(race=>[race,warrior.races[race]])),
 weapons:["Dagger","Sword"],talent:{name:"Suppression",max:5,hitPerPoint:1}
};
PROFILES["warlock-aff"]={...warlockBase,name:"Affliction",specIcon:"spell_shadow_deathcoil",spellSchools:["Shadow"],
 spellPowerDps:.82345,hitWeight:7.50,weights:{sp:1,shadowPower:1,int:.38,spirit:.04,pen:.31,crit:10.69,spellCrit:10.69,haste:3.60,mp5:.33}
};
PROFILES["warlock-demo"]={...warlockBase,name:"Demonology",specIcon:"spell_shadow_metamorphosis",spellSchools:["Fire","Shadow"],defaultTalent:1,
 spellPowerDps:.76355,hitWeight:12.62,weights:{sp:1,firePower:.80,shadowPower:.26,int:.31,spirit:.07,pen:1.50,crit:8.61,spellCrit:8.61,haste:5.24,mp5:.26}
};
PROFILES["warlock-destro"]={...warlockBase,name:"Destruction",specIcon:"spell_shadow_rainoffire",spellSchools:["Fire","Shadow"],
 spellPowerDps:.75788,hitWeight:12.63,weights:{sp:1,firePower:.67,shadowPower:.35,int:.35,spirit:.13,pen:2.67,crit:10,spellCrit:10,haste:5.72,mp5:.28}
};
const mageBase={
 ...clothCaster,className:"Mage",classIcon:"classicon_mage",role:"dps",spellCaster:true,spellHit:17,
 source:"https://github.com/wowsims/forever/tree/v1.0.71/ui/specs/mage/dps",
 races:Object.fromEntries(["Human","Gnome","High Order Skyborne","Orc","Undead","Troll"].map(race=>[race,warrior.races[race]])),
 weapons:["Dagger","Sword"],talent:{name:"Precision",max:3,hitPerPoint:2}
};
PROFILES["mage-arcane"]={...mageBase,name:"Arcane",specIcon:"spell_arcane_blast",spellSchools:["Arcane","Fire"],
 spellPowerDps:.54870,hitWeight:16.10,weights:{sp:1,arcanePower:.89,firePower:.11,int:.97,spirit:.19,pen:2.72,crit:9.10,spellCrit:9.10,haste:9.97,mp5:.25}
};
PROFILES["mage-fire"]={...mageBase,name:"Fire",specIcon:"spell_fire_firebolt02",spellSchools:["Fire","Arcane"],
 spellPowerDps:.69454,hitWeight:17.82,weights:{sp:1,firePower:.87,arcanePower:.13,int:.37,spirit:.04,pen:2.18,crit:12.05,spellCrit:12.05,haste:1.03,mp5:.07}
};
PROFILES["mage-frost"]={...mageBase,name:"Frost",specIcon:"spell_frost_frostbolt02",spellSchools:["Frost"],
 spellPowerDps:.69741,hitWeight:14.02,weights:{sp:1,frostPower:1,int:.46,spirit:.24,pen:2.10,crit:9.67,spellCrit:9.67,haste:9.06,mp5:.50}
};
export function rogueModeProfile(p,f){
 if(p.className!=="Rogue"||p.name!=="Daggers"||p.resolvedWeights||f?.rogueMode!=="sub")return p;
 return {...p,overcapHitWeight:24,weights:{...p.weights,crit:30,haste:30},source:"https://www.wowhead.com/forever/guide/classes/rogue/subtlety/stat-priority-pve-dps"};
}
export function healingPower(stats){return Math.max(n(stats,"healing"),n(stats,"sp"));}
// WoWSims Forever v1.0.71 level-60 class baselines and racial attribute offsets.
const healerClassStats={
 Paladin:[70,75,3.5,.0167],Priest:[120,125,.8,.0168],Shaman:[87,100,2.3,.0169],Druid:[100,110,1.8,.0167]
};
const healerRaceOffsets={
 Dwarf:[-1,-1],Gnome:[3,0],Orc:[-3,3],Tauren:[-5,2],Troll:[-4,1],Undead:[-2,5],
 "High Order Skyborne":[4,-3],"Windshaper Skyborne":[-1,3]
};
export function healerMetrics(profile,settings,stats){
 const [baseIntellect,baseSpirit,baseCrit,critPerIntellect]=healerClassStats[profile.className];
 const [intellectOffset,spiritOffset]=healerRaceOffsets[settings.race]??[0,0];
 const human=settings.race==="Human";
 const intellect=Math.floor(baseIntellect+intellectOffset+n(stats,"int"));
 const spirit=Math.floor((baseSpirit+spiritOffset+n(stats,"spirit"))*(human?1.1:1));
 const crit=baseCrit+intellect*critPerIntellect+Number(human)+n(stats,"crit")+n(stats,"spellCrit");
 const spiritRegen=Math.min(spirit,50)*1.25+Math.max(spirit-50,0)*.625;
 return {crit,mp5:n(stats,"mp5"),spiritRegen,spirit};
}
// Passive power on the item, not a conversion of EP into actual combat stats.
export function itemPowerBreakdown(p,f,item){
 const s=generalUseItem(item)?.stats||{},w=effectiveStatWeights(p,f),out=[];
 const add=(label,value)=>{if(value)out.push([label,value]);};
 if(w.ap>0)add("AP",n(s,"ap"));
 if(w.rap>0)add("Ranged AP",n(s,"rap"));
 if(w.sp>0||w.healing>0&&n(s,"sp")>=n(s,"healing"))add("SP",n(s,"sp"));
 if(w.holyPower>0||w.sp>0&&p.className==="Paladin"&&!Object.hasOwn(w,"holyPower"))add("Holy SP",n(s,"holyPower"));
 if(w.naturePower>0)add("Nature SP",n(s,"naturePower"));
 if(w.arcanePower>0)add("Arcane SP",n(s,"arcanePower"));
 if(w.feralAP>0)add("Feral AP",n(s,"feralAP"));
 if(w.firePower>0)add("Fire SP",n(s,"firePower"));
 if(w.frostPower>0)add("Frost SP",n(s,"frostPower"));
 if(w.shadowPower>0)add("Shadow SP",n(s,"shadowPower"));
 return out;
}
// Compare relevant passive power totals after a legal gear swap, including
// lost equipment and set bonuses. This is not an EP-to-power conversion.
export function powerChanges(p,f,before,after){
 const old=new Map(itemPowerBreakdown(p,f,{stats:before||{}}));
 const next=new Map(itemPowerBreakdown(p,f,{stats:after||{}}));
 return [...new Set([...old.keys(),...next.keys()])].map(label=>[label,(next.get(label)||0)-(old.get(label)||0)]).filter(([,amount])=>amount!==0);
}
// Unbuffed health and armor from WoWSims Forever's level-60 base stats.
const tankBaseStats={Warrior:{health:1689,sta:110,agi:80},Paladin:{health:1381,sta:100,agi:65},Druid:{health:1483,sta:70,agi:60}};
const tankRaceOffsets={Human:[0,0],Orc:[2,-3],Dwarf:[3,-4],"Night Elf":[-1,5],Undead:[1,-2],Tauren:[2,-5],Gnome:[-1,3],Troll:[1,2],"High Order Skyborne":[-1,4],"Windshaper Skyborne":[0,3]};
export function bearArmor(p,f,stats){
 const agility=p.races[f.race].baseAgility+n(stats,"agi");
 const defense=Math.max(0,defenseTotal(p,f,stats)-p.baseDefense);
 // Dire Bear Form and rank 3 Thick Hide. The armor model treats gear armor
 // as item armor and keeps the armor from Agility outside the multiplier.
 return Math.max(0,4.6*(n(stats,"armor")+p.level*3+3*defense)+2*agility);
}
export function tankEffectiveHealth(p,f,stats,attackerLevel=63){
 const base=tankBaseStats[p.className];
 if(p.role!=="tank"||!base)return null;
 const [staOffset,agiOffset]=tankRaceOffsets[f.race]||[0,0];
 const bear=p.feralForm==="bear";
 const sta=Math.max(0,(base.sta+staOffset+n(stats,"sta"))*(bear?1.2:1));
 const health=(base.health+(bear?1560:0)+Math.min(20,sta)+15*Math.max(0,sta-20)+n(stats,"health"))*(f.race==="Tauren"?1.05:1);
 const armor=bear?bearArmor(p,f,stats):Math.max(0,n(stats,"armor")+2*(base.agi+agiOffset+n(stats,"agi")));
 const reduction=Math.min(.75,armor/(armor+400+85*attackerLevel));
 return health/(1-reduction);
}
export function hunterRangedAP(p,f,s){
 const t=f.hunterTalents,race=p.races[f.race];
 const agility=(race.baseAgility+n(s,"agi"))*(1+.03*n(t,"lightningReflexes"));
 return 110+agility*2+n(s,"ap")+n(s,"rap")+(race.baseInt+n(s,"int"))*.2*n(t,"carefulAim")+90*Number(!!t?.trueshotAura);
}
export function tankPreset(p,value){return p.tankPresets?(TANK_PRESETS.includes(value)&&Object.hasOwn(p.tankPresets,value)?value:"balanced"):null;}
// Manual equipment follows class training. Auto-fill uses the specialization's preferred setup.
const classHands={
 Paladin:{weapons:["Axe","Mace","Sword"],twoHandWeapons:PROFILES["paladin-ret"].twoHandWeapons,offhandWeapons:["Shield","Held In Off-hand"]},
 Warrior:{weapons:furyWeapons,twoHandWeapons:PROFILES["warrior-arms"].twoHandWeapons,dualWield:true,offhandWeapons:[...furyWeapons,"Shield","Held In Off-hand"],rangedWeapons:warrior.rangedWeapons},
 Rogue:{weapons:furyWeapons,dualWield:true,offhandWeapons:[...furyWeapons,"Held In Off-hand"],rangedWeapons:rogueBase.rangedWeapons},
 Hunter:{...hunterBase,dualWield:true,offhandWeapons:[...hunterBase.offhandWeapons,"Held In Off-hand"],rangedWeapons:warrior.rangedWeapons},
 Shaman:shamanBase
};
export function slotFits(item,slot,p){return fitsSetup(item,slot,classHands[p.className]||p);}
function fitsSetup(item,slot,p){
 if(!item)return false;
 if(slot==="Main Hand"&&item.slot==="Two-Hand")return p.twoHandWeapons?.includes(item.weapon)??false;
 if(slot==="Main Hand")return ["One-Hand","Main Hand"].includes(item.slot)&&p.weapons.includes(item.weapon);
 if(slot==="Off Hand")return (item.slot==="Off Hand"||(p.dualWield||p.hunterSpec)&&item.slot==="One-Hand")&&p.offhandWeapons?.includes(item.weapon);
 if(slot==="Ranged")return item.slot==="Ranged"&&p.rangedWeapons?.includes(item.weapon);
 if(slot==="Two-Hand")return item.slot===slot&&(p.twoHandWeapons||p.weapons).includes(item.weapon);
 return item.slot===slot;
}
export function gearSlot(item,p){return p.slots.find(s=>slotFits(item,s,p))||null;}
// Profiles with identical catalog eligibility share the same cached download.
const catalogProfiles=new Map(),catalogSignatures=new Map();
for(const [id,p] of Object.entries(PROFILES)){
 const hands=classHands[p.className]||p;
 const signature=JSON.stringify([p.className,p.armor,p.slots,hands.weapons,hands.twoHandWeapons,hands.offhandWeapons,
  hands.rangedWeapons,!!(hands.dualWield||hands.hunterSpec)]);
 if(!catalogSignatures.has(signature))catalogSignatures.set(signature,id);
 catalogProfiles.set(id,catalogSignatures.get(signature));
}
export function catalogProfileId(id){return catalogProfiles.get(id)??id;}
const factionIcons={Alliance:"inv_bannerpvp_02",Horde:"inv_bannerpvp_01"};
// Character choices are generated from implemented profiles rather than a second
// hard-coded list of classes or specs that may not have a scoring model.
export function characterChoices(settings,profiles=PROFILES){
 const p=profiles[settings.profile],className=p.className;
 const race=p.races[settings.race]?settings.race:Object.keys(p.races)[0];
 const faction=p.races[race].faction;
 const classes=new Map();
 for(const v of Object.values(profiles))if(!classes.has(v.className))classes.set(v.className,{value:v.className,label:v.className,icon:v.classIcon||"classicon_"+v.className.toLowerCase().replace(/\s+/g,"")});
 const spec=Object.entries(profiles).filter(([,v])=>v.className===className).map(([id,v])=>({value:id,label:v.name,icon:v.specIcon||"inv_misc_questionmark",secondaryIcon:v.specIconSecondary}));
 if(className==="Paladin")spec.sort((a,b)=>Number(a.value==="paladin-shock")-Number(b.value==="paladin-shock"));
 const races=Object.entries(p.races).map(([name,v])=>({value:name,label:name,icon:v.icon||"inv_misc_questionmark",description:v.faction}));
 const factions=[...new Set(races.map(v=>v.description))].map(v=>({value:v,label:v,icon:factionIcons[v]||"inv_misc_questionmark"}));
 return {class:{selected:className,choices:[...classes.values()]},spec:{selected:settings.profile,choices:spec},race:{selected:race,choices:races},faction:{selected:faction,choices:factions}};
}
export function selectCharacter(settings,field,value,profiles=PROFILES,lastSpec){
 const p=profiles[settings.profile];if(!p)return null;
 const oldFaction=p.races[settings.race]?.faction;
 let id=settings.profile,race=settings.race;
 if(field==="class"){
  if(value===p.className)return {profile:id,race};
  id=typeof lastSpec==="string"&&Object.hasOwn(profiles,lastSpec)&&profiles[lastSpec].className===value?lastSpec:
   Object.keys(profiles).find(k=>profiles[k].className===value);
 }else if(field==="spec"){
  if(profiles[value]?.className!==p.className)return null;
  id=value;
 }else if(field==="race"){
  if(!Object.hasOwn(p.races,value))return null;
  race=value;
 }else if(field==="faction"){
  if(oldFaction===value)return {profile:id,race};
  race=Object.keys(p.races).find(k=>p.races[k].faction===value);
  if(!race)return null;
 }else return null;
 if(!id||!Object.hasOwn(profiles,id))return null;
 const next=profiles[id];
 if(!Object.hasOwn(next.races,race))race=Object.keys(next.races).find(k=>next.races[k].faction===oldFaction)||Object.keys(next.races)[0];
 if(!race)return null;
 return {profile:id,race};
}
// Manual weights are per build and never mutate the underlying class/spec profile.
export const MAX_STAT_WEIGHT=10000;
// Imported scales can weight these already-parsed passive stats even when
// the selected profile has no built-in weight for them.
const optionalStatWeights=new Set(["armor","mp5","spirit","naturePower","arcanePower","firePower","frostPower","holyPower","shadowPower","pen","armorPen"]);
export const supportsOptionalStatWeight=key=>optionalStatWeights.has(key);
export function defaultStatWeights(p,preset){
 if(p.tankPresets)return {...p.tankPresets[tankPreset(p,preset)]};
 if(p.role==="healer")return {...p.weights};
 if(p.spellCaster)return {...p.weights,hit:p.hitWeight};
 return {...p.weights,sta:p.weights.sta??0,spirit:p.weights.spirit??0,hit:p.hitWeight,overcapHit:p.overcapHitWeight??0,exp:p.expertiseWeight,weaponSkill:p.weaponSkillWeight??0};
}
function validWeight(v){return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=MAX_STAT_WEIGHT;}
function statOverrides(p,raw,preset){
 const result={},defaults=defaultStatWeights(p,preset);
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return result;
 for(const [k,v] of Object.entries(raw)){
  if(validWeight(v)&&(Object.hasOwn(defaults,k)?v!==defaults[k]:supportsOptionalStatWeight(k)))result[k]=v;
 }
 return result;
}
export function sanitizeWeightOverrides(p,raw,preset,settings={}){
 const result=statOverrides(p,raw,preset);
 for(const [key,ability] of Object.entries(tierOneAbilityWeights(p,result,settings))){
  if(validWeight(raw?.[key])&&raw[key]!==ability.ep)result[key]=raw[key];
 }
 return result;
}
export function effectiveStatWeights(p,f){
 p=rogueModeProfile(p,f);
 return {...defaultStatWeights(p,f?.tankPreset),...statOverrides(p,f?.customWeights,f?.tankPreset)};
}
function profileWithWeights(p,f){
 if(p.resolvedWeights)return p;
 p=rogueModeProfile(p,f);
 const overrides=statOverrides(p,f?.customWeights,f?.tankPreset);
 if(!p.tankPresets&&!Object.keys(overrides).length)return p;
 if(p.role==="healer")return {...p,resolvedWeights:true,weights:effectiveStatWeights(p,f)};
 const {hit,overcapHit,exp,overcapExp,def,overcapDefense,weaponSkill,...weights}=effectiveStatWeights(p,f);
 return {...p,resolvedWeights:true,weights,hitWeight:hit,overcapHitWeight:overcapHit,expertiseWeight:exp??p.expertiseWeight,overcapExpWeight:overcapExp,defenseWeight:def,defenseAfterWeight:overcapDefense,weaponSkillWeight:weaponSkill};
}
export function savedSourceFilters(saved){
 const types=Array.isArray(saved.types)?saved.types.filter(t=>TYPES.includes(t)):[...TYPES];
 // Older builds expressed "avoid all crafted" by unchecking the Crafted source.
 const craftedMode=["include","avoidEpic","avoidAll"].includes(saved.craftedMode)?saved.craftedMode:
  types.includes("Crafted")?"include":"avoidAll";
 const includeCraftedTierItems=typeof saved.includeCraftedTierItems==="boolean"?saved.includeCraftedTierItems:
  saved.includeRaidCrafts===false?false:null;
 return {types:types.includes("Crafted")?types:[...types,"Crafted"],craftedMode,includeCraftedTierItems,avoidRareDungeonEpics:saved.avoidRareDungeonEpics===true,
  allowDarkmoonCards:saved.allowDarkmoonCards===true};
}
export function includesCraftedTierItems(f){
 // Until the user chooses, crafted Tier follows the raid switch as it did in older builds.
 return f.includeCraftedTierItems??(f.includeRaidCrafts!==false&&!!f.raidsEnabled);
}
function excludedCraftedItem(item,f){
 // Only the crafted set variant is controlled by the Tier 1 checkbox.
 // Other recipes may require the same raid materials.
 if(item.tierOneVariant==="crafted"&&!includesCraftedTierItems(f))return true;
 if(f.craftedMode!=="avoidAll"&&(f.craftedMode!=="avoidEpic"||item.quality!==4))return false;
 return item.sourceTypes?.includes("Crafted")||item.routes?.some(r=>r.type==="Crafted")||/^Crafted$/m.test(item.tooltip||"");
}
function rareDungeonEpic(item,route,routes){
 if(item.quality!==4||route.type!=="Dungeon")return false;
 // Savage Gladiator Chain requires Gorosh to appear in the Ring of Law.
 if(item.id===11726)return true;
 const tooltip=item.tooltip||"",rate=tooltip.match(/\bDrop Chance:\s*(<?)\s*(\d+(?:\.\d+)?)\s*%/i);
 if(!rate||Number(rate[2])>5)return false;
 const boss=tooltip.match(/^Dropped by:\s*(.+)$/im)?.[1]?.trim().toLowerCase();
 const dungeons=routes.filter(r=>r.type==="Dungeon");
 const named=dungeons.filter(r=>boss&&r.label?.toLowerCase().split(" \u00b7 ").includes(boss));
 if(named.length)return named.some(r=>r.label===route.label||r.label.split(" \u00b7 ")[0]===route.label);
 // With multiple possible drop sources, an unattributed rate cannot identify a route.
 return new Set(dungeons.map(r=>r.label)).size===1&&!routes.some(r=>r.type==="Drop"||r.type==="Raid");
}
export function supportsDefenseCapMode(p){return p.role==="tank";}
export function defenseCapMode(p,f){return supportsDefenseCapMode(p)&&f?.defenseCapMode===true;}
export function supportsTwoHandMode(p){return !!(p.preferTwoHand||p.twoHandOption);}
export function allowsWeaponMode(i,p,f){
 if(!supportsTwoHandMode(p))return true;
 if(f.twoHandMode)return !["Off Hand","One-Hand","Main Hand"].includes(i.slot);
 return !(p.className==="Warrior"&&p.dualWield&&i.slot==="Two-Hand");
}
export function defaults(profile=PROFILES["paladin-ret"]){
  return {profile:Object.keys(PROFILES).find(id=>PROFILES[id]===profile)||"paladin-ret",race:Object.keys(profile.races)[0],talent:profile.defaultTalent??profile.talent.max,extraHit:0,rank:8,rep:3,hitMode:"raid",tankPreset:tankPreset(profile),bonusDefense:profile.defaultBonusDefense??0,excludeBlockFromAvoidance:false,...(supportsDefenseCapMode(profile)?{defenseCapMode:false}:{}),
    raidsEnabled:false,raids:Object.keys(RAIDS),includeCraftedTierItems:null,avoidT05:false,avoidT05Bosses:false,avoidBoeWorldEpics:false,allowDarkmoonCards:false,craftedMode:"include",avoidRareDungeonEpics:false,types:[...TYPES],armor:[...profile.armor],
    front:profile.role==="tank",quality:2,requiredStat:"",weaponRawStats:false,trinketRawStats:false,customWeights:{},...(profile===PROFILES["rogue-daggers"]?{rogueMode:"ass"}:{}),...(supportsTwoHandMode(profile)?{twoHandMode:profile.twoHandDefault??true}:{}),...(profile.maelstromSpellHit?{maelstromRank:5}:{}),...(profile.hunterSpec==="mm"?{shotOrder:"arcane"}:{}),...(profile.hunterSpec?{hunterTalents:hunterPreset(profile.hunterSpec)}:{})};
}
export function resetGearFilters(settings){const p=PROFILES[settings.profile];return {...defaults(p),...(p.hunterSpec==="mm"?{shotOrder:settings.shotOrder??"arcane"}:{}),...(supportsTwoHandMode(p)?{twoHandMode:settings.twoHandMode}:{}),...(supportsDefenseCapMode(p)?{defenseCapMode:settings.defenseCapMode===true}:{}),...(settings.profile==="rogue-daggers"?{rogueMode:settings.rogueMode==="sub"?"sub":"ass"}:{}),...(settings.enchants?.length?{enchants:settings.enchants}:{}),profile:settings.profile,race:settings.race,excludeBlockFromAvoidance:settings.excludeBlockFromAvoidance===true,tankPreset:tankPreset(p,settings.tankPreset),customWeights:sanitizeWeightOverrides(rogueModeProfile(p,settings),settings.customWeights,settings.tankPreset,settings)};}
export function meleeHitTarget(p,f,mainSkill=0){
 if(p.role==="healer")return 0;
 if(p.spellCaster)return hitModeCap(f,p);
 if(f.hitMode==="world")return Math.min(5,p.meleeHit);
 if(!p.dualWield)return p.meleeHit;
 // WoWSims Forever's modeled raid table: at +5 matching skill, the defense gap is 10.
 const gap=15-mainSkill;
 return Math.max(0,5+gap*(gap>10?.2:.1));
}
export function hitCap(p,f,mainSkill=0){return Math.max(0,meleeHitTarget(p,f,mainSkill)-bonusHit(p,f));}
export function defenseGearTarget(p,f){return Math.max(0,(p.defenseCap??(supportsDefenseCapMode(p)?440:0))-(p.baseDefense??(supportsDefenseCapMode(p)?300:0))-(f.bonusDefense||0));}
export function defenseTotal(p,f,stats){return (p.baseDefense??(supportsDefenseCapMode(p)?300:0))+(f.bonusDefense||0)+n(stats,"def");}
export function expCap(p,f){return f.front?p.expertiseFront:p.expertiseBehind}
// Separate acquisition filters. Old cache/seed records may only have item-level flags.
const t05QuestName=/Falrin.s Vendetta|An Earnest Proposition|Just Compensation|Anthion.s Parting Words|Saving the Best for Last|Tier 0\.5 completion/i;
const t05BossName=/Theldren|Lord Valthalak|Mor Grayhoof|Isalien|Kormok|Jarien|Sothos|Executor Asharell|Tier 0\.5 summon/i;
const questReward=item=>item.tier05===true||/^Beads of Ogre (?:Might|Mojo)$/i.test(item.name||"");
const boeEpic=item=>item.quality===4&&/\bBinds when equipped\b/i.test(item.tooltip||"");
const worldLabel=/\bworld drops?\b|\brare elites?\b/i;
export function worldEpicExcluded(item,f,route){
 if(!f.avoidBoeWorldEpics)return false;
 // Older catalogs classified Darkmoon Cards only as quest rewards.
 if(isDarkmoonCard(item))return f.allowDarkmoonCards!==true;
 if(route)return route.boeWorldEpic??(boeEpic(item)&&route.type==="Drop"&&worldLabel.test(route.label||""));
 const types=item.sourceTypes||[],labels=item.sourceLabels||[];
 return boeEpic(item)&&types.includes("Drop")&&(labels.some(s=>worldLabel.test(s))||types.every(t=>t==="Drop"||t==="Other"));
}
function excludedAcquisitionRoute(item,r,f){
  if(f.avoidRareDungeonEpics&&rareDungeonEpic(item,r,item.routes))return true;
  const quest=r.tier05QuestReward??(questReward(item)||((r.type==="Quest"||r.type==="Vendor")&&t05QuestName.test(r.label||"")));
  const boss=r.tier05Boss??((r.type==="Dungeon"||r.type==="Drop")&&(item.tier05Required===true||t05BossName.test(r.label||"")));
  return !!(f.avoidT05&&quest||f.avoidT05Bosses&&boss||worldEpicExcluded(item,f,r));
}
function excludedAcquisitionItem(item,f){
  if(excludedCraftedItem(item,f))return true;
  if(item.routes?.length)return item.routes.every(r=>excludedAcquisitionRoute(item,r,f));
  // Research-only records never become equippable; filter clear source matches.
  const types=item.sourceTypes||[],labels=item.sourceLabels||[];
  if(f.avoidRareDungeonEpics&&types.length){
   const routes=types.map((type,j)=>({type,label:labels[j]}));
   if(routes.every(r=>rareDungeonEpic(item,r,routes)))return true;
  }
  return !!(f.avoidT05&&questReward(item)||f.avoidT05Bosses&&item.tier05Required||worldEpicExcluded(item,f));
}
function hasRequiredStat(stats,key){
 if(!key)return true;
 if(key==="weaponSkill")return Object.keys(stats||{}).some(k=>k.startsWith("skill:")&&stats[k]>0);
 return stats?.[key]>0;
}
export function eligibility(item,p,f,now=Date.now()){
  if(isAQ40Signet(item))item=raidGatedItem(item);
  if(!item||!randomGreenAllowed(item,p.className)||item.version!=="Forever"||item.approved!==true||!Number.isSafeInteger(item.id)||!item.name||!item.stats||!gearSlot(item,p)||!allowsWeaponMode(item,p,f))return false;
  if(!Array.isArray(item.classes)||!item.classes.includes(p.className))return false;
  if(item.faction!=="Both"&&item.faction!==p.races[f.race].faction)return false;
  if(item.armor&&!f.armor.includes(item.armor))return false;
  if(item.quality<f.quality||!hasRequiredStat(item.stats,f.requiredStat))return false;
  if(excludedCraftedItem(item,f)||!Array.isArray(item.routes)||!item.routes.length)return false;
  return item.routes.some(r=>{
    if(excludedAcquisitionRoute(item,r,f))return false;
    if(r.verified!==true||!r.label||!Number.isInteger(r.rank)||!Number.isInteger(r.rep)||r.rank<0||r.rank>14||r.rep<0||r.rep>5)return false;
    if(r.rank>f.rank||r.rep>f.rep)return false;
    if(r.faction!=="Both"&&r.faction!==p.races[f.race].faction)return false;
    if(r.classNames&&!r.classNames.includes(p.className))return false;
    if(r.raceNames&&!r.raceNames.includes(f.race))return false;
    if(!Array.isArray(r.raidDependencies))return false;
    const standaloneTierCraft=!f.raidsEnabled&&item.tierOneVariant==="crafted"&&r.type==="Crafted";
    if(r.type==="Raid"&&!r.raidDependencies.length)return false;
    if(r.raidDependencies.length&&!f.raidsEnabled&&!standaloneTierCraft)return false;
    if(r.raidDependencies.some(raid=>!Object.hasOwn(RAIDS,raid)||now<Date.parse(RAIDS[raid])||
      !standaloneTierCraft&&!f.raids.includes(raid)))return false;
    if(r.type!=="Raid"&&!f.types.includes(r.type))return false;
    if(r.type==="Quest"&&r.questVerified!==true)return false;
    return true;
  });
}
const n=(stats,k)=>Number(stats?.[k])||0;
export function canBlock(p){return p.offhandWeapons?.includes("Shield")??false;}
export function avoidanceBreakdown(p,f,stats,shieldEquipped=false){
 // Defense above base contributes 0.04 percentage points to each outcome.
 const defenseBonus=(defenseTotal(p,f,stats)-(p.baseDefense||0))*.04;
 const base=p.baseAvoidance||{};
 const agility=(p.races[f.race]?.baseAgility||0)+n(stats,"agi");
 const dodge=n(base,"dodge")+n(p.races[f.race],"dodge")+n(stats,"dodge")+agility*(p.dodgePerAgility||0)+defenseBonus+
  f.talent*(p.talent.dodgePerPoint||0);
 const parry=p.feralForm==="bear"?0:n(base,"parry")+n(stats,"parry")+defenseBonus;
 const miss=n(base,"miss")+defenseBonus;
 const block=canBlock(p)&&shieldEquipped?n(base,"block")+n(stats,"block")+defenseBonus+f.talent*(p.talent.blockPerPoint||0):0;
 const total=dodge+parry+miss+(f.excludeBlockFromAvoidance?0:block);
 return {total,dodge,parry,miss,block,blockValue:n(stats,"blockValue")};
}
export function bonusHit(p,f){if(p.role==="healer")return 0;return (p.hunterSpec?n(f.hunterTalents,"surefooted"):f.talent*p.talent.hitPerPoint)+p.races[f.race].hit+f.extraHit}
function furyWeaponSkill(stats,weapon){
 return weapon?Math.max(0,n(stats,"skill:"+weapon)):0;
}
export function offhandTalentHit(p,f){return p.talent.offhandHit?.[f.talent]??0;}
const isOffWeapon=type=>!!type&&type!=="Shield"&&type!=="Held In Off-hand";
export function furyHitDetails(p,f,stats,picks){
 const main=picks[p.slots.indexOf("Main Hand")],off=picks[p.slots.indexOf("Off Hand")];
 const offhandEquipped=isOffWeapon(off?.weapon);
 const mainSkill=furyWeaponSkill(stats,main?.weapon),offSkill=furyWeaponSkill(stats,offhandEquipped&&off.weapon);
 const ability=meleeHitTarget(p,f,mainSkill);
 return {mainSkill,offSkill,offhandEquipped,ability,
  mainAuto:ability+(offhandEquipped?p.dualWieldMissPenalty:0),offAuto:meleeHitTarget(p,f,offSkill)+p.dualWieldMissPenalty,
  talentHit:offhandTalentHit(p,f)};
}
export function bonusSpellHit(p,f){return (p.talent.spellHitPerPoint||0)*f.talent;}
export function spellGearCap(p,f){
 const target=p.dualWieldMissPenalty&&!f.twoHandMode?p.meleeHit+p.dualWieldMissPenalty:(p.spellHit??p.meleeHit)-(p.maelstromSpellHit?.[f.maelstromRank??5]??0)-bonusSpellHit(p,f);
 return f.hitMode==="world"?hitCap(p,f):Math.max(0,target-bonusHit(p,f));
}
export function hitValue(p,f,h,mainSkill=0,offSkill=0,hasOffhand=!!p.dualWield){
 return weightedHitValue(profileWithWeights(p,f),f,h,mainSkill,offSkill,hasOffhand);
}
function weightedHitValue(p,f,h,mainSkill,offSkill,hasOffhand){
 const gearHit=Math.max(0,h),melee=Math.min(hitCap(p,f,mainSkill),gearHit);
 if(p.dualWield){
  if(f.hitMode==="world")return melee*p.hitWeight;
  const bonus=bonusHit(p,f);
  const mainExtra=Math.max(0,Math.min(gearHit,meleeHitTarget(p,f,mainSkill)+(hasOffhand?p.dualWieldMissPenalty:0)-bonus)-melee);
  const offExtra=hasOffhand?Math.max(0,Math.min(gearHit,meleeHitTarget(p,f,offSkill)+p.dualWieldMissPenalty-bonus-offhandTalentHit(p,f))-melee):0;
  if(p.className==="Rogue"){
   const poisonExtra=Math.max(0,Math.min(gearHit,p.spellHit-bonus)-melee);
   const autoExtra=Math.max(0,mainExtra-poisonExtra)*.65+Math.max(0,offExtra-poisonExtra)*.35;
   return melee*p.hitWeight+poisonExtra*p.overcapHitWeight+autoExtra*p.overcapHitWeight*.2;
  }
  return melee*p.hitWeight+(mainExtra*.65+offExtra*.35)*p.overcapHitWeight;
 }
 // With two one-handers, Arms retains a small amount of hit value on auto-attacks.
 const extraCap=p.dualWieldMissPenalty&&!hasOffhand?hitCap(p,f,mainSkill):spellGearCap(p,f);
 return melee*p.hitWeight+Math.max(0,Math.min(extraCap,gearHit)-melee)*(p.overcapHitWeight||0);
}
export function expertiseValue(p,f,value){
 return weightedExpertiseValue(profileWithWeights(p,f),f,value);
}
function weightedExpertiseValue(p,f,value){
 const capped=Math.min(expCap(p,f),Math.max(0,value));
 const soft=p.overcapExpWeight===undefined?capped:Math.min(p.expertiseBehind,capped);
 return soft*p.expertiseWeight+(capped-soft)*(p.overcapExpWeight||0);
}
export function canBrowse(item,p,f){return !!item&&randomGreenAllowed(item,p.className)&&allowsWeaponMode(item,p,f)&&item.version==="Forever"&&item.classes?.includes(p.className)&&!!gearSlot(item,p)&&(!item.armor||f.armor.includes(item.armor))&&item.quality>=f.quality&&!excludedAcquisitionItem(item,f)&&hasRequiredStat(item.stats,f.requiredStat)&&(!item.faction||item.faction==="Both"||item.faction===p.races[f.race].faction);}


export function rankingPreferenceEnabled(items,p,f,now=Date.now()){
 return p.className==="Paladin"&&p.name==="Retribution"&&!items.some(i=>
  i.tierOneToken?.raidTBD?canPlanItem(i,p,f,now):i.routes?.some(r=>r.raidDependencies?.length&&eligibility({...i,routes:[r]},p,f,now)));
}
const WEAPON_SLOTS=["Two-Hand","One-Hand","Main Hand","Off Hand","Ranged"];
export function rawStatsOnly(i,f={}){
 return !!(f.weaponRawStats&&WEAPON_SLOTS.includes(i.slot)||f.trinketRawStats&&i.slot==="Trinket");
}
export function rankingTieRank(i,f={}){
 return rawStatsOnly(i,f)?0:(i.priorityRank||0);
}
export function guideTrinketRank(i,p,f={}){
 if(i.slot!=="Trinket"||f.trinketRawStats||!p.trinketGuide)return 0;
 return p.trinketGuide.tiers.findIndex(ids=>ids.includes(i.id))+1;
}
export function rankingPreference(i,p,enabled,f={}){
 if(i.slot==="Relic"&&p.idolOrder){
  const position=p.idolOrder.indexOf(i.id);
  return position<0?0:p.idolOrder.length-position;
 }
 const trinketRank=guideTrinketRank(i,p,f);
 // A higher guide tier takes priority over both trinket slots at lower tiers.
 if(trinketRank)return 3**(trinketRank-1);
 return enabled&&([...WEAPON_SLOTS,"Trinket","Relic"].includes(i.slot))?rankingTieRank(i,f):0;
}
// The item browser and optimizer must both respect the independent raw-stat overrides.
// AP remains the passive-stat score; contextual ranking priorities are not additional AP.
export function compareCandidates(a,b,p,f,enabled,slot,sort="score"){
 const delta=b.value-a.value;
 const byName=()=>a.i.name.localeCompare(b.i.name)||a.i.id-b.i.id;
 const priorityOrder=p.name==="Retribution"?rankingTieRank(b.i,f)-rankingTieRank(a.i,f):0;
 if(sort==="name")return byName();
 if(sort==="score"){
  if(defenseCapMode(p,f)){
   const valid=Number.isFinite(b.value)-Number.isFinite(a.value);
   if(valid)return valid;
   const capOrder=(b.defenseDelta||0)-(a.defenseDelta||0);
   if(capOrder)return capOrder;
  }
  if(p.dualWield){
   const mainHand=slot==="Main Hand"||!slot&&p.slots[a.index]==="Main Hand"&&p.slots[b.index]==="Main Hand";
   return delta||(mainHand&&!rawStatsOnly(a.i,f)&&!rawStatsOnly(b.i,f)?(b.i.speed||0)-(a.i.speed||0):0)||byName();
  }
  const specialOrder=slot==="Trinket"||enabled&&slot?rankingPreference(b.i,p,enabled,f)-rankingPreference(a.i,p,enabled,f):0;
  const idolOrder=a.i.slot==="Relic"&&b.i.slot==="Relic"?rankingPreference(b.i,p,false,f)-rankingPreference(a.i,p,false,f):0;
  const speedOrder=!p.feralForm&&WEAPON_SLOTS.includes(a.i.slot)&&gearSlot(a.i,p)===gearSlot(b.i,p)&&a.i.speed>0&&b.i.speed>0&&!rawStatsOnly(a.i,f)&&!rawStatsOnly(b.i,f)?(p.role==="tank"?a.i.speed-b.i.speed:b.i.speed-a.i.speed):0;
  return specialOrder||delta||idolOrder||priorityOrder||speedOrder||byName();
 }
 return (b.i.stats[sort]||0)-(a.i.stats[sort]||0)||delta||byName();
}
// Use distinct item IDs: two copies of a set weapon never complete its pair.
// Proc scores use the same single-target reference cadence as the Rogue weapon model.
const spiderHitsPerSecond=.8/1.6+.8/1.9+.2;
const spiderUptime=-Math.expm1(-spiderHitsPerSecond*.05*10);
const spiderDps=200*100/(5500+3731-100)*spiderUptime;
const riderProcRate=(.8/2.7+.2)*.15;
const weaponSetBonuses=[
 {name:"Dal'Rend's Arms",members:[12940,12939],stats:{ap:50},label:"+50 Attack Power"},
 {name:"Spider's Kiss",members:[13218,13183],stats:{},procDps:spiderDps,label:"100 armor reduction proc"},
 {name:"Rider of the Plaguelands",members:[284101,284100,284102],stats:{},procDps:140/(45+1/riderProcRate),label:"140 Shadow damage proc"}
];
function hasSetMembers(items,rule){
 return rule.members.every(id=>items.some(item=>item?.id===id));
}
// Forever tooltip labels are available even for classes without a scoring profile.
const tierOneAbilities={
 Mage:[
  [2098,"Counterspell","Arcane Power, Combustion and Fingers of Frost"]
 ],
 Rogue:[
  [2099,"Kidney Shot","Eviscerate and Death Mark"]
 ],
 Warlock:[
  [2100,"Banish","Life Tap"]
 ],
 Hunter:[
  [2101,"Traps","Aimed Shot, Multi-Shot and Strider Kick"]
 ],
 Warrior:[
  [2102,"Intimidating Shout","Bloodrage"],
  [2103,"Challenging Shout","Last Stand"]
 ],
 Priest:[
  [2104,"Fear Ward","Penance and Prayer of Mending"],
  [2105,"Shackle Undead","Shadow Word: Death"]
 ],
 Paladin:[
  [2106,"Hammer of Justice","Judgement"],
  [2107,"Blessing of Protection","Holy Shock"],
  [2108,"Turn Undead","Forbearance"]
 ],
 Shaman:[
  [2109,"Fire and Water totems","Riptide"],
  [2110,"Air and Earth totems","Stormstrike"],
  [2111,"Earthbind Totem","Lightning Mastery"]
 ],
 Druid:[
  [2112,"Rebirth","Swiftmend"],
  [2113,"Challenging Roar","Barkskin"],
  [2114,"Nature's Grasp","Insect Swarm"],
  [2115,"Hibernate","Shifting Power"]
 ]
};

// Remaining v1.0.63 profiles. New v1.0.64 runs are in armor-effects.mjs. See tier-one-wowsims.csv
// for signed measurements, zeroes, reference stats and uncertainty.
const tierOneSimEP={
 "hunter-surv":{tier2101p3:16.3},
 "paladin-prot":{tier2106p5:14.8},
 "rogue-sub":{tier2099p5:58.2},
 "warrior-fury_2h":{tier2102p5:10.7},
 "warrior-prot":{tier2102p5:25.1}
};
const tierProfiles=new Map(Object.entries(PROFILES).map(([id,p])=>[p.className+"/"+p.name,id]));
export function tierOneAbilityWeights(p,overrides={},settings={}){
 const profile=tierProfiles.get(p.className+"/"+p.name);
 const build=profile==="rogue-daggers"&&settings.rogueMode==="sub"?"rogue-sub":
  profile==="warrior-fury"&&settings.twoHandMode?"warrior-fury_2h":profile;
 const weights=tierOneSimEP[build]||{};
 const abilities={};
 for(const [id,three,five] of tierOneAbilities[p.className]||[]){
  for(const [pieces,name] of [[3,three],[5,five]]){
   const key="tier"+id+"p"+pieces,measured=calibratedEffect(build,id,pieces,settings);
   const stat=measured?.reference??(p.hunterSpec&&!p.meleeHunter?"rap":p.spellCaster?"sp":"ap");
   const weightsForStat=measured?.reference?defaultStatWeights(p,settings.tankPreset):p.weights;
   const weight=validWeight(overrides?.[stat])?overrides[stat]:weightsForStat?.[stat]??1;
   const value=measured?measured.equivalent*weight:weights[key]??0;
   const custom=validWeight(overrides?.[key])&&overrides[key]!==value;
   abilities[key]={name:pieces+" piece · "+name,ep:custom?overrides[key]:value,custom,dps:measured?.dps??(build==="hunter-surv"&&pieces===3?3.14:undefined)};
  }
 }
 return abilities;
}
// Permanent bonuses from Forever Tier 1 tooltips. Each specialization has
// its own set ID shared by drops and crafts. Exclude creature-specific effects.
const tierOneBonuses=new Map();
for(const [ids,two,four] of [
 [["2098","2100","2105","2111","2114"],{hit:1},{sp:14}],
 [["2099"],{hit:1},{ap:24}],
 [["2101","2102","2106","2110","2115"],{haste:1},{ap:24}],
 [["2103","2108","2113"],{def:7},{exp:1.2}],
 [["2104","2107","2109","2112"],{spirit:10},{healing:26,sp:9}]
]){
 for(const id of ids)tierOneBonuses.set(id,[{id,pieces:2,stats:two},{id,pieces:4,stats:four}]);
}
function effectsForSet(p,f,set){
 const permanent=tierOneBonuses.get(String(set));
 if(!permanent)return armorEffects(p,f,set);
 const abilities=tierOneAbilityWeights(p,f.customWeights,f);
 return [2,3,4,5].map(pieces=>{
  const passive=permanent.find(r=>r.pieces===pieces);
  if(passive)return {set,pieces,stats:passive.stats};
  const ability=abilities["tier"+set+"p"+pieces];
  return {set,pieces,stats:{},abilityEP:ability?.ep??0,custom:ability?.custom,dps:ability?.dps};
 });
}
function setRules(p,f,items,readEffects=set=>effectsForSet(p,f,set)){
 const rules=[];
 for(const set of new Set(items.map(armorSetId))){
  if(!set)continue;
  const effects=readEffects(set);
  if(effects.length)rules.push({set,pieces:effects.at(-1).pieces,effects});
 }
 // Legacy records use a key only. Never score both a key and a set ID.
 for(const rule of p.setBonuses||[])if(items.some(i=>i.setKey===rule.key&&!i.tooltipSetId))rules.push(rule);
 for(const rule of weaponSetBonuses){
  if(p.role==="healer"||rule.procDps&&(f.weaponRawStats||p.hunterSpec||p.spellPowerDps||p.className==="Shaman"))continue;
  if(hasSetMembers(items,rule))rules.push(rule);
 }
 return rules;
}
function setState(rule,items){
 if(rule.set){
  const slots=new Set();
  for(const item of items)if(armorSetId(item)===rule.set)slots.add(item.slot??item.id);
  return Math.min(rule.pieces,slots.size);
 }
 if(!rule.members)return Math.min(rule.pieces,items.filter(i=>i.setKey===rule.key&&!i.tooltipSetId).length);
 return items.reduce((mask,i)=>{
  const index=rule.members.indexOf(i.id);
  return index<0?mask:mask|(1<<index);
 },0);
}
function setProcValue(p,rule){
 if(rule.abilityEP!==undefined)return rule.abilityEP;
 if(rule.equivalent!==undefined){
  const weight=p.hunterSpec&&!p.meleeHunter?p.weights.rap:p.spellCaster?p.weights.sp:p.weights.ap;
  return rule.equivalent*weight;
 }
 return (rule.procDps||0)*14*(p.weights.ap??1);
}
function activeSetEffects(p,rules,states){
 const stats={},effects=[];
 let procValue=0,abilityEP=0;
 for(const [j,rule] of rules.entries()){
  const count=states[j];
  if(!count)continue;
  if(rule.members&&count!==(1<<rule.members.length)-1)continue;
  for(const effect of rule.effects||[rule]){
   if(count<effect.pieces)continue;
   for(const [k,v] of Object.entries(effect.stats))stats[k]=(stats[k]||0)+v;
   if(effect.abilityEP!==undefined)abilityEP+=effect.abilityEP;
   else procValue+=setProcValue(p,effect);
   if(!rule.members)effects.push(effect);
  }
 }
 return {stats,procValue,abilityEP,effects};
}
export function weaponSetChange(before,after){
 if(!after)return "";
 const messages=[];
 for(const rule of weaponSetBonuses){
  const was=hasSetMembers(before,rule),now=hasSetMembers(after,rule);
  if(was!==now)messages.push((now?"Completes ":"Breaks ")+rule.name+" ("+rule.label+")");
 }
 return messages.join(" / ");
}
// Rounded AP equivalents from on/off-proc swaps in WoWSims Forever v1.0.35.
const FURY_PROC_VALUES={
 871:{"Main Hand":60,"Off Hand":80},       // Flurry Axe
 11684:{"Main Hand":95},                  // Ironfoe
 12590:{"Main Hand":85,"Off Hand":55}     // Felstriker
};
function furyWeaponAdjustment(p,i,slot,f){
 if(p.className!=="Warrior"||!p.dualWield||i.slot==="Two-Hand"||rawStatsOnly(i,f))return 0;
 const speed=i.speed>0&&slot==="Main Hand"?100*(Math.min(2.8,Math.max(1.7,i.speed))-2.4):0;
 return (speed+(FURY_PROC_VALUES[i.id]?.[slot]||0))*(p.weights.ap??1);
}
export function base(p,i,weapon=null,slot=null,f){
 return passiveItemValue(p,generalUseItem(i),weapon,slot,f);
}
function passiveItemValue(p,i,weapon,slot,f){
 const dpsWeight=p.feralForm?(slot==="Main Hand"?p.weights.dps:0):
  p.meleeHunter?(slot==="Main Hand"?p.weights.dps:slot==="Off Hand"?p.weights.dps*.5:0):p.hunterSpec?(slot==="Ranged"?p.weights.dps:0):slot==="Ranged"?0:p.dualWield&&slot==="Off Hand"?p.weights.offhandDps:p.weights.dps;
 const hunterBonus=p.hunterSpec?n(i.stats,"int")*.2*n(f?.hunterTalents,"carefulAim")*(p.meleeHunter?p.weights.ap:p.weights.rap)+
  n(i.stats,"agi")*.03*n(f?.hunterTalents,"lightningReflexes")*p.weights.agi:0;
 // Mortal Strike uses actual weapon damage. Compare its weapon component on a six-second cadence.
 const armsWeapon=i.slot==="Two-Hand"&&p.talent?.damagePerPoint;
 const speedAdjustment=armsWeapon&&i.speed&&!rawStatsOnly(i,f)?(i.speed-3.3)/6:0;
 // Scale weapon damage for the Seal of Command rotation around the 3.6-second reference weapon.
 const shockSpeed=p.weaponSpeedFactor&&i.slot==="Two-Hand"&&i.speed>0&&!rawStatsOnly(i,f)?
  n(i.stats,"dps")*dpsWeight*p.weaponSpeedFactor*(Math.min(4.1,Math.max(2.6,i.speed))-3.6):0;
 const twoHandBonus=armsWeapon?n(i.stats,"dps")*dpsWeight*((1+speedAdjustment)*(1+(f?.talent||0)*p.talent.damagePerPoint)-1):0;
 const useSpellWeightForHoly=p.className==="Paladin"&&!Object.hasOwn(p.weights,"holyPower");
 return Object.entries(p.weights).reduce((sum,[k,w])=>sum+(k==="healing"&&p.role==="healer"?healingPower(i.stats):n(i.stats,k)+(k==="sp"&&useSpellWeightForHoly?n(i.stats,"holyPower"):0))*(k==="dps"?dpsWeight:w),0)
  +(!p.dualWield&&weapon?n(i.stats,"skill:"+weapon)*(p.weaponSkillWeight||0):0)
  +n(i.stats,"def")*(p.defenseAfterWeight||0)
  +hunterBonus+twoHandBonus+shockSpeed+furyWeaponAdjustment(p,i,slot,f)
  +rogueProcDps(p,i,slot,f)*14*(p.weights.ap??1);
}
function furySkillValue(p,mainSkill,offSkill){
 return (Math.min(p.weaponSkillCap??5,mainSkill)+Math.min(p.weaponSkillCap??5,offSkill)*.625)*p.weaponSkillWeight;
}
function cappedValue(p,f,hit,exp,def,mainSkill,offSkill,hasOffhand){
 return weightedHitValue(p,f,hit,mainSkill??0,offSkill??0,hasOffhand)+weightedExpertiseValue(p,f,exp)
  +((p.defenseWeight||0)-(p.defenseAfterWeight||0))*Math.min(defenseGearTarget(p,f),def);
}
// Attribute the difference at each breakpoint against the cap space left by
// gear and earlier effects. The display and the total use the same weights.
function effectPoints(p,f,effect,stats,mainSkill,offSkill,hasOffhand){
 const bonus=effect.stats;
 let points=base(p,{stats:bonus},null,null,f)+setProcValue(p,effect);
 if(bonus.hit||bonus.exp||bonus.def){
  const value=(hit,exp,def)=>cappedValue(p,f,hit,exp,def,mainSkill,offSkill,hasOffhand);
  const hit=n(stats,"hit"),exp=n(stats,"exp"),def=n(stats,"def");
  points+=value(hit+n(bonus,"hit"),exp+n(bonus,"exp"),def+n(bonus,"def"))-value(hit,exp,def);
 }
 return points;
}
export function previewSetEffects(p,f,items,item,baseline){
 p=profileWithWeights(p,f);
 const rated=baseline??score(p,f,items),stats={...rated.stats};
 const fury=p.dualWield?furyHitDetails(p,f,stats,items):null;
 const hasOffhand=fury?.offhandEquipped??isOffWeapon(items[p.slots.indexOf("Off Hand")]?.weapon);
 const set=armorSetId(item),active=rated.effects.filter(e=>e.set===set);
 return effectsForSet(p,f,set).map((effect,index)=>{
  if(active[index])return active[index];
  const points=effectPoints(p,f,effect,stats,fury?.mainSkill,fury?.offSkill,hasOffhand);
  for(const [key,v] of Object.entries(effect.stats))stats[key]=n(stats,key)+v;
  return {...effect,points};
 });
}
export function score(p,f,items){
 return scoreEquipment(profileWithWeights(p,f),f,items.map(generalUseItem));
}
export function rankEnchantOptions(p,f,items,index,options){
 const profile=profileWithWeights(p,f);
 const gear=items.map(generalUseItem);
 const enchants=[...(f.enchants??[])];
 const context={...f,enchants};
 enchants[index]=null;
 const baseline=scoreEquipment(profile,context,gear);
 const spirit=profile.role==="healer"?healerMetrics(profile,f,baseline.stats).spirit:0;
 return options.map(enchant=>{
  enchants[index]=enchant.effectId;
  const staticEP=scoreEquipment(profile,context,gear).score-baseline.score;
  const effect=enchantProcEstimate(enchant,gear[index],p.slots[index],profile,f,spirit);
  return {enchant,ep:staticEP+effect.points,staticEP,effect};
 }).sort((a,b)=>b.ep-a.ep||a.enchant.name.localeCompare(b.enchant.name)||a.enchant.description.localeCompare(b.enchant.description));
}
function scoreEquipment(p,f,items,itemValue=(item,weapon,slot)=>passiveItemValue(p,item,weapon,slot,f),readEffects){
 if(f.enchants?.length)items=items.map((item,index)=>withEnchant(item,p,f.enchants[index]));
 const equipped=items.filter(Boolean),weapon=equipped.find(i=>["Two-Hand","Main Hand","One-Hand"].includes(i.slot))?.weapon||null,s={};
 for(const i of equipped)for(const [k,v] of Object.entries(i.stats))s[k]=(s[k]||0)+v;
 const rules=setRules(p,f,equipped,readEffects);
 const {stats:bonus,procValue,abilityEP,effects}=activeSetEffects(p,rules,rules.map(rule=>setState(rule,equipped)));
 // Spell power also heals. Resolve overlaps per item before adding the set effect.
 const healing=p.role==="healer"?equipped.reduce((sum,i)=>sum+healingPower(i.stats),healingPower(bonus)):0;
 for(const [k,v] of Object.entries(bonus))s[k]=(s[k]||0)+v;
 const fury=p.dualWield?furyHitDetails(p,f,s,items):null;
 const passive=items.reduce((sum,i,index)=>sum+(i?itemValue(i,weapon,p.slots[index]):0),0)+passiveItemValue(p,{stats:bonus},weapon,null,f);
 const skills=fury?furySkillValue(p,fury.mainSkill,fury.offSkill):0;
 const hasOffhand=fury?.offhandEquipped??(!!weapon&&isOffWeapon(items[p.slots.indexOf("Off Hand")]?.weapon));
 const caps=cappedValue(p,f,n(s,"hit"),n(s,"exp"),n(s,"def"),fury?.mainSkill,fury?.offSkill,hasOffhand);
 const remaining={...s};
 for(let j=effects.length-1;j>=0;j--){
  const effect=effects[j];
  for(const [k,v] of Object.entries(effect.stats))remaining[k]-=v;
  effects[j]={...effect,points:effectPoints(p,f,effect,remaining,fury?.mainSkill,fury?.offSkill,hasOffhand)};
 }
 // Passive stats already contribute through passive and caps above.
 // The per-effect points are a breakdown for display only.
 const trinketEP=trinketEffectValue(equipped.filter(item=>item.slot==="Trinket"),p,f);
 return {stats:s,healing,abilityEP,effects,trinketEP,score:passive+procValue+abilityEP+skills+caps+trinketEP};
}
// Compress same-slot options by capped hit/expertise and cross-slot uniqueness before
// dynamic programming. For the same state only the best additive score can win.
// Repeatable non-unique drops can occupy both matching slots. A quest-only
// reward is treated as one copy unless a separate repeatable route is known.
// Acquisition filters constrain new gear, not already-owned locked equipment.
function ownedFilters(p,f){
 return {...f,rank:14,rep:5,raidsEnabled:true,raids:Object.keys(RAIDS),includeCraftedTierItems:true,avoidT05:false,avoidT05Bosses:false,avoidBoeWorldEpics:false,craftedMode:"include",avoidRareDungeonEpics:false,types:[...TYPES],armor:[...p.armor],quality:1,requiredStat:""};
}
// Manual picks and Autofill can use known glove and leg token rewards
// with any open raid selected, without claiming a verified drop location.
export function canPlanItem(item,p,f,now=Date.now()){
 if(!item?.tierOneToken?.raidTBD)return eligibility(item,p,f,now);
 return item.tierOne&&item.tierOneVariant==="dropped"&&["Hands","Legs"].includes(item.slot)&&
  item.approved===false&&item.routes?.length===0&&
  item.sourceVerification?.status!=="unavailable"&&f.raidsEnabled&&
  f.raids.some(raid=>Object.hasOwn(RAIDS,raid)&&now>=Date.parse(RAIDS[raid]))&&canBrowse(item,p,f);
}
export function lockedItemAllowed(item,p,f,now=Date.now()){
 return canPlanItem(item,p,ownedFilters(p,f),now);
}
export function equipmentGroup(item,p,f,now=Date.now()){
 if(!item)return null;
 if(item.uniqueGroup)return item.uniqueGroup;
 const unique=item.slot==="Trinket"?trinketEquipmentGroup(item):null;
 if(unique)return unique;
 if(/\bUnique(?:-Equipped)?\b(?=\s|:|$)/i.test((item.tooltip||"").split("\n").slice(1).join("\n")))return String(item.id);
 const routes=item.routes||[];
 if(routes.length&&!routes.some(r=>r.type!=="Quest"&&lockedItemAllowed({...item,routes:[r]},p,f,now)))return String(item.id);
 return null;
}
export function normalizeEquipped(items,p,f,now=Date.now(),lockedIndices=[],keepOwned=false){
 const locks=new Set(lockedIndices);
 return normalizeEquipment(items,p,equipmentOrder(p,locks),(i,j)=>keepOwned||locks.has(j)?
  lockedItemAllowed(i,p,f,now):canPlanItem(i,p,f,now),i=>equipmentGroup(i,p,f,now));
}
function equipmentOrder(p,locks){
 return p.slots.map((_,j)=>j).sort((a,b)=>Number(locks.has(b))-Number(locks.has(a)));
}
function normalizeEquipment(items,p,indices,allowed,groupOf){
 const groups=new Set(),result=p.slots.map(()=>null);
 for(const j of indices){
  const i=items[j];
  if(!i||!slotFits(i,p.slots[j],p)||!allowed(i,j))continue;
  if(handConflict(i,p.slots[j],p,result)>=0)continue;
  const g=groupOf(i);
  if(g&&groups.has(g))continue;
  if(g)groups.add(g);
  result[j]=i;
 }
 return result;
}
function handConflict(item,slot,p,items){
 if(!classHands[p.className]?.twoHandWeapons&&!p.twoHandWeapons)return -1;
 const main=p.slots.indexOf("Main Hand"),off=p.slots.indexOf("Off Hand");
 if(slot==="Off Hand"&&items[main]?.slot==="Two-Hand")return main;
 return item.slot==="Two-Hand"&&items[off]?off:-1;
}
// Toggle the exact equipment position, not just its slot type (rings/trinkets have two).
export function toggleSlotSelection(p,activeIndex,index){
 if(!Number.isInteger(index)||index<0||index>=p.slots.length||activeIndex===index)return {slot:"",activeIndex:null};
 return {slot:p.slots[index],activeIndex:index};
}
export function planEquip(item,p,f,items,activeIndex=null,now=Date.now(),lockedIndices=[],baseline=null){
 return createEquipPlanner(p,f,items,activeIndex,now,lockedIndices,baseline)(item);
}
// Share equipment validation and scoring across candidates for the same build.
export function createEquipPlanner(p,f,items,activeIndex=null,now=Date.now(),lockedIndices=[],baseline=null){
 const locks=new Set(lockedIndices),current=p.slots.map((_,j)=>items[j]||null);
 const order=equipmentOrder(p,locks),owned=ownedFilters(p,f),weighted=profileWithWeights(p,f);
 const groupCache=new WeakMap(),allowedCache=new WeakMap(),normalized=new WeakMap(),passive=new WeakMap(),effects=new Map();
 const groupOf=i=>{
  if(!groupCache.has(i))groupCache.set(i,equipmentGroup(i,p,f,now));
  return groupCache.get(i);
 };
 const allowed=i=>{
  if(!allowedCache.has(i))allowedCache.set(i,canPlanItem(i,p,owned,now));
  return allowedCache.get(i);
 };
 const normalizedItem=i=>{
  if(!i)return i;
  if(!normalized.has(i))normalized.set(i,generalUseItem(i));
  return normalized.get(i);
 };
 const itemValue=(i,weapon,slot)=>{
  if(!passive.has(i))passive.set(i,new Map());
  const values=passive.get(i),key=slot+"|"+weapon;
  if(!values.has(key))values.set(key,passiveItemValue(weighted,i,weapon,slot,f));
  return values.get(key);
 };
 const readEffects=set=>{
  if(!effects.has(set))effects.set(set,effectsForSet(weighted,f,set));
  return effects.get(set);
 };
 const rate=items=>scoreEquipment(weighted,f,items.map(normalizedItem),itemValue,readEffects);
 const prioritizeDefense=defenseCapMode(p,f),targetDefense=defenseGearTarget(p,f);
 let before=baseline;
 return function planCandidate(item){
  const fail=(reason,status="blocked")=>({value:-Infinity,index:-1,picks:null,status,reason});
  if(!canPlanItem(item,p,f,now))return fail(item?.approved?"Does not meet the current acquisition or character filters.":"Acquisition requirements are unverified.","unavailable");
  const indices=p.slots.map((slot,j)=>slotFits(item,slot,p)?j:-1).filter(j=>j>=0);
  if(!indices.length)return fail("No compatible equipment slot.");
  const group=groupOf(item),copies=current.filter(i=>i?.id===item.id).length;
  const explicit=Number.isInteger(activeIndex)&&indices.includes(activeIndex);
  if(!explicit&&group&&copies)return {...fail("Already equipped.","equipped"),value:0};
  if(explicit&&current[activeIndex]?.id===item.id||!explicit&&indices.every(j=>current[j]?.id===item.id))return {...fail("Already equipped in this slot.","equipped"),value:0};
  let best=null,blockedReason="";
  before??=rate(current);
  for(const j of explicit?[activeIndex]:indices){
   if(current[j]?.id===item.id)continue;
   if(locks.has(j)){blockedReason="This slot is locked. Unlock it to replace its item.";continue;}
   const conflicts=group?current.map((i,k)=>k!==j&&i&&groupOf(i)===group?k:-1).filter(k=>k>=0):[];
   if(conflicts.some(k=>locks.has(k))){
    blockedReason="Unique-equipped conflict with a locked item. Unlock the conflicting slot first.";continue;
   }
   if(conflicts.some(k=>p.slots[k]!==p.slots[j]&&!(current[k]?.id===item.id&&slotFits(item,p.slots[k],p)))){
    blockedReason="Unique-equipped conflict with "+conflicts.map(k=>current[k].name).join(", ")+". Remove the conflicting item first.";
    continue;
   }
   if(conflicts.length>1){blockedReason="Remove the conflicting duplicate items first.";continue;}
   const next=current.slice(),old=next[j],other=conflicts[0];
   if(other!==undefined&&old&&!slotFits(old,p.slots[other],p)){blockedReason="Remove the current weapon before moving this item between hands.";continue;}
   if(other!==undefined)next[other]=old||null;
   const occupied=handConflict(item,p.slots[j],p,next);
   if(occupied>=0){
    if(locks.has(occupied)){blockedReason="The other hand is locked.";continue;}
    next[occupied]=null;
   }
   next[j]=item;
   const valid=normalizeEquipment(next,p,order,allowed,groupOf);
   if(valid.some((i,k)=>i!==next[k])){blockedReason="The resulting set would violate an equipment restriction.";continue;}
   const after=rate(next),value=after.score-before.score;
   const defenseDelta=prioritizeDefense?Math.min(targetDefense,n(after.stats,"def"))-Math.min(targetDefense,n(before.stats,"def")):0;
   const status=other!==undefined?(current[other].id===item.id?"move":"replace"):copies&&!group?"duplicate":"equip";
   const reason=other!==undefined?(status==="move"?"Move "+item.name+" to the selected slot.":"Replace conflicting "+current[other].name+".")+(old?" Swap the current slot item to the other slot.":""):(status==="duplicate"?"Equip another copy of this non-unique item.":"Equip in "+item.slot+".");
   if(!best||defenseDelta>best.defenseDelta||defenseDelta===best.defenseDelta&&value>best.value)best={value,defenseDelta,index:j,picks:next,status,reason,effects:after.effects,
    trinketDelta:after.trinketEP-before.trinketEP};
  }
  return best||fail(blockedReason||"No compatible slot is available.");
 };
}
export function hitModeCap(f,p=PROFILES[f.profile]){if(p?.role==="healer")return 0;return f.hitMode==="world"?5:p?.spellCaster?p.spellHit:8;}
export function optimize(items,p,f,now=Date.now(),fixedItems=[],excludedIds=[]){
 items=items.map(generalUseItem);fixedItems=fixedItems.map(generalUseItem);
 p=profileWithWeights(p,f);
 const fixed=p.slots.map((_,j)=>fixedItems[j]||null),lockedIndices=fixed.flatMap((i,j)=>i?[j]:[]);
 const normalized=normalizeEquipped(fixed,p,f,now,lockedIndices);
 if(fixed.some((i,j)=>i!==normalized[j]))throw Error("A locked item no longer meets equipment restrictions.");
 const groupsById=new Map();
 const groupOf=i=>{
  if(!groupsById.has(i.id))groupsById.set(i.id,equipmentGroup(i,p,f,now));
  return groupsById.get(i.id);
 };
 const lockedGroups=new Set(fixed.filter(Boolean).map(groupOf).filter(Boolean));
 const excluded=new Set(excludedIds);
 const pool=items.filter(i=>!excluded.has(i?.id)&&canPlanItem(i,p,f,now)&&!lockedGroups.has(groupOf(i)));
 const H=Math.round((p.overcapHitWeight?spellGearCap(p,f):hitCap(p,f))*100);
 const prioritizeDefense=defenseCapMode(p,f);
 const E=Math.round(expCap(p,f)*100),D=p.defenseWeight!==undefined||prioritizeDefense?defenseGearTarget(p,f):0;
 // Resolve the six Tier 1 slots together, before unrelated choices can
 // displace a set path from the bounded search. Restore UI order below.
 const tierSlots=new Set(["Head","Shoulder","Chest","Hands","Legs","Feet"]);
 const allSlots=[...new Set(p.slots)].sort((a,b)=>Number(tierSlots.has(b))-Number(tierSlots.has(a)));
 const groupSlots=new Map(),allItems=[...pool,...fixed.filter(Boolean)];

 const indicesBySlot=new Map(allSlots.map(slot=>[slot,p.slots.flatMap((s,j)=>s===slot?[j]:[])]));
 const orderedIndices=allSlots.flatMap(slot=>indicesBySlot.get(slot));
 for(const i of allItems){
  const g=groupOf(i);if(!g)continue;
  if(!groupSlots.has(g))groupSlots.set(g,new Set());
  for(const slot of allSlots)if(slotFits(i,slot,p))groupSlots.get(g).add(slot);
 }
 const cross=i=>{const g=groupOf(i);return g&&groupSlots.get(g)?.size>1?g:null;};
 const mainSlot=p.slots.includes("Two-Hand")?"Two-Hand":"Main Hand";
 const offSlot="Off Hand";
 const offLocked=fixed[p.slots.indexOf(offSlot)];
 const mainLocked=fixed[p.slots.indexOf(mainSlot)];
 const accepts=(i,slot)=>{
  if(slot===offSlot&&mainLocked?.slot==="Two-Hand")return false;
  if(slot===offSlot&&p.preferTwoHand&&mainLocked)return slotFits(i,slot,p);
  if(slot===mainSlot&&offLocked){
   if(i.slot==="Two-Hand")return false;
   if(p.preferTwoHand)return slotFits(i,slot,p);
  }
  if(supportsTwoHandMode(p)&&(f.twoHandMode||p.twoHandDefault!==false))return allowsWeaponMode(i,p,f)&&slotFits(i,slot,p);
  return fitsSetup(i,slot,p);
 };
 const weaponTypesFor=slot=>{
  const locked=fixed[p.slots.indexOf(slot)];
  return locked?[locked.weapon]:[...new Set(pool.filter(i=>accepts(i,slot)).map(i=>i.weapon))];
 };
 const trackOffhand=p.dualWield||p.dualWieldMissPenalty&&!f.twoHandMode;
 const mainWeapons=p.twoHandWeapons&&!p.weaponSkillWeight&&!trackOffhand?[null]:weaponTypesFor(mainSlot);
 const offWeapons=trackOffhand?weaponTypesFor(offSlot):[];
 if(trackOffhand&&!offLocked)offWeapons.push(null);
 const weaponPairs=(mainWeapons.length?mainWeapons:[null]).flatMap(weapon=>
  (offWeapons.length?offWeapons:[null]).map(offWeapon=>[weapon,offWeapon])
 );
 const guideEnabled=rankingPreferenceEnabled(allItems,p,f,now);
 const bonuses=setRules(p,f,allItems).filter(rule=>{
  if(!rule.effects)return true;
  const available=setState(rule,allItems);
  return rule.effects.some(e=>e.pieces<=available&&(e.abilityEP||e.equivalent||passiveItemValue(p,{stats:e.stats},null,null,f)||e.stats.hit||e.stats.exp||e.stats.def));
 });
 const stateLimit=pool.length>80?(p.dualWield?320:p.role==="tank"||p.twoHandWeapons?640:bonuses.length?1200:Infinity):Infinity;

 let bounded=false;
 // Award only newly completed effects as a slot is filled. Merge their
 // capped stats into the same state as gear, including during pruning.
 const awards=bonuses.map(rule=>{
  const effects=rule.effects||[rule];
  return effects.map(effect=>({
   threshold:rule.members?(1<<rule.members.length)-1:effect.pieces,
   value:passiveItemValue(p,{stats:effect.stats},null,null,f)+setProcValue(p,effect),
   hit:Math.round(n(effect.stats,"hit")*100),exp:Math.round(n(effect.stats,"exp")*100),def:n(effect.stats,"def")
  }));
 });
 // Once the last eligible slot has passed, all points are already in the
 // score. A finished or unreachable set no longer needs a separate state.
 const armorSlots=new Map();
 for(const item of allItems){
  const set=armorSetId(item);
  if(!set)continue;
  if(!armorSlots.has(set))armorSlots.set(set,new Set());
  armorSlots.get(set).add(allSlots.indexOf(item.slot));
 }
 const remainingSlots=allSlots.map((_,index)=>bonuses.map(rule=>
  rule.effects?[...(armorSlots.get(rule.set)||[])].filter(slot=>slot>index).length:Infinity));
 const stateValue=(st,hasOffhand)=>st.b+(p.dualWield?furySkillValue(p,st.m,st.o):0)
  +cappedValue(p,f,st.h/100,st.e/100,st.d,st.m,st.o,hasOffhand);
 function trimStates(next,hasOffhand){
  if(next.size<=stateLimit)return next;
  bounded=true;
  const ranked=[...next].map(([k,st])=>({k,st,value:stateValue(st,hasOffhand)})).sort((a,b)=>(prioritizeDefense?b.st.d-a.st.d:0)||(p.trinketGuide?b.st.guide-a.st.guide:0)||b.value-a.value||b.st.filled-a.st.filled);
  const keep=new Map(),buckets=new Set();
  const add=x=>keep.set(x.k,x.st);
  // Preserve the best path at every reachable piece count even when an
  // unfinished set gives up raw stats on the way to the next breakpoint.
  const counts=bonuses.map(()=>new Map());
  for(const x of ranked)for(let j=0;j<bonuses.length;j++){
   const count=x.st.sets[j];
   if(!count||bonuses[j].members)continue;
   // Later slots may cap hit and expertise on their own. Keep both the
   // current leader and the strongest raw stats for each piece count.
   const raw=counts[j].get(count);
   if(!raw)add(x);
   if(!raw||prefer(x.st,raw.st))counts[j].set(count,x);
  }
  for(const group of counts)for(const x of group.values())add(x);
  for(const x of ranked.slice(0,Math.floor(stateLimit*.45)))add(x);
  const rawRanked=[...ranked].sort((a,b)=>b.st.guide-a.st.guide||b.st.b-a.st.b);
  for(const x of rawRanked.slice(0,Math.floor(stateLimit*.15)))add(x);
  // Reserve diverse hit, expertise, defense and set progress for later slots.
  for(const x of ranked){
   const st=x.st,bucket=[Math.floor(st.h/50),Math.floor(st.e/150),Math.floor(st.d/20),st.m,st.o,st.sets.join("|")].join(",");
   if(!buckets.has(bucket)){buckets.add(bucket);add(x);}
   if(keep.size>=stateLimit)break;
  }
  for(const x of ranked){if(keep.size>=stateLimit)break;add(x);}
  return keep;
 }
 const prefer=(a,b)=>!b||a.guide>b.guide||a.guide===b.guide&&(a.b>b.b+1e-8||Math.abs(a.b-b.b)<1e-8&&(a.filled>b.filled||a.filled===b.filled&&a.priority>b.priority));
 let overall=null;
 const optionsBySlot=new Map(allSlots.map(slot=>[slot,pool.filter(item=>accepts(item,slot))]));
 const skillSlots=new Set((p.dualWield||p.weaponSkillWeight?allSlots:[]).filter(slot=>
  [...optionsBySlot.get(slot),...indicesBySlot.get(slot).map(j=>fixed[j]).filter(Boolean)].some(i=>Object.keys(i.stats).some(k=>k.startsWith("skill:")))));
 const optionCache=new Map();
 function slotOptions(slot,weapon,offWeapon){
  const skill=skillSlots.has(slot);
  const key=slot+"|"+(slot===mainSlot||skill?weapon:"")+"|"+(trackOffhand&&slot===offSlot||skill&&p.dualWield?offWeapon:"");
  if(optionCache.has(key))return optionCache.get(key);
  const indices=indicesBySlot.get(slot),enchantIds=indices.map(j=>f.enchants?.[j]);
  const fixedGroup=indices.map(j=>fixed[j]),count=fixedGroup.filter(i=>!i).length,
   list=optionsBySlot.get(slot).filter(i=>(slot!==mainSlot||!weapon||i.weapon===weapon)&&(!trackOffhand||slot!==offSlot||i.weapon===offWeapon));
  if(weapon&&slot===mainSlot&&fixedGroup.some(i=>i&&i.weapon!==weapon))return null;
  const differentEnchants=indices.length===2&&enchantIds[0]!==enchantIds[1];
  const rate=(item,id)=>{
   const rated=withEnchant(item,p,id),stats=rated.stats;
   return {
    h:Math.round(n(stats,"hit")*100),e:Math.round(n(stats,"exp")*100),d:n(stats,"def"),
    m:p.dualWield?furyWeaponSkill(stats,weapon):0,o:p.dualWield?furyWeaponSkill(stats,offWeapon):0,
    b:passiveItemValue(p,rated,weapon,slot,f)
   };
  };
  const byItem=new Map();
  for(const i of [...list,...fixedGroup.filter(Boolean)]){
   byItem.set(i,{
    ...rate(i,enchantIds[0]),second:differentEnchants?rate(i,enchantIds[1]):null,group:groupOf(i),cross:cross(i),
    priority:p.name==="Retribution"?rankingTieRank(i,f):p.dualWield&&slot===mainSlot&&!rawStatsOnly(i,f)?i.speed||0:0,
    guide:rankingPreference(i,p,guideEnabled,f)
   });
  }
  const opts=new Map();
  function add(open){
   let k=0;const group=fixedGroup.map(i=>i||open[k++]||null);
   const chosen=group.filter(Boolean),allGroups=[],groups=[];
   let h=0,e=0,d=0,m=0,o=0,b=0,priority=0,guide=0;
   for(const [index,i] of group.entries()){
    if(!i)continue;
    const v=byItem.get(i);
    if(v.group&&allGroups.includes(v.group))return;
    if(v.group)allGroups.push(v.group);
    if(v.cross)groups.push(v.cross);
    const points=index===1&&v.second?v.second:v;
    h+=points.h;e+=points.e;d+=points.d;m+=points.m;o+=points.o;b+=points.b;priority+=v.priority;guide+=v.guide;
   }
   if(slot==="Trinket")b+=trinketEffectValue(chosen,p,f);
   groups.sort();
   if((classHands[p.className]?.twoHandWeapons||p.twoHandWeapons)&&chosen.length&&(slot===offSlot||chosen.some(i=>i.slot==="Two-Hand")))groups.push("reserved:offhand");
   h=Math.min(H,h);e=Math.min(E,e);d=Math.min(D,d);
   const filled=chosen.length,sets=bonuses.map(set=>setState(set,chosen));
   const key=[h,e,d,m,o,groups.join("|"),sets.join("|")].join(","),old=opts.get(key),op={h,e,d,m,o,b,filled,priority,groups,picks:group,sets,guide};
   if(prefer(op,old)){
    op.changedSets=sets.flatMap((value,j)=>value?[j]:[]);
    opts.set(key,op);
   }
  }
  const requireWeapon=slot===mainSlot&&weapon||trackOffhand&&slot===offSlot&&offWeapon;
  if(count===0||!requireWeapon)add(Array(count).fill(null));
  const swap=count===2&&differentEnchants;
  if(count>0)for(let a=0;a<list.length;a++){
   add([list[a],...Array(count-1).fill(null)]);
   if(swap)add([null,list[a]]);
   if(count===2)for(let b=a;b<list.length;b++)if(!groupOf(list[a])||groupOf(list[a])!==groupOf(list[b])){
    add([list[a],list[b]]);
    if(swap&&a!==b)add([list[b],list[a]]);
   }
  }
  optionCache.set(key,opts);
  return opts;
 }
 for(const [weapon,offWeapon] of weaponPairs){
  const hasOffhand=(p.dualWield||!!weapon)&&isOffWeapon(offWeapon);
  let states=new Map([["start",{h:0,e:0,d:0,m:0,o:0,b:0,groups:[],parent:null,picks:[],filled:0,priority:0,guide:0,sets:bonuses.map(()=>0)}]]);
  for(const [slotIndex,slot] of allSlots.entries()){
   const remaining=remainingSlots[slotIndex];
   const opts=slotOptions(slot,weapon,offWeapon);
   if(!opts){states.clear();break;}
   const next=new Map();
   for(const st of states.values())for(const op of opts.values()){
    if(op.groups.some(g=>st.groups.includes(g)))continue;
    let h=Math.min(H,st.h+op.h),e=Math.min(E,st.e+op.e),d=Math.min(D,st.d+op.d),b=st.b+op.b;
    const filled=st.filled+op.filled,priority=st.priority+op.priority;
    const m=st.m+op.m,o=st.o+op.o;
    const sets=st.sets.slice();
    for(const j of op.changedSets){
     const previous=sets[j],rule=bonuses[j];
     sets[j]=rule.members?previous|op.sets[j]:Math.min(rule.pieces,previous+op.sets[j]);
     for(const award of awards[j]){
      if(previous>=award.threshold||sets[j]<award.threshold)continue;
      b+=award.value;
      h=Math.min(H,h+award.hit);
      e=Math.min(E,e+award.exp);
      d=Math.min(D,d+award.def);
     }
    }
    for(let j=0;j<sets.length;j++){
     const count=sets[j];
     if(count&&remaining[j]<awards[j][0].threshold&&!awards[j].some(a=>a.threshold>count&&a.threshold<=count+remaining[j]))sets[j]=0;
    }
    const groups=op.groups.length?[...st.groups,...op.groups].sort():st.groups,guide=st.guide+op.guide;
    const k=[h,e,d,m,o,groups.join("|"),sets.join("|")].join(","),old=next.get(k);
    const candidate={h,e,d,m,o,b,filled,priority,groups,sets,guide};
    if(prefer(candidate,old)){
     candidate.parent=st;
     candidate.picks=op.picks;
     next.set(k,candidate);
    }
   }
   states=trimStates(next,hasOffhand);
  }
  for(const st of states.values()){
   const value=stateValue(st,hasOffhand),cappedDefense=st.d;
   const defenseOrder=prioritizeDefense&&overall?cappedDefense-overall.cappedDefense:0;
   if(defenseOrder>0||defenseOrder===0&&prefer({...st,b:value},overall&&{...overall,b:overall.score})){
    const picks=p.slots.map(()=>null);
    let offset=orderedIndices.length;
    for(let link=st;link.parent;link=link.parent){
     offset-=link.picks.length;
     for(let i=0;i<link.picks.length;i++)picks[orderedIndices[offset+i]]=link.picks[i];
    }
    overall={picks,score:value,filled:st.filled,priority:st.priority,guide:st.guide,cappedDefense};
   }
  }
 }
 return {...(overall||{picks:fixed,score:score(p,f,fixed).score}),bounded};
}

// Marginal single-target damage around level-60 WoWSims Forever reference builds.
// Use default damage weights even when the player chooses custom ranking weights.
const damagePerAp={"paladin-ret":.20076,"paladin-shock":.17297,"warrior-fury":.18481,"rogue-swords":.19328,"rogue-daggers":.13042};
export function referenceDamage(p,settings,items){
 const f={...settings,customWeights:{}};
 const rated=score(p,f,items);
 const weaponDps=slot=>{
  const index=p.slots.indexOf(slot);
  return n(withEnchant(items[index],p,f.enchants?.[index])?.stats,"dps");
 };
 const setDps=rated.effects.reduce((sum,e)=>sum+(e.dps??0),0);
 if(p.role==="healer")return 0;
 if(p.spellPowerDps)return (rated.score-rated.abilityEP)*p.spellPowerDps+setDps;
 if(p.className==="Druid"){
  if(p.feralForm==="bear")return 0;
  // Balance uses the measured +100 spell power slope. Cat's published
  // WoWSims weights are already marginal DPS per stat.
  const slope=p.spellCaster ? .770073 : 1;
  return (rated.score-rated.abilityEP)*slope+setDps;
 }
 if(p.meleeHunter){
  const main=items[p.slots.indexOf("Main Hand")];if(!main)return 0;
  const s=rated.stats,t=f.hunterTalents||{},ap=n(s,"ap")+n(s,"str")+n(s,"agi")*(1+.03*n(t,"lightningReflexes"))+n(s,"int")*.2*n(t,"carefulAim");
  const hit=1-Math.max(0,hitCap(p,f)-n(s,"hit"))/100;
  return (weaponDps("Main Hand")+ap/14)*hit*(1+(n(s,"crit")+n(s,"agi")/53+n(t,"lethalAttacks"))/100)*(1+n(s,"haste")/100)+setDps;
 }
 if(p.spellCaster){
  // Level 60 rank 10, with Elemental Alacrity and Elemental Fury.
  const s=rated.stats,hit=1-Math.max(0,hitModeCap(f,p)-bonusHit(p,f)-n(s,"hit"))/100;
  const damage=361.5+.714*(n(s,"sp")+n(s,"naturePower"))+n(s,"boltDamage");
  const crit=(n(s,"crit")+n(s,"spellCrit")+n(s,"boltCrit")+n(s,"int")*.0169)/100;
  return damage*hit*(1+crit)*(1+n(s,"haste")/100)/2+setDps;
 }
 if(p.hunterSpec){
  const weapon=items[p.slots.indexOf("Ranged")];if(!weapon||weapon.weapon==="Thrown")return 0;
  const s=rated.stats,t=f.hunterTalents||{};
  const crit=n(s,"crit")+(p.races[f.race].baseAgility+n(s,"agi"))*(1+.03*n(t,"lightningReflexes"))/53+n(t,"lethalAttacks");
  const hit=1-Math.max(0,hitModeCap(f)-bonusHit(p,f)-n(s,"hit"))/100;
  const multiplier=(1+.01*n(t,"rangedWeaponSpecialization"))*(t.loneWolf?1.15:1+.01*n(t,"focusedFire"));
  return (weaponDps("Ranged")+hunterRangedAP(p,f,s)/14)*hit*(1+crit/100*(1+.06*n(t,"mortalShots")))*(1+n(s,"haste")/100)*multiplier+setDps;
 }
 if(p.damageEstimate){
  const weapon=items[p.slots.indexOf(p.slots.includes("Two-Hand")?"Two-Hand":"Main Hand")];
  if(!weapon)return 0;
  const s=rated.stats,ap=n(s,"ap")+2*n(s,"str")+(p.apPerInt||0)*n(s,"int");
  const miss=Math.max(0,hitModeCap(f)-bonusHit(p,f)-n(s,"hit"));
  const dodge=Math.max(0,p.expertiseBehind-n(s,"exp")),parry=f.front?Math.max(0,p.expertiseFront-n(s,"exp")):0;
  return (weaponDps(p.slots.includes("Two-Hand")?"Two-Hand":"Main Hand")+ap/14)*(1+(weapon.slot==="Two-Hand"?p.talent.damagePerPoint||0:0)*f.talent)
   *(1+n(s,"haste")/100)*(1+(n(s,"crit")+n(s,"agi")*.05-miss-dodge-parry)/100)+setDps;
 }
 const setProcs=setRules(p,f,items.filter(Boolean)).filter(rule=>rule.procDps&&hasSetMembers(items.filter(Boolean),rule)).reduce((sum,rule)=>sum+rule.procDps,0);
 if(p.role==="tank"){
  const s=rated.stats;
  return n(s,"ap")*.10049+(n(s,"sp")+(p.className==="Paladin"?n(s,"holyPower"):0))*.26719+n(s,"str")*.22016+n(s,"agi")*.13749+n(s,"int")*.01099
   +n(s,"crit")*3.607+n(s,"haste")*2.915+Math.min(n(s,"hit"),hitCap(p,f))*2.256
   +Math.min(n(s,"exp"),expCap(p,f))*5.155+weaponDps("Main Hand")*1.34578+setProcs;
 }
 const procDps=setProcs+items.reduce((sum,item,j)=>sum+(item?rogueProcDps(p,item,p.slots[j],f):0),0);
 const special=rated.effects.reduce((sum,e)=>sum+setProcValue(p,e),0);
 return (rated.score-special-procDps*14)*damagePerAp[f.profile]+procDps+setDps;
}
