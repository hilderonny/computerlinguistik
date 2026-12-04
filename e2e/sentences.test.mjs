import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.mjs';

test('Analyse zeigt je Satz Status, Satzart und Wörter', async () => {
  const app = await startApp();
  const { page } = app;
  try {
    await page.fill('textarea', 'Wo wohnst du? Er schläft, weil er müde ist.');
    await page.click('button:has-text("Senden")');
    await page.waitForSelector('.sentence:nth-child(2)');
    const status = await page.locator('[data-test="status"]').allInnerTexts();
    assert.deepEqual(
      status.map((s) => s.trim()),
      ['✅ in Ordnung', '⏸️ aktuell nicht verarbeitbar'],
    );
    assert.deepEqual(await page.locator('[data-test="mood"]').allInnerTexts(), [
      'Ergänzungsfrage (W-Frage)',
      'Aussagesatz',
    ]);
    await page.click('.sentence >> nth=0 >> summary:has-text("Wörter")');
    assert.equal(await page.locator('.sentence >> nth=0 >> .word').count(), 4);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
