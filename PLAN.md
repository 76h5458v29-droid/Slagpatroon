# PLAN – Slagpatroon-app

Stand: 18 december 2026. Stap 1 t/m 3 zijn af. Stap 4 (metronoom, opnemen, kalibratie; §2d) is goedgekeurd (18 dec 2026). Stap 5 (slagen herkennen, automatische tests; §2e) is gebouwd en getest; wacht op test en akkoord van de gebruiker.

Dit document is bedoeld om in een nieuwe sessie zonder voorkennis direct verder te kunnen.

## 1. Doel van de app

Een statische webapp die via de microfoon hoort welk slagpatroon iemand op gitaar speelt en dat invult in een grid (slagpatroon-blad, A4 staand). Er is geen server en geen login. Audio wordt nergens opgeslagen of verstuurd.

- **Doelapparaten:** Safari op iPhone en Chrome op een computer.
- **Live:** https://76h5458v29-droid.github.io/Slagpatroon/
- **Repository:** `76h5458v29-droid/Slagpatroon` (openbaar).

### Werkafspraken met de gebruiker

- **Taal van app en blad:** Engels.
- **Taal van communicatie en documentatie (README, PLAN, INSTRUCTIES):** Nederlands. Spreek de gebruiker aan met "je".
- **Stijl:** kort, zakelijk, weinig vragen.
- **Werkwijze:** bouwen in kleine stappen; na elke stap test de gebruiker. Begin pas aan de volgende stap na akkoord.
- **Branches:** ontwikkelen op `claude/elegant-hamilton-q9df9o`. Daarna dezelfde commit ook naar `main` pushen; de gebruiker heeft dat toegestaan:

  ```bash
  git push origin claude/elegant-hamilton-q9df9o:main
  ```

- **Publiceren:** GitHub Pages via GitHub Actions (`.github/workflows/pages.yml`) bij elke push naar `main`. In de repo staat Settings → Pages → Source op "GitHub Actions". De workflow draait eerst `node tests/run.mjs` (faalt die, dan wordt er niet gepubliceerd) en kopieert dan `index.html`, `template.html`, `test.html`, `css/`, `js/` en `fonts/` naar de site en vervangt `?v=dev` door de commit-hash.
- **Leidend voor de opmaak:** `Instructies-slagpatroon-songvorm/INSTRUCTIES.md` plus de voorbeelden in die map. Wijzigt de opmaak, werk dan INSTRUCTIES.md bij en maak de templates en voorbeelden opnieuw (zie §6).
- **Lettertype:** Tahoma, met Verdana en sans-serif als reserve. iOS heeft geen Tahoma, dus breedtes worden in Verdana geschat.
- **Ontwikkelaanpak:** geen build-stap en geen externe libraries. ES-modules in de browser.

## 2. Wat in stap 1 is gedaan

### Invoer (Settings)

- **Velden:** Title, Artist, Time signature (4/4, 3/4, 6/8), Resolution (8th / 16th notes), Tempo (BPM, standaard 100), Feel (– / straight / shuffle / swing) en Capo.
- **Wissen bij wisselen:** wisselen van maatsoort of resolutie wist de ingevulde vakjes en akkoorden, na een bevestiging.
- **Opslag:** alles wordt automatisch bewaard in `localStorage`. Sleutels: `slagpatroon.song.v1` en `slagpatroon.zoom`.
- **Zoom:** 100–300%. Op een smal scherm is 200% de standaard; het blad scrollt dan horizontaal.

### Song form

- **Start:** een nieuw nummer heeft nog geen parts; ze komen er pas bij via Add part. Ook het laatste part kan verwijderd worden.
- **Kolommen:** Part, Bars, Repeats en de knoppen ↑ ↓ ✕.
- **Part:** dropdown met Intro, Verse, Pre-chorus, Chorus, Post-chorus, Bridge, Interlude, Solo, Instrumental, Outro (in deze volgorde, ook in Add part) en "Custom…". Custom… opent een invulveld van maximaal 20 tekens.
- **Repeats:** hoe vaak het part achter elkaar gespeeld wordt. Bij 2 of meer: ‖: links van de eerste regel, :‖ rechts van de laatste regel en "Nx" (vet) boven het rechter teken.
- **Invoervelden in pop-ups (step 6c):** altijd achter een knop (`showField`): Other type… bij een akkoord, Custom name… bij Add part. Anders opent het toetsenbord op een iPad meteen.
- **Add part:** een pop-up met de vaste namen, een eigen naam (knop Custom name…), en onder het kopje **Repeat of** de parts die al in het nummer staan.
  - Een "Repeat of" (↻ in de lijst) krijgt geen grid. Bars ligt vast (gelijk aan het origineel).
  - Voor verses staat er één knop "Verse": standaard een herhaling van het vorige verse met grid. In de lijst kies je daarna met "= Verse N" welke versie herhaald wordt (dropdown bij meer kandidaten; geldt ook voor andere namen met meer varianten).
- **Volgorde:** een "Repeat of" kan nooit boven zijn origineel komen (ook na een gekozen versie); ↑ en ↓ zijn dan uitgeschakeld.
- **Verwijderen:** wie een origineel verwijdert, verwijdert ook de herhalingen ervan, na een bevestiging.
- **Nummering:** zie §2b.
- **Smalle schermen (≤ 520 px):** elk part op één regel. Bars en Repeats zijn 46 px, de knoppen 30 px. Lettergrootte in velden 16 px, anders zoomt iOS in.

### Blad (weergave en afdruk)

Het blad is A4 staand: 197 mm bruikbare breedte en marges van 10 / 6,5 / 7 / 6,5 mm. Elk blok (kop, grid-regel, naamregel) is een eigen SVG in mm.

- **Kop, drie regels:**
  - titel (vet) of puntjes, met rechts **BPM:**;
  - artiest of puntjes, met rechts **Capo:**;
  - de vakjes ☐ straight ☐ shuffle / swing, rechts uitgelijnd op de paginarand, zonder label "Feel:".
- **Grid per part, max. 4 maten per regel (16e: 2):** langere parts lopen door op volgende regels. Van boven naar beneden: akkoordrij, tellenrij en lege rij, direct op elkaar.
- **Vakjes:** 8e en 16e allebei 5,57 × 5,57 mm (`cellW`; sinds step 3e). Maten per regel `barsPerRow(res)`: 4 bij 8e, 2 bij 16e.
  - Lijnen zijn ¼ pt, met een maatstreep van 1 pt vóór elke tel 1.
  - Vakjes op de tel zijn lichtgrijs (#E6E6E6) en het telcijfer is vet.
- **Telling:**
  - 4/4: `1 & 2 & …` of `1 e & e …`;
  - 3/4: tot en met 3;
  - 6/8: `1 & a 2 & a` of `1 e & e a e 2 e & e a e`.
- **Pijltjes ↓↑ (om en om) en gebalkte noten:** alleen boven de eerste maat van het eerste grid. Ze zijn opgemeten in de oorspronkelijke voorbeeld-pdf's en nagetekend.
- **Maatsoort:** alleen bij het eerste grid, in vette schreef-cijfers. Dat zijn contouren uit DejaVu Serif Bold in `js/glyphs.js`, zodat ze op elk apparaat gelijk zijn.
- **Deelnaam (keuze, door de gebruiker goedgekeurd):**
  - De naam (8 pt) staat op een lijntje (0,5 pt) in de linkerkolom L = 12 mm.
  - Het lijntje ligt op de hoogte van de bovenkant van de akkoordrij en sluit aan op de bovenste lijn van het grid, alsof die naar links doorloopt.
  - De naam staat dus boven de akkoordrij. Een lange naam loopt naar rechts door boven de akkoordvakjes.
  - Uitzondering: bij het eerste grid (met pijltjes en noten) krimpt de naam zo nodig horizontaal tot hij in L past. Dat gebeurt met `textLength` + `lengthAdjust="spacingAndGlyphs"`, met de breedte geschat via `js/verdana.js`.
- **Ruimte tussen de grids (keuze):** 5 mm. Dat is groter dan de 3,5 mm uit de oorspronkelijke instructies, omdat de deelnaam in die ruimte staat.
- **"Repeat of" op het blad:**
  - De naamregel ziet eruit als de bovenkant van een grid: naam op het lijntje, daaronder één rij ruimte.
  - Bij meer keer staat "Nx" (vet) achter de naam.
  - Losse herhalingen van hetzelfde part direct na elkaar worden samengevoegd tot één regel met het totaal, bijv. "Chorus 2x". Verses worden niet samengevoegd.
- **Herhalingstekens:** ‖: en :‖ zijn elkaars spiegelbeeld (dikke streep 0,38 mm, dunne 0,17 mm, 2 puntjes). Afstanden vanaf de gridrand: puntjes 2,03, dun 2,71, dik 3,32 mm.
  - "Nx" (vet) staat boven :‖. Breedte vet geschat als Verdana × 1,1 (`BOLD_W`). Past het niet binnen 197 mm, dan lijnt het rechts uit op de paginarand en wordt het zo nodig kleiner, tot 6 pt.
- **Ingevulde vakjes (lege rij):** ↓ ↑, x (gedempt), > (accent) en een oranje stippelrand voor onzeker. Die weergave is al gebouwd, maar wordt nog nergens gevuld.
- **Afdrukken:** de print-CSS zet `@page` A4 staand. Paginering: zie §2a. Knop **Make PDF / Print** (§2b).

## 2a. Wat in stap 2 is gedaan (paginering)

- **Beslissing van de gebruiker (open punt uit het plan):** de regels van een part mogen over twee pagina's verdeeld worden, maar één regel (grid) wordt nooit gesplitst. Een sectienaam staat nooit los onderaan een pagina zonder het eerste grid eronder. Vastgelegd in INSTRUCTIES.md (§ Paginering).
- **Hoe:** `render.js` kent de hoogte van elk blok in mm (`HEAD_H` 19,4; grid `gridH(firstGrid)` 22,01 of 29,31 met pijltjes en noten; naamregel `NAME_H` 10,57; gelijk aan de viewBox-hoogtes). `paginate(heights, pageH)` in `model.js` (puur) vult pagina's van `PAGE_H = 280` mm en begint pas een nieuwe als het volgende blok niet past. `pagesOf(blocks)` in `render.js` geeft de verdeling.
- **Sectienaam:** de deelnaam zit in de ruimte boven de akkoordrij binnen het SVG-blok van de eerste grid-regel. Naam en eerste regel vormen dus één blok en kunnen niet gescheiden worden. Een naamregel van een "Repeat of" is zelf compleet en mag onderaan staan.
- **HTML:** `<div class="page">` met `<div class="page-inner">` en de blokken; na elke pagina `<div class="page-no no-print">Page n / N</div>`. De laatste pagina heeft ook `page-last`.
- **Scherm:** elke pagina is een wit A4-vel (`aspect-ratio: 210 / 297`, marges in % van de breedte: 4,762 / 3,095 / 3,333 %) met schaduw op een grijze achtergrond, met daaronder het paginanummer. Werkt met zoom.
- **Afdruk:** `.page` 197 mm breed zonder vaste hoogte; `break-after: page` op elke pagina behalve `.page-last`. Niet afhankelijk van `break-inside: avoid` (blijft als extra).
- **Template:** `template.html` gebruikt dezelfde pagina-opmaak (vel 210 mm, geen schaduw en geen paginanummer). Template en voorbeeld blijven 1 pagina; de bestanden in `Instructies-slagpatroon-songvorm/` zijn niet opnieuw gemaakt, want de opmaak binnen de pagina is ongewijzigd.
- **Getest (Playwright, pdfinfo, png's):** lang nummer 4/4 in 8e en 16e → 2 pagina's, part over twee pagina's verdeeld, geen blok over de grens; randgeval 3/4 16e met 279,4 mm inhoud → 1 pagina, met één maat extra → 2; templates 4/4 8e/16e, 6/8 16e en voorbeelden → 1 pagina; 390 px: niets afgekapt.
- Versielabel: `step 2` (na §2b: `step 2h`).

## 2b. Nummering van delen en 2x (na stap 2, op verzoek van de gebruiker)

- **Herhalingsaantal:** altijd zonder spatie en vet, "2x". Bij :‖ altijd; achter de naam alleen bij niet-verses ("Chorus 1 2x").
- **Verse:** elk verse krijgt volgnummers in de volgorde van het nummer, ook een herhaling (zonder grid). Repeats N (met of zonder grid) = N verses, allemaal in de naam: "Verse 1 + 2", "Verse 4 + 5 + 6"; het volgende verse gaat verder. Achter een verse-naam geen "2x" (het + zegt het al); bij :‖ van het grid wel.
- **Welke versie:** Add part → Repeat of heeft een knop per grid ("Verse 1", "Verse 4", "Chorus 1", "Chorus 2"; bij één variant gewoon "Chorus"). Bij meerdere grids met dezelfde naam kiest de gebruiker dus verplicht; nooit automatisch de vorige. Later wijzigen kan in de lijst (dropdown "= Verse N" / "= Chorus N"). Een verse-herhaling heeft altijd de verwijzing met het eerste nummer van het grid: "Verse 4 (= Verse 1)", "Verse 4 + 5 (= Verse 1)". Andere namen krijgen geen verwijzing.
- **Pdf zonder opnemen:** knop **Make PDF / Print** in de werkbalk boven het blad roept `window.print()` aan; lege grids zijn direct te printen. Tijdens het printen wordt de documenttitel "Slagpatroon - Titel - Artiest" (bestandsnaam van de pdf). Op de iPhone: printvenster → Delen → Bewaar in Bestanden.
- **Lijst:** grid-parts met een nummer tonen dat nummer grijs onder de dropdown.
- **Alle andere namen (Intro, Pre-chorus, Chorus, Post-chorus, Bridge, Interlude, Solo, Instrumental, Outro en eigen namen):** pas nummeren als er meer varianten (originelen met grid) met dezelfde naam zijn; een herhaling krijgt het nummer van zijn variant.
- **Code:** `partLabel`, `variantLabel` (korte naam: "Verse 1", "Chorus 2"), `verseFirst`, `isVerse`, `repeatRef` ("= Verse N") en `repeatSources` (kandidaten) in `model.js`; `layoutBlocks` voegt verses niet samen en geeft `ref` mee; `renderName` zet naam, vet `Nx` en verwijzing in één `<text>` met `<tspan>`. In `app.js`: `srcPicker`.
- Templates en voorbeelden in `Instructies-slagpatroon-songvorm/` opnieuw gemaakt (Verdana). Voorbeeld: Intro, Verse 1 + 2 (grid, 2x), Chorus, Verse 3 (= Verse 1), Chorus, Bridge, Chorus 2x. Nieuw: `template.html?...&example=2` → `Slagpatroon-4-4-8e-voorbeeld-2.pdf/.png` met het voorbeeld van de gebruiker (alle regels).

## 2c. Wat in stap 3 is gedaan (corrigeren, akkoorden, Undo)

- **Vakje in de lege rij aantikken:** ↓ → ↑ → x → leeg. Leeg maken haalt ook het accent weg. Elke handmatige wijziging zet `u` (onzeker) op false.
- **Lang indrukken (500 ms):** accent (>) aan/uit, alleen bij een gevuld vakje. Met de muis ook rechtsklik (alleen als de laatste aanwijzer een muis was, zodat Android-lang-indrukken niet dubbel telt).
- **Scrollen telt niet als tik:** meer dan 10 px bewegen of `pointercancel` annuleert; de tik telt alleen als de vinger op hetzelfde vakje loslaat. Op `.sheet`: geen tekstselectie, geen iOS-menu, geen tik-markering, `touch-action: manipulation` (geen dubbeltik-zoom; scrollen en knijpen blijven werken).
- **Akkoordpaneel (step 3c):** tik op de akkoordrij → één paneel met knoppen voor Root (17), Type (major, m, 7, maj7, m7, 6, m6, 9, add9, sus2, sus4, 7sus4, dim, dim7, aug, m7♭5, 5, 11, 13), een veld voor een eigen type (max. 10 tekens; # wordt ♯) en Bass note (none + 17). Delete, Cancel, OK vast onderin. Opslag als tekst in `chords`, bijv. `F♯m7/A` (`parseChord`, `chordString`, `NOTES`, `CHORD_TYPES` in `model.js`).
- **Akkoordweergave (step 3d, `chordParts` en `chordSvg` in `render.js`):** hoofdtekst = grondtoon + m bij mineur (niet bij maj), vet `CHORD_FS` = 6 pt (G♯m/C♯m passen in één 8e-vakje); toevoeging + bastoon regular 62 % (`CHORD_SUP`), hoog (dy −0,42 × grootte). Fmaj7 past in één vakje. Te breed → twee vakjes als het volgende vakje vrij is en in dezelfde maat ligt; de lijn tussen die vakjes in de akkoordrij wordt niet getekend (`joined`). Anders, of als twee vakjes niet genoeg zijn: twee regels (boven hoofdtekst + toevoeging, onder /bastoon; zonder bastoon onder de toevoeging), zo nodig kleiner.
- **Tekens onderste rij (step 3c/3d):** `d`: null | down | up | mute | root (R) | rest; vlaggen `a` (accent), `s` (staccato/choke), `f` (fermate), `u` (onzeker). `FILL_CYCLE`, `isStroke` in `model.js`. Kort tikken: ↓ → ↑ → R → x → rust → leeg. Lang indrukken (of rechtsklik): paneel Marks met Accent, Staccato / choke (alleen bij een slag) en Fermata (ook bij rust).
  - Vaste indeling per vakje (`fillCellSvg`): 0,3–1,85 mm boven (accent, fermate; samen kleiner gestapeld), 1,95–4,25 mm het teken (`SYM_TOP`, `SYM_BOT`), 4,35–5,3 mm onder (staccato-punt). Pijl, x, R en rust overal even groot (ook 16e).
- **Aanwijzingen (step 3d):** de PM-rij met hokjes (step 3c) is vervangen door een aanwijzingsregel van `ANN_H` = 3,5 mm onder het grid, zonder lijnen (zit in `gridH`). Data: `song.marks = { [partId]: [{ i, t, n }] }` (begin, type, lengte in vakjes; 1 bij een punt), één per beginvakje. Types `ANN_TYPES`: pm, ring, cresc, dim (met lengte, `ANN_SPAN`), p, mp, mf, f, rit, atempo. `normalizeSong` zet oude `pm`-vlaggen om naar PM-aanwijzingen. Wisselen van maatsoort/resolutie wist ook `marks`.
  - Tekenen `annSvg`: PM (vet) / let ring + stippellijn + eindstreepje; hairpin met opening naar verhouding (ook als hij over regels doorloopt); dynamiek vet cursief schreef 8 pt; rit. / a tempo cursief 6 pt. Over meer regels van hetzelfde part: tekst alleen bij het begin, eindstreepje alleen aan het eind.
  - App: klikvlakken `rect.hit-ann`; tik → paneel Direction (typen, lengte met − / + in vakjes, standaard tot het eind van de maat, max. tot het eind van het part; Delete, Cancel, OK). Overlappende aanwijzingen worden niet verschoven (eigen keuze van de gebruiker).
  - Panelen (akkoord, aanwijzing, Marks): een klik telt pas na een `pointerdown` ín het paneel (`armOnPress`); akkoord- en aanwijzingspaneel openen bij het `click`-event van de tik.
  - Templates en voorbeelden opnieuw gemaakt; alle nog 1 pagina.
- **16e even groot als 8e (step 3e):** `cellW` is altijd 5,57 mm; `barsPerRow(res)` (model) geeft 4 maten per regel bij 8e en 2 bij 16e; `layoutBlocks` en de lege template (8 regels van 2 maten bij 16e) gebruiken dat.
- **Undo:** knop in de topbalk (ook Ctrl/Cmd+Z buiten invoervelden). Geldt voor alles wat via `update()` gaat: vakjes, accenten, akkoorden én Settings en Song form. Typen in één veld binnen 1,5 s is één stap (`update(changes, key)`). Max. 200 stappen, alleen in het geheugen (weg na herladen).
- **Knijpen (step 6g):** twee vingers op het blad, 100–400%, traploos. `touch-action: pan-x pan-y` zet de browserzoom op het blad uit; tijdens het knijpen een transform, bij loslaten `setZoom`. De transform houdt zich aan de schuifgrenzen (`pinchPos`, step 6h) en alle maten op het blad schalen mee (`--u`), anders verspringt het blad bij loslaten.
- **Zoom:** 400% toegevoegd, voor 16e-vakjes op de iPhone (bij 200% ca. 10 px breed, bij 400% ca. 20 px).
- **Pdf:** gecontroleerd dat ↓ ↑ x, accenten en akkoorden goed in de pdf komen; klikvlakken worden niet afgedrukt.
- **Code:** alles in `js/app.js` (sectie "vakjes en akkoorden aantikken" en "undo"); pop-up `#chord-dialog` in `index.html`.
- **Probleem na publicatie (step 3a):** de gebruiker kon geen hokjes aanklikken. Oorzaak: de browser gebruikte nieuwe `index.html` met oude, gecachte JS-bestanden (GitHub Pages cachet ca. 10 min). Oplossing: alle verwijzingen naar css en js hebben `?v=dev`; de workflow vervangt dat bij publiceren door de korte commit-hash. Nieuwe imports dus altijd met `?v=dev` schrijven. Verder `pointer-events: all` op de klikvlakken en een rode foutbalk bovenaan als een script niet laadt of een fout geeft.
- **Step 3f (akkoordkiezer, akkoordfont, aanwijzingen gecentreerd):**
  - Akkoordkiezer in stappen: Root C–B (`NOTE_LETTERS`) met ♯/♭ eronder (`ACCIDENTALS`, nog eens tikken = uit), Type (`CHORD_TYPES`: major, m, 7, maj7, m7, sus2, sus4, dim, aug, add9) + eigen type, Bass note (none + C–B) met ♯/♭ (alleen actief bij een basnoot). Geen aparte knoppen meer voor C♯, D♭ enz. Oude akkoorden (ook met 6, 9 …) blijven geldig; hun type komt dan in het eigen-type-veld.
  - Fonts in `fonts/` (woff2 van Google Fonts, SIL OFL, licenties erbij): Roboto Condensed Bold (latin) en Noto Music (alleen het muziekblok; met fontTools gecontroleerd: U+266F ♯ en U+266D ♭ zitten erin). `@font-face` in `css/app.css` met `font-display: block`; de workflow kopieert `fonts/`. Make PDF wacht eerst op `document.fonts.load`. In de pdf zijn beide fonts ingebed (pdffonts).
  - Weergave (`chordRuns`, `runsSvg`, `chordSvg` in `render.js`): `CHORD_FS` 8,5 pt, letterafstand `CHORD_LS` −0,03 em, ♯/♭ 70 % (`CHORD_ACC`), bovenkant gelijk met de hoofdletterhoogte, linkerruimte van het teken weggehaald (direct tegen de letter), iets aangezet met een dunne omlijning. Breedtes uit `js/chordfont.js` (advance-tabel Roboto Condensed Bold, maten ♯/♭). Gemeten in Chromium: G♯m 4,6 mm, Fmaj7 4,8 mm, C♯m7 5,3 mm (vakje 5,57 mm).
  - Aanwijzingen (`annSvg`): alles gecentreerd. Eén tel (p, mp, mf, f, a tempo): gecentreerd onder het vakje. Meer tellen: label gecentreerd onder het eerste vakje, eindstreepje / einde hairpin onder het midden van het laatste. rit. heeft nu ook een lengte (`ANN_SPAN`) met stippellijn en eindstreepje.
- **Step 3g:** kopje Accidentals boven ♯/♭ (grondtoon en bastoon); alle knoppen in het akkoordpaneel 36 px hoog, ♯/♭ even breed als een toonknop  en het teken verticaal gecentreerd (Noto Music heeft een grote ascent; correctie met `translateY`). Bass note zonder knop "none": geen basnoot is standaard, nog eens tikken op de gekozen basnoot zet hem uit. Type "major" heet nu "maj" (waarde blijft leeg). Akkoorden gecentreerd in het vakje (`xAt` in `chordSvg`); breder dan het vakje → links beginnen en naar rechts uitwijken (ook per regel bij twee regels).
- **Step 3h:** de kop van het akkoordpaneel werd 10 px hoger zodra de voorbeeldtekst ♯/♭ bevatte (grote regelhoogte van Noto Music), waardoor het paneel versprong. `.chord-preview` heeft nu een vaste hoogte en regelhoogte.
- **Step 3i:** fermate + accent in één vakje raakten elkaar (gezien op iPhone). Met accent is de fermate nu kleiner (r 0,45) en hoger (basis 0,62 mm), het accent iets kleiner (0,9 × 0,42 mm, midden 1,42 mm); er zit ca. 0,35 mm tussen.
- **Step 3j:** akkoorden nooit meer over twee vakjes (`joined`/`nextFree` vervallen). Past een akkoord niet op één regel: boven de grondtoon (+ ♯/♭, + m), eronder toevoeging + bastoon (115 % van de toevoeging), elke regel gecentreerd en apart verkleind als hij niet past. Standaardtypes passen eronder; met basnoot krimpt 'maj7/G♯' e.d. ca. 15 %.
- **Getest (Playwright, iPhone 13-emulatie met echte touch-events):** 4 tikken = terug naar leeg; lang indrukken = accent; veeg = geen wijziging; akkoord invullen en wissen; Undo stap voor stap; pdf bekeken. Versielabel `step 3`.

### Templates en voorbeeld

- **`template.html`** maakt met de app zelf een lege template of het voorbeeld:
  - `template.html?ts=4-4&res=8`: lege template, 8 grids van 4 maten. Grid 1–4 heten Intro, Verse, Chorus en Bridge; 5–8 hebben een leeg lijntje. Grid 1 heeft de maatsoort; grid 2–8 hebben ‖: :‖ en "...x" (vet). Het voorgedrukte "Verse" blijft zonder nummer (in te vullen). Ook `3-4`, `6-8` en `res=16` werken.
  - `template.html?ts=4-4&res=8&example=1`: het voorbeeldnummer uit INSTRUCTIES.md.
- **Bestanden in `Instructies-slagpatroon-songvorm/`:** de pdf's en png's zijn hiermee gemaakt (Verdana, 150 dpi), zodat ze gelijk zijn aan de app.
- **`gen.js`:** de oude docx-generator. Hij is bijgewerkt maar niet meer de bron en draait hier niet: de hulpscripts notes.py en marks.py ontbreken.

## 2d. Wat in stap 4 is gedaan (metronoom en opnemen)

- **Paneel Record** (menu in de topbalk): knoppen **● Start** en **Calibrate**, advies (bekabelde koptelefoon; Bluetooth 150–250 ms vertraging; audio blijft in het geheugen), de gemeten vertraging en het resultaat van de laatste opname.
- **`js/audio.js`:** `runTake({ bpm, ts, bars, countIn, onTick, signal })`. Eén `AudioContext` (`latencyHint: 'interactive'`) voor klik én opname. Microfoon via `getUserMedia` met `echoCancellation`, `noiseSuppression` en `autoGainControl` uit. Opname via AudioWorklet `js/recorder-worklet.js` (blokken van 2048 samples met `currentFrame`, dus dezelfde klok als de klik). De worklet hangt via een gain van 0 aan de uitgang, anders draait hij niet overal.
  - Klik: sinus 1320 Hz, eerste tel 1760 Hz, 40 ms; vooruit gepland (lookahead 200 ms, timer 25 ms).
  - Tellen per maat (`beatsPerBar`): 4/4 → 4, 3/4 → 3, 6/8 → 2 (gepunteerde kwart; BPM is dan in gepunteerde kwarten).
  - Na Start 1 maat voortellen, dan meeklikken tot het eind van `playOrder(song)` (met Repeats en herhalingen); daarna stopt hij zelf. **■ Stop** breekt af.
  - Resultaat: `{ samples, sampleRate, songStart, beatDur, barDur, bars, countIn, clicks, aborted }`, tijden in s vanaf het begin van het voortellen. De app bewaart dit in `lastTake` (alleen geheugen) met `latencyMs` en een kopie van het nummer, voor stap 5. Kliktijden zitten erin, zodat stap 5 klik-lekkage kan wegfilteren.
  - Tijdens het spelen: vaste balk onderin met part (met `(1/2)` bij Repeats), maat, tel (groot) en een niveaumeter; de lopende maat licht geel op in het blad (`.hit.now`, bij een herhaling het grid van het origineel) en scrollt in beeld. Positie = `currentTime − outputLatency`, dus wat je hoort. Scherm blijft aan (Wake Lock, waar ondersteund).
- **Kalibratie** (`measureLatency`): 1 maat voortellen + 2 maten waarin je op elke klik aanslaat. Per klik de sterkste energiestijging (hoogdoorlaat, frames van ~1,3 ms) binnen −80 ms…+600 ms; mediaan = vertraging. Minstens de helft van de aanslagen moet gehoord zijn, anders een melding. Opgeslagen per apparaat in `localStorage` `slagpatroon.latency` (ms).
- **Getest (Chromium met nep-microfoon uit een wav met aanslagen op 120 BPM):** kalibratie 8 van 8 aanslagen gehoord; opname van Intro + Verse 2x + Intro (6 maten op 120 BPM) = 12 s; maat en tel lopen mee, markering in het blad, automatisch stoppen. Door de gebruiker op de iPhone getest: alles goed.

## 2e. Wat in stap 5 is gedaan (slagen herkennen en automatische tests)

- **`js/recognize.js`** (pure functies, browser én Node):
  - `downsample`: 44,1/48 kHz → 22,05/24 kHz (filter [¼ ½ ¼], factor 2), zodat venster en stap in tijd gelijk blijven.
  - `spectralFlux`: STFT, venster 1024 (~45 ms), stap ~2,7 ms, Hann, log-magnitude `log1p(1000·|X|)`, positieve toename per bin opgeteld over 60–8000 Hz. De bins binnen ±120 Hz van de klikfrequenties (1320 en 1760 Hz) tellen niet mee: klik-lekkage wordt zo geen slag.
  - `pickOnsets`: drempel = max(globale ondergrens, lopende mediaan (250 ms) × 1,5 + marge); lokaal maximum; minimale afstand min(60 ms, 0,45 vakje), de sterkste wint.
  - `cellPositions` / `quantize`: aanslag (minus vertraging uit de kalibratie, minus begin van maat 1) naar het dichtstbijzijnde vakje; shuffle: tweede vakje van elk paar op 2/3 (niet bij 6/8). Verder dan 0,3 vakje ernaast → onzeker (`u`, oranje stippelrand). Verder dan 0,75 vakje: genegeerd.
  - `recognizeTake(take, song)`: per vakje van het origineel stemmen over alle keren dat het gespeeld is (Repeats, Repeat of): slag als minstens de helft van de keren. Richting voorlopig `habitDir` (neer op de tel/even vakjes, op ertussen); accent, gedempt en richting volgen in stap 6/7. Vakjes die niet gespeeld zijn (opname gestopt) blijven `null` = onveranderd.
- **In de app:** na een opname draait de herkenning in een Web Worker (`js/recognize-worker.js`; lukt dat niet, dan in de hoofdthread). De slagen komen in het blad als één Undo-stap; staat er al iets in die vakjes, dan eerst een bevestiging. Akkoorden en aanwijzingen blijven staan. Melding: aantal slagen en aantal onzekere vakjes.
- **Testopnames (`js/synth.js`):** gitaarslag uit 6 snaren (Karplus-Strong, aanslag laagdoorlaat ~4 kHz, uitklinken ~1,5 s, afgedempt door de volgende slag), neer van laag naar hoog en op (4 hoge snaren, zachter) met 4–9 ms tussen de snaren, gedempte slag (korte ruisstoot), accent, ruis, klik-lekkage (zelfde klik als de app), vertraging 60 ms, timing ±10 ms. Altijd gemaakt op 22,05 kHz en omgezet naar 44,1/48 kHz. Deterministisch (vaste seed). Patronen per maatsoort/resolutie in `PATTERNS`.
- **Testset (`testCases`):** 4/4, 3/4 en 6/8, elk in 8e en 16e, op 80, 100 en 140 BPM (6/8 16e niet op 140), plus 4/4 8e shuffle op 80 en 120: 19 gevallen, 1472 vakjes. Score per geval: goed / gemist / extra / onzeker. Eis: elk geval ≥ 95 %, totaal ≥ 97 %. Resultaat nu: 1471 van 1472 (99,9 %).
  - `node tests/run.mjs` (Node 18+), ook als stap in `.github/workflows/pages.yml` vóór het publiceren: faalt de test, dan wordt er niet gepubliceerd.
  - `test.html` in de app: dezelfde test met een tabel.
  - Zwaardere varianten (alleen handmatig getest): timing ±15 ms 99,5 %, ruis 0,02 99,3 %, sterke klik-lekkage 100 %, ±12 ms + ruis + lekkage 99,6 %.
- **Getest in Chromium met nep-microfoon** (wav met een aanslag elke 0,5 s, 120 BPM, niet gekalibreerd): 12 slagen, elk op een tel, allemaal onzeker (fase van het bestand ligt tussen de vakjes); werker, invullen en melding werken.

## 2f. Pijltjes boven elke maat (step 5a, op verzoek van de gebruiker)

- Boven het grid nu eerst de noten, daaronder de pijltjes (`ARW_TOP = yC − 2,55`, `ARW_BOT = yC − 0,82`; noten met koppen tot `yC − 4,08`). Templates en voorbeelden opnieuw gemaakt.
- **Data:** `song.guides = { [partId]: { [maat]: 'DUDU…' } }` (D = neer, U = op, één teken per vakje). `normalizeSong` houdt alleen geldige patronen (juiste lengte, maat bestaat); wisselen van maatsoort/resolutie wist ze. Boven maat 1 van het eerste originele part staat altijd een patroon (`defaultGuide`, neer-op) als er geen is opgeslagen (`guideAt`).
- **Geldig patroon per maat:** `guideMap(song)`: in de volgorde van het blad geldt een patroon vanaf zijn maat tot de volgende maat met pijltjes. `recognizeTake` gebruikt dat voor de richting (in plaats van `habitDir`).
- **Opmaak:** `layoutBlocks` zet `guide: true` op een grid-regel met pijltjes boven één van zijn maten; die regel krijgt `TOP_EXTRA` (7,3 mm) erbij (`gridH(blk.guide)`). De deelnaam krimpt tot L als er noten boven de eerste maat van de regel staan.
- **Bediening:** klikvlakken `hit-guide-add` (boven een maat zonder pijltjes: patroon neer-op erbij), `hit-arrow` (per vakje: omdraaien), `hit-guide` (de noten: paneel `#guide-dialog` met Down up, All down, Remove/Reset, Cancel). Alles via `update()`, dus met Undo.

## 2g. Pijltjes per vakje (step 5b, op verzoek van de gebruiker)

- Getekende noten alleen boven maat 1 van het eerste grid (`blk.firstGrid`).
- **Data:** patroon per maat mag `.` bevatten (geen pijltje): `/^[DU.]+$/`. Een maat zonder pijltjes wordt verwijderd; voor maat 1 wordt `'........'` bewaard, anders komt neer-op terug.
- **guideMap:** per vakpositie: een pijltje geldt tot er in een latere maat op dezelfde positie een ander staat; start neer-op.
- **Opmaak:** `layoutBlocks` zet `arrows` op een regel met pijltjes. Extra ruimte (`topExtra`): eerste grid `TOP_EXTRA` 7,3 mm, regel met pijltjes `ARROW_EXTRA` 2,2 mm, anders 0. Deelnaam krimpt tot L bij noten of pijltjes boven de eerste maat van de regel.
- **Bediening:** één klikvlak per vakje (`hit-arrow`, hele ruimte boven de akkoordrij). Tik: eerste vakje van een lege maat → hele maat neer-op; anders `.` → D → U → `.` (`tapArrow`). Lang indrukken of rechtsklik: `#guide-dialog` voor de hele maat. Vervangt `hit-guide-add` en `hit-guide`.

## 2h. A4 als hele app, menu's in de topbalk (step 5c en 5d, op verzoek van de gebruiker)

- **Pagina:** alleen de topbalk en het A4-blad. De topbalk blijft in beeld bij scrollen.
- **Knoppen (icoon met label):** Settings, Form (Song form met Add part), Record, Zoom en Help (uitleg over tikken en de versie) openen elk een menu; Undo en PDF werken direct.
- **Menu's:** hooguit één open; bij het openen van de app alles dicht. Sluiten met de knop, Escape of een tik ernaast. Een tik in de pop-up Add part sluit het menu niet. Een menu scrolt zelf als het te hoog is.
- **Opnemen:** het menu sluit bij Start en Calibrate en gaat na afloop weer open met het resultaat.

## 2i. Slagen en pijltjes volgen elkaar (step 5e, op verzoek van de gebruiker)

- **Rustlengte (step 6j):** `restSigns` in `model.js` berekent de tekens per maat uit de lege vakjes na een rust; niets extra opgeslagen. `restSign` tekent ze.
- **Tikvolgorde:** `fillCycle(richting)`: eerst de slag van het geldende pijltje, dan de andere, R, x, rust, leeg.
- **Automatische pijltjes:** `shownGuides(song)` berekent wat boven elke maat staat; niets extra opgeslagen. Afwijkende ↓/↑ → hele maat zoals ingevuld; de maat erna weer het geldende patroon; boven maat 1 alleen het afwijkende pijltje. Ze gelden alleen voor die maat (`guideMap` kijkt alleen naar `song.guides`).
- **Zelf een pijltje wijzigen:** `withGuides` draait slagen mee die de oude richting volgden, in alle maten waar het pijltje geldt; afwijkende slagen in andere maten blijven staan.
- **Remove all arrows** bij een maat met automatische pijltjes bewaart puntjes: die maat blijft leeg.
- **Scroll:** `keepInPlace` houdt het aangetikte vakje op zijn plek als een regel hoger of lager wordt.
- **Herkenning:** de richting komt uit de pijltjes die boven de maat staan, ook de automatische.

## 2j. Slotstrepen (step 5f, op verzoek van de gebruiker)

- `layoutBlocks` zet `end: true` op het laatste blok. `renderGrid`: laatste regel van een part zonder herhaling → `doubleBar`, bij `end` → `endBar`; bij herhaling alleen :‖. `renderName`: bij `end` een kleine eindstreep achter de naam (breedte geschat in Verdana).
- De lege template is niet gewijzigd. De voorbeeld-pdf's en -png's in de instructiemap hebben de strepen nog niet; opnieuw maken zoals in §6 (Verdana nodig).

## 2k. Volta (step 5g en 5h, op verzoek van de gebruiker)

- **Data:** `part.endings` = null of `[{ bars, on: [keren] }, …]`, 2 tot en met Repeats eindes. Einde 1 = laatste maten binnen Bars; de andere zijn extra maten erachter. Lengte altijd via `totalBars(p)`, maten per einde via `endingRanges(p)`. `cleanEndings` controleert (elke keer precies één keer, laatste keer bij het laatste einde) en valt anders terug op `defaultPasses`. Het oude formaat `end1`/`end2` (5g) wordt omgezet.
- **Wijzigen:** `changePart` schuift de inhoud mee bij een andere lengte van Bars of een einde, en bij verwijderen van een einde (`old`).
- **Opmaak (step 5i):** alle maten lopen door, ook de eindes; nieuwe regel pas als de vorige vol is. `repAfter(maat)` in `renderGrid` bepaalt waar :‖ staat; midden in een regel schuiven de maten erna 1,6 mm op. Haken zonder extra regelhoogte. Aantal ("3x") alleen zonder volta, midden boven :‖, 7 pt niet vet (step 5j).
- **Herhalingstekens (step 5i):** gridhoogte, dezelfde streepmaten als `endBar`, puntjes in het vakje van de tellenrij (vervangt de maten in §2). Dunne streep = maatstreep (1 pt), dikke streep 1,0 mm (step 5k; `END` in `render.js`).
- **Spelen:** `playOrder` kiest per keer het einde. Losse herhalingen direct na elkaar tellen samen (behalve verses); hun laatste keer krijgt het laatste einde.
- **Bediening:** menu Form, regels onder het part (`drawEndings`).

## 2l. Sprong, maatherhaling en opmaat (step 6, op verzoek van de gebruiker)

- **Opmaat:** `song.pickup` (vakjes). Inhoud als één hele maat onder het id `PICKUP` in cells/chords/marks/guides; alleen de laatste vakjes doen mee. `gridParts(song)` geeft opmaat + originele parts. In `playOrder` is het een hele maat vooraan (`partIndex: -1`), dus het voortellen loopt vanzelf door; de herkenning telt alleen de eigen vakjes.
- **Maatherhaling:** `song.same = { [partId]: { [maat]: true } }`. `normalizeSong` kopieert de slagen van de maat ervoor. `sameSource` geeft de maat die herhaald wordt (herkenning). `canBeSame`: niet in de eerste maat van een part of einde. Bediening in het paneel van een hele maat (`#guide-dialog`).
- **Sprong:** `song.jump = { type, al, back, exit, bar, coda, rep }`. `cleanJump` houdt de keuzes geldig, `jumpChoices` vult de keuzelijsten, `jumpAfter` geeft het part vóór de sprong. `playOrder` = tot de sprong, terug (`again: true`) tot en met `exit`/`bar`, dan de coda. Verplaatsen of verwijderen vraagt om bevestiging als de sprong verandert (`jumpOk`).
- **Coda (step 6b):** `coda` + `codaBar`; midden in een part splitst `layoutBlocks` daar het blok. Past de hele coda achter de vorige regel, dan hangt hij als `join` aan dat blok (`renderGrid` tekent beide met `gridBody`). Coda en `exit` mogen ook een naamregel zijn.
- **Tekenen:** `segnoSign`, `codaSign` en `samePercent` zijn eigen vormen, geen lettertype.
- **Niet gebouwd:** twee-maten-herhaling, tweede coda of segno, laatste maat inkorten bij een opmaat.

## 2m. Akkoordenlijst met grepen (step 6d, op verzoek van de gebruiker)

- **Lijst:** `usedChords(song)` volgt `playOrder`. `gripList` in `render.js`, deel van de kop; de kop wordt hoger (`headHeight`, ook voor de paginering). Linksboven, acht onder elkaar, dan volgende kolom (step 6f); kolom 3 en 4 beginnen onder titel en artiest. Titel en artiest staan gecentreerd op de pagina en schuiven op of krimpen als er geen plaats is. Akkoordnaam op één regel zonder verhoogde cijfers (`lineRuns`, step 6e); in de vakjes van het grid blijft de toevoeging klein en hoog, vanwege de ruimte.
- **Grepen:** `js/fingering.js`. Eerst een tabel met gangbare grepen, dan verschuifbare barrégrepen, dan zoeken (hooguit vier vingers binnen vier frets). `tests/grips.mjs` rekent ze allemaal na op de juiste noten en draait mee bij het publiceren. Onbekende soort: geen voorstel, nooit gokken.
- **Eigen keuze:** `song.grips = { [akkoord]: 'x 3 2 0 1 0' }`, alleen als die afwijkt van de standaard.

## 3. Bestanden (aangemaakt in stap 1; in stap 2 gewijzigd: `render.js`, `model.js`, `app.css`, `index.html`, INSTRUCTIES.md, README, PLAN)

| Bestand | Inhoud |
| --- | --- |
| `index.html` | App: Settings, Song form, pop-up Add part, zoom, blad (`#sheet`). Versielabel in het menu Help (nu `step 6j`). |
| `template.html` | Printbare lege template of voorbeeld (zie §2). |
| `css/app.css` | Opmaak app, smalle schermen, print-CSS (`@page`), template-pagina (`body.tpl`). |
| `js/app.js` | UI-logica: Settings, Song form, Add part, opslag, zoom, tekenen van het blad. |
| `js/model.js` | Datamodel en pure functies (ook bruikbaar in Node). `normalizeSong`, `cellsPerBar`, `countLabels`, `beamGroupSize`, `habitDir`, `partLabel`, `canMove`/`orderValid`, `barsPerRow`, `layoutBlocks` (blokken voor het blad), `paginate` (blokken over pagina's), `playOrder` (speelvolgorde voor de opname), `PART_NAMES`, `CUSTOM_NAME_MAX = 20`. |
| `js/render.js` | Tekent het blad als SVG in mm: `renderSheet(song, {blankHead})` (met pagina's), `renderTemplate(ts, res)`, `fillCellSvg`, `blockHeight`, `pagesOf`. Constanten bovenaan: `PAGE_W = 197`, `PAGE_H = 280`, `L = 12`, `S = 5.57`, `GAP = 5.0`, `TOP_EXTRA = 7.3`, `REP`. |
| `js/glyphs.js` | Contouren van de maatsoortcijfers 2, 3, 4, 6 en 8. |
| `js/verdana.js` | Breedtetabel Verdana (tekens 32–255) en `verdanaWidth(text, sizeMm)`. |
| `js/audio.js` | Metronoom, opname (`runTake`) en kalibratie (`measureLatency`). |
| `js/recognize.js` | Slagherkenning (stap 5): `spectralFlux`, `pickOnsets`, `quantize`, `recognizeTake`. |
| `js/recognize-worker.js` | Web Worker die `recognizeTake` buiten de hoofdthread draait. |
| `js/synth.js` | Testopnames met gegenereerd geluid, `PATTERNS`, `testCases`, `score`. |
| `tests/run.mjs` | Automatische test van de herkenning (Node, ook in GitHub Actions). |
| `test.html` | Dezelfde test in de browser. |
| `js/recorder-worklet.js` | AudioWorklet die de microfoon in blokken met framenummer doorgeeft. |
| `js/chordfont.js` | Breedtetabel Roboto Condensed Bold (tekens 32–126), maten van ♯/♭ uit Noto Music, `rcWidth(text)`. |
| `fonts/` | Roboto Condensed Bold en Noto Music (woff2, SIL OFL) voor de akkoorden. |
| `.github/workflows/pages.yml` | Publicatie naar GitHub Pages. |
| `README.md` | Gebruik, publiceren en bijwerken (Nederlands). |
| `Instructies-slagpatroon-songvorm/INSTRUCTIES.md` | Opmaakregels (leidend), bijgewerkt in stap 1. |
| `Instructies-slagpatroon-songvorm/*.pdf, *.png` | Lege templates (4/4 8e en 16e) en voorbeeld (8e en 16e), gemaakt met `template.html`. |
| `Instructies-slagpatroon-songvorm/gen.js` | Oude generator; alleen ter referentie. |
| `PLAN.md` | Dit document. |

### Datamodel (`localStorage` `slagpatroon.song.v1`)

```js
{
  title, artist, ts: '4/4'|'3/4'|'6/8', res: 8|16, bpm, feel: ''|'straight'|'shuffle', capo,
  parts: [{ id, name, bars, times, repeatOf: null | idVanOrigineel }],
  cells:  { [partId]: [{ d: null|'down'|'up'|'mute', a: bool /*accent*/, u: bool /*onzeker*/ }, …] }, // per vakje
  chords: { [partId]: ['', 'Am', …] } // per vakje
}
```

- Cellen en akkoorden bestaan alleen voor originele parts. Een "Repeat of" gebruikt die van zijn origineel.
- `normalizeSong` herstelt lengtes en vult naam en maten van herhalingen in vanuit het origineel.

## 4. Testen en controleren (hoe het in stap 1 ging)

1. Start een lokale server in de repo-map:

   ```bash
   python3 -m http.server 8123
   ```

2. Gebruik Playwright (voorgeïnstalleerd; `require('playwright')` met `NODE_PATH=$(npm root -g)`):
   - zet een testnummer in `localStorage`;
   - maak `page.pdf({ preferCSSPageSize: true })`;
   - maak screenshots op 390 px breed (iPhone) en op een computerbreedte.
3. Zet de pdf om naar png met `pdftoppm` en bekijk die.
4. Controleer op 390 px dat `scrollWidth` gelijk is aan `clientWidth` (niets afgekapt).
5. Templates en voorbeelden opnieuw maken: render `template.html` met Playwright naar pdf en daarna met `pdftoppm -r 150` naar png. Installeer eerst Verdana lokaal, anders komt er een andere letter in de bestanden:
   - haal `verdan32.exe` op van sourceforge corefonts;
   - pak die uit met `cabextract`;
   - zet de bestanden in `~/.fonts` en voer `fc-cache` uit.
6. Na een push naar `main`: controleer dat de Pages-run gelukt is.

   ```bash
   gh api "repos/76h5458v29-droid/Slagpatroon/actions/runs?per_page=1"
   ```

   De site zelf is vanuit de sandbox niet bereikbaar (proxy).

## 5. Resterende stappen

Werk per stap. Na elke stap: README en versielabel bijwerken, pushen naar de branch en `main`, en de gebruiker laten testen. Wacht op akkoord voor de volgende stap.

### Stap 2 – Paginering (gebouwd, wacht op akkoord)

Zie §2a. Na akkoord van de gebruiker: stap 3.

### Stap 3 – Corrigeren, akkoorden, ongedaan maken, pdf (gebouwd, wacht op akkoord)

Zie §2c.

### Stap 4 – Metronoom en opnemen (af, goedgekeurd; zie §2d)

- Gebruik `getUserMedia` met `echoCancellation`, `noiseSuppression` en `autoGainControl` op false. Opname via AudioWorklet in dezelfde AudioContext als de klik, voor sample-nauwkeurige timing.
- **Na Start:** 1 maat voortellen met een klik, daarna meeklikken op het tempo.
- **Tijdens het spelen:** toon het lopende part, de maat en de tel. Gebruik `playOrder()` uit `model.js`; die houdt rekening met Repeats en Repeat of.
- **Advies in de app:** gebruik een (bekabelde) koptelefoon, zodat de klik niet in de opname komt. Filter de klik ook zo goed mogelijk weg (bekende kliktijden, kort en hoog toonhoogtebereik).
- **Kalibratie van de vertraging** van koptelefoon en microfoon: 2 maten op de klik aanslaan. Bluetooth vertraagt 150–250 ms.
- Audio wordt nergens opgeslagen of verstuurd; na de analyse wordt die weggegooid.

### Stap 5 – Slagen herkennen en automatische tests (gebouwd, wacht op akkoord; zie §2e)

- **Onset detection:** spectral flux (STFT, stapgrootte ca. 2,7 ms) met een adaptieve drempel en piekdetectie. Zet elke aanslag op het dichtstbijzijnde vakje (8e of 16e). Ligt een aanslag ver tussen twee vakjes, dan is het vakje onzeker (`u: true`).
- **Testopnames met gegenereerd geluid:** bekende patronen op een vast tempo (gitaarslag uit 6 snaren, gedempte slagen, accenten, ruis, wat klik-lekkage).
  - Patronen: 4/4 8e en 16e, 3/4 en 6/8, op 80, 100 en 140 BPM.
  - Laat de app ze herkennen en toon de score per categorie ("x van y vakjes goed").
- Maak een Node-testscript en een testpagina in de app. Draai de tests ook in GitHub Actions vóór het publiceren.
- Houd de herkenning in pure functies, zodat dezelfde code in de browser en in Node draait.

### Stap 6 – Accent en gedempte slag

- **Accent:** een slag die duidelijk harder is dan de slagen eromheen. Begin met ongeveer +4 dB ten opzichte van het gemiddelde van de buren en stel dat af met de tests.
- **Gedempt (x):** een korte, percussieve aanslag met weinig toon en snelle uitsterving. Kenmerken: verhouding tussen de energie na ca. 40 ms en de aanzet, en hoe ruisachtig het spectrum is.
- Breid de tests uit.

### Stap 7 – Richting (experimenteel) en herhalingen samenvoegen

- **Richting uit het geluid:** bij een neerslag klinken de lage snaren net eerder dan de hoge, bij een opslag andersom. Vergelijk het inzetmoment in een lage band (80–300 Hz) met dat in een hoge band (1,5–5 kHz).
- **Bij twijfel:** gebruik de gewoonte (`habitDir`: om en om per vakje, neer op het eerste vakje van de maat, zoals de pijltjes in de template) en markeer het vakje als onzeker.
- **Herhalingen samenvoegen:** de gebruiker speelt alle herhalingen. Per vakje telt de meerderheid over de herhalingen (Repeats en Repeat of); vakjes die per herhaling verschillen worden onzeker.

### Stap 8 – Afronding

- Maak de README af: hoe je de app gebruikt en hoe je hem bijwerkt.
- Verwerk de laatste feedback van de gebruiker.
- Ruim op en controleer op iPhone (Safari) en Chrome.

## 6. Als de opmaak verandert

1. Pas `js/render.js` (en zo nodig `js/model.js`) aan.
2. Werk `Instructies-slagpatroon-songvorm/INSTRUCTIES.md` bij.
3. Maak de templates en voorbeelden opnieuw met `template.html` (zie §4, met Verdana geïnstalleerd).
4. Pas de kopregel of het lijntje in `gen.js` mee aan, alleen ter referentie.
5. Test op 390 px en op A4. Werk de README en het versielabel in `index.html` bij.
6. Nieuwe JS-bestanden of imports altijd met `?v=dev` (cache-versie, zie §2c).
