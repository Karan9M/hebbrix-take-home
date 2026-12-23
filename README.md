# Hebbrix clinic billing review

**Today’s bills** lets the clinic manager inspect flagged bills first, search by patient or ID, edit charges, reject with a reason or approve individually and in batches.

Use the drawer arrows to step through the filtered queue. The drawer remembers the order from when it opened, so approving an item in Pending keeps the next patient in sequence. Escape returns focus to the current row or the search box if the row has left the queue.

**What AI has learned** shows suggested rules first. Inspect their confidence, correction history and example bills, confirm a suggestion or remove a rule. Both screens share the rules query. Removing a rule leaves its ID, original AI notes and warnings on today’s bills.

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Reloading resets the in-memory data. Try `/?mock=empty`, `/?mock=load-error` or `/?mock=slow`.

The URL fragment (`#today` or `#learned`) preserves the active screen across refreshes and browser history. For example, open `/?mock=review#learned` to start with the rules and reviewer counter. Filters, selections and drafts stay in memory during navigation and reset on reload.

The header toggle switches between light and dark mode. The app follows the system appearance until you choose a theme, then saves that preference locally in the browser.

## How saves work

TanStack Query holds the list returned by the browser mock. React owns filters, selection and drafts. The editor validates whole rupees and positive quantities before calling the API. A successful edit replaces the cached bill with the server response and leaves approval to the manager.

At the app root, `useBillSaves` and `useRuleSaves` share a guard keyed by resource type and ID. It reserves all requested IDs synchronously before the first request, so two clicks in one render cannot start competing saves. Each handler releases its reservation in `finally`. Other records can save concurrently. Per-item failures, pending states and the queue selection survive screen changes.

To exercise a rule failure, open `/?mock=review` and confirm R-04. Its first save fails by design. Retry once to confirm, then remove it and inspect B-1014 to see how the original evidence is preserved.

Bulk approval merges successful records and leaves failures visible. Retry targets selected, retryable failures only. Try B-1004 and B-1006 on `/?mock=review` and watch the counter when retrying. No reads or writes retry automatically.

App strings live in `src/en.ts`. Currency, confidence and calendar dates use Indian locale formatting. The mock supplies patient information and AI text in English.

## Checks

- `npm run lint` and `npm run typecheck` check the source.
- `npm test` runs Vitest and React Testing Library.
- Install Chromium with `npx playwright install chromium` before `npm run test:e2e`, or set `BROWSER_CHANNEL=chrome` to use installed Chrome.
- `npm run build` type-checks and builds the static app into `dist/`.

If Vite is already running, set `TEST_URL` to its local URL before running Playwright.

Verified with Node 24 and Chrome. Lint, type checking, the production build, one component test and 19 browser tests passed. The mixed batch finished with three saves, one planned failure and zero duplicates. R-04 confirmation and retry produced two saves, one planned failure and zero duplicates. Responsive checks used 360px, 820px and 1440px browser viewports.
