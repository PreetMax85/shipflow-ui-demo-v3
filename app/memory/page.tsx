"use client";
import { useState } from "react";
import { useStore } from "@/components/Store";

export default function Memory() {
  const { rules, addRule, toggleRule, removeRule } = useStore();
  const [t, setT] = useState("");
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-semibold text-slate-900">Project memory</h1>
      <p className="mt-1 text-sm text-slate-500">Rules the AI reviewer checks on every pull request. They are learned from fixed blocking issues or added by hand. Turn a rule off to exclude it.</p>
      <div className="card mt-6 flex flex-wrap gap-2 p-4">
        <input value={t} onChange={(e) => setT(e.target.value)} placeholder="e.g. All endpoints must validate input with zod" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
        <button className="btn btn-primary" disabled={!t.trim()} onClick={() => { addRule(t.trim()); setT(""); }}>Add rule</button>
      </div>
      <div className="card mt-4 divide-y divide-slate-100">
        {rules.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 p-4 text-sm">
            <div className={r.on ? "text-slate-800" : "text-slate-400 line-through"}>{r.text}<div className="text-xs text-slate-500 no-underline">Source: {r.source}</div></div>
            <div className="flex shrink-0 gap-2">
              <button className="btn btn-ghost" onClick={() => toggleRule(r.id)}>{r.on ? "On" : "Off"}</button>
              <button className="btn btn-ghost text-rose-600" onClick={() => removeRule(r.id)}>Delete</button>
            </div>
          </div>
        ))}
        {!rules.length && <div className="p-6 text-center text-sm text-slate-500">No rules yet.</div>}
      </div>
    </div>
  );
}
