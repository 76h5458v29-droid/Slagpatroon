# Instructies: slagpatroon-songvorm (versie 17 dec 2026)

Deze versie vervangt alle eerdere instructies over de songvorm (de oude liggende "Songvorm" met 4 grids en de staande versie met puntjesregels boven elk grid). Bekijk eerst de voorbeelden in deze map; die zijn leidend als tekst en beeld ooit verschillen.

## Voorbeelden in deze map

| Bestand | Wat het laat zien |
| --- | --- |
| `Slagpatroon-4-4-8e-voorbeeld.png` / `.pdf` | Ingevuld nummer, 8e noten |
| `Slagpatroon-4-4-16e-voorbeeld.png` / `.pdf` | Zelfde nummer, 16e noten |
| `Slagpatroon-4-4-8e.png` / `.pdf` | Lege template om te printen, 8e |
| `Slagpatroon-4-4-16e.pdf` | Lege template, 16e |
| `gen.js` | Generator (node + docx) waarmee de bestanden gemaakt zijn; referentie voor alle maten |

Online: https://claude.ai/artifact/GfvFNe7vRn1gBZAYEzvAZZ (pagina Slagpatroon-templates, alle maatsoorten).

## Naamgeving

- Lege template: `Slagpatroon 4-4 8e`, `Slagpatroon 4-4 16e` (idem `3-4` en `6-8`).
- Het woord "Songvorm" wordt voor deze opmaak niet meer gebruikt.

## Pagina

- A4 staand. Lettertype Tahoma.
- Marges: boven 1 cm, onder 0,7 cm, links en rechts ca. 0,65 cm.
- Kop, twee regels:
  - links een puntjesregel voor de titel (ingevuld: titel vet); rechts **BPM:** met puntjes;
  - links **Feel:** ☐ recht ☐ shuffle / swing; rechts **Capo:** met puntjes.
  - De labels BPM en Capo staan onder elkaar uitgelijnd, de puntjes ook.

## Vakjes

- 8e: vierkant, 0,56 × 0,56 cm.
- 16e: 0,28 cm breed × 0,56 cm hoog.
- 4/4 met 4 maten vult precies de breedte. 3/4 en 6/8 gebruiken dezelfde vakjes en staan links uitgelijnd.
- Lijnen ¼ pt; de lijn vóór elke tel 1 is 1 pt (maatstreep).
- Vakjes op de tel zijn lichtgrijs (#E6E6E6) en het telcijfer is vet.

## Opbouw van één grid

Van boven naar beneden, direct op elkaar aansluitend (geen ruimte ertussen):

1. Akkoordrij (lege vakjes; akkoordnaam 10 pt vet in het vakje van de tel waarop het akkoord begint).
2. Tellenrij.
   - 4/4 8e: `1 & 2 & 3 & 4 &`; 16e: `1 e & e 2 e & e …`
   - 3/4: hetzelfde, tot en met 3.
   - 6/8 8e: `1 & a 2 & a`; 16e: `1 e & e a e 2 e & e a e`.
3. Lege rij (om in te vullen).

Er staat géén puntjesregel meer boven een grid.

### Links en rechts van het grid

- **Deelnaam:** links naast de akkoordrij, 8 pt, op een lijntje. Dat lijntje loopt op de hoogte van de grens tussen akkoordrij en tellenrij. Linkerkolom ca. 1,2 cm breed.
- **Maatsoort** (bijv. 4/4, groot en vet): alleen bij het eerste grid, links naast tellenrij en lege rij.
- **Herhalingstekens**, alleen bij een deel dat herhaald wordt:
  - ‖: links naast tellenrij en lege rij;
  - :‖ rechts daarvan;
  - het aantal (bijv. `2 x`) rechts naast de akkoordrij.
- Grids die niet herhaald worden: geen herhalingstekens en geen `x`.

## Pijltjes en getekende noten

- Alleen boven de allereerste maat van de pagina, dus de eerste maat van het eerste grid.
- Ze staan boven de akkoordrij: eerst de pijltjes, daaronder de noten.
- Pijltjes ↓↑ om en om, één per vakje. De stok van elke noot staat recht onder het pijltje.
- Balken:
  - 4/4: 8e per 2 tellen, 16e per tel;
  - 3/4: 8e en 16e per tel;
  - 6/8: 8e per 3, 16e per 6.
- Verandert het slagpatroon verderop in het nummer, dan komen pijltjes en noten op die plek boven die maat. Anders niet herhalen.

## Lege template (om te printen)

- 8 grids van 4 maten.
- Deelnamen voorgedrukt: Intro, Verse, Chorus, Bridge. Grid 5 tot en met 8 krijgen een leeg lijntje om de naam in te vullen.
- Grid 2 tot en met 8 hebben ‖: en :‖ met `... x` om in te vullen; grid 1 heeft de maatsoort en geen herhalingstekens.
- Ruimte tussen de grids: ca. 0,35 cm.

## Ingevuld nummer (de app, of Claude zet een foto om)

Zie `Slagpatroon-4-4-8e-voorbeeld`.

- Delen staan in de volgorde van het nummer.
- Een deel dat voor het eerst voorkomt krijgt een grid. Het grid heeft zoveel maten als het deel lang is (bijv. intro 2 maten) en staat links uitgelijnd.
- Een deel dat al eerder voorkwam en hetzelfde is (bijv. de tweede Verse of Chorus) krijgt geen grid. Alleen de naam staat op een lijntje, met dezelfde tussenruimte als de grids, zodat het geheel even rustig oogt.
- Komt een deel twee keer achter elkaar, dan staat de naam twee keer onder elkaar.
- Herhalingstekens en het aantal alleen bij een deel dat herhaald wordt (in het voorbeeld alleen de Verse, `2 x`).
- Geen lege grids aan het eind.

Volgorde in het voorbeeld:

1. **Intro:** grid van 2 maten, met maatsoort, pijltjes en noten boven maat 1.
2. **Verse:** grid van 4 maten met ‖: :‖ en `2 x`.
3. **Chorus:** grid van 4 maten.
4. **Verse:** alleen de naam.
5. **Chorus:** alleen de naam.
6. **Bridge:** grid van 4 maten.
7. **Chorus:** alleen de naam.
8. **Chorus:** alleen de naam.

## Bewust niet

Legenda of uitlegregel op de pagina, maatnummers, volta's, voettekst, 2/4 of 12/8.
