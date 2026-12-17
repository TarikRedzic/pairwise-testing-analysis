# TechFilter shop – sistem pod testom (SUT)

Mali web shop sa filtriranjem tehnike, napravljen kao sistem pod testom za istraživanje pairwise testiranja. Ne treba mu server ni instalacija: radi kao obična HTML stranica.

## Pokretanje

Najjednostavnije: dvoklik na `index.html`.

Za Playwright je bolje pokrenuti lokalni server iz glavnog foldera repozitorija:

```
python -m http.server 8080 --directory sut
```

Shop je tada na `http://localhost:8080`.

`http://localhost:8080/?fixed=1` je **referentna verzija** shopa, koja se ponaša tačno po ovoj specifikaciji. Na njoj svi ispravno napisani testovi moraju proći. Tako se provjerava da sami testovi (oracle) nisu pogrešni.

## Specifikacija (osnova za testiranje)

### Parametri

| Parametar | Polje (`id`) | Vrijednosti (`value`) |
|---|---|---|
| Kategorija | `kategorija` | `Laptop`, `Telefon`, `Tablet`, `Monitor` |
| Brend | `brend` | `Svi`, `Apple`, `Samsung`, `Lenovo` |
| Cijena | `cijena` | `Sve`, `Do500`, `Od500do1500`, `Preko1500` |
| Stanje | `stanje` | `Novo`, `Polovno`, `Refurbished` |
| Sortiranje | `sortiranje` | `Relevantnost`, `CijenaRastuce`, `CijenaOpadajuce`, `Ocjena` |
| Valuta | `valuta` | `BAM`, `EUR`, `USD` |
| Korisnik | `korisnik` | `Gost`, `Registrovan`, `Premium` |
| Dostava | `dostava` | `Standardna`, `Ekspresna`, `Licno` |

Filteri se primjenjuju klikom na dugme **Primijeni** (`#primijeni`).

### Poslovna pravila (nevalidne kombinacije)

Za ove kombinacije shop ne prikazuje proizvode, nego poruku greške u `#greska`:

| # | Pravilo |
|---|---|
| C1 | Ekspresna dostava nije dostupna za polovne proizvode. |
| C2 | Ekspresna dostava je dostupna samo prijavljenim korisnicima (ne gostu). |
| C3 | Apple monitori nisu u ponudi. |
| C4 | Refurbished proizvodi nemaju ocjene, pa se ne mogu sortirati po ocjeni. |
| C5 | Lično preuzimanje nije dostupno pri plaćanju u USD. |

### Očekivano ponašanje

**Filtriranje:** prikazuju se svi proizvodi iz kataloga koji imaju izabranu kategoriju i stanje, izabrani brend (`Svi` = bilo koji) i cijenu u izabranom rangu. Rangovi su uvijek definisani **u KM**, bez obzira na izabranu valutu:
- `Do500`: cijena < 500 KM
- `Od500do1500`: 500 KM ≤ cijena ≤ 1500 KM
- `Preko1500`: cijena > 1500 KM

**Sortiranje:**
- `Relevantnost`: po `id` rastuće
- `CijenaRastuce` / `CijenaOpadajuce`: po cijeni u KM
- `Ocjena`: od najveće ocjene ka najmanjoj

Kod jednakih vrijednosti presuđuje manji `id`.

**Valuta:** cijene se prikazuju preračunate po fiksnom kursu: 1 EUR = 1,95583 KM, 1 USD = 1,80 KM, zaokruženo na dvije decimale.

**Cijena dostave (u KM, prikazuje se preračunata u izabranu valutu):**

| Korisnik | Standardna | Ekspresna | Lično preuzimanje |
|---|---|---|---|
| Gost | 10 | – (pravilo C2) | 0 |
| Registrovan | 7 | 20 | 0 |
| Premium | 0 | 10 | 0 |

### Elementi za automatizovane testove

| Element | Šta sadrži |
|---|---|
| `[data-testid="product"]` | red tabele sa proizvodom; atributi `data-id`, `data-kategorija`, `data-brend`, `data-stanje`, `data-cijena-km`, `data-cijena` (u izabranoj valuti), `data-ocjena` |
| `#rezultat-broj` | broj pronađenih proizvoda u atributu `data-count` |
| `#dostava-cijena` | cijena dostave u izabranoj valuti u atributu `data-amount` |
| `#greska` | poruka greške za nevalidnu kombinaciju (vidljiva samo tada) |
| `window.CATALOG` | kompletan katalog (198 proizvoda), za računanje očekivanog rezultata |

Preporučeni oracle za test: iz `window.CATALOG` izračunati koji proizvodi i kojim redom **trebaju** biti prikazani (po pravilima iznad) i uporediti sa prikazanim karticama, broj i redoslijed `data-id`. Uz to provjeriti `data-amount` dostave prema tabeli.
