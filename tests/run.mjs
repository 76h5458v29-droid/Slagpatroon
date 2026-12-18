// Automatische test van de slagherkenning (stap 5): gegenereerde opnames met bekende
// patronen, herkend met dezelfde code als de app. Faalt (exit 1) als een geval onder
// MIN_CASE of het totaal onder MIN_TOTAL komt. Draait ook in GitHub Actions vóór het
// publiceren.  Gebruik: node tests/run.mjs
import { makeTake, score, testCases } from '../js/synth.js';
import { recognizeTake } from '../js/recognize.js';

const MIN_CASE = 0.95, MIN_TOTAL = 0.97;
let ok = 0, total = 0, failed = 0;
const rows = [];
for (const c of testCases()) {
  const { take, song, truth } = makeTake(c);
  const t0 = Date.now();
  const res = recognizeTake(take, song);
  const s = score(res, truth);
  ok += s.ok; total += s.total;
  const frac = s.ok / s.total;
  if (frac < MIN_CASE) failed++;
  rows.push(`${frac < MIN_CASE ? 'FAIL' : ' ok '}  ${c.name.padEnd(26)} ${String(s.ok).padStart(3)} of ${String(s.total).padStart(3)} cells correct  (missed ${s.missed}, extra ${s.extra}, uncertain ${res.uncertain})  ${Date.now() - t0} ms`);
}
console.log(rows.join('\n'));
console.log(`\nTotal: ${ok} of ${total} cells correct (${(100 * ok / total).toFixed(1)} %)`);
if (failed || ok / total < MIN_TOTAL) { console.log('Recognition test FAILED'); process.exit(1); }
console.log('Recognition test passed');
