import { calculateFire } from './calculator.mjs';

const form = document.querySelector('#calculator');
const results = document.querySelector('#results');
const error = document.querySelector('#error');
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
function update() {
  try {
    const inputs = {};
    for (const input of form.querySelectorAll('input')) {
      if (!input.validity.valid) throw new Error(`Check ${input.parentElement.firstChild.textContent.trim()}: enter a number within the allowed range.`);
      inputs[input.name] = input.valueAsNumber;
    }
    const result = calculateFire(inputs);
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
    error.hidden = true;
    results.hidden = false;
  } catch (cause) {
    error.textContent = cause.message;
    error.hidden = false;
    results.hidden = true;
  }
}
form.addEventListener('input', update);
form.addEventListener('submit', (event) => event.preventDefault());
update();
