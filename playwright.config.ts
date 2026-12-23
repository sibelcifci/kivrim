import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 4, timeout: 25_000,
  use: { actionTimeout: 5_000, baseURL: 'http://localhost:4180', viewport: { width: 1280, height: 860 }, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', colorScheme: 'light', permissions: ['clipboard-read', 'clipboard-write'] },
  webServer: { command: 'npm run build && npm run preview -- --port 4180 --strictPort', port: 4180, timeout: 60_000 },
})
