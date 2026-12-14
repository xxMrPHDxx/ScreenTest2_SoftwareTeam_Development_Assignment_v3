import { existsSync } from 'node:fs';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

import { startServer } from '../scripts/serve.mjs';

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ].filter(Boolean);

  const executablePath = candidates.find((candidate) => existsSync(candidate));
  if (!executablePath) {
    throw new Error(
      'No Chrome/Edge executable found for browser tests. Set CHROME_PATH to a Chromium-based browser.',
    );
  }
  return executablePath;
}

describe('workstation package console in Chrome', () => {
  let appServer;
  let browser;
  let page;

  before(async () => {
    appServer = await startServer({ port: 0 });
    browser = await chromium.launch({
      executablePath: findBrowserExecutable(),
      headless: true,
    });
    page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  });

  after(async () => {
    await browser?.close();
    await appServer?.close();
  });

  async function loadApp(viewport = { width: 1920, height: 1080 }) {
    await page.setViewportSize(viewport);
    await page.goto(appServer.url, { waitUntil: 'load' });
  }

  async function dialogIsOpen(dialogId) {
    return page.locator(`#${dialogId}`).evaluate((element) => element.open);
  }

  async function activeElementId() {
    return page.evaluate(() => document.activeElement?.id ?? null);
  }

  async function gridColumnCount() {
    return page.locator('#packages-grid').evaluate((element) => {
      const columns = getComputedStyle(element).gridTemplateColumns;
      return columns.split(' ').filter(Boolean).length;
    });
  }

  async function horizontalOverflowPixels() {
    return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  }

  it('renders MES 10 from the reference as four equal columns at 1920 x 1080', async () => {
    await loadApp();

    assert.equal(await page.locator('#active-mes-label').innerText(), 'MES 10');
    assert.equal(await page.locator('[data-mes="MES 10"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-mes="MES 11"]').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('#packages-summary').innerText(), '9 packages');

    const cards = page.locator('.package-card');
    assert.equal(await cards.count(), 9);

    const firstCard = cards.first();
    assert.equal(await firstCard.locator('.package-meta dd').nth(0).innerText(), '0506841');
    assert.equal(await firstCard.locator('.package-meta dd').nth(1).innerText(), 'C16724');
    assert.equal(await firstCard.locator('.package-meta dd').nth(2).innerText(), '6 / 6');
    assert.ok((await firstCard.locator('.grade-chip').innerText()).includes('QP247'));
    assert.ok((await firstCard.locator('.layer-tile--code').innerText()).includes('K'));
    assert.ok((await firstCard.locator('.layer-tile--value').innerText()).includes('54'));
    assert.equal(await firstCard.locator('.status-bar').innerText(), 'CLOSED');

    const secondCard = cards.nth(1);
    assert.equal(await secondCard.locator('.status-bar').innerText(), 'OPEN');
    assert.ok((await secondCard.locator('.layer-tile--value').innerText()).includes('18'));

    assert.equal(await gridColumnCount(), 4);
    assert.ok((await horizontalOverflowPixels()) <= 0, 'page should not scroll horizontally');

    const tops = await cards.evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().top)),
    );
    assert.ok(tops.slice(0, 4).every((top) => top === tops[0]), 'first four cards share a row');
    assert.ok(tops[4] > tops[0], 'fifth card starts the next row');

    const sizes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return `${Math.round(rect.width * 100) / 100}x${Math.round(rect.height * 100) / 100}`;
      }),
    );
    assert.equal(new Set(sizes).size, 1, 'all cards should have consistent dimensions');
  });

  it('switches between MES 10 and MES 11 package lists', async () => {
    await loadApp();
    const cards = page.locator('.package-card');

    await page.locator('[data-mes="MES 11"]').click();

    assert.equal(await page.locator('#active-mes-label').innerText(), 'MES 11');
    assert.equal(await page.locator('[data-mes="MES 10"]').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('[data-mes="MES 11"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#packages-summary').innerText(), '8 packages');
    assert.equal(await cards.count(), 8);

    const mes11Text = (await cards.allInnerTexts()).join('\n');
    assert.ok(mes11Text.includes('0507101'));
    assert.ok(mes11Text.includes('QP310'));
    assert.ok(!mes11Text.includes('0506841'), 'MES 10-only cards should be removed');

    await page.locator('[data-mes="MES 10"]').click();
    assert.equal(await page.locator('#active-mes-label').innerText(), 'MES 10');
    assert.equal(await page.locator('#packages-summary').innerText(), '9 packages');
    assert.equal(await cards.count(), 9);
  });

  it('reflows the grid on narrower viewports and allows vertical scrolling', async () => {
    await loadApp({ width: 1024, height: 768 });
    assert.equal(await gridColumnCount(), 3);
    assert.ok((await horizontalOverflowPixels()) <= 0);

    await page.setViewportSize({ width: 768, height: 768 });
    assert.equal(await gridColumnCount(), 2);
    assert.ok((await horizontalOverflowPixels()) <= 0);

    await page.setViewportSize({ width: 390, height: 480 });
    assert.equal(await gridColumnCount(), 1);
    assert.ok((await horizontalOverflowPixels()) <= 0);

    const scrollState = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      bodyOverflowY: getComputedStyle(document.body).overflowY,
    }));
    assert.ok(
      scrollState.scrollHeight > scrollState.viewportHeight,
      'narrow viewport should have scrollable content',
    );
    assert.notEqual(scrollState.bodyOverflowY, 'hidden');

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() => window.scrollY > 0);
  });

  it('Scan Label focuses the scan input and does not open a popup', async () => {
    await loadApp();

    assert.equal(await activeElementId(), 'scan-input', 'scan input starts focused');

    await page.locator('#create-package-button').focus();
    assert.equal(await activeElementId(), 'create-package-button');

    await page.locator('#scan-label-button').click();
    assert.equal(await activeElementId(), 'scan-input');
    assert.equal(await dialogIsOpen('scan-result-dialog'), false);
    assert.equal(await dialogIsOpen('create-package-dialog'), false);
    assert.equal(await dialogIsOpen('scan-layer-dialog'), false);
  });

  it('shows the entered label on Enter and ignores empty or whitespace input', async () => {
    await loadApp();
    const input = page.locator('#scan-input');
    const error = page.locator('#scan-error');
    const scanDialog = page.locator('#scan-result-dialog');

    await input.press('Enter');
    assert.equal(await dialogIsOpen('scan-result-dialog'), false);
    await error.waitFor({ state: 'visible' });
    assert.equal((await error.innerText()).trim(), 'Enter or scan an ICN label first.');
    assert.equal(await input.getAttribute('aria-invalid'), 'true');
    assert.equal(await activeElementId(), 'scan-input');

    await input.fill('   ');
    await input.press('Enter');
    assert.equal(await dialogIsOpen('scan-result-dialog'), false);
    await error.waitFor({ state: 'visible' });

    await input.fill('0506841');
    assert.equal(await error.isVisible(), false, 'typing should clear the validation message');
    assert.equal(await input.getAttribute('aria-invalid'), null);

    await input.press('Enter');
    await scanDialog.waitFor({ state: 'visible' });
    assert.equal(await dialogIsOpen('scan-result-dialog'), true);
    assert.equal(await page.locator('#scan-result-value').innerText(), '0506841');
    assert.equal(await dialogIsOpen('create-package-dialog'), false);
    assert.equal(await dialogIsOpen('scan-layer-dialog'), false);

    await scanDialog.getByRole('button', { name: 'Close' }).click();
    await scanDialog.waitFor({ state: 'hidden' });
    assert.equal(await dialogIsOpen('scan-result-dialog'), false);
    assert.equal(await input.inputValue(), '', 'closing clears input for the next scan');
    assert.equal(await activeElementId(), 'scan-input');

    await input.fill('  ICN-ALPHA-7  ');
    await input.press('Enter');
    await scanDialog.waitFor({ state: 'visible' });
    assert.equal(await page.locator('#scan-result-value').innerText(), 'ICN-ALPHA-7');

    await page.keyboard.press('Escape');
    await scanDialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.querySelector('#scan-input')?.value === '');
    assert.equal(await input.inputValue(), '');
    assert.equal(await activeElementId(), 'scan-input');
  });

  it('opens independent Create Package and Scan Layer popups that only report the request', async () => {
    await loadApp();
    const allDialogIds = ['scan-result-dialog', 'create-package-dialog', 'scan-layer-dialog'];
    assert.equal(await page.locator('dialog').count(), 3);

    const cases = [
      {
        buttonId: 'create-package-button',
        dialogId: 'create-package-dialog',
        title: 'Create Package requested',
        message: 'No package was created',
      },
      {
        buttonId: 'scan-layer-button',
        dialogId: 'scan-layer-dialog',
        title: 'Scan Layer requested',
        message: 'No layer transaction was started',
      },
    ];

    for (const testCase of cases) {
      await page.locator(`#${testCase.buttonId}`).click();
      await page.locator(`#${testCase.dialogId}`).waitFor({ state: 'visible' });

      assert.equal(await dialogIsOpen(testCase.dialogId), true);
      for (const otherId of allDialogIds.filter((id) => id !== testCase.dialogId)) {
        assert.equal(await dialogIsOpen(otherId), false, `${otherId} should stay closed`);
      }

      assert.equal(await page.locator(`#${testCase.dialogId} h2`).innerText(), testCase.title);
      assert.ok(
        (await page.locator(`#${testCase.dialogId}`).innerText()).includes(testCase.message),
      );

      await page.locator(`#${testCase.dialogId} button[type="submit"]`).click();
      await page.locator(`#${testCase.dialogId}`).waitFor({ state: 'hidden' });
      assert.equal(await dialogIsOpen(testCase.dialogId), false);
      assert.equal(await activeElementId(), testCase.buttonId, 'focus returns to the opener');
    }

    await page.locator('#scan-layer-button').click();
    await page.locator('#scan-layer-dialog').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.locator('#scan-layer-dialog').waitFor({ state: 'hidden' });
    assert.equal(await dialogIsOpen('scan-layer-dialog'), false);
    assert.equal(await activeElementId(), 'scan-layer-button');
  });
});
