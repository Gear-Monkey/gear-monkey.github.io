const cache = {};

function isMobile() {
  const userAgent = navigator.userAgent || navigator.vendor || window.opera;
  const mobileRegex = /android|bb\d+|meego.+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i;
  return mobileRegex.test(userAgent);
}


function initMobile() {
	if(isMobile()) {
		$('#classic-body').addClass('mobile');
	} else {
		$('#classic-body').removeClass('mobile');
	}
}

async function refreshTooltip(refreshPanels = true){
 const className = getSelectedClassName(), spellName = getSelectedSpellName();
 if(!className || !spellName)return;
 const spell = await loadSpellData(className, spellName);
 if(className !== getSelectedClassName() || spellName !== getSelectedSpellName())return;
 const rank = calculateMostEfficientRank(getHealingPower(), spell);
 $('#tooltip').html(buildTooltipHtmlForSpell(spell, rank));
 showResult('#result');
 if(!refreshPanels)return;
 if(!document.getElementById('details-panel').hidden)renderSpellDetails(spell);
 await refreshComparison();
}

function updateHealingPriority(slider){
 const value = slider.valueAsNumber;
 const label = value === 0 ? 'HpM only' : value === 10 ? 'HpS only' : value === 5 ? 'Balanced' : value < 5 ? 'Favor HpM' : 'Favor HpS';
 document.getElementById('healing-priority-value').textContent = label;
 slider.setAttribute('aria-valuetext', value > 0 && value < 10 && value !== 5 ? label + ', ' + Math.abs(value - 5) + ' of 5' : label);
}

async function setAnalysisPanel(id){
 for(const button of document.querySelectorAll('.analysis-actions button')){
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  panel.hidden = panel.id !== id;
  button.setAttribute('aria-expanded', String(!panel.hidden));
 }
 if(id === 'details-panel')await refreshTooltip();
 if(id !== 'compare-panel')return;
 if(document.querySelector('#first-spell .active')){
  await refreshComparison();
  return;
 }
 const className = getSelectedClassName(), spellName = getSelectedSpellName();
 if(!className || !spellName)return;
 const classButton = document.getElementById(className + '1');
 if(!classButton.classList.contains('active'))await onClassCompareClicked(classButton);
 const spellButton = document.querySelector('#first-spell [data-spell-name="' + spellName + '"]');
 if(!spellButton || document.getElementById('compare-panel').hidden || document.querySelector('#first-spell .active'))return;
 const spell = await loadSpellData(className, spellName);
 if(document.getElementById('compare-panel').hidden || !spellButton.isConnected || document.querySelector('#first-spell .active'))return;
 document.getElementById('first-spell-rank').value = calculateMostEfficientRank(getHealingPower(), spell);
 await onSpellCompareClicked(spellButton);
}

async function refreshComparison(){
 const panel = document.getElementById('compare-panel');
 if(panel.hidden)return;
 const selected = [...panel.querySelectorAll('.compare-spell-select .wow-spell.active')];
 const spellData = await Promise.all(selected.map(button => loadSpellData(button.dataset.className, button.dataset.spellName)));
 if(panel.hidden)return;
 const current = [...panel.querySelectorAll('.compare-spell-select .wow-spell.active')];
 if(current.length !== selected.length || current.some((button, index) => button !== selected[index]))return;
 const entries = selected.flatMap((button, index) => {
  const spell = spellData[index], column = button.closest('.column');
  const input = column.querySelector('.compare-rank-select input');
  const result = column.querySelector('.compare-result');
  const maximum = spell.ranks.filter(rank => rank.level <= getCharacterLevel() && (getAqReleased() || !rank.tablet)).length;
  result.classList.toggle('hidden', maximum === 0);
  if(maximum === 0)return [];
  input.max = maximum;
  const rank = Math.min(maximum, Math.max(1, Math.trunc(input.valueAsNumber || 1)));
  input.value = rank;
  result.innerHTML = buildTooltipHtmlForSpell(spell, rank, 'small');
  return [{spell, rank}];
 });
 panel.querySelector('.chart-container').hidden = entries.length === 0;
 if(entries.length)buildCompareRadarChart(entries);
}

function updateTalent(elem){
	let talent = $(elem).closest(".talent-icon");
	let bubble = talent.find(".icon-bubble");
	let border = talent.find(".icon-border");
	let talentTooltip = talent.find(".talent-tooltip");
	let talentData = talent.data("talent");
	let maxRank = talentData.maxRank;
	let currentRank = talent.data("current-rank");
	let direction = talent.data("direction");
	if(direction === "up" && currentRank < maxRank){
		currentRank ++;
		talent.data("current-rank", currentRank);
	}
	if(direction === "down" && currentRank > 0){
		currentRank --;
		talent.data("current-rank", currentRank);
	}
	if(currentRank === 0){
		talent.data("direction", "up");
	}
	if(currentRank === maxRank){
		border.addClass("maxed");
		bubble.addClass("maxed");
		talent.data("direction", "down");
	} else {
		border.removeClass("maxed");
		bubble.removeClass("maxed");
	}
	talentTooltip.html(buildTalentTooltip(talentData, currentRank));
	bubble.html(currentRank);
	refreshTooltip();
}

function mobileAlignTooltipCenter(selector) {
	if($("body").hasClass("mobile")) {
		$(selector).each(function() {
	    this.style.left=0;
	    let tooltipRect = this.getBoundingClientRect();
	    let left =  vw/2 - (tooltipRect.left+(tooltipRect.width/2));
	    this.style.left = left + "px";
		});
	}
}

function toggleBuff(elem){
	$(elem).toggleClass('active');
	let footer = $(elem).find('.footer');
	footer.toggleClass('toggled');
	if(footer.hasClass('toggled')) {
		footer.html("Click to remove buff");
	} else {
		footer.html("Click to add buff");
	}
	refreshTooltip();
}

async function showSpellAffectingTalentsFor(className){
	if(!className) {
		$('#talent-selection').addClass('hidden');
	} else {
		$('#talent-selection').addClass('hidden');
		await loadTalentData(className, buildTalentHtmlForClass);
	}
}

async function showSpellSelectionFor(className, callback, target){
	let container = target.find('.navbar');
	if(!className) {
		target.addClass('hidden');
	} else {
		await buildSpellHtmlForClass(className, callback, container);
		target.removeClass('hidden');
	}
}

async function showBuffSelectionFor(className){
	if(!className) {
		$('#buff-selection').addClass('hidden');
	} else {
		await loadBuffData(className, buildBuffHtmlForClass);
	}
}

function setRandomBackground() {
	let backgrounds = ["Kalimdor.png", "EasternKingdoms.png"];
	$('body').css('background', `linear-gradient( rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.7) ), url("../images/${backgrounds[Math.floor(Math.random() * backgrounds.length)]}"`);
}

function hideResult(){
	$('#result').addClass("hidden");
	setAnalysisPanel(null);
}

function showResult(id){
	$(id).removeClass("hidden");
}

function getCritChance(){
	let critChance = Math.max(0, Math.min(100, $('#crit-chance').val()));
	return critChance;
}

function getHasteCoefficient(){
	return expansion === 'tbc' ? 1-roundNumber(Math.max(0, Math.min(3000, $('#haste-rating').val()) / 15.8), 1)/100 : 1;
}

function hideSpirit(){
	$('#spirit-container').addClass("hidden");
}

function showSpirit(){
	$('#spirit-container').removeClass("hidden");
}

function getSpirit(){
	return Math.min(Math.max(0, $('#spirit').val()), 5000);
}

function getSelectedClassName(){
	return $('#spell-selection .wow-spell.active').data('class-name');
}

function getSelectedSpellName(){
	return $('#spell-selection .wow-spell.active').data('spell-name');
}

function getCharacterLevel(){
	let level = Math.max(1, Math.min(60, $('#level').val()));
	return parseInt(level);
}

function getBuffByName(buffName){
	return $(`#buff-${buffName}`);
}

function getTalentByName(talentName){
	return $(`#talent-${talentName}`);
}

function getAqReleased(){
	return $('#aq-tome:checked').length > 0;
}

function highlightMaxValue(tableid){
	let tdCount = $(`#${tableid} tr:eq(1) td`).length,
	    trCount = $(`#${tableid} tr`).length;

	for (let i = 0; i < tdCount; i++) {
	    let $td = $(`#${tableid}  tbody tr:eq(0) td:eq(${i})`),
	    	sortmode = $(`#${tableid} thead tr:eq(0) th:eq(${i})`).data('sort-mode'),
	        highest = 0,
	        lowest = 9e99;
	    if(sortmode === 'no') {
	    	continue;
	    }
	    for (let j = 2; j < trCount; j++) {
	        $td = $td.add(`#${tableid}  tr:eq(${j}) td:eq(${i})`);
	    }

	    $td.each(function(i, el){
	        let $el = $(el);
	        if (i >= 0) {
	            let val = parseFloat($el.data('sort-value'));
	            if (val > highest) {
	                highest = val;
	                if(sortmode === 'asc') {
	                	$td.removeClass('red');
	                	$el.addClass('red');
	                }
	                else {
	                	$td.removeClass('green');
	                	$el.addClass('green');
	                }
	            }
	            if (val < lowest) {
	                lowest = val;
	                if(sortmode === 'asc') {
	                	$td.removeClass('green');
	                	$el.addClass('green');
	                }
	                else {
	                	$td.removeClass('red');
	                	$el.addClass('red');
	                }
	            }
	        }
	    });
	}
}

function renderSpellDetails(spell){
 const details = $('#details-panel');
 const note = spell.notes?.[0];
 details.find('#details-spell').text(toTitleCase(spell.name));
 details.find('.experts-notes h3').text(note?.note ? "Veteran's notes" : '');
 details.find('.experts-notes .note').html(note?.note || '');
 details.find('.experts-notes .author').toggle(!!note?.author?.name);
 details.find('.experts-notes .author .name').text(note?.author?.name || '');
 details.find('.experts-notes .author .desc').text(note?.author?.description || '');
 buildSpellTable(spell, getHealingPower());
 buildBreakpointsTable(spell);
 buildSpellCharts(spell);
}

function getSliderValues(){
 const value = document.getElementById('healing-priority').valueAsNumber;
 return [value === 10 ? 0 : 1 + Math.max(0, 5 - value), value === 0 ? 0 : 1 + Math.max(0, value - 5)];
}

function getHealingPower(){
	let healingPower = $('#healing').val();
	if(!healingPower || healingPower < 0) healingPower = 0;
	if(healingPower > 5000) healingPower = 5000;
	return Number(healingPower);
}

function toTitleCase(str) {
	let split = str.split('_');
	for(let i = 0; i < split.length; i++){
		split[i] = split[i].charAt(0).toUpperCase() + split[i].substr(1);
	}
	return split.join(' ').replace("-", "'");
}

function addSpellDataToDOM(spellData, id) {
	$(`#${id}`).data("spell-data", spellData);
}

async function loadSpellData(className, spellName, callback, param){
    const path = `assets/spelldata/forever/${className}/${spellName}.json`;
    try {
        const data = await loadJSON(path, callback, param);
        return data;
    } catch (err) {
        console.error('Failed to load spell data', path, err);
        throw err;
    }
}

async function loadTalentData(className, callback){
    let talentPath = `assets/talents/forever/${className}.json`;
    try {
        const data = await loadJSON(talentPath, callback);
        return data;
    } catch (err) {
        console.error('Failed to load talent data', talentPath, err);
        throw err;
    }
}

async function loadBuffData(className, callback){
    let spellPath = `assets/buffs/forever/${className}.json`;
    try {
        const data = await loadJSON(spellPath, callback);
        return data;
    } catch (err) {
        console.error('Failed to load buff data', spellPath, err);
        throw err;
    }
}

async function loadJSON(path, callback, param) {
    if (cache[path]) {
        if (typeof callback === 'function') {
            callback(cache[path], param);
        }
        return cache[path];
    }

    return new Promise(function(resolve, reject) {
        $.ajax({
            global: false,
            data: param,
            url: path, // path should be the full relative URL passed in by callers
            dataType: "json",
            success: function(data) {
                cache[path] = data;
                if (typeof callback === 'function') {
                    try { callback(data, param); } catch (e) { /* ignore callback errors */ }
                }
                resolve(data);
            },
            error: function(xhr, status, err) {
                reject(err || status);
            }
        });
    });
}

function range(min, max , step = 1) {
    let arr = [];
    let totalSteps = Math.floor((max - min)/step);
    for (let ii = 0; ii <= totalSteps; ii++ ) { arr.push(ii * step + min) }
    return arr;
}

function normalizeDatasets(datasets) {
	let allDataPoints = [];
	for(let i = 0; i < datasets.length; i++){
		allDataPoints = allDataPoints.concat(datasets[i].data);
	}
	let rMin = Math.min(...allDataPoints);
	let rMax = Math.max(...allDataPoints);
	for(let i = 0; i < datasets.length; i++){
		datasets[i].data = normalizeArray(datasets[i].data, 0, 10, rMin, rMax);
	}
	return datasets;
}

function normalizeArray(array, tMin=0, tMax=1, rMin, rMax, round=3){
	if(rMin === undefined) rMin = Math.min(...array);
	if(rMax === undefined) rMax = Math.max(...array);
	for(let i = 0; i < array.length; i ++){
		array[i] = normalizeValue(array[i], tMin, tMax, rMin, rMax, round);
	}
	return array;
}

function normalizeValue(value, tMin, tMax, rMin, rMax, round=3) {
	return roundNumber((tMax - tMin) * (value - rMin) / (rMax - rMin) + tMin, round);
}

function roundNumber(num, scale) {
  if(!("" + num).includes("e")) {
    return +(Math.round(num + "e+" + scale)  + "e-" + scale);
  } else {
    var arr = ("" + num).split("e");
    var sig = ""
    if(+arr[1] + scale > 0) {
      sig = "+";
    }
    return +(Math.round(+arr[0] + "e" + sig + (+arr[1] + scale)) + "e-" + scale);
  }
}

function sortNumberAsc(a, b) {
  return b - a;
}

function getCookie(cname) {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(document.cookie);
  let ca = decodedCookie.split(';');
  for(let i = 0; i <ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) == ' ') {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}