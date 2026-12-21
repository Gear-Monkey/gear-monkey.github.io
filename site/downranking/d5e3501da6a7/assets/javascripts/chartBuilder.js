const colors = [
                'rgba(255, 99, 132, 0.8)',
                'rgba(54, 162, 235, 0.8)',
                'rgba(255, 206, 86, 0.8)',
                'rgba(75, 192, 192, 0.8)',
                'rgba(153, 102, 255, 0.8)',
                'rgba(255, 159, 64, 0.8)',
                'rgba(205, 250, 250, 0.8)',
                'rgba(75, 192, 75, 0.8)',
                'rgba(111, 161, 174, 0.8)',
                'rgba(252, 252, 252, 0.8)',
                'rgba(255, 209, 219, 0.8)',
                'rgba(221, 99, 255, 0.8)',
                'rgba(214, 138, 138, 0.8)'
                ]
const healingPowerRange = range(0, 1500, 100);
let detailChart;
var radarChart;
const chartText = '#e6dfd1';
const chartGrid = '#ffffff24';

function buildRadarChart(chart, target, datasets) {
    var ctx = document.getElementById(target).getContext('2d');
    if (chart) {
        chart.destroy();
    }
    chart = new Chart(ctx, {
        type: 'radar',
        data: datasets,
        options: {
            maintainAspectRatio: false,
            legend: { labels: { fontColor: chartText, boxWidth: 12 } },
            scale: {
                ticks: {
                    display: false,
                    min: 0,
                    max: 10,
                    step: 0.001
                },
                gridLines: { color: chartGrid },
                angleLines: { color: chartGrid },
                pointLabels: {
                    fontSize: 12,
                    fontColor: chartText
                }
            }
        }
    });
    return chart;
}

function chartAxis(label, maxTicksLimit){
    return {
        ticks: { fontColor: chartText, maxTicksLimit, maxRotation: 0 },
        gridLines: { color: chartGrid },
        scaleLabel: { display: true, labelString: label, fontColor: chartText }
    };
}

function buildLineChart(title, datasets, labels, xLabel, yLabel){
    if(detailChart?.options.title.text === title){
        detailChart.data.labels = labels;
        detailChart.data.datasets = datasets;
        detailChart.resize(true);
        detailChart.update(0);
        return;
    }
    detailChart?.destroy();
    const canvas = document.getElementById('details-plot');
    canvas.setAttribute('aria-label', title);
    detailChart = new Chart(canvas, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 0 },
            legend: { labels: { fontColor: chartText, boxWidth: 12, padding: 10 } },
            elements: { line: { borderWidth: 2 }, point: { radius: 2, hoverRadius: 4 } },
            title: {
                display: true,
                text: title,
                fontColor: '#f2ca78',
                fontSize: 14
            },
            tooltips: { mode: 'nearest', intersect: false },
            scales: {
                xAxes: [chartAxis(xLabel, 8)],
                yAxes: [chartAxis(yLabel, 7)]
            }
        }
    });
}

const detailChartBuilders = {
    'hpm-rank': buildHpMERankChart,
    'hpm-power': buildHpMEChart,
    'hes-power': buildHESChart,
    'hps-power': buildHpSChart
};

function buildSpellChart(spellData, view){
    detailChartBuilders[view](spellData);
}

function buildCompareRadarChart(entries) {
    let datasets = [];
    let healingPower = getHealingPower();

    let healing = [];
    let mana = [];
    let hpme = [];
    let hps = [];
    let hes = [];
    for(const [i,{spell,rank}] of entries.entries()){
        healing[i] = calculatePower(healingPower, spell, rank);
        mana[i] = calculateCost(spell, rank, false);
        hpme[i] = healing[i]/calculateCost(spell, rank);
        hps[i] = healing[i]/calculateCastTime(spell, rank);
        hes[i] = calculateHES(hpme[i], hps[i]);
    }

    healing = healing.map(x => roundNumber(x/Math.max(...healing), 3) * 10);
    mana = mana.map(x => 1 - x/Math.max(...mana));
    mana = mana.map(x => roundNumber((x +  (1 - Math.max(...mana))), 3) * 10);
    hpme = hpme.map(x => roundNumber(x/Math.max(...hpme), 3) * 10);
    hps = hps.map(x => roundNumber(x/Math.max(...hps), 3) * 10);
    hes = hes.map(x => roundNumber(x/Math.max(...hes), 3) * 10);

    for(const [i,{spell,rank}] of entries.entries()){
        datasets.push({   
            label: `${spell.name} (Rank ${rank})`,
            backgroundColor: colors[i].replace('0.8', '0.2'),
            borderColor: colors[i],
            data: [
                healing[i],
                mana[i],
                hpme[i],
                hps[i],
                hes[i]
            ]
        })
    }
    let compareData = {
            labels: ["Healing", "Mana cost", "HpM", "HpS", "HES"],
            datasets: datasets
        }; 
    radarChart = buildRadarChart(radarChart, 'radar-chart', compareData);
}


function buildHESChart(spellData){
    let datasets = [];
    for(let r = 0; r < spellData.ranks.length; r++){
        let data = [];
        for(let i = 0; i < healingPowerRange.length; i++){
            let power = calculatePower(healingPowerRange[i], spellData, r+1);
            let HpS = power/calculateCastTime(spellData, r+1);
            let HpME = power/calculateCost(spellData, r+1);
            let HES = calculateHES(HpME, HpS);
            data.push(roundNumber(HES, 3));
        }

        datasets.push(
            {
                label: `Rank ${spellData.ranks[r].rank}`,
                fill: false,
                backgroundColor: colors[r],
                borderColor: colors[r],
                data: data
            }
        );
    }

    datasets = normalizeDatasets(datasets);
    buildLineChart('Efficiency by healing power (normalized)', datasets, healingPowerRange, 'Healing Power', 'Healing Efficiency Score');
}

function buildHpSChart(spellData){
    let datasets = [];
    for(let r = 0; r < spellData.ranks.length; r++){
        let data = [];
        for(let i = 0; i < healingPowerRange.length; i++){
            let HpS = calculatePowerPerSecond(healingPowerRange[i], spellData, r+1);
            data.push(roundNumber(HpS, 3));
        }

        datasets.push(
            {
                label: `Rank ${spellData.ranks[r].rank}`,
                fill: false,
                backgroundColor: colors[r],
                borderColor: colors[r],
                data: data
            }
        );
    }
    buildLineChart('HpS by healing power', datasets, healingPowerRange, 'Healing Power', 'Healing per Second');
}

function buildHpMEChart(spellData){
    let datasets = [];
    for(let r = 0; r < spellData.ranks.length; r++){
        let data = [];
        for(let i = 0; i < healingPowerRange.length; i++){
            let HpME = calculatePowerPerMana(healingPowerRange[i], spellData, r+1);
            data.push(roundNumber(HpME, 3));
        }

        datasets.push(
            {
                label: `Rank ${spellData.ranks[r].rank}`,
                fill: false,
                backgroundColor: colors[r],
                borderColor: colors[r],
                data: data
            }
        );
    }
    buildLineChart('HpM by healing power', datasets, healingPowerRange, 'Healing Power', 'Healing per Mana');
}

function buildHpMERankChart(spellData) {
    let datasets = [];
    let rankRange = [];
    let data = [];
    let healingPower = getHealingPower();
    for(let r = 0; r < spellData.ranks.length; r++){
        let HpME = calculatePowerPerMana(healingPower, spellData, r+1);
        data.push(roundNumber(HpME, 3));
        rankRange.push(r+1);
    }
    datasets.push(
        {
            label: `HpM at ${healingPower} Healing Power`,
            fill: false,
            backgroundColor: colors[0],
            borderColor: colors[0],
            data: data
        }
    );
    buildLineChart('HpM by rank', datasets, rankRange, 'Rank', 'Healing per Mana');
}


