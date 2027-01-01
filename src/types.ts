export interface RothPlan {
  traditionalBalance: number;
  rothBalance: number;
  taxableBalance: number;
  conversionAmount: number;
  currentAge: number;
  horizonYears: number;
  growthRatePct: number;
  otherTaxableIncome: number;
  bracketCeiling: number;
  currentRatePct: number;
  nextRatePct: number;
  futureRatePct: number;
  stateRatePct: number;
  planYears: number;
  rmdAge: number;
  rmdDivisor: number;
}

export interface PathResult {
  path: "convertOutside" | "convertInside" | "noConvert";
  rothAtHorizon: number;
  traditionalAfterTaxAtHorizon: number;
  taxableAtHorizon: number;
  totalAfterTax: number;
}

export interface RothAnalysis {
  conversionApplied: number;
  recommendedFillAmount: number;
  tax: { bracketRoom: number; totalTax: number; effectiveRatePct: number; overBracket: number };
  paths: PathResult[];
  bestPath: string;
  convertOutsideAdvantage: number;
  breakEvenYears: number | null;
  warnings: string[];
}
