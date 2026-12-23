# AI assistance

ChatGPT helped prepare the implementation brief. Codex set up the Git repository, frontend tooling, initial query and smoke tests. The supplied mock is the source of the clinic data and planned failures.

The initial HTML omitted a favicon. Chrome logged a 404 even though manual retry loaded the clinic. Playwright caught it through the console assertion. Declaring an empty favicon data URL cleared the error on rerun.
