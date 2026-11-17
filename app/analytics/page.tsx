import { ABLATION, RECALL } from "@/lib/data";

export default function Analytics() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-slate-900">Review analytics</h1>
      <p className="mt-1 text-sm text-slate-500">Results from our simulation study (30 seeded runs, synthetic benchmark of 210 pull requests). Simulated, not live data.</p>

      <div className="card mt-6 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">Config</th><th className="px-4 py-3">Reviewer context</th><th className="px-4 py-3">Precision</th><th className="px-4 py-3">Recall</th><th className="px-4 py-3">F1</th><th className="px-4 py-3">False alarms / PR</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ABLATION.map((a) => (
              <tr key={a.cfg}><td className="px-4 py-3 font-medium">{a.cfg}</td><td className="px-4 py-3">{a.ctx}</td><td className="px-4 py-3">{a.p.toFixed(2)}</td><td className="px-4 py-3">{a.r.toFixed(2)}</td><td className="px-4 py-3 font-medium text-brand-700">{a.f1.toFixed(2)}</td><td className="px-4 py-3">{a.fp.toFixed(2)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 font-medium text-slate-900">F1 by configuration</div>
          <div className="flex h-48 items-end gap-4">
            {ABLATION.map((a) => (
              <div key={a.cfg} className="flex flex-1 flex-col items-center">
                <div className="mb-1 text-xs font-medium text-slate-700">{a.f1.toFixed(2)}</div>
                <div className="w-full rounded-t-md bg-brand-700" style={{ height: `${a.f1 * 100 * 1.6}%`, opacity: 0.45 + a.f1 * 0.55 }} />
                <div className="mt-2 text-sm font-medium text-slate-700">{a.cfg}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <div className="mb-4 font-medium text-slate-900">Recall by defect type</div>
          <table className="w-full text-center text-xs">
            <thead><tr><th />{RECALL.cols.map((c) => <th key={c} className="px-1 pb-2 font-medium text-slate-500">{c}</th>)}</tr></thead>
            <tbody>
              {RECALL.rows.map((row) => (
                <tr key={row[0] as string}>
                  <td className="pr-2 font-medium text-slate-700">{row[0]}</td>
                  {row.slice(1).map((v, i) => (
                    <td key={i} className="p-0.5"><div className="rounded py-2 font-medium" style={{ background: `rgba(29,78,216,${0.1 + (v as number) * 0.8})`, color: (v as number) > 0.5 ? "#fff" : "#1e293b" }}>{(v as number).toFixed(2)}</div></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">Last column is a defect type never used to set parameters.</p>
        </div>
      </div>
    </div>
  );
}
