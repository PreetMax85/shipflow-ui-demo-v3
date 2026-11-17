"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/Store";

const PAGES = [["Dashboard", "/dashboard"], ["Requests", "/requests"], ["Board", "/board"], ["Review simulator", "/simulator"], ["Review analytics", "/analytics"], ["Project memory", "/memory"], ["Plans & credits", "/billing"], ["Settings", "/settings"]];
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const router = useRouter();
  const { reqs } = useStore();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); setQ(""); setI(0); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, []);
  const items = useMemo(() => {
    const all = [...PAGES.map(([l, h]) => ({ l: "Go to " + l, h })), ...reqs.map((r) => ({ l: `${r.id} ${r.title}`, h: `/requests/${r.id}` }))];
    return all.filter((x) => x.l.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  }, [q, reqs]);
  if (!open) return null;
  const go = (h: string) => { setOpen(false); router.push(h); };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 pt-24" onClick={() => setOpen(false)}>
      <div className="card w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Jump to a page or request..."
          onKeyDown={(e) => { if (e.key === "ArrowDown") setI((x) => Math.min(items.length - 1, x + 1)); if (e.key === "ArrowUp") setI((x) => Math.max(0, x - 1)); if (e.key === "Enter" && items[i]) go(items[i].h); }}
          className="w-full border-b border-slate-200 px-4 py-3 text-sm outline-none" />
        <ul>{items.map((x, n) => <li key={x.h} onClick={() => go(x.h)} className={`cursor-pointer px-4 py-2 text-sm ${n === i ? "bg-brand-50 text-brand-700" : "text-slate-700"}`}>{x.l}</li>)}
          {!items.length && <li className="px-4 py-3 text-sm text-slate-500">No results</li>}</ul>
        <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">Ctrl/Cmd+K to toggle, Enter to open</div>
      </div>
    </div>
  );
}
