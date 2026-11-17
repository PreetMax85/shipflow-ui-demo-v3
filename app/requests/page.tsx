"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/components/Store";
import StageBadge from "@/components/Badge";
import { STEPS } from "@/lib/data";

export default function Requests() {
  const { reqs, add } = useStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [q, setQ] = useState("");
  const [stage, setStage] = useState(-1);
  const router = useRouter();
  const rows = useMemo(() => reqs.filter((r) => (stage < 0 || r.step === stage) && (r.title + r.id + r.owner).toLowerCase().includes(q.toLowerCase())), [reqs, q, stage]);
  const csv = () => {
    const head = "id,title,priority,owner,stage,review_rounds,created";
    const body = rows.map((r) => [r.id, `"${r.title.replace(/"/g, '""')}"`, r.priority, r.owner, STEPS[r.step], r.round, r.created].join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([head + "\n" + body], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "shipflow-requests.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Requests</h1>
          <p className="mt-1 text-sm text-slate-500">Every feature request and where it stands.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(!open)}>+ New request</button>
      </div>

      {open && (
        <div className="card mt-5 p-5">
          <div className="grid gap-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Feature title"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} placeholder="Describe what you want in plain language"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
            <div className="flex gap-2">
              <button className="btn btn-primary" disabled={!title.trim()}
                onClick={() => { const id = add(title.trim(), desc.trim()); setTitle(""); setDesc(""); setOpen(false); router.push(`/requests/${id}`); }}>Generate PRD</button>
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search requests" className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
        <select value={stage} onChange={(e) => setStage(Number(e.target.value))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value={-1}>All stages</option>{STEPS.map((x, i) => <option key={x} value={i}>{x}</option>)}
        </select>
        <button className="btn btn-ghost ml-auto" onClick={csv}>Export CSV</button>
      </div>
      <div className="card mt-3 overflow-x-auto">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">ID</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Pri.</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Stage</th><th className="px-4 py-3">Review rounds</th><th className="px-4 py-3">Created</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-500">{r.id}</td>
                <td className="px-4 py-3"><Link href={`/requests/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.title}</Link></td>
                <td className="px-4 py-3 text-xs font-medium">{r.priority ?? "P1"}</td><td className="px-4 py-3">{r.owner}</td>
                <td className="px-4 py-3"><StageBadge step={r.step} /></td>
                <td className="px-4 py-3">{r.rounds.length} / 3</td>
                <td className="px-4 py-3 text-slate-500">{r.created}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div className="p-6 text-center text-sm text-slate-500">No requests match.</div>}
      </div>
    </div>
  );
}
