# Slagpatroon

Een webapp die via de microfoon hoort welk slagpatroon je op gitaar speelt en dat in een grid invult. De app draait volledig in de browser. Audio wordt nergens opgeslagen of verstuurd.

Werkt in Safari op iPhone en in Chrome op de computer.

## Stand van de bouw

- [x] Stap 1: instellingen, songvorm en lege grids (A4 staand, volgens `Instructies-slagpatroon-songvorm`)
- [ ] Stap 2: vakjes corrigeren, akkoorden, ongedaan maken, pdf
- [ ] Stap 3: metronoom en opnemen
- [ ] Stap 4: slagen herkennen en testopnames
- [ ] Stap 5: accent en gedempte slag
- [ ] Stap 6: richting (experimenteel) en herhalingen samenvoegen
- [ ] Stap 7: afronding

## Gebruik

De app en het blad zijn in het Engels.

1. Open de app: https://76h5458v29-droid.github.io/Slagpatroon/
2. Vul bij **Settings** Title, Artist, Time signature, Resolution, Tempo (BPM), Feel en Capo in.
3. Zet bij **Song form** de parts in de volgorde van het nummer:
   - **Part**: kies Intro, Verse, Pre-chorus, Chorus, Bridge of *Custom…* voor een eigen naam.
   - **Bars**: lengte van het part. Meer dan 4 bars loopt door op de volgende regel.
   - **Repeats**: hoe vaak het part achter elkaar gespeeld wordt. Bij 2 of meer komen er herhalingstekens om het hele part, met het aantal (bijv. "3 x") boven het rechter teken.
   - **Add part**: kies een vaste naam of eigen naam voor een nieuw part met een eigen grid. Onder **Repeat of** kies je een part dat al in het nummer staat: dat krijgt geen grid, alleen de naam op een lijntje (↻ in de lijst; Bars ligt vast).
   - Met ↑ en ↓ verplaats je een part, met ✕ verwijder je het.
4. Met **Zoom** maak je het blad groter. Op de iPhone kun je het blad dan horizontaal verschuiven.

Alles wat je invult, wordt automatisch in de browser op dit apparaat bewaard.

De opmaak volgt `Instructies-slagpatroon-songvorm/INSTRUCTIES.md` en de voorbeelden in die map. Bij twijfel zijn de voorbeelden leidend.

## Publiceren (eenmalig instellen)

1. Open de repository op github.com en ga naar **Settings → Pages**.
2. Kies bij **Build and deployment → Source** de optie **GitHub Actions**.
3. Elke wijziging op de branch `main` wordt daarna automatisch gepubliceerd. De voortgang zie je onder het tabblad **Actions**.

## Bijwerken

De app bestaat uit `index.html`, de map `css` en de map `js`; er is geen build-stap. Wijzigingen worden gepubliceerd zodra ze op `main` staan. Hiervoor laat je een pull request samenvoegen of zet je een commit direct op `main`.
