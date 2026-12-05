# ShipFlow AI

ShipFlow AI is a human-governed multi-agent platform for requirement-grounded code review and software delivery. It moves a feature request through a clarified product requirements document (PRD), a task plan with acceptance criteria, agent-written code on an isolated branch, an AI review loop that can see the PRD, the task list and retrieved project memory, and a final human approval before shipping. A controlled, seeded simulation of the review stage uses a synthetic benchmark of 30 features and 210 pull requests with five seen defect types and one held-out type; across 30 runs, simulated F1 rises from 0.50 with the diff alone to 0.75 with the full loop, and simulated recall on the unseen type rises from 0.18 to 0.40. A small pilot on 10 real regressions from 7 public repositories tests the same review stage on real diffs.

## Delivery pipeline

1. Request: a feature request is captured and clarified.
2. PRD: the request becomes a product requirements document with acceptance criteria.
3. Tasks: the approved PRD is broken into tasks with acceptance criteria.
4. Code: a code agent implements the tasks on an isolated branch and opens a pull request.
5. Review: an AI reviewer examines the diff with the approved PRD, the task list and retrieved project memory.
6. Fix: blocking findings go to a fix agent, and the pull request is reviewed again. A circuit breaker stops the loop at K cycles.
7. Approval: a human reviews the result, decides whether to send it back or override the loop, and approves the pull request.
8. Shipped: the approved change is marked as shipped.

Four human gates control the flow: PRD approval, plan approval, the decision after the review and fix loop, and final approval before shipping. The PRD and the plan cannot advance without a person.

## Run the prototype

Requires Node.js 22 or later and pnpm 11.22.0.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev        # http://localhost:3000
pnpm build      # production build and TypeScript validation
pnpm start      # run the production build
```

The prototype keeps its state in the browser using localStorage. Use Settings, then Reset demo data, to restore the original examples.

Browser checks:

```sh
pnpm exec playwright install chromium
pnpm build
pnpm check
```

The suite starts the production server on port 3105. Set `DEMO_URL` to run the checks against an already deployed instance.

To deploy, import this repository at https://vercel.com/new, leave the root directory as `./`, and select the Next.js framework preset. No environment variables or backend services are required.

## Prototype features

- Requests, a stage board, and an eight-step request detail view with approvals and an audit trail.
- A review simulator with controls for context, round cap, fix success and regression rate.
- Per-file pull request diffs with review findings shown inline, plus an auto-run review and fix loop.
- Project memory that records rules learned from resolved blocking findings.
- Plans, credits, a mock checkout, team roles, and review analytics labelled as simulated.

## Pilot data

The `pilot/` folder contains the prompts, raw model replies, run logs, retries, and labels for the 10-case pilot. See `pilot/README.md` for the pilot scope and `pilot/pilot_labels.csv` for the labels.

## Status

UI prototype with mocked state. Backend not built. Research results from the simulation are simulated. A small pilot on 10 real pull requests (one run each) is included. The paper is an unpublished preprint.

## Citation

Cite as: Jain, P., Shinde, A., Hage, P., & Sarala, R. (2026). *ShipFlow AI: A Human-Governed Multi-Agent Platform for Requirement-Grounded Code Review and Software Delivery*. Zenodo. https://doi.org/10.5281/zenodo.24859877

## License

Released under the MIT License. See `LICENSE`.
