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

// Gewoonte-richting: neer op de tel en &, op bij e en a.
export function habitDir(label) {
  return (isBeatLabel(label) || label === '&') ? 'down' : 'up';
}

// Aantal vakjes per balk in de ritmenotatie.
export function beamGroupSize(ts, res) {
  if (ts === '4/4') return 4;            // 8e: per 2 tellen, 16e: per tel
  if (ts === '3/4') return res === 8 ? 2 : 4; // per tel
  return res === 8 ? 3 : 6;               // 6/8
}

// Maten per regel: 8e = 4, 16e = 2.
export function barsPerLine(res) { return res === 8 ? 4 : 2; }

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
    ts: '4/4',
    res: 8,
    bpm: 100,
    parts: [
      { id: newId(), name: 'Intro', bars: 4, times: 1 },
      { id: newId(), name: 'Verse', bars: 8, times: 1 },
      { id: newId(), name: 'Chorus', bars: 8, times: 1 },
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

// Verdeelt alle maten van het stuk over regels.
// Resultaat: [{ bars: [{ part, partIndex, barInPart }] }]
export function layoutLines(song) {
  const per = barsPerLine(song.res);
  const all = [];
  song.parts.forEach((part, partIndex) => {
    if (part.repeat) return; // weergave van herhalingen volgt
    for (let b = 0; b < part.bars; b++) all.push({ part, partIndex, barInPart: b });
  });
  const lines = [];
  for (let i = 0; i < all.length; i += per) lines.push({ bars: all.slice(i, i + per) });
  return lines;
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
