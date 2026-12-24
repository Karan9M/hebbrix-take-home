# Hebbrix clinic billing review

[Open the live demo](https://hebbrix-take-home.vercel.app) · [Try the save counter](https://hebbrix-take-home.vercel.app/?mock=review)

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

The bulk dialog shows each patient's risk flags before confirmation. After the API responds, a single notification reports the approved and failed counts. Successful records update immediately and failures stay visible inline. Retry targets selected, retryable failures only. Try B-1004 and B-1006 on `/?mock=review` and watch the counter when retrying. No reads or writes retry automatically.

App strings live in `src/en.ts`. Currency, confidence and calendar dates use Indian locale formatting. The mock supplies patient information and AI text in English.

## Checks

- `npm run lint` and `npm run typecheck` check the source.
- `npm test` runs Vitest and React Testing Library.
- Install Chromium with `npx playwright install chromium` before `npm run test:e2e`, or set `BROWSER_CHANNEL=chrome` to use installed Chrome.
- `npm run build` type-checks and builds the static app into `dist/`.

To test the production build, run `npm run build` and `npm run preview`, then set `TEST_URL` to the printed URL before running Playwright. The same suite accepts the live URL.

Verified with Node 24 and Chrome. Lint, type checking, the production build and all three Vitest tests passed. All 29 Playwright tests passed against both the production preview and the public Vercel URL. The supplied mock’s SHA-256 matched the original after the build.

| Scenario | Saves sent | Planned failures | Sent twice |
| --- | ---: | ---: | ---: |
| Approve B-1004 and B-1006, retry B-1004 | 3 | 1 | 0 |
| Approve all 17 pending bills, retry outstanding failures | 23 | 6 | 0 |
| Confirm R-04 and retry | 2 | 1 | 0 |

## Limitations and next steps

Responsive checks used 320px, 360px, 820px and 1440px Chrome viewports. Physical phone keyboards and screen readers still need hands-on testing. Gujarati copy and locale-specific layout checks would follow translation. Patient data and AI explanations would need localized content from the service.

The save guard coordinates one app instance. A production service would also need persistent records, authorization, audit history, idempotency keys and version checks for simultaneous reviews on different devices.
