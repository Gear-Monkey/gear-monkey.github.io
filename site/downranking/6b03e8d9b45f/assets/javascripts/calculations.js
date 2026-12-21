
/**
* [Basic Coefficient] * [Downranking Coefficient] * [Sub Level 20 Penalty] = [Effective Coefficient]
*/
function calculateMostEfficientRank(healingPower, spellData){

	let bestRank = 1;
	let bestHES = 0;

	for(let rank = 1; rank <= spellData.ranks.length; rank++){
		if(spellData.ranks[rank-1].level > getCharacterLevel()) continue;
		if(!getAqReleased() && spellData.ranks[rank-1].tablet) continue;
		let power = calculatePower(healingPower, spellData, rank);
		let cost = calculateCost(spellData, rank);
		let castTime = calculateCastTime(spellData, rank);
		let PpM = power/cost;
		let PpS = power/castTime;
		let HES = calculateHES(PpM, PpS);
		if(HES > bestHES || (HES === bestHES && rank > bestRank)){
			bestHES = HES;
			bestRank = rank;
		}
	}
	return bestRank;
}

function calculateHES(PpM, PpS){
	let powerValues = getSliderValues();
	return Math.pow(PpM, powerValues[0]) * Math.pow(Math.log(PpS), powerValues[1]);
}

function calculatePower(healingPower, spellData, rank){
	switch(expansion){
		case 'classic':
			return calculatePowerClassic(healingPower, spellData, rank);
		case 'forever':
			return calculatePowerForever(healingPower, spellData, rank);
		case 'tbc':
			return calculatePowerTbc(healingPower, spellData, rank);
		default:
			throw new Error("Unknown expansion: " + expansion);
	}
}

function calculatePowerForever(healingPower, spellData, rank){
	return calculatePowerClassic(healingPower, spellData, rank);
}

function calculatePowerClassic(healingPower, spellData, rank){
	const {powerMin, powerMax, tickTotal} = calculateHealingAmounts(healingPower, spellData, rank);
	const crit = spellData.critable || spellData.periodicCanCrit ? getEffectiveCritChance(spellData.class, spellData.name, spellData.type) : 0;
	let critMultiplier = 1.5;
	const holyPower = getTalentByName('holy_power');
	if(spellData.class === 'paladin' && holyPower.length > 0){
		critMultiplier += (critMultiplier - 1) * talentRankValue(holyPower.data('talent'), holyPower.data('current-rank')) / 100;
	}
	const averageMultiplier = getCritChanceCoefficient(crit, critMultiplier);
	return (powerMin + powerMax) / 2 * averageMultiplier + tickTotal * (spellData.periodicCanCrit ? averageMultiplier : 1);
}

function calculateHealingAmounts(healingPower, spellData, rank){
	rank = Math.min(Math.max(rank, 1), spellData.ranks.length);
	const rankData = spellData.ranks[rank - 1];
	const {class: className, name, type} = spellData;
	const spellType = getSpellType(rankData);
	const hasDirectHeal = spellType === 'direct' || spellType === 'hybrid';
	const hasPeriodicHeal = spellType === 'overTime' || spellType === 'hybrid';
	const coefficient = spellType === 'hybrid' ? getHybridCoeficients(spellData, rank) : {
		direct: hasDirectHeal ? getDirectSpellCoeficient(spellData, rank) : 0,
		overTime: hasPeriodicHeal ? getOverTimeCoeficient(spellData, rank) : 0
	};
	const bonusPower = getBuffExtraPower(className);
	const penalty = getLevelPenalty(spellData, rank);
	const buffMultiplier = getBuffPowerCoefficient(className, name, type);
	const amounts = {powerMin: 0, powerMax: 0, tickPower: 0, tickTotal: 0, tickDuration: rankData.tickDuration};
	if(hasDirectHeal){
		const bonus = (healingPower * coefficient.direct + bonusPower) * penalty + getOathOfLightBonus(spellData, rankData);
		const multiplier = getTalentPowerCoefficient(className, name, type, false) * buffMultiplier;
		amounts.powerMin = (rankData.powerMin + bonus) * multiplier;
		amounts.powerMax = (rankData.powerMax + bonus) * multiplier;
	}
	if(hasPeriodicHeal){
		const initialTick = spellData.initialTick ? 1 : 0;
		const baseTicks = rankData.tickDuration / rankData.tickFrequency + initialTick;
		const bonus = (healingPower * coefficient.overTime + (hasDirectHeal ? 0 : bonusPower)) * penalty;
		const multiplier = getTalentPowerCoefficient(className, name, type, true) * buffMultiplier;
		amounts.tickDuration += getTalentTickDurationIncrease(className, name, type);
		amounts.tickPower = (rankData.tickPower + bonus / baseTicks) * multiplier;
		amounts.tickTotal = amounts.tickPower * (amounts.tickDuration / rankData.tickFrequency + initialTick);
	}
	return amounts;
}

function calculatePowerTbc(healingPower, spellData, rank){
	let rankIndex = Math.min(Math.max(rank - 1, 0), spellData.ranks.length-1);
	let rankData = spellData.ranks[rankIndex];
	let directPower = 0;
	let overTimePower = 0;
	let directExtraPower = 0;
	let overTimeExtraPower = 0;
	switch(getSpellType(rankData)){
		case "direct":
			directPower = (rankData.powerMax + rankData.powerMin) / 2;
			directExtraPower = healingPower * getDirectSpellCoeficient(spellData, rank);
			break;
	  	case "overTime":
	  		overTimePower = rankData.tickPower;
	  		overTimeExtraPower = healingPower * getOverTimeCoeficient(spellData, rank);
	    	break;
	  	case "hybrid":
	  		directPower = (rankData.powerMax + rankData.powerMin) / 2;
  			overTimePower = rankData.tickPower;
			let coefficient = getHybridCoeficients(spellData, rank);
	  		directExtraPower = healingPower * coefficient["direct"];
	  		overTimeExtraPower = healingPower * coefficient["overTime"];
	    	break;
	}
	directExtraPower += getBuffExtraPower(spellData.class);
	directExtraPower *= getTalentExtraPowerCoefficient(spellData.class, spellData.name, spellData.type);
	directExtraPower *= getLevelPenalty(spellData, rank);
	overTimeExtraPower *= getTalentExtraPowerCoefficient(spellData.class, spellData.name, spellData.type);
	overTimeExtraPower *= getLevelPenalty(spellData, rank);

	let totalDirectPower = directPower + directExtraPower;
	totalDirectPower *= getTalentPowerCoefficient(spellData.class, spellData.name, spellData.type);
	totalDirectPower *= getCritChanceCoefficient(getEffectiveCritChance(spellData.class, spellData.name, spellData.type));
	totalDirectPower *= getBuffPowerCoefficient(spellData.class, spellData.name, spellData.type);

	let totalOverTimePower = overTimePower + overTimeExtraPower;
	totalOverTimePower *= getTalentPowerCoefficient(spellData.class, spellData.name, spellData.type);
	totalOverTimePower *= getBuffPowerCoefficient(spellData.class, spellData.name, spellData.type);

	return totalDirectPower + totalOverTimePower;
}

function calculatePowerPerSecond(healingPower, spellData, rank){
	return calculatePower(healingPower, spellData, rank) / calculateCastTime(spellData, rank); // Assuming a minimum of 1 global cooldown for TBC and 1.5 sec for Classic.
}

function calculateSpellCastTime(spellData, rank){
	const baseCastTime = spellData.ranks[rank - 1].baseCastTime;
	const talentReduction = getTalentCastTimeReduction(spellData.class, spellData.name, spellData.type);
	const buffReduction = getBuffCastTimeReduction(spellData, rank);
	return Math.max(0, (baseCastTime - talentReduction - buffReduction) * getHasteCoefficient());
}

function calculateCastTime(spellData, rank){
	rank = Math.min(Math.max(rank, 1), spellData.ranks.length);
	const rankData = spellData.ranks[rank - 1];
	const divider = getSpellType(rankData) === 'overTime' && !rankData.channeled ?
		rankData.tickDuration + getTalentTickDurationIncrease(spellData.class, spellData.name, spellData.type) : calculateSpellCastTime(spellData, rank);
	return Math.max(expansion === 'tbc' ? 1 : 1.5, divider); // Assuming a minimum of 1 global cooldown for TBC and 1.5 sec for Classic.
}

function calculateCost(spellData, rank, includeRefunds = true){
	let rankIndex = Math.min(Math.max(rank - 1, 0), spellData.ranks.length-1);
	let cost = spellData.ranks[rankIndex].cost;
	cost *= getTalentCostCoefficient(spellData.class, spellData.name, spellData.type, includeRefunds);
	cost *= getBuffCostCoefficient(spellData.class, spellData.name, spellData.type);
	return includeRefunds && cost === 0 ? 0.001 : cost; // Keep healing efficiency finite when a cast is fully refunded.
}

function calculatePowerPerMana(healingPower, spellData, rank){
	let power = calculatePower(healingPower, spellData, rank);
	let cost = calculateCost(spellData, rank);
	return cost === 0 ? power * 1000 : power / cost; 
}

function talentRankValue(talent, rank, attribute = 'rankIncrement'){
	const values = talent[attribute];
	return Array.isArray(values) ? values[rank - 1] ?? 0 : values * rank;
}

function getTalentPowerCoefficient(className, spellName, spellType, periodic = true){
	let talent;
	let data;
	let rank;
	let powerCoef = 1;
	switch(className) {
		case "druid":
			talent = getTalentByName('gift_of_nature');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			talent = getTalentByName('improved_rejuvenation');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			talent = getTalentByName('genesis');
			if(periodic && talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			return powerCoef;
		case "paladin":
			talent = getTalentByName('healing_light');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *= (1 + ((data.rankIncrement * rank) / 100));
				}
			}	
			return powerCoef;
		case "priest":
			talent = getTalentByName('spiritual_healing');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *= 1 + talentRankValue(data, rank) / 100;
				}
			}
			talent = getTalentByName('improved_renew');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			talent = getTalentByName('twin_disciplines');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			return powerCoef;
		case "shaman":
			talent = getTalentByName('purification');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *= (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			talent = getTalentByName('healing_way');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)) {
					rank = talent.data("current-rank");
					powerCoef *= 1 + talentRankValue(data, rank) / 100;
				}
			}
			return powerCoef;
		default:
			return 1;
	}
	return 1;
}

function getTalentExtraPowerCoefficient(className, spellName, spellType){
	let talent;
	let data;
	let rank;
	let powerCoef = 1;
	switch(className) {
		case "druid":
			talent = getTalentByName('empowered_touch');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			talent = getTalentByName('empowered_rejuvination');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)) {
					rank = talent.data("current-rank");
					powerCoef *=  (1 + ((data.rankIncrement * rank) / 100));
				}
			}
			return powerCoef;
		case "paladin":
			return 1;
		case "priest":
			talent = getTalentByName('empowered_healing');
			if(talent.length > 0) {
				data = talent.data("talent");
				rank = talent.data("current-rank");
				if(spellName === "Greater Heal"){
					powerCoef *=  (1 + ((data.ghIncrement * rank) / 100));
				}
				if(spellName === "Flash Heal" || spellName === "Binding Heal"){
					powerCoef *=  (1 + ((data.fhAndBhIncrement * rank) / 100));
				}
			}
			return powerCoef;
		case "shaman":
			return 1;
		default:
			return 1;
	}
	return 1;
}

function getTalentCostCoefficient(className, spellName, spellType, includeRefunds){
	let talent;
	let data;
	let rank;
	let costCoeff = 1;
	switch(className) {
		case "druid":
			talent = getTalentByName('tranquil_spirit');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					costCoeff -= (data.rankIncrement * rank) / 100;
				}
			}
			return costCoeff;
		case "paladin":
			if(!includeRefunds)return 1;
			let critChance = getEffectiveCritChance(className, spellName, spellType);
			talent = getTalentByName('illumination');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					const refundPercent = expansion === 'forever' ? data.fixedValues.refundPercent : expansion === 'tbc' ? 60 : 100;
					return 1 - (critChance / 100) * (talentRankValue(data, rank) / 100) * (refundPercent / 100);
				}
			}
			return 1;
		case "priest":
			talent = getTalentByName('mental_agility');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					costCoeff -= talentRankValue(data, rank) / 100;
				}
			}
			talent = getTalentByName('improved_healing');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					costCoeff -=  (data.rankIncrement * rank) / 100;
				}
			}
			return costCoeff;
		case "shaman":
			talent = getTalentByName('tidal_focus');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					return 1 - ((data.rankIncrement * rank) / 100);
				}
			}
			return 1;
		default:
			return 1;
	}
}

function getTalentCastTimeReduction(className, spellName, spellType){
	let talent;
	let data;
	let rank;
	switch(className) {
		case "druid":
			talent = getTalentByName('naturalist');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					return data.castReduction * rank;
				}
			}
			talent = getTalentByName('nature-s_grace');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					return data.rankIncrement * rank * getEffectiveCritChance(className, spellName, spellType)/100;
				}
			}
			return 0;
		case "paladin":
			talent = getTalentByName('light-s_grace');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					return (roundNumber(data.rankIncrement * 3, 0))*0.5/100;
				}
			}
			return 0;
		case "priest":
			talent = getTalentByName('divine_fury');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					rank = talent.data("current-rank");
					return data.rankIncrement * rank;
				}
			}
			return 0;
		case "shaman":
			let reduction = 0;
			talent = getTalentByName('improved_healing_wave');
			if(talent.length > 0) {
				data = talent.data("talent");
				if(isAffected(spellName, spellType, data)){
					reduction += talentRankValue(data, talent.data("current-rank"));
				}
			}
			talent = getTalentByName('purification');
			if(talent.length > 0){
				data = talent.data("talent");
				if(data.castSpells.includes(spellName))reduction += talentRankValue(data, talent.data("current-rank"), 'castReduction');
			}
			return reduction;
		default:
			return 0;
	}
}

function getTalentTickDurationIncrease(className, spellName, spellType){
	let talent;
	let talentData;
	let rank;
	switch(className) {
		case "druid":
			talent = getTalentByName('nature-s_splendor');
			if(talent.length > 0) {
				talentData = talent.data("talent");
				if(isAffected(spellName, spellType, talentData)){
					rank = talent.data("current-rank");
					if(spellName === 'Rejuvenation'){
						return talentData.rankIncrement * rank;
					} else if(spellName === 'Regrowth'){
						return talentData.rankIncrement2 * rank;
					} return 0;
				}
			}
			return 0;
		default:
			return 0;
	}
}

function getBuffPowerCoefficient(className, spellName, spellType){
	let buff;
	switch(className) {
		case "shaman":
			buff = getBuffByName('riptide_buff');
			if(buff.length > 0 && buff.hasClass('active')){
				let data = buff.data('buff');
				if(spellName === 'Chain Heal'){
					return 1 + (data.ranks[0].effect / 100);
				}
			}
			return 1;
		default:
			return 1;
		
	}
}

function getBuffExtraPower(className){
	if(className !== 'druid')return 0;
	const buff = getBuffByName('tree_of_life');
	return buff.hasClass('active') ? buff.data('buff').ranks[0].bonusFromSpirit / 100 * getSpirit() : 0;
}

function getOathOfLightBonus(spell, rank){
	if(spell.class !== 'paladin')return 0;
	const oath = getBuffByName('oath_of_light');
	if(!oath.hasClass('active'))return 0;
	const bonuses = oath.data('buff').ranks[0];
	const bonus = { 'Holy Light': bonuses.holyLight, 'Flash of Light': bonuses.flashOfLight, 'Holy Shock': bonuses.holyShock }[spell.name] ?? 0;
	const level = getCharacterLevel();
	const rankShare = Math.max(0, Math.min(1, (32 - (level - rank.level)) / 20));
	return bonus * (level / 60) * rankShare;
}


function getBuffCostCoefficient(className, spellName, spellType){
	let buff;
	let data;
	switch(className) {
		case "druid":
			buff = getBuffByName('tree_of_life');
			if(buff.length > 0 && buff.hasClass('active')){
				data = buff.data('buff');
				return (data.spellsAffectedByManaReduction.includes(spellName)) ? 1 - (data.ranks[0].costCoefficient / 100) : 1;
			}
		default:
			return 1;
	}

}

function getBuffCastTimeReduction(spellData, spellRank) {
	let buff;
	let buffData;
	switch(spellData.class) {
		case "paladin":
			buff = getBuffByName('lights_grace');
			if(buff.length > 0 && buff.hasClass('active')){
				buffData = buff.data('buff');
				if(spellData.name === 'Holy Light'){
					return buffData.ranks[2].reduction;
				}
			}
			return 0;
		case "shaman":
			buff = getBuffByName('stormcaller_chain_heal_bonus');
			if(buff.length > 0 && buff.hasClass('active')){
				buffData = buff.data('buff');
				if(spellData.name === 'Chain Heal'){
					return buffData.ranks[0].effect;
				}
			}
			return 0;
		case "druid":
			buff = getBuffByName('nature-s_grace');
			if(buff.length > 0 && buff.hasClass('active')){
				buffData = buff.data('buff');
				return spellData.ranks[spellRank-1].baseCastTime * (buffData.ranks[0].effect/100);
			}
			return 0;
		default:
			return 0;
	}
}

function getEffectiveCritChance(className, spellName, spellType){
	let critChance = getCritChance();
	const talents = ['nature-s_majesty', 'improved_regrowth', 'natural_perfection', 'holy_specialization', 'sanctified_light', 'tidal_mastery', 'renewed_hope'];
	for(const name of talents){
		const talent = getTalentByName(name);
		if(talent.data('class-name') !== className)continue;
		const data = talent.data('talent');
		if(!isAffected(spellName, spellType, data))continue;
		if(name === 'renewed_hope' && !getBuffByName('weakened_soul').hasClass('active'))continue;
		critChance += talentRankValue(data, talent.data('current-rank'));
	}
	return Math.min(100, critChance);
}

function getCritChanceCoefficient(critChance, critMultiplier = 1.5) {
	return 1 + critChance / 100 * (critMultiplier - 1);
}

function isAffected(spellName, spellType, data){
	return (data.affectedSpells.includes(spellType) || data.affectedSpells.includes(spellName));
}

function getSpellType(spell){
	if(spell.powerMax > 0 && spell.tickPower > 0){
		return "hybrid";
	}
	if(spell.powerMax > 0){
		return "direct";
	}
	if(spell.tickPower > 0){
		return "overTime";
	}
}


/**
 * The coeficients for direct spells are affected by the cast time.
 * The formula for this is: [Cast Time of Spell] / 3.5 = [Coefficient]
 * 
 * @param 	{Object}	spellData      	Data for the spell.
 * @param 	{int}		rank      		Spell rank.
 *
 * @return 	{double} 	directCoeff		Returns the penalty calculated by the formula above, unless custom direct coefficient is specified in the data 
 *										by adding the attribute directCoeff. If castTime larger than 7 returns 2.
 */
function getDirectSpellCoeficient(spellData, rank){
	const coefficient = spellData.ranks[rank - 1].directCoeff ?? spellData.directCoeff;
	if(coefficient !== undefined)return coefficient;
	if (spellData.ranks[rank-1].powerMax === 0) return 0;
	castTime = spellData.ranks[rank-1].baseCastTime;
	if(castTime > 7) castTime = 7;
	if(castTime < 1.5) castTime = 1.5;
	return castTime/3.5;
}

/**
 * The coeficients for over time spells are affected by the duration.
 * The formula for this is: [Duration of Spell] / 15 = [Coefficient]
 * 
 * @param 	{Object}	spellData      	Data for the spell.
 * @param 	{int}		rank      		Spell rank.
 *
 * @return 	{double} 	overTimeCoef	Returns the penalty calculated by the formula above unless custom over time coefficient is specified in the data 
 *										by adding the attribute overTimeCoef. If duration larger than 15 returns 1.
 */
function getOverTimeCoeficient(spellData, rank){
	const coefficient = spellData.ranks[rank - 1].overTimeCoeff ?? spellData.overTimeCoeff;
	if(coefficient !== undefined)return coefficient;
	if (spellData.ranks[rank-1].tickPower === 0) return 0;
	duration = spellData.ranks[rank-1].tickDuration;
	if(duration > 15) return 1;
	return duration/15;
}

/**
 * Hybrid spells have a special formula for calculating the coeficients for the direct and over time portion.
 * The formula for this is:
 *   [Over-Time portion]	= ([Duration] / 15) / (([Duration] / 15) + ([Cast Time] / 3.5))
 *   [Direct portion] 		= 1 - [Over-Time portion]
 *
 * The duration and cast time limitations are then applied:
 *  [Over-Time coefficient]	=	([Duration] / 15) * [Over-Time portion]
 *  [Direct coefficient]	=	([Cast Time / 3.5) * [Direct portion]
 * 
 * @param 	{Object}	spellData      	Data for the spell.
 * @param 	{int}		rank      		Spell rank.
 *
 * @return 	{Object[2]} hybridCoeficients 	Object containing the respective coeficients calculated using the formula above, unless custom 
 *											coefficients are specified in the data by adding the attribute directCoef and or overTimeCoef.
 *											Attributes can be accessed as direct and overTime.
 */
function getHybridCoeficients(spellData, rank){
	let castTime = spellData.ranks[rank-1].baseCastTime;
	let duration = spellData.ranks[rank-1].tickDuration;
	if(castTime > 7){
		castTime = 7;
	}
	if(castTime < 1.5){
		castTime = 1.5;
	}
	if(duration > 15){
		duration = 15;
	}

	let overTimePortion = (duration / 15) / ((duration / 15) + (castTime / 3.5));
	let overTimeCoeff = (duration / 15) * overTimePortion;
	
	let directPortion =  1 - overTimePortion;
	let directCoeff = (castTime / 3.5) * directPortion;

	return {
		"direct": spellData.ranks[rank - 1].directCoeff ?? spellData.directCoeff ?? directCoeff,
		"overTime": spellData.ranks[rank - 1].overTimeCoeff ?? spellData.overTimeCoeff ?? overTimeCoeff
	};
}

/**
 * Casting a spell that is below level 20 incurs a significant penalty to the coefficient of the spell. 
 * The formula for this is: (20 - [Spell Level]) * .0375 = [Penalty]
 * 
 * @param 	{integer}	spellLevel      The character level required to learn the spell.
 *
 * @return 	{double} 	sub20Penalty 	Returns the penalty calculated by the formula above. If spellLevel is over 20 returns 1.
 */
function getSubLevel20Penalty(spellLevel){
	if(spellLevel < 20){
		return 1 - ((20 - spellLevel) * .0375);
	} else {
		return 1;
	}
}

/**
 * Casting a spell that is lower than the maximum rank available at the current character level incurs a penalty to the coefficient of the spell. 
 * The formula for this is:  (Minimum([Level of next rank - 1] + 5) / [Character Level], 1) = [Downrank Coefficient]
 * 
 * @param 	{Object}	spellData      	Data for the spell.
 * @param 	{int}		rank      		The rank to find the Downrank Coefficient for.
 *
 * @return 	{double} 	downrankPenalty 	Returns the penalty calculated by the formula above. If the result is above 1, it returns 1.
 */
function getDownrankPenalty(spellData, rank){
	// Directly passing rank in here will give the next rank, since the index starts at 0. 
	// If there is no next rank, the max rank is being used and there is no penalty.
	if (spellData.ranks[rank]) {
		return Math.min((spellData.ranks[rank].level - 1 + 5) / getCharacterLevel(), 1);
	}
	return 1;
}

/**
 * Casting a spell that is lower than the maximum rank available at the current character level incurs a penalty to the coefficient of the spell. 
 * The formula for this is:  MIN(1, 1-0.05*([Character Level]-[Level of next Rank + 16]))
 * 
 * @param 	{Object}	spellData      	Data for the spell.
 * @param 	{int}		rank      		The rank to find the Downrank Coefficient for.
 *
 * @return 	{double} 	downrankPenalty 	Returns the penalty calculated by the formula above. If the result is above 1, it returns 1.
 */
function getForeverDownrankPenalty(spellData, rank){
	// Directly passing rank in here will give the next rank, since the index starts at 0. 
	// If there is no next rank, the max rank is being used and there is no penalty.
	if (spellData.ranks[rank]) {
		return Math.max(0, Math.min(1, 1 - 0.05 * (getCharacterLevel() - (spellData.ranks[rank-1].level + 16))));
	}
	return 1;
}

function getLevelPenalty(spellData, rank){
	switch(expansion) {
		case 'classic':
			return getSubLevel20Penalty(spellData.ranks[rank-1].level);
		case 'forever':
			return getForeverDownrankPenalty(spellData, rank);
		case 'tbc':
			return getDownrankPenalty(spellData, rank) * getSubLevel20Penalty(spellData.ranks[rank-1].level);
		default:
			throw new Error("Unknown expansion: " + expansion);
	}
}
