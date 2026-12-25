# Instructies: slagpatroon-songvorm (versie 17 dec 2026, bijgewerkt: kop zonder Feel-label, herhalingen op één regel, deelnaam boven de akkoordrij, paginering, nummering van delen, 2x, Verse 1 + 2, verwijzing = Verse N, akkoorden, tekens en aanwijzingen, akkoordfont en akkoordkiezer in stappen, noten boven de pijltjes, noten alleen boven maat 1 en pijltjes per vakje)

Deze versie vervangt alle eerdere instructies over de songvorm (de oude liggende "Songvorm" met 4 grids en de staande versie met puntjesregels boven elk grid). Bekijk eerst de voorbeelden in deze map; die zijn leidend als tekst en beeld ooit verschillen.

## Voorbeelden in deze map

| Bestand | Wat het laat zien |
| --- | --- |
| `Slagpatroon-4-4-8e-voorbeeld.png` / `.pdf` | Ingevuld nummer, 8e noten |
| `Slagpatroon-4-4-16e-voorbeeld.png` / `.pdf` | Zelfde nummer, 16e noten |
| `Slagpatroon-4-4-8e-voorbeeld-2.png` / `.pdf` | Nummering: verses, varianten, `2x` en `(= Verse N)` |
| `Slagpatroon-4-4-8e.png` / `.pdf` | Lege template om te printen, 8e |
| `Slagpatroon-4-4-16e.pdf` | Lege template, 16e |
| `gen.js` | Oorspronkelijke generator (node + docx); kopregel bijgewerkt, maar niet meer de bron van de bestanden |

De pdf's en png's hierboven worden nu gemaakt met de app zelf: `template.html?ts=4-4&res=8` (lege template; ook `3-4`, `6-8` en `res=16`) en `template.html?ts=4-4&res=8&example=1` (voorbeeld; `example=2` voor voorbeeld 2). Zo zijn template, voorbeeld en app altijd gelijk.

Online: https://claude.ai/artifact/GfvFNe7vRn1gBZAYEzvAZZ (pagina Slagpatroon-templates, alle maatsoorten).

## Naamgeving

- Lege template: `Slagpatroon 4-4 8e`, `Slagpatroon 4-4 16e` (idem `3-4` en `6-8`).
- Het woord "Songvorm" wordt voor deze opmaak niet meer gebruikt.
- Alle tekst op het blad is Engels (straight, shuffle / swing en de deelnamen).
- Standaard delen, in deze volgorde: Intro, Verse, Pre-chorus, Chorus, Post-chorus, Bridge, Interlude, Solo, Instrumental, Outro. Daarna kan een eigen naam getypt worden (max. 20 tekens).

## Pagina

- A4 staand. Lettertype Tahoma.
- Marges: boven 1 cm, onder 0,7 cm, links en rechts ca. 0,65 cm.
- Kop, drie regels:
  - midden op de pagina een puntjesregel voor de titel (ingevuld: titel vet); rechts **BPM:** met puntjes;
  - midden op de pagina een puntjesregel voor de artiest (ingevuld: artiest); rechts **Capo:** met puntjes;
  - alleen de twee aanvinkvakjes ☐ straight ☐ shuffle / swing, rechts uitgelijnd op de rechter paginarand (géén label "Feel:").
  - De labels BPM en Capo staan onder elkaar uitgelijnd, de puntjes ook.

## Paginering (meer dan één pagina)

- Bruikbare hoogte per pagina: 29,7 − 1 − 0,7 = 28 cm. Vaste maat; nooit verkleinen om op minder pagina's te passen.
- Een nieuwe pagina begint pas als de huidige vol is: het volgende blok past er niet meer op. Geen geforceerde pagina per deel en geen lege halve pagina's.
- Een grid-regel (akkoordrij + tellenrij + lege rij, bij het eerste grid met pijltjes en noten) wordt nooit gesplitst.
- De regels van één deel (meer dan 4 maten) mogen over twee pagina's verdeeld worden. ‖: blijft dan bij de eerste regel, :‖ en het aantal bij de laatste.
- Een deelnaam staat nooit los onderaan een pagina: de naam hoort bij de eerste grid-regel van het deel en gaat altijd mee naar de volgende pagina. Een naamregel van een herhaald deel (zonder grid) is zelf compleet en mag wel onderaan een pagina staan.
- De kop staat alleen op pagina 1. Geen paginanummer of voettekst op het blad (in de app staat het paginanummer alleen op het scherm).

## Vakjes

- 8e: vierkant, 0,56 × 0,56 cm.
- 16e: even groot als 8e (0,56 × 0,56 cm). Een maat in 16e is daardoor twee keer zo breed.
- Maten per regel: 4 bij 8e, 2 bij 16e. 4/4 vult dan precies de breedte. 3/4 en 6/8 gebruiken dezelfde vakjes en staan links uitgelijnd.
- Lijnen ¼ pt; de lijn vóór elke tel 1 is 1 pt (maatstreep).
- Vakjes op de tel zijn lichtgrijs (#E6E6E6) en het telcijfer is vet.

## Opbouw van één grid

Van boven naar beneden, direct op elkaar aansluitend (geen ruimte ertussen):

1. Akkoordrij (lege vakjes; het akkoord staat in het vakje waar het begint, zie "Akkoorden").
2. Tellenrij.
   - 4/4 8e: `1 & 2 & 3 & 4 &`; 16e: `1 e & e 2 e & e …`
   - 3/4: hetzelfde, tot en met 3.
   - 6/8 8e: `1 & a 2 & a`; 16e: `1 e & e a e 2 e & e a e`.
3. Lege rij (om in te vullen; tekens zie "Tekens in de onderste rij").
4. Aanwijzingsregel: 0,35 cm direct onder de lege rij, buiten het raster en zonder lijnen (zie "Aanwijzingen").

Er staat géén puntjesregel meer boven een grid.

### Links en rechts van het grid

- **Deelnaam:** 8 pt, op een lijntje (0,5 pt) in de linkerkolom. Dat lijntje loopt op de hoogte van de bovenkant van de akkoordrij en sluit aan op de bovenste lijn van het grid, alsof die naar links doorloopt. De naam staat op het lijntje, dus boven de akkoordrij; een lange naam loopt naar rechts door boven de akkoordvakjes. Linkerkolom ca. 1,2 cm breed. Uitzondering: bij het eerste grid (pijltjes en noten boven maat 1) mag de naam niet over de noten lopen; daar krimpt hij zo nodig horizontaal tot hij in de linkerkolom past. Eigen namen hooguit 20 tekens.
- **Nummering van delen** (de app nummert automatisch):
  - Een deel zonder grid is een herhaling: alleen de naam staat er, op een lijntje.
  - **Verse:** elk verse krijgt een volgnummer in de volgorde van het nummer (Verse 1, Verse 2, Verse 3 ...), ook een herhaling. Een verse met een nieuw grid krijgt gewoon het volgende nummer.
  - Een verse dat meer keer achter elkaar gespeeld wordt (met of zonder grid) krijgt alle nummers in de naam: 2x = "Verse 1 + 2", 3x = "Verse 1 + 2 + 3". Het volgende verse gaat verder met het volgende nummer. Achter de naam van een verse staat géén **2x**: het + geeft het al aan. Bij het herhalingsteken van het grid staat wel **2x**.
  - Een verse zonder grid verwijst altijd naar het herhaalde grid, met het eerste nummer van dat grid: "Verse 4 (= Verse 1)", ook als dat grid "Verse 1 + 2" heet. Wordt de herhaling zelf vaker gespeeld: "Verse 4 + 5 (= Verse 1)".
  - **Alle andere delen** (Intro, Pre-chorus, Chorus, Post-chorus, Bridge, Interlude, Solo, Instrumental, Outro en eigen namen): zolang er één variant (grid) is, geen nummer; een herhaling heet dan gewoon "Chorus". Komt er een afwijkende variant (nieuw grid), dan pas nummeren: de eerste variant wordt "Chorus 1", de nieuwe "Chorus 2", enzovoort. Een herhaling krijgt het nummer van de variant die herhaald wordt. Achter de naam blijft het aantal staan, bijv. "Chorus 1 **2x**", "Solo **2x**".
  - **Welk grid wordt herhaald:** heeft het deel maar één eerder grid, dan verwijst de herhaling daarnaar. Zijn er meerdere eerdere grids met die naam, dan kies je bij het toevoegen verplicht welke (in de app een knop per grid); nooit automatisch de vorige.
- **Herhalingsaantal:** altijd zonder spatie: 2x (niet "2 x"). Boven het herhalingsteken niet vet, en niet bij een volta; achter de naam vet, bij alle delen behalve verses ("Chorus 1 **2x**").
- **Voorbeeld 2** (`Slagpatroon-4-4-8e-voorbeeld-2`): Intro, Verse 1 (grid), Chorus 1 (grid), Verse 2 + 3 (= Verse 1), Pre-chorus 1 (grid), Chorus 1 **2x**, Pre-chorus 1, Verse 4 (grid), Pre-chorus 2 (grid), Chorus 2 (grid), Verse 5 (grid), Verse 6 (= Verse 4).
- **Maatsoort** (bijv. 4/4, groot en vet): alleen bij het eerste grid, links naast tellenrij en lege rij.
- **Herhalingstekens**, alleen bij een deel dat herhaald wordt:
  - ‖: links van de eerste regel, :‖ rechts van de laatste maat;
  - even hoog als het hele grid en met dezelfde dunne en dikke streep als de eindstreep; de twee puntjes staan in het vakje van de tellenrij naast de streep;
  - het aantal (bijv. 2x, 7 pt, niet vet, zelfde opmaak als de cijfers van een volta) midden boven het rechter herhalingsteken; niet bij een volta.
- Grids die niet herhaald worden: geen herhalingstekens en geen `x`.
- **Volta (twee of meer eindes)**, alleen bij een deel dat herhaald wordt:
  - haak met de keren erin ("1.", "1. 2.", "1.–3.", "1. 3.") boven de maten van elk einde;
  - het 1e einde staat vóór :‖; elk volgend einde sluit er direct op aan. Een nieuwe regel begint pas als de vorige vol is;
  - volgt er na een einde nog een keer, dan eindigt het met :‖ en is de haak dicht; anders blijft de haak rechts open en krijgt het de slotstreep van het deel;
  - er staat geen aantal ("3x") bij: de haken zeggen al hoe vaak;
  - staan er pijltjes boven de regel, dan staat de haak boven de pijltjes.
- **Sprong (D.S. / D.C., al Coda / al Fine)**, tekens in een eigen strook boven noten, pijltjes en haken (3 mm extra ruimte):
  - segno boven de eerste maat van het part waar je naar teruggaat (bij een naamregel: achter de naam);
  - "To Coda" met codateken, of "Fine" met eindstreep, rechts uitgelijnd op het eind van de gekozen maat;
  - "D.S. al Coda" (vet, 8 pt) rechts uitgelijnd op het eind van de laatste maat vóór de sprong, met dubbele streep;
  - begin van de coda: codateken met het woord "Coda", ook als het part anders heet. De coda kan midden in een part beginnen. Past hij in zijn geheel op de vorige regel, dan sluit hij daar aan met 4,5 mm tussenruimte na een dubbele streep, met het teken in de strook erboven; anders op een nieuwe regel, met het teken op de plek van de deelnaam;
  - coda als naamregel: codateken en "Coda: Chorus 2x"; To Coda of Fine bij een naamregel achter de naam;
  - Bij al Fine eindigt het blad met een dubbele streep, want het nummer stopt bij Fine;
  - één sprong per nummer; zonder herhalingen na de sprong, tenzij er "(with repeats)" bij staat.
- **Maatherhaling:** %-teken midden in de onderste rij, zonder vakjeslijnen en grijs in die rij. Geen pijltjes erboven. De akkoordrij blijft bruikbaar.
- **Opmaat:** losse vakjes vóór maat 1 (en vóór ‖:), met de laatste tellen van de maat en pijltjes. De getekende noten blijven boven maat 1. De eerste regel heeft dan één maat minder.
- **Slotstrepen** rechts van de laatste maat van een deel (niet op de lege template):
  - dunne streep: even dik als een maatstreep (1 pt); dikke streep: 1,0 mm. Geldt ook voor herhalingstekens;
  - eind van een deel zonder herhaling: dubbele dunne streep;
  - eind van het nummer: eindstreep (dun + dik);
  - bij een herhaling staat er alleen :‖, ook aan het eind van het nummer: dat teken is zelf al dun + dik;
  - eindigt het nummer met een naamregel zonder grid, dan staat er een kleine eindstreep achter de naam.

## Akkoorden

- Opbouw: grondtoon + toevoeging + optionele bastoon (slash-akkoord), bijv. C, Cm, Cadd9, C/E, F♯m7♭5/A.
- Grondtoon en bastoon: een toonletter C D E F G A B, eventueel met ♯ of ♭ (niet # en b).
- Toevoegingen (knoppen): maj (majeur, geen teken achter de grondtoon), m, 7, maj7, m7, sus2, sus4, dim, aug, add9; andere (bijv. 6, 9, 7sus4, m7♭5) zelf typen.
- Lettertype: Roboto Condensed Bold (Google Fonts), krappe letterafstand (−0,03 em), zodat akkoorden compact in het vakje passen. ♯ en ♭ komen uit Noto Music (Google Fonts), dat die tekens echt bevat (gecontroleerd).
- Lettergrootte: grondtoon (met m bij mineur) 8,5 pt, zo gekozen dat 3 tekens (C♯m, G♯m) en Fmaj7 altijd in één 8e-vakje (0,56 cm) passen.
- Plaats: gecentreerd in het eigen vakje. Een akkoord loopt nooit over in het volgende vakje.
- ♯ en ♭ bij grondtoon en bastoon: kleiner (70 %), hoog (bovenkant gelijk met de hoofdletter) en direct tegen de toonletter, zonder tussenruimte.
- Toevoegingen (maj7, sus4, aug, add9, 7, ♭5 …) en de bastoon (/B) kleiner (62 %) en hoog achter het grondakkoord, zoals in akkoordboeken: F<sup>maj7</sup>, C♯m<sup>7</sup>, E<sup>7/G♯</sup>. Fmaj7 past zo in één vakje.
- Past een akkoord niet op één regel in het vakje, dan altijd twee regels in hetzelfde vakje: boven de grondtoon (met ♯/♭ en m), eronder toevoeging en bastoon, beide gecentreerd (A♯ boven, aug/B eronder; C♯m boven, 7 eronder). Is een regel te breed, dan wordt alleen die regel kleiner (bijv. maj7/C♯ ca. 15 % kleiner).
- In de app: tik op een akkoordvakje; er opent een knoppenpaneel (geen dropdown), in stappen van boven naar beneden:
  1. Grondtoon: C D E F G A B. Daaronder, onder het kopje Accidentals, twee knoppen ♯ en ♭ (even groot als de toonknoppen); kies je er geen, dan blijft het de grondtoon zonder teken (nog eens tikken zet ♯/♭ uit).
  2. Soort: maj, m, 7, maj7, m7, sus2, sus4, dim, aug, add9, of zelf typen in het veld eronder (bijv. 6, 9, 7sus4, m7♭5).
  3. Eventueel een basnoot: C D E F G A B (standaard geen; nog eens tikken zet hem uit), met daaronder weer Accidentals ♯ en ♭.
  4. Delete (wissen), Cancel of OK.

## Tekens in de onderste rij

- Hoofdteken per vakje: ↓, ↑, x (gedempt / dead strum), R (alleen grondtoon/basnoot, zonder snaarnummer), rustteken of leeg.
- Rustteken: het muzikale rustteken dat bij de resolutie past (8e-rust met één vlag, 16e-rust met twee vlaggen); betekent bewust stil.
- Elk vakje heeft een vaste indeling, zodat een toevoeging er altijd bij past: boven ruimte voor > (accent) en de fermate, in het midden het teken, onder ruimte voor · (staccato/choke). Dat geldt voor alle tekens, ook x en R.
- Pijltjes (en x, R, rust) hebben overal dezelfde grootte: in 8e en 16e, met of zonder toevoeging.
- Accent en staccato/choke alleen bij een slag (↓ ↑ x R); de fermate ook bij een rust.
- Rust: het teken geeft de duur vanaf zijn vakje tot de volgende slag of het eind van de maat (zestiende t/m hele rust, zo nodig met punt of een tweede teken). Een hele maat rust is altijd een hele rust.
- In de app: kort tikken wisselt ↓ → ↑ → R → x → rustteken → leeg. Lang indrukken opent een klein paneel met aan/uit-knoppen voor accent, staccato/choke en fermate.

## Aanwijzingen (regel onder het grid)

- Onder elke grid-regel een aanwijzingsregel, buiten het raster en zonder lijnen. Een aanwijzing begint onder het vakje dat je aantikt.
- Alles gecentreerd onder de vakjes waar het bij hoort:
  - aanwijzingen voor één tel (p, mp, mf, f, a tempo) staan gecentreerd onder hun vakje;
  - aanwijzingen over meer tellen (PM, let ring, cresc./dim., rit.) beginnen gecentreerd onder het eerste vakje en eindigen gecentreerd onder het laatste vakje.
- PM (palm mute), let ring en rit.: tekst gecentreerd onder het eerste vakje, stippellijn en een eindstreepje onder het midden van het laatste vakje (PM - - - - |).
- cresc. en dim.: hairpin (< of >) van het midden van het eerste tot het midden van het laatste vakje.
- p, mp, mf, f: dynamiek, vet cursief met schreef. a tempo: cursieve tekst.
- PM, let ring, cresc., dim. en rit. hebben een lengte in vakjes en mogen doorlopen op de volgende regel(s) van hetzelfde deel; de tekst staat alleen bij het begin, het eindstreepje alleen aan het eind.
- In de app: tik onder een vakje, kies de aanwijzing, bij PM / let ring / cresc. / dim. / rit. de lengte (standaard tot het eind van de maat), en OK. Delete wist hem.

## Pijltjes en getekende noten

- Boven de allereerste maat van het nummer (de eerste maat van het eerste grid; niet opnieuw op pagina 2) staan altijd getekende noten en pijltjes.
- Volgorde van boven naar beneden: eerst de noten, daaronder de pijltjes, direct boven de akkoordrij.
- Eén pijltje per vakje, recht onder de stok van de noot. Standaard om en om neer-op (↓↑↓↑).
- Balken:
  - 4/4: 8e per 2 tellen, 16e per tel;
  - 3/4: 8e en 16e per tel;
  - 6/8: 8e per 3, 16e per 6.
- Getekende noten staan alleen boven de allereerste maat; nergens anders.
- Variatie: boven elk vakje kan een los pijltje (neer of op) gezet worden, of boven een maat een heel patroon (neer-op of alles neer). Een pijltje geldt voor die plek in de maat tot er in een latere maat op dezelfde plek een ander pijltje staat. Zonder variatie geldt overal neer-op.
- Wijken ingevulde slagen (↓/↑) in een maat af van het geldende patroon, dan staat de hele maat zoals ingevuld erboven; de maat erna krijgt weer het geldende patroon. Boven maat 1 verandert alleen het afwijkende pijltje.
- Ruimte boven een grid-regel: met de noten (eerste maat) 0,73 cm extra; met alleen pijltjes 0,22 cm extra; zonder pijltjes niets extra.
- In de app, tik boven een vakje:
  - eerste vakje van een maat zonder pijltjes: de hele maat neer-op;
  - anders per tik: neer → op → leeg.
- Lang indrukken (of rechtsklik) boven een maat: paneel met Down up (standard), All down en Remove all arrows voor de hele maat.
- Bij het herkennen van een opname bepalen de pijltjes voorlopig de richting van elke slag.

## Lege template (om te printen)

- 8 grids van één regel: 4 maten bij 8e, 2 maten bij 16e.
- Deelnamen voorgedrukt: Intro, Verse, Chorus, Bridge. Grid 5 tot en met 8 krijgen een leeg lijntje om de naam in te vullen.
- Grid 2 tot en met 8 hebben ‖: en :‖ met **...x** om in te vullen; grid 1 heeft de maatsoort en geen herhalingstekens.
- Ruimte tussen de grids: ca. 0,5 cm (de deelnaam staat in die ruimte).

## Ingevuld nummer (de app, of Claude zet een foto om)

Zie `Slagpatroon-4-4-8e-voorbeeld`.

- Delen staan in de volgorde van het nummer.
- Een deel dat voor het eerst voorkomt krijgt een grid. Het grid heeft zoveel maten als het deel lang is (bijv. intro 2 maten) en staat links uitgelijnd.
- Een deel dat al eerder voorkwam en hetzelfde is (bijv. de tweede Verse of Chorus) krijgt geen grid. Alleen de naam staat op een lijntje, met dezelfde tussenruimte als de grids, zodat het geheel even rustig oogt.
- Zo'n naamregel ziet eruit als de bovenkant van een grid: naam op het lijntje, daaronder één rij ruimte.
- Wordt zo'n herhaald deel meer keer achter elkaar gespeeld, dan staat er één naamregel met het aantal (8 pt, vet) achter de naam, bijv. "Chorus **2x**". Ook losse herhalingen van hetzelfde deel direct na elkaar worden samengevoegd tot één regel met het totaal. Uitzondering: verses worden niet samengevoegd, want elk verse heeft een eigen nummer.
- Herhalingstekens en het aantal alleen bij een deel dat herhaald wordt (in het voorbeeld alleen Verse 1 + 2, 2x).
- Geen lege grids aan het eind.

Volgorde in het voorbeeld:

1. **Intro:** grid van 2 maten, met maatsoort, pijltjes en noten boven maat 1.
2. **Verse 1 + 2:** grid van 4 maten met ‖: :‖ en 2x.
3. **Chorus:** grid van 4 maten.
4. **Verse 3 (= Verse 1):** alleen de naam met verwijzing.
5. **Chorus:** alleen de naam (één variant, dus geen nummer).
6. **Bridge:** grid van 4 maten.
7. **Chorus 2x:** één naamregel met het aantal.

## Pdf en printen

- Zodra de songvorm is uitgeschreven kan er direct een pdf gemaakt of geprint worden, met lege grids; opnemen is niet nodig en blijft daarna mogelijk. In de app: knop **Make PDF / Print**.

## Bewust niet

Legenda of uitlegregel op de pagina, maatnummers, voettekst, 2/4 of 12/8.
