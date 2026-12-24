import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Keep light-dark() tied to the active color-scheme, including manual overrides.
  build: { cssTarget: ['chrome123', 'firefox120', 'safari17.5'] },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
