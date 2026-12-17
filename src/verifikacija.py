"""Provjera pokrivenosti parova i poštovanja ograničenja.

Upotreba:  python -X utf8 src/verifikacija.py src/pict_testovi.tsv src/ai_testovi.tsv
Ulaz: TSV fajl sa zaglavljem (format koji daje PICT).
"""
import csv
import sys
from itertools import combinations, product

PARAMS = {
    "Kategorija": ["Laptop", "Telefon", "Tablet", "Monitor"],
    "Brend": ["Svi", "Apple", "Samsung", "Lenovo"],
    "Cijena": ["Sve", "Do500", "Od500do1500", "Preko1500"],
    "Stanje": ["Novo", "Polovno", "Refurbished"],
    "Sortiranje": ["Relevantnost", "CijenaRastuce", "CijenaOpadajuce", "Ocjena"],
    "Valuta": ["BAM", "EUR", "USD"],
    "Korisnik": ["Gost", "Registrovan", "Premium"],
    "Dostava": ["Standardna", "Ekspresna", "Licno"],
}

OGRANICENJA = [
    ("C1", lambda t: t["Stanje"] == "Polovno" and t["Dostava"] == "Ekspresna"),
    ("C2", lambda t: t["Korisnik"] == "Gost" and t["Dostava"] == "Ekspresna"),
    ("C3", lambda t: t["Kategorija"] == "Monitor" and t["Brend"] == "Apple"),
    ("C4", lambda t: t["Stanje"] == "Refurbished" and t["Sortiranje"] == "Ocjena"),
    ("C5", lambda t: t["Valuta"] == "USD" and t["Dostava"] == "Licno"),
]

def prekrsena(t):
    return [oznaka for oznaka, krsi in OGRANICENJA if krsi(t)]


def parovi_testa(t):
    return {(a, t[a], b, t[b]) for a, b in combinations(PARAMS, 2)}


def validni_parovi():
    """Par je validan ako ga sadrži bar jedna validna puna kombinacija."""
    imena = list(PARAMS)
    svi, ukupno, validnih = set(), 0, 0
    for vrijednosti in product(*PARAMS.values()):
        ukupno += 1
        t = dict(zip(imena, vrijednosti))
        if not prekrsena(t):
            validnih += 1
            svi |= parovi_testa(t)
    return svi, ukupno, validnih


def analiziraj(putanja, svi):
    with open(putanja, encoding="utf-8-sig", newline="") as f:
        testovi = [{k.strip(): v.strip() for k, v in red.items()}
                   for red in csv.DictReader(f, delimiter="\t")]
    pokriveno = set()
    print(f"\n=== {putanja} ===")
    print(f"Broj testova: {len(testovi)}")
    for i, t in enumerate(testovi, 1):
        nepoznato = [k for k in PARAMS if t.get(k) not in PARAMS[k]]
        if nepoznato:
            print(f"  TC{i} ima nepostojeću vrijednost za: {', '.join(nepoznato)}")
            continue
        krsi = prekrsena(t)
        if krsi:
            print(f"  TC{i} krši ograničenja: {', '.join(krsi)}")
        else:
            pokriveno |= parovi_testa(t)  
    nepokriveni = svi - pokriveno
    pokriveno_n = len(svi) - len(nepokriveni)
    print(f"Pokriveni validni parovi: {pokriveno_n} / {len(svi)}"
          f" ({pokriveno_n / len(svi) * 100:.2f} %)")
    for a, va, b, vb in sorted(nepokriveni):
        print(f"  nepokriven par: {a}={va}, {b}={vb}")
    return len(testovi)


if __name__ == "__main__":
    svi, ukupno, validnih = validni_parovi()
    print(f"Dekartov proizvod: {ukupno} kombinacija, validnih: {validnih}")
    print(f"Broj validnih parova: {len(svi)}")
    for putanja in sys.argv[1:] or ["src/pict_testovi.tsv", "src/ai_testovi.tsv"]:
        try:
            analiziraj(putanja, svi)
        except FileNotFoundError:
            print(f"\nFajl {putanja} ne postoji - preskačem.")
