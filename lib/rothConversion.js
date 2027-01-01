"use strict";
/**
 * Roth Conversion Tax Planner — shared calculation engine.
 * Sample data only: illustrative tax rates and a sample bracket ceiling,
 * not IRS figures, tax advice, or financial advice. Money is integer cents.
 */
const cents = (dollars) => Math.round((Number(dollars) || 0) * 100);
const dollars = (c) => Math.round(c) / 100;

const DEFAULT_PLAN = {
  traditionalBalance: 400000,
  rothBalance: 60000,
  taxableBalance: 90000,
  conversionAmount: 80000,
  currentAge: 58,
  horizonYears: 20,
  growthRatePct: 6,
  otherTaxableIncome: 90000,
  bracketCeiling: 190000, // sample top of current bracket (illustrative)
  currentRatePct: 22,
  nextRatePct: 32,
  futureRatePct: 32,
  stateRatePct: 5,
  planYears: 5,
  rmdAge: 75,
  rmdDivisor: 24.6, // sample divisor, illustrative only
};

function normalize(input = {}) {
  const p = { ...DEFAULT_PLAN, ...input };
  const num = (v, min, max, dflt) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
  };
  return {
    traditionalBalance: num(p.traditionalBalance, 0, 1e8, DEFAULT_PLAN.traditionalBalance),
    rothBalance: num(p.rothBalance, 0, 1e8, DEFAULT_PLAN.rothBalance),
    taxableBalance: num(p.taxableBalance, 0, 1e8, DEFAULT_PLAN.taxableBalance),
    conversionAmount: num(p.conversionAmount, 0, 1e8, DEFAULT_PLAN.conversionAmount),
    currentAge: Math.round(num(p.currentAge, 18, 100, DEFAULT_PLAN.currentAge)),
    horizonYears: Math.round(num(p.horizonYears, 0, 50, DEFAULT_PLAN.horizonYears)),
    growthRatePct: num(p.growthRatePct, -10, 20, DEFAULT_PLAN.growthRatePct),
    otherTaxableIncome: num(p.otherTaxableIncome, 0, 1e8, DEFAULT_PLAN.otherTaxableIncome),
    bracketCeiling: num(p.bracketCeiling, 0, 1e8, DEFAULT_PLAN.bracketCeiling),
    currentRatePct: num(p.currentRatePct, 0, 60, DEFAULT_PLAN.currentRatePct),
    nextRatePct: num(p.nextRatePct, 0, 60, DEFAULT_PLAN.nextRatePct),
    futureRatePct: num(p.futureRatePct, 0, 60, DEFAULT_PLAN.futureRatePct),
    stateRatePct: num(p.stateRatePct, 0, 20, DEFAULT_PLAN.stateRatePct),
    planYears: Math.round(num(p.planYears, 1, 30, DEFAULT_PLAN.planYears)),
    rmdAge: Math.round(num(p.rmdAge, 60, 100, DEFAULT_PLAN.rmdAge)),
    rmdDivisor: num(p.rmdDivisor, 1, 100, DEFAULT_PLAN.rmdDivisor),
  };
}

/** Tax on a conversion: amount inside bracket room at current rate, excess at next rate, plus state. */
function conversionTax(plan, conversionDollars) {
  const room = Math.max(0, plan.bracketCeiling - plan.otherTaxableIncome);
  const inBracket = Math.min(conversionDollars, room);
  const overBracket = Math.max(0, conversionDollars - room);
  const federalC = cents(inBracket * plan.currentRatePct / 100 + overBracket * plan.nextRatePct / 100);
  const stateC = cents(conversionDollars * plan.stateRatePct / 100);
  return {
    bracketRoom: dollars(cents(room)),
    inBracket: dollars(cents(inBracket)),
    overBracket: dollars(cents(overBracket)),
    federalTax: dollars(federalC),
    stateTax: dollars(stateC),
    totalTax: dollars(federalC + stateC),
    effectiveRatePct: conversionDollars > 0
      ? Math.round(((federalC + stateC) / cents(conversionDollars)) * 10000) / 100 : 0,
  };
}

const grow = (amount, ratePct, years) => amount * Math.pow(1 + ratePct / 100, years);

/** After-tax wealth at a horizon for one path. Traditional money is haircut by the future rate. */
function pathWealth(plan, path, years) {
  const conv = Math.min(plan.conversionAmount, plan.traditionalBalance);
  const tax = conversionTax(plan, conv).totalTax;
  const g = plan.growthRatePct;
  let roth, trad, taxable;
  if (path === "convertOutside") {
    roth = plan.rothBalance + conv;
    trad = plan.traditionalBalance - conv;
    taxable = Math.max(0, plan.taxableBalance - tax);
  } else if (path === "convertInside") {
    roth = plan.rothBalance + Math.max(0, conv - tax);
    trad = plan.traditionalBalance - conv;
    // Sample early-withdrawal penalty on the withheld amount when under 59½.
    const penalty = plan.currentAge < 59.5 ? tax * 0.10 : 0;
    taxable = Math.max(0, plan.taxableBalance - penalty);
  } else { // noConvert
    roth = plan.rothBalance;
    trad = plan.traditionalBalance;
    taxable = plan.taxableBalance;
  }
  const rothGrown = grow(roth, g, years);
  const tradAfterTax = grow(trad, g, years) * (1 - plan.futureRatePct / 100);
  const taxableGrown = grow(taxable, g, years);
  return {
    path,
    rothAtHorizon: dollars(cents(rothGrown)),
    traditionalAfterTaxAtHorizon: dollars(cents(tradAfterTax)),
    taxableAtHorizon: dollars(cents(taxableGrown)),
    totalAfterTax: dollars(cents(rothGrown + tradAfterTax + taxableGrown)),
  };
}

function breakEvenYears(plan) {
  for (let y = 0; y <= 50; y++) {
    if (pathWealth(plan, "convertOutside", y).totalAfterTax >=
        pathWealth(plan, "noConvert", y).totalAfterTax) return y;
  }
  return null;
}

/** Convert up to bracket room each year; balance grows first each year after year 1 conversion. */
function multiYearPlan(plan) {
  let trad = plan.traditionalBalance, roth = plan.rothBalance, totalTax = 0, totalConverted = 0;
  const rows = [];
  for (let year = 1; year <= plan.planYears; year++) {
    const room = Math.max(0, plan.bracketCeiling - plan.otherTaxableIncome);
    const conv = Math.min(trad, room);
    const tax = conversionTax(plan, conv).totalTax;
    trad -= conv; roth += conv; totalTax += tax; totalConverted += conv;
    rows.push({ year, converted: dollars(cents(conv)), tax: dollars(cents(tax)),
      traditionalEnd: dollars(cents(trad)), rothEnd: dollars(cents(roth)) });
    trad = grow(trad, plan.growthRatePct, 1);
    roth = grow(roth, plan.growthRatePct, 1);
  }
  return { rows, totalConverted: dollars(cents(totalConverted)),
    totalTax: dollars(cents(totalTax)),
    traditionalRemaining: dollars(cents(trad)), rothAfterPlan: dollars(cents(roth)) };
}

function analyze(input = {}) {
  const plan = normalize(input);
  const conv = Math.min(plan.conversionAmount, plan.traditionalBalance);
  const tax = conversionTax(plan, conv);
  const paths = ["convertOutside", "convertInside", "noConvert"].map((p) => pathWealth(plan, p, plan.horizonYears));
  const best = [...paths].sort((a, b) => b.totalAfterTax - a.totalAfterTax)[0].path;
  const yearsToRmd = Math.max(0, plan.rmdAge - plan.currentAge);
  const tradAtRmdNoConvert = grow(plan.traditionalBalance, plan.growthRatePct, yearsToRmd);
  const tradAtRmdConvert = grow(plan.traditionalBalance - conv, plan.growthRatePct, yearsToRmd);
  const warnings = [];
  if (plan.conversionAmount > plan.traditionalBalance)
    warnings.push("Conversion capped at the traditional balance.");
  if (tax.overBracket > 0)
    warnings.push(`$${tax.overBracket.toLocaleString("en-US")} converts above the sample bracket ceiling and is taxed at the higher next rate.`);
  if (tax.totalTax > plan.taxableBalance)
    warnings.push("Taxable balance cannot cover the conversion tax if paid from outside.");
  if (plan.currentAge < 59.5)
    warnings.push("Under 59½ in this sample: withholding tax from the conversion itself can create a penalized distribution in real rules — paying from outside avoids that in the model.");
  if (plan.futureRatePct <= plan.currentRatePct)
    warnings.push("Future rate is not higher than today's rate, so converting wins only through tax-free growth on the outside tax payment, if at all.");
  return {
    plan,
    conversionApplied: dollars(cents(conv)),
    recommendedFillAmount: dollars(cents(Math.min(plan.traditionalBalance, tax.bracketRoom))),
    tax,
    paths,
    bestPath: best,
    convertOutsideAdvantage: dollars(cents(paths[0].totalAfterTax - paths[2].totalAfterTax)),
    breakEvenYears: breakEvenYears(plan),
    multiYear: multiYearPlan(plan),
    rmd: {
      yearsToRmd,
      firstRmdNoConvert: dollars(cents(tradAtRmdNoConvert / plan.rmdDivisor)),
      firstRmdAfterConversion: dollars(cents(tradAtRmdConvert / plan.rmdDivisor)),
    },
    warnings,
    disclaimer: "Sample data only — illustrative rates and bracket ceiling, not IRS figures, tax advice, or financial advice.",
  };
}

function sensitivity(input = {}) {
  const plan = normalize(input);
  const byFutureRate = [12, 22, 32, 37].map((rate) => {
    const p = { ...plan, futureRatePct: rate };
    return { futureRatePct: rate,
      advantage: dollars(cents(pathWealth(p, "convertOutside", p.horizonYears).totalAfterTax -
        pathWealth(p, "noConvert", p.horizonYears).totalAfterTax)),
      breakEvenYears: breakEvenYears(p) };
  });
  const byGrowth = [0, 4, 6, 10].map((rate) => {
    const p = { ...plan, growthRatePct: rate };
    return { growthRatePct: rate,
      advantage: dollars(cents(pathWealth(p, "convertOutside", p.horizonYears).totalAfterTax -
        pathWealth(p, "noConvert", p.horizonYears).totalAfterTax)) };
  });
  const byConversion = [25000, 50000, 100000, 150000].map((amount) => {
    const p = { ...plan, conversionAmount: amount };
    const a = analyze(p);
    return { conversionAmount: amount, totalTax: a.tax.totalTax,
      effectiveRatePct: a.tax.effectiveRatePct, advantage: a.convertOutsideAdvantage };
  });
  return { byFutureRate, byGrowth, byConversion };
}

function createStore() {
  let nextId = 1;
  const items = new Map();
  return {
    list: () => [...items.values()],
    add(name, plan) {
      const item = { id: nextId++, name: String(name || "Scenario").slice(0, 80),
        analysis: analyze(plan || {}) };
      items.set(item.id, item);
      return item;
    },
    remove: (id) => items.delete(Number(id)),
  };
}

module.exports = { DEFAULT_PLAN, normalize, conversionTax, pathWealth, breakEvenYears,
  multiYearPlan, analyze, sensitivity, createStore };
