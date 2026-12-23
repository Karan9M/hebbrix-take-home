# AI assistance

ChatGPT helped prepare the implementation brief. Codex set up the Git repository, frontend tooling, initial query and smoke tests. The supplied mock is the source of the clinic data and planned failures.

The initial HTML omitted a favicon. Chrome logged a 404 even though manual retry loaded the clinic. Playwright caught it through the console assertion. Declaring an empty favicon data URL cleared the error on rerun.

Codex added the learned rules screen, shared the save guard across both screens and wrote Playwright tests for partial failures, retries and cross-screen state. The R-04 test compares the AI summary on B-1014 before and after removing the rule.

Codex implemented the bills queue, actions and tests. The better-ui and emil-design-eng skills guided surface and motion choices. The warm palette, dotted dividers and Inter and Schibsted Grotesk pairing came from Karan’s my-portfolio project.

Codex initially animated the entire bill drawer from zero opacity. A 360px screenshot during entry showed the queue text through the bill details, even with reduced motion enabled. The drawer now stays opaque and uses only a short translation that Motion suppresses for reduced motion.
