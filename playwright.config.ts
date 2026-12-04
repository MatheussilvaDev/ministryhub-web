import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de ponta a ponta contra o backend real (http://localhost:8080, que precisa estar no ar)
 * pelo `ng serve` com o proxy de /api. Mobile-first: o celular é o caso principal; o computador
 * confere o menu lateral.
 *
 * Fora do CI, `PW_CHROMIUM` aponta para um Chromium já instalado, se o do Playwright não estiver.
 */
const chromiumLocal = process.env['PW_CHROMIUM']
  ? { launchOptions: { executablePath: process.env['PW_CHROMIUM'] } }
  : {};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4200',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'celular-android', use: { ...devices['Pixel 7'], ...chromiumLocal } },
    { name: 'celular-iphone', use: { ...devices['iPhone 14'] } },
    {
      name: 'computador',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        ...chromiumLocal,
      },
    },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
