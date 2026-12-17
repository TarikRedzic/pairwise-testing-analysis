// TechFilter shop – logika filtriranja, sortiranja, validacije i dostave.

(function (global) {
  'use strict';

  const KURS = { BAM: 1, EUR: 1.95583, USD: 1.8 }; // koliko KM vrijedi 1 jedinica valute
  const OZNAKA = { BAM: 'KM', EUR: '€', USD: '$' };

  // Cijena dostave u KM: [tip korisnika][način dostave]
  const DOSTAVA_KM = {
    Gost:        { Standardna: 10, Ekspresna: null, Licno: 0 },
    Registrovan: { Standardna: 7,  Ekspresna: 20,   Licno: 0 },
    Premium:     { Standardna: 0,  Ekspresna: 10,   Licno: 0 },
  };

  const params = typeof location !== 'undefined'
    ? new URLSearchParams(location.search) : new URLSearchParams('');
  let FAULTS = params.get('fixed') !== '1';

  function uValuti(iznosKM, valuta) {
    return Math.round((iznosKM / KURS[valuta]) * 100) / 100;
  }

  function formatiraj(iznos, valuta) {
    const s = iznos.toFixed(2).replace('.', ',');
    return valuta === 'BAM' ? s + ' KM' : OZNAKA[valuta] + ' ' + s;
  }

  // Poslovna pravila – vraća listu grešaka (prazna lista = validno)
  function validiraj(s) {
    const greske = [];
    if (s.stanje === 'Polovno' && s.dostava === 'Ekspresna')
      greske.push('Ekspresna dostava nije dostupna za polovne proizvode.');
    if (s.korisnik === 'Gost' && s.dostava === 'Ekspresna')
      greske.push('Ekspresna dostava je dostupna samo prijavljenim korisnicima.');
    if (s.kategorija === 'Monitor' && s.brend === 'Apple')
      greske.push('Apple monitori nisu u ponudi.');
    if (s.stanje === 'Refurbished' && s.sortiranje === 'Ocjena')
      greske.push('Refurbished proizvodi nemaju ocjene, pa sortiranje po ocjeni nije moguće.');
    if (s.valuta === 'USD' && s.dostava === 'Licno')
      greske.push('Lično preuzimanje nije dostupno pri plaćanju u USD.');
    return greske;
  }

  function uRangu(cijena, rang) {
    if (rang === 'Do500') return cijena < 500;
    if (rang === 'Od500do1500') return cijena >= 500 && cijena <= 1500;
    if (rang === 'Preko1500') return cijena > 1500;
    return true;
  }

  function filtriraj(katalog, s) {
    let r = katalog.filter(function (p) {
      if (p.kategorija !== s.kategorija) return false;
      if (s.brend !== 'Svi' && p.brend !== s.brend) return false;
      if (p.stanje !== s.stanje) return false;
      let cijena = p.cijenaKM;
      if (FAULTS && s.valuta === 'EUR' && s.cijena === 'Preko1500') cijena = uValuti(cijena, 'EUR');
      return uRangu(cijena, s.cijena);
    });

    const poId = function (a, b) { return a.id - b.id; };
    let poredak;
    if (s.sortiranje === 'CijenaRastuce') {
      poredak = function (a, b) { return a.cijenaKM - b.cijenaKM || poId(a, b); };
    } else if (s.sortiranje === 'CijenaOpadajuce') {
      poredak = (FAULTS && s.stanje === 'Refurbished')
        ? function (a, b) { return a.cijenaKM - b.cijenaKM || poId(a, b); }
        : function (a, b) { return b.cijenaKM - a.cijenaKM || poId(a, b); };
    } else if (s.sortiranje === 'Ocjena') {
      poredak = (FAULTS && s.valuta === 'USD' && s.korisnik === 'Premium')
        ? function (a, b) { return a.ocjena - b.ocjena || poId(a, b); }
        : function (a, b) { return b.ocjena - a.ocjena || poId(a, b); };
    } else {
      poredak = poId;
    }
    r = r.slice().sort(poredak);

    if (FAULTS && s.brend === 'Samsung' && s.kategorija === 'Tablet') r = r.slice(1);
    return r;
  }

  function dostavaKM(s) {
    let iznos = DOSTAVA_KM[s.korisnik][s.dostava];
    if (FAULTS && s.korisnik === 'Premium' && s.dostava === 'Licno') iznos = 5;
    return iznos;
  }

  const Shop = {
    KURS: KURS, DOSTAVA_KM: DOSTAVA_KM,
    validiraj: validiraj, filtriraj: filtriraj, dostavaKM: dostavaKM,
    uValuti: uValuti, formatiraj: formatiraj,
    setFaults: function (v) { FAULTS = v; },
  };
  global.Shop = Shop;
  if (typeof module !== 'undefined') module.exports = Shop;

  // ------------------------------------------------------------------
  //  Korisnički interfejs
  // ------------------------------------------------------------------
  if (typeof document === 'undefined') return;

  const POLJA = ['kategorija', 'brend', 'cijena', 'stanje', 'sortiranje', 'valuta', 'korisnik', 'dostava'];

  function stanjeForme() {
    const s = {};
    POLJA.forEach(function (p) { s[p] = document.getElementById(p).value; });
    return s;
  }

  function zvjezdice(ocjena) {
    if (ocjena === null) return '<span class="bez-ocjene">nema</span>';
    return ocjena.toFixed(1).replace('.', ',') + ' / 5';
  }

  function primijeni() {
    const s = stanjeForme();
    const greskaEl = document.getElementById('greska');
    const lista = document.getElementById('proizvodi');
    const broj = document.getElementById('rezultat-broj');
    const dostavaEl = document.getElementById('dostava-cijena');

    const greske = validiraj(s);
    if (greske.length) {
      greskaEl.innerHTML = greske.map(function (g) { return '<div>' + g + '</div>'; }).join('');
      greskaEl.hidden = false;
      lista.innerHTML = '';
      broj.textContent = '';
      broj.dataset.count = '';
      dostavaEl.textContent = '-';
      dostavaEl.dataset.amount = '';
      document.body.dataset.state = 'error';
      return;
    }
    greskaEl.hidden = true;

    const rezultati = filtriraj(global.CATALOG, s);
    broj.textContent = 'Pronađeno proizvoda: ' + rezultati.length;
    broj.dataset.count = String(rezultati.length);

    const redovi = rezultati.map(function (p, i) {
      const cijena = uValuti(p.cijenaKM, s.valuta);
      return '<tr class="' + (i % 2 ? 'par' : '') + '" data-testid="product"' +
        ' data-id="' + p.id + '" data-kategorija="' + p.kategorija + '"' +
        ' data-brend="' + p.brend + '" data-stanje="' + p.stanje + '"' +
        ' data-cijena-km="' + p.cijenaKM + '" data-cijena="' + cijena + '"' +
        ' data-ocjena="' + (p.ocjena === null ? '' : p.ocjena) + '">' +
        '<td class="sifra">TF-' + String(p.id).padStart(4, '0') + '</td>' +
        '<td><a href="#">' + p.naziv + '</a></td>' +
        '<td>' + p.kategorija + '</td>' +
        '<td class="' + p.stanje.toLowerCase() + '">' + p.stanje + '</td>' +
        '<td>' + zvjezdice(p.ocjena) + '</td>' +
        '<td class="cijena">' + formatiraj(cijena, s.valuta) + '</td>' +
        '</tr>';
    }).join('');
    lista.innerHTML = rezultati.length === 0 ? '<p>Nema proizvoda za izabrane kriterije.</p>' :
      '<table class="proizvodi"><tr><th>Šifra</th><th>Naziv proizvoda</th><th>Kategorija</th>' +
      '<th>Stanje</th><th>Ocjena</th><th>Cijena</th></tr>' + redovi + '</table>';

    const dKM = dostavaKM(s);
    const d = uValuti(dKM, s.valuta);
    dostavaEl.textContent = formatiraj(d, s.valuta);
    dostavaEl.dataset.amount = String(d);
    document.body.dataset.state = 'ok';
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('primijeni').addEventListener('click', primijeni);
    document.getElementById('verzija').textContent = FAULTS ? 'v1.0' : 'v1.0 (fixed)';
    primijeni();
  });
})(typeof window !== 'undefined' ? window : globalThis);
