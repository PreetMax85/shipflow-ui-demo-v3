"use client";
import { useState } from "react";
import { useStore } from "@/components/Store";
import { REPOS, Member } from "@/lib/data";

const ROLES: Member["role"][] = ["Owner", "Admin", "Member"];
export default function Settings() {
  const { repo, setRepo, members, invite, setRole, removeMember, reset } = useStore();
  const [pick, setPick] = useState(REPOS[0]);
  const [email, setEmail] = useState("");
  const [role, setR] = useState<Member["role"]>("Member");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><h1 className="text-2xl font-semibold text-slate-900">Settings</h1><p className="mt-1 text-sm text-slate-500">Workspace, GitHub and team. Mock only, no real OAuth yet.</p></div>

      <div className="card p-5">
        <div className="font-medium text-slate-900">GitHub</div>
        {repo ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span><span className="mr-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">Connected</span>{repo}</span>
            <button className="btn btn-ghost" onClick={() => setRepo(null)}>Disconnect</button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{REPOS.map((x) => <option key={x}>{x}</option>)}</select>
            <button className="btn btn-primary" onClick={() => setRepo(pick)}>Connect repository</button>
          </div>
        )}
      </div>

      <div className="card p-5">
        <div className="mb-3 font-medium text-slate-900">Team</div>
        <div className="divide-y divide-slate-100">
          {members.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div><div className="font-medium text-slate-800">{m.name}</div><div className="text-xs text-slate-500">{m.email}</div></div>
              <div className="flex gap-2">
                <select value={m.role} onChange={(e) => setRole(m.id, e.target.value as Member["role"])} className="rounded-lg border border-slate-300 px-2 py-1 text-sm">{ROLES.map((x) => <option key={x}>{x}</option>)}</select>
                <button className="btn btn-ghost text-rose-600" disabled={m.role === "Owner"} onClick={() => removeMember(m.id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@email.com" className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500" />
          <select value={role} onChange={(e) => setR(e.target.value as Member["role"])} className="rounded-lg border border-slate-300 px-2 text-sm">{ROLES.map((x) => <option key={x}>{x}</option>)}</select>
          <button className="btn btn-primary" disabled={!email.includes("@")} onClick={() => { invite(email, role); setEmail(""); }}>Invite</button>
        </div>
      </div>

      <div className="card p-5">
        <div className="font-medium text-slate-900">Demo data</div>
        <p className="mt-1 text-sm text-slate-500">Everything is stored in your browser. Reset restores the seed requests, credits and rules.</p>
        <button className="btn btn-ghost mt-3" onClick={reset}>Reset demo data</button>
      </div>
    </div>
  );
}
