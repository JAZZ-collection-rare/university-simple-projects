const chartInstances = {};
const percent = value => Number.isFinite(value) ? (value * 100).toFixed(2) + '٪' : 'تعریف‌نشده';
const values = ['prior', 'sensitivity', 'falseAlarm'];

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

$('#bayesTable').html(rows.map(row => `
    <tr><td class="formula">${row[0]}</td><td>${row[1]}</td><td class="formula">${percent(row[2])}</td></tr>
`).join(''));
}

function renderTree(data) {
    const branches = [
        ['سرور سالم · بدون هشدار', data.healthyNoAlert],
        ['سرور سالم · هشدار اشتباه', data.healthyAlert],
        ['سرور معیوب · بدون هشدار', data.faultNoAlert],
        ['سرور معیوب · همراه هشدار', data.faultAlert]
    ];

    $('#probTree').html(branches.map(branch => `
        <div class="tree-item"><b>${branch[0]}</b><span>احتمال مشترک: ${percent(branch[1])}</span></div>
    `).join(''));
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

values.forEach(name => {
    const range = `#${name}Range`;
    const manual = `#${name}Manual`;
    const output = `#${name}Value`;

    $(range).on('input', function () {
        $(manual).val(this.value);
        $(output).text(`${Number(this.value).toLocaleString('fa-IR')}٪`);
        calculate();
    });

    $(manual).on('input change', function () {
        const value = Number(this.value);
        if (this.value === '' || !Number.isFinite(value) || value < 0 || value > 100) return;
        $(range).val(value);
        $(output).text(`${value.toLocaleString('fa-IR')}٪`);
        calculate();
    });
});

$('#bayesReset').on('click', function () {
    const defaults = { prior: 5, sensitivity: 90, falseAlarm: 10 };

    Object.entries(defaults).forEach(([name, value]) => {
        $(`#${name}Range, #${name}Manual`).val(value);
        $(`#${name}Value`).text(`${value.toLocaleString('fa-IR')}٪`);
    });
    
    calculate();
});

calculate();