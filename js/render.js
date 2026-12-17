// Tekent het blad als SVG volgens Instructies-slagpatroon-songvorm (17 dec 2026).
// Eenheden in mm; elk blok (kop, grid-regel, naamregel) is een eigen SVG met
// dezelfde breedte, zodat scherm en afdruk (A4 staand) gelijk zijn.
import {
  cellsPerBar, countLabels, isBeatLabel, beamGroupSize, layoutBlocks,
} from './model.js';

export const PAGE_W = 197;   // 21 cm min 2 × 0,65 cm marge
const L = 12;                // linkerkolom (deelnaam, maatsoort, ‖:)
const S = 5.57;              // hoogte van een rij; 8e-vakje vierkant
const ARROW_H = 3.1;         // pijltjesrij boven de eerste maat
const NOTES_H = 4.5;         // notenrij boven de eerste maat
const GAP = 3.5;             // ruimte tussen blokken
const PT = 0.3528;           // 1 pt in mm
const THIN = 0.25 * PT;      // ¼ pt
const BAR = 1 * PT;          // 1 pt
const GREY = '#e6e6e6';
const FONT = 'Tahoma, Verdana, sans-serif';

export const cellW = res => (res === 8 ? S : S / 2);
const f = n => Math.round(n * 100) / 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function svg(h, body, cls = '') {
  return `<svg class="blk ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE_W} ${f(h)}" font-family="${FONT}">${body}</svg>`;
}
function line(x1, y1, x2, y2, w) {
  return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#000" stroke-width="${f(w * 1000) / 1000}"/>`;
}
function text(x, y, t, size, opts = {}) {
  const a = opts.anchor ? ` text-anchor="${opts.anchor}"` : '';
  const b = opts.bold ? ' font-weight="bold"' : '';
  const ff = opts.family ? ` font-family="${opts.family}"` : '';
  return `<text x="${f(x)}" y="${f(y)}" font-size="${f(size)}"${a}${b}${ff}>${esc(t)}</text>`;
}

function arrow(cx, top, bottom, dir, sw, hw) {
  const head = Math.min(1.2, (bottom - top) * 0.4);
  if (dir === 'down') {
    return line(cx, top, cx, bottom - head * 0.5, sw) +
      `<path d="M${f(cx - hw)} ${f(bottom - head)} L${f(cx + hw)} ${f(bottom - head)} L${f(cx)} ${f(bottom)} Z"/>`;
  }
  return line(cx, top + head * 0.5, cx, bottom, sw) +
    `<path d="M${f(cx - hw)} ${f(top + head)} L${f(cx + hw)} ${f(top + head)} L${f(cx)} ${f(top)} Z"/>`;
}

// Inhoud van een ingevuld vakje in de lege rij: ↓ ↑ x, > voor accent, stippelrand als onzeker.
export function fillCellSvg(cell, x, y, res) {
  const w = cellW(res), cx = x + w / 2;
  const narrow = res === 16;
  let out = '';
  if (cell.u) {
    out += `<rect class="uncertain" x="${f(x + 0.35)}" y="${f(y + 0.35)}" width="${f(w - 0.7)}" height="${f(S - 0.7)}" fill="none" stroke="#e08a00" stroke-width="0.25" stroke-dasharray="0.6 0.45"/>`;
  }
  const top = y + 2.0, bot = y + S - 0.6;
  if (cell.a && cell.d) {
    const aw = narrow ? 1.2 : 1.5, ah = 0.9, ay = y + 1.05;
    out += `<path d="M${f(cx - aw / 2)} ${f(ay - ah / 2)} L${f(cx + aw / 2)} ${f(ay)} L${f(cx - aw / 2)} ${f(ay + ah / 2)}" stroke="#000" stroke-width="0.22" fill="none"/>`;
  }
  if (cell.d === 'down' || cell.d === 'up') out += arrow(cx, top, bot, cell.d, 0.28, narrow ? 0.55 : 0.7);
  if (cell.d === 'mute') {
    const h = narrow ? 0.9 : 1.2, cy = (top + bot) / 2;
    out += `<path d="M${f(cx - h)} ${f(cy - h)} L${f(cx + h)} ${f(cy + h)} M${f(cx + h)} ${f(cy - h)} L${f(cx - h)} ${f(cy + h)}" stroke="#000" stroke-width="0.32" fill="none"/>`;
  }
  return out;
}

// Kop: titel en BPM, Feel en Capo.
function renderHead(song) {
  const fs = 10 * PT, y1 = 4.6, y2 = 10.9;
  const xLab = PAGE_W - 30, xVal = PAGE_W - 16;
  let b = '';
  b += song.title ? text(0, y1, song.title, fs, { bold: true }) : text(0, y1, '.'.repeat(52), fs);
  b += text(xLab, y1, 'BPM:', fs, { bold: true }) + text(xVal, y1, String(song.bpm), fs);
  b += text(0, y2, 'Feel:', fs, { bold: true });
  const box = (x, on) => `<rect x="${f(x)}" y="${f(y2 - 2.45)}" width="2.5" height="2.5" fill="none" stroke="#000" stroke-width="0.2"/>` +
    (on ? `<path d="M${f(x + 0.5)} ${f(y2 - 1.2)} L${f(x + 1.1)} ${f(y2 - 0.45)} L${f(x + 2.1)} ${f(y2 - 2.1)}" stroke="#000" stroke-width="0.35" fill="none"/>` : '');
  b += box(10.2, song.feel === 'recht') + text(13.6, y2, 'recht', fs);
  b += box(27.6, song.feel === 'shuffle') + text(31.0, y2, 'shuffle / swing', fs);
  b += text(xLab, y2, 'Capo:', fs, { bold: true }) + text(xVal, y2, song.capo || '...', fs);
  return svg(12.7, b, 'blk-head');
}

// Alleen de naam op een lijntje (herhaling van een eerder deel).
function renderName(name) {
  const y0 = GAP;
  const b = text(0, y0 + S - 0.7, name, 8 * PT) + line(0, y0 + S, L, y0 + S, 0.5 * PT);
  return svg(y0 + S + 0.3, b, 'blk-name');
}

// Gebalkte noten boven één maat, stok recht onder het pijltje.
function notes(x0, y, cpb, group, res, w) {
  let out = '';
  const headY = y + NOTES_H - 0.75, beamY = y + 0.35;
  const rx = res === 8 ? 0.68 : 0.55, ry = rx * 0.68;
  for (let i = 0; i < cpb; i++) {
    const sx = x0 + i * w + w / 2;
    const hx = sx - rx * 0.9;
    out += `<ellipse cx="${f(hx)}" cy="${f(headY)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(-22 ${f(hx)} ${f(headY)})"/>`;
    out += line(sx, headY - 0.15, sx, beamY, 0.13);
  }
  for (let g = 0; g < cpb; g += group) {
    const xa = x0 + g * w + w / 2 - 0.07, xb = x0 + (g + group - 1) * w + w / 2 + 0.07;
    out += `<rect x="${f(xa)}" y="${f(beamY)}" width="${f(xb - xa)}" height="0.45"/>`;
    if (res === 16) out += `<rect x="${f(xa)}" y="${f(beamY + 0.8)}" width="${f(xb - xa)}" height="0.45"/>`;
  }
  return out;
}

// Eén grid-regel van een deel.
function renderGrid(song, blk) {
  const { ts, res } = song;
  const { part } = blk;
  const cpb = cellsPerBar(ts, res);
  const labels = countLabels(ts, res);
  const group = beamGroupSize(ts, res);
  const w = cellW(res);
  const N = blk.bars.length * cpb;
  const x0 = L, xE = L + N * w;
  const extra = blk.firstGrid ? ARROW_H + NOTES_H : 0;
  const yC = GAP + extra, yT = yC + S, yF = yT + S, yB = yF + S;
  const rep = part.times > 1;
  const xOf = i => x0 + i * w;

  let bg = '', grid = '', fg = '', hits = '';

  // grijs op de tel in tellenrij en lege rij
  for (let i = 0; i < N; i++) {
    if (!isBeatLabel(labels[i % cpb])) continue;
    bg += `<rect x="${f(xOf(i))}" y="${f(yT)}" width="${f(w)}" height="${f(2 * S)}" fill="${GREY}"/>`;
  }
  // rijlijnen
  for (const y of [yC, yT, yF, yB]) grid += line(x0, y, xE, y, THIN);
  // vakjeslijnen, dik vóór elke 1
  for (let i = 0; i <= N; i++) {
    grid += line(xOf(i), yC, xOf(i), yB, (i % cpb === 0 && i < N) ? BAR : THIN);
  }

  blk.bars.forEach((barInPart, bi) => {
    for (let j = 0; j < cpb; j++) {
      const i = bi * cpb + j;
      const x = xOf(i), cx = x + w / 2;
      const idx = barInPart * cpb + j;
      const chord = (song.chords[part.id] || [])[idx];
      if (chord) fg += text(x + 0.45, yC + S - 1.45, chord, 10 * PT, { bold: true });
      fg += text(cx, yT + S / 2 + 0.68, labels[j], 5.5 * PT, { anchor: 'middle', bold: isBeatLabel(labels[j]) });
      const cell = (song.cells[part.id] || [])[idx];
      if (cell) fg += fillCellSvg(cell, x, yF, res);
      hits += `<rect class="hit hit-chord" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yC)}" width="${f(w)}" height="${f(S)}"/>`;
      hits += `<rect class="hit hit-fill" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yF)}" width="${f(w)}" height="${f(S)}"/>`;
    }
  });

  // pijltjes en noten boven de allereerste maat
  if (blk.firstGrid) {
    const ya = GAP;
    for (let j = 0; j < cpb; j++) {
      const cx = xOf(j) + w / 2;
      fg += arrow(cx, ya + 0.5, ya + ARROW_H - 0.4, j % 2 === 0 ? 'down' : 'up', 0.13, 0.42);
    }
    fg += notes(x0, ya + ARROW_H, cpb, group, res, w);
  }

  // deelnaam links naast de akkoordrij, op een lijntje
  if (blk.firstRow) {
    fg += text(0, yT - 0.7, part.name, 8 * PT) + line(0, yT, L, yT, 0.5 * PT);
  }

  // maatsoort bij het eerste grid
  if (blk.firstGrid) {
    const [num, den] = ts.split('/');
    const cx = rep && blk.firstRow ? L - 6.2 : L - 3.6;
    const serif = 'Georgia, "Times New Roman", serif';
    fg += text(cx, yT + S - 0.9, num, 6.3, { anchor: 'middle', bold: true, family: serif });
    fg += text(cx, yF + S - 0.9, den, 6.3, { anchor: 'middle', bold: true, family: serif });
  }

  // herhalingstekens
  if (rep && blk.firstRow) {
    fg += line(x0 - 3.0, yT, x0 - 3.0, yB, 0.5) + line(x0 - 2.25, yT, x0 - 2.25, yB, 0.13);
    fg += dot(x0 - 1.4, yF - 1.4) + dot(x0 - 1.4, yF + 1.4);
    fg += text(PAGE_W, yT - 0.7, `${part.times} x`, 8 * PT, { anchor: 'end' });
  }
  if (rep && blk.lastRow) {
    fg += dot(xE + 5.2, yF - 1.4) + dot(xE + 5.2, yF + 1.4);
    fg += line(xE + 5.95, yT, xE + 5.95, yB, 0.13) + line(xE + 6.45, yT, xE + 6.45, yB, 0.5);
  }

  return svg(yB + 0.3,
    `<g class="bg">${bg}</g><g class="grid">${grid}</g><g class="fg">${fg}</g><g class="hits">${hits}</g>`,
    'blk-grid');
}
const dot = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="0.38"/>`;

// Hele blad.
export function renderSheet(song) {
  const blocks = layoutBlocks(song);
  const parts = [`<div class="blk-wrap">${renderHead(song)}</div>`];
  for (const b of blocks) {
    parts.push(`<div class="blk-wrap">${b.type === 'grid' ? renderGrid(song, b) : renderName(b.name)}</div>`);
  }
  return parts.join('');
}
