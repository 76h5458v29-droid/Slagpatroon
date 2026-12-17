// Tekent het slagpatroon als SVG, één SVG per regel. Eenheden in mm,
// zodat scherm en afdruk (A4 staand) dezelfde opmaak hebben.
import {
  cellsPerBar, countLabels, isBeatLabel, habitDir, beamGroupSize, layoutLines,
} from './model.js';

export const PAGE_W = 190;          // bruikbare breedte A4 staand (10 mm marge)
const GUTTER = 9;                   // linkerkantlijn voor de maatsoort
const COLS = 32;                    // vakjes per regel (4/4)
export const CW = (PAGE_W - GUTTER) / COLS; // breedte van één vakje

const ROW = { name: 4.5, chord: 5, arrow: 4, notation: 7.5, count: 4, bottom: 1.5 };
const THIN = 0.15, THICK = 0.6;
const SHADE = '#e3e3e3';

export function lineHeight(res) {
  return ROW.name + ROW.chord + ROW.arrow + ROW.notation + ROW.count + fillHeight(res) + ROW.bottom;
}
// 8e: vierkant vakje, 16e: twee keer zo hoog als breed.
function fillHeight(res) { return res === 8 ? CW : CW * 2; }

const f = n => Math.round(n * 100) / 100;

function arrowPath(cx, top, bottom, dir, sw) {
  const head = Math.min(1.3, (bottom - top) * 0.4);
  const hw = head * 0.6;
  if (dir === 'down') {
    return `<line x1="${f(cx)}" y1="${f(top)}" x2="${f(cx)}" y2="${f(bottom - head * 0.6)}" stroke="#000" stroke-width="${sw}"/>` +
      `<path d="M${f(cx - hw)} ${f(bottom - head)} L${f(cx + hw)} ${f(bottom - head)} L${f(cx)} ${f(bottom)} Z" fill="#000"/>`;
  }
  return `<line x1="${f(cx)}" y1="${f(top + head * 0.6)}" x2="${f(cx)}" y2="${f(bottom)}" stroke="#000" stroke-width="${sw}"/>` +
    `<path d="M${f(cx - hw)} ${f(top + head)} L${f(cx + hw)} ${f(top + head)} L${f(cx)} ${f(top)} Z" fill="#000"/>`;
}

function muteMark(cx, cy, size, sw) {
  const h = size / 2;
  return `<path d="M${f(cx - h)} ${f(cy - h)} L${f(cx + h)} ${f(cy + h)} M${f(cx + h)} ${f(cy - h)} L${f(cx - h)} ${f(cy + h)}" stroke="#000" stroke-width="${sw}" fill="none"/>`;
}

function accentMark(cx, cy, w, h, sw) {
  return `<path d="M${f(cx - w / 2)} ${f(cy - h / 2)} L${f(cx + w / 2)} ${f(cy)} L${f(cx - w / 2)} ${f(cy + h / 2)}" stroke="#000" stroke-width="${sw}" fill="none" stroke-linejoin="miter"/>`;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Inhoud van een ingevuld vakje (richting, gedempt, accent, onzeker).
export function fillCellSvg(cell, x, y, res) {
  const h = fillHeight(res);
  const cx = x + CW / 2;
  let out = '';
  if (cell.u) {
    out += `<rect class="uncertain" x="${f(x + 0.5)}" y="${f(y + 0.5)}" width="${f(CW - 1)}" height="${f(h - 1)}" fill="none" stroke="#e08a00" stroke-width="0.3" stroke-dasharray="0.8 0.6"/>`;
  }
  // verdeling: accent bovenin, teken eronder
  const accH = res === 8 ? 1.1 : 1.6;
  const accY = y + (res === 8 ? 1.15 : 2.2);
  const symTop = y + (res === 8 ? 2.2 : 4.0);
  const symBot = y + h - (res === 8 ? 0.7 : 1.4);
  if (cell.a && cell.d) out += accentMark(cx, accY, res === 8 ? 1.6 : 2.0, accH, 0.3);
  if (cell.d === 'down' || cell.d === 'up') out += arrowPath(cx, symTop, symBot, cell.d, 0.35);
  if (cell.d === 'mute') out += muteMark(cx, (symTop + symBot) / 2, Math.min(2.6, symBot - symTop), 0.4);
  return out;
}

// Eén regel als SVG-tekst.
export function renderLine(song, line, lineIndex, isLastLine) {
  const { ts, res } = song;
  const cpb = cellsPerBar(ts, res);
  const labels = countLabels(ts, res);
  const group = beamGroupSize(ts, res);
  const fillH = fillHeight(res);
  const H = lineHeight(res);
  const nCells = line.bars.length * cpb;

  const yChord = ROW.name;
  const yArrow = yChord + ROW.chord;
  const yNot = yArrow + ROW.arrow;
  const yCount = yNot + ROW.notation;
  const yFill = yCount + ROW.count;
  const yEnd = yFill + fillH;
  const xOf = i => GUTTER + i * CW;
  const xEnd = xOf(nCells);

  let bg = '', grid = '', content = '', hits = '', marks = '';

  // achtergrond op de tel
  for (let i = 0; i < nCells; i++) {
    if (!isBeatLabel(labels[i % cpb])) continue;
    const x = f(xOf(i)), w = f(CW);
    for (const [y, h] of [[yChord, ROW.chord], [yArrow, ROW.arrow], [yCount, ROW.count], [yFill, fillH]]) {
      bg += `<rect x="${x}" y="${f(y)}" width="${w}" height="${f(h)}" fill="${SHADE}"/>`;
    }
  }

  // horizontale lijnen van de vakjesrijen
  for (const [y1, y2] of [[yChord, yNot], [yCount, yEnd]]) {
    const ys = y1 === yChord ? [yChord, yArrow, yNot] : [yCount, yFill, yEnd];
    for (const y of ys) grid += `<line x1="${f(GUTTER)}" y1="${f(y)}" x2="${f(xEnd)}" y2="${f(y)}" stroke="#000" stroke-width="${THIN}"/>`;
  }
  // dunne verticale lijnen per vakje
  for (let i = 1; i < nCells; i++) {
    if (i % cpb === 0) continue;
    const x = f(xOf(i));
    grid += `<line x1="${x}" y1="${f(yChord)}" x2="${x}" y2="${f(yNot)}" stroke="#000" stroke-width="${THIN}"/>`;
    grid += `<line x1="${x}" y1="${f(yCount)}" x2="${x}" y2="${f(yEnd)}" stroke="#000" stroke-width="${THIN}"/>`;
  }

  line.bars.forEach((bar, bi) => {
    const { part, partIndex, barInPart } = bar;
    const x0 = xOf(bi * cpb);
    const x1 = xOf((bi + 1) * cpb);

    // maatstreep (dik) voor elke 1
    grid += `<line x1="${f(x0)}" y1="${f(yChord)}" x2="${f(x0)}" y2="${f(yEnd)}" stroke="#000" stroke-width="${THICK}"/>`;

    // naam van het deel boven de regel waar het begint
    if (barInPart === 0) {
      const off = (part.times > 1 && partIndex > 0) ? 1.8 : 0.3;
      content += `<text x="${f(x0 + off)}" y="${f(ROW.name - 1.1)}" font-size="3.2" font-weight="bold">${esc(part.name || 'Deel ' + (partIndex + 1))}</text>`;
      // '… x' rechts boven het stuk van dit deel op deze regel
      if (part.times > 1) {
        let lastBi = bi;
        while (lastBi + 1 < line.bars.length && line.bars[lastBi + 1].part === part) lastBi++;
        content += `<text x="${f(xOf((lastBi + 1) * cpb) - 0.4)}" y="${f(ROW.name - 1.1)}" font-size="3.2" text-anchor="end">${part.times} x</text>`;
      }
      // ||: aan het begin van een herhaald deel (niet het eerste deel)
      if (part.times > 1 && partIndex > 0) marks += repeatStart(x0, yChord, yEnd, yFill, fillH);
    }
    // :|| aan het eind van een herhaald deel
    if (part.times > 1 && barInPart === part.bars - 1) marks += repeatEnd(x1, yChord, yEnd, yFill, fillH);

    for (let j = 0; j < cpb; j++) {
      const i = bi * cpb + j;
      const x = xOf(i);
      const cx = x + CW / 2;
      const label = labels[j];
      const idx = barInPart * cpb + j;

      // akkoord
      const chord = (song.chords[part.id] || [])[idx] || '';
      if (chord) content += `<text x="${f(x + (j === 0 ? 0.8 : 0.4))}" y="${f(yChord + ROW.chord - 1.4)}" font-size="3.1">${esc(chord)}</text>`;

      // vaste pijltjesrij
      content += arrowPath(cx, yArrow + 0.6, yArrow + ROW.arrow - 0.6, habitDir(label), 0.25);

      // tellen
      content += `<text x="${f(cx)}" y="${f(yCount + ROW.count - 1.05)}" font-size="2.9" text-anchor="middle">${esc(label)}</text>`;

      // ingevuld vakje
      const cell = (song.cells[part.id] || [])[idx];
      if (cell) content += fillCellSvg(cell, x, yFill, res);

      // klikvlakken
      hits += `<rect class="hit hit-chord" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yChord)}" width="${f(CW)}" height="${f(ROW.chord)}"/>`;
      hits += `<rect class="hit hit-fill" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yFill)}" width="${f(CW)}" height="${f(fillH)}"/>`;
    }

    // ritmenotatie: gebalkte noten
    content += notation(x0, yNot, cpb, group, res);
  });

  // slotstreep van de regel
  if (isLastLine) {
    grid += `<line x1="${f(xEnd - 1.1)}" y1="${f(yChord)}" x2="${f(xEnd - 1.1)}" y2="${f(yEnd)}" stroke="#000" stroke-width="${THIN * 2}"/>`;
    grid += `<line x1="${f(xEnd - 0.45)}" y1="${f(yChord)}" x2="${f(xEnd - 0.45)}" y2="${f(yEnd)}" stroke="#000" stroke-width="0.9"/>`;
  } else {
    grid += `<line x1="${f(xEnd)}" y1="${f(yChord)}" x2="${f(xEnd)}" y2="${f(yEnd)}" stroke="#000" stroke-width="${THICK}"/>`;
  }

  // maatsoort alleen bij het eerste grid
  if (lineIndex === 0) {
    const [num, den] = ts.split('/');
    const cx = GUTTER / 2;
    content += `<text x="${f(cx)}" y="${f(yNot + 5)}" font-size="5" font-weight="bold" text-anchor="middle">${num}</text>`;
    content += `<text x="${f(cx)}" y="${f(yNot + 10.2)}" font-size="5" font-weight="bold" text-anchor="middle">${den}</text>`;
  }

  return `<svg class="line-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE_W} ${f(H)}" data-line="${lineIndex}">` +
    `<g class="bg">${bg}</g><g class="grid">${grid}</g><g class="content">${content}</g><g class="marks">${marks}</g><g class="hits">${hits}</g></svg>`;
}

function repeatStart(x, yTop, yBot, yFill, fillH) {
  return `<line x1="${f(x + 0.3)}" y1="${f(yTop)}" x2="${f(x + 0.3)}" y2="${f(yBot)}" stroke="#000" stroke-width="0.9"/>` +
    `<line x1="${f(x + 1.0)}" y1="${f(yTop)}" x2="${f(x + 1.0)}" y2="${f(yBot)}" stroke="#000" stroke-width="${THIN * 2}"/>` +
    dots(x + 1.6, yFill, fillH);
}
function repeatEnd(x, yTop, yBot, yFill, fillH) {
  return `<line x1="${f(x - 0.3)}" y1="${f(yTop)}" x2="${f(x - 0.3)}" y2="${f(yBot)}" stroke="#000" stroke-width="0.9"/>` +
    `<line x1="${f(x - 1.0)}" y1="${f(yTop)}" x2="${f(x - 1.0)}" y2="${f(yBot)}" stroke="#000" stroke-width="${THIN * 2}"/>` +
    dots(x - 1.6, yFill, fillH);
}
function dots(x, yFill, fillH) {
  return `<circle cx="${f(x)}" cy="${f(yFill + fillH * 0.33)}" r="0.4" fill="#000"/>` +
    `<circle cx="${f(x)}" cy="${f(yFill + fillH * 0.67)}" r="0.4" fill="#000"/>`;
}

// Gebalkte noten voor één maat.
function notation(x0, yNot, cpb, group, res) {
  let out = '';
  const headY = yNot + ROW.notation - 1.5;
  const beamY = yNot + 1.0;
  const stemX = i => x0 + i * CW + CW / 2 + 0.78;
  for (let i = 0; i < cpb; i++) {
    const cx = x0 + i * CW + CW / 2;
    out += `<ellipse cx="${f(cx)}" cy="${f(headY)}" rx="0.95" ry="0.66" transform="rotate(-20 ${f(cx)} ${f(headY)})" fill="#000"/>`;
    out += `<line x1="${f(stemX(i))}" y1="${f(headY - 0.2)}" x2="${f(stemX(i))}" y2="${f(beamY)}" stroke="#000" stroke-width="0.16"/>`;
  }
  for (let g = 0; g < cpb; g += group) {
    const xa = stemX(g) - 0.08, xb = stemX(g + group - 1) + 0.08;
    out += `<rect x="${f(xa)}" y="${f(beamY)}" width="${f(xb - xa)}" height="0.6" fill="#000"/>`;
    if (res === 16) out += `<rect x="${f(xa)}" y="${f(beamY + 1.05)}" width="${f(xb - xa)}" height="0.6" fill="#000"/>`;
  }
  return out;
}

// Hele blad: titel plus alle regels.
export function renderSheet(song) {
  const lines = layoutLines(song);
  const svgs = lines.map((ln, i) => `<div class="line">${renderLine(song, ln, i, i === lines.length - 1)}</div>`);
  const title = song.title ? esc(song.title) : '<span class="placeholder">Zonder titel</span>';
  return `<header class="sheet-head"><h1>${title}</h1><div class="tempo">${song.bpm} BPM</div></header>` + svgs.join('');
}
