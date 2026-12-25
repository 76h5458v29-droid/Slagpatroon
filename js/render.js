// Tekent het blad als SVG volgens Instructies-slagpatroon-songvorm (17 dec 2026).
// Eenheden in mm; elk blok (kop, grid-regel, naamregel) is een eigen SVG met
// dezelfde breedte, zodat scherm en afdruk (A4 staand) gelijk zijn.
import { STRINGS, usedChords, gripFor } from './fingering.js?v=dev';
import {
  cellsPerBar, countLabels, isBeatLabel, beamGroupSize, layoutBlocks, paginate, parseChord, barsPerRow, shownGuideAt, restSigns, PICKUP, isSame, totalBars, endingRanges, defaultGuide, hasArrows,
} from './model.js?v=dev';
import { TS_DIGITS } from './glyphs.js?v=dev';
import { verdanaWidth } from './verdana.js?v=dev';
import { rcWidth, SHARP, FLAT, CAP } from './chordfont.js?v=dev';

export const PAGE_W = 197;   // 21 cm min 2 × 0,65 cm marge
export const PAGE_H = 280;   // 29,7 cm min 1 cm boven en 0,7 cm onder
const PT = 0.3528;           // 1 pt in mm
const NAME_FS = 8 * PT;      // deelnaam en "2 x": 8 pt
const L = 12;                // linkerkolom (maatsoort, ‖:); de naam staat erboven
// Ruimte voor de naam als die niet naar rechts mag doorlopen (eerste grid met noten).
const NAME_MAX = L - 0.5;
const S = 5.57;              // hoogte van een rij; 8e-vakje vierkant
// Herhalingstekens (vanaf de rand van het grid): puntjes, dunne en dikke streep.
// Herhalingsteken: even hoog als de eindstreep en met dezelfde dun + dik; de puntjes staan
// in het vakje van de tellenrij, 0,8 mm van de streep.
const REP_DOT = 0.8, REP_DY = 0.95, REP_R = 0.32;
const TOP_EXTRA = 7.3;       // ruimte voor noten en pijltjes boven de eerste maat
const ARROW_EXTRA = 2.2;     // extra ruimte boven een regel met alleen pijltjes
// Akkoord in Roboto Condensed Bold, krappe letterafstand (CHORD_LS em). CHORD_FS zo
// gekozen dat G♯m en Fmaj7 altijd in één 8e-vakje passen. ♯/♭ (Noto Music) klein en
// hoog direct tegen de grondtoon (CHORD_ACC); toevoeging en bastoon kleiner en hoog
// erachter (CHORD_SUP).
const CHORD_FS = 8.5 * PT, CHORD_SUP = 0.62, CHORD_ACC = 0.7, CHORD_LS = -0.03;
const CHORD_PADL = 0.15, CHORD_PADR = 0.15;
const CHORD_FONT = "'Roboto Condensed', 'Arial Narrow', sans-serif";
const MUSIC_FONT = "'Noto Music'";
const GAP = 5.0;             // ruimte tussen blokken (de deelnaam staat erin)
const THIN = 0.25 * PT;      // ¼ pt
const BAR = 1 * PT;          // 1 pt
const GREY = '#e6e6e6';
const ANN_FS = 5.5 * PT;      // tekst op de aanwijzingsregel
const BOLD_W = 1.1;          // breedte vet t.o.v. regular (schatting)
const FONT = 'Tahoma, Verdana, sans-serif';

export const cellW = () => S;  // 8e en 16e even groot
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

// Inhoud van een vakje in de onderste rij. Vaste indeling (mm vanaf de bovenkant):
// 0,3-1,85 ruimte boven (> accent, fermate), 1,95-4,25 het teken zelf (↓ ↑ x R of
// rust), 4,35-5,3 ruimte onder (· staccato/choke). Tekens zijn overal even groot,
// ook in 16e en met of zonder toevoeging.
const SYM_TOP = 1.95, SYM_BOT = 4.25;
export function fillCellSvg(cell, x, y, res) {
  const w = cellW(res), cx = x + w / 2;
  let out = '';
  if (cell.u) {
    out += `<rect class="uncertain" x="${f(x + 0.35)}" y="${f(y + 0.35)}" width="${f(w - 0.7)}" height="${f(S - 0.7)}" fill="none" stroke="#e08a00" stroke-width="0.25" stroke-dasharray="0.6 0.45"/>`;
  }
  const stroke = cell.d && cell.d !== 'rest';
  const top = y + SYM_TOP, bot = y + SYM_BOT, cy = (top + bot) / 2;
  const acc = cell.a && stroke, ferm = cell.f && cell.d;
  if (ferm) {
    // met accent: kleiner en hoger, met duidelijke ruimte tot het accent eronder
    const r = acc ? 0.45 : 0.8, yb = y + (acc ? 0.62 : 1.45), k = acc ? 0.8 : 1;
    out += `<path d="M${f(cx - r)} ${f(yb)} A${f(r)} ${f(r * 0.85)} 0 0 1 ${f(cx + r)} ${f(yb)}" stroke="#000" stroke-width="${f(0.22 * k * 100) / 100}" fill="none"/>` +
      `<circle cx="${f(cx)}" cy="${f(yb - 0.18 * k)}" r="${f(0.17 * k * 100) / 100}"/>`;
  }
  if (acc) {
    const aw = ferm ? 0.9 : 1.3, ah = ferm ? 0.42 : 0.8, ay = y + (ferm ? 1.42 : 1.1);
    out += `<path d="M${f(cx - aw / 2)} ${f(ay - ah / 2)} L${f(cx + aw / 2)} ${f(ay)} L${f(cx - aw / 2)} ${f(ay + ah / 2)}" stroke="#000" stroke-width="0.22" fill="none"/>`;
  }
  if (stroke && cell.s) out += `<circle cx="${f(cx)}" cy="${f(y + 4.85)}" r="0.27"/>`;
  if (cell.d === 'down' || cell.d === 'up') out += arrow(cx, top, bot, cell.d, 0.21, 0.6, 0.75);
  if (cell.d === 'mute') {
    const h = 0.85;
    out += `<path d="M${f(cx - h)} ${f(cy - h)} L${f(cx + h)} ${f(cy + h)} M${f(cx + h)} ${f(cy - h)} L${f(cx - h)} ${f(cy + h)}" stroke="#000" stroke-width="0.3" fill="none"/>`;
  }
  if (cell.d === 'root') {
    out += `<text x="${f(cx)}" y="${f(cy + 0.83)}" font-size="${f(6.5 * PT)}" font-weight="bold" text-anchor="middle">R</text>`;
  }
  return out;
}

// Rustteken midden in een vakje; len in zestienden: 1, 2, 4, 8, 16 of met punt 3, 6, 12.
function restSign(x, y, w, len) {
  const dotted = len === 3 || len === 6 || len === 12, base = dotted ? len / 1.5 : len;
  const cx = x + w / 2 - (dotted ? 0.4 : 0), top = y + SYM_TOP, bot = y + SYM_BOT, cy = (top + bot) / 2;
  let out;
  if (base <= 2) out = restSvg(cx, top + 0.15, bot + 0.05, base === 1 ? 16 : 8);
  else if (base === 4) out = `<path transform="translate(${f(cx)} ${f(cy)})" d="M-0.3 -1.3 L0.46 -0.4 C0.06 0 0.08 0.2 0.54 0.72 L0.46 0.8 C0 0.55 -0.24 0.76 0.12 1.24 L0.05 1.3 C-0.64 0.82 -0.5 0.2 0.12 0.4 L-0.46 -0.3 C0.02 -0.66 -0.02 -0.86 -0.37 -1.23 Z"/>`;
  // halve rust ligt op de lijn, hele rust hangt eronder
  else out = line(cx - 1.25, cy, cx + 1.25, cy, 0.16) + `<rect x="${f(cx - 0.75)}" y="${f(base === 8 ? cy - 0.68 : cy)}" width="1.5" height="0.68"/>`;
  if (dotted) out += `<circle cx="${f(cx + (base === 8 ? 1.75 : 1.15))}" cy="${f(cy - 0.3)}" r="0.24"/>`;
  return out;
}
// 8e-rust (één vlag) of 16e-rust (twee vlaggen), schuine steel.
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

// Akkoordenlijst linksboven: naam en per snaar het fret, met de snaarnamen erboven. Acht
// onder elkaar, dan verder in de volgende kolom. Kolom 1 en 2 staan links van de titel;
// kolom 3 en 4 beginnen onder titel, artiest en de vakjes straight / shuffle. Bij meer dan
// 32 akkoorden worden de kolommen langer.
const GRIP_LH = 4.4, GRIP_NAME = 12.5, GRIP_W = 3.8, GRIP_COL = 38, GRIP_COLS = 4, GRIP_ROWS = 8;
const GRIP_TOP = HEAD_Y1, GRIP_LOW = HEAD_Y1 + 2 * HEAD_LH + 5;
function gripLayout(song) {
  const names = song.parts ? usedChords(song) : [];
  const rows = Math.max(GRIP_ROWS, Math.ceil(names.length / GRIP_COLS));
  const cols = Math.ceil(names.length / rows);
  const yOf = col => (col < 2 ? GRIP_TOP : GRIP_LOW);
  let h = HEAD_H;
  for (let c = 0; c < cols; c++) h = Math.max(h, yOf(c) + Math.min(rows, names.length - c * rows) * GRIP_LH + 3);
  // linkerrand van de ruimte voor titel en artiest
  return { names, rows, yOf, h, left: Math.min(cols, 2) * GRIP_COL };
}
const headHeight = song => gripLayout(song).h;
function gripList(song) {
  const { names, rows, yOf } = gripLayout(song);
  const fs = 8 * PT;
  let b = '';
  names.forEach((name, n) => {
    const col = Math.floor(n / rows), x = col * GRIP_COL, r = n % rows, y = yOf(col), yr = y + (r + 1) * GRIP_LH;
    const xs = s => x + GRIP_NAME + (s + 0.5) * GRIP_W;
    if (r === 0) STRINGS.forEach((s, k) => { b += text(xs(k), y, s, 7 * PT, { anchor: 'middle', bold: true }); });
    const all = lineRuns(name, 3.5);
    b += runsSvg(scaleRuns(all, Math.min(1, (GRIP_NAME - 1) / runsW(all))), x, yr);
    const g = gripFor(song, name);
    for (let s = 0; s < 6; s++) b += text(xs(s), yr, g ? (g[s] < 0 ? 'x' : String(g[s])) : '.', fs, { anchor: 'middle' });
    b += `<rect class="grip-hit" data-chord="${esc(name)}" x="${f(x)}" y="${f(yr - GRIP_LH + 1.1)}" width="${f(GRIP_COL - 2)}" height="${f(GRIP_LH)}"/>`;
  });
  return b;
}
const ANN_H = 3.5;           // aanwijzingsregel onder het grid (geen lijnen)
const SIGN_EXTRA = 3;         // extra ruimte voor segno, To Coda, Fine, D.S. / D.C.
const ownExtra = blk => (blk.firstGrid ? TOP_EXTRA : blk.arrows ? ARROW_EXTRA : 0) + (blk.signs ? SIGN_EXTRA : 0);
const topExtra = blk => Math.max(ownExtra(blk), blk.join ? ownExtra(blk.join) : 0);
const CODA_GAP = 4.5;        // tussenruimte vóór een coda op dezelfde regel
const gridH = blk => GAP + topExtra(blk) + 3 * S + ANN_H + 0.3;
const NAME_H = GAP + S;
export const blockHeight = blk => (blk.type === 'grid' ? gridH(blk) : NAME_H);

// Kop: titel en BPM, artiest en Capo, vakjes straight / shuffle / swing.
function renderHead(song, tpl = false) {
  const fs = 10 * PT, lh = HEAD_LH;
  const y1 = HEAD_Y1, y2 = y1 + lh, y3 = y2 + lh;
  const xLab = PAGE_W - 30, xVal = PAGE_W - 16;
  const dots = '.'.repeat(52);
  let b = '';
  // titel en artiest midden op de pagina; is daar door de akkoorden of een lange titel geen
  // plaats voor, dan schuiven ze op en krimpen ze zo nodig
  const left = gripLayout(song).left, right = xLab - 4;
  const wOf = (t, bold) => verdanaWidth(t, fs) * (bold ? BOLD_W : 1);
  const title = song.title || dots, artist = song.artist || dots, bold = Boolean(song.title);
  // beide op dezelfde hartlijn
  const half = Math.min(right - left, Math.max(wOf(title, bold), wOf(artist))) / 2;
  const xc = Math.min(Math.max(PAGE_W / 2, left + half), right - half);
  const centered = (t, y, b2) => text(xc, y, t, fs * Math.min(1, (right - left) / wOf(t, b2)), { anchor: 'middle', bold: b2 });
  b += centered(title, y1, bold);
  b += text(xLab, y1, 'BPM:', fs, { bold: true }) + text(xVal, y1, tpl ? '........' : String(song.bpm), fs);
  b += centered(artist, y2, false);
  b += text(xLab, y2, 'Capo:', fs, { bold: true }) + text(xVal, y2, song.capo || '...', fs);
  const box = (x, on) => `<rect x="${f(x)}" y="${f(y3 - 2.45)}" width="2.5" height="2.5" fill="none" stroke="#000" stroke-width="0.2"/>` +
    (on ? `<path d="M${f(x + 0.5)} ${f(y3 - 1.2)} L${f(x + 1.1)} ${f(y3 - 0.45)} L${f(x + 2.1)} ${f(y3 - 2.1)}" stroke="#000" stroke-width="0.35" fill="none"/>` : '');
  // rechts uitgelijnd op de paginarand (breedte geschat met Verdana), zelfde onderlinge afstanden
  const x0 = PAGE_W - (24.2 + verdanaWidth('shuffle / swing', fs));
  b += box(x0, song.feel === 'straight') + text(x0 + 3.4, y3, 'straight', fs);
  b += box(x0 + 20.8, song.feel === 'shuffle') + text(x0 + 24.2, y3, 'shuffle / swing', fs);
  b += gripList(song);
  return svg(headHeight(song), b, 'blk-head');
}

// 'Repeat of': alleen de naam op een lijntje, bij meer keer "2 x" erachter.
// Slotstrepen vanaf x (rechterrand): eindstreep dun + dik, of dubbele dunne streep. Dun is
// even dik als een gewone maatstreep. Vier tekens op één regel passen nog net op de pagina.
const END = { thin: BAR, thick: 1.1, thickW: 1.0, dbl: 0.85 };   // mm
const END_W = END.thick + END.thickW / 2;   // breedte vanaf de dunne streep
function endBar(x, y1, y2) {
  return line(x, y1, x, y2, END.thin) + line(x + END.thick, y1, x + END.thick, y2, END.thickW);
}
function doubleBar(x, y1, y2) {
  return line(x, y1, x, y2, END.thin) + line(x + END.dbl, y1, x + END.dbl, y2, END.thin);
}

// Segno en coda, zelf getekend (3,4 en 3,6 mm hoog) met het midden op (x, y).
function segnoSign(x, y) {
  return `<g transform="translate(${f(x)} ${f(y)})" stroke="#000" fill="none"><path d="M0.95 -0.95 C0.75 -1.75 -0.95 -1.65 -0.95 -0.75 C-0.95 0.1 0.95 -0.1 0.95 0.75 C0.95 1.65 -0.75 1.75 -0.95 0.95" stroke-width="0.48"/>` +
    '<path d="M-1.25 1.65 L1.25 -1.65" stroke-width="0.24"/></g>' +
    `<circle cx="${f(x - 1.2)}" cy="${f(y + 0.15)}" r="0.27"/><circle cx="${f(x + 1.2)}" cy="${f(y - 0.15)}" r="0.27"/>`;
}
function codaSign(x, y) {
  return `<g transform="translate(${f(x)} ${f(y)})" stroke="#000" fill="none"><ellipse rx="0.9" ry="1.2" stroke-width="0.42"/>` +
    '<path d="M0 -1.8 V1.8 M-1.5 0 H1.5" stroke-width="0.22"/></g>';
}
const CODA_IN = 4;            // de naam van het coda-part schuift op voor het teken
const signText = (x, y, t) => text(x, y, t, NAME_FS, { anchor: 'end', bold: true });
const signW = t => verdanaWidth(t, NAME_FS) * BOLD_W;

// Maatherhaling: schuine streep met twee punten, midden in de onderste rij.
function samePercent(x, y) {
  return `<path d="M${f(x - 1.9)} ${f(y + 1.8)} L${f(x + 1.1)} ${f(y - 1.8)} H${f(x + 1.9)} L${f(x - 1.1)} ${f(y + 1.8)} Z"/>` +
    `<circle cx="${f(x - 1.55)}" cy="${f(y - 0.9)}" r="0.45"/><circle cx="${f(x + 1.55)}" cy="${f(y + 0.9)}" r="0.45"/>`;
}

function renderName(blk) {
  // lijntje op dezelfde plek als bij een grid (bovenkant akkoordrij), daaronder één
  // rij ruimte, zodat naamregels en grids hetzelfde ritme houden
  const y = GAP;
  // coda als naamregel: teken, 'Coda:' en welk part je speelt
  if (blk.coda && !/^coda$/i.test(blk.label)) blk = { ...blk, label: `Coda: ${blk.label}` };
  // 'Verse 2 2x (= Verse 1)': 2x vet; één <text> met tspans, zodat de spaties kloppen
  let t = esc(blk.label);
  if (blk.times > 1) t += ` <tspan font-weight="bold">${blk.times}x</tspan>`;
  if (blk.ref) t += ` (${esc(blk.ref)})`;
  const x1 = blk.coda ? CODA_IN : 0;
  let b = `<text x="${x1}" y="${f(y - 0.95)}" font-size="${f(NAME_FS)}" xml:space="preserve">${t}</text>` + line(0, y, L, y, 0.5 * PT);
  if (blk.coda) b += codaSign(1.6, y - 2);
  let w = x1 + verdanaWidth(blk.label + (blk.ref ? ` (${blk.ref})` : ''), NAME_FS) +
    (blk.times > 1 ? verdanaWidth(` ${blk.times}x`, NAME_FS) * BOLD_W : 0);
  if (blk.segno) { b += segnoSign(w + 3, y - 2); w += 4.5; }
  if (blk.exit) {
    const t = blk.exit === 'Fine' ? 'Fine' : 'To Coda';
    w += 3 + signW(t);
    b += signText(w, y - 0.95, t);
    if (blk.exit !== 'Fine') { b += codaSign(w + 2.6, y - 2); w += 4.2; }
  }
  if (blk.jump) {
    w += 3 + signW(blk.jump);
    b += signText(w, y - 0.95, blk.jump);
  }
  const fine = blk.exit === 'Fine';
  if (!blk.end && !blk.jump && !fine) return svg(NAME_H, b, 'blk-name');
  // het nummer eindigt met deze naamregel, of je springt hier terug: het lijntje loopt door
  // tot een kleine eindstreep of dubbele streep
  const x = Math.min(Math.max(L, w + 1.5), PAGE_W - END_W);
  return svg(NAME_H, b + line(L, y, x, y, 0.5 * PT) + (blk.end || fine ? endBar : doubleBar)(x, y - 3.6, y), 'blk-name');
}

// Deelnaam (8 pt) op een lijntje op hoogte y; het lijntje sluit aan op de bovenste
// lijn van de akkoordrij. Een lange naam loopt naar rechts door; met fit=true krimpt
// hij horizontaal tot hij in L past (breedte geschat met Verdana).
function label(name, y, fit, coda) {
  const x = coda ? CODA_IN : 0;
  const squeeze = fit && verdanaWidth(name, NAME_FS) > NAME_MAX - x
    ? ` textLength="${f(NAME_MAX - x)}" lengthAdjust="spacingAndGlyphs"` : '';
  return (coda ? codaSign(1.6, y - 2) : '') + `<text x="${x}" y="${f(y - 0.95)}" font-size="${f(NAME_FS)}"${squeeze}>${esc(name)}</text>` +
    line(0, y, L, y, 0.5 * PT);
}

// Gebalkte noten boven één maat zoals in het voorbeeld: stok recht boven het
// pijltje, kop als schuin streepje links onderaan, balk(en) bovenaan.
// y = onderkant van de noten + 0,78 mm (de koppen eindigen op y − 0,78).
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
  const extra = topExtra(blk);
  const a = gridBody(song, blk, L, extra);
  // coda op dezelfde regel, met tussenruimte
  const b = blk.join ? gridBody(song, blk.join, a.xE + CODA_GAP, extra) : null;
  const g = k => `<g class="${k}">${a[k]}${b ? b[k] : ''}</g>`;
  return svg(gridH(blk), g('bg') + g('grid') + g('fg') + g('hits'), 'blk-grid');
}
// Tekent één blok maten vanaf x = xL; geeft de lagen en de rechterrand terug.
function gridBody(song, blk, xL, extra) {
  const joined = xL !== L;
  const { ts, res } = song;
  const { part } = blk;
  const cpb = cellsPerBar(ts, res);
  const labels = countLabels(ts, res);
  const group = beamGroupSize(ts, res);
  const w = cellW(res);
  const N = blk.bars.length * cpb;
  // Na welke maten staat :‖ ? Midden in een regel (volta) schuift de rest iets op, zodat
  // het teken eigen ruimte heeft.
  const ends = song.parts ? endingRanges(part) : [];
  const rep = part.times > 1 || Boolean(part.xText);
  const lastBar = song.parts ? totalBars(part) - 1 : N / cpb - 1;
  const repAfter = b => (ends.length ? ends.some(r => r.rep && b === r.to - 1) : rep && b === lastBar);
  // Fine: eindstreep; midden in een regel krijgt die net als :‖ eigen ruimte
  const fineAt = blk.exit >= 0 && song.jump.al === 'Fine' ? blk.exit : -1;
  const signAfter = b => repAfter(b) || b === fineAt;
  const shift = blk.bars.map((_, k) => blk.bars.slice(0, k).filter(signAfter).length * END_W);
  // opmaat: pk vakjes vóór maat 1 (en vóór een eventuele ‖:)
  const pk = blk.pickup || 0, xP = xL;
  const x0 = xL + pk * w + (pk && rep ? END_W : 0);
  // pijltjes per maat van deze regel (null = geen pijltjes boven die maat)
  const gpat = k => (song.parts ? shownGuideAt(song, part.id, k) : (blk.firstGrid && k === 0 ? defaultGuide(cpb) : null));
  const yC = GAP + extra, yT = yC + S, yF = yT + S, yB = yF + S;
  const xOf = i => x0 + i * w + shift[Math.min(blk.bars.length - 1, Math.floor(i / cpb))];
  const xE = xOf(N);
  const same = blk.bars.map(b => isSame(song, part.id, b));

  let bg = '', grid = '', fg = '', hits = '';

  // grijs op de tel in tellenrij en lege rij
  const grey = (x, rows) => { bg += `<rect x="${f(x)}" y="${f(yT)}" width="${f(w)}" height="${f(rows * S)}" fill="${GREY}"/>`; };
  for (let i = 0; i < N; i++) if (isBeatLabel(labels[i % cpb])) grey(xOf(i), same[Math.floor(i / cpb)] ? 1 : 2);
  for (let k = 0; k < pk; k++) if (isBeatLabel(labels[cpb - pk + k])) grey(xP + k * w, 2);
  // rijlijnen
  for (const y of [yC, yT, yF, yB]) grid += line(xP, y, xE, y, THIN);
  // vakjeslijnen, dik vóór elke 1; naast een herhalingsteken doet dat teken dienst als lijn
  for (let i = 0; i < N; i++) {
    const k = i / cpb;
    if (Number.isInteger(k) && ((k > 0 && signAfter(blk.bars[k - 1])) || (k === 0 && rep && blk.firstRow))) continue;
    grid += line(xOf(i), yC, xOf(i), i % cpb && same[Math.floor(k)] ? yF : yB, i % cpb === 0 ? BAR : THIN);
  }
  for (let k = 0; k < pk; k++) grid += line(xP + k * w, yC, xP + k * w, yB, k ? THIN : BAR);
  if (pk && rep) grid += line(xP + pk * w, yC, xP + pk * w, yB, THIN);
  grid += line(xE, yC, xE, yB, THIN);

  // inhoud en klikvlakken van één vakje (akkoord, tel, slag); pid is het part of de opmaat
  // rusttekens per maat; de lengte hangt af van de lege vakjes erna
  const rests = {};
  const restAt = (pid, idx) => {
    const b = Math.floor(idx / cpb), from = pid === PICKUP ? cpb - pk : 0;
    if (!rests[pid + b]) rests[pid + b] = restSigns((song.cells[pid] || []).slice(b * cpb + from, (b + 1) * cpb), res, pid !== PICKUP);
    return rests[pid + b][idx - b * cpb - from];
  };
  const drawCell = (pid, idx, x, pct) => {
    const lab = labels[idx % cpb];
    const c = (song.chords[pid] || [])[idx];
    if (c) fg += chordSvg(c, x, yC, w);
    fg += text(x + w / 2, yT + S / 2 + 0.68, lab, 6 * PT, { anchor: 'middle', bold: isBeatLabel(lab) });
    const cell = (song.cells[pid] || [])[idx];
    if (cell && !pct) fg += fillCellSvg(cell, x, yF, res);
    const rest = pct ? 0 : restAt(pid, idx);
    if (rest) fg += restSign(x, yF, w, rest);
    const hit = (kind, y, h) => { hits += `<rect class="hit hit-${kind}" data-part="${pid}" data-i="${idx}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`; };
    hit('chord', yC, S); hit('fill', yF, S); hit('ann', yB, ANN_H);
  };
  blk.bars.forEach((barInPart, bi) => {
    for (let j = 0; j < cpb; j++) drawCell(part.id, barInPart * cpb + j, xOf(bi * cpb + j), same[bi]);
    if (same[bi]) fg += samePercent((xOf(bi * cpb) + xOf(bi * cpb + cpb - 1) + w) / 2, yF + S / 2);
  });
  for (let k = 0; k < pk; k++) drawCell(PICKUP, cpb - pk + k, xP + k * w, false);
  if (pk) for (const m of (song.marks || {})[PICKUP] || []) {
    fg += annSvg(m, m.i, m.i + m.n, true, true, i => xP + (i - cpb + pk) * w, w, yB, 0, m.n);
  }

  // aanwijzingen op de regel onder het grid (mogen over regels van het part doorlopen)
  const r0 = blk.bars[0] * cpb, r1 = r0 + N;
  for (const m of (song.marks || {})[part.id] || []) {
    const s0 = m.i, e0 = m.i + m.n;
    if (s0 >= r1 || e0 <= r0) continue;
    fg += annSvg(m, Math.max(s0, r0) - r0, Math.min(e0, r1) - r0, s0 >= r0, e0 <= r1, xOf, w, yB, Math.max(s0, r0) - s0, Math.min(e0, r1) - s0);
  }

  // Boven de allereerste maat: getekende noten, daaronder pijltjes. Elders alleen
  // pijltjes, per vakje. Klikvlak per vakje over de hele ruimte boven de akkoordrij:
  // tik = neer → op → leeg (eerste vakje van een maat zonder pijltjes: hele maat
  // neer-op); lang indrukken = paneel (alles neer / neer-op / weghalen).
  const ARW_TOP = yC - 2.55, ARW_BOT = yC - 0.82;
  blk.bars.forEach((barInPart, bi) => {
    const pat = gpat(barInPart);
    for (let j = 0; j < cpb; j++) {
      const x = xOf(bi * cpb + j);
      if (pat && (pat[j] === 'D' || pat[j] === 'U')) fg += arrow(x + w / 2, ARW_TOP, ARW_BOT, pat[j] === 'U' ? 'up' : 'down');
      hits += `<rect class="hit hit-arrow" data-part="${part.id}" data-i="${barInPart * cpb + j}" x="${f(x)}" y="${f(yC - extra - GAP + 0.6)}" width="${f(w)}" height="${f(extra + GAP - 0.6)}"/>`;
    }
    if (blk.firstGrid && barInPart === 0) fg += notes(xOf(0), yC - 3.3, cpb, group, res, w);
  });

  for (let k = 0; k < pk; k++) {
    const j = cpb - pk + k, d = (shownGuideAt(song, PICKUP, 0) || '')[j], x = xP + k * w;
    if (d === 'D' || d === 'U') fg += arrow(x + w / 2, ARW_TOP, ARW_BOT, d === 'U' ? 'up' : 'down');
    hits += `<rect class="hit hit-arrow" data-part="${PICKUP}" data-i="${j}" x="${f(x)}" y="${f(yC - extra - GAP + 0.6)}" width="${f(w)}" height="${f(extra + GAP - 0.6)}"/>`;
  }

  // tekens van een sprong, boven noten, pijltjes en haken
  if (blk.signs) {
    const ys = yC - (blk.firstGrid ? 7.9 : part.endings ? (blk.arrows ? 6.4 : 3.9) : 3.6);
    if (blk.coda && joined) fg += codaSign(x0 + 1.4, ys - 1.7) + text(x0 + 3.8, ys - 0.6, 'Coda', NAME_FS, { bold: true });
    if (blk.segno) fg += segnoSign(x0 + 1.5, ys - 1.7);
    let right = Infinity;                                 // links van de vorige tekst blijven
    if (blk.jump) { fg += signText(xE, ys - 0.6, blk.jump); right = xE - signW(blk.jump) - 3; }
    if (blk.exit >= 0) {
      const x = Math.min(right, xOf((blk.exit - blk.bars[0] + 1) * cpb - 1) + w);
      if (song.jump.al === 'Fine') fg += signText(x, ys - 0.6, 'Fine');
      else fg += codaSign(x - 1.6, ys - 1.7) + signText(x - 4, ys - 0.6, 'To Coda');
    }
  }

  // deelnaam op het lijntje van de bovenkant van de akkoordrij; staan er noten of
  // pijltjes boven de eerste maat, dan krimpen tot binnen L
  if (blk.coda ? !joined : blk.firstRow) fg += label(blk.coda ? 'Coda' : blk.label, yC, blk.firstGrid || hasArrows(gpat(blk.bars[0])), blk.coda);

  // maatsoort bij het eerste grid
  if (blk.firstGrid) {
    const [num, den] = ts.split('/');
    const cx = L - 5.55, h = 3.65;
    fg += tsDigit(num, cx, yT + 1.35, h) + tsDigit(den, cx, yB - 1.35 - h, h);
  }

  // herhalingstekens: ‖: links van de eerste regel, :‖ na elke maat waar je teruggaat
  const dots = x => dot(x, yT + S / 2 - REP_DY) + dot(x, yT + S / 2 + REP_DY);
  if (rep && blk.firstRow) {
    fg += line(x0 - END.thick, yC, x0 - END.thick, yB, END.thickW) + line(x0, yC, x0, yB, END.thin) + dots(x0 + REP_DOT);
  }
  blk.bars.forEach((b, k) => {
    if (!repAfter(b)) return;
    const x = xOf((k + 1) * cpb - 1) + w;
    fg += endBar(x, yC, yB) + dots(x - REP_DOT);
    if (ends.length || b !== lastBar) return;             // volta: de haken zeggen al hoe vaak
    // aantal midden boven het teken, zelfde opmaak als de cijfers van een volta
    const t = part.xText || `${part.times}x`, fs = 7 * PT, wT = verdanaWidth(t, fs);
    const left = Math.min(Math.max(x + END.thick / 2 - wT / 2, x - 1.3), PAGE_W - wT);
    fg += text(left, yC - 0.9, t, fs);
  });

  // volta: haak boven de maten; dicht bij :‖, het laatste einde blijft open
  if (part.endings) {
    const yb = yC - (blk.arrows || blk.firstGrid ? 2.9 : 0.4), yt = yb - 2.8;
    ends.forEach(({ from, to, label: t, rep: closed }) => {
      const bs = blk.bars.filter(b => b >= from && b < to);
      if (!bs.length) return;
      const k0 = bs[0] - blk.bars[0], k1 = bs[bs.length - 1] - blk.bars[0];
      const end = closed && bs[bs.length - 1] === to - 1;
      const xa = xOf(k0 * cpb), xb = xOf((k1 + 1) * cpb - 1) + w + (end ? 0.6 : 0);
      fg += line(xa, yt, xb, yt, 0.2);
      if (bs[0] === from) fg += line(xa, yt, xa, yb, 0.2) + text(xa + 0.8, yt + 2.3, t, 7 * PT);
      if (end) fg += line(xb, yt, xb, yb, 0.2);
    });
  }

  // Eind van een part zonder herhaling: dubbele dunne streep; eind van het nummer:
  // eindstreep. Een :‖ is zelf al dun + dik en vervangt beide. Niet op de lege template.
  if (song.parts && blk.lastRow && !signAfter(lastBar)) fg += (blk.end ? endBar : doubleBar)(xE, yC, yB);
  if (fineAt >= 0 && !repAfter(fineAt)) fg += endBar(xOf((fineAt - blk.bars[0] + 1) * cpb - 1) + w, yC, yB);

  return { bg, grid, fg, hits, xE };
}
// Geschatte breedte (mm): Verdana-tabel (vet × 1,09); ♯ 0,50 em, ♭ 0,47 em.
function textW(t, size, bold) {
  let w = 0;
  for (const ch of t) w += ch === '♯' ? 0.5 * size : ch === '♭' ? 0.47 * size : verdanaWidth(ch, size) * (bold ? 1.09 : 1);
  return w;
}
// Een akkoord als reeks stukjes tekst: { t, size, rise (mm omhoog), mus (Noto Music), dx }.
// 'C♯m7/B♭' -> C, ♯ (klein, hoog), m, dan klein en hoog: 7/B♭.
function accRun(acc, size, base) {
  const g = acc === '♯' ? SHARP : FLAT;
  // bovenkant van het teken gelijk met de hoofdletterhoogte van de toon ervoor
  return { t: acc, size, rise: base + (CAP * size / CHORD_ACC) - g.top * size, mus: true, dx: -(g.lsb * size) + 0.06 * size };
}
function supRuns(t, size, rise) {
  const out = [];
  for (const part of t.split(/([♯♭])/)) {
    if (!part) continue;
    out.push(/[♯♭]/.test(part) ? { t: part, size, rise, mus: true, dx: -0.03 * size } : { t: part, size, rise, mus: false, dx: 0 });
  }
  return out;
}
function noteRuns(note, size, rise) {
  const runs = [{ t: note[0], size, rise, mus: false, dx: 0 }];
  if (note[1]) runs.push(accRun(note[1], size * CHORD_ACC, rise));
  return runs;
}
function chordRuns(str, fr, fs) {
  const { root, ext, bass } = parseChord(str);
  if (!/^[A-G][♯♭]?$/.test(root)) return { main: supRuns(str, fr, 0), sup: [], bass: [] };
  const minor = /^m(?!aj)/.test(ext);
  const main = noteRuns(root, fr, 0);
  if (minor) main.push({ t: 'm', size: fr, rise: 0, mus: false, dx: 0 });
  const up = fr * 0.42;
  return {
    main,
    sup: supRuns(minor ? ext.slice(1) : ext, fs, up),
    bass: bass ? [{ t: '/', size: fs, rise: up, mus: false, dx: 0 }, ...noteRuns(bass, fs, up)] : [],
  };
}
// Akkoord voluit op één regel: alles even groot op dezelfde hoogte ('Em7', 'F♯m7♭5/A').
function lineRuns(str, size) {
  return str.split(/([♯♭])/).filter(Boolean).map(t =>
    (/[♯♭]/.test(t) ? accRun(t, size * CHORD_ACC, 0) : { t, size, rise: 0, mus: false, dx: 0 }));
}
const runW = r => (r.mus ? (r.t === '♯' ? SHARP : FLAT).adv * r.size : (rcWidth(r.t) + CHORD_LS * [...r.t].length) * r.size) + r.dx;
const runsW = rs => rs.reduce((w, r) => w + runW(r), 0);
const scaleRuns = (rs, k, rise0 = 0) => rs.map(r => ({ ...r, size: r.size * k, rise: (r.rise - rise0) * k, dx: r.dx * k }));
function runsSvg(rs, x, y) {
  let body = '', cur = 0;
  for (const r of rs) {
    const dy = cur - r.rise; cur = r.rise;
    body += `<tspan font-size="${f(r.size)}"${dy ? ` dy="${f(dy)}"` : ''}${r.dx ? ` dx="${f(r.dx)}"` : ''}` +
      (r.mus ? ` font-family="${MUSIC_FONT}" font-weight="normal" stroke="#000" stroke-width="${f(r.size * 0.035 * 1000) / 1000}"` : ` letter-spacing="${f(CHORD_LS * r.size * 1000) / 1000}"`) + `>${esc(r.t)}</tspan>`;
  }
  return `<text class="chord" x="${f(x)}" y="${f(y)}" font-family="${CHORD_FONT}" font-weight="bold">${body}</text>`;
}
// Akkoord in zijn eigen vakje (x, breedte w), gecentreerd. Past het niet op één
// regel, dan altijd twee regels: boven grondtoon (+ ♯/♭, + m), eronder toevoeging en
// bastoon (bijv. A♯ boven, aug/B eronder). Elke regel krimpt zo nodig apart tot hij past.
function chordSvg(str, x, yC, w) {
  const fr = CHORD_FS, fs = CHORD_FS * CHORD_SUP;
  const { main, sup, bass } = chordRuns(str, fr, fs);
  const all = [...main, ...sup, ...bass];
  const room = w - CHORD_PADL - CHORD_PADR;
  // gecentreerd in het vakje; is er links geen ruimte meer, dan naar rechts uitwijken
  const xAt = width => Math.max(x + CHORD_PADL, x + w / 2 - width / 2);
  if (runsW(all) <= room) return runsSvg(all, xAt(runsW(all)), yC + S / 2 + CAP * fr / 2);
  const fit = rs => scaleRuns(rs, Math.min(1, room / runsW(rs)));
  const top = fit(main);
  const bottom = fit(scaleRuns([...sup, ...bass], 1.15, fr * 0.42));
  let out = runsSvg(top, xAt(runsW(top)), yC + 0.45 + fr * 0.75);
  if (bottom.length) out += runsSvg(bottom, xAt(runsW(bottom)), yC + S - 0.7);
  return out;
}

// Aanwijzing op de regel onder het grid, van vakje a tot b (lokaal in deze regel).
// first: begint in deze regel; last: eindigt hier. o0, o1: welke vakjes van de
// aanwijzing dit stuk beslaat (voor de hairpin). Alles gecentreerd onder de vakjes:
// een label onder het eerste vakje, het eindstreepje onder het midden van het laatste.
function annSvg(m, a, b, first, last, xOf, w, yB, o0, o1) {
  const ym = yB + ANN_H / 2, yt = ym + 0.75;
  const cx = i => xOf(i) + w / 2;
  const xe = last ? cx(b - 1) : xOf(b);
  let out = '';
  if (m.t === 'pm' || m.t === 'ring' || m.t === 'rit') {
    let xl = xOf(a) + 0.2;
    if (first) {
      const t = { pm: 'PM', ring: 'let ring', rit: 'rit.' }[m.t];
      const opts = m.t === 'pm' ? { bold: true } : {};
      const size = m.t === 'rit' ? 6 * PT : ANN_FS;
      out += `<text x="${f(cx(a))}" y="${f(yt)}" font-size="${f(size)}" text-anchor="middle"${opts.bold ? ' font-weight="bold"' : ''}${m.t === 'rit' ? ' font-style="italic"' : ''}>${esc(t)}</text>`;
      xl = cx(a) + textW(t, size, opts.bold) / 2 + 0.5;
    }
    if (m.n > 1) {
      if (xe - xl > 0.6) out += `<line x1="${f(xl)}" y1="${f(ym)}" x2="${f(xe)}" y2="${f(ym)}" stroke="#000" stroke-width="0.2" stroke-dasharray="0.6 0.5"/>`;
      if (last) out += line(xe, ym - 0.9, xe, ym + 0.9, 0.25);
    }
  } else if (m.t === 'cresc' || m.t === 'dim') {
    const H = 1.7;
    // positie p (vakjes vanaf het begin van de aanwijzing) -> openingsfractie
    const tOf = p => (m.n === 1 ? p : Math.max(0, Math.min(1, (p - 0.5) / (m.n - 1))));
    const h = p => (m.t === 'cresc' ? tOf(p) : 1 - tOf(p)) * H / 2;
    let x1 = first ? cx(a) : xOf(a), x2 = xe, p0 = first ? 0.5 : o0, p1 = last ? o1 - 0.5 : o1;
    if (m.n === 1) { x1 = xOf(a) + 0.6; x2 = xOf(b) - 0.6; p0 = 0; p1 = 1; }
    out += `<path d="M${f(x1)} ${f(ym - h(p0))} L${f(x2)} ${f(ym - h(p1))} M${f(x1)} ${f(ym + h(p0))} L${f(x2)} ${f(ym + h(p1))}" stroke="#000" stroke-width="0.22" fill="none"/>`;
  } else if (first) {
    const dyn = ['p', 'mp', 'mf', 'f'].includes(m.t);
    const t = { atempo: 'a tempo' }[m.t] || m.t;
    out += `<text x="${f(cx(a))}" y="${f(dyn ? ym + 1.0 : yt)}" font-size="${f(dyn ? 8 * PT : 6 * PT)}" font-style="italic" text-anchor="middle"${dyn ? ' font-weight="bold" font-family="Times New Roman, Times, serif"' : ''}>${esc(t)}</text>`;
  }
  return out;
}

const dot = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${REP_R}"/>`;

// Hele blad.
// blankHead: kop met puntjes in plaats van BPM (voor het voorbeeld).
export function renderSheet(song, { blankHead = false } = {}) {
  return blocksHtml(song, layoutBlocks(song), blankHead);
}

// Verdeelt de blokken over A4-pagina's (kop alleen op pagina 1). Elke pagina is een
// eigen container; in de afdruk volgt na elke pagina behalve de laatste een
// paginagrens. Het paginanummer staat er alleen op het scherm onder.
export function pagesOf(blocks, headH = HEAD_H) {
  return paginate([headH, ...blocks.map(blockHeight)], PAGE_H);
}

function blocksHtml(song, blocks, tpl) {
  const html = [renderHead(song, tpl), ...blocks.map(b => (b.type === 'grid' ? renderGrid(song, b) : renderName(b)))];
  const pages = pagesOf(blocks, headHeight(song));
  return pages.map((idx, n) =>
    `<div class="page${n === pages.length - 1 ? ' page-last' : ''}"><div class="page-inner">${idx.map(i => `<div class="blk-wrap">${html[i]}</div>`).join('')}</div></div>` +
    `<div class="page-no no-print">Page ${n + 1} / ${pages.length}</div>`).join('');
}

// Lege template om te printen: 8 grids van één regel (4 maten bij 8e, 2 bij 16e).
// Grid 1-4: Intro, Verse, Chorus, Bridge; 5-8 een leeg lijntje. Grid 2-8 met ‖: :‖ en "...x".
export function renderTemplate(ts, res) {
  const song = { ts, res, title: '', artist: '', bpm: '', capo: '', feel: '', cells: {}, chords: {} };
  const names = ['Intro', 'Verse', 'Chorus', 'Bridge', '', '', '', ''];
  const blocks = names.map((name, n) => ({
    type: 'grid', label: name, partIndex: n, bars: Array.from({ length: barsPerRow(res) }, (_, k) => k),
    part: { id: 't' + n, name, times: 1, xText: n > 0 ? '...x' : '' },
    firstRow: true, lastRow: true, firstGrid: n === 0, arrows: n === 0,
  }));
  return blocksHtml(song, blocks, true);
}
