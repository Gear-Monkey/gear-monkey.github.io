// Average unconditional single-target damage per activation from Forever item tooltips.
// Rates: WoWSims Forever combat-log survey, https://github.com/wowsims/forever/issues/964
// Each row is [procs per minute, mean damage, periodic duration in seconds (optional)].
// Teebu, Shadowblade and other provisional rates are estimates. Do not extrapolate
// damage for weapons whose effect, target restrictions or proc rate are unresolved.
const damageProcs = new Map([
 [14555,[1.95,105.5]], // Alcor's Sunrazor
 [1728,[1.85,140]],    // Teebu's Blazing Longsword (observed rate)
 [811,[1.9,126]],      // Axe of the Deep Woods
 [17752,[1.95,70]],    // Satyr's Lash
 [19324,[0.5,250]],    // The Lobotomizer
 [2163,[1,125]],       // Shadowblade
 [14487,[1.95,105]],   // Bonechill Hammer
 [13952,[2,105.5]],    // Iceblade Hacker
 [19099,[1.35,45]], [19100,[1.35,45]], // Glacial Blade / Electrified Dagger
 [10805,[1.8,21]], [11920,[3.8,49]], // Base life drain, excluding Undead multiplier
 [9467,[2,84]], [18498,[1.95,42]], [286430,[2,42]], // Base single-target damage
 [10804,[3.05,56]], [13401,[2.05,85]], [11744,[3.2,35]], [9478,[2,70]],
 [12794,[0.9,125]], [9639,[2,42]], [10623,[2.95,50]], [12531,[2.8,56]],
 [13183,[1.7,105,15]], [13361,[1.9,210,10]], [17738,[2.05,91,7]],
 [13399,[2.05,140,14]], [12582,[1.7,100,10]], [13408,[1.85,100,10]],
 [12777,[1,200,30]], [11635,[1.95,91,14]]
]);

// Reference rotation: unbuffed swing cadence, 80% of white swings land,
// one landed main-hand special per five seconds. Estimates precede mitigation.
export function rogueProcDps(profile, item, hand, settings={}) {
 if(profile.className!=="Rogue" || settings?.weaponRawStats || !item?.speed ||
    !["Main Hand","Off Hand"].includes(hand))return 0;
 const specialsPerSecond=hand==="Main Hand"?0.2:0;
 const landedHitsPerSecond=0.8/item.speed+specialsPerSecond;
 const activations=ppm=>landedHitsPerSecond*item.speed*ppm/60;
 const uptime=(rate,seconds)=>-Math.expm1(-rate*seconds);
 const proc=damageProcs.get(item.id);
 if(proc){
  const [ppm,damage,seconds]=proc;
  const rate=activations(ppm);
  return seconds?damage/seconds*uptime(rate,seconds):damage*rate;
 }
 if(item.id===12791){ // Barman Shanker doubles its bleed from behind.
  return (settings?.front?98:196)/7*uptime(activations(1.95),7);
 }
 if(item.id===10797){ // Firebreather has an immediate hit and a refreshing burn.
  const rate=activations(2.05);
  return 77*rate+14/7*uptime(rate,7);
 }
 // Extra swings and crit windows depend on the rest of the build. Use a
 // reference 200 damage per extra attack and 100 additional melee DPS during
 // guaranteed crit/hit windows to keep candidate and optimizer scores additive.
 if(item.id===11684)return landedHitsPerSecond*0.03*2*200;
 if(item.id===871)return activations(1.75)*200;
 if(item.id===17705)return activations(1)*200;
 if(item.id===12590)return uptime(activations(0.5),3)*100;
 if(item.id===11817)return uptime(activations(2),10)*84/14;
 return 0;
}
