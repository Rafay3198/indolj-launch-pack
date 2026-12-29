import { defineConfig } from '@playwright/test'

// If `npm run dev` is already running, point the tests at it: E2E_URL=http://localhost:5173 npm run test:e2e
const running = process.env.E2E_URL

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  use: { baseURL: running ?? 'http://localhost:5199' },
  webServer: running ? undefined : { command: 'npx vite --port 5199 --strictPort', url: 'http://localhost:5199' },
})
