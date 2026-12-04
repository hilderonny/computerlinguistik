import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.mjs';

test('Analyse zeigt je Satz Status, Satzart und Wörter', async () => {
  const app = await startApp();
  const { page } = app;
  try {
    await page.fill('textarea', 'Wo bist du? Er ist da, weil er hier ist.');
    await page.click('button:has-text("Senden")');
    await page.waitForSelector('.sentence:nth-child(2)');
    const status = await page.locator('[data-test="status"]').allInnerTexts();
    assert.deepEqual(
      status.map((s) => s.trim()),
      ['✅ in Ordnung mehr', '⏸️ aktuell nicht verarbeitbar mehr'],
    );
    assert.deepEqual(await page.locator('[data-test="mood"]').allInnerTexts(), [
      'Ergänzungsfrage (W-Frage)',
      'Aussagesatz',
    ]);
    await page.click('.sentence >> nth=0 >> summary:has-text("Wörter")');
    assert.equal(await page.locator('.sentence >> nth=0 >> .word').count(), 4);
    // Wortarten mit Begründung und anderen Lesarten
    assert.equal(
      await page.locator('.sentence >> nth=0 >> .word-type').first().innerText(),
      'Fragewort',
    );
    const du = page.locator('.sentence >> nth=0 >> [data-test="word-detail"]:has-text("du:")');
    await du.locator('summary').click();
    assert.match(
      await du.innerText(),
      /du: Personalpronomen, Nominativ Singular 2\. Person · 5 P\./,
    );
    assert.match(await du.innerText(), /\+3 Grundwert/);
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});

test('Hilfe: über Menü erreichbar, Begründungen verlinken auf Abschnitte', async () => {
  const app = await startApp();
  const { page } = app;
  try {
    await page.click('text=Menü');
    await page.click('a:has-text("Hilfe")');
    await page.waitForSelector('[data-test="help"] h1:has-text("Hilfe")');
    await page.click('a:has-text("Glossar") >> nth=0');
    await page.waitForSelector('h1:has-text("Glossar")');
    await page.click('text=← Zurück zum Chat');
    await page.fill('textarea', 'Er ist da, weil er hier ist.');
    await page.click('button:has-text("Senden")');
    await page.click('.reasons a.help-link >> nth=0');
    await page.waitForSelector('h3#nebensatz');
    assert.ok(await page.locator('h3#nebensatz').isVisible());
    await page.click('text=← Zurück zum Chat');
    await page.waitForSelector('.msg .text:has-text("Er ist da")');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
