import { defineConfig } from '@playwright/test';

// Playwright sam pokreće lokalni server za shop prije testova.
// Na Linuxu/macOS-u umjesto "python" napisati "python3".
export default defineConfig({
  testDir: 'src',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:8080',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'python -m http.server 8080 --directory sut',
    url: 'http://localhost:8080',
    reuseExistingServer: true,
  },
});
