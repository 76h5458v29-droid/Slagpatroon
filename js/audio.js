// Stap 4: metronoom en opname. Klik en opname lopen in dezelfde AudioContext, zodat
// elke sample een exacte tijd heeft ten opzichte van de klik (sample-nauwkeurig).
// Audio wordt alleen in het geheugen gehouden; niets wordt opgeslagen of verstuurd.

// Tellen (kliks) per maat. 6/8: 2 tellen van een gepunteerde kwart; BPM is dan in
// gepunteerde kwarten.
export const beatsPerBar = ts => (ts === '6/8' ? 2 : ts === '3/4' ? 3 : 4);

export const audioSupported = () =>
  Boolean(window.AudioContext || window.webkitAudioContext) &&
  Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
  typeof AudioWorkletNode !== 'undefined';

// Klik: kort en hoog; de eerste tel van de maat hoger.
function click(ctx, out, t, accent) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = accent ? 1760 : 1320;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(accent ? 0.9 : 0.6, t + 0.003);   // zachte aanzet: smal spectrum, makkelijk weg te filteren
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.05);
}

// Eén opname ("take"): voortellen (countIn maten), dan bars maten meeklikken en
// opnemen. onTick(pos) wordt per beeldje aangeroepen met de positie zoals je die
// hoort. Geeft { samples, sampleRate, t0, songStart, beatDur, barDur, clicks } terug;
// alle tijden in seconden vanaf het begin van samples (= begin van het voortellen).
export async function runTake({ bpm, ts, bars, countIn = 1, onTick, signal }) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC({ latencyHint: 'interactive' });
  let stream = null, wake = null, raf = 0, timer = 0;
  const cleanup = async () => {
    cancelAnimationFrame(raf);
    clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (wake) wake.release().catch(() => {});
    if (ctx.state !== 'closed') await ctx.close().catch(() => {});
  };
  try {
    await ctx.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    await ctx.audioWorklet.addModule(new URL('./recorder-worklet.js?v=dev', import.meta.url));
    try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { /* scherm mag uit */ }

    const src = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'slagpatroon-recorder', { numberOfInputs: 1, numberOfOutputs: 1 });
    const mute = ctx.createGain();
    mute.gain.value = 0;
    src.connect(node).connect(mute).connect(ctx.destination);   // anders draait de worklet niet overal
    const clickOut = ctx.createGain();
    clickOut.connect(ctx.destination);

    const sr = ctx.sampleRate;
    const bpb = beatsPerBar(ts);
    const beatDur = 60 / bpm, barDur = bpb * beatDur;
    const t0 = ctx.currentTime + 0.4;                    // begin voortellen
    const songStart = t0 + countIn * barDur;
    const end = songStart + bars * barDur;
    const f0 = Math.round(t0 * sr);
    const chunks = [];
    let peak = 0;
    node.port.onmessage = e => {
      const { start, data } = e.data;
      if (start + data.length < f0) return;
      chunks.push({ start, data });
      for (let i = 0; i < data.length; i += 4) { const v = Math.abs(data[i]); if (v > peak) peak = v; }
    };

    // kliks vooruit plannen (lookahead), zodat ze precies op tijd klinken
    const total = (countIn + bars) * bpb;
    const clicks = [];
    let next = 0;
    const plan = () => {
      while (next < total && t0 + next * beatDur < ctx.currentTime + 0.2) {
        const t = t0 + next * beatDur;
        click(ctx, clickOut, t, next % bpb === 0);
        clicks.push(t - t0);
        next++;
      }
    };
    plan();
    timer = setInterval(plan, 25);

    await new Promise((resolve) => {
      const outLat = ctx.outputLatency || ctx.baseLatency || 0;
      const frame = () => {
        const heard = ctx.currentTime - outLat;
        const level = peak; peak *= 0.85;
        if (onTick) {
          const rel = heard - songStart;
          if (heard < t0) onTick({ phase: 'wait', level });
          else if (rel < 0) {
            const beat = Math.floor((heard - t0) / beatDur);
            onTick({ phase: 'count', beat: beat % bpb, beatsLeft: countIn * bpb - beat, level });
          } else if (rel < bars * barDur) {
            const bar = Math.floor(rel / barDur);
            onTick({ phase: 'play', bar, beat: Math.floor((rel - bar * barDur) / beatDur), level });
          }
        }
        if (signal?.aborted || ctx.currentTime > end + 0.3) return resolve();
        raf = requestAnimationFrame(frame);
      };
      frame();
    });

    // opname samenvoegen vanaf het begin van het voortellen
    const len = Math.max(0, Math.round((Math.min(ctx.currentTime, end + 0.3) - t0) * sr));
    const samples = new Float32Array(len);
    for (const { start, data } of chunks) {
      const off = start - f0;
      const a = Math.max(0, -off), b = Math.min(data.length, len - off);
      if (b > a) samples.set(data.subarray(a, b), off + a);
    }
    const result = {
      samples, sampleRate: sr, songStart: songStart - t0, beatDur, barDur, bars, countIn, clicks,
      aborted: Boolean(signal?.aborted),
    };
    await cleanup();
    return result;
  } catch (e) {
    await cleanup();
    throw e;
  }
}

// Energie per frame (hop ~1,3 ms) van een eenvoudig hoogdoorlaat-gefilterd signaal.
function energy(samples, sr) {
  const hop = Math.max(32, Math.round(sr / 750)), win = hop * 4;
  const n = Math.floor(Math.max(0, samples.length - win) / hop);
  const e = new Float32Array(n);
  let prev = 0;
  const hp = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) { hp[i] = samples[i] - prev * 0.97; prev = samples[i]; }
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let i = k * hop, j = i + win; i < j; i++) s += hp[i] * hp[i];
    e[k] = Math.log10(1e-10 + s / win);
  }
  return { e, hop, win };
}

// Kalibratie: de gebruiker slaat op elke klik aan. Per klik zoeken we de sterkste
// stijging van de energie kort erna; de mediaan van (aanslag − klik) is de vertraging
// van koptelefoon + microfoon (+ eigen reactie, die is na wat oefening klein).
// Geeft { ms, hits, total } of null als er te weinig aanslagen te horen waren.
export function measureLatency(take) {
  const { samples, sampleRate: sr, clicks, beatDur, countIn, barDur } = take;
  const { e, hop, win } = energy(samples, sr);
  if (!e.length) return null;
  const sorted = Float32Array.from(e).sort();
  const floor = sorted[Math.floor(sorted.length * 0.3)];
  const offsets = [];
  const first = clicks.filter(t => t >= countIn * barDur - 1e-6);   // alleen na het voortellen
  for (const tc of first) {
    const a = Math.floor((tc - 0.08) * sr / hop), b = Math.floor((tc + Math.min(0.6, beatDur * 0.85)) * sr / hop);
    let best = -1, bestRise = 0;
    for (let k = Math.max(8, a); k < Math.min(e.length, b); k++) {
      let lo = Infinity;
      for (let j = k - 8; j < k; j++) lo = Math.min(lo, e[j]);
      const rise = e[k] - lo;
      if (rise > bestRise) { bestRise = rise; best = k; }
    }
    // duidelijk boven de ruis (factor ~10 in energie) en een echte stijging
    if (best >= 0 && bestRise > 0.6 && e[best] > floor + 1) offsets.push((best * hop + win / 2) / sr - tc);
  }
  if (offsets.length < Math.ceil(first.length / 2)) return null;
  offsets.sort((x, y) => x - y);
  const ms = Math.round(offsets[Math.floor(offsets.length / 2)] * 1000);
  return { ms, hits: offsets.length, total: first.length };
}
