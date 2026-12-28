import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4173/Reality-RPG/'

/** Os testes usam a versão compilada (rode npm run build antes). */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 20_000,
  reporter: 'list',
  use: { baseURL: url, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', trace: 'retain-on-failure' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url, reuseExistingServer: false },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'chromium', use: { ...devices['Pixel 7'] } },
  ],
})
