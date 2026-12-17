// Data-driven Playwright testovi za TechFilter shop.
// Svaki red TSV fajla (PICT ili AI testni set) postaje jedan test.
//
// Pokretanje (iz glavnog foldera repozitorija):
//   npx playwright test                                         -> PICT set
//   set TESTNI_SET=src/ai_testovi.tsv && npx playwright test    -> AI set (cmd)

import { test, expect } from '@playwright/test';
import * as fs from 'fs';

const FAJL = process.env.TESTNI_SET ?? 'src/pict_testovi.tsv';

const [zaglavlje, ...redovi] = fs
  .readFileSync(FAJL, 'utf-8')
  .trim()
  .split(/\r?\n/)
  .map(red => red.split('\t').map(celija => celija.trim()));

type TestSlucaj = Record<string, string>;
const testovi: TestSlucaj[] = redovi.map(red =>
  Object.fromEntries(zaglavlje.map((kolona, i) => [kolona, red[i]])));

const POLJA: Record<string, string> = {
  Kategorija: 'kategorija',
  Brend: 'brend',
  Cijena: 'cijena',
  Stanje: 'stanje',
  Sortiranje: 'sortiranje',
  Valuta: 'valuta',
  Korisnik: 'korisnik',
  Dostava: 'dostava',
};

// ---------------------------------------------------------------------
// 2. Oracle – šta stranica TREBA prikazati, po specifikaciji iz sut/README.md
//    Ovaj dio se piše samo na osnovu specifikacije, bez gledanja u app.js.
// ---------------------------------------------------------------------
type Proizvod = {
  id: number;
  kategorija: string;
  brend: string;
  stanje: string;
  cijenaKM: number;
  ocjena: number | null;
};

function ocekivaniProizvodi(katalog: Proizvod[], tc: TestSlucaj): number[] {
  // TODO: zadržati proizvode koji odgovaraju kategoriji, brendu ('Svi' = bilo koji),
  //       stanju i cjenovnom rangu (rangovi su UVIJEK u KM, vidi specifikaciju)
  const filtrirani = katalog.filter(p => p.kategorija === tc.Kategorija);

  // TODO: sortirati po tc.Sortiranje (Relevantnost, CijenaRastuce,
  //       CijenaOpadajuce, Ocjena); kod jednakih vrijednosti manji id ide prvi

  return filtrirani.map(p => p.id);
}

function ocekivanaDostava(tc: TestSlucaj): number {
  // TODO: cijena dostave u KM iz tabele u specifikaciji (korisnik x način dostave),
  //       preračunata u tc.Valuta (1 EUR = 1,95583 KM, 1 USD = 1,80 KM)
  //       i zaokružena na dvije decimale
  return 0;
}

// ---------------------------------------------------------------------
// 3. Testovi
// ---------------------------------------------------------------------
testovi.forEach((tc, i) => {
  const opis = Object.values(tc).join(' / ');

  test(`TC${String(i + 1).padStart(2, '0')}: ${opis}`, async ({ page }) => {
    await page.goto('/');

    // Postavljanje svih parametara iz reda TSV fajla
    for (const [kolona, id] of Object.entries(POLJA)) {
      await page.selectOption(`#${id}`, tc[kolona]);
    }
    await page.click('#primijeni');

    // a) Validna kombinacija ne smije prikazati poruku greške.
    //    (Ako AI napravi test koji krši ograničenje, pada upravo ovdje.)
    await expect(page.locator('#greska'), 'neočekivana poruka greške').toBeHidden();

    // b) Prikazani proizvodi: tačan skup i tačan redoslijed
    const prikazani = await page
      .locator('[data-testid="product"]')
      .evaluateAll(els => els.map(el => Number(el.getAttribute('data-id'))));
    const katalog = await page.evaluate(() => (window as any).CATALOG as Proizvod[]);
    expect.soft(prikazani, 'pogrešni proizvodi ili redoslijed').toEqual(ocekivaniProizvodi(katalog, tc));

    // c) Cijena dostave
    const dostava = Number(await page.locator('#dostava-cijena').getAttribute('data-amount'));
    expect.soft(dostava, 'pogrešna cijena dostave').toBeCloseTo(ocekivanaDostava(tc), 2);
  });
});
