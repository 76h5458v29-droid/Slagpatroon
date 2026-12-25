# Slagpatroon

Een webapp die via de microfoon hoort welk slagpatroon je op gitaar speelt en dat in een grid invult. De app draait volledig in de browser. Audio wordt nergens opgeslagen of verstuurd.

Werkt in Safari op iPhone en in Chrome op de computer.

## Stand van de bouw

Zie `PLAN.md` voor details, keuzes en de resterende stappen.

- [x] Stap 1: instellingen, song form en blad (A4 staand, volgens `Instructies-slagpatroon-songvorm`)
- [x] Stap 2: paginering (nieuwe A4-pagina alleen als de vorige vol is; grids nooit gesplitst, regels van een part mogen over twee pagina's)
- [x] Stap 3: corrigeren, akkoorden, ongedaan maken, pdf
- [x] Stap 4: metronoom en opnemen
- [x] Stap 5: slagen herkennen en automatische tests (wacht op test)
- [ ] Stap 6: accent en gedempte slag
- [ ] Stap 7: richting (experimenteel) en herhalingen samenvoegen
- [ ] Stap 8: afronding

## Gebruik

De app en het blad zijn in het Engels.

1. Open de app: https://76h5458v29-droid.github.io/Slagpatroon/
2. Alles staat onder de knoppen bovenin; het A4-blad vult de rest van het scherm. Tik op **Settings** en vul Title, Artist, Time signature, Resolution, Tempo (BPM), Feel, Capo en Pickup in.
   - **Pickup** (opmaat): het aantal vakjes vóór maat 1, met de tellen erachter (bijv. "2: 4 &"). De opmaat staat vóór maat 1 en vóór een herhalingsteken, telt niet mee als maat en wordt één keer gespeeld. Op de eerste regel past dan één maat minder.
3. Zet bij **Form** (Song form) de parts in de volgorde van het nummer. Een nieuw nummer begint leeg; met **Add part** voeg je ze één voor één toe:
   - **Part**: kies Intro, Verse, Pre-chorus, Chorus, Post-chorus, Bridge, Interlude, Solo, Instrumental, Outro of *Custom…* om zelf een naam te typen.
   - **Bars**: lengte van het part. Per regel staan 4 maten (bij 16e 2, want de vakjes zijn even groot als bij 8e); langer loopt door op de volgende regel.
   - **Repeats**: hoe vaak het part achter elkaar gespeeld wordt. Bij 2 of meer komen er herhalingstekens om het hele part, met het aantal (zonder spatie, bijv. "3x") boven het rechter teken. Bij een volta staat er geen aantal.
   - **Add part**: kies een vaste naam of eigen naam (max. 20 tekens) voor een nieuw part met een eigen grid. Onder **Repeat of** kies je een part dat al in het nummer staat: dat krijgt geen grid, alleen de naam op een lijntje (↻ in de lijst; Bars ligt vast). Bij Repeats 2 of meer, of bij losse herhalingen direct na elkaar, komt er één regel met het totaal, bijv. "Chorus 2x". Er is een knop per grid (Verse 1, Verse 4, Chorus 1, Chorus 2 ...): bij meerdere grids met dezelfde naam kies je zelf welke herhaald wordt. In de lijst kun je dat later wijzigen.
   - Nummering gaat automatisch (in de lijst én op het blad). Elk verse krijgt een volgnummer, ook een herhaling: Verse 1, Verse 2, Verse 3. Alle andere delen (ook eigen namen) krijgen pas een nummer als er een tweede variant (nieuw grid) komt: Chorus 1, Chorus 2. Een herhaling krijgt het nummer van de variant die herhaald wordt.
   - Een verse dat 2x of 3x gespeeld wordt krijgt alle nummers: "Verse 1 + 2", "Verse 1 + 2 + 3"; het volgende verse gaat verder. Een verse zonder grid verwijst naar het herhaalde grid: "Verse 4 (= Verse 1)", "Verse 4 + 5 (= Verse 1)". Bij alle andere delen staat het aantal achter de naam: "Chorus 1 **2x**", "Solo **2x**".
   - **Endings (volta)**: de knop verschijnt bij een part met Repeats 2 of meer (en minstens 2 Bars). Je begint met twee eindes; met **+ Ending** komt er steeds een bij, tot het aantal Repeats. Per einde stel je **Bars** in (standaard 1). Het 1e einde zijn de laatste maten vóór het herhalingsteken (tellen mee in Bars); de andere sluiten er direct op aan, met eigen vakjes en akkoorden.
     - Zijn er meer Repeats dan eindes, dan kies je met de cijfers bij welke keren een einde hoort, bijv. "1. 3." en "2. 4.". Tik op een cijfer om die keer naar dat einde te verplaatsen. De laatste keer hoort altijd bij het laatste einde.
     - Een losse herhaling van het part (alleen de naam) speelt bij 1x meteen het laatste einde.
     - Wijzig je Repeats, dan worden de keren zo nodig opnieuw verdeeld: elk einde één keer, de rest bij het 1e.
   - **+ Jump (D.S. / D.C.)**: een sprong in het nummer. Kies het type (D.S. of D.C., al Coda of al Fine), **Back to** (alleen D.S.), **To Coda after** of **Fine after** (part en maat) en waar de **Coda** begint. De app zet alle tekens zelf op het blad.
     - De coda heeft geen eigen part nodig: kies een part en **from bar ...**, dan zijn de laatste maten van dat part de coda. Het kan ook een herhaling zijn waarvan alleen de naam op het blad staat ("Coda: Chorus 2x"), of een heel part.
     - Past de hele coda nog op de regel ervoor, dan staat hij daar met een tussenruimte achter; anders op een nieuwe regel.
     - De sprong (bijv. D.S. al Coda) staat altijd vlak vóór de coda, of bij al Fine aan het eind van het laatste part.
     - To Coda of Fine kan ook na een herhaling zonder grid staan; dan geldt het na het hele part.
     - Na de sprong speel je zonder herhalingen en met het laatste einde. Met **With repeats** speel je de herhalingen wel; dat staat er dan bij.
     - Eén sprong per nummer. Midden in een part kan de coda alleen beginnen als dat part Repeats 1 heeft.
   - Strepen komen er vanzelf: een dubbele dunne streep aan het eind van elk part, een eindstreep (dun + dik) aan het eind van het nummer. Bij Repeats staat er alleen het herhalingsteken.
   - Met ↑ en ↓ verplaats je een part, met ✕ verwijder je het. Een herhaling kan niet boven zijn origineel komen.
4. Lege templates en het voorbeeld om te printen: `template.html?ts=4-4&res=8` (ook `3-4`, `6-8`, `res=16`; met `&example=1` het voorbeeld), bijv. https://76h5458v29-droid.github.io/Slagpatroon/template.html?ts=4-4&res=8
5. Het blad staat als A4-pagina's onder elkaar. Een nieuwe pagina begint pas als de vorige vol is; een grid-regel wordt nooit gesplitst en een deelnaam blijft bij zijn eerste regel. Het paginanummer staat alleen op het scherm, niet in de afdruk.
6. Invullen en corrigeren op het blad:
   - tik op een vakje in de onderste rij: eerst de slag van het pijltje dat erboven geldt (↓ of ↑), dan de andere → R (alleen grondtoon/basnoot) → x (gedempt) → rustteken → leeg;
   - houd een vakje ingedrukt (of rechtsklik met de muis) voor het paneel met accent (>), staccato/choke (·) en fermate;
   - tik onder een vakje (onder het grid) voor een aanwijzing die daar begint: PM, let ring, cresc., dim. (met lengte), p, mp, mf, f, rit. (met lengte), a tempo; alles gecentreerd onder de vakjes;
   - tik op een vakje in de bovenste rij: kies in stappen de grondtoon (C D E F G A B, eventueel ♯ of ♭ onder Accidentals), de soort (maj, m, 7, maj7, m7, sus2, sus4, dim, aug, add9, of zelf typen) en eventueel een basnoot (C … B met ♯/♭; standaard geen, nog eens tikken zet hem uit), en bevestig met **OK**. **Delete** wist het akkoord. Akkoorden staan in Roboto Condensed Bold; ♯/♭ (Noto Music) klein en hoog tegen de toon, toevoeging en bastoon klein en hoog achter het akkoord (F<sup>maj7</sup>). Het akkoord staat gecentreerd in zijn eigen vakje; past het niet, dan komen toevoeging en bastoon eronder;
   - boven de eerste maat staan noten en daaronder pijltjes (standaard ↓↑↓↑). Tik boven een vakje: neer → op → leeg (eerste vakje van een maat zonder pijltjes: hele maat neer-op). Lang indrukken boven een maat: **Down up**, **All down** of **Remove all arrows**. Een pijltje geldt op die plek in de maat tot er later op dezelfde plek een ander staat; bij het herkennen van een opname bepaalt het de richting;
   - **maatherhaling (%)**: lang indrukken boven een maat en kies **% Same as previous bar**. De maat volgt de slagen van de maat ervoor, ook als je die later wijzigt. De akkoordrij blijft vrij: leeg betekent dezelfde akkoorden. Tik op het %-teken en kies **Write out** om er weer gewone vakjes van te maken. Het kan niet in de eerste maat van een part of van een volta-einde;
   - ingevulde slagen en pijltjes volgen elkaar: wijkt een ↓ of ↑ af, dan komt de hele maat zoals ingevuld erboven te staan en de maat erna krijgt weer het oude patroon (boven maat 1 verandert alleen dat pijltje). Pas je zelf een pijltje aan, dan draaien de ingevulde slagen mee in de maten waar het geldt;
   - **rust**: het teken past zich aan. Een rust duurt vanaf zijn vakje tot de volgende slag of het eind van de maat. Bij 8e: 1 vakje = achtste rust, 2 = kwart, 3 = kwart met punt, 4 = half, 6 = half met punt; bij 16e begint het bij een zestiende. Een lengte die niet in één teken past (bijv. 5) krijgt een tweede teken in een leeg vakje erna. Een hele maat rust is altijd een hele rust;
   - **akkoordenlijst**: linksboven staan vanzelf alle gebruikte akkoorden, elk één keer, in de volgorde waarin je ze speelt, acht onder elkaar en dan verder in de volgende kolom. Achter de naam staat per snaar (E A D G B e) het fret: 0 = open, x = niet spelen. Met een capo tellen de frets vanaf de capo. De app stelt een gangbare greep voor; tik op de regel om een andere te kiezen of per snaar in te stellen. Per nummer geldt één greep per akkoordnaam. Bij een onbekende soort staan er puntjes tot je zelf een greep kiest;
   - **Undo** maakt de laatste wijzigingen ongedaan (ook in Settings en Song form), stap voor stap;
   - scrollen telt niet als tik. Gebruik bij 16e op de iPhone zoom 300% of 400%.
7. Met **PDF** maak je direct een pdf of print je het blad, ook met lege grids (opnemen is niet nodig). Op de iPhone: in het printvenster Delen → Bewaar in Bestanden.
8. Knijp met twee vingers op het blad om in en uit te zoomen (100% tot 400%), of kies een vaste stand bij **Zoom**. Op de iPhone kun je het blad dan horizontaal verschuiven.
9. Opnemen (menu **Record**; vul eerst Tempo (BPM) in):
   - gebruik een bekabelde koptelefoon, zodat de klik niet in de opname komt;
   - **Calibrate** (eenmalig per apparaat/koptelefoon): na 1 maat voortellen sla je 2 maten lang op elke klik aan. De gemeten vertraging wordt op dit apparaat bewaard. Bluetooth geeft 150–250 ms vertraging;
   - **● Start**: 1 maat voortellen, daarna klikt de metronoom mee en neemt de app op tot het eind van het nummer (met alle Repeats en herhalingen). Onderin zie je part, maat en tel; de lopende maat licht op in het blad. **■ Stop** breekt af;
   - de metronoom volgt herhalingen, eindes en sprongen (na een sprong staat er ↪ voor de naam). Met een opmaat loopt de telling na het voortellen door tot jouw opmaat. Een %-maat telt mee voor de maat die herhaald wordt;
   - bij 6/8 klikt de metronoom op 1 en 4 (gepunteerde kwarten); BPM is dan in gepunteerde kwarten;
   - na de opname herkent de app de slagen en zet ze in het blad (één stap Undo). Herhalingen tellen mee: per vakje telt wat je de meeste keren speelde. Staat er al iets, dan vraagt de app eerst of het vervangen mag. Akkoorden en aanwijzingen blijven staan;
   - een vakje met een oranje stippelrand is onzeker (de aanslag lag ver tussen twee vakjes): controleer het. Tik je het aan, dan verdwijnt de rand;
   - de richting komt voorlopig uit de pijltjes boven het grid (standaard neer-op); accent, gedempt en richting uit het geluid volgen in stap 6 en 7;
   - de opname blijft alleen in het geheugen en wordt nergens opgeslagen of verstuurd.
10. Test van de herkenning: https://76h5458v29-droid.github.io/Slagpatroon/test.html (gegenereerde opnames met bekende patronen; score per maatsoort en tempo). Dezelfde test draait met `node tests/run.mjs` en automatisch vóór elke publicatie.

Alles wat je invult, wordt automatisch in de browser op dit apparaat bewaard.

De opmaak volgt `Instructies-slagpatroon-songvorm/INSTRUCTIES.md` en de voorbeelden in die map. Bij twijfel zijn de voorbeelden leidend. De pdf's en png's in die map worden met `template.html` gemaakt, zodat ze gelijk zijn aan de app.

## Publiceren (eenmalig instellen)

1. Open de repository op github.com en ga naar **Settings → Pages**.
2. Kies bij **Build and deployment → Source** de optie **GitHub Actions**.
3. Elke wijziging op de branch `main` wordt daarna automatisch gepubliceerd. De voortgang zie je onder het tabblad **Actions**.

## Bijwerken

De app bestaat uit `index.html`, de map `css` en de map `js`; er is geen build-stap. Wijzigingen worden gepubliceerd zodra ze op `main` staan. Hiervoor laat je een pull request samenvoegen of zet je een commit direct op `main`.
