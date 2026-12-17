// Hoofdscript: instellingen, song form, opslag en weergave. UI-teksten in het Engels.
import { defaultSong, normalizeSong, newId, PART_NAMES, CUSTOM_NAME_MAX, partLabel as labelOf, variantLabel, canMove, repeatSources } from './model.js';
import { renderSheet } from './render.js';

const STORE_KEY = 'slagpatroon.song.v1';
const ZOOM_KEY = 'slagpatroon.zoom';
const CUSTOM = '__custom__';

const $ = id => document.getElementById(id);
let song = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalizeSong(JSON.parse(raw));
  } catch (e) { /* kapotte opslag: opnieuw beginnen */ }
  return defaultSong();
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(song)); } catch (e) { /* vol of privémodus */ }
}

function hasContent(s) {
  return Object.values(s.cells).some(arr => arr.some(c => c.d)) ||
    Object.values(s.chords).some(arr => arr.some(Boolean));
}

function update(changes) {
  song = normalizeSong({ ...song, ...changes });
  save();
  drawSheet();
}

// ---------- settings ----------
function fillSettings() {
  for (const k of ['title', 'artist', 'ts', 'bpm', 'feel', 'capo']) $(k).value = song[k];
  $('res').value = String(song.res);
  drawParts();
}

for (const k of ['title', 'artist', 'capo']) $(k).addEventListener('input', e => update({ [k]: e.target.value }));
$('feel').addEventListener('change', e => update({ feel: e.target.value }));
$('bpm').addEventListener('change', e => { update({ bpm: e.target.value }); $('bpm').value = song.bpm; });

function changeGridType(key, value) {
  if (hasContent(song) && !confirm('Changing the time signature or resolution clears all filled-in cells and chords. Continue?')) {
    fillSettings();
    return;
  }
  update({ [key]: value, cells: {}, chords: {} });
}
$('ts').addEventListener('change', e => changeGridType('ts', e.target.value));
$('res').addEventListener('change', e => changeGridType('res', Number(e.target.value)));

// ---------- song form ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Meerdere originele parts met dezelfde naam: genummerd (Verse 1, Verse 2), net als op het blad.
const partLabel = p => labelOf(song.parts, p);

function drawParts() {
  const box = $('parts');
  box.innerHTML = '';
  song.parts.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'part-row' + (p.repeatOf ? ' is-repeat' : '');
    const src = p.repeatOf ? song.parts.find(q => q.id === p.repeatOf) : null;
    const known = PART_NAMES.includes(p.name);
    const nameCell = src
      ? `<div class="repeat-name"><span class="rep-icon" aria-hidden="true">↻</span> ${esc(partLabel(p))}</div>${srcPicker(i)}`
      : `<select data-k="pick" aria-label="Part">
           ${PART_NAMES.map(n => `<option value="${n}"${n === p.name ? ' selected' : ''}>${n}</option>`).join('')}
           <option value="${CUSTOM}"${known ? '' : ' selected'}>Custom…</option>
         </select>
         <input type="text" data-k="name" aria-label="Custom name" placeholder="Custom name" maxlength="${CUSTOM_NAME_MAX}"${known ? ' hidden' : ''}>
         ${partLabel(p) !== p.name ? `<div class="repeat-src">${esc(partLabel(p))}</div>` : ''}`;
    row.innerHTML = `
      <div class="c-name">${nameCell}</div>
      <div class="c-num"><input type="number" inputmode="numeric" min="1" max="64" data-k="bars" aria-label="Bars"${src ? ' disabled' : ''}></div>
      <div class="c-num"><input type="number" inputmode="numeric" min="1" max="16" data-k="times" aria-label="Repeats"></div>
      <div class="c-btns">
        <button type="button" data-act="up" aria-label="Move up"${canMove(song.parts, i, -1) ? '' : ' disabled'}>↑</button>
        <button type="button" data-act="down" aria-label="Move down"${canMove(song.parts, i, 1) ? '' : ' disabled'}>↓</button>
        <button type="button" data-act="del" aria-label="Delete">✕</button>
      </div>`;
    row.querySelector('[data-k=bars]').value = p.bars;
    row.querySelector('[data-k=times]').value = p.times;
    const srcSel = row.querySelector('[data-k=src]');
    if (srcSel) srcSel.addEventListener('change', () => { setPart(i, { repeatOf: srcSel.value }); drawParts(); });
    if (!src) {
      const pick = row.querySelector('[data-k=pick]');
      const nameIn = row.querySelector('[data-k=name]');
      nameIn.value = p.name;
      pick.addEventListener('change', () => {
        if (pick.value === CUSTOM) { nameIn.hidden = false; nameIn.value = ''; nameIn.focus(); setPart(i, { name: '' }); }
        else { nameIn.hidden = true; setPart(i, { name: pick.value }); drawParts(); }
      });
      nameIn.addEventListener('input', e => setPart(i, { name: e.target.value }));
      nameIn.addEventListener('change', () => drawParts());
    }
    for (const k of ['bars', 'times']) {
      row.querySelector(`[data-k=${k}]`).addEventListener('change', e => {
        setPart(i, { [k]: e.target.value });
        if (k === 'times' && song.parts[i].repeatOf) drawParts();
        else e.target.value = song.parts[i][k];
      });
    }
    row.querySelector('[data-act=up]').addEventListener('click', () => movePart(i, -1));
    row.querySelector('[data-act=down]').addEventListener('click', () => movePart(i, 1));
    row.querySelector('[data-act=del]').addEventListener('click', () => delPart(i));
    box.appendChild(row);
  });
}

// Bij een herhaling: kiezen welke versie herhaald wordt (alleen als er meer zijn).
// Een verse toont altijd '= Verse N'.
function srcPicker(i) {
  const p = song.parts[i];
  const opts = repeatSources(song.parts, i);
  if (opts.length > 1) {
    return `<select data-k="src" aria-label="Repeat of">${opts.map(q =>
      `<option value="${q.id}"${q.id === p.repeatOf ? ' selected' : ''}>= ${esc(variantLabel(song.parts, q))}</option>`).join('')}</select>`;
  }
  return opts[0] ? `<div class="repeat-src">= ${esc(variantLabel(song.parts, opts[0]))}</div>` : '';
}

function setPart(i, changes) {
  update({ parts: song.parts.map((p, j) => j === i ? { ...p, ...changes } : p) });
}
function movePart(i, dir) {
  // Een 'Repeat of' blijft onder zijn origineel.
  if (!canMove(song.parts, i, dir)) return;
  const j = i + dir;
  const parts = song.parts.slice();
  [parts[i], parts[j]] = [parts[j], parts[i]];
  update({ parts });
  drawParts();
}
function delPart(i) {
  if (song.parts.length <= 1) return;
  const p = song.parts[i];
  const repeats = song.parts.filter(q => q.repeatOf === p.id);
  const filled = !p.repeatOf && (song.cells[p.id].some(c => c.d) || song.chords[p.id].some(Boolean));
  let msg = '';
  if (filled) msg += `"${p.name}" has filled-in cells. `;
  if (repeats.length) msg += `Its ${repeats.length} repeat(s) will be deleted too. `;
  if (msg && !confirm(msg + 'Delete?')) return;
  update({ parts: song.parts.filter(q => q !== p && q.repeatOf !== p.id) });
  drawParts();
}

// pop-up 'Add part'
const dlg = $('add-dialog');
$('add-choices').innerHTML = PART_NAMES.map(n => `<button type="button" data-name="${n}">${n}</button>`).join('');
$('add-choices').addEventListener('click', e => {
  const b = e.target.closest('button[data-name]');
  if (b) addPart({ name: b.dataset.name });
});
$('add-repeats').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (b) addPart({ repeatOf: b.dataset.id });
});
$('add-custom-form').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('add-custom').value.trim();
  if (n) addPart({ name: n });
});
$('add-cancel').addEventListener('click', () => dlg.close());
$('add-part').addEventListener('click', () => {
  $('add-custom').value = '';
  // Elk grid een eigen knop: bij meer grids met dezelfde naam kies je zelf welke
  // herhaald wordt (Verse 1, Verse 4; Chorus 1, Chorus 2). Nooit automatisch.
  const originals = song.parts.filter(p => !p.repeatOf);
  $('add-repeats').innerHTML = originals.map(p =>
    `<button type="button" data-id="${p.id}"><span aria-hidden="true">↻</span> ${esc(variantLabel(song.parts, p))}</button>`).join('');
  $('add-repeat-wrap').hidden = originals.length === 0;
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
});
function addPart(p) {
  update({ parts: [...song.parts, { id: newId(), name: p.name || '', bars: 4, times: 1, repeatOf: p.repeatOf || null }] });
  drawParts();
  dlg.close();
}

// ---------- sheet ----------
function drawSheet() {
  $('sheet').innerHTML = renderSheet(song);
}

// Pdf of printen, direct met lege grids (opnemen is niet nodig). Op de iPhone kies
// je in het printvenster Delen → Bewaar in Bestanden voor een pdf. De titel wordt
// tijdelijk de bestandsnaam.
$('make-pdf').addEventListener('click', () => window.print());
let oldTitle = '';
window.addEventListener('beforeprint', () => {
  oldTitle = document.title;
  const name = [song.title, song.artist].map(s => s.trim()).filter(Boolean).join(' - ');
  document.title = name ? `Slagpatroon - ${name}` : 'Slagpatroon';
});
window.addEventListener('afterprint', () => { if (oldTitle) document.title = oldTitle; });

function setZoom(z) {
  $('sheet').style.setProperty('--zoom', z);
  $('zoom').value = String(z);
  try { localStorage.setItem(ZOOM_KEY, String(z)); } catch (e) { /* */ }
}
$('zoom').addEventListener('change', e => setZoom(Number(e.target.value)));

// start
save();
fillSettings();
drawSheet();
setZoom(Number(localStorage.getItem(ZOOM_KEY)) || (window.innerWidth < 700 ? 2 : 1));
