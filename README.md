# Slagpatroon

Een webapp die via de microfoon hoort welk slagpatroon je op gitaar speelt en dat in een grid invult. De app draait volledig in de browser. Audio wordt nergens opgeslagen of verstuurd.

Werkt in Safari op iPhone en in Chrome op de computer.

## Stand van de bouw

Zie `PLAN.md` voor details, keuzes en de resterende stappen.

- [x] Stap 1: instellingen, song form en blad (A4 staand, volgens `Instructies-slagpatroon-songvorm`)
- [x] Stap 2: paginering (nieuwe A4-pagina alleen als de vorige vol is; grids nooit gesplitst, regels van een part mogen over twee pagina's)
- [ ] Stap 3: corrigeren, akkoorden, ongedaan maken, pdf
- [ ] Stap 4: metronoom en opnemen
- [ ] Stap 5: slagen herkennen en automatische tests
- [ ] Stap 6: accent en gedempte slag
- [ ] Stap 7: richting (experimenteel) en herhalingen samenvoegen
- [ ] Stap 8: afronding

## Gebruik

De app en het blad zijn in het Engels.

1. Open de app: https://76h5458v29-droid.github.io/Slagpatroon/
2. Vul bij **Settings** Title, Artist, Time signature, Resolution, Tempo (BPM), Feel en Capo in.
3. Zet bij **Song form** de parts in de volgorde van het nummer:
   - **Part**: kies Intro, Verse, Pre-chorus, Chorus, Bridge of *Custom…* voor een eigen naam.
   - **Bars**: lengte van het part. Meer dan 4 bars loopt door op de volgende regel.
   - **Repeats**: hoe vaak het part achter elkaar gespeeld wordt. Bij 2 of meer komen er herhalingstekens om het hele part, met het aantal (vet, zonder spatie, bijv. "3x") boven het rechter teken.
   - **Add part**: kies een vaste naam of eigen naam (max. 20 tekens) voor een nieuw part met een eigen grid. Onder **Repeat of** kies je een part dat al in het nummer staat: dat krijgt geen grid, alleen de naam op een lijntje (↻ in de lijst; Bars ligt vast). Bij Repeats 2 of meer, of bij losse herhalingen direct na elkaar, komt er één regel met het totaal, bijv. "Chorus 2x". Voor een verse is er één knop **Verse**: een herhaling van het vorige verse.
   - Nummering gaat automatisch (in de lijst én op het blad). Elk verse krijgt een volgnummer, ook een herhaling: Verse 1, Verse 2, Verse 3. Pre-chorus, Chorus, Bridge en andere namen krijgen pas een nummer als er een tweede variant (nieuw grid) komt: Chorus 1, Chorus 2. Een herhaling krijgt het nummer van de variant die herhaald wordt.
   - Een verse-herhaling die 2x gespeeld wordt telt als twee verses ("Verse 2 **2x**" = Verse 2 en 3). Dat geldt ook voor een verse met grid en Repeats 2: Verse 1 en 2, het volgende verse is Verse 3. Achter de naam staat welke versie herhaald wordt: "Verse 6 (= Verse 4)". Standaard is dat het vorige verse met grid; in de lijst kies je een andere met "= Verse N".
   - Met ↑ en ↓ verplaats je een part, met ✕ verwijder je het. Een herhaling kan niet boven zijn origineel komen.
4. Lege templates en het voorbeeld om te printen: `template.html?ts=4-4&res=8` (ook `3-4`, `6-8`, `res=16`; met `&example=1` het voorbeeld), bijv. https://76h5458v29-droid.github.io/Slagpatroon/template.html?ts=4-4&res=8
5. Het blad staat als A4-pagina's onder elkaar. Een nieuwe pagina begint pas als de vorige vol is; een grid-regel wordt nooit gesplitst en een deelnaam blijft bij zijn eerste regel. Het paginanummer staat alleen op het scherm, niet in de afdruk.
6. Met **Zoom** maak je het blad groter. Op de iPhone kun je het blad dan horizontaal verschuiven.

Alles wat je invult, wordt automatisch in de browser op dit apparaat bewaard.

De opmaak volgt `Instructies-slagpatroon-songvorm/INSTRUCTIES.md` en de voorbeelden in die map. Bij twijfel zijn de voorbeelden leidend. De pdf's en png's in die map worden met `template.html` gemaakt, zodat ze gelijk zijn aan de app.

## Publiceren (eenmalig instellen)

1. Open de repository op github.com en ga naar **Settings → Pages**.
2. Kies bij **Build and deployment → Source** de optie **GitHub Actions**.
3. Elke wijziging op de branch `main` wordt daarna automatisch gepubliceerd. De voortgang zie je onder het tabblad **Actions**.

## Bijwerken

De app bestaat uit `index.html`, de map `css` en de map `js`; er is geen build-stap. Wijzigingen worden gepubliceerd zodra ze op `main` staan. Hiervoor laat je een pull request samenvoegen of zet je een commit direct op `main`.
