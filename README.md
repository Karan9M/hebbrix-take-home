# Hebbrix clinic billing review

Today’s bills lets the clinic manager inspect flagged bills first, search by patient or ID, edit charges, reject with a reason or approve individually and in batches. Applied rules appear alongside the original AI notes. The separate rule management screen is still pending.

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Reloading resets the in-memory data. Try `/?mock=empty`, `/?mock=load-error` or `/?mock=slow`.

## How saves work

TanStack Query holds the list returned by the browser mock. React owns filters, selection and drafts. The editor validates whole rupees and positive quantities before calling the API. A successful edit replaces the cached bill with the server response and leaves approval to the manager.

Every bill action goes through `useBillSaves` at the app root. A ref holds a set of bill IDs. The handler checks and reserves the entire selection synchronously before the first request, so two clicks in the same render cannot start competing saves. It releases the IDs in `finally`. The UI tracks pending and failed operations per bill.

Bulk approval merges successful records and leaves failures visible. Retry targets selected, retryable failures only. Try B-1004 and B-1006 on `/?mock=review` and watch the counter when retrying. No reads or writes retry automatically.

App strings live in `src/en.ts`. Currency, confidence and calendar dates use Indian locale formatting. The mock supplies patient information and AI text in English.

## Checks

- `npm run lint` and `npm run typecheck` check the source.
- `npm test` runs Vitest and React Testing Library.
- Install Chromium with `npx playwright install chromium` before `npm run test:e2e`, or set `BROWSER_CHANNEL=chrome` to use installed Chrome.
- `npm run build` type-checks and builds the static app into `dist/`.

If Vite is already running, set `TEST_URL` to its local URL before running Playwright.

Verified with Node 24 and Chrome. Lint, type checking, the production build, one component test and ten browser tests passed. The mixed batch finished with three saves, one planned failure and zero duplicates. Responsive checks used 360px, 820px and 1440px browser viewports.
