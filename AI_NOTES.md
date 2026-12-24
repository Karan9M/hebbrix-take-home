# AI assistance

ChatGPT helped prepare the implementation brief. Codex set up the Git repository, frontend tooling, initial query and smoke tests. The supplied mock is the source of the clinic data and planned failures.

The initial HTML omitted a favicon. Chrome logged a 404 even though manual retry loaded the clinic. Playwright caught it through the console assertion. Declaring an empty favicon data URL cleared the error on rerun.

Codex added the learned rules screen, shared the save guard across both screens and wrote Playwright tests for partial failures, retries and cross-screen state. The R-04 test compares the AI summary on B-1014 before and after removing the rule.

Codex implemented the bills queue, actions and tests. The first version drew on Karan’s my-portfolio project. After Karan’s feedback, Codex used the ui-research, better-ui, better-motion and emil-design-eng skills to revise loading, typography, controls and interactions. The current version uses Geist and Geist Mono with PikaIcons and Motion for React.

Codex introduced a race when adding the drawer exit animation. The queue accepted clicks while the old drawer was still closing. In the slow B-1003 Playwright test, reopening the bill lost the click, even though the mock counted exactly one save. The fix keeps the modal active until Motion signals that the exit has finished. The rapid-reopen test passed twice in succession after the fix.

During review, Codex found that setting query retries to false still allowed TanStack Query to issue a fresh read on reconnect. In Chrome, going offline and online after the first load error made the error disappear without pressing Retry. The query client now disables automatic reconnect and window-focus refetches. The regression test in `e2e/rules.spec.ts` reconnects after a bill load failure, visits both screens and checks that each list recovers on explicit retry.
