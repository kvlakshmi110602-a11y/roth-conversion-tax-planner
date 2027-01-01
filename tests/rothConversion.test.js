"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, sensitivity, conversionTax, normalize, createStore } = require("../lib/rothConversion");

test("default bracket room and fill amount", () => {
  const a = analyze({});
  assert.equal(a.tax.bracketRoom, 100000);
  assert.equal(a.recommendedFillAmount, 100000);
});
test("default conversion tax splits federal and state", () => {
  const a = analyze({});
  assert.equal(a.tax.federalTax, 17600);
  assert.equal(a.tax.stateTax, 4000);
  assert.equal(a.tax.totalTax, 21600);
  assert.equal(a.tax.effectiveRatePct, 27);
});
test("amount over bracket ceiling taxed at next rate", () => {
  const t = conversionTax(normalize({}), 150000);
  assert.equal(t.inBracket, 100000);
  assert.equal(t.overBracket, 50000);
  assert.equal(t.totalTax, 45500);
});
test("conversion capped at traditional balance with warning", () => {
  const a = analyze({ conversionAmount: 999999 });
  assert.equal(a.conversionApplied, 400000);
  assert.ok(a.warnings.some(w => w.includes("capped")));
});
test("converting beats not converting when future rate is higher", () => {
  const a = analyze({});
  assert.equal(a.bestPath, "convertOutside");
  assert.ok(a.convertOutsideAdvantage > 12000);
  assert.equal(a.breakEvenYears, 0);
});
test("converting loses when future rate is lower, never breaks even", () => {
  const a = analyze({ futureRatePct: 12 });
  assert.ok(a.convertOutsideAdvantage < 0);
  assert.equal(a.breakEvenYears, null);
});
test("paying tax from inside costs the sample penalty under 59.5", () => {
  const a = analyze({});
  const outside = a.paths[0].totalAfterTax, inside = a.paths[1].totalAfterTax;
  assert.ok(outside > inside);
  const older = analyze({ currentAge: 62 });
  assert.equal(older.paths[0].totalAfterTax, older.paths[1].totalAfterTax);
});
test("multi-year plan converts bracket room each year until empty", () => {
  const a = analyze({});
  assert.equal(a.multiYear.rows.length, 5);
  assert.equal(a.multiYear.rows[0].converted, 100000);
  assert.equal(a.multiYear.traditionalRemaining, 0);
  assert.ok(a.multiYear.totalTax > 0);
});
test("conversion lowers the sample first RMD", () => {
  const a = analyze({});
  assert.ok(a.rmd.firstRmdAfterConversion < a.rmd.firstRmdNoConvert);
  assert.equal(a.rmd.yearsToRmd, 17);
});
test("warnings flag over-bracket and low future rate", () => {
  assert.ok(analyze({ conversionAmount: 150000 }).warnings.some(w => w.includes("above the sample bracket")));
  assert.ok(analyze({ futureRatePct: 22 }).warnings.some(w => w.includes("Future rate")));
});
test("sensitivity: advantage rises with future rate and growth", () => {
  const s = sensitivity({});
  assert.ok(s.byFutureRate[3].advantage > s.byFutureRate[0].advantage);
  assert.ok(s.byGrowth[3].advantage > s.byGrowth[0].advantage);
  assert.equal(s.byConversion.length, 4);
});
test("invalid inputs are clamped, store saves and deletes", () => {
  const a = analyze({ traditionalBalance: -5, growthRatePct: "x" });
  assert.equal(a.plan.traditionalBalance, 0);
  const store = createStore();
  const item = store.add("Base", {});
  assert.equal(store.list().length, 1);
  assert.equal(store.remove(item.id), true);
  assert.equal(store.list().length, 0);
});
