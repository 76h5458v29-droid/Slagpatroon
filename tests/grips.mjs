// Rekent alle voorgestelde grepen na: alleen tonen uit het akkoord, geen ontbrekende
// tonen (de kwint mag weg vanaf vier tonen) en de juiste bastoon.
import { COMMON, suggestGrips, checkGrip, parseGrip, gripText } from '../js/fingering.js';
import { CHORD_TYPES } from '../js/model.js';
let bad = 0, n = 0, none = [];
const test = (name, g) => { n++; const r = checkGrip(name, g); if (!r || !r.ok) { bad++; console.log('FOUT', name, gripText(g), JSON.stringify(r)); } };
for (const [name, t] of Object.entries(COMMON)) test(name, parseGrip(t));
const roots = ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B'];
const types = [...CHORD_TYPES, '5', '6', 'm6', '9', 'm9', 'maj9', '7sus4', 'm7♭5', 'dim7'];
for (const r of roots) for (const t of types) {
  const list = suggestGrips(r + t);
  if (!list.length) none.push(r + t);
  list.forEach(g => test(r + t, g));
}
for (const r of ['C', 'D', 'E', 'F', 'G', 'A', 'B']) for (const t of ['', 'm']) for (const b of roots) {
  const list = suggestGrips(`${r}${t}/${b}`); if (!list.length) none.push(`${r}${t}/${b}`); list.forEach(g => test(`${r}${t}/${b}`, g));
}
console.log(`Grepen: ${n} nagerekend, ${bad} fout. Zonder voorstel: ${none.length}${none.length ? ` (${none.slice(0, 12).join(', ')})` : ''}`);
if (suggestGrips('Cxyz').length) { bad++; console.log('FOUT: onbekende soort krijgt een voorstel'); }
if (bad) process.exit(1);
