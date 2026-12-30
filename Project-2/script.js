
const colors = {
    blue: '#7799ff',
    cyan: '#58d5e7',
    green: '#55d6a1',
    orange: '#ffb86b',
    grid: 'rgba(145, 161, 186, 0.14)',
    text: '#91a1ba'
};

const percent = value => Number.isFinite(value)
    ? (value * 100).toFixed(2) + '٪'
    : 'تعریف‌نشده';

const faNumber = value => Number(value).toLocaleString('fa-IR', {
    maximumFractionDigits: 2
});

function erf(value) {
    const sign = value < 0 ? -1 : 1;
    const x = Math.abs(value);
    const t = 1 / (1 + 0.3275911 * x);
    const result = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return sign * result;
}

function normalCDF(x, mean, deviation) {
    return 0.5 * (1 + erf((x - mean) / (deviation * Math.SQRT2)));
}

function normalPDF(x, mean, deviation) {
    const z = (x - mean) / deviation;
    return Math.exp(-0.5 * z * z) / (deviation * Math.sqrt(2 * Math.PI));
}

function getParameters() {
    return {
        mean: Number($('#muRange').val()),
        deviation: Number($('#sigmaRange').val()),
        normalCondition: Number($('#normalConditionRange').val()),
        lambda: Number($('#lambdaRange').val()),
        expCondition: Number($('#expConditionRange').val()),
        pointCount: Number($('#pointCountRange').val())
    };
}

function drawPoints(canvasId, points, xMin, xMax, yMax, highlightAfter, baseColor, highlightColor) {
    const canvas = document.getElementById(canvasId);
    const context = canvas.getContext('2d');
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = window.devicePixelRatio || 1;

    if (!width || !height) return;

    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const padding = { left: 42, right: 12, top: 12, bottom: 28 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;

    function pointX(value) {
        return padding.left + (value - xMin) / (xMax - xMin) * plotWidth;
    }

    function pointY(value) {
        return padding.top + plotHeight - value / yMax * plotHeight;
    }

    context.font = '10px Vazirmatn';
    context.fillStyle = colors.text;
    context.strokeStyle = colors.grid;
    context.lineWidth = 1;

    for (let line = 0; line <= 4; line++) {
        const y = padding.top + plotHeight * line / 4;
        context.beginPath();
        context.moveTo(padding.left, y);
        context.lineTo(width - padding.right, y);
        context.stroke();
        context.textAlign = 'right';
        context.fillText((yMax * (4 - line) / 4).toFixed(3), padding.left - 7, y + 3);
    }

    for (let line = 0; line <= 4; line++) {
        const x = padding.left + plotWidth * line / 4;
        context.beginPath();
        context.moveTo(x, padding.top);
        context.lineTo(x, padding.top + plotHeight);
        context.stroke();
        context.textAlign = 'center';
        context.fillText((xMin + (xMax - xMin) * line / 4).toFixed(0), x, height - 8);
    }

    points.forEach(point => {
        const highlighted = point.x > highlightAfter;
        context.beginPath();
        context.arc(pointX(point.x), pointY(point.y), 2.6, 0, Math.PI * 2);
        context.fillStyle = highlighted ? highlightColor : baseColor;
        context.fill();
    });
}

function renderMetrics(data) {
    const items = [
        ['P(X < μ)', percent(0.5), 'کمتر از میانگین'],
        ['P(X > c)', percent(data.normalTail), 'احتمال معمولی نرمال'],
        ['P(X > c+10 | X > c)', percent(data.normalConditional), 'احتمال شرطی نرمال'],
        ['P(T < 2)', percent(data.failFirstTwo), 'خرابی در دو واحد اول'],
        ['P(T > 5)', percent(data.surviveFive), 'بقای بیش از پنج واحد'],
        ['P(T > t+3 | T > t)', percent(data.expConditional), 'خاصیت بی‌حافظگی']
    ];

    $('#distMetrics').html(items.map(item => `
        <article class="metric">
            <div class="metric-label">${item[0]}</div>
            <div class="metric-value">${item[1]}</div>
            <div class="metric-note">${item[2]}</div>
        </article>
    `).join(''));
}

function renderTable(data) {
    const rows = [
        ['نرمال', 'P(X < μ)', 0.5, 'معمولی'],
        ['نرمال', 'P(X > c)', data.normalTail, 'معمولی'],
        ['نرمال', 'P(X > c+10)', data.normalBeyond, 'معمولی'],
        ['نرمال', 'P(X > c+10 | X > c)', data.normalConditional, 'شرطی'],
        ['نرمال', 'P(85 < X < 115)', data.between, 'معمولی'],
        ['نمایی', 'P(T < 2)', data.failFirstTwo, 'معمولی'],
        ['نمایی', 'P(T > 5)', data.surviveFive, 'معمولی'],
        ['نمایی', 'P(5 < T < 10)', data.failBetweenFiveTen, 'معمولی'],
        ['نمایی', 'P(T > t+3 | T > t)', data.expConditional, 'شرطی']
    ];

    $('#distTable').html(rows.map(row => `
        <tr>
            <td>${row[0]}</td>
            <td class="formula">${row[1]}</td>
            <td class="formula">${percent(row[2])}</td>
            <td>${row[3]}</td>
        </tr>
    `).join(''));
}

function renderCharts(parameters, data) {
    const { mean, deviation, normalCondition, lambda, expCondition, pointCount } = parameters;
    const normalMin = Math.min(mean - 4 * deviation, normalCondition - deviation);
    const normalMax = Math.max(mean + 4 * deviation, normalCondition + 4 * deviation);
    const normalPoints = [];
    const normalConditionalPoints = [];

    for (let i = 0; i <= pointCount; i++) {
        const x = normalMin + (normalMax - normalMin) * i / pointCount;
        const y = normalPDF(x, mean, deviation);
        normalPoints.push({ x, y });

        if (x > normalCondition && data.normalTail > 0) {
            normalConditionalPoints.push({ x, y: y / data.normalTail });
        }
    }

    const normalHeight = Math.max(...normalPoints.map(point => point.y)) * 1.15;
    const conditionalNormalHeight = Math.max(0.01, ...normalConditionalPoints.map(point => point.y)) * 1.1;

    drawPoints('normalOriginal', normalPoints, normalMin, normalMax, normalHeight, normalCondition, colors.blue, colors.green);
    drawPoints('normalConditional', normalConditionalPoints, normalCondition, normalMax, conditionalNormalHeight, normalCondition, colors.green, colors.green);

    const expMax = Math.max(15 / lambda, expCondition + 8 / lambda);
    const expPoints = [];
    const expConditionalPoints = [];
    const survival = Math.exp(-lambda * expCondition);

    for (let i = 0; i <= pointCount; i++) {
        const time = expMax * i / pointCount;
        const density = lambda * Math.exp(-lambda * time);
        expPoints.push({ x: time, y: density });

        if (time > expCondition && survival > 0) {
            expConditionalPoints.push({ x: time, y: density / survival });
        }
    }

    const expHeight = lambda * 1.15;
    const conditionalExpHeight = lambda * 1.15;

    drawPoints('expOriginal', expPoints, 0, expMax, expHeight, expCondition, colors.blue, colors.orange);
    drawPoints('expConditional', expConditionalPoints, expCondition, expMax, conditionalExpHeight, expCondition, colors.green, colors.green);
}

function calculate() {
    const parameters = getParameters();
    const { mean, deviation, normalCondition, lambda, expCondition, pointCount } = parameters;

    if (deviation <= 0 || lambda <= 0 || parameters.pointCount < 2) {
        $('#distError').text('انحراف معیار و نرخ خرابی باید بزرگ‌تر از صفر باشند.');
        return;
    }

    $('#distError').text('');

    const normalTail = 1 - normalCDF(normalCondition, mean, deviation);
    const normalBeyond = 1 - normalCDF(normalCondition + 10, mean, deviation);

    const data = {
        normalTail,
        normalBeyond,
        normalConditional: normalTail > 0 ? normalBeyond / normalTail : NaN,
        between: normalCDF(115, mean, deviation) - normalCDF(85, mean, deviation),
        failFirstTwo: 1 - Math.exp(-2 * lambda),
        surviveFive: Math.exp(-5 * lambda),
        failBetweenFiveTen: Math.exp(-5 * lambda) - Math.exp(-10 * lambda),
        expConditional: Math.exp(-3 * lambda)
    };

    renderMetrics(data);
    renderTable(data);
    renderCharts(parameters, data);

    $('#memorylessNote').text(
        `خاصیت بی‌حافظگی: احتمال کارکرد حداقل ۳ واحد دیگر، پس از ${faNumber(expCondition)} واحد کارکرد، ${percent(data.expConditional)} است.`
    );
}

const parameterNames = ['mu', 'sigma', 'normalCondition', 'lambda', 'expCondition', 'pointCount'];

parameterNames.forEach(name => {
    const range = `#${name}Range`;
    const manual = `#${name}Manual`;
    const output = `#${name}Value`;

    function updateValue(value) {
        const suffix = name === 'lambda'
            ? ''
            : name === 'expCondition'
                ? ' واحد'
                : name === 'pointCount'
                    ? ''
                    : ' ms';

        $(output).text(`${faNumber(value)}${suffix}`);
    }

    $(range).on('input', function () {
        $(manual).val(this.value);
        updateValue(this.value);
        calculate();
    });

    $(manual).on('input change', function () {
        const value = Number(this.value);
        const min = Number($(range).attr('min'));
        const max = Number($(range).attr('max'));

        if (this.value === '' || !Number.isFinite(value) || value < min || value > max) {
            return;
        }

        $(range).val(value);
        updateValue(value);
        calculate();
    });
});

$('.tab').on('click', function () {
    const page = $(this).data('page');

    $('.tab').removeClass('active');
    $(this).addClass('active');
    $('.tab-page').removeClass('active');
    $(`#${page}`).addClass('active');

    if (page === 'graphs') {
        calculate();
    }
});

$('#distReset').on('click', function () {
    const defaults = {
        mu: 100,
        sigma: 15,
        normalCondition: 120,
        lambda: 0.2,
        expCondition: 5,
        pointCount: 400
    };

    Object.entries(defaults).forEach(([name, value]) => {
        $(`#${name}Range, #${name}Manual`).val(value);
        const suffix = name === 'lambda'
            ? ''
            : name === 'expCondition'
                ? ' واحد'
                : name === 'pointCount'
                    ? ''
                    : ' ms';

        $(`#${name}Value`).text(`${faNumber(value)}${suffix}`);
    });

    calculate();
});

$(window).on('resize', function () {
    if ($('#graphs').hasClass('active')) {
        calculate();
    }
});

calculate();