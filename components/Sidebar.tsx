"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/requests", label: "Requests" },
  { href: "/board", label: "Board" },
  { href: "/simulator", label: "Review simulator" },
  { href: "/analytics", label: "Review analytics" },
  { href: "/memory", label: "Project memory" },
  { href: "/billing", label: "Plans & credits" },
  { href: "/settings", label: "Settings" },
];
export default function Sidebar() {
  const path = usePathname();
  return (
    <>
    <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 md:hidden">
      {NAV.map((n) => <Link key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${path.startsWith(n.href) ? "bg-brand-50 text-brand-700" : "text-slate-600"}`}>{n.label}</Link>)}
    </nav>
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-700 text-sm font-bold text-white">SF</div>
        <div className="font-semibold text-slate-900">ShipFlow AI</div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((n) => {
          const on = path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href}
              className={`block rounded-lg px-3 py-2 text-sm font-medium ${on ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}>
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
        <div className="font-medium text-slate-700">Workspace: Demo Team</div>
        Prototype UI with mock data<div className="mt-1 text-slate-400">Press Ctrl/Cmd+K to search</div>
      </div>
    </aside>
    </>
  );
}
