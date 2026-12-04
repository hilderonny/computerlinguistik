import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startApp } from './helpers.mjs';

test('Chat speichert Eingaben dauerhaft, Export enthält sie', async () => {
  const app = await startApp();
  const { page } = app;
  try {
    await page.fill('textarea', 'Der Hund bellt.');
    await page.click('button:has-text("Senden")');
    await page.waitForSelector('.msg .text:has-text("Der Hund bellt.")');
    await page.check('.msg input[type=checkbox]');
    await page.click('text=Menü');
    await page.waitForSelector('text=Vorgemerkte Testsätze exportieren (1)');
    await page.click('text=Menü');
    await page.reload();
    await page.waitForSelector('.msg .text:has-text("Der Hund bellt.")');
    assert.ok(await page.isChecked('.msg input[type=checkbox]'));
    await page.click('text=Menü');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('text=Daten exportieren'),
    ]);
    const data = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.equal(data.messages[0].text, 'Der Hund bellt.');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
