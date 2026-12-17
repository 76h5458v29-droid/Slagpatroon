// Tekent het blad als SVG volgens Instructies-slagpatroon-songvorm (17 dec 2026).
// Eenheden in mm; elk blok (kop, grid-regel, naamregel) is een eigen SVG met
// dezelfde breedte, zodat scherm en afdruk (A4 staand) gelijk zijn.
import {
  cellsPerBar, countLabels, isBeatLabel, beamGroupSize, layoutBlocks, paginate, parseChord,
} from './model.js?v=dev';
import { TS_DIGITS } from './glyphs.js?v=dev';
import { verdanaWidth } from './verdana.js?v=dev';

export const PAGE_W = 197;   // 21 cm min 2 × 0,65 cm marge
export const PAGE_H = 280;   // 29,7 cm min 1 cm boven en 0,7 cm onder
const PT = 0.3528;           // 1 pt in mm
const NAME_FS = 8 * PT;      // deelnaam en "2 x": 8 pt
const L = 12;                // linkerkolom (maatsoort, ‖:); de naam staat erboven
// Ruimte voor de naam als die niet naar rechts mag doorlopen (eerste grid met noten).
const NAME_MAX = L - 0.5;
const S = 5.57;              // hoogte van een rij; 8e-vakje vierkant
// Herhalingstekens (vanaf de rand van het grid): puntjes, dunne en dikke streep.
const REP = { dot: 2.03, thin: 2.71, thick: 3.32 };
const TOP_EXTRA = 7.3;       // ruimte voor pijltjes en noten boven de eerste maat
// Akkoord: grondtoon vet CHORD_FS; toevoeging en bastoon iets kleiner (CHORD_SUB).
// Zo gekozen dat 'F♯m' in één 8e-vakje (5,57 mm) past (gemeten in Verdana vet).
const CHORD_FS = 7 * PT, CHORD_SUB = 0.8, CHORD_PAD = 0.3;
const GAP = 5.0;             // ruimte tussen blokken (de deelnaam staat erin)
const THIN = 0.25 * PT;      // ¼ pt
const BAR = 1 * PT;          // 1 pt
const GREY = '#e6e6e6';
const PM_FS = 5.5 * PT;       // 'PM' in de palm-mute-rij
const BOLD_W = 1.1;          // breedte vet t.o.v. regular (schatting)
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

// Pijl zoals in het voorbeeld: rechte steel met open punt (twee schuine streepjes).
function arrow(cx, top, bottom, dir, sw = 0.21, hw = 0.74, hh = 0.88) {
  const tip = dir === 'down' ? bottom : top;
  const base = dir === 'down' ? bottom - hh : top + hh;
  return `<path d="M${f(cx)} ${f(top)} L${f(cx)} ${f(bottom)} M${f(cx - hw)} ${f(base)} L${f(cx)} ${f(tip)} L${f(cx + hw)} ${f(base)}" stroke="#000" stroke-width="${sw}" fill="none" stroke-linejoin="miter" stroke-miterlimit="10"/>`;
}

// Inhoud van een vakje in de onderste rij: ↓ ↑ x R of rustteken; > (accent) erboven,
// · (staccato) eronder; oranje stippelrand als onzeker.
export function fillCellSvg(cell, x, y, res) {
  const w = cellW(res), cx = x + w / 2;
  const narrow = res === 16;
  let out = '';
  if (cell.u) {
    out += `<rect class="uncertain" x="${f(x + 0.35)}" y="${f(y + 0.35)}" width="${f(w - 0.7)}" height="${f(S - 0.7)}" fill="none" stroke="#e08a00" stroke-width="0.25" stroke-dasharray="0.6 0.45"/>`;
  }
  const stroke = cell.d && cell.d !== 'rest';
  const stac = stroke && cell.s;
  const top = y + 2.0, bot = y + S - (stac ? 1.3 : 0.6);
  if (cell.a && stroke) {
    const aw = narrow ? 1.2 : 1.5, ah = 0.9, ay = y + 1.05;
    out += `<path d="M${f(cx - aw / 2)} ${f(ay - ah / 2)} L${f(cx + aw / 2)} ${f(ay)} L${f(cx - aw / 2)} ${f(ay + ah / 2)}" stroke="#000" stroke-width="0.22" fill="none"/>`;
  }
  if (stac) out += `<circle cx="${f(cx)}" cy="${f(y + S - 0.68)}" r="0.27"/>`;
  if (cell.d === 'down' || cell.d === 'up') out += arrow(cx, top, bot, cell.d, 0.21, narrow ? 0.6 : 0.74, 0.88);
  if (cell.d === 'mute') {
    const h = Math.min(narrow ? 0.9 : 1.2, (bot - top) / 2), cy = (top + bot) / 2;
    out += `<path d="M${f(cx - h)} ${f(cy - h)} L${f(cx + h)} ${f(cy + h)} M${f(cx + h)} ${f(cy - h)} L${f(cx - h)} ${f(cy + h)}" stroke="#000" stroke-width="0.32" fill="none"/>`;
  }
  if (cell.d === 'root') {
    const fs = (narrow ? 6 : 7.5) * PT;
    out += `<text x="${f(cx)}" y="${f(bot - 0.1)}" font-size="${f(fs)}" font-weight="bold" text-anchor="middle">R</text>`;
  }
  if (cell.d === 'rest') out += restSvg(cx, y + 1.3, y + S - 0.7, res);
  return out;
}

// Rustteken: 8e-rust (één vlag) of 16e-rust (twee vlaggen), schuine steel.
function restSvg(cx, top, bot, res) {
  const sx = cx + 0.5, ex = cx - 0.35;          // steel van rechtsboven naar linksonder
  const at = t => [sx + (ex - sx) * t, top + (bot - top) * t];
  let out = `<line x1="${f(sx)}" y1="${f(top)}" x2="${f(ex)}" y2="${f(bot)}" stroke="#000" stroke-width="0.2"/>`;
  const flag = t => {
    const [fx, fy] = at(t);
    const dx = fx - 1.05, dy = fy + 0.15;
    return `<circle cx="${f(dx)}" cy="${f(dy)}" r="0.36"/>` +
      `<path d="M${f(dx)} ${f(dy + 0.3)} Q${f(fx - 0.45)} ${f(fy + 0.55)} ${f(fx)} ${f(fy)}" stroke="#000" stroke-width="0.2" fill="none"/>`;
  };
  out += flag(0);
  if (res === 16) out += flag(0.38);
  return out;
}

// Hoogtes van de blokken in mm (gelijk aan de viewBox-hoogtes hieronder).
const HEAD_LH = 6.35, HEAD_Y1 = 4.6;
const HEAD_H = HEAD_Y1 + 2 * HEAD_LH + 2.1;
const PMH = 3.5;             // rij palm mute onder het grid
const gridH = firstGrid => GAP + (firstGrid ? TOP_EXTRA : 0) + 3 * S + PMH + 0.3;
const NAME_H = GAP + S;
export const blockHeight = blk => (blk.type === 'grid' ? gridH(blk.firstGrid) : NAME_H);

// Kop: titel en BPM, artiest en Capo, vakjes straight / shuffle / swing.
function renderHead(song, tpl = false) {
  const fs = 10 * PT, lh = HEAD_LH;
  const y1 = HEAD_Y1, y2 = y1 + lh, y3 = y2 + lh;
  const xLab = PAGE_W - 30, xVal = PAGE_W - 16;
  const dots = '.'.repeat(52);
  let b = '';
  b += song.title ? text(0, y1, song.title, fs, { bold: true }) : text(0, y1, dots, fs);
  b += text(xLab, y1, 'BPM:', fs, { bold: true }) + text(xVal, y1, tpl ? '........' : String(song.bpm), fs);
  b += song.artist ? text(0, y2, song.artist, fs) : text(0, y2, dots, fs);
  b += text(xLab, y2, 'Capo:', fs, { bold: true }) + text(xVal, y2, song.capo || '...', fs);
  const box = (x, on) => `<rect x="${f(x)}" y="${f(y3 - 2.45)}" width="2.5" height="2.5" fill="none" stroke="#000" stroke-width="0.2"/>` +
    (on ? `<path d="M${f(x + 0.5)} ${f(y3 - 1.2)} L${f(x + 1.1)} ${f(y3 - 0.45)} L${f(x + 2.1)} ${f(y3 - 2.1)}" stroke="#000" stroke-width="0.35" fill="none"/>` : '');
  // rechts uitgelijnd op de paginarand (breedte geschat met Verdana), zelfde onderlinge afstanden
  const x0 = PAGE_W - (24.2 + verdanaWidth('shuffle / swing', fs));
  b += box(x0, song.feel === 'straight') + text(x0 + 3.4, y3, 'straight', fs);
  b += box(x0 + 20.8, song.feel === 'shuffle') + text(x0 + 24.2, y3, 'shuffle / swing', fs);
  return svg(HEAD_H, b, 'blk-head');
}

// 'Repeat of': alleen de naam op een lijntje, bij meer keer "2 x" erachter.
function renderName(blk) {
  // lijntje op dezelfde plek als bij een grid (bovenkant akkoordrij), daaronder één
  // rij ruimte, zodat naamregels en grids hetzelfde ritme houden
  const y = GAP;
  // 'Verse 2 2x (= Verse 1)': 2x vet; één <text> met tspans, zodat de spaties kloppen
  let t = esc(blk.label);
  if (blk.times > 1) t += ` <tspan font-weight="bold">${blk.times}x</tspan>`;
  if (blk.ref) t += ` (${esc(blk.ref)})`;
  const b = `<text x="0" y="${f(y - 0.95)}" font-size="${f(NAME_FS)}" xml:space="preserve">${t}</text>` + line(0, y, L, y, 0.5 * PT);
  return svg(NAME_H, b, 'blk-name');
}

// Deelnaam (8 pt) op een lijntje op hoogte y; het lijntje sluit aan op de bovenste
// lijn van de akkoordrij. Een lange naam loopt naar rechts door; met fit=true krimpt
// hij horizontaal tot hij in L past (breedte geschat met Verdana).
function label(name, y, fit) {
  const squeeze = fit && verdanaWidth(name, NAME_FS) > NAME_MAX
    ? ` textLength="${f(NAME_MAX)}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<text x="0" y="${f(y - 0.95)}" font-size="${f(NAME_FS)}"${squeeze}>${esc(name)}</text>` +
    line(0, y, L, y, 0.5 * PT);
}

// Gebalkte noten boven één maat zoals in het voorbeeld: stok recht onder het
// pijltje, kop als schuin streepje links onderaan, balk(en) bovenaan.
// y = bovenkant van het grid.
function notes(x0, y, cpb, group, res, w) {
  let out = '';
  const beamTop = y - 3.94, BEAM = 0.38, stemBot = y - 1.6;
  for (let i = 0; i < cpb; i++) {
    const sx = x0 + i * w + w / 2;
    out += line(sx, beamTop, sx, stemBot + 0.12, 0.14);
    out += `<path d="M${f(sx + 0.05)} ${f(stemBot)} L${f(sx - 1.15)} ${f(y - 0.78)}" stroke="#000" stroke-width="0.32" fill="none"/>`;
  }
  for (let g = 0; g < cpb; g += group) {
    const xa = x0 + g * w + w / 2 - 0.07, xb = x0 + (g + group - 1) * w + w / 2 + 0.07;
    out += `<rect x="${f(xa)}" y="${f(beamTop)}" width="${f(xb - xa)}" height="${BEAM}"/>`;
    if (res === 16) out += `<rect x="${f(xa)}" y="${f(beamTop + 0.72)}" width="${f(xb - xa)}" height="${BEAM}"/>`;
  }
  return out;
}

// Maatsoortcijfer (vet, met schreef) gecentreerd op cx, bovenkant op top, hoogte h.
function tsDigit(ch, cx, top, h) {
  const g = TS_DIGITS[ch]; const ref = TS_DIGITS['4'];
  if (!g) return '';
  const k = h / (ref.yMax - ref.yMin);
  const tx = cx - ((g.xMin + g.xMax) / 2) * k;
  const ty = top + ref.yMax * k;
  return `<path transform="translate(${f(tx)} ${f(ty)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${g.d}"/>`;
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
  const extra = blk.firstGrid ? TOP_EXTRA : 0;
  const yC = GAP + extra, yT = yC + S, yF = yT + S, yB = yF + S, yP = yB + PMH;
  const rep = part.times > 1 || Boolean(part.xText);
  const xOf = i => x0 + i * w;

  let bg = '', grid = '', fg = '', hits = '';

  // grijs op de tel in tellenrij en lege rij
  for (let i = 0; i < N; i++) {
    if (!isBeatLabel(labels[i % cpb])) continue;
    bg += `<rect x="${f(xOf(i))}" y="${f(yT)}" width="${f(w)}" height="${f(2 * S)}" fill="${GREY}"/>`;
  }
  // rijlijnen
  for (const y of [yC, yT, yF, yB, yP]) grid += line(x0, y, xE, y, THIN);
  // vakjeslijnen, dik vóór elke 1
  for (let i = 0; i <= N; i++) {
    grid += line(xOf(i), yC, xOf(i), yP, (i % cpb === 0 && i < N) ? BAR : THIN);
  }

  blk.bars.forEach((barInPart, bi) => {
    for (let j = 0; j < cpb; j++) {
      const i = bi * cpb + j;
      const x = xOf(i), cx = x + w / 2;
      const idx = barInPart * cpb + j;
      fg += text(cx, yT + S / 2 + 0.68, labels[j], 6 * PT, { anchor: 'middle', bold: isBeatLabel(labels[j]) });
      const cell = (song.cells[part.id] || [])[idx];
      if (cell) fg += fillCellSvg(cell, x, yF, res);
      hits += `<rect class="hit hit-chord" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yC)}" width="${f(w)}" height="${f(S)}"/>`;
      hits += `<rect class="hit hit-fill" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yF)}" width="${f(w)}" height="${f(S)}"/>`;
      hits += `<rect class="hit hit-pm" data-part="${part.id}" data-i="${idx}" x="${f(x)}" y="${f(yB)}" width="${f(w)}" height="${f(PMH)}"/>`;
    }
  });

  // akkoorden: mogen doorlopen over volgende lege akkoordvakjes in deze regel; staat
  // er al een akkoord (of eindigt de regel), dan kleiner tot het past
  const chordAt = [];
  blk.bars.forEach((barInPart, bi) => {
    for (let j = 0; j < cpb; j++) {
      const c = (song.chords[part.id] || [])[barInPart * cpb + j];
      if (c) chordAt.push({ i: bi * cpb + j, c });
    }
  });
  chordAt.forEach(({ i, c }, k) => {
    const xEnd = k + 1 < chordAt.length ? xOf(chordAt[k + 1].i) : xE;
    fg += chordSvg(c, xOf(i) + CHORD_PAD, yC, xEnd - xOf(i) - CHORD_PAD - 0.2);
  });

  // palm mute: 'PM' bij het eerste vakje van een reeks, stippellijn tot het laatste, '|' aan het eind
  const pmOn = i => { const bi = Math.floor(i / cpb); const c = (song.cells[part.id] || [])[blk.bars[bi] * cpb + (i % cpb)]; return Boolean(c && c.pm); };
  for (let i = 0; i < N; i++) {
    if (!pmOn(i) || (i > 0 && pmOn(i - 1))) continue;
    let j = i; while (j + 1 < N && pmOn(j + 1)) j++;
    const yt = yB + PMH / 2 + 0.75, xs = xOf(i) + 0.35, xe = xOf(j + 1) - 0.35;
    fg += text(xs, yt, 'PM', PM_FS, { bold: true });
    const xl = xs + verdanaWidth('PM', PM_FS) * 1.09 + 0.5;
    if (j > i && xe - xl > 0.6) {
      fg += `<line x1="${f(xl)}" y1="${f(yB + PMH / 2)}" x2="${f(xe)}" y2="${f(yB + PMH / 2)}" stroke="#000" stroke-width="0.2" stroke-dasharray="0.6 0.5"/>`;
      fg += line(xe, yB + 0.8, xe, yB + PMH - 0.8, 0.25);
    }
  }

  // pijltjes en noten boven de allereerste maat
  if (blk.firstGrid) {
    for (let j = 0; j < cpb; j++) {
      const cx = xOf(j) + w / 2;
      fg += arrow(cx, yC - 6.98, yC - 5.25, j % 2 === 0 ? 'down' : 'up');
    }
    fg += notes(x0, yC, cpb, group, res, w);
  }

  // deelnaam links naast de akkoordrij, op een lijntje
  // deelnaam op het lijntje van de bovenkant van de akkoordrij; bij het eerste grid
  // (pijltjes en noten erboven) krimpen tot binnen L
  if (blk.firstRow) fg += label(blk.label, yC, blk.firstGrid);

  // maatsoort bij het eerste grid
  if (blk.firstGrid) {
    const [num, den] = ts.split('/');
    const cx = x0 - 5.55, h = 3.65;
    fg += tsDigit(num, cx, yT + 1.35, h) + tsDigit(den, cx, yB - 1.35 - h, h);
  }

  // herhalingstekens: ‖: links van de eerste regel, :‖ rechts van de laatste (gespiegeld)
  const yBot = yB - 0.6;
  if (rep && blk.firstRow) {
    fg += line(x0 - REP.thick, yT, x0 - REP.thick, yBot, 0.38) + line(x0 - REP.thin, yT, x0 - REP.thin, yBot, 0.17);
    fg += dot(x0 - REP.dot, yF - 1.42) + dot(x0 - REP.dot, yF + 1.42);
  }
  if (rep && blk.lastRow) {
    fg += dot(xE + REP.dot, yF - 1.42) + dot(xE + REP.dot, yF + 1.42);
    fg += line(xE + REP.thin, yT, xE + REP.thin, yBot, 0.17) + line(xE + REP.thick, yT, xE + REP.thick, yBot, 0.38);
    // aantal boven het teken; past het niet binnen de pagina, dan naar links
    // Past het niet binnen 197 mm, dan rechts uitlijnen op de paginarand en zo nodig
    // kleiner (tot 6 pt), zodat het hooguit 1 mm boven het laatste vakje uitsteekt.
    // vet en zonder spatie: "2x"; vet is ca. 10% breder dan de Verdana-tabel
    const t = part.xText || `${part.times}x`;
    const wOf = size => verdanaWidth(t, size) * BOLD_W;
    let fs = NAME_FS;
    const room = PAGE_W - xE + 1.0;
    if (wOf(fs) > room) fs = Math.max(6 * PT, fs * room / wOf(fs));
    const right = Math.min(xE + (REP.dot + REP.thick) / 2 + wOf(fs) / 2, PAGE_W);
    fg += text(right, yT - 0.97, t, fs, { anchor: 'end', bold: true });
  }

  return svg(gridH(blk.firstGrid),
    `<g class="bg">${bg}</g><g class="grid">${grid}</g><g class="fg">${fg}</g><g class="hits">${hits}</g>`,
    'blk-grid');
}
// Geschatte breedte (mm) van vette tekst: Verdana-tabel × 1,09; ♯ 0,50 em, ♭ 0,47 em.
function boldWidth(t, size) {
  let w = 0;
  for (const ch of t) w += ch === '♯' ? 0.5 * size : ch === '♭' ? 0.47 * size : verdanaWidth(ch, size) * 1.09;
  return w;
}
// Akkoord in de akkoordrij vanaf x, maximaal room mm breed.
function chordSvg(str, x, yC, room) {
  const { root, ext, bass } = parseChord(str);
  const rest = ext + (bass ? '/' + bass : '');
  let fr = CHORD_FS, fe = CHORD_FS * CHORD_SUB;
  const w = boldWidth(root, fr) + boldWidth(rest, fe);
  if (w > room) { const k = room / w; fr *= k; fe *= k; } // kleiner tot het past
  const y = yC + S / 2 + fr * 0.36; // grondtoon verticaal gecentreerd
  return `<text class="chord" x="${f(x)}" y="${f(y)}" font-weight="bold"><tspan font-size="${f(fr)}">${esc(root)}</tspan>` +
    (rest ? `<tspan font-size="${f(fe)}">${esc(rest)}</tspan>` : '') + '</text>';
}

const dot = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="0.235"/>`;

// Hele blad.
// blankHead: kop met puntjes in plaats van BPM (voor het voorbeeld).
export function renderSheet(song, { blankHead = false } = {}) {
  return blocksHtml(song, layoutBlocks(song), blankHead);
}

// Verdeelt de blokken over A4-pagina's (kop alleen op pagina 1). Elke pagina is een
// eigen container; in de afdruk volgt na elke pagina behalve de laatste een
// paginagrens. Het paginanummer staat er alleen op het scherm onder.
export function pagesOf(blocks) {
  return paginate([HEAD_H, ...blocks.map(blockHeight)], PAGE_H);
}

function blocksHtml(song, blocks, tpl) {
  const html = [renderHead(song, tpl), ...blocks.map(b => (b.type === 'grid' ? renderGrid(song, b) : renderName(b)))];
  const pages = pagesOf(blocks);
  return pages.map((idx, n) =>
    `<div class="page${n === pages.length - 1 ? ' page-last' : ''}"><div class="page-inner">${idx.map(i => `<div class="blk-wrap">${html[i]}</div>`).join('')}</div></div>` +
    `<div class="page-no no-print">Page ${n + 1} / ${pages.length}</div>`).join('');
}

// Lege template om te printen: 8 grids van 4 maten. Grid 1-4: Intro, Verse, Chorus,
// Bridge; 5-8 een leeg lijntje. Grid 2-8 met ‖: :‖ en "... x".
export function renderTemplate(ts, res) {
  const song = { ts, res, title: '', artist: '', bpm: '', capo: '', feel: '', cells: {}, chords: {} };
  const names = ['Intro', 'Verse', 'Chorus', 'Bridge', '', '', '', ''];
  const blocks = names.map((name, n) => ({
    type: 'grid', label: name, partIndex: n, bars: [0, 1, 2, 3],
    part: { id: 't' + n, name, times: 1, xText: n > 0 ? '...x' : '' },
    firstRow: true, lastRow: true, firstGrid: n === 0,
  }));
  return blocksHtml(song, blocks, true);
}
