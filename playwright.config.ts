import { defineConfig } from '@playwright/test'

const CHROME_PATH =
  process.env.PLAYWRIGHT_CHROME_PATH ??
  '/home/ksclk/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: {
    timeout: 15_000,
  },
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: CHROME_PATH,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    },
  },
})
