"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/components/Store";
import { STEPS, CAP, ABLATION, SEED_MEMBERS } from "@/lib/data";
import { DIFFS, fallbackDiff } from "@/lib/diffs";

const TABS = ["PRD", "Tasks", "Pull request", "AI review", "Activity"] as const;
const cfgFor = (c: { prd: boolean; tasks: boolean; memory: boolean }) =>
  !c.prd ? ABLATION[0] : !c.tasks ? ABLATION[1] : !c.memory ? ABLATION[2] : ABLATION[3];

export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  const { reqs, update, fix, approve, openPR, human, genTasks, addTask, moveTask, toggleCtx, comment, creditsLeft, rules, setMeta, remove, members } = s;
  const router = useRouter();
  const [auto, setAuto] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("PRD");
  const [newTask, setNewTask] = useState("");
  const [note, setNote] = useState("");
  const r = reqs.find((x) => x.id === id);
  useEffect(() => {
    if (!auto || !r) return;
    const stuck = r.step !== 4 || r.escalated || !r.findings.some((f) => f.blocking && !f.resolved) || creditsLeft <= 0;
    if (stuck) { setAuto(false); return; }
    const t = setTimeout(() => fix(r.id), 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, r?.rounds.length, r?.step, r?.escalated, creditsLeft]);
  if (!s.hydrated) return <div role="status">Loading request…</div>;
  if (!r) return <div>Request not found. <Link href="/requests" className="text-brand-700">Back</Link></div>;

  const openBlocking = r.findings.filter((f) => f.blocking && !f.resolved);
  const label = ({ 1: "Approve PRD", 2: "Approve plan", 6: "Approve & ship" } as Record<number, string>)[r.step];
  const est = cfgFor(r.ctx);
  const activeRules = rules.filter((x) => x.on).length;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/requests" className="text-sm text-slate-500 hover:text-brand-700">← Requests</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{r.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{r.id} · {r.desc}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <select value={r.owner} onChange={(e) => setMeta(r.id, "owner", e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1 text-xs" aria-label="Assignee">
              {Array.from(new Set([r.owner, ...members.map((m) => m.name.split(" ")[0])])).map((n) => <option key={n}>{n}</option>)}
            </select>
            <select value={r.priority ?? "P1"} onChange={(e) => setMeta(r.id, "priority", e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1 text-xs" aria-label="Priority">
              {["P0", "P1", "P2"].map((p) => <option key={p}>{p}</option>)}
            </select>
            <button className="text-xs text-rose-600 hover:underline" onClick={() => { if (confirm(`Delete ${r.id}?`)) { remove(r.id); router.push("/requests"); } }}>Delete</button>
          </div>
        </div>
        <div className="flex gap-2">
          {r.step === 3 && <button className="btn btn-primary" disabled={creditsLeft <= 0} onClick={() => openPR(r.id)}>Open pull request (1 credit)</button>}
          {label && !r.escalated && !(r.step === 6 && openBlocking.length && !r.overridden) && <button className="btn btn-primary" onClick={() => approve(r.id)}>{label}</button>}
        </div>
      </div>

      {creditsLeft <= 0 && r.step >= 3 && r.step <= 4 && <p className="mt-3 text-sm text-rose-700">No review credits left. <Link href="/billing" className="underline">Top up credits</Link> to continue.</p>}
      <div className="card mt-6 overflow-x-auto p-4">
        <ol className="flex min-w-[38rem] items-center">
          {STEPS.map((st, i) => (
            <li key={st} className="flex flex-1 items-center">
              <div className="flex flex-col items-center">
                <div className={`grid h-8 w-8 place-items-center rounded-full text-xs font-semibold ${i < r.step ? "bg-brand-700 text-white" : i === r.step ? "border-2 border-brand-700 bg-white text-brand-700" : "bg-slate-100 text-slate-400"}`}>{i < r.step ? "✓" : i + 1}</div>
                <div className={`mt-1 text-xs ${i === r.step ? "font-medium text-brand-700" : "text-slate-500"}`}>{st}</div>
              </div>
              {i < STEPS.length - 1 && <div className={`mx-1 h-0.5 flex-1 ${i < r.step ? "bg-brand-700" : "bg-slate-200"}`} />}
            </li>
          ))}
        </ol>
      </div>

      {r.escalated && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-orange-300 bg-orange-50 p-3 text-sm text-orange-900">
          <span>Circuit breaker: review cap of {CAP} rounds reached with {openBlocking.length} blocking issue(s) open. A human decides.</span>
          <span className="flex gap-2">
            <button className="btn btn-ghost" onClick={() => human(r.id, "sendback")}>Send back to AI (reset loop)</button>
            <button className="btn btn-primary" onClick={() => human(r.id, "approve")}>Override and approve</button>
          </span>
        </div>
      )}

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${tab === t ? "border-brand-700 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>{t}</button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "PRD" && (
          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between"><div className="font-medium text-slate-900">Product Requirements Document</div><span className="text-xs text-slate-500">AI drafted, human approved</span></div>
            <textarea value={r.prd} disabled={r.step > 1} onChange={(e) => update(r.id, (x) => ({ ...x, prd: e.target.value }))} rows={11}
              className="w-full rounded-lg border border-slate-200 p-3 font-mono text-sm outline-none focus:border-brand-500 disabled:bg-slate-50 disabled:text-slate-500" />
            {r.step > 1 && <p className="mt-2 text-xs text-slate-500">PRD is locked after approval. The reviewer checks code against it.</p>}
          </div>
        )}

        {tab === "Tasks" && (
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Add a task" className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
              <button className="btn btn-ghost" disabled={!newTask} onClick={() => { addTask(r.id, newTask); setNewTask(""); }}>Add</button>
              <button className="btn btn-ghost" onClick={() => genTasks(r.id)}>AI generate from PRD</button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {(["todo", "doing", "done"] as const).map((col) => (
                <div key={col} className="card p-4">
                  <div className="mb-3 text-sm font-medium text-slate-900">{col === "todo" ? "To do" : col === "doing" ? "In progress" : "Done"} <span className="text-slate-400">({r.tasks.filter((t) => t.status === col).length})</span></div>
                  <div className="space-y-2">
                    {r.tasks.filter((t) => t.status === col).map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                        <span>{t.title}</span>
                        <span className="flex shrink-0 gap-1">
                          <button aria-label="move left" disabled={col === "todo"} onClick={() => moveTask(r.id, t.id, -1)} className="rounded px-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30">←</button>
                          <button aria-label="move right" disabled={col === "done"} onClick={() => moveTask(r.id, t.id, 1)} className="rounded px-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30">→</button>
                        </span>
                      </div>
                    ))}
                    {!r.tasks.filter((t) => t.status === col).length && <div className="text-xs text-slate-400">Nothing here</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "Pull request" && (
          <div className="card p-5">
            {r.step < 4 ? <div className="text-sm text-slate-500">No pull request yet. Approve the plan, then open the pull request.</div> : (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <div className="font-medium text-slate-900">feat: {r.title.toLowerCase()}</div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">{r.step === 7 ? "Merged" : "Open on GitHub"}</span>
                </div>
                <div className="mb-3 flex gap-2">
                  <button className="btn btn-ghost" onClick={() => { navigator.clipboard?.writeText(`## ${r.title}\n\n${r.desc}\n\nPRD acceptance criteria:\n${r.prd.split("Acceptance criteria")[1] ?? ""}\n\nGenerated by ShipFlow AI (${r.id}).`); }}>Copy PR description</button>
                </div>
                {(r.findings.length ? Array.from(new Set(r.findings.map((f) => f.file))) : ["api/billing/webhook.ts"]).map((file) => {
                  const df = DIFFS[file] ?? fallbackDiff(file);
                  const fs = r.findings.filter((f) => f.file === file);
                  return (
                    <div key={file} className="mb-4 overflow-hidden rounded-lg border border-slate-200">
                      <div className="bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-700">{file}</div>
                      <pre className="overflow-x-auto bg-slate-900 p-3 text-xs leading-relaxed">{df.lines.map((l, i) => (
                        <div key={i} className={l[0] === "+" ? "text-emerald-300" : l[0] === "-" ? "text-rose-300" : "text-slate-400"}>{l || " "}</div>
                      ))}</pre>
                      {fs.map((f) => (
                        <div key={f.id} className={`border-t px-3 py-2 text-xs ${f.resolved ? "bg-emerald-50 text-emerald-800" : f.blocking ? "bg-rose-50 text-rose-800" : "bg-amber-50 text-amber-800"}`}>
                          <span className="font-medium">{f.resolved ? "Resolved" : f.blocking ? "Blocking" : "Non-blocking"}, line {f.line}:</span> {f.text}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {tab === "AI review" && (
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <div className="card p-5">
                <div className="mb-3 font-medium text-slate-900">Findings</div>
                {!r.findings.length && <div className="text-sm text-slate-500">No review yet. Open the pull request first.</div>}
                <div className="space-y-3">
                  {r.findings.map((f) => (
                    <div key={f.id} className={`rounded-lg border p-3 text-sm ${f.resolved ? "border-emerald-200 bg-emerald-50" : f.blocking ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{f.resolved ? "Resolved" : f.blocking ? "Blocking" : "Non-blocking"}</span>
                        <span className="text-xs text-slate-500">{f.file}:{f.line}</span>
                      </div>
                      <div className="mt-1 text-slate-700">{f.text}</div>
                    </div>
                  ))}
                </div>
              </div>
              {r.rounds.length > 0 && (
                <div className="card p-5">
                  <div className="mb-3 font-medium text-slate-900">Round history</div>
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500"><tr><th className="pb-2">Round</th><th>Open after review</th><th>Fixed</th><th>Regressions</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {r.rounds.map((x) => <tr key={x.n}><td className="py-2">{x.n}</td><td>{x.found}</td><td>{x.resolved}</td><td>{x.newFalse}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="space-y-5">
              <div className="card p-5">
                <div className="font-medium text-slate-900">Review loop</div>
                <div className="mt-3 text-3xl font-semibold text-brand-700">{r.rounds.length} <span className="text-base font-normal text-slate-500">/ {CAP} rounds</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-2 bg-brand-700" style={{ width: `${Math.min(100, (r.rounds.length / CAP) * 100)}%` }} /></div>
                <button className="btn btn-primary mt-4 w-full" disabled={(r.step !== 4) || !openBlocking.length || r.escalated || creditsLeft <= 0 || auto}
                  onClick={() => fix(r.id)}>Run AI fix and re-review (1 credit)</button>
                <button className="btn btn-ghost mt-2 w-full" disabled={r.step !== 4 || !openBlocking.length || r.escalated || creditsLeft <= 0} onClick={() => setAuto(!auto)}>{auto ? "Stop auto-run" : "Auto-run until clean or cap"}</button>
                <p className="mt-2 text-xs text-slate-500">{creditsLeft} credits left</p>
                {!openBlocking.length && r.findings.length > 0 && <p className="mt-2 text-xs text-emerald-700">No blocking issues left. Ready for human approval.</p>}
              </div>
              <div className="card p-5">
                <div className="font-medium text-slate-900">Reviewer context</div>
                <div className="mt-3 space-y-2 text-sm">
                  <label className="flex items-center gap-2 text-slate-400"><input type="checkbox" checked disabled /> Diff (always on)</label>
                  {(["prd", "tasks", "memory"] as const).map((k) => (
                    <label key={k} className="flex items-center gap-2 text-slate-700">
                      <input type="checkbox" checked={r.ctx[k]} disabled={r.step > 3} onChange={() => toggleCtx(r.id, k)} />
                      {k === "prd" ? "PRD" : k === "tasks" ? "Task acceptance criteria" : `Project memory (${activeRules} rules)`}
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-500">Toggle before opening the PR. Fewer context sources means fewer findings. Simulated estimate: F1 {est.f1.toFixed(2)} (config {est.cfg}).</p>
              </div>
              {r.step === 6 && !r.escalated && (
                <div className="card p-5">
                  <div className="font-medium text-slate-900">Request changes</div>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Comment for the team" className="mt-2 w-full rounded-lg border border-slate-300 p-2 text-sm outline-none focus:border-brand-500" />
                  <button className="btn btn-ghost mt-2 w-full" disabled={!note} onClick={() => { comment(r.id, note); setNote(""); }}>Post comment</button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "Activity" && (
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between"><div className="font-medium text-slate-900">Audit trail</div>
              <button className="btn btn-ghost" onClick={() => { const u = URL.createObjectURL(new Blob([JSON.stringify(r.activity, null, 2)], { type: "application/json" })); const a = document.createElement("a"); a.href = u; a.download = `${r.id}-audit.json`; a.click(); URL.revokeObjectURL(u); }}>Export JSON</button></div>
            <ol className="relative space-y-4 border-l border-slate-200 pl-5">
              {[...r.activity].reverse().map((a, i) => (
                <li key={i} className="text-sm">
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                  <div className="text-slate-800">{a.text}</div>
                  <div className="text-xs text-slate-500">{a.who} · {a.at}</div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
