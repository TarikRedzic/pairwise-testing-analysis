// Katalog proizvoda TechFilter shopa.
// Katalog se generiše deterministički (uvijek isti proizvodi), tako da su
// rezultati testova ponovljivi. Za svaku kombinaciju kategorije, brenda,
// stanja i cjenovnog ranga postoje bar dva proizvoda.

(function (global) {
  'use strict';

  // Jednostavan generator pseudoslučajnih brojeva sa fiksnim sjemenom
  let seed = 20261217;
  function rnd() {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }
  function between(min, max) {
    return Math.round(min + rnd() * (max - min));
  }

  const MODELI = {
    Apple:   { Laptop: 'MacBook Air', Telefon: 'iPhone', Tablet: 'iPad' },
    Samsung: { Laptop: 'Galaxy Book', Telefon: 'Galaxy S', Tablet: 'Galaxy Tab', Monitor: 'Odyssey' },
    Lenovo:  { Laptop: 'ThinkPad', Telefon: 'Legion Phone', Tablet: 'Tab P', Monitor: 'ThinkVision' },
  };
  const KATEGORIJE = ['Laptop', 'Telefon', 'Tablet', 'Monitor'];
  const BRENDOVI = ['Apple', 'Samsung', 'Lenovo'];
  const STANJA = ['Novo', 'Polovno', 'Refurbished'];
  // Za svaki rang dva cjenovna intervala (u KM), po jedan proizvod u svakom
  const RANGOVI = [
    [[90, 280], [300, 495]],
    [[520, 980], [1000, 1480]],
    [[1550, 2900], [3000, 4200]],
  ];

  const katalog = [];
  let id = 1;
  for (const kategorija of KATEGORIJE) {
    for (const brend of BRENDOVI) {
      const model = MODELI[brend][kategorija];
      if (!model) continue; // Apple nema monitore u ponudi
      for (const stanje of STANJA) {
        for (const rang of RANGOVI) {
          let prethodna = null; // dva proizvoda istog ranga nikad nemaju istu ocjenu
          for (const [min, max] of rang) {
            const cijena = between(min, max) - 0.01;
            let ocjena = Math.round((2 + rnd() * 3) * 10) / 10;
            if (ocjena === prethodna) ocjena = Math.round((ocjena < 4.5 ? ocjena + 0.3 : ocjena - 0.3) * 10) / 10;
            prethodna = ocjena;
            katalog.push({
              id: id,
              naziv: brend + ' ' + model + ' ' + (10 + between(0, 89)),
              kategorija: kategorija,
              brend: brend,
              stanje: stanje,
              cijenaKM: Math.round(cijena * 100) / 100,
              ocjena: stanje === 'Refurbished' ? null : ocjena,
            });
            id++;
          }
        }
      }
    }
  }

  global.CATALOG = katalog;
  if (typeof module !== 'undefined') module.exports = katalog;
})(typeof window !== 'undefined' ? window : globalThis);
