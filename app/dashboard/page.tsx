"use client";
import Link from "next/link";
import { useStore } from "@/components/Store";
import StageBadge from "@/components/Badge";
import { STEPS } from "@/lib/data";

export default function Dashboard() {
  const { reqs, creditsLeft, creditsTotal } = useStore();
  const attention = reqs.filter((r) => r.escalated || r.step === 1 || r.step === 2 || r.step === 6);
  const feed = reqs.flatMap((r) => r.activity.map((a) => ({ ...a, id: r.id }))).reverse().slice(0, 6);
  const open = reqs.filter((r) => r.step < 7).length;
  const inReview = reqs.filter((r) => r.step === 4 || r.step === 5).length;
  const shipped = reqs.filter((r) => r.step === 7).length;
  const blocking = reqs.reduce((n, r) => n + r.findings.filter((f) => f.blocking && !f.resolved).length, 0);
  const stats = [
    { label: "Open requests", value: open }, { label: "In AI review", value: inReview },
    { label: "Open blocking issues", value: blocking }, { label: "Shipped", value: shipped }, { label: "AI credits left", value: `${creditsLeft}/${creditsTotal}` },
  ];
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">From request to release, with humans approving the key steps.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <div className="text-sm text-slate-500">{s.label}</div>
            <div className="mt-1 text-3xl font-semibold text-slate-900">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="card mt-6 p-5">
        <div className="mb-4 font-medium text-slate-900">Delivery pipeline</div>
        <div className="grid grid-cols-4 gap-3 md:grid-cols-8">
          {STEPS.map((s, i) => (
            <div key={s} className="rounded-lg bg-slate-50 p-3 text-center">
              <div className="text-xl font-semibold text-brand-700">{reqs.filter((r) => r.step === i).length}</div>
              <div className="text-xs text-slate-500">{s}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-6 p-5">
        <div className="mb-3 font-medium text-slate-900">Needs your attention ({attention.length})</div>
        {!attention.length && <div className="text-sm text-slate-500">All clear.</div>}
        <div className="divide-y divide-slate-100">
          {attention.map((r) => (
            <Link key={r.id} href={`/requests/${r.id}`} className="flex items-center justify-between py-2.5 text-sm hover:bg-slate-50">
              <span><span className="text-slate-500">{r.id}</span> {r.title}</span>
              <span className="text-xs text-orange-700">{r.escalated ? "Circuit breaker, human needed" : r.step === 1 ? "Approve PRD" : r.step === 2 ? "Approve plan" : "Final approval"}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-medium text-slate-900">Recent requests</div>
            <Link href="/requests" className="text-sm text-brand-700 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {reqs.slice(0, 5).map((r) => (
              <Link key={r.id} href={`/requests/${r.id}`} className="flex items-center justify-between py-3 hover:bg-slate-50">
                <div><div className="text-sm font-medium text-slate-900">{r.title}</div><div className="text-xs text-slate-500">{r.id} · {r.owner} · {r.created}</div></div>
                <StageBadge step={r.step} />
              </Link>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <div className="mb-3 font-medium text-slate-900">Recent activity</div>
          <ul className="mb-5 space-y-2 text-xs text-slate-600">{feed.map((a, i) => <li key={i}><span className="font-medium text-slate-800">{a.id}</span> {a.text}</li>)}</ul>
          <div className="mb-3 font-medium text-slate-900">Human gates</div>
          <ul className="space-y-3 text-sm text-slate-600">
            <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-orange-500" />PRD approval</li>
            <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-orange-500" />Plan approval</li>
            <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-orange-500" />Hand-over after 3 review rounds</li>
            <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-orange-500" />Final release approval</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
