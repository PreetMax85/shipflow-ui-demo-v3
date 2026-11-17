# OPENCODE_TASKS.md: turn this prototype into real ShipFlow AI

Paste ONE task at a time into OpenCode (or Gemini). Finish, run `npm run build`, commit, then next.
Rules for the agent (paste once at the start of every session):

> You are working in a Next.js 14 (App Router) + TypeScript + Tailwind repo called ShipFlow AI. Keep changes small and typed. Do not remove existing UI. Do not add a dependency unless the task says so. After each task run `npx tsc --noEmit` and `npm run build` and fix errors. Never commit secrets. Use `.env.local` and keep `.env.example` updated.

Target stack: Next.js, TypeScript, tRPC, Drizzle ORM, PostgreSQL, Inngest, Vercel AI SDK, Octokit, Razorpay, Vercel.
Current state: all data is mock, lives in `components/Store.tsx` (React context + localStorage), seed data in `lib/data.ts`, mock diffs in `lib/diffs.ts`.

## Today, in this order (each is about 30-60 min)

### T1. Database layer (Drizzle + Postgres)
> Add Drizzle ORM with PostgreSQL (use Neon or local Docker Postgres via DATABASE_URL). Install `drizzle-orm`, `postgres`, `drizzle-kit`. Create `db/schema.ts` with tables: workspaces, members (workspace_id, user_id, role), requests (id, workspace_id, title, description, step int, priority, owner_id, round int, escalated bool, ctx jsonb, prd text), tasks (request_id, title, status), findings (request_id, round, file, line, text, blocking, resolved), rounds (request_id, n, found, resolved, regressions), activity (request_id, who, text, at timestamptz), memory_rules (workspace_id, text, source, on bool), credit_ledger (workspace_id, text, delta, at). Add `drizzle.config.ts`, scripts `db:generate`, `db:migrate`, `db:seed` (seed from `lib/data.ts` SEED). Do not change the UI yet.

### T2. tRPC API replacing the client store
> Add tRPC (`@trpc/server`, `@trpc/client`, `@trpc/react-query`, `@tanstack/react-query`, `zod`). Create routers under `server/routers/` mirroring every function in `components/Store.tsx` (add, approve, openPR, fix, human, genTasks, addTask, moveTask, toggleCtx, rules, plan, topUp, members). Keep the SAME state-machine rules (step gates, K=3 circuit breaker, credit spend, 0-credit block). Then refactor `useStore()` to call tRPC and keep the same hook shape so pages do not change. Keep a `NEXT_PUBLIC_MOCK=1` switch that uses the old localStorage store.

### T3. Auth
> Add Auth.js (next-auth v5) with GitHub OAuth. Protect all routes except `/` with middleware. Add a `workspaces` + `members` bootstrap: first login creates a workspace with the user as Owner. Enforce roles server-side in tRPC (only Owner/Admin can change plan, invite, remove members; only Admin+ can approve ship). Show the real user in the sidebar.

### T4. Real PRD and task generation (Vercel AI SDK)
> Install `ai` and `@ai-sdk/google` (Gemini) or `@ai-sdk/anthropic`. Replace the placeholder PRD text in `add()` with `generateObject` using a zod schema: { goal, acceptanceCriteria: string[] (3-8), risks: string[] }. Replace GEN_TASKS with `generateObject` returning tasks with title and the acceptance criterion index each covers. Stream the PRD into the textarea. Store the model and token usage per call in the activity log. Env: AI_API_KEY in `.env.local`.

### T5. Background workflow (Inngest)
> Add Inngest. Move the review loop into an Inngest function `reviewLoop` triggered by event `pr/opened`: step.run("review") -> step.run("fix") -> repeat up to K=3 or until no blocking findings -> emit `review/escalated` or `review/clean`. Each step writes findings/rounds/activity rows and spends 1 credit. UI should poll or use SSE to show progress (replace the 1.1s "Auto-run" timer in `app/requests/[id]/page.tsx`).

### T6. Real AI reviewer
> Implement `reviewPullRequest({ diff, prd, tasks, memoryRules, ctx })` with the AI SDK `generateObject`. Schema: findings[] { file, line, text, blocking, criterion?: number }. Build the prompt from ONLY the context toggles that are on (ctx.prd, ctx.tasks, ctx.memory). Instruct: flag a blocking issue only if it violates an acceptance criterion, a memory rule, or is a security bug; everything else is non-blocking. Add a unit test with a fixed diff and mocked model.

### T7. GitHub integration (Octokit)
> Add `octokit` and a GitHub App (or PAT for dev). Implement: list repos for the connected installation, create branch `shipflow/<request-id>`, commit generated changes, open a PR with the PRD criteria as the description, fetch the PR diff for review, and post findings as a review with inline comments. Replace the mock diffs in `lib/diffs.ts` with the real diff. Add a webhook route `/api/github/webhook` that verifies the signature and updates PR status (merged -> step 7).

### T8. Billing (Razorpay)
> Add `razorpay`. Server routes: `POST /api/billing/order` (admin only, creates an order for the Pro plan) and `POST /api/billing/webhook` (VERIFY the X-Razorpay-Signature with HMAC SHA256 before doing anything). On `payment.captured` update workspace plan and credits and write a ledger row. Replace the mock checkout in `app/billing/page.tsx` with Razorpay Checkout.js. Use test keys only.

### T9. Ship it
> Deploy to Vercel. Add env vars, run migrations in the build step, add a `/api/health` route, and a README "Deploy" section. Add Playwright smoke tests: create request -> approve PRD -> approve plan -> open PR -> run fix loop -> approve -> shipped.

## Small polish tasks (do any time)
- Dark mode (Tailwind `darkMode: "class"`, toggle in sidebar, persist preference, set class before first paint).
- Replace the Tasks arrows with drag and drop (`@dnd-kit/core`).
- Toast stack: add an "Undo" for delete request.
- Empty states and skeleton loaders on every page.
- Accessibility pass: focus rings, aria-labels on icon buttons, keyboard nav in Board.
- Add `/requests/[id]` "Share link" that copies a read-only URL.
- Show per-request credit spend (sum of ledger rows tagged with the request id).
- Notifications bell: items from the "Needs your attention" queue.
- Add real charts to Review analytics with `recharts` fed from the findings/rounds tables.

## Demo-safety notes
- Keep `NEXT_PUBLIC_MOCK=1` working so you can always demo offline.
- Analytics and Simulator pages are SIMULATED results from the paper. Keep the labels. Once real data exists, add a second "Live" tab and do not mix them.
- Do not copy code from other repos without license checks and credit.
