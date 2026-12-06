const { defineConfig } = require('@playwright/test');
const base = require('./playwright.config');
module.exports = defineConfig({
  ...base,
  testDir: './demo',
  outputDir: 'demo-results',
  timeout: 180000,
  retries: 0,
  reporter: 'list',
  use: { ...base.use, viewport: { width: 1280, height: 900 },
    video: { mode: 'on', size: { width: 1280, height: 900 } } },
});
