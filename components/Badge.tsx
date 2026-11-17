import { STEPS } from "@/lib/data";
const COLORS = ["bg-slate-100 text-slate-700", "bg-indigo-100 text-indigo-700", "bg-sky-100 text-sky-700", "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-800", "bg-orange-100 text-orange-800", "bg-rose-100 text-rose-700", "bg-emerald-100 text-emerald-700"];
export default function StageBadge({ step }: { step: number }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[step]}`}>{STEPS[step]}</span>;
}
