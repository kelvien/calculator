export function calculateFire(inputs) {
  const { age, retirementAge, savings, monthlyContribution, annualSpending,
    investmentReturn, inflation, withdrawalRate } = inputs;
  if (!Object.values(inputs).every(Number.isFinite) ||
      age < 0 || retirementAge <= age || retirementAge > 120 ||
      savings < 0 || monthlyContribution < 0 || annualSpending <= 0 ||
      investmentReturn <= -100 || inflation <= -100 ||
      withdrawalRate <= 0 || withdrawalRate > 100) {
    throw new Error('Enter valid amounts and a retirement age greater than your current age (up to 120). Returns and inflation must exceed -100%; the withdrawal rate must be between 0 and 100%.');
  }
  const years = retirementAge - age;
  const realGrowth = (1 + investmentReturn / 100) / (1 + inflation / 100);
  const monthlyRate = Math.expm1(Math.log(realGrowth) / 12);
  const target = annualSpending / (withdrawalRate / 100);
  const coastTarget = target / realGrowth ** years;
  const balanceAt = (months) => {
    const growth = Math.exp(months * Math.log1p(monthlyRate));
    const deposits = monthlyRate === 0
      ? monthlyContribution * months
      : monthlyContribution * Math.expm1(months * Math.log1p(monthlyRate)) / monthlyRate;
    return savings * growth + deposits;
  };
  let fullMonths = null;
  if (savings >= target) {
    fullMonths = 0;
  } else if (monthlyRate === 0) {
    if (monthlyContribution > 0) {
      fullMonths = Math.ceil((target - savings) / monthlyContribution);
    }
  } else if (monthlyRate > 0 || (monthlyContribution > -monthlyRate * target)) {
    const denominator = savings + monthlyContribution / monthlyRate;
    if (denominator !== 0) {
      const months = Math.log1p((target - savings) / denominator) / Math.log1p(monthlyRate);
      if (Number.isFinite(months) && months >= 0) fullMonths = Math.ceil(months);
    }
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
