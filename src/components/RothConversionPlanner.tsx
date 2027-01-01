import React, { useState } from "react";
import type { RothAnalysis, RothPlan } from "../types";

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

/** Source-only React mirror of the demo page; not wired to a build tool. */
export function RothConversionPlanner({ initial }: { initial: RothPlan }) {
  const [plan, setPlan] = useState<RothPlan>(initial);
  const [result, setResult] = useState<RothAnalysis | null>(null);

  async function analyze() {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(plan),
    });
    const data = await res.json();
    setResult(data.analysis as RothAnalysis);
  }

  return (
    <section aria-labelledby="roth-heading">
      <h2 id="roth-heading">Roth Conversion Tax Planner</h2>
      <p>Sample data only — illustrative rates, not tax or financial advice.</p>
      <label htmlFor="conversion">Conversion amount ($)</label>
      <input
        id="conversion"
        type="number"
        value={plan.conversionAmount}
        onChange={(e) => setPlan({ ...plan, conversionAmount: Number(e.target.value) })}
      />
      <button type="button" onClick={analyze}>Analyze conversion</button>
      {result && (
        <div aria-live="polite">
          <p>Bracket room {money(result.tax.bracketRoom)} · tax {money(result.tax.totalTax)}</p>
          <ul>
            {result.paths.map((p) => (
              <li key={p.path}>{p.path}: {money(p.totalAfterTax)} after tax</li>
            ))}
          </ul>
          {result.warnings.map((w) => <p key={w}>{w}</p>)}
        </div>
      )}
    </section>
  );
}
