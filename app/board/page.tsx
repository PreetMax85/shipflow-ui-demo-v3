"use client";
import Link from "next/link";
import { useStore } from "@/components/Store";
import { STEPS } from "@/lib/data";

const PCOL: Record<string, string> = { P0: "bg-rose-100 text-rose-700", P1: "bg-amber-100 text-amber-800", P2: "bg-slate-100 text-slate-600" };
export default function Board() {
  const { reqs } = useStore();
  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Board</h1>
      <p className="mt-1 text-sm text-slate-500">Every request by delivery stage. Open a card to move it forward through its gates.</p>
      <div className="mt-6 flex gap-4 overflow-x-auto pb-4">
        {STEPS.map((st, i) => {
          const items = reqs.filter((r) => r.step === i);
          return (
            <div key={st} className="w-64 shrink-0">
              <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700">{st}<span className="text-slate-400">{items.length}</span></div>
              <div className="min-h-[8rem] space-y-2 rounded-xl bg-slate-100 p-2">
                {items.map((r) => (
                  <Link key={r.id} href={`/requests/${r.id}`} className="card block p-3 text-sm hover:border-brand-500">
                    <div className="flex items-center justify-between text-xs text-slate-500"><span>{r.id}</span><span className={`rounded px-1.5 py-0.5 font-medium ${PCOL[r.priority] ?? PCOL.P1}`}>{r.priority ?? "P1"}</span></div>
                    <div className="mt-1 font-medium text-slate-900">{r.title}</div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500"><span>{r.owner}</span>{r.escalated && <span className="text-orange-700">Needs human</span>}</div>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
