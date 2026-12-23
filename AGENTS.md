# AGENTS.md — Hebbrix Clinic Billing Review

This file is the single implementation brief for Codex. Read it and the supplied `mock-api.ts` before writing code. The original hiring brief and mock API are authoritative if any detail here conflicts. Requirements marked **must** come from the assignment; recommendations are implementation choices. The task is a small, polished, explainable take-home, not a speculative enterprise platform.

## 1. Goal and scope

A clinic in Ahmedabad has an AI assistant that prepares daily patient bills and learns from corrections. The clinic manager must inspect and approve or correct bills before they go out, and review the learned rules. Build a responsive, fully working **frontend** in React + TypeScript with two screens:
- **Today's bills**: review, approve, reject with a reason, edit line items and discount, visibly distinguish risky bills, multi-select and bulk approve with confirmation.
- **What AI has learned**: list learned rules, their confidence and evidence, confirm or remove rules.

Deadline: **Thursday 24 December 2026, end of day IST**. Aim to complete QA and submit by 18:00 IST. Employer suggests about four hours of work. Prioritize required behavior over polish or extras. A 30-minute walkthrough follows; Karan must understand and be able to defend every implementation choice.

No backend, database, authentication, payments, external AI/LLM calls, environment secrets, real medical data, analytics, or extra admin modules. No simulated API written from scratch. Do not add functionality to the supplied mock. Do not publish or send the assignment until Karan reviews and authorizes the final submission.

## 2. Non-negotiable employer requirements

- React with TypeScript, supplied mock API unchanged, called directly in the browser.
- Both screens fully functional, including edit, reject-with-reason, confirm/remove rule and confirmed bulk approve.
- Prevent duplicate saves, even rapid repeated clicks and conflicts between individual and bulk actions.
- Partial failures must identify which individual items failed; retry **only those** that failed and are retryable.
- Handle loading, empty, load-error and slow network states for both screens.
- Work on a laptop and a phone.
- All application-owned visible strings ready for future Gujarati translation.
- Provide GitHub and live links, short explanation of data/saving architecture, what could be improved, tools used and their purpose, and one genuine AI-generated mistake caught during implementation and how it was detected. If a requirement was skipped, explain it and the intended approach. Never fabricate an AI mistake, test evidence, or completion.

No numerical scoring rubric was shared. Reliability and UX are explicitly requested; code organization and explanation are practical quality goals.

## 3. Stack and scaffolding

Recommended: Vite + React + TypeScript (strict), Tailwind CSS, a small selected set of shadcn/ui or accessible Radix primitives, Lucide icons, TanStack Query for fetched server state and mutations, React local state/reducer for UI and drafts. Use Vitest + React Testing Library and Playwright for focused tests if feasible. Use npm with a committed lockfile, compatible versions, and ESLint. Choose lightweight alternatives if simpler. No state management library unless necessary. No Next.js SSR needed; keep this a static client-side app.

Existing repo has ONLY `mock-api.ts` and this file when added. Scaffold carefully in this folder; do not delete or overwrite the existing file or overwrite user work. If a scaffold command conflicts with a non-empty folder, generate into a separate temporary directory and selectively copy the required files. Do not use destructive commands. Record the original mock file hash or commit it first, verify it remains identical at the end. Use the original module path (e.g. import from root). Install dependencies, establish lint/typecheck/build scripts, and use incremental meaningful commits; do not manufacture a commit history. Keep lockfile and source, ignore node_modules, dist, test outputs and local config/secrets.

Suggested structure (adapt to actual need; don't create empty abstraction layers):

    hebbrix-take-home/
      AGENTS.md
      mock-api.ts                 # source-of-truth API, NEVER EDIT
      package.json
      package-lock.json
      index.html
      src/
        main.tsx
        app/
          App.tsx
          providers.tsx           # query client & shared save coordination
        features/
          bills/
            BillsScreen.tsx
            BillList.tsx
            BillDetails.tsx
            BillEditor.tsx
            ReviewActions.tsx
            BulkApproval.tsx
            bill-utils.ts
            useBills.ts
          learned-rules/
            RulesScreen.tsx
            RuleCard.tsx
            useLearnedRules.ts
        components/
          ui/                     # only UI primitives actually used
          LoadState.tsx
          SaveFeedback.tsx
        lib/
          api.ts                  # typed imports/re-exports of unchanged mock
          save-guard.ts           # shared per-item lock / operation state
          format.ts
        i18n/
          en.ts
          index.ts
        styles/
          globals.css
      tests/                      # or colocate focused unit/component tests
      e2e/
      README.md
      AI_NOTES.md                 # real usage, real mistake, evidence

Root guidance is this file, not duplicated PRDs. README and AI_NOTES are submission documentation, not additional requirements.

## 4. Actual mock API contract

Read the full original file. Only use exported types and functions; do not import private seeds or state.

| Function | Returns / behavior |
| --- | --- |
| getTodaysBills() | Promise<Bill[]> including pending and decided bills |
| approveBill(id) | Promise<Bill>; only pending can be approved |
| rejectBill(id, reason) | Promise<Bill>; pending only; non-blank trimmed reason |
| editBill(id, { lines?, discount? }) | Promise<Bill>; pending only; server recalculates total; **does not approve** |
| approveBills(ids) | Promise<BulkResult[]>; independent per-item saves, results in input order, can mix successes/failures |
| getLearnedRules() | Promise<LearnedRule[]> |
| confirmRule(id) | Promise<LearnedRule>; rule becomes confirmed |
| removeRule(id) | Promise<void>; remove that rule only |

Bill fields: id, clinic, patient { name, age, phone | null }, doctor, visitDate, visitType, previousVisitDate | null, lines (id, description, quantity, unitPrice), discount (whole rupees), total, paymentMode, status (pending/approved/rejected), rejectReason | null, ai (confidence 0–1, summary, appliedRuleIds, riskFlags), updatedAt. Rule fields: id, text, status (suggested/confirmed), confidence 0–1, learnedFrom (correctionCount, exampleBillIds, correctedBy, firstSeen, lastSeen), timesApplied.

Risk flags: high_amount, possible_duplicate, low_confidence, suggested_rule_used, missing_info. Use all five meaningful labels, not just an arbitrary confidence threshold. Confidence is a percentage for display, not proof of correctness. Historical example bill IDs are not today's bills; display them as evidence, not broken links. Rule removal/confirmation and bill edits do NOT change today's AI notes or warnings. If an applied rule was removed, keep its ID and clearly indicate unavailable/removed instead of inventing new AI information.

MockApiError.code: NETWORK (retryable), DUPLICATE, ALREADY_DECIDED, NOT_FOUND, INVALID (non-retryable). Use error.retryable, not string matching. Distinguish actionable validation errors from transient failures and unexpected errors. Mock NETWORK means no server write; safe retry. For ALREADY_DECIDED or NOT_FOUND, reconcile with authoritative list instead of retrying blindly.

Fixtures: normal latency ~0.6–1.4s; B-1004, B-1009, B-1013 and R-04 fail once; B-1017 fails 3 times. Failure budget belongs to each ID across operation types; after that saves work. State resets on browser refresh intentionally. Do not persist fake truth in localStorage or intercept/alter the fixture. Do not expose reviewer panel yourself or falsify metrics.

URL modes, read once on page load:
- ?mock=empty: no bills, rules still present.
- ?mock=load-error: first load of each list fails, explicit retry succeeds.
- ?mock=slow: all calls take 3–5s.
- ?mock=review: supplied reviewer counter shows saves sent, planned failures and sent twice.
- ?mock=slow,load-error,review (combined). In-app navigation must preserve query and app state; no full reload or location search edits. Use client-side tabs or routing with correct static deployment behavior.

## 5. Screen 1 — Today's bills

### Information hierarchy and workflow
Use clinic name and today's date, compact two-screen navigation, meaningful counts for pending/reviewed/risky (derive from actual records), and the review queue. Default to pending bills, with clear filters for all/approved/rejected and needs review (risk flags), ordered sensibly with risky pending first; make it easy to find any ID and patient. Search/filter is a UX enhancement, not a requirement; implement if core works. Counts update after successful operations, not optimistic guesses. Show payment mode, doctor, visit type, total and status; emphasize risk with text and icon, not color alone. Show all bills via All and preserve already-decided status. Desktop list/table + detail panel/drawer; mobile use cards or compact rows and a full-width detail sheet. No hidden mandatory action behind hover.

Click a record to inspect full patient and visit details (missing phone shown gracefully), items with quantity / unit price / line total, discount and final total, AI explanation and confidence, applied rules and risk flags. For approved/rejected bills present read-only; display rejection reason when available. Keep risk flags visible after modifications/approval because AI evidence is unchanged.

Pending actions:
- Approve: save and update from returned Bill; disable conflicting actions while pending and announce progress.
- Reject: require non-empty reason; accessible confirmation/editable form; display error inline and preserve reason on failure.
- Edit: allow add/remove/change line description, quantity, unit price and discount. Maintain local draft separate from server snapshot. Whole-rupee nonnegative prices and discount, positive integer quantity, at least one line, nonblank descriptions, discount <= subtotal. Show live subtotal and total, validate before network call. No change to original bill until save succeeds. Cancel restores server snapshot (confirm discard if dirty). Save edits only; action to approve separately. During a failed save preserve all inputs; retry same validated snapshot if unchanged, or consciously discard failure and submit revised draft. Use server response for actual final total.
- Confirmation dialog for bulk: select pending, not busy bills only. Display count, total and risky count/warning if any; allow cancel without a single save. Selection should be explicit and scoped to visible eligible items or clearly label hidden selections; clear or reconcile selections when changing filters. Never include previously decided items. On confirm, snapshot distinct selected IDs once, acquire locks before calling approveBills, show saving per item. Apply successful results immediately when received and deselect successes. Keep failed rows visible with specific reason, selection/status and retry controls. On retry send only still-eligible retryable failed IDs. No all-or-nothing rollback of successful approvals.

## 6. Screen 2 — What AI has learned

Show suggested versus confirmed, wording, confidence percentage, source correction count, corrected by, example bill IDs, first/last observed dates and times applied. Clearly separate or filter suggested rules so manager knows which need review. Confirm suggested rules, remove either kind after clear confirmation. On confirm use server result; on remove remove only after success. Show per-rule pending and inline retry on NETWORK; prevent duplicate confirm/remove. If empty, show honest no-rules state. Removing a rule must not modify historical bills or their AI notes. No invented AI learning, no manual rule creation unless specifically requested later.

## 7. Save reliability: central invariant

**One in-flight mutation per resource ID (bill or rule), across every entry point.** A disabled button alone is not enough: React state updates may not have rendered before a second click. Use a synchronously acquired Set/Map/ref guard owned above both screens or equivalent atomic coordinator. Namespaced keys (bill:id, rule:id). Acquire BEFORE the first await / mutation invocation, including all distinct eligible IDs for a bulk operation. Do not hold a lock across an entire navigation lifetime. Release in finally. Keep UI pending state driven by the shared registry. Do not use independent competing mutation locks or clear locks when a component unmounts. Different items may save concurrently. No background automatic retries of mutations; explicit user retry for controlled behavior. Never auto-retry non-retryable errors. Disable/reconcile stale controls for decided/removed items.

Maintain canonical fetched lists in one query cache (or one well-designed reducer), independent transient per-resource mutation state with operation type, pending/failed status, retryability, message, and original payload where necessary. Keep editing drafts separate. React StrictMode must not cause duplicate mutations; effects are for reads, never for writes triggered by render or mount. No initial auto retry hiding load-error test. Use stable query keys; prevent stale reads from overwriting successful new data (cancel/reconcile in-flight reads or sequence results; configure refetch behavior deliberately). After mutations patch from API result, invalidate/reconcile if necessary; never refetch via reload. Bulk is not a single boolean: process per-ID results, mark successes and failures separately, unlock in finally, surface failed retry only. Clicking Retry repeatedly while pending is also guarded. If switching screens during save, shared state and locks survive. On terminal errors offer appropriate refresh/review, not phantom success.

Illustrative lifecycle (adapt, do not cargo-cult):
- Validate intent/eligibility -> acquire IDs synchronously -> mark saving -> invoke API once -> update canonical data from results or retain failure + draft -> release locks -> announce status.
- Avoid optimistic approvals: billing decisions must reflect confirmed results, not hopeful client state.
- Error messages should tell a manager what to do next. Never obscure failure behind a success toast; use inline error + retry, with optional short toast.
- Do not cancel a write because a filter/panel/tab changed. Avoid uncontrolled races and duplicate requests.

## 8. UI/UX quality bar

This is a clinic manager's daily work tool, not a product marketing site. Design for speed, calmness and clarity. Preferred style: warm neutral/light background, white content surfaces, readable dark text, distinct single primary accent (e.g. restrained healthcare teal), amber/red for risk/error, green for confirmed, strong typography, subtle borders, consistent 8px spacing rhythm. Use a restrained sidebar/header and clear hierarchy. Status chips are only for meaningful states. Tables are dense but legible; numbers right aligned with tabular numerals; visible rupee formatting. Avoid default purple gradients, unnecessary glows, giant empty hero, decorative charts, fake metrics, gimmicky AI badges and stock art. No motion that slows interaction; use short subtle transitions, honor reduced motion. Avoid needless dark mode or extra screens.

Phone at 360px: no horizontal viewport scrolling; readable stacked details, touch controls about 44px, accessible sticky action bar if useful, handle mobile keyboard in edit form, no overlapping toasts/dialogs. Tablet and 1440px desktop also check. Provide descriptive buttons/icons, labels, keyboard navigation, focus management in dialogs, Escape/cancel where appropriate, visible focus, status updates announced via aria-live, good contrast and sufficient touch target sizes. Use real loading skeletons or progress states so slow calls aren't mistaken for hangs. Distinguish actual no bills from a filtered-empty view and load error. No disabled spinner stuck after failure.

## 9. Gujarati readiness / formatting

Centralize app-owned visible text in one typed dictionary (`en.ts` + translation function or i18n library): headings, buttons, status/risk labels, empty/loading/error text, validation messages, dialog labels, toasts, accessibility names, pluralization and bulk summaries. Use named interpolation variables, not concatenation of English fragments. Map API error codes to localizable user messages; avoid direct English API error strings where possible. Keep supplied patient/doctor/line names and AI summary/rule text as data (mock is supplied English, do NOT alter); explain backend localization would be future work. Use locale-aware Intl.NumberFormat for INR and Intl.DateTimeFormat for dates. Parse YYYY-MM-DD as local/calendar date to avoid timezone drift. Confidence 0.71 -> 71%. Actual Gujarati translation is not required, but text should be ready and layouts tolerate longer script text.

## 10. Quality gates and acceptance matrix

Create tests that exercise real UI interactions or test the extracted save coordinator; do not modify the mock API to make tests pass. Use its fixture modes; no arbitrary sleeps when waiting for visible states. Fresh page for each independent fixture test. Verify these before claiming completion:

| Test | Expected result |
| --- | --- |
| Normal first load | 20 bills (17 pending, 3 approved), 5 rules (3 suggested), accurate derived amounts/counts |
| B-1012 duplicate risk | Visible risk + AI narrative; inspect B-1011 reference; no forced rejection |
| Approve B-1003 rapidly twice (?mock=slow,review) | One save, zero sent twice; becomes approved |
| Mixed B-1004 + B-1006 bulk | Confirmation; cancel sends 0; confirm sends 2, 1004 fails once, 1006 succeeds; retry sends one additional save only; zero sent twice |
| B-1017 approval | Fails three times, succeeds fourth; repeated retry/pending guard works |
| Reject blank then valid reason (e.g. B-1009) | Blank blocked; valid first save fails; reason retained; retry succeeds with reason |
| Invalid edit then valid edit (e.g. B-1013) | Bad input/discount blocked; first valid save fails, draft retained; retry succeeds, total from server; still pending |
| Rule R-04 confirm | First fails; retry succeeds, no duplicate. Remove applicable rule and ensure historical bill notes remain unchanged |
| ?mock=empty | Bills empty state; rules still accessible |
| ?mock=load-error | Each screen initially errors on first fetch; Retry visibly recovers; no silent auto retry hiding error |
| ?mock=slow,review | Saving/loading visible, can't spam approve, edit/reject/bulk conflicts or retry during pending; switching screens respects locks |
| ?mock=slow,load-error,review | Combined modes usable; no stale cache overwrites or duplicate saves |
| Mobile / keyboard | 360px and desktop 1440px; no overflow, readable dialogs, accessible controls and focus |
| Refresh | Intentionally resets mock state; no stale claimed persistence |

Verify exact reviewer count delta, not only final state. On a fresh page mixed two-item scenario should end with 3 saves sent, 1 planned failure, 0 sent twice. Do not try to manipulate review counter. Record tests executed, actual outcomes, failures/fixes, limitations. Prefer a small trustworthy test suite over lots of snapshot tests. Run npm install (or npm ci), npm run lint, npm run typecheck, npm test (define a non-watch command), npm run build; run real browser smoke/end-to-end and DevTools console check. Check original mock API hash after build. If any test fails, diagnose root cause, fix, rerun. If unable to verify, be explicit.

## 11. Code craftsmanship and process

- Strict types and actual exported API contract; no any/as unknown shortcuts, no blanket eslint-disable/ts-ignore. Use discriminated unions and typed error narrowing.
- Pure functions for totals, validation, sorting, formatting. Keep network boundary and operation coordination isolated from presentational components.
- Prefer clear names and small direct functions; extract repeated behavior only when it genuinely simplifies. Don't create an architecture for imaginary future features.
- Use semantic HTML, accessible primitives, stable record keys (not array indexes for editable rows), predictable state ownership and immutable updates. Do not mutate cached arrays or query data directly.
- Avoid stale closures and unguarded promises. Never swallow errors, make false success claims or introduce auto retries outside spec.
- Keep all interactions usable on normal and slow connections; no fake setTimeout for hiding actual state. Keep expensive re-rendering reasonable. No fake UI buttons, placeholder routes, unnecessary dependencies or unreachable code. Document *why* a non-obvious guard exists, not line-by-line restatement.
- Use genuine incremental progress. Start with functional foundation, then polish. Verify after each milestone. Maintain brief README and AI_NOTES as work proceeds; no claims of tests or features until run.
- Keep user-owned work intact; never push, deploy to public, send email, enable paid services or expose credentials without user direction. Free static deployment on Vercel when approved; build output dist, correct routing fallback if needed. No API keys or .env necessary.

## 12. Suggested sequence (4h target, adjust as necessary)

1. 0:00–0:35: inspect mock, scaffold, types/wrappers, layout, dictionaries, establish state and shared lock model.
2. 0:35–1:45: bills list/details, filter, edit validation, approve/reject, per-item pending/failure and retry.
3. 1:45–2:25: confirmed bulk selection, partial success, retry and rules screen.
4. 2:25–3:10: responsive/mobile UX, accessible error/empty/loading states, visual polish, translation audit.
5. 3:10–4:00: tests, exercise real fixture failures and review counter, lint/typecheck/build, README/AI notes, deployment readiness. Stop extras if deadline is close.

P0 = all employer requirements and reliability. P1 = compact polished layout, search/filter, good accessibility and responsive adaptation. P2 = optional conveniences only after P0/P1. No new AI integrations or auth.

## 13. Submission checklist / walkthrough notes

README: problem and two screens, quickstart (Node/npm prerequisite; npm ci; npm run dev), architecture and state flow, mock reset behavior/fixture URLs, validation and concurrency mechanism, test commands and actual results, known limitations and next steps. AI_NOTES: list tools actually used (including ChatGPT for this planning document, Codex implementation if used); what each contributed; actual AI suggestion that was incorrect with before/after explanation, how it was caught and test evidence. Karan should review and correct this record; do not fabricate a bug. If no real mistake identified, say that truthfully and note what was checked.

Before submitting: verify GitHub repository access and deployed link as an unauthenticated reviewer; no exposed real data or secrets, mock file unchanged, both screens functional, README explains features and omissions, no broken links. Employer asks for a reply in original assignment email with GitHub + live links, brief data/saving explanation, improvements, AI tools + actual mistake caught, and skipped items if any. Prepare draft, do not send until user approves. User owns final review.

Walkthrough: show one risky bill and editable line totals; demonstrate mixed failure bulk and reviewer counter with zero doubled saves; retry just failed bill; confirm a suggested rule; show phone layout and localization approach; explain state ownership and why no fake backend. Be ready to explain exactly how a double click is stopped before render, how partial batches reconcile, and what would change for a real server (authorization, audit trail, server-side idempotency, persistent data, privacy, concurrency/version checks). Do not overstate production readiness of this in-memory demo.

## Start here

Inspect existing files and git status. Summarize the implementation plan and key invariants in a few bullets, then implement in the sequence above. Keep the original mock untouched. Work through reversible blockers yourself; verify via actual browser and test runs, and clearly state anything you cannot verify. Deliver a reproducible build for Karan to understand and review, not a decorative mockup.
