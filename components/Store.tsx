"use client";
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { Req, SEED, CAP, Rule, SEED_RULES, Member, SEED_MEMBERS, Ledger, PlanName, FINDING_POOL, GEN_TASKS, Finding } from "@/lib/data";
import { restoreState } from "@/lib/persistence";

export const PLAN_CREDITS: Record<PlanName, number> = { Free: 5, Pro: 100, Enterprise: 9999 };
type Toast = { id: number; text: string; kind: "ok" | "err" };
export type State = {
  reqs: Req[]; rules: Rule[]; members: Member[]; ledger: Ledger[];
  plan: PlanName; used: number; extraCredits: number; repo: string | null;
};
const INIT: State = {
  reqs: SEED, rules: SEED_RULES, members: SEED_MEMBERS, plan: "Free", used: 1, extraCredits: 0, repo: "demo-team/shipflow-web",
  ledger: [
    { id: "L1", at: "Oct 8", text: "AI review SF-101 round 1", delta: -1 },
  ],
};
const KEY = "shipflow-demo-v3";
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const NOW = "Today";

type Ctx = State & {
  toasts: Toast[]; creditsLeft: number; creditsTotal: number; hydrated: boolean;
  add: (title: string, desc: string) => string;
  update: (id: string, fn: (r: Req) => Req) => void;
  setMeta: (id: string, k: "owner" | "priority", v: string) => void;
  remove: (id: string) => void;
  log: (id: string, text: string, who?: string) => void;
  approve: (id: string) => void;            // gate approvals: PRD, plan, ship
  openPR: (id: string) => void;             // step 3 -> 4, first AI review
  fix: (id: string) => void;                // one fix + re-review round
  human: (id: string, action: "approve" | "sendback") => void;
  genTasks: (id: string) => void;
  addTask: (id: string, title: string) => void;
  moveTask: (id: string, taskId: string, dir: -1 | 1) => void;
  toggleCtx: (id: string, k: "prd" | "tasks" | "memory") => void;
  comment: (id: string, text: string) => void;
  addRule: (text: string) => void; toggleRule: (id: string) => void; removeRule: (id: string) => void;
  setPlan: (p: PlanName) => void; topUp: (n: number) => void; setRepo: (r: string | null) => void;
  invite: (email: string, role: Member["role"]) => void; setRole: (id: string, role: Member["role"]) => void; removeMember: (id: string) => void;
  notify: (text: string, kind?: "ok" | "err") => void; reset: () => void;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(INIT);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const tid = useRef(1);

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setS(restoreState(raw) ?? INIT); } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => { if (hydrated) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, [s, hydrated]);

  const creditsTotal = PLAN_CREDITS[s.plan] + s.extraCredits;
  const creditsLeft = Math.max(0, creditsTotal - s.used);

  const notify = (text: string, kind: "ok" | "err" = "ok") => {
    const id = tid.current++;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  };
  const patch = (fn: (s: State) => State) => setS(fn);
  const update = (id: string, fn: (r: Req) => Req) => patch((st) => ({ ...st, reqs: st.reqs.map((r) => (r.id === id ? fn(r) : r)) }));
  const setMeta = (id: string, k: "owner" | "priority", v: string) => { update(id, (r) => ({ ...r, [k]: v })); log(id, `${k === "owner" ? "Assignee" : "Priority"} set to ${v}`, "Preet"); };
  const remove = (id: string) => { patch((st) => ({ ...st, reqs: st.reqs.filter((r) => r.id !== id) })); notify(`${id} deleted`); };
  const log = (id: string, text: string, who = "System") => update(id, (r) => ({ ...r, activity: [...r.activity, { at: NOW, who, text }] }));
  const get = (id: string) => s.reqs.find((r) => r.id === id)!;

  const spend = (text: string): boolean => {
    if (creditsLeft <= 0) { notify("Out of AI review credits. Upgrade your plan or top up.", "err"); return false; }
    patch((st) => ({ ...st, used: st.used + 1, ledger: [{ id: `L${Date.now()}`, at: NOW, text, delta: -1 }, ...st.ledger] }));
    return true;
  };

  const add = (title: string, desc: string) => {
    const n = Math.max(100, ...s.reqs.map((r) => parseInt(r.id.slice(3)))) + 1;
    const id = `SF-${n}`;
    const r: Req = {
      id, priority: "P1", title, desc, step: 1, round: 0, owner: "Preet", created: NOW,
      prd: `Draft PRD generated from: "${desc || title}".\n\nGoal: ${title}.\n\nAcceptance criteria (draft):\n1. [AI-generated criterion 1]\n2. [AI-generated criterion 2]\n3. [AI-generated criterion 3]`,
      tasks: [], findings: [], rounds: [], ctx: { prd: true, tasks: true, memory: true },
      activity: [{ at: NOW, who: "Preet", text: "Request created" }, { at: NOW, who: "System", text: "PRD generated by AI" }],
    };
    patch((st) => ({ ...st, reqs: [r, ...st.reqs] }));
    notify(`${id} created, PRD drafted`);
    return id;
  };

  const approve = (id: string) => {
    const r = get(id);
    if (r.step === 1) { update(id, (x) => ({ ...x, step: 2 })); log(id, "PRD approved", "Preet"); if (!r.tasks.length) genTasks(id, true); notify("PRD approved"); }
    else if (r.step === 2) { update(id, (x) => ({ ...x, step: 3 })); log(id, "Plan approved", "Preet"); notify("Plan approved"); }
    else if (r.step === 6 && !r.escalated && (r.overridden || !r.findings.some((f) => f.blocking && !f.resolved))) { update(id, (x) => ({ ...x, step: 7, tasks: x.tasks.map((t) => ({ ...t, status: "done" })) })); log(id, "Final approval, shipped", "Preet"); notify(`${id} shipped`); }
  };

  const mkFindings = (r: Req): Finding[] => {
    const count = 2 + [r.ctx.prd, r.ctx.tasks, r.ctx.memory].filter(Boolean).length;
    const start = hash(r.id) % FINDING_POOL.length;
    return Array.from({ length: count }, (_, i) => {
      const p = FINDING_POOL[(start + i) % FINDING_POOL.length];
      return { ...p, id: `F${i + 1}`, resolved: false };
    });
  };
  const openPR = (id: string) => {
    const r = get(id);
    if (!r || r.step !== 3) return;
    if (!spend(`AI review ${id} round 1`)) return;
    const findings = r.findings.length ? r.findings : mkFindings(r);
    const b = findings.filter((f) => f.blocking).length;
    update(id, (x) => ({ ...x, step: 4, round: 1, findings, rounds: [{ n: 1, found: findings.length, resolved: 0, newFalse: 0 }] }));
    log(id, "Pull request opened on GitHub");
    log(id, `AI review round 1: ${b} blocking, ${findings.length - b} non-blocking`, "AI reviewer");
    notify("PR opened, AI review done");
  };

  const fix = (id: string) => {
    const r = get(id);
    if (!r || r.step !== 4 || r.escalated || !r.findings.some((f) => f.blocking && !f.resolved)) return;
    const round = r.rounds.length + 1;
    if (!spend(`AI review ${id} round ${round}`)) return;
    const h = hash(id + round);
    let budget = h % 2 === 0 ? 2 : 1; // second blocking fix succeeds about half the time (fix success < 1)
    const fixedNow: Finding[] = [];
    let findings = r.findings.map((f) => {
      if (budget > 0 && f.blocking && !f.resolved) { budget--; fixedNow.push(f); return { ...f, resolved: true }; }
      return f;
    });
    let regress = 0;
    if (h % 5 === 0) { // regression: a fix introduces a new blocking issue
      const p = FINDING_POOL[(h >>> 3) % FINDING_POOL.length];
      findings = [...findings, { ...p, blocking: true, id: `F${findings.length + 1}`, resolved: false, text: "Regression from fix: " + p.text }];
      regress = 1;
    }
    const open = findings.some((f) => f.blocking && !f.resolved);
    const escalated = open && round >= CAP;
    update(id, (x) => ({
      ...x, round, findings, escalated, step: open && !escalated ? 4 : 6,
      rounds: [...x.rounds, { n: round, found: findings.filter((f) => !f.resolved).length, resolved: fixedNow.length, newFalse: regress }],
    }));
    log(id, `Fix applied (${fixedNow.length} resolved${regress ? ", 1 regression" : ""}), re-review round ${round}`, "AI reviewer");
    if (escalated) { log(id, "Circuit breaker tripped, handed to a human"); notify("Circuit breaker: handed to a human", "err"); }
    else if (!open) { log(id, "No blocking issues left, ready for approval"); notify("Review clean, ready for approval"); }
    // project memory learns from fixed blocking issues
    patch((st) => {
      const add = fixedNow.filter((f) => !st.rules.some((q) => q.text.includes(f.text))).map((f, i) => ({ id: `M${Date.now()}${i}`, text: `Learned: ${f.text}`, source: id, on: true }));
      return add.length ? { ...st, rules: [...st.rules, ...add] } : st;
    });
  };

  const human = (id: string, action: "approve" | "sendback") => {
    if (!get(id)?.escalated) return;
    if (action === "approve") { update(id, (x) => ({ ...x, escalated: false, overridden: true, step: 6 })); log(id, "Human reviewer overrode open findings and approved", "Preet"); notify("Approved by human reviewer"); }
    else { update(id, (x) => ({ ...x, escalated: false, overridden: false, round: 0, rounds: [], step: 4 })); log(id, "Human sent back to AI, loop counter reset", "Preet"); notify("Sent back, loop reset"); }
  };

  function genTasks(id: string, quiet = false) {
    update(id, (x) => ({ ...x, tasks: GEN_TASKS.map((t, i) => ({ id: `T${i + 1}`, title: t, status: "todo" as const })) }));
    log(id, `Tasks generated (${GEN_TASKS.length})`);
    if (!quiet) notify("Tasks generated from PRD");
  }
  const addTask = (id: string, title: string) => { update(id, (x) => ({ ...x, tasks: [...x.tasks, { id: `T${x.tasks.length + 1}`, title, status: "todo" }] })); log(id, `Task added: ${title}`, "Preet"); };
  const moveTask = (id: string, taskId: string, dir: -1 | 1) => {
    const order = ["todo", "doing", "done"] as const;
    update(id, (x) => ({ ...x, tasks: x.tasks.map((t) => t.id === taskId ? { ...t, status: order[Math.min(2, Math.max(0, order.indexOf(t.status) + dir))] } : t) }));
  };
  const toggleCtx = (id: string, k: "prd" | "tasks" | "memory") => update(id, (x) => ({ ...x, ctx: { ...x.ctx, [k]: !x.ctx[k] } }));
  const comment = (id: string, text: string) => log(id, `Comment: ${text}`, "Preet");

  const addRule = (text: string) => patch((st) => ({ ...st, rules: [...st.rules, { id: `M${Date.now()}`, text, source: "Manual", on: true }] }));
  const toggleRule = (id: string) => patch((st) => ({ ...st, rules: st.rules.map((q) => (q.id === id ? { ...q, on: !q.on } : q)) }));
  const removeRule = (id: string) => patch((st) => ({ ...st, rules: st.rules.filter((q) => q.id !== id) }));

  const setPlan = (p: PlanName) => { patch((st) => ({ ...st, plan: p, used: 0, extraCredits: 0, ledger: [{ id: `L${Date.now()}`, at: NOW, text: `Plan changed to ${p}`, delta: PLAN_CREDITS[p] }, ...st.ledger] })); notify(`Plan: ${p}`); };
  const topUp = (n: number) => { patch((st) => ({ ...st, extraCredits: st.extraCredits + n, ledger: [{ id: `L${Date.now()}`, at: NOW, text: `Top-up pack (${n} reviews)`, delta: n }, ...st.ledger] })); notify(`${n} credits added`); };
  const setRepo = (r: string | null) => { patch((st) => ({ ...st, repo: r })); notify(r ? `Connected ${r}` : "GitHub disconnected"); };

  const invite = (email: string, role: Member["role"]) => { patch((st) => ({ ...st, members: [...st.members, { id: `U${Date.now()}`, name: email.split("@")[0], email, role }] })); notify(`Invite sent to ${email}`); };
  const setRole = (id: string, role: Member["role"]) => patch((st) => ({ ...st, members: st.members.map((m) => (m.id === id ? { ...m, role } : m)) }));
  const removeMember = (id: string) => patch((st) => ({ ...st, members: st.members.filter((m) => m.id !== id) }));
  const reset = () => { setS(INIT); try { localStorage.removeItem(KEY); } catch {} notify("Demo data reset"); };

  const v: Ctx = { ...s, hydrated, toasts, creditsLeft, creditsTotal, add, update, setMeta, remove, log, approve, openPR, fix, human, genTasks, addTask, moveTask, toggleCtx, comment, addRule, toggleRule, removeRule, setPlan, topUp, setRepo, invite, setRole, removeMember, notify, reset };
  return (
    <C.Provider value={v}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-lg px-4 py-2 text-sm text-white shadow-lg ${t.kind === "err" ? "bg-rose-600" : "bg-slate-900"}`}>{t.text}</div>
        ))}
      </div>
    </C.Provider>
  );
}
