// Hoofdscript: instellingen, songvorm, opslag en weergave.
import { defaultSong, normalizeSong, newId, findSource, PART_NAMES } from './model.js';
import { renderSheet } from './render.js';

const STORE_KEY = 'slagpatroon.song.v1';
const ZOOM_KEY = 'slagpatroon.zoom';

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

// ---------- instellingen ----------
function fillSettings() {
  $('title').value = song.title;
  $('ts').value = song.ts;
  $('res').value = String(song.res);
  $('bpm').value = song.bpm;
  $('feel').value = song.feel;
  $('capo').value = song.capo;
  drawParts();
}

$('title').addEventListener('input', e => update({ title: e.target.value }));
$('feel').addEventListener('change', e => update({ feel: e.target.value }));
$('capo').addEventListener('input', e => update({ capo: e.target.value }));
$('bpm').addEventListener('change', e => { update({ bpm: e.target.value }); $('bpm').value = song.bpm; });

function changeGridType(key, value) {
  if (hasContent(song) && !confirm('Bij een andere maatsoort of resolutie worden de ingevulde vakjes en akkoorden gewist. Doorgaan?')) {
    fillSettings();
    return;
  }
  update({ [key]: value, cells: {}, chords: {} });
}
$('ts').addEventListener('change', e => changeGridType('ts', e.target.value));
$('res').addEventListener('change', e => changeGridType('res', Number(e.target.value)));

// ---------- songvorm ----------
function drawParts() {
  const tb = $('parts');
  tb.innerHTML = '';
  song.parts.forEach((p, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input type="text" data-k="name" aria-label="Naam deel"></td>
      <td class="num"><input type="number" inputmode="numeric" min="1" max="64" data-k="bars" aria-label="Aantal maten"></td>
      <td class="num"><input type="number" inputmode="numeric" min="1" max="16" data-k="times" aria-label="Aantal keer"></td>
      <td class="chk"><input type="checkbox" data-k="repeat" aria-label="Herhaling"></td>
      <td class="btns">
        <button type="button" data-act="up" aria-label="Omhoog">↑</button>
        <button type="button" data-act="down" aria-label="Omlaag">↓</button>
        <button type="button" data-act="del" aria-label="Verwijderen">✕</button>
      </td>`;
    tr.querySelector('[data-k=name]').value = p.name;
    tr.querySelector('[data-k=bars]').value = p.bars;
    tr.querySelector('[data-k=times]').value = p.times;
    const rep = tr.querySelector('[data-k=repeat]');
    const canRepeat = Boolean(findSource(song.parts.map((q, j) => j === i ? { ...q, repeat: true } : q), i));
    rep.checked = p.repeat;
    rep.disabled = !canRepeat && !p.repeat;
    rep.title = canRepeat ? 'Gelijk aan het eerdere deel met dezelfde naam' : 'Geen eerder deel met deze naam';
    tr.querySelector('[data-k=bars]').disabled = p.repeat;
    if (p.repeat) tr.classList.add('is-repeat');
    rep.addEventListener('change', e => { setPart(i, { repeat: e.target.checked }); drawParts(); });
    const nameIn = tr.querySelector('[data-k=name]');
    nameIn.addEventListener('input', e => setPart(i, { name: e.target.value }));
    nameIn.addEventListener('change', () => drawParts());
    for (const k of ['bars', 'times']) {
      tr.querySelector(`[data-k=${k}]`).addEventListener('change', e => {
        setPart(i, { [k]: e.target.value });
        e.target.value = song.parts[i][k];
      });
    }
    tr.querySelector('[data-act=up]').addEventListener('click', () => movePart(i, -1));
    tr.querySelector('[data-act=down]').addEventListener('click', () => movePart(i, 1));
    tr.querySelector('[data-act=del]').addEventListener('click', () => delPart(i));
    tb.appendChild(tr);
  });
}

function setPart(i, changes) {
  const parts = song.parts.map((p, j) => j === i ? { ...p, ...changes } : p);
  update({ parts });
}
function movePart(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= song.parts.length) return;
  const parts = song.parts.slice();
  [parts[i], parts[j]] = [parts[j], parts[i]];
  update({ parts });
  drawParts();
}
function delPart(i) {
  if (song.parts.length <= 1) return;
  const p = song.parts[i];
  const filled = song.cells[p.id].some(c => c.d) || song.chords[p.id].some(Boolean);
  if (filled && !confirm(`Deel "${p.name}" bevat ingevulde vakjes. Verwijderen?`)) return;
  update({ parts: song.parts.filter((_, j) => j !== i) });
  drawParts();
}
// pop-up 'Deel toevoegen'
const dlg = $('add-dialog');
$('add-choices').innerHTML = PART_NAMES.map(n => `<button type="button" data-name="${n}">${n}</button>`).join('');
$('add-choices').addEventListener('click', e => {
  const b = e.target.closest('button[data-name]');
  if (b) addPart(b.dataset.name);
});
$('add-custom-form').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('add-custom').value.trim();
  if (n) addPart(n);
});
$('add-cancel').addEventListener('click', () => dlg.close());
$('add-part').addEventListener('click', () => {
  $('add-custom').value = '';
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
});
function addPart(name) {
  // Bestaat het deel al, dan standaard als herhaling met dezelfde lengte.
  const parts = [...song.parts, { id: newId(), name, bars: 4, times: 1, repeat: true }];
  update({ parts });
  drawParts();
  dlg.close();
}

// ---------- weergave ----------
function drawSheet() {
  $('sheet').innerHTML = renderSheet(song);
}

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
