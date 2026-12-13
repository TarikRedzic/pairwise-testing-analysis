import { test, expect } from '@playwright/test';
import fs from 'fs';

// Učitavanje PICT izlaza (TSV) – svaki red je jedan testni slučaj
const [zaglavlje, ...redovi] = fs
  .readFileSync('src/pict_testovi.tsv', 'utf-8')
  .trim().split(/\r?\n/).map(r => r.split('\t'));

const testovi = redovi.map(r =>
  Object.fromEntries(zaglavlje.map((k, i) => [k.trim(), r[i].trim()])));

for (const [i, tc] of testovi.entries()) {
  test(`TC${i + 1}: ${tc.TipKorisnika} / ${tc.Placanje} / ${tc.Dostava}`,
    async ({ page }) => {
      await page.goto('https://primjer.ba');   // zamijeniti adresom SUT-a
      // ... koraci testa na osnovu vrijednosti iz tc
      await expect(page.locator('#potvrda')).toBeVisible();
  });
}
