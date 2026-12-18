// Testopnames met gegenereerd geluid (stap 5), voor de automatische tests in Node en
// de testpagina test.html. Bekende patronen op een vast tempo: gitaarslag uit 6
// snaren (Karplus-Strong), gedempte slagen, accenten, ruis en wat klik-lekkage.
// Deterministisch (vaste seed), zodat een test altijd hetzelfde geeft.
import { cellsPerBar, normalizeSong } from './model.js?v=dev';
import { cellPositions } from './recognize.js?v=dev';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

// Akkoorden (frequenties van laag naar hoog), per maat een andere.
const CHORDS = [
  [82.41, 123.47, 164.81, 207.65, 246.94, 329.63],   // E
  [110.0, 164.81, 220.0, 277.18, 329.63, 440.0],     // A (5e snaar laag)
  [146.83, 220.0, 293.66, 369.99, 440.0, 587.33],    // D
  [98.0, 123.47, 146.83, 196.0, 246.94, 392.0],      // G
];

// Eén snaar (Karplus-Strong) vanaf sample `at`, hooguit `len` samples, opgeteld in out.
function pluck(out, at, len, freq, amp, sr, r) {
  const p = Math.max(2, Math.round(sr / freq));
  const buf = new Float32Array(p);
  // aanslag: ruis door een laagdoorlaatfilter (~4 kHz), zoals een plectrum op een snaar
  const c = 1 - Math.exp(-2 * Math.PI * 4000 / sr);
  let lp = 0;
  let rms = 0;
  for (let i = 0; i < p; i++) { lp += c * ((r() * 2 - 1) - lp); buf[i] = lp; rms += lp * lp; }
  rms = Math.sqrt(rms / p) || 1;
  for (let i = 0; i < p; i++) buf[i] *= amp * 0.6 / rms;      // luidheid los van de samplefrequentie
  let idx = 0;
  const fade = Math.round(sr * 0.015);
  const rho = Math.pow(0.001, 1 / (1.5 * freq));                // per periode: uitklinken in ca. 1,5 s
  for (let n = 0; n < len && at + n < out.length; n++) {
    const a = buf[idx], b = buf[(idx + 1) % p];
    const v = rho * (0.55 * a + 0.45 * b);
    buf[idx] = v;
    idx = (idx + 1) % p;
    const g = n > len - fade ? (len - n) / fade : 1;            // afgedempt door de volgende slag
    if (at + n >= 0) out[at + n] += a * g;
  }
}
// Gedempte slag: korte ruisstoot met een lage tik, snel uitgestorven.
function mute(out, at, amp, sr, r) {
  const len = Math.round(sr * 0.06);
  let lp = 0;
  for (let n = 0; n < len && at + n < out.length; n++) {
    const env = Math.exp(-n / (sr * 0.012));
    lp += 0.25 * ((r() * 2 - 1) - lp);
    const v = amp * env * (0.8 * lp + 0.5 * Math.sin(2 * Math.PI * 110 * n / sr));
    if (at + n >= 0) out[at + n] += v;
  }
}
function clickLeak(out, at, accent, amp, sr) {
  // zoals de klik in audio.js: 3 ms aanzet, dan snel uitsterven
  const f = accent ? 1760 : 1320, len = Math.round(sr * 0.045), att = sr * 0.003;
  for (let n = 0; n < len && at + n < out.length; n++) {
    const env = n < att ? n / att : Math.exp(-(n - att) / (sr * 0.0065));
    if (at + n >= 0) out[at + n] += amp * env * Math.sin(2 * Math.PI * f * n / sr);
  }
}

// Patronen per maatsoort/resolutie. D = neer, U = op, A = neer met accent,
// X = gedempt, . = niets. Per maat het volgende patroon uit de lijst.
export const PATTERNS = {
  '4/4-8': ['D.DU.UDU', 'D.D.D.DU', 'DUDUDUDU', 'A.XU.UDU'],
  '4/4-16': ['D..UD.DU.UD.D.DU', 'D.DUD.DUD.DUD.DU', 'A..U..U.X.DU.UDU', 'D.D.D.D.DUDUDUDU'],
  '3/4-8': ['D.DUDU', 'D.D.DU', 'A.XUDU', 'DUDUDU'],
  '3/4-16': ['D.DUD.DUD.DU', 'D..UD.DUDUDU', 'A.X.D.DU.UDU', 'D.D.D.D.D.DU'],
  '6/8-8': ['D.DD.D', 'DUDDUD', 'A.XD.U', 'D..D..'],
  '6/8-16': ['D.DUD.D.DUD.', 'D.D.D.D.D.D.', 'A..UD.X.DU.U', 'D.DUDUD.DUDU'],
};

// Maakt een testopname zoals runTake die geeft, plus het nummer en de juiste vakjes.
// Het geluid wordt altijd op 22,05 kHz gemaakt (Karplus-Strong klinkt anders bij een
// andere samplefrequentie) en daarna lineair omgezet naar outSr, zoals een microfoon
// op 44,1 of 48 kHz.
export function makeTake({ ts = '4/4', res = 8, bpm = 100, feel = 'straight', bars = 8, sr: outSr = 22050,
  latencyMs = 60, jitterMs = 6, noise = 0.003, leak = 0.04, seed = 1, patterns } = {}) {
  const sr = 22050;
  const r = rng(seed);
  const pats = patterns || PATTERNS[`${ts}-${res}`];
  const cpb = cellsPerBar(ts, res);
  const bpb = ts === '6/8' ? 2 : ts === '3/4' ? 3 : 4;
  const beatDur = 60 / bpm, barDur = bpb * beatDur;
  const countIn = 1, lead = 0.0;
  const songStart = lead + countIn * barDur;
  const total = songStart + bars * barDur + 1.0;
  const out = new Float32Array(Math.round(total * sr));
  for (let i = 0; i < out.length; i++) out[i] = noise * gauss(r);
  const lat = latencyMs / 1000;
  const pos = cellPositions(ts, res, feel);

  // klik-lekkage op elke tel (ook tijdens het voortellen), met dezelfde vertraging
  const clicks = [];
  for (let k = 0; k < (countIn + bars) * bpb; k++) {
    const t = lead + k * beatDur;
    clicks.push(t);
    if (leak > 0) clickLeak(out, Math.round((t + lat) * sr), k % bpb === 0, leak, sr);
  }
  // slagen
  const events = [];
  const truth = [];
  for (let b = 0; b < bars; b++) {
    const pat = pats[b % pats.length];
    for (let i = 0; i < cpb; i++) {
      const ch = pat[i];
      truth.push(ch !== '.');
      if (ch === '.') continue;
      const t = songStart + (b + pos[i]) * barDur + lat + gauss(r) * jitterMs / 1000;
      events.push({ t, ch, chord: CHORDS[b % CHORDS.length] });
    }
  }
  events.forEach((ev, k) => {
    const next = k + 1 < events.length ? events[k + 1].t : ev.t + 2;
    const at = Math.round(ev.t * sr);
    const len = Math.max(Math.round(sr * 0.03), Math.round((next - ev.t + 0.01) * sr));
    const amp = (ev.ch === 'A' ? 1.0 : ev.ch === 'U' ? 0.35 : 0.5) * (0.85 + 0.3 * r());
    if (ev.ch === 'X') { mute(out, at, amp * 0.9, sr, r); return; }
    const strings = ev.ch === 'U' ? [5, 4, 3, 2] : [0, 1, 2, 3, 4, 5];
    const spread = (ev.ch === 'U' ? 0.004 : 0.006) + 0.003 * r();
    strings.forEach((s, j) => {
      const dt = Math.round(j * spread * sr);
      pluck(out, at + dt, len - dt, ev.chord[s], amp * (0.7 + 0.3 * r()), sr, r);
    });
  });

  const song = normalizeSong({ title: 'Test', ts, res, bpm, feel, parts: [{ id: 't', name: 'Verse', bars, times: 1 }] });
  let samples = out;
  if (outSr !== sr) {
    samples = new Float32Array(Math.round(out.length * outSr / sr));
    for (let i = 0; i < samples.length; i++) {
      const x = i * sr / outSr, k = Math.floor(x), fr = x - k;
      samples[i] = (out[k] || 0) * (1 - fr) + (out[k + 1] || 0) * fr;
    }
  }
  return {
    take: { samples, sampleRate: outSr, songStart, beatDur, barDur, bars, countIn, clicks, latencyMs },
    song,
    truth,   // per vakje (alle maten achter elkaar): true = slag
  };
}

// Vergelijkt het resultaat met de juiste vakjes.
export function score(result, truth, partId = 't') {
  const cells = (result.cells[partId] || []);
  let ok = 0, missed = 0, extra = 0;
  truth.forEach((want, i) => {
    const got = Boolean(cells[i] && cells[i].d);
    if (got === want) ok++;
    else if (want) missed++;
    else extra++;
  });
  return { ok, total: truth.length, missed, extra };
}

// De vaste testset: elke maatsoort/resolutie op 80, 100 en 140 BPM, plus shuffle.
// Realistisch: 44,1/48 kHz, timing ±10 ms, ruis en klik-lekkage (geen koptelefoon).
const REAL = { jitterMs: 10, noise: 0.006, leak: 0.08 };
export function testCases() {
  const cases = [];
  let seed = 11;
  for (const [ts, res] of [['4/4', 8], ['4/4', 16], ['3/4', 8], ['3/4', 16], ['6/8', 8], ['6/8', 16]]) {
    for (const bpm of [80, 100, 140]) {
      if (ts === '6/8' && res === 16 && bpm === 140) continue;   // 16e van 71 ms: te snel om te strummen
      cases.push({ name: `${ts} ${res}th ${bpm} BPM`, ts, res, bpm, feel: 'straight', seed, sr: seed++ % 2 ? 44100 : 48000, ...REAL });
    }
  }
  for (const bpm of [80, 120]) cases.push({ name: `4/4 8th shuffle ${bpm} BPM`, ts: '4/4', res: 8, bpm, feel: 'shuffle', seed, sr: seed++ % 2 ? 44100 : 48000, ...REAL });
  return cases;
}
