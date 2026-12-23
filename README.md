# Hebbrix clinic billing review

The initial scaffold loads the clinic from the supplied browser API. The billing and learned-rule workflows are planned for subsequent commits.

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Reloading resets the in-memory data. Try `/?mock=empty`, `/?mock=load-error` or `/?mock=slow`.

React runs in Strict Mode. TanStack Query caches reads for the session and leaves retries to the user. Future writes should update the cache from successful API results and share a synchronous per-record lock across individual and bulk actions.

## Checks

- `npm run lint` and `npm run typecheck` check the source.
- `npm test` runs Vitest and React Testing Library.
- Install Chromium with `npx playwright install chromium` before `npm run test:e2e`, or set `BROWSER_CHANNEL=chrome` to use installed Chrome.
- `npm run build` type-checks and builds the static app into `dist/`.
