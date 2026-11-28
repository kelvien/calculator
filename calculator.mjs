export function calculateFire(inputs, { changeContribution = false, contributionChangeAge, newMonthlyContribution = 0 } = {}) {
  const { age, retirementAge, savings, monthlyContribution, annualSpending,
    investmentReturn, inflation, withdrawalRate } = inputs;
  if (!Object.values(inputs).every(Number.isFinite) ||
      age < 0 || retirementAge <= age || retirementAge > 120 ||
      savings < 0 || monthlyContribution < 0 || annualSpending <= 0 ||
      investmentReturn <= -100 || inflation <= -100 ||
      withdrawalRate <= 0 || withdrawalRate > 100) {
    throw new Error('Enter valid amounts and a retirement age greater than your current age (up to 120). Returns and inflation must exceed -100%; the withdrawal rate must be between 0 and 100%.');
  }
  if (typeof changeContribution !== 'boolean' ||
      (changeContribution && (!Number.isInteger(contributionChangeAge) ||
        contributionChangeAge < age || contributionChangeAge > 120 ||
        !Number.isFinite(newMonthlyContribution) || newMonthlyContribution < 0))) {
    throw new Error('Choose a whole-number contribution change age between your current age and 120, and a valid non-negative new monthly contribution.');
  }
  const years = retirementAge - age;
  const realGrowth = (1 + investmentReturn / 100) / (1 + inflation / 100);
  const monthlyRate = Math.expm1(Math.log(realGrowth) / 12);
  const target = annualSpending / (withdrawalRate / 100);
  const coastTarget = target / realGrowth ** years;
  const growBalance = (balance, contribution, months) => {
    const growth = Math.exp(months * Math.log1p(monthlyRate));
    const deposits = monthlyRate === 0
      ? contribution * months
      : contribution * Math.expm1(months * Math.log1p(monthlyRate)) / monthlyRate;
    return balance * growth + deposits;
  };
  const monthsToTarget = (balance, contribution) => {
    if (balance >= target) return 0;
    if (monthlyRate === 0) {
      return contribution > 0 ? Math.ceil((target - balance) / contribution) : null;
    }
    if (monthlyRate > 0 || contribution > -monthlyRate * target) {
      const denominator = balance + contribution / monthlyRate;
      if (denominator !== 0) {
        const months = Math.log1p((target - balance) / denominator) / Math.log1p(monthlyRate);
        if (Number.isFinite(months) && months >= 0) return Math.ceil(months);
      }
    }
    return null;
  };
  const originalBalanceAt = (months) => growBalance(savings, monthlyContribution, months);
  let fullMonths = monthsToTarget(savings, monthlyContribution);
  const switchMonth = changeContribution ? (contributionChangeAge - age) * 12 : null;
  const switchBalance = switchMonth === null ? null : originalBalanceAt(switchMonth);
  const balanceAt = (months) => switchMonth !== null && months > switchMonth
    ? growBalance(switchBalance, newMonthlyContribution, months - switchMonth)
    : originalBalanceAt(months);
  if (switchMonth !== null && (fullMonths === null || fullMonths > switchMonth)) {
    const remainingMonths = monthsToTarget(switchBalance, newMonthlyContribution);
    fullMonths = remainingMonths === null ? null : switchMonth + remainingMonths;
  }
  let coastMonths = null;
  const retirementMonths = years * 12;
  for (let month = 0; month <= retirementMonths; month++) {
    if (balanceAt(month) * realGrowth ** ((retirementMonths - month) / 12) >= target) {
      coastMonths = month;
      break;
    }
  }
  const retirementBalance = balanceAt(retirementMonths);
  const projectionAt = (year) => ({
    age: age + year,
    balance: balanceAt(year * 12),
    coastTarget: target / realGrowth ** (years - year),
  });
  const yearlyProjection = [];
  for (let year = 0; year < years; year++) yearlyProjection.push(projectionAt(year));
  yearlyProjection.push(projectionAt(years));
  const result = { target, coastTarget, fullMonths, coastMonths, retirementBalance,
    realReturn: (realGrowth - 1) * 100, yearlyProjection };
  if (![target, coastTarget, retirementBalance, result.realReturn,
    ...yearlyProjection.flatMap((point) => [point.balance, point.coastTarget])].every(Number.isFinite)) {
    throw new Error('These assumptions produce values too large to calculate. Use less extreme rates or a shorter time horizon.');
  }
  return result;
}
