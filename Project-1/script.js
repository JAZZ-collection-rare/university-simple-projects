const chartInstances = {};
const values = ['prior', 'sensitivity', 'falseAlarm'];


function percent(value) {
    if (!Number.isFinite(value)) {
        return 'تعریف‌نشده';
    }

    const result = value * 100;
    return result.toFixed(2) + '%';
}

function renderMetrics(data) {
    const metrics = [
        ['احتمال خرابی اولیه', percent(data.fault), 'P(F)'],
        ['احتمال سالم بودن', percent(data.healthy), 'P(¬F)'],
        ['احتمال صدور هشدار', percent(data.alert), 'P(A)'],
        ['احتمال عدم هشدار', percent(data.noAlert), 'P(¬A)'],
        ['خرابی به شرط هشدار', percent(data.faultGivenAlert), 'P(F | A)'],
        ['خرابی بدون هشدار', percent(data.faultGivenNoAlert), 'P(F | ¬A)']
    ];

    $('#bayesMetrics').html(metrics.map(item => `
        <article class="metric">
        <div class="metric-label">${item[0]}</div>
        <div class="metric-value">${item[1]}</div>
        <div class="metric-note">${item[2]}</div>
        </article>
    `).join(''));
}

function renderTable(data) {
    const rows = [
        ['P(F)', 'احتمال اولیه معیوب بودن سرور', data.fault],
        ['P(¬F)', 'احتمال سالم بودن سرور', data.healthy],
        ['P(A)', 'احتمال کلی صدور هشدار', data.alert],
        ['P(¬A)', 'احتمال کلی عدم صدور هشدار', data.noAlert],
        ['P(F | A)', 'احتمال خرابی با دانستن اینکه هشدار صادر شده', data.faultGivenAlert],
        ['P(¬F | A)', 'احتمال سلامت با دانستن اینکه هشدار صادر شده', data.healthyGivenAlert],
        ['P(F | ¬A)', 'احتمال خرابی با دانستن اینکه هشدار صادر نشده', data.faultGivenNoAlert]
    ];

    $('#bayesTable').html(rows.map(row => `<tr><td class="formula">${row[0]}</td><td>${row[1]}</td><td class="formula">${percent(row[2])}</td></tr>`).join(''));
}

function renderTree(data) {
    const branches = [
        ['سرور سالم · بدون هشدار', data.healthyNoAlert],
        ['سرور سالم · هشدار اشتباه', data.healthyAlert],
        ['سرور معیوب · بدون هشدار', data.faultNoAlert],
        ['سرور معیوب · همراه هشدار', data.faultAlert]
    ];

    $('#probTree').html(branches.map(branch => `<div class="tree-item"><b>${branch[0]}</b><span>احتمال مشترک: ${percent(branch[1])}</span></div>`).join(''));
}

function renderChart(data) {
    if (chartInstances.states) chartInstances.states.destroy();

    chartInstances.states = new Chart($('#bayesPie')[0], {
        type: 'doughnut',
        data: {
        labels: ['سالم و بدون هشدار', 'سالم و هشدار اشتباه', 'خراب و بدون هشدار', 'خراب و هشدار'],
        datasets: [{
            data: [data.healthyNoAlert, data.healthyAlert, data.faultNoAlert, data.faultAlert],
            backgroundColor: ['#55d6a1', '#ffb86b', '#7799ff', '#58d5e7'],
            borderColor: '#151f30',
            borderWidth: 3,
            hoverOffset: 4
        }]
        },
        options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        cutout: '58%',
        plugins: {
            legend: {
            position: 'bottom',
            rtl: true,
            labels: { color: '#c5d2e5', font: { family: 'Vazirmatn', size: 10 }, boxWidth: 10, padding: 10 }
            },
            tooltip: {
            rtl: true,
            titleFont: { family: 'Vazirmatn' },
            bodyFont: { family: 'Vazirmatn' },
            callbacks: { label: context => `${context.label}: ${percent(context.raw)}` }
            }
        }
        }
    });
}

function calculate() {
    const fault = Number($('#priorRange').val()) / 100;
    const sensitivity = Number($('#sensitivityRange').val()) / 100;
    const falseAlarm = Number($('#falseAlarmRange').val()) / 100;
    
    const healthy = 1 - fault;
    const faultAlert = fault * sensitivity;
    const faultNoAlert = fault * (1 - sensitivity);
    const healthyAlert = healthy * falseAlarm;
    const healthyNoAlert = healthy * (1 - falseAlarm);
    const alert = faultAlert + healthyAlert;
    const noAlert = faultNoAlert + healthyNoAlert;

    const data = {
        fault,
        healthy,
        alert,
        noAlert,
        faultAlert,
        faultNoAlert,
        healthyAlert,
        healthyNoAlert,
        faultGivenAlert: alert ? faultAlert / alert : NaN,
        healthyGivenAlert: alert ? healthyAlert / alert : NaN,
        faultGivenNoAlert: noAlert ? faultNoAlert / noAlert : NaN
    };

    renderMetrics(data);
    renderTable(data);
    renderTree(data);
    renderChart(data);
}

function syncInputs(source, target) {
    const value = Number($(source).val());
    $(target).val(value);
    calculate();
}

$('#priorRange').on('input', function () {
    $('#priorManual').val(this.value);
    $('#priorValue').text(`${this.value}%`);
    calculate();
});

$('#priorManual').on('input change', function () {
    const value = Number(this.value);

    if (this.value === '' || value < 0 || value > 100) return;

    $('#priorRange').val(value);
    $('#priorValue').text(`${value}%`);
    calculate();
});

$('#sensitivityRange').on('input', function () {
    $('#sensitivityManual').val(this.value);
    $('#sensitivityValue').text(`${this.value}%`);
    calculate();
});

$('#sensitivityManual').on('input change', function () {
    const value = Number(this.value);

    if (this.value === '' || value < 0 || value > 100) return;

    $('#sensitivityRange').val(value);
    $('#sensitivityValue').text(`${value}%`);
    calculate();
});

$('#falseAlarmRange').on('input', function () {
    $('#falseAlarmManual').val(this.value);
    $('#falseAlarmValue').text(`${this.value}%`);
    calculate();
});

$('#falseAlarmManual').on('input change', function () {
    const value = Number(this.value);

    if (this.value === '' || value < 0 || value > 100) return;

    $('#falseAlarmRange').val(value);
    $('#falseAlarmValue').text(`${value}%`);
    calculate();
});

$('#bayesReset').on('click', function () {
    $('#priorRange, #priorManual').val(5);
    $('#sensitivityRange, #sensitivityManual').val(90);
    $('#falseAlarmRange, #falseAlarmManual').val(10);

    $('#priorValue').text('5%');
    $('#sensitivityValue').text('90%');
    $('#falseAlarmValue').text('10%');

    calculate();
});

calculate();