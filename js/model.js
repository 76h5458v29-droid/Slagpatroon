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

// Aantal vakjes per balk in de ritmenotatie.
export function beamGroupSize(ts, res) {
  if (ts === '4/4') return 4;            // 8e: per 2 tellen, 16e: per tel
  if (ts === '3/4') return res === 8 ? 2 : 4; // per tel
  return res === 8 ? 3 : 6;               // 6/8
}

// Maten per grid-regel (8e en 16e gelijk; 16e-vakjes zijn half zo breed).
export const BARS_PER_ROW = 4;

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

export function emptyCell() { return { d: null, a: false, u: false }; }

export function defaultSong() {
  return normalizeSong({
    title: '',
    feel: '',
    capo: '',
    ts: '4/4',
    res: 8,
    bpm: 100,
    parts: [
      { id: newId(), name: 'Intro', bars: 4, times: 1 },
      { id: newId(), name: 'Verse', bars: 4, times: 1 },
      { id: newId(), name: 'Chorus', bars: 4, times: 1 },
      { id: newId(), name: 'Bridge', bars: 4, times: 1 },
    ],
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
  s.feel = ['recht', 'shuffle'].includes(s.feel) ? s.feel : '';
  s.capo = String(s.capo || '');
  s.parts = (s.parts || []).map(p => ({
    id: p.id || newId(),
    name: String(p.name ?? ''),
    bars: clampInt(p.bars, 1, 64, 4),
    times: clampInt(p.times, 1, 16, 1),
    repeat: Boolean(p.repeat),
  }));
  // Herhaling: alleen geldig als er eerder een deel met dezelfde naam (zonder herhaling) is.
  s.parts.forEach((p, i) => {
    const src = p.repeat ? findSource(s.parts, i) : null;
    if (!src) p.repeat = false; else p.bars = src.bars;
  });
  const cpb = cellsPerBar(s.ts, s.res);
  const cells = {}; const chords = {};
  for (const p of s.parts) {
    if (p.repeat) continue;
    const n = p.bars * cpb;
    const oldC = (s.cells || {})[p.id] || [];
    const oldK = (s.chords || {})[p.id] || [];
    cells[p.id] = Array.from({ length: n }, (_, i) => oldC[i] ? { ...emptyCell(), ...oldC[i] } : emptyCell());
    chords[p.id] = Array.from({ length: n }, (_, i) => oldK[i] || '');
  }
  s.cells = cells; s.chords = chords;
  return s;
}

function sameName(a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); }

// Eerder deel (zonder herhaling) met dezelfde naam, of null.
export function findSource(parts, i) {
  const name = parts[i].name;
  if (!name.trim()) return null;
  for (let j = 0; j < i; j++) if (!parts[j].repeat && sameName(parts[j].name, name)) return parts[j];
  return null;
}

// Deel waarvan de vakjes gebruikt worden (bij een herhaling: het origineel).
export function cellOwner(parts, i) {
  return parts[i].repeat ? findSource(parts, i) : parts[i];
}

export const PART_NAMES = ['Intro', 'Verse', 'Pre-chorus', 'Chorus', 'Bridge'];

function clampInt(v, min, max, def) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return def;
  return Math.min(max, Math.max(min, n));
}

// Blokken op het blad, in de volgorde van het nummer.
// grid: { type:'grid', part, partIndex, bars:[barInPart...], firstRow, lastRow, firstGrid }
// name: { type:'name', name }  (herhaling van een eerder deel: alleen de naam)
export function layoutBlocks(song) {
  const blocks = [];
  let firstGrid = true;
  song.parts.forEach((part, partIndex) => {
    if (part.repeat) {
      for (let t = 0; t < part.times; t++) blocks.push({ type: 'name', name: part.name });
      return;
    }
    for (let b = 0; b < part.bars; b += BARS_PER_ROW) {
      const bars = [];
      for (let k = b; k < Math.min(part.bars, b + BARS_PER_ROW); k++) bars.push(k);
      blocks.push({
        type: 'grid', part, partIndex, bars,
        firstRow: b === 0, lastRow: b + BARS_PER_ROW >= part.bars, firstGrid,
      });
      firstGrid = false;
    }
  });
  return blocks;
}

// Volgorde waarin gespeeld wordt (met herhalingen), voor de opname.
// Resultaat: [{ partIndex, ownerId, pass, barInPart }]
export function playOrder(song) {
  const out = [];
  song.parts.forEach((part, partIndex) => {
    const ownerId = cellOwner(song.parts, partIndex).id;
    for (let pass = 0; pass < part.times; pass++) {
      for (let b = 0; b < part.bars; b++) out.push({ partIndex, ownerId, pass, barInPart: b });
    }
  });
  return out;
}
