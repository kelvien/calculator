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
