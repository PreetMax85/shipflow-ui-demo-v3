"use client";
import { useMemo, useState } from "react";
import { ABLATION } from "@/lib/data";

// Small in-browser Monte Carlo of the review loop, using the paper's parameters. Illustrative only.
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function simulate(recall: number, K: number, fixP: number, regP: number, n: number, seed: number) {
  const r = rng(seed); const dist = new Array(K + 2).fill(0); let escal = 0, rounds = 0, residual = 0;
  for (let p = 0; p < n; p++) {
    let defects = 1 + (r() < 0.3 ? 1 : 0), t = 0, done = false;
    while (t < K) {
      t++;
      let found = 0; for (let d = 0; d < defects; d++) if (r() < recall) found++;
      if (found === 0) { done = true; break; }
      let fixed = 0; for (let d = 0; d < found; d++) if (r() < fixP) fixed++;
      defects = defects - fixed + (r() < regP * found ? 1 : 0);
    }
    rounds += t; residual += defects;
    if (!done) { escal++; dist[K + 1]++; } else dist[t]++;
  }
  return { escalation: escal / n, meanRounds: rounds / n, residual: residual / n, dist };
}
function Slider({ label, v, set, min, max, step }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step: number }) {
  return <label className="block text-sm"><span className="flex justify-between text-slate-700">{label}<span className="font-medium">{v}</span></span>
    <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} className="mt-1 w-full" /></label>;
}
export default function Simulator() {
  const [cfg, setCfg] = useState(3);
  const [K, setK] = useState(3);
  const [fixP, setFixP] = useState(0.75);
  const [regP, setRegP] = useState(0.05);
  const [seed, setSeed] = useState(1000);
  const a = ABLATION[cfg];
  const res = useMemo(() => simulate(a.r, K, fixP, regP, 5000, seed), [a.r, K, fixP, regP, seed]);
  const max = Math.max(...res.dist);
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-slate-900">Review simulator</h1>
      <p className="mt-1 text-sm text-slate-500">Play with the review loop parameters from our paper. 5,000 simulated pull requests per run, computed in your browser. Illustrative, not live data.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card space-y-4 p-5">
          <label className="block text-sm text-slate-700">Reviewer context
            <select value={cfg} onChange={(e) => setCfg(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              {ABLATION.slice(0, 4).map((x, i) => <option key={x.cfg} value={i}>{x.cfg}: {x.ctx} (recall {x.r.toFixed(2)})</option>)}
            </select></label>
          <Slider label="Round cap K" v={K} set={setK} min={1} max={6} step={1} />
          <Slider label="Fix success rate" v={fixP} set={setFixP} min={0.3} max={1} step={0.05} />
          <Slider label="Regression rate per fix" v={regP} set={setRegP} min={0} max={0.3} step={0.01} />
          <button className="btn btn-ghost w-full" onClick={() => setSeed(Math.floor(Math.random() * 1e6))}>Re-roll random seed</button>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            {[["Escalated to human", (res.escalation * 100).toFixed(1) + "%"], ["Mean review rounds", res.meanRounds.toFixed(2)], ["Defects left per PR", res.residual.toFixed(2)]].map(([l, v]) => (
              <div key={l} className="card p-4"><div className="text-sm text-slate-500">{l}</div><div className="mt-1 text-3xl font-semibold text-slate-900">{v}</div></div>
            ))}
          </div>
          <div className="card p-5">
            <div className="mb-3 font-medium text-slate-900">How pull requests end</div>
            <div className="flex h-44 items-end gap-3">
              {res.dist.slice(1).map((c, i) => {
                const esc = i === K; const label = esc ? "Escalated" : `Clean after ${i + 1}`;
                return (
                  <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center">
                    <div className="mb-1 text-xs text-slate-600">{((c / 5000) * 100).toFixed(0)}%</div>
                    <div className="relative w-full flex-1"><div data-chart-bar className={`absolute bottom-0 w-full rounded-t-md ${esc ? "bg-orange-500" : "bg-brand-700"}`} style={{ height: `${max ? (c / max) * 100 : 0}%` }} /></div>
                    <div className="mt-2 text-center text-[11px] text-slate-500">{label}</div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-slate-500">Lower K escalates more PRs to humans. Higher K spends more AI credits per PR. Compare context A vs D to see why context matters more than the loop.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
