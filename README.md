# Slagpatroon

Een webapp die via de microfoon hoort welk slagpatroon je op gitaar speelt en dat in een grid invult. De app draait volledig in de browser. Audio wordt nergens opgeslagen of verstuurd.

Werkt in Safari op iPhone en in Chrome op de computer.

## Stand van de bouw

- [x] Stap 1: instellingen, songvorm en lege grids (A4 staand, opgebouwd als bladmuziek)
- [ ] Stap 2: vakjes corrigeren, akkoorden, ongedaan maken, pdf
- [ ] Stap 3: metronoom en opnemen
- [ ] Stap 4: slagen herkennen en testopnames
- [ ] Stap 5: accent en gedempte slag
- [ ] Stap 6: richting (experimenteel) en herhalingen samenvoegen
- [ ] Stap 7: afronding

## Gebruik

1. Open de app (de link staat onder *Settings → Pages* in GitHub).
2. Vul bij **Instellingen** de titel, maatsoort, resolutie en het tempo in.
3. Stel bij **Songvorm** per deel de naam, het aantal maten en het aantal keer in. Gebruik ↑ en ↓ om delen te verplaatsen.
4. Met **Zoom** maak je het grid groter. Op de iPhone kun je het grid dan horizontaal verschuiven.

Alles wat je invult, wordt automatisch in de browser op dit apparaat bewaard.

## Publiceren (eenmalig instellen)

1. Open de repository op github.com en ga naar **Settings → Pages**.
2. Kies bij **Build and deployment → Source** de optie **GitHub Actions**.
3. Elke wijziging op de branch `main` wordt daarna automatisch gepubliceerd. De voortgang zie je onder het tabblad **Actions**.

## Bijwerken

De app bestaat uit `index.html`, de map `css` en de map `js`; er is geen build-stap. Wijzigingen worden gepubliceerd zodra ze op `main` staan. Hiervoor laat je een pull request samenvoegen of zet je een commit direct op `main`.
