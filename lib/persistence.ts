import type { State } from "@/components/Store";

type RecordValue = Record<string, unknown>;
const object = (x: unknown): x is RecordValue => !!x && typeof x === "object" && !Array.isArray(x);
const string = (x: unknown) => typeof x === "string";
const count = (x: unknown) => typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
const list = (x: unknown, valid: (item: RecordValue) => boolean) =>
  Array.isArray(x) && x.every((item) => object(item) && valid(item));
const optionalBoolean = (x: unknown) => x === undefined || typeof x === "boolean";

// Browser storage can contain older demo data, incomplete objects, or invalid JSON.
// Validate the fields that the screens read before restoring them into React state.
export function restoreState(raw: string): State | null {
  try {
    const s: unknown = JSON.parse(raw);
    if (!object(s) || !["Free", "Pro", "Enterprise"].includes(String(s.plan)) ||
        !count(s.used) || !(s.repo === null || string(s.repo)) ||
        !(s.extraCredits === undefined || count(s.extraCredits))) return null;
    if (!list(s.reqs, (r) =>
      [r.id, r.title, r.desc, r.owner, r.created, r.prd].every(string) &&
      /^SF-\d+$/.test(String(r.id)) && ["P0", "P1", "P2"].includes(String(r.priority)) &&
      count(r.step) && Number(r.step) <= 7 && count(r.round) &&
      optionalBoolean(r.escalated) && optionalBoolean(r.overridden) &&
      object(r.ctx) && [r.ctx.prd, r.ctx.tasks, r.ctx.memory].every((v) => typeof v === "boolean") &&
      list(r.tasks, (t) => string(t.id) && string(t.title) && ["todo", "doing", "done"].includes(String(t.status))) &&
      list(r.findings, (f) => [f.id, f.file, f.text].every(string) && count(f.line) && typeof f.blocking === "boolean" && typeof f.resolved === "boolean") &&
      list(r.activity, (a) => [a.at, a.who, a.text].every(string)) &&
      list(r.rounds, (n) => [n.n, n.found, n.resolved, n.newFalse].every(count)))) return null;
    if (!list(s.rules, (r) => [r.id, r.text, r.source].every(string) && typeof r.on === "boolean") ||
        !list(s.members, (m) => [m.id, m.name, m.email].every(string) && ["Owner", "Admin", "Member"].includes(String(m.role))) ||
        !list(s.ledger, (l) => [l.id, l.at, l.text].every(string) && typeof l.delta === "number" && Number.isFinite(l.delta))) return null;
    return { ...s, extraCredits: s.extraCredits ?? 0 } as State;
  } catch {
    return null;
  }
}
