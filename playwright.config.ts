import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './e2e',
  use: { baseURL, channel: process.env.BROWSER_CHANNEL },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --strictPort',
    url: baseURL,
  },
})
