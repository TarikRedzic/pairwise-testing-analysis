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
  const filtrirani = katalog.filter(p => {
    if (p.kategorija !== tc.Kategorija) return false;
    if (tc.Brend !== 'Svi' && p.brend !== tc.Brend) return false;
    if (p.stanje !== tc.Stanje) return false;
    if (tc.Cijena === 'Do500' && p.cijenaKM >= 500) return false;
    if (tc.Cijena === 'Od500do1500' && (p.cijenaKM < 500 || p.cijenaKM > 1500)) return false;
    if (tc.Cijena === 'Preko1500' && p.cijenaKM <= 1500) return false;
    return true;
  });

  const poId = (a: Proizvod, b: Proizvod) => a.id - b.id;
  if (tc.Sortiranje === 'CijenaRastuce') filtrirani.sort((a, b) => a.cijenaKM - b.cijenaKM || poId(a, b));
  else if (tc.Sortiranje === 'CijenaOpadajuce') filtrirani.sort((a, b) => b.cijenaKM - a.cijenaKM || poId(a, b));
  else if (tc.Sortiranje === 'Ocjena') filtrirani.sort((a, b) => (b.ocjena ?? -Infinity) - (a.ocjena ?? -Infinity) || poId(a, b));
  else filtrirani.sort(poId);
  return filtrirani.map(p => p.id);
}

function ocekivanaDostava(tc: TestSlucaj): number {
  const cijeneKM: Record<string, Record<string, number>> = {
    Gost: { Standardna: 10, Ekspresna: 0, Licno: 0 },
    Registrovan: { Standardna: 7, Ekspresna: 20, Licno: 0 },
    Premium: { Standardna: 0, Ekspresna: 10, Licno: 0 },
  };
  const kurs: Record<string, number> = { BAM: 1, EUR: 1.95583, USD: 1.8 };
  return Math.round((cijeneKM[tc.Korisnik][tc.Dostava] / kurs[tc.Valuta]) * 100) / 100;
}

// ---------------------------------------------------------------------
// 3. Testovi
// ---------------------------------------------------------------------
testovi.forEach((tc, i) => {
  const opis = Object.values(tc).join(' / ');

  test(`TC${String(i + 1).padStart(2, '0')}: ${opis}`, async ({ page }) => {
    await page.goto(process.env.FIXED_SUT === '1' ? '/?fixed=1' : '/');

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
