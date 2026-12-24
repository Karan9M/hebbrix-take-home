# AI assistance

## Production QA

Codex added per-patient warnings in bulk review, higher-contrast controls, a live mobile editor total and notifications tied to completed saves. The new approval toast made four Playwright checks ambiguous because both the badge and the toast contained “approved”. The tests now match the exact badge text and check the notification separately.

All 29 Chrome tests passed on the production preview and again on Vercel. All 18 deployed files matched the tested build byte for byte. The 320px and 1440px double-click tests each reported one batch notification, one retry notification, three saves and zero duplicate requests.

## Earlier production fixes

The earlier full browser run used the development server. The three live smoke tests missed both issues below. Codex reproduced both on the previous Vercel deployment before changing the app.

- **Theme override.** With a dark OS preference, choosing light left the background at `rgb(16, 23, 22)`. The production CSS compiler had replaced every `light-dark()` with variables controlled by the OS media query. The Vite CSS target now preserves native `light-dark()` in supported browsers. The deployed stylesheet matched the local build byte for byte, with 47 native calls and no OS-only fallback. Chrome checks under both OS preferences showed that the selected background and heading colors changed immediately and persisted after reload.
- **Bulk confirmation.** Double-clicking Confirm for B-1004 and B-1006 opened the underlying B-1011 drawer at 1440 × 900. Starting the save emptied the fresh selection and unmounted the modal. The dialog now retains the reviewed batch, disables its actions and keeps Radix's overlay mounted until Motion completes the exit. The regression test saw no open drawer, two saves, one planned failure and zero duplicates.

Lint, type checking, all three Vitest tests and the production build passed. All 22 Playwright tests passed in Chrome against both the local production preview and [the redeployed site](https://hebbrix-take-home.vercel.app). The mock API checksum was unchanged.

## Implementation history

ChatGPT helped prepare the implementation brief. Codex set up the Git repository, frontend tooling, initial query and smoke tests. The supplied mock is the source of the clinic data and planned failures.

The initial HTML omitted a favicon. Chrome logged a 404 even though manual retry loaded the clinic. Playwright caught it through the console assertion. Declaring an empty favicon data URL cleared the error on rerun.

Codex added the learned rules screen, shared the save guard across both screens and wrote Playwright tests for partial failures, retries and cross-screen state. The R-04 test compares the AI summary on B-1014 before and after removing the rule.

Codex implemented the bills queue, actions and tests. The first version drew on Karan’s my-portfolio project. After Karan’s feedback, Codex used the ui-research, better-ui, better-motion and emil-design-eng skills to revise loading, typography, controls and interactions. The current version uses Geist and Geist Mono with PikaIcons and Motion for React.

Codex introduced a race when adding the drawer exit animation. The queue accepted clicks while the old drawer was still closing. In the slow B-1003 Playwright test, reopening the bill lost the click, even though the mock counted exactly one save. The fix keeps the modal active until Motion signals that the exit has finished. The rapid-reopen test passed twice in succession after the fix.

During review, Codex found that setting query retries to false still allowed TanStack Query to issue a fresh read on reconnect. In Chrome, going offline and online after the first load error made the error disappear without pressing Retry. The query client now disables automatic reconnect and window-focus refetches. The regression test in `e2e/rules.spec.ts` reconnects after a bill load failure, visits both screens and checks that each list recovers on explicit retry.
