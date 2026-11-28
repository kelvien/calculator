import { calculateFire } from './calculator.mjs?v=20261128-4';

const form = document.querySelector('#calculator');
const results = document.querySelector('#results');
const error = document.querySelector('#error');
const projection = document.querySelector('#projection');
const changeContribution = document.querySelector('#change-contribution');
const contributionChangeAge = document.querySelector('#contribution-change-age');
const newMonthlyContribution = document.querySelector('#new-monthly-contribution');
const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const text = (id, value) => { document.getElementById(id).textContent = value; };
function timing(months, age, coast) {
  if (months === null) return coast
    ? 'Not reached by your target retirement age with these assumptions.'
    : 'Not reachable with these contributions and return assumptions.';
  if (months === 0) return 'You have reached this milestone under these assumptions.';
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  const duration = [
    years ? `${years} year${years === 1 ? '' : 's'}` : '',
    remainder ? `${remainder} month${remainder === 1 ? '' : 's'}` : '',
  ].filter(Boolean).join(', ');
  return `Estimated in ${duration} (age ${(age + months / 12).toFixed(1)}).`;
}
function renderProjection({ yearlyProjection, target }) {
  const content = document.getElementById('chart-content');
  const rows = document.getElementById('projection-rows');
  content.replaceChildren();
  rows.replaceChildren();
  const left = 100;
  const top = 20;
  const width = 770;
  const height = 280;
  const firstAge = yearlyProjection[0].age;
  const lastAge = yearlyProjection.at(-1).age;
  const maximum = Math.max(target, ...yearlyProjection.flatMap((point) => [point.balance, point.coastTarget]));
  const x = (age) => left + (age - firstAge) / (lastAge - firstAge) * width;
  const y = (amount) => top + (1 - amount / maximum) * height;
  const compactMoney = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1,
  });
  function svgElement(tag, attributes, label) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    if (label !== undefined) element.textContent = label;
    content.append(element);
    return element;
  }
  for (let tick = 0; tick <= 4; tick++) {
    const amount = maximum * (tick / 4);
    svgElement('line', { x1: left, x2: left + width, y1: y(amount), y2: y(amount), class: 'chart-grid' });
    svgElement('text', { x: left - 10, y: y(amount) + 4, 'text-anchor': 'end', class: 'chart-label' }, compactMoney.format(amount));
  }
  const labelStep = Math.max(1, Math.ceil((lastAge - firstAge) / 6));
  const labelAges = yearlyProjection.filter((point, index) =>
    index % labelStep === 0 && lastAge - point.age >= labelStep / 2).map((point) => point.age);
  labelAges.push(lastAge);
  for (const age of labelAges) {
    svgElement('text', { x: x(age), y: top + height + 24, 'text-anchor': 'middle', class: 'chart-label' }, age);
  }
  svgElement('text', { x: left + width / 2, y: 350, 'text-anchor': 'middle', class: 'chart-label' }, 'Age');
  for (const [key, className] of [['balance', 'balance-line'], ['coastTarget', 'coast-line']]) {
    svgElement('polyline', {
      points: yearlyProjection.map((point) => `${x(point.age)},${y(point[key])}`).join(' '),
      class: `chart-line ${className}`,
    });
  }
  svgElement('line', { x1: left, x2: left + width, y1: y(target), y2: y(target), class: 'chart-line target-line' });
  for (const point of yearlyProjection) {
    const marker = svgElement('circle', { cx: x(point.age), cy: y(point.balance), r: 3, fill: '#287754' });
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    title.textContent = `Age ${point.age}: portfolio ${money.format(point.balance)}, Coast FIRE ${money.format(point.coastTarget)}, full FIRE ${money.format(target)}`;
    marker.append(title);
    const row = document.createElement('tr');
    for (const [index, value] of [point.age, money.format(point.balance), money.format(point.coastTarget), money.format(target)].entries()) {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      if (index === 0) cell.scope = 'row';
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
}
function update() {
  contributionChangeAge.disabled = !changeContribution.checked;
  newMonthlyContribution.disabled = !changeContribution.checked;
  contributionChangeAge.min = form.elements.namedItem('age').value;
  try {
    const inputs = {};
    for (const input of form.querySelectorAll('input[type="number"]:not(:disabled)')) {
      if (!input.validity.valid) throw new Error(`Check ${input.parentElement.firstChild.textContent.trim()}: enter a number within the allowed range.`);
      if (input.name) inputs[input.name] = input.valueAsNumber;
    }
    const result = calculateFire(inputs, {
      changeContribution: changeContribution.checked,
      contributionChangeAge: contributionChangeAge.valueAsNumber,
      newMonthlyContribution: newMonthlyContribution.valueAsNumber,
    });
    for (const [prefix, target, months] of [
      ['coast', result.coastTarget, result.coastMonths],
      ['full', result.target, result.fullMonths],
    ]) {
      const percent = Math.min(100, inputs.savings / target * 100);
      text(`${prefix}-target`, money.format(target));
      document.getElementById(`${prefix}-progress`).value = percent;
      text(`${prefix}-gap`, `${percent.toFixed(1)}% funded · ${money.format(Math.max(0, target - inputs.savings))} remaining today.`);
      text(`${prefix}-time`, timing(months, inputs.age, prefix === 'coast'));
    }
    text('real-return', `${result.realReturn.toFixed(2)}%`);
    text('retirement-balance', money.format(result.retirementBalance));
    text('retirement-status', result.retirementBalance >= result.target
      ? 'On track for full FIRE by your target retirement age under these assumptions.'
      : `${money.format(result.target - result.retirementBalance)} short of full FIRE at your target retirement age.`);
    const scenario = !changeContribution.checked
      ? `Using ${money.format(inputs.monthlyContribution)} per month throughout the projection.`
      : contributionChangeAge.valueAsNumber === inputs.age
        ? `Using ${money.format(newMonthlyContribution.valueAsNumber)} per month starting now.`
        : `Using ${money.format(inputs.monthlyContribution)} per month until age ${contributionChangeAge.valueAsNumber}, then ${money.format(newMonthlyContribution.valueAsNumber)} per month.${contributionChangeAge.valueAsNumber >= inputs.retirementAge ? ' This change occurs at or after the graph ends, so it does not affect the displayed retirement balance.' : ''}`;
    text('contribution-scenario', scenario);
    text('projection-description', `Portfolio growth from today to your target retirement age. ${scenario} All amounts are in today's dollars. The Coast FIRE threshold changes as the time left until retirement shrinks.`);
    renderProjection(result);
    error.hidden = true;
    results.hidden = false;
    projection.hidden = false;
  } catch (cause) {
    error.textContent = cause.message;
    error.hidden = false;
    results.hidden = true;
    projection.hidden = true;
  }
}
form.addEventListener('input', update);
form.addEventListener('submit', (event) => event.preventDefault());
update();
