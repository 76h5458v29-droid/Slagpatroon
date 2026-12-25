// Datamodel en muzikale regels. Pure functies, ook bruikbaar in Node (tests).

export const TIME_SIGS = ['4/4', '3/4', '6/8'];
export const RESOLUTIONS = [8, 16];

// Aantal vakjes per maat.
export function cellsPerBar(ts, res) {
  if (ts === '4/4') return res === 8 ? 8 : 16;
  return res === 8 ? 6 : 12; // 3/4 en 6/8
}

// Tellen per maat, één label per vakje.
export function countLabels(ts, res) {
  if (ts === '4/4') return res === 8
    ? ['1', '&', '2', '&', '3', '&', '4', '&']
    : ['1', 'e', '&', 'e', '2', 'e', '&', 'e', '3', 'e', '&', 'e', '4', 'e', '&', 'e'];
  if (ts === '3/4') return res === 8
    ? ['1', '&', '2', '&', '3', '&']
    : ['1', 'e', '&', 'e', '2', 'e', '&', 'e', '3', 'e', '&', 'e'];
  // 6/8
  return res === 8
    ? ['1', '&', 'a', '2', '&', 'a']
    : ['1', 'e', '&', 'e', 'a', 'e', '2', 'e', '&', 'e', 'a', 'e'];
}

// Valt dit vakje op een tel (label is een cijfer)?
export function isBeatLabel(label) { return /^\d$/.test(label); }

// Gewoonte-richting: om en om per vakje, neer op het eerste vakje van de maat
// (zoals de pijltjes in de template).
export function habitDir(indexInBar) {
  return indexInBar % 2 === 0 ? 'down' : 'up';
}

// Pijltjes boven het grid (richting per vakje): 'D' neer, 'U' op, '.' geen pijltje.
// Boven de allereerste maat staan standaard noten en neer-op-pijltjes. Elders zet de
// gebruiker per vakje een pijltje (of een hele maat neer-op). Een pijltje geldt voor
// dat vakje van de maat tot er op die plek in een latere maat een ander pijltje staat.
// Volta: part.endings = null of [{ bars, on: [keren] }, ...] (2 of meer eindes).
// Het 1e einde zijn de laatste maten van Bars; de andere komen er als extra maten achter
// (opslag per part: eerst Bars maten, dan einde 2, einde 3, ...). Elke keer spelen hoort bij
// precies één einde; de laatste keer altijd bij het laatste einde.
export const totalBars = p => p.bars + (p.endings || []).slice(1).reduce((n, e) => n + e.bars, 0);
export const canHaveEndings = p => !p.repeatOf && p.bars >= 2 && p.times >= 2;
// Standaardverdeling: elk einde één keer, wat over is gaat naar het 1e einde.
export function defaultPasses(count, times) {
  const first = times - count + 1;
  return Array.from({ length: count }, (_, k) => (k ? [first + k] : Array.from({ length: first }, (_, j) => j + 1)));
}
function cleanEndings(p) {
  let list = p.endings;
  if (!list && p.end1 && p.end2) list = [{ bars: p.end1 }, { bars: p.end2 }];   // formaat van step 5g
  if (!Array.isArray(list) || !canHaveEndings(p)) return null;
  list = list.slice(0, p.times);
  if (list.length < 2) return null;
  const all = list.flatMap(e => e.on || []);
  const ok = all.length === p.times && new Set(all).size === p.times && all.every(q => q >= 1 && q <= p.times) &&
    list.every(e => e.on && e.on.length) && list[list.length - 1].on.includes(p.times);
  const std = defaultPasses(list.length, p.times);
  return list.map((e, k) => ({
    bars: clampInt(e.bars, 1, k ? 16 : p.bars - 1, 1),
    on: ok ? [...e.on].sort((a, b) => a - b) : std[k],
  }));
}
// Opschrift van een haak: '1.', '1. 2.', '1.–3.', '1. 3.'
export function endingLabel(on) {
  const out = [];
  for (let i = 0; i < on.length;) {
    let j = i;
    while (on[j + 1] === on[j] + 1) j++;
    if (j - i >= 2) out.push(`${on[i]}.–${on[j]}.`); else for (let k = i; k <= j; k++) out.push(`${on[k]}.`);
    i = j + 1;
  }
  return out.join(' ');
}
// Maten [from, to) per einde. rep: na dit einde staat :‖ (er volgt nog een keer).
export function endingRanges(p) {
  let at = p.bars;
  return (p.endings || []).map((e, k) => {
    const from = k ? at : p.bars - e.bars, to = from + e.bars;
    if (k) at = to;
    return { from, to, label: endingLabel(e.on), rep: e.on.some(q => q < p.times) };
  });
}
// Een part wijzigen. Bij een volta schuift de inhoud van de eindes mee als Bars of de
// lengte van een einde verandert, of als er een einde tussenuit gaat (endings[k].old =
// het oude nummer van dat einde).
export function changePart(song, i, changes) {
  const p = song.parts[i];
  const parts = song.parts.map((q, j) => (j === i ? { ...q, ...changes } : q));
  if (!p.endings || !('bars' in changes || 'endings' in changes)) return { parts };
  const cpb = cellsPerBar(song.ts, Number(song.res));
  const old = endingRanges(p), e = p.endings[0].bars;
  const to = clampInt('bars' in changes ? changes.bars : p.bars, 1, 64, p.bars), e1 = Math.min(e, Math.max(1, to - 1));
  const src = [];                                        // nieuwe maat -> oude maat (-1 = leeg)
  if (to === p.bars) for (let b = 0; b < to; b++) src.push(b);
  else {
    for (let b = 0; b < to - e1; b++) src.push(b < p.bars - e ? b : -1);
    for (let b = 0; b < e1; b++) src.push(p.bars - e1 + b);
  }
  const ends = 'endings' in changes ? changes.endings || [] : p.endings;
  ends.slice(1).forEach((x, k) => {
    const o = old[x.old ?? k + 1];
    for (let b = 0; b < x.bars; b++) src.push(o && b < o.to - o.from ? o.from + b : -1);
  });
  const move = (arr, empty) => src.flatMap(b => Array.from({ length: cpb }, (_, j) => (b < 0 ? empty() : arr[b * cpb + j])));
  const at = b => src.indexOf(b);
  const g = {};
  for (const [b, pat] of Object.entries((song.guides || {})[p.id] || {})) if (at(Number(b)) >= 0) g[at(Number(b))] = pat;
  return {
    parts,
    cells: { ...song.cells, [p.id]: move(song.cells[p.id], emptyCell) },
    chords: { ...song.chords, [p.id]: move(song.chords[p.id], () => '') },
    marks: { ...song.marks, [p.id]: ((song.marks || {})[p.id] || []).filter(m => at(Math.floor(m.i / cpb)) >= 0)
      .map(m => ({ ...m, i: at(Math.floor(m.i / cpb)) * cpb + (m.i % cpb) })) },
    guides: { ...song.guides, [p.id]: g },
  };
}
export const defaultGuide = cpb => Array.from({ length: cpb }, (_, i) => (i % 2 ? 'U' : 'D')).join('');
export const allDownGuide = cpb => 'D'.repeat(cpb);
export const hasArrows = pat => Boolean(pat && /[DU]/.test(pat));
// Eerste originele part (met grid): daar staan de noten boven maat 1.
export const firstGridPart = song => song.parts.find(p => !p.repeatOf) || null;
export function isFirstBar(song, partId, bar) {
  const first = firstGridPart(song);
  return Boolean(first && first.id === partId && bar === 0);
}
// Pijltjes boven deze maat (string per vakje), of null.
export function guideAt(song, partId, bar) {
  const g = (song.guides || {})[partId];
  if (g && g[bar]) return g[bar];
  return isFirstBar(song, partId, bar) ? defaultGuide(cellsPerBar(song.ts, Number(song.res))) : null;
}
// Geldende richting per vakje van elke maat van elk origineel part (in de volgorde
// van het blad): { [partId]: ['DUDU…' per maat] }. Begint als neer-op.
export function guideMap(song) {
  const cpb = cellsPerBar(song.ts, Number(song.res));
  const cur = defaultGuide(cpb).split('');
  const out = {};
  for (const p of song.parts) {
    if (p.repeatOf) continue;
    out[p.id] = [];
    for (let b = 0; b < totalBars(p); b++) {
      const g = guideAt(song, p.id, b);
      if (g) for (let j = 0; j < cpb; j++) if (g[j] === 'D' || g[j] === 'U') cur[j] = g[j];
      out[p.id].push(cur.join(''));
    }
  }
  return out;
}

// Richting van een ingevulde slag als pijltje, of null (leeg, x, R, rust).
const strokeArrow = c => (c && c.d === 'down' ? 'D' : c && c.d === 'up' ? 'U' : null);
// Pijltjes die boven elke maat staan: { [partId]: [string | null per maat] }.
// Eigen pijltjes (song.guides), plus automatisch: wijkt een ingevulde ↓/↑ af van de
// geldende richting, dan staat de hele maat erboven zoals ingevuld, en de maat erna krijgt
// weer het geldende patroon. Boven maat 1 verandert alleen het afwijkende pijltje.
// Wordt berekend, niet bewaard. Een maat met alleen puntjes in guides blijft zonder pijltjes.
const shownCache = new WeakMap();   // song-objecten worden nooit gewijzigd, alleen vervangen
export function shownGuides(song) {
  if (shownCache.has(song)) return shownCache.get(song);
  const cpb = cellsPerBar(song.ts, Number(song.res));
  const base = guideMap(song), out = {};
  let prevDev = false;
  for (const p of song.parts) {
    if (p.repeatOf) continue;
    const cells = (song.cells || {})[p.id] || [];
    out[p.id] = base[p.id].map((dirs, b) => {
      const own = guideAt(song, p.id, b);
      if (own && !hasArrows(own)) { prevDev = false; return null; }
      const played = dirs.split('').map((d, j) => strokeArrow(cells[b * cpb + j]) || d);
      const dev = played.some((d, j) => d !== dirs[j]);
      const full = !isFirstBar(song, p.id, b) && (dev || prevDev);
      prevDev = dev;
      if (full) return played.join('');
      return own ? played.map((d, j) => (d !== dirs[j] ? d : own[j])).join('') : null;
    });
  }
  shownCache.set(song, out);
  return out;
}
export const shownGuideAt = (song, partId, bar) => (shownGuides(song)[partId] || [])[bar] || null;

// Nieuwe pijltjes invoeren; ingevulde slagen draaien mee. Een ↓/↑ die de oude richting
// volgde, volgt de nieuwe, in alle maten waar die geldt; een afwijkende slag blijft staan.
// force = { pid, bar, pat }: in die maat krijgen slagen onder een D/U altijd die richting.
export function withGuides(song, guides, force = null) {
  const cpb = cellsPerBar(song.ts, Number(song.res));
  const before = guideMap(song), after = guideMap({ ...song, guides });
  const cells = {};
  for (const [pid, arr] of Object.entries(song.cells)) {
    cells[pid] = arr.map((c, i) => {
      const cur = strokeArrow(c);
      if (!cur || !before[pid]) return c;
      const b = Math.floor(i / cpb), j = i % cpb;
      let to = cur === before[pid][b][j] ? after[pid][b][j] : cur;
      if (force && force.pid === pid && force.bar === b && /[DU]/.test(force.pat[j])) to = force.pat[j];
      return to === cur ? c : { ...c, d: to === 'U' ? 'up' : 'down' };
    });
  }
  return { guides, cells };
}

// Aantal vakjes per balk in de ritmenotatie.
export function beamGroupSize(ts, res) {
  if (ts === '4/4') return 4;            // 8e: per 2 tellen, 16e: per tel
  if (ts === '3/4') return res === 8 ? 2 : 4; // per tel
  return res === 8 ? 3 : 6;               // 6/8
}

// Maten per grid-regel. 16e-vakjes zijn even groot als 8e-vakjes, dus een maat in 16e
// is twee keer zo breed: 4 maten per regel bij 8e, 2 bij 16e.
export const barsPerRow = res => (Number(res) === 16 ? 2 : 4);

// Duur van één vakje in seconden.
export function cellDuration(ts, res, bpm) {
  // 4/4 en 3/4: tel = kwartnoot. 6/8: tempo geldt per achtste noot.
  const beat = 60 / bpm;
  if (ts === '6/8') return res === 8 ? beat : beat / 2;
  return res === 8 ? beat / 2 : beat / 4;
}

let idCounter = 0;
export function newId() {
  idCounter += 1;
  return 'p' + Date.now().toString(36) + idCounter.toString(36);
}

// Vakje in de onderste rij.
// d: hoofdteken: null (leeg) | 'down' | 'up' | 'mute' (x) | 'root' (R, alleen grondtoon/
//    basnoot) | 'rest' (rustteken, bewust stil)
// a: accent (>), s: staccato/choke (·), f: fermate, u: onzeker
export const FILL_CYCLE = [null, 'down', 'up', 'mute', 'root', 'rest'];
// Tikvolgorde: de slag van het pijltje erboven komt eerst.
export const fillCycle = arrow => (arrow === 'U' ? [null, 'up', 'down', ...FILL_CYCLE.slice(3)] : FILL_CYCLE);
export const isStroke = d => d === 'down' || d === 'up' || d === 'mute' || d === 'root';
export function emptyCell() { return { d: null, a: false, s: false, f: false, u: false }; }

// Aanwijzingen op de regel onder het grid, per part: [{ i, t, n }]
// i: vakje waar hij begint (index in het part), n: lengte in vakjes (1 bij een punt).
export const ANN_SPAN = ['pm', 'ring', 'cresc', 'dim', 'rit'];          // met lengte
export const ANN_TYPES = ['pm', 'ring', 'cresc', 'dim', 'p', 'mp', 'mf', 'f', 'rit', 'atempo'];
export const ANN_LABEL = { pm: 'PM', ring: 'let ring', cresc: 'cresc. <', dim: 'dim. >', p: 'p', mp: 'mp', mf: 'mf', f: 'f', rit: 'rit.', atempo: 'a tempo' };

// Een aanwijzing uit het ene einde loopt niet door in het volgende.
export function markLimit(p, cpb, i) {
  const r = endingRanges(p).find(x => i < x.to * cpb);
  return (r ? r.to : totalBars(p)) * cpb;
}

export function defaultSong() {
  return normalizeSong({
    title: '',
    artist: '',
    feel: '',
    capo: '',
    ts: '4/4',
    res: 8,
    bpm: 100,
    parts: [], // leeg: parts komen er pas bij als de gebruiker ze kiest
    cells: {},
    chords: {},
  });
}

// Zorgt dat cellen en akkoorden per deel de juiste lengte hebben.
export function normalizeSong(song) {
  const s = { ...song };
  s.ts = TIME_SIGS.includes(s.ts) ? s.ts : '4/4';
  s.res = RESOLUTIONS.includes(Number(s.res)) ? Number(s.res) : 8;
  s.bpm = clampInt(s.bpm, 30, 300, 100);
  s.title = String(s.title || '');
  s.artist = String(s.artist || '');
  if (s.feel === 'recht') s.feel = 'straight';
  s.feel = ['straight', 'shuffle'].includes(s.feel) ? s.feel : '';
  s.capo = String(s.capo || '');
  const raw = s.parts || [];
  s.parts = raw.map(p => ({
    id: p.id || newId(),
    name: String(p.name ?? '').slice(0, CUSTOM_NAME_MAX),
    bars: clampInt(p.bars, 1, 64, 4),
    times: clampInt(p.times, 1, 16, 1),
    repeatOf: p.repeatOf || null,
    endings: p.endings || null, end1: p.end1, end2: p.end2,
  }));
  // Oud formaat (vinkje 'repeat'): koppelen aan het eerdere deel met dezelfde naam.
  raw.forEach((p, i) => {
    if (!p.repeat || p.repeatOf) return;
    for (let j = 0; j < i; j++) {
      if (!raw[j].repeat && sameName(raw[j].name, p.name)) { s.parts[i].repeatOf = s.parts[j].id; break; }
    }
  });
  // 'Repeat of': naam en maten komen van het originele part.
  for (const p of s.parts) {
    p.endings = cleanEndings(p);   // bij een herhaling null: de volta staat bij het origineel
    delete p.end1; delete p.end2;
    if (!p.repeatOf) continue;
    const src = s.parts.find(q => q.id === p.repeatOf && !q.repeatOf);
    if (!src) { p.repeatOf = null; continue; }
    p.name = src.name; p.bars = src.bars;
  }
  const cpb = cellsPerBar(s.ts, s.res);
  const cells = {}; const chords = {}; const marks = {}; const guides = {};
  for (const p of s.parts) {
    if (p.repeatOf) continue;
    const n = totalBars(p) * cpb;
    // pijltjes boven een maat: { [maat]: 'DU.U…' } (D = neer, U = op, . = geen pijltje)
    const g = {};
    for (const [bar, pat] of Object.entries((s.guides || {})[p.id] || {})) {
      if (Number(bar) < totalBars(p) && typeof pat === 'string' && /^[DU.]+$/.test(pat) && pat.length === cpb) g[Number(bar)] = pat;
    }
    if (Object.keys(g).length) guides[p.id] = g;
    const oldC = (s.cells || {})[p.id] || [];
    const oldK = (s.chords || {})[p.id] || [];
    cells[p.id] = Array.from({ length: n }, (_, i) => oldC[i] ? { ...emptyCell(), ...oldC[i] } : emptyCell());
    chords[p.id] = Array.from({ length: n }, (_, i) => oldK[i] || '');
    // aanwijzingen; oude palm-mute-vlaggen (step 3c) worden PM-aanwijzingen
    let ann = ((s.marks || {})[p.id] || []).filter(a => ANN_TYPES.includes(a.t));
    for (let i = 0; i < n; i++) {
      if (!cells[p.id][i].pm || (i > 0 && cells[p.id][i - 1].pm)) continue;
      let j = i; while (j + 1 < n && cells[p.id][j + 1].pm) j++;
      ann.push({ i, t: 'pm', n: j - i + 1 });
    }
    cells[p.id].forEach(c => { delete c.pm; });
    ann = ann.filter(a => a.i >= 0 && a.i < n)
      .map(a => ({ i: a.i | 0, t: a.t, n: ANN_SPAN.includes(a.t) ? Math.max(1, Math.min(markLimit(p, cpb, a.i) - a.i, a.n | 0)) : 1 }))
      .sort((a, b) => a.i - b.i);
    // één aanwijzing per beginvakje
    marks[p.id] = ann.filter((a, k) => k === 0 || ann[k - 1].i !== a.i);
  }
  s.cells = cells; s.chords = chords; s.marks = marks; s.guides = guides;
  return s;
}

function sameName(a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); }
export const isVerse = name => sameName(String(name), 'Verse');

// Part waarvan de vakjes gebruikt worden (bij 'Repeat of': het origineel).
export function cellOwner(parts, i) {
  const p = parts[i];
  return p.repeatOf ? parts.find(q => q.id === p.repeatOf) : p;
}

// ---------- akkoorden ----------
// Opslag als tekst, bijv. 'F♯m7/A'. Grondtoon en bastoon met ♯ en ♭ (Unicode).
export const NOTE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const ACCIDENTALS = ['♯', '♭'];
export const CHORD_TYPES = ['', 'm', '7', 'maj7', 'm7', 'sus2', 'sus4', 'dim', 'aug', 'add9'];
export const CHORD_EXT_MAX = 10;

// '#' en 'b' na een toonletter worden ♯ en ♭.
const normNote = n => n.replace('#', '♯').replace(/^([A-G])b$/, '$1♭');

// 'F♯m7/A' -> { root: 'F♯', ext: 'm7', bass: 'A' }. Wat niet als akkoord te lezen is,
// komt helemaal in root (wordt dan gewoon vet getekend).
export function parseChord(str) {
  const s = String(str || '').trim();
  const m = s.match(/^([A-G][♯♭#b]?)(.*?)(?:\/([A-G][♯♭#b]?))?$/);
  if (!m) return { root: s, ext: '', bass: '' };
  return { root: normNote(m[1]), ext: m[2], bass: m[3] ? normNote(m[3]) : '' };
}
export function chordString({ root, ext = '', bass = '' }) {
  return root ? `${root}${ext}${bass ? '/' + bass : ''}` : '';
}

export const PART_NAMES = ['Intro', 'Verse', 'Pre-chorus', 'Chorus', 'Post-chorus', 'Bridge', 'Interlude', 'Solo', 'Instrumental', 'Outro'];
export const CUSTOM_NAME_MAX = 20;

// Naam zoals getoond.
// - Verse: elk verse krijgt volgnummers in de volgorde van het nummer, ook een
//   herhaling (zonder grid). Wie N keer gespeeld wordt (Repeats N), krijgt alle N
//   nummers: 'Verse 1 + 2', 'Verse 4 + 5 + 6'. Het volgende verse gaat verder.
// - Andere namen: alleen nummeren als er meer varianten (originelen met grid) met
//   dezelfde naam zijn (Chorus 1, Chorus 2). Een herhaling krijgt de naam en het
//   nummer van de variant die herhaald wordt.
const srcOf = (parts, p) => (p.repeatOf ? parts.find(q => q.id === p.repeatOf) || p : p);

// Eerste versenummer van een verse (grid of herhaling).
export function verseFirst(parts, p) {
  let n = 1;
  for (const q of parts) {
    if (q === p) break;
    if (isVerse(srcOf(parts, q).name)) n += q.times;
  }
  return n;
}

export function partLabel(parts, p) {
  const src = srcOf(parts, p);
  if (isVerse(src.name)) {
    const n = verseFirst(parts, p);
    return `${src.name} ${Array.from({ length: p.times }, (_, k) => n + k).join(' + ')}`;
  }
  return variantLabel(parts, src);
}

// Korte naam van een grid (variant), zoals in de verwijzing en de keuzelijst:
// 'Verse 1' (eerste nummer), 'Chorus 2', of 'Chorus' als er één variant is.
export function variantLabel(parts, src) {
  if (isVerse(src.name)) return `${src.name} ${verseFirst(parts, src)}`;
  const same = parts.filter(q => !q.repeatOf && sameName(q.name, src.name));
  return same.length > 1 ? `${src.name} ${same.indexOf(src) + 1}` : src.name;
}

// Verwijzing achter de naam van een verse-herhaling: '= Verse 1' (eerste nummer
// van het herhaalde grid), anders leeg.
export function repeatRef(parts, p) {
  if (!p.repeatOf) return '';
  const src = srcOf(parts, p);
  return isVerse(src.name) ? `= ${variantLabel(parts, src)}` : '';
}

// Versies die een herhaling (index i) kan herhalen: originelen met dezelfde naam erboven.
export function repeatSources(parts, i) {
  const src = srcOf(parts, parts[i]);
  return parts.slice(0, i).filter(q => !q.repeatOf && sameName(q.name, src.name));
}

// Volgorde geldig? Elke 'Repeat of' moet onder zijn origineel staan.
export function orderValid(parts) {
  return parts.every((p, i) => !p.repeatOf || parts.findIndex(q => q.id === p.repeatOf) < i);
}

// Mag part i een plaats omhoog (dir -1) of omlaag (dir 1)?
export function canMove(parts, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= parts.length) return false;
  const next = parts.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return orderValid(next);
}

function clampInt(v, min, max, def) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return def;
  return Math.min(max, Math.max(min, n));
}

// Blokken op het blad, in de volgorde van het nummer.
// grid: { type:'grid', part, label, partIndex, bars:[barInPart...], firstRow, repEnd, count, lastRow, col, firstGrid, arrows }
// repEnd: hier staat :‖; count: met '2x' erboven; lastRow: laatste regel van het part;
// col: beginkolom in maten (de andere eindes staan zo mogelijk recht onder het 1e)
// name: { type:'name', srcId, label, times, ref }  (ref: '= Verse 1' bij een verse)  ('Repeat of': alleen de naam, met "2x" bij meer keer, behalve bij een verse;
//        losse herhalingen van hetzelfde part direct na elkaar worden samengevoegd)
export function layoutBlocks(song) {
  const blocks = [];
  let firstGrid = true;
  song.parts.forEach((part, partIndex) => {
    const label = partLabel(song.parts, part);
    const ref = repeatRef(song.parts, part);
    if (part.repeatOf) {
      const prev = blocks[blocks.length - 1];
      // verses niet samenvoegen: elk verse heeft een eigen nummer
      if (prev && prev.type === 'name' && prev.srcId === part.repeatOf && !isVerse(part.name)) prev.times += part.times;
      // verse: de nummers staan al in de naam ('Verse 4 + 5'), dus geen '2x'
      else blocks.push({ type: 'name', srcId: part.repeatOf, label, times: isVerse(part.name) ? 1 : part.times, ref });
      return;
    }
    const per = barsPerRow(song.res);
    const rows = [];
    const ends = endingRanges(part);
    const add = (from, to, col, rep, count) => {
      for (let b = from; b < to; b += per) {
        const end = b + per >= to;
        rows.push({ b, to: Math.min(to, b + per), col, repEnd: end && rep, count: end && count });
      }
    };
    add(0, part.bars, 0, true, true);
    // elk volgend einde op een eigen regel
    for (const r of ends.slice(1)) add(r.from, r.to, Math.max(0, Math.min(ends[0].from % per, per - (r.to - r.from))), r.rep, false);
    for (const row of rows) {
      const { b } = row;
      const bars = [];
      for (let k = b; k < row.to; k++) bars.push(k);
      blocks.push({
        type: 'grid', part, label, partIndex, bars,
        firstRow: b === 0, repEnd: row.repEnd, count: row.count, lastRow: row === rows[rows.length - 1], col: row.col, firstGrid,
        // ruimte boven de regel voor pijltjes (de noten staan alleen bij firstGrid)
        arrows: bars.some(k => hasArrows(shownGuideAt(song, part.id, k))),
      });
      firstGrid = false;
    }
  });
  // laatste blok: daar eindigt het nummer (eindstreep)
  if (blocks.length) blocks[blocks.length - 1].end = true;
  return blocks;
}

// Paginering: verdeel blokken (hoogtes in mm) over pagina's van pageH mm.
// Een nieuwe pagina begint pas als het volgende blok niet meer past; een blok
// wordt nooit gesplitst. Resultaat: lijst van pagina's met blok-indexen.
// (De deelnaam zit in het grid-blok zelf en kan dus nooit los onderaan staan.)
export function paginate(heights, pageH) {
  const pages = [];
  let cur = [], used = 0;
  heights.forEach((h, i) => {
    if (cur.length && used + h > pageH + 1e-6) { pages.push(cur); cur = []; used = 0; }
    cur.push(i);
    used += h;
  });
  if (cur.length) pages.push(cur);
  return pages;
}

// Volgorde waarin gespeeld wordt (met herhalingen), voor de opname.
// Resultaat: [{ partIndex, ownerId, pass, barInPart }]
export function playOrder(song) {
  const out = [];
  song.parts.forEach((part, partIndex) => {
    const ownerId = cellOwner(song.parts, partIndex).id;
    const own = song.parts.find(p => p.id === ownerId);
    // Volta: elke keer het einde dat bij die keer hoort. Losse herhalingen direct na elkaar
    // staan op het blad als één regel ('Chorus 2x') en tellen samen; hun laatste keer krijgt
    // altijd het laatste einde.
    const same = k => Boolean(part.repeatOf && !isVerse(own.name) && song.parts[k] && song.parts[k].repeatOf === part.repeatOf);
    let before = 0;
    for (let k = partIndex - 1; same(k); k--) before += song.parts[k].times;
    const goesOn = same(partIndex + 1);
    const ends = endingRanges(own);
    for (let pass = 0; pass < part.times; pass++) {
      const last = part.repeatOf ? pass === part.times - 1 && !goesOn : pass === own.times - 1;
      const q = last ? own.times : Math.min(before + pass + 1, own.times - 1);
      const r = ends.length ? ends[own.endings.findIndex(e => e.on.includes(q))] : null;
      const to = r ? ends[0].from : own.bars;
      for (let b = 0; b < to; b++) out.push({ partIndex, ownerId, pass, barInPart: b });
      if (r) for (let b = r.from; b < r.to; b++) out.push({ partIndex, ownerId, pass, barInPart: b });
    }
  });
  return out;
}
