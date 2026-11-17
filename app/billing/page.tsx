"use client";
import { useState } from "react";
import { PLANS, PlanName } from "@/lib/data";
import { useStore } from "@/components/Store";

export default function Billing() {
  const { plan, used, creditsTotal, creditsLeft, ledger, setPlan, topUp } = useStore();
  const [pay, setPay] = useState<null | { kind: "plan"; p: PlanName } | { kind: "pack" }>(null);
  const [state, setState] = useState<"idle" | "processing">("idle");
  const pct = Math.min(100, (used / creditsTotal) * 100);
  const confirm = () => {
    setState("processing");
    setTimeout(() => { if (pay?.kind === "plan") setPlan(pay.p); else topUp(20); setPay(null); setState("idle"); }, 1400);
  };
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-slate-900">Plans &amp; credits</h1>
      <p className="mt-1 text-sm text-slate-500">Each AI review round consumes one workspace credit. Payments are a Razorpay-style mock, no real charge.</p>

      <div className="card mt-6 p-5">
        <div className="flex items-center justify-between text-sm"><span className="font-medium text-slate-900">Credits used ({plan} plan)</span><span className="text-slate-500">{used} of {creditsTotal === 9999 ? "unlimited" : creditsTotal} · {creditsLeft} left</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-2 ${pct > 80 ? "bg-rose-500" : "bg-brand-700"}`} style={{ width: `${pct}%` }} /></div>
        <button className="btn btn-ghost mt-4" onClick={() => setPay({ kind: "pack" })}>Buy 20-review pack</button>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className={`card p-6 ${p.hot ? "border-brand-500 ring-2 ring-brand-100" : ""}`}>
            <div className="flex items-center justify-between"><div className="text-lg font-semibold text-slate-900">{p.name}</div>{p.hot && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">Popular</span>}</div>
            <div className="mt-2 text-3xl font-semibold text-slate-900">{p.price === "0" ? "Free" : p.price}</div>
            <div className="mt-3 text-sm text-slate-600">{p.credits} · {p.repos}</div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">{p.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
            <button disabled={plan === p.name} onClick={() => setPay({ kind: "plan", p: p.name as PlanName })} className={`btn mt-6 w-full ${p.hot ? "btn-primary" : "btn-ghost"}`}>{plan === p.name ? "Current plan" : p.name === "Free" ? "Downgrade" : "Upgrade"}</button>
          </div>
        ))}
      </div>

      <div className="card mt-6 p-5">
        <div className="mb-3 font-medium text-slate-900">Credit ledger</div>
        <div className="divide-y divide-slate-100 text-sm">
          {ledger.slice(0, 12).map((l) => (
            <div key={l.id} className="flex justify-between py-2"><span className="text-slate-700">{l.text} <span className="text-xs text-slate-400">{l.at}</span></span><span className={l.delta > 0 ? "text-emerald-700" : "text-slate-600"}>{l.delta > 0 ? "+" : ""}{l.delta}</span></div>
          ))}
        </div>
      </div>

      {pay && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <div className="text-xs uppercase tracking-wide text-slate-400">Test checkout (mock)</div>
            <div className="mt-1 text-lg font-semibold text-slate-900">{pay.kind === "plan" ? `${pay.p} plan` : "20-review pack"}</div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="rounded-lg border border-slate-300 px-3 py-2 text-slate-500">4111 1111 1111 1111</div>
              <div className="grid grid-cols-2 gap-2"><div className="rounded-lg border border-slate-300 px-3 py-2 text-slate-500">12 / 30</div><div className="rounded-lg border border-slate-300 px-3 py-2 text-slate-500">123</div></div>
            </div>
            <button className="btn btn-primary mt-5 w-full" disabled={state === "processing"} onClick={confirm}>{state === "processing" ? "Processing…" : "Pay (test)"}</button>
            <button className="btn btn-ghost mt-2 w-full" disabled={state === "processing"} onClick={() => setPay(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
