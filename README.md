# Pairwise testing analysis

Istraživački izvještaj i prateći kod za temu **Kombinatorno testiranje: Pairwise (All-Pairs) testiranje konfiguracija uz alate PICT i AI optimizaciju**. Rad je urađen na Elektrotehničkom fakultetu Univerziteta u Sarajevu, na kursu Verifikacija i validacija softvera.

Rad poredi pairwise testni set koji generiše Microsoft PICT sa setom koji generiše AI alat. Poređenje mjeri pokrivenost validnih parova, broj testova i poštovanje poslovnih ograničenja. Optimalni set je automatizovan u Playwrightu.

**Izvještaj:** [build/main.pdf](build/main.pdf)

## Članovi grupe

| Član | Zaduženja |
|------|-----------|
| Tarik Redžić | modeliranje parametara i ograničenja, PICT model, verifikacijska skripta |
| Eldar Mandžić | AI generisanje, poređenje PICT i AI, uvod i struktura rada |
| Bakir Mašović | Playwright automatizacija, dokumentovanje defekata, zaključak |

## Struktura repozitorija

```
main.tex              glavni fajl izvještaja (ETF format)
chapters/             poglavlja izvještaja
attachments/          prilozi izvještaja
images/               logo i screenshotovi
literatura.bib        literatura (IEEE stil)
IEEEtranETF.bst       stil literature iz ETF predloška
build/main.pdf        prevedeni izvještaj
sut/                  TechFilter.ba shop (sistem pod testom) i njegova specifikacija
src/
  model.txt           PICT model (parametri i ograničenja)
  ai_prompt.txt       upit poslan AI alatu
  pict_testovi.tsv    testni set generisan PICT-om
  ai_testovi.tsv      testni set generisan AI alatom
  verifikacija.py     provjera pokrivenosti parova i ograničenja
  testovi.spec.ts     Playwright data-driven testovi
results/
  verifikacija_log.txt  izlaz verifikacijske skripte
  ai_odgovor_1.txt      prvi odgovor AI alata
playwright.config.ts  konfiguracija Playwrighta (lokalni server za shop)
```

## Pokretanje

Potrebno je: Python 3, Node.js i [PICT](https://github.com/microsoft/pict/releases) (`pict.exe`).

```bash
# 1. Generisanje pairwise seta
pict src/model.txt /o:2 > src/pict_testovi.tsv

# 2. Verifikacija pokrivenosti (PICT i AI)
python -X utf8 src/verifikacija.py src/pict_testovi.tsv src/ai_testovi.tsv > results/verifikacija_log.txt

# 3. Automatizovani testovi (server za shop pokreće se automatski)
npm install
npx playwright install chromium
npx playwright test
npx playwright show-report

# 4. Prevođenje izvještaja
latexmk -pdf -outdir=build main.tex
```