const expansion = "forever";
const vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0)
const vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0)
const delay = ms => new Promise(res => setTimeout(res, ms));


$(document).ready(function(){
	initMobile();
	const slider = document.getElementById("healing-priority");
	slider.addEventListener("input", () => {
		updateHealingPriority(slider);
		refreshTooltip(false);
	});
	slider.addEventListener("change", () => refreshTooltip());
	updateHealingPriority(slider);
	$('#talent-selection')
		.on('click', '.talent-icon', function(event) {
			if(event.button === 0)updateTalent(this, 1, event.shiftKey);
		})
		.on('pointerdown', '.talent-icon', function(event) {
			if (event.button === 2) {
				event.preventDefault();
				updateTalent(this, -1, event.shiftKey);
			} else if (event.button === 0 && event.shiftKey) {
				event.preventDefault();
			}
		})
		.on('contextmenu', '.talent-icon', event => event.preventDefault());
	$('.analysis-actions button').on('click', function() {
		setAnalysisPanel(this.getAttribute('aria-expanded') === 'true' ? null : this.getAttribute('aria-controls'));
	});
	$('.detail-views button').on('click', function() {
		if(this.getAttribute('aria-pressed') === 'true')return;
		for(const button of document.querySelectorAll('.detail-views button')){
			button.setAttribute('aria-pressed', String(button === this));
		}
		refreshTooltip();
	});
	$('.analysis-panel [data-minimize]').on('click', function() {
		const id = this.closest('.analysis-panel').id;
		setAnalysisPanel(null);
		document.querySelector(`[aria-controls="${id}"]`).focus();
	});
});

async function onClassClicked(elem){
	let target = $(elem);
	let navbar = target.closest('.navbar');
	hideResult();

	if(target.hasClass('active')){
		target.removeClass('active');
		$('#spell-selection').addClass('hidden');
		$('#buff-selection').addClass('hidden');
		$('#talent-selection').addClass('hidden');
		hideSpirit();

	} else {
		navbar.find('.active').each(function(){ $(this).removeClass("active");});
		target.addClass('active');
		let className = target.attr('id');
		if(className === "druid"){
			showSpirit();
		} else {
			hideSpirit();
		}
		await showSpellAffectingTalentsFor(className);
		await showSpellSelectionFor(className, 'onSpellClicked(this)', $('#spell-selection'));
		await showBuffSelectionFor(className);
	}
}

function onSpellClicked(elem){
	let target = $(elem);
	let navbar = target.closest('.navbar');

	if(target.hasClass('active')){

		target.removeClass('active');
		hideResult();

	} else {
		navbar.find('.active').each(function(){ $(this).removeClass("active");});
		target.addClass('active');
		refreshTooltip();
	}
}

async function onClassCompareClicked(elem) {
	let target = $(elem);
	let navbar = target.closest('.navbar');
	let column = target.closest('.column');
	let container = column.find('.compare-spell-select');
	column.find('.compare-result').addClass('hidden');
	container.addClass('hidden').find('.navbar').empty();
	column.find('.compare-rank-select').addClass('hidden');
	if(target.hasClass('active')){
		target.removeClass('active');
	} else {
		navbar.find('.active').each(function(){ 
			$(this).removeClass("active");
		});
		target.addClass('active');
		let className = target.data('class-name');
		const staging = $('<div><div class="navbar"></div></div>');
		await showSpellSelectionFor(className, 'onSpellCompareClicked(this)', staging);
		staging.find('.wow-spell').removeAttr('id');
		if(target.hasClass('active'))container.removeClass('hidden').find('.navbar').html(staging.find('.navbar').html());
	}
	await refreshComparison();
}

function onSpellCompareClicked(elem) {
	let target = $(elem);
	let navbar = target.closest('.navbar');
	let column = target.closest('.column');
	let resultContainer= column.find('.compare-result');

	if(target.hasClass('active')){
		target.removeClass('active');
		resultContainer.addClass('hidden');
		column.find('.compare-rank-select').addClass("hidden");
		

	} else {
		navbar.find('.active').each(function(){ $(this).removeClass("active");});
		target.addClass('active');
		column.find('.compare-rank-select').removeClass("hidden");
	}
	return refreshComparison();
}
