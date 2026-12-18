// Captures README screenshots from a production build.
// Usage: npm run build && npm run capture
// Uses Playwright's bundled Chromium, or set CHROME_PATH to use an installed Chrome.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const outDir = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const viewports = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 2, suffix: '' },
  mobile: { width: 390, height: 844, deviceScaleFactor: 3, suffix: '-mobile', isMobile: true, hasTouch: true },
};

async function freshPage(browser, viewport) {
  const { width, height, suffix, ...device } = viewport;
  const context = await browser.newContext({ viewport: { width, height }, ...device, colorScheme: 'dark', reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(baseUrl);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#main');
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

async function setState(page, mutate) {
  await page.evaluate((source) => {
    const state = JSON.parse(localStorage.getItem('bench:v1'));
    new Function('state', source)(state);
    localStorage.setItem('bench:v1', JSON.stringify(state));
    // Stop the app's unload flush from overwriting the injected state during reload.
    Storage.prototype.setItem = () => {};
  }, mutate);
  await page.reload();
  await page.waitForSelector('#main');
  await page.evaluate(() => document.fonts.ready);
}

const shots = {
  'hero-dashboard': async (page, isMobile) => {
    await setState(page, "state.prefs.view = 'scratchpad';");
    if (isMobile) await page.getByRole('button', { name: 'Open command palette' }).first().click();
    else await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('note');
    await page.waitForTimeout(250);
  },
  'snippet-vault': async (page, isMobile) => {
    await setState(page, "state.prefs.view = 'snippets'; state.activeSnippetId = state.snippets.find(s => s.language === 'sql').id;");
    if (isMobile) await page.getByRole('button', { name: /Top N per group/ }).click();
  },
  'dev-utilities': async (page) => {
    await setState(page, "state.prefs.view = 'utilities'; state.prefs.utilityTab = 'json';");
  },
  'contrast-checker': async (page) => {
    await setState(page, "state.prefs.view = 'utilities'; state.prefs.utilityTab = 'color';");
  },
  'focus-timer': async (page) => {
    await setState(
      page,
      "state.prefs.view = 'focus'; Object.assign(state.timer, { mode: 'work', status: 'running', endsAt: Date.now() + (17 * 60 + 42) * 1000, cycleCount: 2 }); Object.assign(state.stats, { sessionsToday: 2, focusMinutesToday: 50, totalSessions: 37 });",
    );
    await page.waitForTimeout(400);
  },
};

const server = await preview({ preview: { port: 4317, strictPort: true } });
const baseUrl = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
await mkdir(outDir, { recursive: true });

try {
  for (const viewport of Object.values(viewports)) {
    for (const [name, prepare] of Object.entries(shots)) {
      const { context, page } = await freshPage(browser, viewport);
      await prepare(page, Boolean(viewport.isMobile));
      await page.waitForTimeout(250);
      const file = `${outDir}${name}${viewport.suffix}.png`;
      await page.screenshot({ path: file });
      console.log('✓', file.replace(outDir, 'docs/screenshots/'));
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
