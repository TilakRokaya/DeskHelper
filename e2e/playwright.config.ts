import { defineConfig, devices } from '@playwright/test'
import { clientOrigin, port, testEnv } from './support/test-env.ts'

const isCI = !!process.env.CI

const apiUrl = `http://localhost:${port}`

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: clientOrigin,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Never reuse a running server: it could be connected to another database
  webServer: [
    {
      name: 'API',
      // Creates the database if needed, applies migrations and adds the admin before starting
      command: 'bun run start:e2e',
      cwd: '../server',
      url: `${apiUrl}/api/health`,
      // These override server/.env. Outside production, the login rate limit is off
      env: { ...testEnv, NODE_ENV: 'development' },
      reuseExistingServer: false,
    },
    {
      name: 'Client',
      command: `bun run dev --port ${new URL(clientOrigin).port} --strictPort`,
      cwd: '../client',
      url: clientOrigin,
      env: { API_URL: apiUrl, NODE_ENV: 'development' },
      reuseExistingServer: false,
    },
  ],
})
