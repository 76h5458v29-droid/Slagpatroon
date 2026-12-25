// Gitaargrepen: van akkoordnaam naar frets per snaar (lage E naar hoge e).
// Een greep is een array van 6: -1 = niet spelen (x), 0 = open, anders het fret.
// Stemming E A D G B e. Met een capo tellen de frets vanaf de capo.
import { parseChord, cellsPerBar, playOrder } from './model.js?v=dev';

const OPEN = [4, 9, 2, 7, 11, 4];                       // toonklasse per snaar (C = 0)
const PITCH = [0, 5, 10, 15, 19, 24];                   // hoogte per snaar (lage E = 0)
export const STRINGS = ['E', 'A', 'D', 'G', 'B', 'e'];
export const MAX_FRET = 24;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pc = n => (NOTE[n[0]] + (n[1] === '♯' ? 1 : n[1] === '♭' ? 11 : 0)) % 12;

// Tonen per soort, in halve tonen boven de grondtoon. Een onbekende soort heeft geen
// voorstel: dan staan er puntjes en vult de gebruiker de greep zelf in.
const TONES = {
  '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
  7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 'mmaj7': [0, 3, 7, 11],
  sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], '7sus2': [0, 2, 7, 10],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], 'm7♭5': [0, 3, 6, 10], aug: [0, 4, 8], '7♯5': [0, 4, 8, 10], '7♭5': [0, 4, 6, 10],
  add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7], '6/9': [0, 2, 4, 7, 9],
  9: [0, 2, 4, 7, 10], maj9: [0, 2, 4, 7, 11], m9: [0, 2, 3, 7, 10], '7♭9': [0, 1, 4, 7, 10], '7♯9': [0, 3, 4, 7, 10],
};
const ALIAS = { maj: '', M: '', min: 'm', M7: 'maj7', min7: 'm7', '°': 'dim', '°7': 'dim7', '+': 'aug', sus: 'sus4', 'mM7': 'mmaj7', 'm(maj7)': 'mmaj7', '69': '6/9', 'aug7': '7♯5', '7+': '7♯5', 'ø': 'm7♭5', 'm7b5': 'm7♭5', '7b9': '7♭9', '7b5': '7♭5' };

function chordTones(name) {
  let c = parseChord(name);
  const m69 = name.match(/^([A-G][♯♭]?)6\/9$/);
  if (m69) c = { root: m69[1], ext: '6/9', bass: '' };
  if (!/^[A-G][♯♭]?$/.test(c.root)) return null;
  const ext = c.ext in ALIAS ? ALIAS[c.ext] : c.ext;
  if (!Object.hasOwn(TONES, ext)) return null;
  const root = pc(c.root), iv = TONES[ext];
  return { root, ext, all: iv.map(i => (root + i) % 12), bass: c.bass ? pc(c.bass) : root,
    // vanaf vier tonen mag de kwint (7) weg
    need: iv.filter(i => !(i === 7 && iv.length >= 4)).map(i => (root + i) % 12) };
}

export const parseGrip = s => {
  const p = String(s || '').trim().split(/\s+/);
  if (p.length !== 6 || !p.every(x => x === 'x' || (/^\d{1,2}$/.test(x) && Number(x) <= MAX_FRET))) return null;
  return p.map(x => (x === 'x' ? -1 : Number(x)));
};
export const gripText = g => g.map(n => (n < 0 ? 'x' : String(n))).join(' ');

// Klopt de greep bij het akkoord? null als de soort onbekend is. Anders { ok, wrong, missing, bass }:
// wrong = tonen die niet in het akkoord horen, missing = tonen die ontbreken.
export function checkGrip(name, g) {
  const c = chordTones(name);
  if (!c) return null;
  const used = g.flatMap((f, s) => (f < 0 ? [] : [{ s, n: (OPEN[s] + f) % 12, h: PITCH[s] + f }]));
  const set = new Set(used.map(u => u.n));
  const low = used.reduce((a, u) => (!a || u.h < a.h ? u : a), null);
  const wrong = [...set].filter(n => !c.all.includes(n) && n !== c.bass);
  const missing = c.need.filter(n => !set.has(n));
  const bass = Boolean(low) && low.n === c.bass;
  return { ok: !wrong.length && !missing.length && bass, wrong, missing, bass };
}
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const noteNames = (name, list) => list.map(n => (/♭/.test(name) ? FLAT : SHARP)[n]);
export const gripNotes = (name, g) => noteNames(name, g.filter(f => f >= 0).length ? g.flatMap((f, s) => (f < 0 ? [] : [(OPEN[s] + f) % 12])) : []);

// Gangbare grepen in de eerste positie. De test rekent ze allemaal na.
export const COMMON = {
  C: 'x 3 2 0 1 0', D: 'x x 0 2 3 2', E: '0 2 2 1 0 0', F: '1 3 3 2 1 1', G: '3 2 0 0 0 3', A: 'x 0 2 2 2 0', B: 'x 2 4 4 4 2',
  Dm: 'x x 0 2 3 1', Em: '0 2 2 0 0 0', Am: 'x 0 2 2 1 0',
  C7: 'x 3 2 3 1 0', D7: 'x x 0 2 1 2', E7: '0 2 0 1 0 0', G7: '3 2 0 0 0 1', A7: 'x 0 2 0 2 0', B7: 'x 2 1 2 0 2',
  Cmaj7: 'x 3 2 0 0 0', Dmaj7: 'x x 0 2 2 2', Emaj7: '0 2 1 1 0 0', Fmaj7: 'x x 3 2 1 0', Gmaj7: '3 2 0 0 0 2', Amaj7: 'x 0 2 1 2 0',
  Dm7: 'x x 0 2 1 1', Em7: '0 2 2 0 3 0', Am7: 'x 0 2 0 1 0',
  Dsus2: 'x x 0 2 3 0', Asus2: 'x 0 2 2 0 0', Gsus2: '3 0 0 0 3 3',
  Csus4: 'x 3 3 0 1 1', Dsus4: 'x x 0 2 3 3', Esus4: '0 2 2 2 0 0', Gsus4: '3 3 0 0 1 3', Asus4: 'x 0 2 2 3 0',
  C9: 'x 3 2 3 3 3', D9: 'x 5 4 5 5 5', E9: '0 2 0 1 0 2', G9: '3 2 0 2 0 1', A9: 'x 0 2 4 2 3', B9: 'x 2 1 2 2 2',
  Cadd9: 'x 3 2 0 3 0', Gadd9: '3 2 0 2 0 3', A7sus4: 'x 0 2 0 3 0', E7sus4: '0 2 0 2 0 0', D7sus4: 'x x 0 2 1 3',
  'D/F♯': '2 x 0 2 3 2', 'G/B': 'x 2 0 0 0 3', 'C/G': '3 3 2 0 1 0', 'C/E': '0 3 2 0 1 0', 'Am/G': '3 0 2 2 1 0', 'D/A': 'x 0 0 2 3 2',
};
// Verschuifbare barrégrepen (vorm van E en A).
const E_FORM = { '': '0 2 2 1 0 0', m: '0 2 2 0 0 0', 7: '0 2 0 1 0 0', maj7: '0 x 1 1 0 x', m7: '0 2 0 0 0 0', sus4: '0 2 2 2 0 0', '7sus4': '0 2 0 2 0 0' };
const A_FORM = { '': 'x 0 2 2 2 0', m: 'x 0 2 2 1 0', 7: 'x 0 2 0 2 0', maj7: 'x 0 2 1 2 0', m7: 'x 0 2 0 1 0', sus2: 'x 0 2 2 0 0', sus4: 'x 0 2 2 3 0', '7sus4': 'x 0 2 0 3 0', 'm7♭5': 'x 0 1 0 1 x', dim: 'x 0 1 2 1 x' };
const move = (t, n) => parseGrip(t).map(f => (f < 0 ? -1 : f + n));

// Speelbaar: hooguit vier vingers binnen vier frets. Een barré telt als één vinger en kan
// alleen als er vanaf die snaar geen open snaren meer zijn.
function fingers(g) {
  const fr = g.filter(f => f > 0);
  if (!fr.length) return 0;
  const lo = Math.min(...fr), first = g.indexOf(lo);
  if (Math.max(...fr) - lo > 3) return 9;
  const barre = g.slice(first).every(f => f < 0 || f >= lo);
  return barre ? 1 + fr.filter(f => f > lo).length : fr.length;
}
function search(name) {
  const found = [];
  for (let pos = 1; pos <= 9; pos++) {
    const go = (s, g) => {
      if (s === 6) {
        const n = g.filter(f => f >= 0).length, fi = fingers(g);
        if (n < 4 && !(n >= 2 && /5$/.test(name))) return;
        const inner = g.slice(g.findIndex(f => f >= 0)).join().replace(/(,-1)+$/, '');
        if (inner.includes('-1') || fi > 4 || !checkGrip(name, g).ok) return;
        const fr = g.filter(f => f > 0), top = fr.length ? Math.max(...fr) : 0;
        // geen open snaren midden in een hoge greep
        if (top > 5 && g.includes(0)) return;
        found.push({ g, score: top * 2 + fi * 1.5 - n * 1.5 - g.filter(f => f === 0).length });
        return;
      }
      const opts = [-1, 0]; for (let f = pos; f < pos + 4; f++) opts.push(f);
      const c = chordTones(name);
      for (const f of opts) if (f < 0 || c.all.includes((OPEN[s] + f) % 12) || (OPEN[s] + f) % 12 === c.bass) go(s + 1, [...g, f]);
    };
    go(0, []);
  }
  return found.sort((a, b) => a.score - b.score).map(x => x.g);
}

const cache = new Map();
// Voorstellen voor een akkoord, de gangbaarste eerst; leeg als de soort onbekend is.
export function suggestGrips(name) {
  if (cache.has(name)) return cache.get(name);
  const c = chordTones(name), out = [];
  if (c) {
    if (Object.hasOwn(COMMON, name)) out.push(parseGrip(COMMON[name]));
    if (c.bass === c.root) {
      const forms = [];
      if (E_FORM[c.ext]) forms.push([(c.root - 4 + 12) % 12, E_FORM[c.ext]]);
      if (A_FORM[c.ext]) forms.push([(c.root - 9 + 12) % 12, A_FORM[c.ext]]);
      forms.sort((a, b) => a[0] - b[0]).forEach(([n, t]) => out.push(move(t, n)));
    }
    out.push(...search(name));
  }
  const seen = new Set(), list = out.filter(g => { const t = gripText(g); return seen.has(t) ? false : seen.add(t); }).slice(0, 6);
  cache.set(name, list);
  return list;
}
// Gebruikte akkoorden, elk één keer, in de volgorde waarin je ze speelt (met opmaat,
// herhalingen, eindes en sprong).
export function usedChords(song) {
  const cpb = cellsPerBar(song.ts, Number(song.res)), out = new Set(), done = new Set();
  for (const o of playOrder(song)) {
    const key = o.ownerId + ':' + o.barInPart;
    if (done.has(key)) continue;
    done.add(key);
    for (const c of ((song.chords || {})[o.ownerId] || []).slice(o.barInPart * cpb, (o.barInPart + 1) * cpb)) if (c) out.add(c);
  }
  return [...out];
}

// Greep voor in de lijst: eigen keuze (song.grips), anders het eerste voorstel, anders null.
export const gripFor = (song, name) => parseGrip((song.grips || {})[name]) || suggestGrips(name)[0] || null;
