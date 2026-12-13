# Pairwise testing analysis

Istraživački izvještaj i prateći kod za temu **Kombinatorno testiranje: Pairwise (All-Pairs) testiranje konfiguracija uz alate PICT i AI optimizaciju**. Rad je urađen na Elektrotehničkom fakultetu Univerziteta u Sarajevu.

Rad poredi pairwise testni set koji generiše Microsoft PICT sa setom koji generiše AI alat. Poređenje mjeri pokrivenost validnih parova, broj testova i poštovanje poslovnih ograničenja. Optimalni set je automatizovan u Playwrightu.

## Članovi grupe

| Član | Zaduženja |
|------|-----------|
| Ime Prezime | ... |
| Ime Prezime | ... |
| Ime Prezime | ... |

## Struktura repozitorija

```
main.tex              glavni fajl izvještaja (ETF format)
poglavlja/            poglavlja izvještaja
prilozi/              prilozi izvještaja
literatura.bib        literatura (IEEE stil)
IEEEtranETF.bst       stil literature iz ETF predloška
slike/                logo, screenshotovi i dijagrami
src/
  model.txt           PICT model (parametri i ograničenja)
  ai_prompt.txt       tačan upit poslan AI alatu
  pict_testovi.tsv    testni set generisan PICT-om
  ai_testovi.tsv      testni set generisan AI alatom
  verifikacija.py     provjera pokrivenosti parova i ograničenja
  testovi.spec.ts     Playwright data-driven testovi
results/            logovi izvršavanja
```

## Pokretanje

```bash
# 1. Generisanje pairwise seta
pict src/model.txt /o:2 > src/pict_testovi.tsv

# 2. Verifikacija pokrivenosti (PICT i AI)
python src/verifikacija.py src/pict_testovi.tsv src/ai_testovi.tsv > results/verifikacija_log.txt

# 3. Automatizovani testovi
npx playwright test

# 4. Prevođenje izvještaja
latexmk -pdf main.tex
```
