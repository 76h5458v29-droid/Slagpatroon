// Stap 5: slagen herkennen in een opname. Pure functies zonder DOM, zodat dezelfde
// code in de browser en in Node (tests) draait.
//
// 1. Spectral flux: STFT (venster 1024, stap ~2,7 ms), log-magnitude, positieve
//    toename per bin opgeteld. De bins rond de klikfrequenties (1320 en 1760 Hz) tellen
//    niet mee, zodat een klik die in de opname lekt geen slag wordt.
// 2. Adaptieve drempel (lopende mediaan + vaste marge + globale ondergrens) en
//    piekdetectie met een minimale afstand.
// 3. Elke aanslag naar het dichtstbijzijnde vakje (8e of 16e; bij shuffle met de
//    tweede van elk paar op 2/3). Ligt een aanslag ver tussen twee vakjes in, dan is
//    het vakje onzeker (u).
// 4. Per vakje van het grid: meerderheid over de herhalingen (Repeats, Repeat of).
import { cellsPerBar, totalBars, gridParts, sameSource, PICKUP, guideMap, shownGuideAt, playOrder } from './model.js?v=dev';

export const CLICK_FREQS = [1320, 1760];

// ---------- FFT (radix 2, in place) ----------
function makeFFT(n) {
  const rev = new Uint32Array(n);
  const bits = Math.log2(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / n); sin[i] = Math.sin(-2 * Math.PI * i / n); }
  return (re, im) => {
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2, step = n / size;
      for (let s = 0; s < n; s += size) {
        for (let k = 0; k < half; k++) {
          const c = cos[k * step], si = sin[k * step];
          const a = s + k, b = a + half;
          const tr = re[b] * c - im[b] * si, ti = re[b] * si + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
  };
}

// Spectral flux per frame. Geeft { flux: Float32Array, hop, sr } (frame k = tijd k*hop/sr,
// midden van het venster).
export function spectralFlux(samples, sr, { win = 1024, hopSec = 0.0027, skip = CLICK_FREQS } = {}) {
  const hop = Math.max(16, Math.round(sr * hopSec));
  const n = Math.max(0, Math.floor((samples.length - win) / hop) + 1);
  const fft = makeFFT(win);
  const hann = new Float64Array(win);
  for (let i = 0; i < win; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / win);
  const bins = win / 2;
  const lo = Math.max(1, Math.floor(60 * win / sr)), hi = Math.min(bins, Math.ceil(8000 * win / sr));
  const use = new Uint8Array(bins);
  for (let k = lo; k < hi; k++) use[k] = 1;
  for (const fq of skip) {
    const c = Math.round(fq * win / sr), w = Math.ceil(120 * win / sr);
    for (let k = c - w; k <= c + w; k++) if (k >= 0 && k < bins) use[k] = 0;
  }
  const re = new Float64Array(win), im = new Float64Array(win);
  let prev = new Float64Array(bins), cur = new Float64Array(bins);
  const flux = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    const o = f * hop;
    for (let i = 0; i < win; i++) { re[i] = samples[o + i] * hann[i]; im[i] = 0; }
    fft(re, im);
    let s = 0;
    for (let k = 0; k < bins; k++) {
      const m = Math.log1p(1000 * Math.hypot(re[k], im[k]));
      cur[k] = m;
      if (use[k] && f > 0) { const d = m - prev[k]; if (d > 0) s += d; }
    }
    flux[f] = s;
    const t = prev; prev = cur; cur = t;
  }
  // tijd van frame k: midden van het venster
  return { flux, hop, sr, offset: win / 2 / sr };
}

// Pieken in de flux: boven lopende mediaan × factor + marge, lokaal maximum, en
// minstens minGap s uit elkaar (de sterkste wint). Geeft [{ t, strength }].
export function pickOnsets({ flux, hop, sr, offset }, { minGap = 0.05, medWin = 0.25, k = 1.5 } = {}) {
  const n = flux.length;
  if (!n) return [];
  const sorted = Float32Array.from(flux).sort();
  const q = p => sorted[Math.min(n - 1, Math.floor(n * p))];
  const floor = q(0.5) + 0.25 * (q(0.99) - q(0.5));     // globale ondergrens
  const half = Math.max(2, Math.round(medWin * sr / hop / 2));
  const gap = Math.max(1, Math.round(minGap * sr / hop));
  // lopende mediaan via een gesorteerde steekproef (elke 4e frame) voor snelheid
  const med = new Float32Array(n);
  for (let i = 0; i < n; i += 4) {
    const a = Math.max(0, i - half), b = Math.min(n, i + half + 1);
    const w = [];
    for (let j = a; j < b; j += 2) w.push(flux[j]);
    w.sort((x, y) => x - y);
    const m = w[w.length >> 1];
    for (let j = i; j < Math.min(n, i + 4); j++) med[j] = m;
  }
  const cand = [];
  for (let i = 1; i < n - 1; i++) {
    const v = flux[i];
    if (v < floor || v < med[i] * k + 0.02 * q(0.99)) continue;
    if (v < flux[i - 1] || v < flux[i + 1]) continue;
    cand.push(i);
  }
  // minimale afstand: houd de sterkste binnen elke groep
  const out = [];
  for (const i of cand) {
    const last = out[out.length - 1];
    if (last !== undefined && i - last < gap) { if (flux[i] > flux[last]) out[out.length - 1] = i; }
    else out.push(i);
  }
  return out.map(i => ({ t: i * hop / sr + offset, strength: flux[i] }));
}

// Posities van de vakjes binnen één maat, als fractie van de maat. Shuffle: binnen elk
// paar vakjes valt het tweede op 2/3 (niet bij 6/8, daar zijn geen paren).
export function cellPositions(ts, res, feel) {
  const cpb = cellsPerBar(ts, Number(res));
  const pos = [];
  const swing = feel === 'shuffle' && ts !== '6/8';
  for (let i = 0; i < cpb; i++) pos.push(swing && i % 2 === 1 ? (i - 1 + 4 / 3) / cpb : i / cpb);
  return pos;
}

// Aanslagen (tijd in s vanaf het begin van maat 1 van het nummer) naar vakjes.
// Geeft per maat van de speelvolgorde een lijst { i, u } (vakje en onzeker).
export function quantize(times, { barDur, bars, ts, res, feel, uncertainAt = 0.3 }) {
  const pos = cellPositions(ts, res, feel);
  const cpb = pos.length;
  const cell = barDur / cpb;
  const hits = Array.from({ length: bars }, () => new Map());
  for (const t of times) {
    const bar = Math.floor((t + cell / 2) / barDur);
    let best = -1, dist = Infinity;
    for (const b of [bar - 1, bar, bar + 1]) {
      if (b < 0 || b >= bars) continue;
      for (let i = 0; i < cpb; i++) {
        const d = Math.abs(t - (b + pos[i]) * barDur);
        if (d < dist) { dist = d; best = b * cpb + i; }
      }
    }
    if (best < 0 || dist > cell * 0.75) continue;                 // buiten het nummer
    const b = Math.floor(best / cpb), i = best % cpb;
    const u = dist / cell > uncertainAt;
    const prev = hits[b].get(i);
    if (!prev || (prev.u && !u)) hits[b].set(i, { i, u });
  }
  return hits;
}

// Hele opname -> vakjes per (originele) part.
// take: { samples, sampleRate, songStart, barDur, latencyMs }; song: het nummer.
// Geeft { cells: { [partId]: [cell…] }, onsets, strokes, uncertain }.
// Terug naar ~22–24 kHz (44,1/48 kHz → factor 2), zodat venster en stap in tijd gelijk
// blijven en de analyse twee keer zo snel is. Eenvoudig laagdoorlaatfilter [¼ ½ ¼].
export function downsample(samples, sr) {
  const fct = Math.max(1, Math.floor(sr / 20000));
  if (fct === 1) return { samples, sr };
  const n = Math.floor(samples.length / fct);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, w = 0;
    for (let j = -fct + 1; j < fct; j++) {
      const k = i * fct + j;
      if (k < 0 || k >= samples.length) continue;
      const g = fct - Math.abs(j);
      s += samples[k] * g; w += g;
    }
    out[i] = s / w;
  }
  return { samples: out, sr: sr / fct };
}

export function recognizeTake(take, song) {
  const order = playOrder(song);
  const ts = song.ts, res = Number(song.res), cpb = cellsPerBar(ts, res);
  const lat = (take.latencyMs || 0) / 1000;
  const ds = downsample(take.samples, take.sampleRate);
  const fl = spectralFlux(ds.samples, ds.sr);
  const cell = take.barDur / cpb;
  const onsets = pickOnsets(fl, { minGap: Math.min(0.06, cell * 0.45) });
  const times = onsets.map(o => o.t - lat - take.songStart);
  const playedBars = Math.min(order.length, Math.ceil((take.samples.length / take.sampleRate - take.songStart) / take.barDur));
  const perBar = quantize(times, { barDur: take.barDur, bars: playedBars, ts, res, feel: song.feel });

  // stemmen per vakje van het origineel: aantal keer gespeeld, aantal keer een slag
  const votes = {};
  perBar.forEach((hits, k) => {
    const o = order[k];
    const v = votes[o.ownerId] || (votes[o.ownerId] = {});
    // een %-maat telt mee bij de maat die herhaald wordt; van de opmaat alleen de eigen vakjes
    const bar = sameSource(song, o.ownerId, o.barInPart);
    for (let i = o.ownerId === PICKUP ? cpb - song.pickup : 0; i < cpb; i++) {
      const idx = bar * cpb + i;
      const e = v[idx] || (v[idx] = { n: 0, hit: 0, u: 0 });
      e.n++;
      const h = hits.get(i);
      if (h) { e.hit++; if (h.u) e.u++; }
    }
  });
  const cells = {};
  let strokes = 0, uncertain = 0;
  const guides = guideMap(song);      // richting: de pijltjes boven het grid
  for (const part of gridParts(song)) {
    if (!votes[part.id]) continue;
    // null = dit vakje is niet gespeeld (opname eerder gestopt): niets veranderen
    cells[part.id] = Array.from({ length: totalBars(part) * cpb }, (_, idx) => {
      const e = votes[part.id][idx];
      if (!e) return null;
      const on = e.hit * 2 >= e.n && e.hit > 0;
      const u = Boolean(on && e.u * 2 >= e.hit);
      if (on) strokes++;
      if (u) uncertain++;
      const bar = Math.floor(idx / cpb), above = shownGuideAt(song, part.id, bar);
      const a = above && above[idx % cpb] !== '.' ? above[idx % cpb] : guides[part.id][bar][idx % cpb];
      const dir = a === 'U' ? 'up' : 'down';
      return { d: on ? dir : null, a: false, s: false, f: false, u };
    });
  }
  return { cells, onsets: onsets.length, strokes, uncertain, bars: playedBars };
}
