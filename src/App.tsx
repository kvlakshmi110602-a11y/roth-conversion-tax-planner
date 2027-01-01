import React from "react";
import { RothConversionPlanner } from "./components/RothConversionPlanner";
import type { RothPlan } from "./types";

const defaultPlan: RothPlan = {
  traditionalBalance: 400000, rothBalance: 60000, taxableBalance: 90000,
  conversionAmount: 80000, currentAge: 58, horizonYears: 20, growthRatePct: 6,
  otherTaxableIncome: 90000, bracketCeiling: 190000, currentRatePct: 22,
  nextRatePct: 32, futureRatePct: 32, stateRatePct: 5, planYears: 5,
  rmdAge: 75, rmdDivisor: 24.6,
};

export default function App() {
  return (
    <main>
      <h1>Venkata Lakshmi Kothapalli — Full Stack Developer</h1>
      <RothConversionPlanner initial={defaultPlan} />
    </main>
  );
}
