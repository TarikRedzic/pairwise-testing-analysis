"""Provjera pokrivenosti parova i poštovanja ograničenja.

Upotreba:  python src/verifikacija.py src/pict_testovi.tsv src/ai_testovi.tsv
Ulaz: TSV fajl sa zaglavljem (format koji daje PICT).
"""
import csv
import sys
from itertools import combinations, product

# Parametri – moraju odgovarati fajlu model.txt
PARAMS = {
    "OS": ["Windows", "macOS", "Linux", "Android"],
    "Browser": ["Chrome", "Firefox", "Safari", "Edge"],
    "Rezolucija": ["1920x1080", "1366x768", "390x844"],
    "Jezik": ["Bosanski", "Engleski", "Njemacki"],
    "TipKorisnika": ["Gost", "Registrovan", "Premium", "Admin"],
    "Placanje": ["Kartica", "PayPal", "Pouzecem"],
    "Dostava": ["Standardna", "Ekspresna", "Digitalno"],
}

# Ograničenja – (oznaka, funkcija koja vraća True ako je test PREKRŠI)
OGRANICENJA = [
    ("C1", lambda t: t["OS"] == "macOS" and t["Browser"] == "Edge"),
    ("C2", lambda t: t["Browser"] == "Safari" and t["OS"] != "macOS"),
    ("C3", lambda t: t["Placanje"] == "Pouzecem" and t["Dostava"] == "Digitalno"),
    ("C4", lambda t: t["TipKorisnika"] == "Gost" and t["Placanje"] == "PayPal"),
    ("C5", lambda t: t["OS"] == "Android" and t["Rezolucija"] != "390x844"),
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
        krsi = prekrsena(t)
        if krsi:
            print(f"  TC{i} krši ograničenja: {', '.join(krsi)}")
        else:
            pokriveno |= parovi_testa(t)  # nevalidan test se ne računa
    nepokriveni = svi - pokriveno
    print(f"Pokriveni validni parovi: {len(svi) - len(nepokriveni)} / {len(svi)}"
          f" ({(len(svi) - len(nepokriveni)) / len(svi) * 100:.2f} %)")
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
            print(f"\nFajl {putanja} ne postoji – preskačem.")
