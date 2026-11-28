import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFire } from './calculator.mjs';

const defaults = {
  age: 30, retirementAge: 60, savings: 100000, monthlyContribution: 1500,
  annualSpending: 40000, investmentReturn: 7, inflation: 2.5, withdrawalRate: 4,
};

test('uses real returns for the current Coast FIRE threshold', () => {
  const result = calculateFire(defaults);
  assert.equal(result.target, 1000000);
  assert.ok(Math.abs(result.coastTarget - 1000000 / (1.07 / 1.025) ** 30) < 0.000001);
  assert.ok(result.coastMonths > 0 && result.coastMonths < result.fullMonths);
  assert.ok(result.retirementBalance > result.target);
});

test('zero real return uses linear contributions and reports unreachable milestones', () => {
  const result = calculateFire({ ...defaults, investmentReturn: 2.5 });
  assert.equal(result.fullMonths, 600);
  assert.equal(result.coastMonths, null);
  assert.equal(result.retirementBalance, 640000);
  assert.equal(calculateFire({ ...defaults, investmentReturn: 2.5, monthlyContribution: 0 }).fullMonths, null);
});

test('already funded milestones need no further contributions', () => {
  const full = calculateFire({ ...defaults, savings: 1000000, monthlyContribution: 0 });
  assert.equal(full.fullMonths, 0);
  assert.equal(full.coastMonths, 0);
  const coast = calculateFire({ ...defaults, savings: 300000, monthlyContribution: 0 });
  assert.equal(coast.coastMonths, 0);
  assert.ok(coast.fullMonths > 0);
});

test('negative real returns distinguish reachable targets from the savings ceiling', () => {
  const unreachable = calculateFire({ ...defaults, investmentReturn: 0, inflation: 5, monthlyContribution: 0 });
  assert.equal(unreachable.fullMonths, null);
  assert.equal(unreachable.coastMonths, null);
  const reachable = calculateFire({ ...defaults, investmentReturn: 0, inflation: 5, monthlyContribution: 10000 });
  assert.ok(reachable.fullMonths > 0);
  assert.ok(reachable.coastMonths > 0);
});

test('full FIRE rounds up to the first funded month', () => {
  const result = calculateFire(defaults);
  const r = (1.07 / 1.025) ** (1 / 12) - 1;
  const balance = (m) => defaults.savings * (1 + r) ** m +
    defaults.monthlyContribution * ((1 + r) ** m - 1) / r;
  assert.ok(balance(result.fullMonths) >= result.target);
  assert.ok(balance(result.fullMonths - 1) < result.target);
  const terminal = (m) => balance(m) * (1 + r) ** (360 - m);
  assert.ok(terminal(result.coastMonths) >= result.target);
  assert.ok(terminal(result.coastMonths - 1) < result.target);
});

test('invalid inputs are rejected explicitly', () => {
  for (const override of [
    { retirementAge: 30 }, { savings: -1 }, { annualSpending: 0 },
    { inflation: -100 }, { withdrawalRate: 0 }, { monthlyContribution: NaN },
  ]) assert.throws(() => calculateFire({ ...defaults, ...override }));
});

test('yearly projection includes today and retirement with consistent thresholds', () => {
  const result = calculateFire(defaults);
  assert.equal(result.yearlyProjection.length, 31);
  assert.deepEqual(result.yearlyProjection[0], {
    age: 30, balance: defaults.savings, coastTarget: result.coastTarget,
  });
  assert.deepEqual(result.yearlyProjection.at(-1), {
    age: 60, balance: result.retirementBalance, coastTarget: result.target,
  });
  for (const [index, point] of result.yearlyProjection.entries()) {
    assert.equal(point.age, defaults.age + index);
    const next = result.yearlyProjection[index + 1];
    if (next) {
      assert.ok(next.balance > point.balance);
      assert.ok(next.coastTarget > point.coastTarget);
    }
  }
});

test('yearly balances match monthly contribution growth across different real returns', () => {
  for (const investmentReturn of [2.5, 7, 0]) {
    const result = calculateFire({ ...defaults, investmentReturn });
    const monthlyGrowth = ((1 + investmentReturn / 100) / 1.025) ** (1 / 12);
    let balance = defaults.savings;
    for (let month = 1; month <= 360; month++) {
      balance = balance * monthlyGrowth + defaults.monthlyContribution;
      if (month % 12 === 0) {
        assert.ok(Math.abs(result.yearlyProjection[month / 12].balance - balance) < 0.000001);
      }
    }
  }
});

test('short and fractional horizons include the exact retirement endpoint once', () => {
  for (const retirementAge of [31, 32.5, 30.5]) {
    const result = calculateFire({ ...defaults, retirementAge });
    assert.equal(result.yearlyProjection[0].age, 30);
    assert.equal(result.yearlyProjection.at(-1).age, retirementAge);
    assert.equal(result.yearlyProjection.at(-1).balance, result.retirementBalance);
    assert.equal(result.yearlyProjection.filter((point) => point.age === retirementAge).length, 1);
  }
});

test('disabled contribution change preserves every existing result', () => {
  assert.deepEqual(
    calculateFire(defaults, { changeContribution: false, contributionChangeAge: NaN, newMonthlyContribution: NaN }),
    calculateFire(defaults),
  );
});

test('chosen change age drives yearly balances and both milestone timelines', () => {
  for (const newMonthlyContribution of [0, 500, 3000]) {
    const result = calculateFire(defaults, { changeContribution: true, contributionChangeAge: 40, newMonthlyContribution });
    const growth = (1.07 / 1.025) ** (1 / 12);
    let balance = defaults.savings;
    let fullMonths = null;
    let coastMonths = null;
    for (let month = 1; month <= Math.max(360, result.fullMonths); month++) {
      balance = balance * growth + (month <= 120 ? defaults.monthlyContribution : newMonthlyContribution);
      if (fullMonths === null && balance >= result.target) fullMonths = month;
      if (coastMonths === null && month <= 360 && balance * growth ** (360 - month) >= result.target) coastMonths = month;
      if (month % 12 === 0 && month <= 360) {
        assert.ok(Math.abs(balance - result.yearlyProjection[month / 12].balance) < 0.000001);
      }
      if (month === 360) assert.ok(Math.abs(balance - result.retirementBalance) < 0.000001);
    }
    assert.equal(result.fullMonths, fullMonths);
    assert.equal(result.coastMonths, coastMonths);
    assert.equal(result.yearlyProjection.at(-1).balance, result.retirementBalance);
  }
});

test('current age switches immediately for zero and negative real returns', () => {
  const zero = calculateFire({ ...defaults, savings: 1000000, investmentReturn: 2.5 }, {
    changeContribution: true, contributionChangeAge: 30, newMonthlyContribution: 100,
  });
  assert.equal(zero.coastMonths, 0);
  assert.equal(zero.fullMonths, 0);
  assert.equal(zero.retirementBalance, 1036000);
  const declining = calculateFire({ ...defaults, savings: 5000000, investmentReturn: 0, monthlyContribution: 10000 }, {
    changeContribution: true, contributionChangeAge: 30, newMonthlyContribution: 0,
  });
  assert.equal(declining.coastMonths, 0);
  assert.equal(declining.fullMonths, 0);
  assert.ok(Math.abs(declining.retirementBalance - 5000000 / 1.025 ** 30) < 0.000001);
});

test('contributions change even when Coast FIRE is never reached', () => {
  const inputs = { ...defaults, investmentReturn: 2.5 };
  const baseline = calculateFire(inputs);
  assert.equal(baseline.coastMonths, null);
  const result = calculateFire(inputs, {
    changeContribution: true, contributionChangeAge: 40, newMonthlyContribution: 0,
  });
  assert.equal(result.coastMonths, null);
  assert.equal(result.fullMonths, null);
  assert.equal(result.retirementBalance, 280000);
});

test('enabled change requires a valid age and non-negative finite contribution', () => {
  for (const override of [
    { newMonthlyContribution: -1 }, { newMonthlyContribution: NaN },
    { newMonthlyContribution: Infinity }, { contributionChangeAge: 29 },
    { contributionChangeAge: 121 }, { contributionChangeAge: 40.5 },
    { contributionChangeAge: NaN },
  ]) {
    assert.throws(() => calculateFire(defaults, {
      changeContribution: true, contributionChangeAge: 40, newMonthlyContribution: 500, ...override,
    }));
  }
});

test('being already Coast FIRE does not trigger the change before the chosen age', () => {
  const inputs = { ...defaults, savings: 300000 };
  const result = calculateFire(inputs, {
    changeContribution: true, contributionChangeAge: 45, newMonthlyContribution: 0,
  });
  assert.equal(result.coastMonths, 0);
  const baseline = calculateFire(inputs);
  assert.deepEqual(result.yearlyProjection.slice(0, 16), baseline.yearlyProjection.slice(0, 16));
  assert.ok(result.retirementBalance < baseline.retirementBalance);
});

test('change at or after retirement preserves graph but can change later full FIRE', () => {
  const inputs = { ...defaults, investmentReturn: 2.5 };
  const baseline = calculateFire(inputs);
  for (const contributionChangeAge of [60, 65]) {
    const result = calculateFire(inputs, {
      changeContribution: true, contributionChangeAge, newMonthlyContribution: 1000,
    });
    assert.deepEqual(result.yearlyProjection, baseline.yearlyProjection);
    assert.equal(result.retirementBalance, baseline.retirementBalance);
    const switchMonths = (contributionChangeAge - inputs.age) * 12;
    const switchBalance = inputs.savings + switchMonths * inputs.monthlyContribution;
    assert.equal(result.fullMonths, switchMonths + Math.ceil((result.target - switchBalance) / 1000));
  }
  const alreadyFull = calculateFire({ ...defaults, savings: 1000000 }, {
    changeContribution: true, contributionChangeAge: 45, newMonthlyContribution: 0,
  });
  assert.equal(alreadyFull.fullMonths, 0);
});
