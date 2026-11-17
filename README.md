# ShipFlow AI: frontend prototype v3 (mock data, no backend)

Requires Node.js 22 or later and pnpm 11.22.0.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev        # http://localhost:3000
pnpm build      # production build and TypeScript validation
pnpm start      # run the production build
```

## Deploy on Vercel

Import this GitHub repository at https://vercel.com/new. The app is at the repository root: leave Root Directory as `./` and select the Next.js framework preset. Vercel detects `pnpm-lock.yaml`; use the default install/build/output settings. No environment variables or backend services are required.

Alternatively, run `vercel --prod` from this directory after signing into the Vercel CLI. GitHub integration deploys future pushes to `main` automatically when connected.

This is a frontend implementation demo. GitHub connection, AI reviews, invitations, and payments are simulated. Each browser keeps its own data in localStorage; visitors do not share workspace changes. Use Settings → Reset demo data before a presentation to restore the original examples.

## Browser checks

```sh
pnpm exec playwright install chromium
pnpm build
pnpm check
```

The eight browser checks cover navigation, purchased credits, request persistence and delivery, circuit-breaker approval, zero-credit handling, corrupt-storage recovery, simulator interaction, and mobile overflow. The suite starts the production server automatically on port 3105. Set `DEMO_URL` to run against an already deployed demo instead.

## What works (all client-side, state saved in localStorage)
- Dashboard: stats, pipeline counts, "Needs your attention" queue, recent activity.
- Requests: search, stage filter, CSV export, create (auto-opens the new request).
- Request detail: 8-step stepper with real gates
  - Approve PRD -> AI tasks generated -> Approve plan -> Open pull request (1 credit, creates findings) -> AI fix + re-review loop (1 credit/round, fixes can fail or add a regression) -> circuit breaker at 3 rounds -> human "send back" or "override" -> Approve & ship.
  - Tasks kanban (move, add, AI generate), reviewer-context toggles (PRD / tasks / memory) with simulated F1 estimate, round history, audit trail.
- Project memory: rules learned from fixed blocking issues or added by hand.
- Plans & credits: credit meter, ledger, mock Razorpay-style checkout, plan change, top-up. Reviews are blocked at 0 credits.
- Settings: connect a mock GitHub repo, team roles and invites, reset demo data.
- Review analytics: simulation results (labelled as simulated).

## New in v3
- Board page: all requests by stage with priority and owner.
- Review simulator: sliders for context, round cap K, fix success and regression rate; 5,000 simulated PRs in the browser (paper parameters).
- PR tab: per-file diffs with the AI findings shown inline.
- AI review tab: "Auto-run until clean or cap" loop.
- Request header: reassign owner, set priority P0-P2, delete request. Activity: export JSON. PR: copy description.
- Ctrl/Cmd+K command palette, mobile nav bar.
- State key bumped to v3. If the UI looks odd, Settings -> Reset demo data.

## Demo script (2 min)
1. Requests -> New request -> Generate PRD.
2. Approve PRD, Approve plan, Open pull request.
3. AI review tab: run fix rounds until clean or the circuit breaker trips.
4. Project memory: show a rule learned from a fix.
5. Plans & credits: credit drop, buy a pack.

## Next
See `OPENCODE_TASKS.md` for ordered, paste-ready prompts to turn this prototype into the real app.
