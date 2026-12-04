import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.mjs';

test('Unbekanntes Wort eintragen: Vorschlag, Formwahl, Vorschau, danach bekannt', async () => {
  const app = await startApp();
  const { page } = app;
  try {
    await page.fill('textarea', 'Der Wombat schläft.');
    await page.click('button:has-text("Senden")');
    await page.waitForSelector('[data-test="status"]:has-text("unbekannte Wörter")');
    await page.click('[data-test="unknown"]:has-text("Wombat")');
    const dialog = page.locator('[data-test="entry-dialog"]');
    await dialog.waitFor();
    // Vorschlag Nomen „Wombat“: Genus fehlt noch
    assert.equal(await dialog.locator('input').nth(0).inputValue(), 'Wombat');
    // Erklärung zum Feld: Tooltip (title) und Antippen
    const tip = dialog.locator('label:has-text("Genus") button.tip');
    assert.match(await tip.getAttribute('title'), /der \(maskulin\)/);
    await tip.click();
    assert.match(await dialog.locator('.tip-text').innerText(), /Grammatisches Geschlecht/);
    await dialog.locator('select').nth(1).selectOption('m');
    await dialog.locator('label:has-text("Nominativ Plural") input').fill('Wombats');
    await dialog.locator('label:has-text("Genitiv Singular") input').fill('Wombats');
    await dialog.locator('[data-test="form-choice"]').waitFor();
    assert.match(
      await dialog.locator('[data-test="form-choice"]').innerText(),
      /Nominativ Singular/,
    );
    assert.equal(await dialog.locator('td.hit').first().innerText(), 'Wombat');
    await dialog.locator('button:has-text("Speichern")').click();
    await page.waitForSelector('[data-test="unknown"]:has-text("Wombat")', { state: 'detached' });
    assert.equal(await page.locator('[data-test="unknown"]').count(), 1);

    // Verb: Vorschlag „schlafen“ als schwaches Verb ergibt „schlaft“ – Angaben korrigieren
    await page.click('[data-test="unknown"]:has-text("schläft")');
    await dialog.waitFor();
    assert.equal(
      await dialog.locator('label:has-text("Grundform") input').inputValue(),
      'schlafen',
    );
    await dialog.locator('label:has-text("3. Person") input').fill('schläft');
    await dialog.locator('label:has-text("Präteritum") input').fill('schlief');
    await dialog.locator('label:has-text("Partizip II") input').fill('geschlafen');
    assert.match(await dialog.locator('[data-test="form-choice"]').innerText(), /3\. Person/);
    await dialog.locator('button:has-text("Speichern")').click();
    await page.waitForSelector('[data-test="status"]:has-text("in Ordnung")');

    // Wörterbuch-Ansicht
    await page.click('text=Menü');
    await page.click('text=Wörterbuch (2)');
    await page.waitForSelector('[data-test="lexicon"] .entry:has-text("der Wombat, -s, -s")');
    page.once('dialog', (d) => d.accept());
    await page.click('.entry:has-text("Wombat") button:has-text("Löschen")');
    await page.waitForSelector('text=„Wombat“ gelöscht.');
    await page.click('text=← Zurück zum Chat');
    await page.waitForSelector('[data-test="unknown"]:has-text("Wombat")');
    assert.deepEqual(app.errors, []);
  } finally {
    await app.close();
  }
});
