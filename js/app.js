// Hoofdscript: instellingen, song form, opslag en weergave. UI-teksten in het Engels.
import { defaultSong, normalizeSong, newId, PART_NAMES, CUSTOM_NAME_MAX, partLabel as labelOf, variantLabel, canMove, repeatSources, NOTE_LETTERS, ACCIDENTALS, CHORD_TYPES, CHORD_EXT_MAX, chordString, parseChord, fillCycle, guideMap, changePart, canHaveEndings, PICKUP, countLabels, canBeSame, isSame, cleanJump, jumpChoices, exitBars, codaBars, endingRanges, defaultPasses, markLimit, shownGuideAt, withGuides, isStroke, ANN_TYPES, ANN_SPAN, ANN_LABEL, cellsPerBar, playOrder, guideAt, defaultGuide, allDownGuide, hasArrows, isFirstBar } from './model.js?v=dev';
import { runTake, measureLatency, beatsPerBar, audioSupported } from './audio.js?v=dev';
import { recognizeTake } from './recognize.js?v=dev';
import { STRINGS, MAX_FRET, suggestGrips, parseGrip, gripText, gripFor, checkGrip, noteNames, gripNotes } from './fingering.js?v=dev';
import { renderSheet } from './render.js?v=dev';

const STORE_KEY = 'slagpatroon.song.v1';
const ZOOM_KEY = 'slagpatroon.zoom';
const LATENCY_KEY = 'slagpatroon.latency';   // gemeten vertraging in ms (per apparaat)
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
    Object.values(s.chords).some(arr => arr.some(Boolean)) ||
    Object.values(s.marks || {}).some(arr => arr.length > 0) ||
    Object.keys(s.guides || {}).length > 0;
}

// Elke wijziging gaat via update(). Vooraf wordt de oude stand bewaard voor Undo.
// key: opeenvolgende wijzigingen met dezelfde key binnen 1,5 s (typen in een veld)
// worden samen één Undo-stap.
function update(changes, key = null) {
  remember(key);
  song = normalizeSong({ ...song, ...changes });
  save();
  drawSheet();
}

// ---------- undo ----------
const UNDO_MAX = 200;
const history = [];
let lastKey = null, lastT = 0;
function remember(key) {
  const now = Date.now();
  if (key && key === lastKey && now - lastT < 1500) { lastT = now; return; }
  history.push(JSON.stringify(song));
  if (history.length > UNDO_MAX) history.shift();
  lastKey = key; lastT = now;
  $('undo').disabled = false;
}
function undo() {
  if (!history.length) return;
  song = normalizeSong(JSON.parse(history.pop()));
  lastKey = null;
  $('undo').disabled = history.length === 0;
  save();
  fillSettings();
  drawSheet();
}
$('undo').addEventListener('click', undo);
document.addEventListener('keydown', e => {
  const inField = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !inField) { e.preventDefault(); undo(); }
});

// ---------- settings ----------
// Menu's onder de knoppen in de topbalk; hooguit één open. Sluit met de knop, Escape
// of een tik ernaast; een tik in een pop-up (Add part) telt niet als ernaast.
const menuBtns = [...document.querySelectorAll('[data-menu]')];
const menuOpen = () => menuBtns.find(b => !$(b.dataset.menu).hidden);
function showMenu(id) {   // id leeg = alles dicht
  for (const b of menuBtns) {
    const on = b.dataset.menu === id;
    $(b.dataset.menu).hidden = !on;
    b.setAttribute('aria-expanded', String(on));
  }
}
for (const b of menuBtns) b.addEventListener('click', () => showMenu($(b.dataset.menu).hidden ? b.dataset.menu : ''));
document.addEventListener('pointerdown', e => {
  if (menuOpen() && !e.target.closest('.menu, [data-menu], dialog')) showMenu('');
});
document.addEventListener('keydown', e => {
  const b = menuOpen();
  if (e.key !== 'Escape' || !b || document.querySelector('dialog[open]')) return;
  showMenu('');
  b.focus();
});

function fillSettings() {
  for (const k of ['title', 'artist', 'ts', 'bpm', 'feel', 'capo']) $(k).value = song[k];
  $('res').value = String(song.res);
  fillPickup();
  drawParts();
}

// Opmaat: aantal vakjes vóór maat 1, met de tellen erbij
function fillPickup() {
  const labels = countLabels(song.ts, song.res);
  $('pickup').innerHTML = '<option value="0">–</option>' + labels.slice(1).map((_, k) =>
    `<option value="${k + 1}">${k + 1}: ${labels.slice(-(k + 1)).join(' ')}</option>`).join('');
  $('pickup').value = String(song.pickup);
  $('pickup').disabled = !song.parts.length;
}
$('pickup').addEventListener('change', e => {
  const n = Number(e.target.value), gone = cellsPerBar(song.ts, song.res) - n;
  const lost = song.pickup && (n ? song.cells[PICKUP].slice(0, gone).some(c => c.d) || song.chords[PICKUP].slice(0, gone).some(Boolean)
    : song.cells[PICKUP].some(c => c.d) || song.chords[PICKUP].some(Boolean));
  if (lost && !confirm('This removes filled-in cells of the pickup. Continue?')) { fillPickup(); return; }
  update({ pickup: n });
});

for (const k of ['title', 'artist', 'capo']) $(k).addEventListener('input', e => update({ [k]: e.target.value }, k));
$('feel').addEventListener('change', e => update({ feel: e.target.value }));
$('bpm').addEventListener('change', e => { update({ bpm: e.target.value }); $('bpm').value = song.bpm; });

function changeGridType(key, value) {
  if (hasContent(song) && !confirm('Changing the time signature or resolution clears all filled-in cells and chords. Continue?')) {
    fillSettings();
    return;
  }
  // de opmaat houdt bij een andere resolutie dezelfde lengte
  const pickup = key === 'ts' ? 0 : value === song.res ? song.pickup : value === 16 ? song.pickup * 2 : Math.floor(song.pickup / 2);
  update({ [key]: value, cells: {}, chords: {}, marks: {}, guides: {}, same: {}, pickup });
  fillPickup();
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
      </div>
      <div class="endings"></div>`;
    drawEndings(i, row.querySelector('.endings'));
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
      nameIn.addEventListener('input', e => setPart(i, { name: e.target.value }, 'name' + p.id));
      nameIn.addEventListener('change', () => drawParts());
    }
    for (const k of ['bars', 'times']) {
      row.querySelector(`[data-k=${k}]`).addEventListener('change', e => {
        // minder Repeats dan eindes (of Bars 1): dan vervallen de laatste eindes
        const n = Number(e.target.value), keep = n < 2 ? 0 : k === 'times' ? n : Infinity;
        if (endingFilled(i, Math.max(1, keep)) && !confirm('This removes one or more endings and what is filled in there. Continue?')) {
          e.target.value = song.parts[i][k];
          return;
        }
        setPart(i, { [k]: e.target.value });
        if (k === 'times' && song.parts[i].repeatOf) drawParts();
        else e.target.value = song.parts[i][k];
        drawEndings(i, row.querySelector('.endings'));
      });
    }
    row.querySelector('[data-act=up]').addEventListener('click', () => movePart(i, -1));
    row.querySelector('[data-act=down]').addEventListener('click', () => movePart(i, 1));
    row.querySelector('[data-act=del]').addEventListener('click', () => delPart(i));
    box.appendChild(row);
  });
  fillPickup();
  drawJump();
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

function setPart(i, changes, key = null) {
  update(changePart(song, i, changes), key);
  drawJump();
}

// Volta: alleen bij een eigen grid met Repeats en Bars 2 of meer. Per einde het aantal
// maten en bij welke keren het hoort.
function endingFilled(i, from = 1, to = Infinity) {   // staat er iets in einde from t/m to?
  const p = song.parts[i], cpb = cellsPerBar(song.ts, song.res);
  return endingRanges(p).some((r, k) => {
    if (k < from || k > to) return false;
    const a = r.from * cpb, b = r.to * cpb;
    return song.cells[p.id].slice(a, b).some(c => c.d) || song.chords[p.id].slice(a, b).some(Boolean) ||
      song.marks[p.id].some(m => m.i >= a && m.i < b);
  });
}
function drawEndings(i, box) {
  const p = song.parts[i];
  box.hidden = !canHaveEndings(p);
  box.innerHTML = '';
  if (box.hidden) return;
  const ends = p.endings || [];
  const set = list => { setPart(i, { endings: list }); drawEndings(i, box); };
  const count = ends.length;
  box.innerHTML = endingRanges(p).map((r, k) => `
    <div class="ending">
      <b>${r.label}</b>
      <label>Bars <input type="number" inputmode="numeric" min="1" max="${k ? 16 : p.bars - 1}" data-k="${k}" aria-label="Bars in ending ${r.label}" value="${ends[k].bars}"></label>
      ${k ? `<button type="button" data-del="${k}" aria-label="Remove ending ${r.label}">✕</button>` : ''}
      ${p.times > count ? `<span class="passes" role="group" aria-label="Played on times">${Array.from({ length: p.times }, (_, q) => {
        const on = ends[k].on.includes(q + 1), owner = ends.find(e => e.on.includes(q + 1));
        const fixed = !on && (q + 1 === p.times || owner.on.length < 2);
        return `<button type="button" data-e="${k}" data-q="${q + 1}" class="${on ? 'on' : ''}" aria-pressed="${on}"${fixed ? ' disabled' : ''}>${q + 1}</button>`;
      }).join('')}</span>` : ''}
    </div>`).join('') + (count < p.times ? `<button type="button" data-add>${count ? '+ Ending' : '+ Endings (volta)'}</button>` : '');
  const add = box.querySelector('[data-add]');
  if (add) add.addEventListener('click', () => {
    const list = count ? [...ends, { bars: ends[count - 1].bars }] : [{ bars: 1 }, { bars: 1 }];
    const on = defaultPasses(list.length, p.times);
    set(list.map((e, k) => ({ bars: e.bars, on: on[k] })));
  });
  for (const inp of box.querySelectorAll('input')) inp.addEventListener('change', () => {
    const k = Number(inp.dataset.k), max = Number(inp.max);
    const bars = Math.min(max, Math.max(1, Math.round(Number(inp.value)) || 1));
    // alleen het veld bijwerken: opnieuw tekenen zou de focus van het volgende veld weghalen
    setPart(i, { endings: song.parts[i].endings.map((e, j) => (j === k ? { ...e, bars } : e)) });
    inp.value = song.parts[i].endings[k].bars;
  });
  for (const b of box.querySelectorAll('[data-del]')) b.addEventListener('click', () => {
    const k = Number(b.dataset.del);
    if (endingFilled(i, k, k) && !confirm('This ending has filled-in cells. Remove it?')) return;
    const cur = song.parts[i].endings;
    if (cur.length === 2) { set(null); return; }
    const list = cur.map((e, j) => ({ bars: e.bars, old: j })).filter(e => e.old !== k);
    const on = defaultPasses(list.length, p.times);
    set(list.map((e, j) => ({ ...e, on: on[j] })));
  });
  for (const b of box.querySelectorAll('[data-q]')) b.addEventListener('click', () => {
    const k = Number(b.dataset.e), q = Number(b.dataset.q);
    const cur = song.parts[i].endings;
    if (cur[k].on.includes(q)) return;                    // verplaatsen doe je bij het andere einde
    set(cur.map((e, j) => ({ ...e, on: j === k ? [...e.on, q] : e.on.filter(x => x !== q) })));
  });
}
// ---- sprong: D.S. / D.C. al Coda of al Fine ----
function drawJump() {
  const box = $('jump'), j = song.jump;
  const opts = (list, sel) => list.map(p => `<option value="${p.id}"${p.id === sel ? ' selected' : ''}>${esc(partLabel(p))}</option>`).join('');
  let html;
  if (!j) html = `<button type="button" data-j="add"${song.parts.length ? '' : ' disabled'}>+ Jump (D.S. / D.C.)</button>`;
  else {
    const c = jumpChoices(song.parts, j), p = song.parts.find(q => q.id === j.exit);
    const cb = j.al === 'Coda' ? codaBars(song.parts, song.parts.findIndex(q => q.id === j.coda)) : [];
    const types = [['DS', 'Coda'], ['DC', 'Coda'], ['DS', 'Fine'], ['DC', 'Fine']];
    const last = j.al === 'Coda' ? 'To Coda after' : 'Fine after';
    html = `<div class="jump-row"><b>Jump</b>
        <select data-j="type" aria-label="Jump">${types.map(([t, a]) => `<option value="${t} ${a}"${t === j.type && a === j.al ? ' selected' : ''}>${t === 'DS' ? 'D.S.' : 'D.C.'} al ${a}</option>`).join('')}</select>
        <button type="button" data-j="del" aria-label="Remove jump">✕</button></div>
      ${j.type === 'DS' ? `<label class="jump-row"><span>Back to</span><select data-j="back">${opts(c.back, j.back)}</select></label>` : ''}
      <div class="jump-row"><span>${last}</span><select data-j="exit" aria-label="${last}, part">${opts(c.exit, j.exit)}</select>
        ${p.repeatOf ? '' : `<select data-j="bar" aria-label="${last}, bar">${exitBars(song.parts, j, p).map((b, k) => `<option value="${b}"${b === j.bar ? ' selected' : ''}>bar ${k + 1}</option>`).join('')}</select>`}</div>
      ${j.al === 'Coda' ? `<div class="jump-row"><span>Coda</span><select data-j="coda" aria-label="Coda, part">${opts(c.coda, j.coda)}</select>
        ${cb.length > 1 ? `<select data-j="codaBar" aria-label="Coda, from bar">${cb.map(b => `<option value="${b}"${b === j.codaBar ? ' selected' : ''}>${b ? `from bar ${b + 1}` : 'whole part'}</option>`).join('')}</select>` : ''}</div>` : ''}
      <label class="jump-row"><span>With repeats</span><input type="checkbox" data-j="rep"${j.rep ? ' checked' : ''}></label>`;
  }
  if (box.dataset.html === html) return;                  // niets veranderd: focus houden
  box.dataset.html = html;
  box.innerHTML = html;
}
// Voorstel voor de coda: een part met de naam Coda; anders het laatste part, met zijn
// laatste twee maten als het een eigen grid zonder herhaling heeft.
function withCoda(j) {
  if (j.al !== 'Coda' || (j.coda && song.parts.some(p => p.id === j.coda))) return j;
  const named = song.parts.slice(1).filter(p => p.name.trim().toLowerCase() === 'coda').pop();
  if (named) return { ...j, coda: named.id, codaBar: 0 };
  const p = song.parts[song.parts.length - 1];
  return { ...j, coda: p.id, codaBar: p.repeatOf || p.times > 1 || p.bars < 2 ? 0 : Math.max(1, p.bars - 2) };
}
function setJump(j) {
  const jump = cleanJump(song.parts, withCoda(j));
  if (!jump) { alert('Add a part for the coda first, or make the last part longer.'); drawParts(); return; }
  update({ jump });
  drawParts();
}
$('jump').addEventListener('click', e => {
  const b = e.target.closest('button[data-j]');
  if (!b) return;
  if (b.dataset.j === 'del') { update({ jump: null }); drawJump(); return; }
  const by = n => song.parts.filter(p => !p.repeatOf && p.name === n)[0];
  const verse = by('Verse'), chorus = by('Chorus');
  setJump({ type: 'DS', al: 'Coda', back: (verse || song.parts[0]).id, exit: chorus ? chorus.id : null, bar: 999, coda: null, codaBar: 0, rep: false });
});
$('jump').addEventListener('change', e => {
  const k = e.target.dataset.j, v = e.target.value, j = song.jump;
  if (!j) return;
  if (k === 'type') { const [type, al] = v.split(' '); setJump({ ...j, type, al, back: j.back || song.parts[0].id }); }
  else if (k === 'rep') setJump({ ...j, rep: e.target.checked });
  else if (k === 'bar') setJump({ ...j, bar: Number(v) });
  else if (k === 'exit') setJump({ ...j, exit: v, bar: 999 });
  else if (k === 'codaBar') setJump({ ...j, codaBar: Number(v) });
  else if (k === 'coda') { const p = song.parts.find(q => q.id === v); setJump({ ...j, coda: v, codaBar: p.repeatOf || p.times > 1 || p.name === 'Coda' ? 0 : Math.max(1, p.bars - 2) }); }
  else setJump({ ...j, [k]: v });
});
// Verplaatsen of verwijderen van een part kan de sprong veranderen: eerst vragen.
function jumpOk(parts) {
  if (!song.jump) return true;
  const next = cleanJump(parts, song.jump);
  if (JSON.stringify(next) === JSON.stringify(song.jump)) return true;
  return confirm(next ? 'This changes the D.S./D.C. jump. Check it afterwards. Continue?' : 'This removes the D.S./D.C. jump. Continue?');
}

function movePart(i, dir) {
  // Een 'Repeat of' blijft onder zijn origineel.
  if (!canMove(song.parts, i, dir)) return;
  const j = i + dir;
  const parts = song.parts.slice();
  [parts[i], parts[j]] = [parts[j], parts[i]];
  if (!jumpOk(parts)) return;
  update({ parts });
  drawParts();
}
function delPart(i) {
  const p = song.parts[i];
  const repeats = song.parts.filter(q => q.repeatOf === p.id);
  const filled = !p.repeatOf && (song.cells[p.id].some(c => c.d) || song.chords[p.id].some(Boolean));
  let msg = '';
  if (filled) msg += `"${p.name}" has filled-in cells. `;
  if (repeats.length) msg += `Its ${repeats.length} repeat(s) will be deleted too. `;
  if (msg && !confirm(msg + 'Delete?')) return;
  const parts = song.parts.filter(q => q !== p && q.repeatOf !== p.id);
  if (!jumpOk(parts)) return;
  update({ parts });
  drawParts();
}

// Invoerveld in een pop-up: pas zichtbaar na een tik op zijn knop. Een iPad zet bij het
// openen van een pop-up de focus op het eerste zichtbare invoerveld, en dan springt het
// toetsenbord meteen open. Zet dus nooit een zichtbaar tekstveld in een pop-up.
function showField(btn, box, on, input = box) {
  box.hidden = !on;
  btn.setAttribute('aria-expanded', String(on));
  if (on) input.focus(); else input.blur();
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
$('add-other').addEventListener('click', () => showField($('add-other'), $('add-custom-form'), $('add-custom-form').hidden, $('add-custom')));
$('add-cancel').addEventListener('click', () => dlg.close());
$('add-part').addEventListener('click', () => {
  $('add-custom').value = '';
  showField($('add-other'), $('add-custom-form'), false, $('add-custom'));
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
  hiKey = '';   // markering van de lopende maat opnieuw zetten
}

// ---------- vakjes en akkoorden aantikken ----------
// Onderste rij, kort tikken: eerst de slag van het pijltje erboven, dan de andere → x → R → rustteken → leeg. Lang indrukken (500 ms,
// of rechtsklik): paneel met accent, staccato/choke en fermate. Regel onder het grid:
// tik = aanwijzing kiezen. Akkoordrij: tik = akkoordpaneel. Scrollen telt niet als tik.
const LONG_MS = 500, MOVE_PX = 10;
let press = null;

function setCell(pid, i, fn) {
  const arr = song.cells[pid];
  if (!arr || !arr[i]) return;
  update({ cells: { ...song.cells, [pid]: arr.map((c, j) => (j === i ? fn(c) : c)) } });
}
// Een regel wordt hoger of lager als er pijltjes bij komen of verdwijnen: scroll mee,
// zodat het aangetikte vakje onder de vinger blijft.
function keepInPlace(pid, i, fn) {
  const top = () => {
    const el = $('sheet').querySelector(`.hit-fill[data-part="${pid}"][data-i="${i}"]`);
    return el ? el.getBoundingClientRect().top : 0;
  };
  const t0 = top();
  fn();
  const dy = top() - t0;
  if (Math.abs(dy) > 0.5) window.scrollBy({ top: dy, behavior: 'instant' });
}
// geldende richting (D/U) boven een vakje, los van wat er is ingevuld
function dirAt(pid, i) {
  const cpb = cellsPerBar(song.ts, song.res);
  return guideMap(song)[pid][Math.floor(i / cpb)][i % cpb];
}
function cycleCell(pid, i) {
  if (!cellOf(pid, i)) return;
  const cycle = fillCycle(dirAt(pid, i));
  keepInPlace(pid, i, () => setCell(pid, i, c => {
    const d = cycle[(cycle.indexOf(c.d) + 1) % cycle.length];
    // accent en staccato horen bij een slag; bij rust of leeg vervallen ze
    return { ...c, d, a: isStroke(d) && c.a, s: isStroke(d) && c.s, f: Boolean(d) && c.f, u: false };
  }));
}
const barOf = i => Math.floor(i / cellsPerBar(song.ts, song.res));
const sameAt = (pid, i) => isSame(song, pid, barOf(i));   // %-maat: tik opent het paneel van de maat
const cellOf = (pid, i) => (song.cells[pid] || [])[i];

const sheet = $('sheet');
sheet.addEventListener('pointerdown', e => {
  lastPointerMouse = e.pointerType === 'mouse';
  const el = e.target.closest('.hit');
  if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const kind = ['fill', 'ann', 'arrow'].find(k => el.classList.contains('hit-' + k)) || 'chord';
  press = { pid: el.dataset.part, i: Number(el.dataset.i), kind, x: e.clientX, y: e.clientY, long: false, timer: null };
  if (kind === 'fill' || kind === 'arrow') {
    press.timer = setTimeout(() => {
      if (!press) return;
      press.long = true;
      if (navigator.vibrate) navigator.vibrate(15);
      if (press.kind === 'fill' && !sameAt(press.pid, press.i)) openMarks(press.pid, press.i);
      else openGuide(press.pid, Math.floor(press.i / cellsPerBar(song.ts, song.res)));
    }, LONG_MS);
  }
});
sheet.addEventListener('pointermove', e => {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > MOVE_PX) cancelPress();
});
sheet.addEventListener('pointercancel', cancelPress);
sheet.addEventListener('pointerup', e => {
  if (!press) return;
  const p = press;
  cancelPress();
  if (p.long) return;
  const el = e.target.closest('.hit');
  if (!el || el.dataset.part !== p.pid || Number(el.dataset.i) !== p.i) return;
  if ((p.kind === 'fill' || p.kind === 'arrow') && sameAt(p.pid, p.i)) panelTap = { ...p, kind: 'bar' };
  else if (p.kind === 'fill') cycleCell(p.pid, p.i);
  else if (p.kind === 'arrow') tapArrow(p.pid, p.i);
  // akkoord, aanwijzing of pijltjespaneel: paneel pas openen bij het click-event van dezelfde tik,
  // anders valt die klik meteen op een knop in het paneel
  else panelTap = p;
});
let panelTap = null;
sheet.addEventListener('click', e => {
  const t = panelTap;
  panelTap = null;
  const el = e.target.closest('.hit');
  if (!t || !el || el.dataset.part !== t.pid || Number(el.dataset.i) !== t.i) return;
  if (t.kind === 'bar') openGuide(t.pid, barOf(t.i));
  else if (t.kind === 'chord') openChord(t.pid, t.i);
  else openAnn(t.pid, t.i);
});
function cancelPress() {
  if (press && press.timer) clearTimeout(press.timer);
  press = null;
}
let lastPointerMouse = false;
sheet.addEventListener('contextmenu', e => {
  const el = e.target.closest('.hit');
  if (!el) return;
  e.preventDefault();
  const same = sameAt(el.dataset.part, Number(el.dataset.i));
  if (lastPointerMouse && el.classList.contains('hit-fill') && same) openGuide(el.dataset.part, barOf(Number(el.dataset.i)));
  if (lastPointerMouse && el.classList.contains('hit-fill') && !same) openMarks(el.dataset.part, Number(el.dataset.i));
  if (lastPointerMouse && el.classList.contains('hit-arrow')) openGuide(el.dataset.part, Math.floor(Number(el.dataset.i) / cellsPerBar(song.ts, song.res)));
});

// Panelen: een klik telt pas na een pointerdown ín het paneel. Zo valt het loslaten
// van een lange druk (of de tik die het paneel opende) nooit op een knop.
function armOnPress(dlg) {
  dlg.addEventListener('pointerdown', () => { dlg.armed = true; });
  dlg.addEventListener('click', e => { if (!dlg.armed) { e.preventDefault(); e.stopPropagation(); } }, true);
}
function openDlg(dlg) {
  dlg.armed = false;
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}

// ---- pijltjes boven het grid ----
// Boven de eerste maat standaard neer-op. Tik boven een vakje: neer → op → leeg. Tik
// boven het eerste vakje van een maat zonder pijltjes: de hele maat neer-op. Lang
// indrukken (of rechtsklik): paneel voor de hele maat.
// Ingevulde slagen draaien mee (withGuides).
function guidesWith(pid, bar, pat) {
  const g = { ...((song.guides || {})[pid] || {}) };
  if (pat) g[bar] = pat; else delete g[bar];
  const guides = { ...(song.guides || {}) };
  if (Object.keys(g).length) guides[pid] = g; else delete guides[pid];
  return guides;
}
const noArrows = () => '.'.repeat(cellsPerBar(song.ts, song.res));
function setGuide(pid, bar, pat, force = pat) {
  const removeAll = !pat;
  // boven de eerste maat 'geen pijltjes' bewaren als puntjes (anders komt neer-op terug)
  if (!hasArrows(pat)) pat = isFirstBar(song, pid, bar) ? noArrows() : null;
  const f = hasArrows(force) ? { pid, bar, pat: force } : null;
  let ch = withGuides(song, guidesWith(pid, bar, pat), f);
  // Remove all arrows bij een maat met automatische pijltjes: ook dan puntjes bewaren
  if (removeAll && shownGuideAt({ ...song, ...ch }, pid, bar)) ch = withGuides(song, guidesWith(pid, bar, noArrows()), f);
  keepInPlace(pid, bar * cellsPerBar(song.ts, song.res), () => update(ch));
}
const NEXT_ARROW = { '.': 'D', D: 'U', U: '.' };
function tapArrow(pid, i) {
  const cpb = cellsPerBar(song.ts, song.res);
  const bar = Math.floor(i / cpb), j = i % cpb;
  const shown = shownGuideAt(song, pid, bar);
  if (!shown && j === 0) { setGuide(pid, bar, defaultGuide(cpb)); return; }
  const own = guideAt(song, pid, bar) || noArrows();
  const at = ch => own.slice(0, j) + ch + own.slice(j + 1);
  const only = ch => noArrows().slice(0, j) + ch + noArrows().slice(j + 1);
  const s = shown ? shown[j] : '.';
  const whole = !isFirstBar(song, pid, bar) && shown && shown !== own && !shown.includes('.');
  if (s !== '.' && (whole || s !== own[j])) {
    // automatisch pijltje: omdraaien; een eigen pijltje is alleen nodig als het geldende
    // patroon die richting niet al geeft
    const to = s === 'D' ? 'U' : 'D';
    if (to === dirAt(pid, i)) { setGuide(pid, bar, own, only(to)); return; }
    const carried = guideMap({ ...song, guides: guidesWith(pid, bar, at('.')) })[pid][bar][j];
    setGuide(pid, bar, at(whole && carried === to ? '.' : to), only(to));
    return;
  }
  const next = NEXT_ARROW[s];
  setGuide(pid, bar, at(next), only(next));
}
const guideDlg = $('guide-dialog');
armOnPress(guideDlg);
let guideFor = null;   // { pid, bar }
function openGuide(pid, bar) {
  guideFor = { pid, bar };
  const same = isSame(song, pid, bar), p = song.parts.find(q => q.id === pid);
  $('guide-same').hidden = same || !p || !canBeSame(p, bar);
  $('guide-write').hidden = !same;
  for (const id of ['guide-du', 'guide-d', 'guide-remove', 'guide-hint']) $(id).hidden = same;
  openDlg(guideDlg);
}
function closeGuide(pat) {
  if (guideFor && pat !== undefined) setGuide(guideFor.pid, guideFor.bar, pat);
  guideFor = null;
  guideDlg.close();
}
$('guide-du').addEventListener('click', () => closeGuide(defaultGuide(cellsPerBar(song.ts, song.res))));
$('guide-d').addEventListener('click', () => closeGuide(allDownGuide(cellsPerBar(song.ts, song.res))));
$('guide-remove').addEventListener('click', () => closeGuide(''));
function setSame(on) {
  const { pid, bar } = guideFor, cpb = cellsPerBar(song.ts, song.res);
  const own = song.cells[pid].slice(bar * cpb, (bar + 1) * cpb), prev = song.cells[pid].slice((bar - 1) * cpb, bar * cpb);
  if (on && own.some(c => c.d) && own.some((c, j) => c.d !== prev[j].d) && !confirm('This bar has its own strokes. Replace them with %?')) return;
  const s = { ...((song.same || {})[pid] || {}) };
  if (on) s[bar] = true; else delete s[bar];
  closeGuide(undefined);
  keepInPlace(pid, bar * cpb, () => update({ same: { ...song.same, [pid]: s } }));
}
$('guide-same').addEventListener('click', () => setSame(true));
$('guide-write').addEventListener('click', () => setSame(false));
$('guide-cancel').addEventListener('click', () => closeGuide(undefined));

// ---- paneel accent / staccato / palm mute ----
const marksDlg = $('marks-dialog');
armOnPress(marksDlg);
let marksAt = null;
function drawMarks() {
  const c = cellOf(marksAt.pid, marksAt.i);
  if (!c) return;
  const stroke = isStroke(c.d);
  for (const [k, id] of [['a', 'mk-accent'], ['s', 'mk-stac'], ['f', 'mk-ferm']]) {
    $(id).setAttribute('aria-pressed', String(Boolean(c[k])));
    $(id).classList.toggle('on', Boolean(c[k]));
  }
  $('mk-accent').disabled = !stroke;
  $('mk-stac').disabled = !stroke;
  $('mk-ferm').disabled = !c.d;
  $('marks-note').hidden = stroke;
}
function openMarks(pid, i) {
  marksAt = { pid, i };
  drawMarks();
  openDlg(marksDlg);
}
for (const [k, id] of [['a', 'mk-accent'], ['s', 'mk-stac'], ['f', 'mk-ferm']]) {
  $(id).addEventListener('click', () => {
    if (!marksAt) return;
    setCell(marksAt.pid, marksAt.i, c => ({ ...c, [k]: !c[k], u: false }));
    drawMarks();
  });
}
$('mk-done').addEventListener('click', () => { marksAt = null; marksDlg.close(); });

// ---- aanwijzing onder het grid: PM, let ring, cresc., dim., p, mp, mf, f, rit., a tempo ----
const annDlg = $('ann-dialog');
armOnPress(annDlg);
let annAt = null;   // { pid, i, t, n, existing }
$('ann-types').innerHTML = ANN_TYPES.map(t => `<button type="button" data-ann="${t}">${ANN_LABEL[t]}</button>`).join('');
const cellName = (i) => {
  const cpb = cellsPerBar(song.ts, song.res);
  return `bar ${Math.floor(i / cpb) + 1}, cell ${(i % cpb) + 1}`;
};
function drawAnn() {
  for (const b of annDlg.querySelectorAll('[data-ann]')) b.classList.toggle('on', b.dataset.ann === annAt.t);
  const span = ANN_SPAN.includes(annAt.t);
  $('ann-len-wrap').hidden = !span;
  $('ann-len').textContent = `${annAt.n} cell${annAt.n > 1 ? 's' : ''} (to ${cellName(annAt.i + annAt.n - 1)})`;
  $('ann-ok').disabled = !annAt.t;
}
function openAnn(pid, i) {
  const cur = ((song.marks || {})[pid] || []).find(m => m.i === i);
  const cpb = cellsPerBar(song.ts, song.res);
  annAt = { pid, i, t: cur ? cur.t : '', n: cur ? cur.n : cpb - (i % cpb), existing: Boolean(cur) };
  $('ann-where').textContent = cellName(i);
  $('ann-delete').disabled = !cur;
  drawAnn();
  openDlg(annDlg);
}
const annMax = () => (annAt.pid === PICKUP ? cellsPerBar(song.ts, song.res)
  : markLimit(song.parts.find(p => p.id === annAt.pid), cellsPerBar(song.ts, song.res), annAt.i)) - annAt.i;
$('ann-types').addEventListener('click', e => {
  const b = e.target.closest('[data-ann]');
  if (!b) return;
  annAt.t = b.dataset.ann;
  drawAnn();
});
$('ann-minus').addEventListener('click', () => { annAt.n = Math.max(1, annAt.n - 1); drawAnn(); });
$('ann-plus').addEventListener('click', () => { annAt.n = Math.min(annMax(), annAt.n + 1); drawAnn(); });
function setAnn(m) {
  const { pid, i } = annAt;
  const list = ((song.marks || {})[pid] || []).filter(x => x.i !== i);
  if (m) list.push(m);
  update({ marks: { ...song.marks, [pid]: list } });
  annAt = null;
  annDlg.close();
}
$('ann-ok').addEventListener('click', () => {
  if (!annAt.t) return;
  setAnn({ i: annAt.i, t: annAt.t, n: ANN_SPAN.includes(annAt.t) ? annAt.n : 1 });
});
$('ann-delete').addEventListener('click', () => setAnn(null));
$('ann-cancel').addEventListener('click', () => { annAt = null; annDlg.close(); });

// ---- akkoordpaneel in stappen: grondtoon (C-B) + eventueel ♯/♭, soort (of eigen
// soort), eventueel bastoon (C-B + eventueel ♯/♭); wissen ----
const chordDlg = $('chord-dialog');
armOnPress(chordDlg);
let chordAt = null;      // { pid, i }
let pick = null;         // { root, acc, ext, bass, bassAcc }

const letterBtns = attr => NOTE_LETTERS.map(n => `<button type="button" ${attr}="${n}">${n}</button>`).join('');
// ♯/♭ in een eigen span, zodat het teken (Noto Music) midden in de knop staat
const accBtns = attr => ACCIDENTALS.map(a => `<button type="button" class="acc" ${attr}="${a}"><span class="${a === '♯' ? 'sharp' : 'flat'}">${a}</span></button>`).join('');
$('chord-roots').innerHTML = letterBtns('data-root');
$('chord-acc').innerHTML = accBtns('data-acc');
$('chord-exts').innerHTML = CHORD_TYPES.map(t => `<button type="button" data-ext="${t}">${t || 'maj'}</button>`).join('');
$('chord-basses').innerHTML = letterBtns('data-bass');   // geen basnoot is standaard
$('chord-bass-acc').innerHTML = accBtns('data-bassacc');

const pickString = p => chordString({ root: p.root ? p.root + p.acc : '', ext: p.ext, bass: p.bass ? p.bass + p.bassAcc : '' });
function drawPick() {
  const custom = !CHORD_TYPES.includes(pick.ext);
  const on = (sel, key, val) => { for (const b of chordDlg.querySelectorAll(sel)) b.classList.toggle('on', b.dataset[key] === val); };
  on('[data-root]', 'root', pick.root);
  on('[data-acc]', 'acc', pick.acc);
  on('[data-ext]', 'ext', custom ? null : pick.ext);
  on('[data-bass]', 'bass', pick.bass);
  on('[data-bassacc]', 'bassacc', pick.bassAcc);
  for (const b of chordDlg.querySelectorAll('[data-bassacc]')) b.disabled = !pick.bass;
  $('chord-other').classList.toggle('on', custom);
  $('chord-other').textContent = custom ? `Other type: ${pick.ext}` : 'Other type…';
  $('chord-preview').textContent = pickString(pick);
  $('chord-ok').disabled = !pick.root;
}
function openChord(pid, i) {
  chordAt = { pid, i };
  const cur = (song.chords[pid] || [])[i] || '';
  const c = parseChord(cur);
  pick = /^[A-G][♯♭]?$/.test(c.root)
    ? { root: c.root[0], acc: c.root[1] || '', ext: c.ext, bass: c.bass ? c.bass[0] : '', bassAcc: c.bass ? c.bass[1] || '' : '' }
    : { root: '', acc: '', ext: '', bass: '', bassAcc: '' };
  $('chord-ext-input').value = CHORD_TYPES.includes(pick.ext) ? '' : pick.ext;
  showField($('chord-other'), $('chord-ext-input'), false);
  $('chord-clear').disabled = !cur;
  drawPick();
  openDlg(chordDlg);
}
function setChord(v) {
  if (!chordAt) return;
  const { pid, i } = chordAt;
  const arr = song.chords[pid];
  // de akkoordenlijst bovenaan kan langer of korter worden: vakje op zijn plek houden
  if (arr && (arr[i] || '') !== v) keepInPlace(pid, i, () => update({ chords: { ...song.chords, [pid]: arr.map((c, j) => (j === i ? v : c)) } }));
  closeChord();
}
function closeChord() { chordAt = null; chordDlg.close(); }

chordDlg.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !pick) return;
  const d = b.dataset;
  if ('root' in d) pick.root = d.root;
  else if ('acc' in d) pick.acc = pick.acc === d.acc ? '' : d.acc;          // nog eens tikken = uit
  else if ('ext' in d) { pick.ext = d.ext; $('chord-ext-input').value = ''; showField($('chord-other'), $('chord-ext-input'), false); }
  else if ('bass' in d) { pick.bass = pick.bass === d.bass ? '' : d.bass; if (!pick.bass) pick.bassAcc = ''; }   // nog eens tikken = geen basnoot
  else if ('bassacc' in d) pick.bassAcc = pick.bassAcc === d.bassacc ? '' : d.bassacc;
  else return;
  drawPick();
});
$('chord-other').addEventListener('click', () => showField($('chord-other'), $('chord-ext-input'), $('chord-ext-input').hidden));
$('chord-ext-input').addEventListener('input', e => {
  const v = e.target.value.trim().replace(/#/g, '♯').slice(0, CHORD_EXT_MAX);
  pick.ext = v;
  drawPick();
});
$('chord-ok').addEventListener('click', () => { if (pick.root) setChord(pickString(pick)); });
$('chord-clear').addEventListener('click', () => setChord(''));
$('chord-cancel').addEventListener('click', closeChord);


// ---- greep van een akkoord: tik op een regel in de akkoordenlijst ----
const gripDlg = $('grip-dialog');
armOnPress(gripDlg);
let gripAt = null, grip = null;      // akkoordnaam, frets per snaar (-1 = x)
$('grip-strings').innerHTML = STRINGS.map((s, k) =>
  `<div><b>${s}</b><button type="button" data-s="${k}" data-d="1" aria-label="String ${6 - k}, higher">+</button><output></output><button type="button" data-s="${k}" data-d="-1" aria-label="String ${6 - k}, lower">−</button></div>`).join('');
sheet.addEventListener('click', e => {
  const el = e.target.closest('.grip-hit');
  if (el) openGrip(el.dataset.chord);
});
function openGrip(name) {
  gripAt = name;
  grip = gripFor(song, name) || [-1, -1, -1, -1, -1, -1];
  const list = suggestGrips(name);
  $('grip-name').textContent = name;
  $('grip-list').innerHTML = list.map(g => `<button type="button" data-g="${gripText(g)}">${gripText(g)}</button>`).join('') ||
    '<p class="hint">No suggestion for this chord type. Set each string below.</p>';
  $('grip-reset').disabled = !list.length;
  drawGrip();
  openDlg(gripDlg);
}
function drawGrip() {
  const t = gripText(grip);
  for (const b of $('grip-list').querySelectorAll('button')) b.classList.toggle('on', b.dataset.g === t);
  $('grip-strings').querySelectorAll('output').forEach((o, k) => { o.textContent = grip[k] < 0 ? 'x' : grip[k]; });
  for (const b of $('grip-strings').querySelectorAll('button')) b.disabled = b.dataset.d === '1' ? grip[b.dataset.s] >= MAX_FRET : grip[b.dataset.s] < 0;
  const r = checkGrip(gripAt, grip), played = grip.some(f => f >= 0);
  let msg = 'Low E to high e. x = not played, 0 = open. With a capo, count from the capo.';
  if (played) msg = `Notes: ${gripNotes(gripAt, grip).join(' ')}.`;
  if (played && r && r.wrong.length) msg += ` Not in ${gripAt}: ${noteNames(gripAt, r.wrong).join(', ')}.`;
  if (played && r && r.missing.length) msg += ` Missing: ${noteNames(gripAt, r.missing).join(', ')}.`;
  if (played && r && !r.bass) msg += ' The lowest note is not the bass note.';
  $('grip-notes').textContent = msg;
  $('grip-ok').disabled = !played;
}
gripDlg.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !grip) return;
  if (b.dataset.g) grip = parseGrip(b.dataset.g);
  else if (b.dataset.s) grip = grip.map((v, k) => (k === Number(b.dataset.s) ? v + Number(b.dataset.d) : v));
  else return;
  drawGrip();
});
function saveGrip(g) {
  const grips = { ...song.grips }, std = suggestGrips(gripAt)[0];
  // gelijk aan de standaardgreep: niets opslaan
  if (g && !(std && gripText(std) === gripText(g))) grips[gripAt] = gripText(g); else delete grips[gripAt];
  if (JSON.stringify(grips) !== JSON.stringify(song.grips)) update({ grips });
  closeGrip();
}
function closeGrip() { gripAt = grip = null; gripDlg.close(); }
$('grip-ok').addEventListener('click', () => saveGrip(grip));
$('grip-reset').addEventListener('click', () => saveGrip(null));
$('grip-cancel').addEventListener('click', closeGrip);

// ---------- opnemen (stap 4) ----------
// Start: 1 maat voortellen, dan meeklikken en opnemen tot het eind van het nummer
// (playOrder: met Repeats en herhalingen). Onderin staan part, maat en tel; de lopende
// maat licht op in het blad. De opname blijft alleen in het geheugen (lastTake).
let take = null;        // { abort } tijdens een opname
let lastTake = null;    // laatste opname, voor de herkenning in stap 5
let hiKey = '';

function latencyText() {
  const v = localStorage.getItem(LATENCY_KEY);
  return v === null ? 'Latency: not calibrated (0 ms is used).' : `Latency: ${v} ms (calibrated on this device).`;
}
function highlight(ownerId, barInPart) {
  const key = ownerId ? `${ownerId}:${barInPart}` : '';
  if (key === hiKey) return;
  hiKey = key;
  for (const el of document.querySelectorAll('.blk .hit.now')) el.classList.remove('now');
  if (!ownerId) return;
  const cpb = cellsPerBar(song.ts, song.res);
  let first = null;
  for (const el of document.querySelectorAll(`.blk .hit[data-part="${ownerId}"]`)) {
    const i = Number(el.dataset.i);
    if (i >= barInPart * cpb && i < (barInPart + 1) * cpb && !el.classList.contains('hit-ann')) {
      el.classList.add('now');
      if (!first) first = el;
    }
  }
  if (first) first.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
}
function checkReady() {
  if (!audioSupported()) return 'This browser cannot record here. Use Safari on iPhone or Chrome on a computer.';
  const bpm = Number(song.bpm);
  if (!(bpm >= 30 && bpm <= 300)) return 'Fill in the tempo (BPM, 30–300) in Settings first.';
  return '';
}
function errText(e) {
  if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return 'No access to the microphone. Allow it in the browser settings and try again.';
  if (e && e.name === 'NotFoundError') return 'No microphone found.';
  return 'Recording failed: ' + (e && e.message ? e.message : e);
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

async function record(mode) {
  if (take) return;
  const msg = checkReady();
  if (msg) { alert(msg); return; }
  const order = playOrder(song);
  if (mode === 'take' && !order.length) { alert('Add at least one part first.'); return; }
  const jumpFrom = Math.max(0, order.findIndex(o => o.again) - 1);
  const bpb = beatsPerBar(song.ts);
  const bars = mode === 'cal' ? 2 : order.length;
  const ctrl = new AbortController();
  take = { abort: () => ctrl.abort() };
  showMenu('');   // blad vrij tijdens het spelen
  document.body.classList.add('recording');
  $('rec-live').hidden = false;
  $('rec-start').disabled = $('rec-cal').disabled = true;
  $('rec-result').textContent = '';
  $('rec-where').textContent = 'Starting…';
  $('rec-beat').textContent = '';
  try {
    const res = await runTake({
      bpm: Number(song.bpm), ts: song.ts, bars, countIn: 1, signal: ctrl.signal,
      onTick: pos => {
        $('rec-level').style.width = `${Math.min(100, Math.round(Math.sqrt(pos.level) * 100))}%`;
        if (pos.phase === 'wait') return;
        if (pos.phase === 'count') {
          $('rec-where').textContent = mode === 'cal' ? 'Count-in. Then strum on every click' : 'Count-in';
          $('rec-beat').textContent = String(pos.beatsLeft);
          return;
        }
        $('rec-beat').textContent = String(pos.beat + 1);
        if (mode === 'cal') { $('rec-where').textContent = `Strum on every click · bar ${pos.bar + 1}/2`; return; }
        const o = order[pos.bar];
        if (o.ownerId === PICKUP) {
          const at = countLabels(song.ts, song.res).slice(-song.pickup).join(' ');
          $('rec-where').textContent = `Pickup · play on ${at}`;
          highlight(o.ownerId, 0);
          return;
        }
        const part = song.parts[o.partIndex];
        const pass = o.again && !song.jump.rep && o.partIndex <= order[jumpFrom].partIndex ? '' : part.times > 1 ? ` (${o.pass + 1}/${part.times})` : '';
        const own = song.parts.find(p => p.id === o.ownerId);
        const end = endingRanges(own).find((r, k) => k > 0 && o.barInPart >= r.from && o.barInPart < r.to);
        const where = end ? `ending ${end.label} bar ${o.barInPart - end.from + 1}/${end.to - end.from}`
          : `bar ${o.barInPart + 1}/${own.bars}`;
        $('rec-where').textContent = `${o.again ? '↪ ' : ''}${partLabel(part)}${pass} · ${where}`;
        highlight(o.ownerId, o.barInPart);
      },
    });
    if (mode === 'cal') {
      const r = res.aborted ? null : measureLatency(res);
      if (r) {
        localStorage.setItem(LATENCY_KEY, String(r.ms));
        $('rec-result').textContent = `Calibrated: ${r.ms} ms (${r.hits} of ${r.total} strums heard).`;
      } else {
        $('rec-result').textContent = res.aborted ? 'Calibration stopped.' : 'Could not hear the strums clearly. Try again: strum firmly on every click.';
      }
      $('rec-latency').textContent = latencyText();
    } else {
      res.latencyMs = Number(localStorage.getItem(LATENCY_KEY)) || 0;
      res.songSnapshot = JSON.parse(JSON.stringify(song));
      lastTake = res;
      const played = Math.max(0, res.samples.length / res.sampleRate - res.songStart);
      const head = `${res.aborted ? 'Stopped. ' : ''}Recorded ${fmtTime(played)}.`;
      $('rec-result').textContent = `${head} Recognising the strums…`;
      $('rec-where').textContent = 'Recognising the strums…';
      $('rec-beat').textContent = '';
      const r = await recognize(res, res.songSnapshot);
      $('rec-result').textContent = `${head} ${applyRecognition(r)}`;
    }
  } catch (e) {
    $('rec-result').textContent = errText(e);
  } finally {
    take = null;
    highlight('', 0);
    document.body.classList.remove('recording');
    $('rec-live').hidden = true;
    $('rec-start').disabled = $('rec-cal').disabled = false;
    showMenu('record');   // hier staat het resultaat
  }
}
// Herkenning in een Web Worker (scherm blijft reageren); lukt dat niet, dan hier.
function recognize(t, s) {
  const msg = { take: { samples: t.samples.slice(), sampleRate: t.sampleRate, songStart: t.songStart, barDur: t.barDur, latencyMs: t.latencyMs }, song: s };
  return new Promise((resolve, reject) => {
    let w;
    try { w = new Worker(new URL('./recognize-worker.js?v=dev', import.meta.url), { type: 'module' }); }
    catch (e) { try { resolve(recognizeTake(msg.take, s)); } catch (err) { reject(err); } return; }
    w.onmessage = e => { w.terminate(); e.data.ok ? resolve(e.data.result) : reject(new Error(e.data.error)); };
    w.onerror = e => { w.terminate(); try { resolve(recognizeTake(msg.take, s)); } catch (err) { reject(err); } e.preventDefault?.(); };
    w.postMessage(msg, [msg.take.samples.buffer]);
  });
}
// Herkende slagen in het blad zetten (één Undo-stap). Alleen vakjes die gespeeld zijn;
// akkoorden en aanwijzingen blijven. Staat er al iets, dan eerst vragen.
function applyRecognition(r) {
  const changes = {};
  let had = false;
  for (const [pid, arr] of Object.entries(r.cells)) {
    const cur = song.cells[pid];
    if (!cur || cur.length !== arr.length) continue;                 // nummer intussen gewijzigd
    changes[pid] = cur.map((c, i) => {
      if (!arr[i]) return c;
      if (c.d || c.a || c.s || c.f) had = true;
      return arr[i];
    });
  }
  if (!Object.keys(changes).length) return 'Nothing to fill in (the song form changed after recording).';
  if (had && !confirm('Replace the filled-in strokes with what was recognised? (Undo can bring them back.)')) {
    return 'Recognised strokes not filled in.';
  }
  update({ cells: { ...song.cells, ...changes } });
  const n = r.strokes, u = r.uncertain;
  return `${n} stroke${n === 1 ? '' : 's'} filled in` + (u ? `, ${u} uncertain (orange dashed: check these).` : '.') +
    ' Direction is a guess (down on the beat, up in between) until step 7.';
}
$('rec-start').addEventListener('click', () => record('take'));
$('rec-cal').addEventListener('click', () => record('cal'));
$('rec-stop').addEventListener('click', () => take && take.abort());
$('rec-latency').textContent = latencyText();
window.slagpatroonLastTake = () => lastTake;   // voor tests in de console

// Pdf of printen, direct met lege grids (opnemen is niet nodig). Op de iPhone kies
// je in het printvenster Delen → Bewaar in Bestanden voor een pdf. De titel wordt
// tijdelijk de bestandsnaam.
// eerst de akkoordfonts laden, anders kan de pdf een vervangend font krijgen
$('make-pdf').addEventListener('click', () => loadFonts().then(() => window.print()));
let oldTitle = '';
window.addEventListener('beforeprint', () => {
  oldTitle = document.title;
  const name = [song.title, song.artist].map(s => s.trim()).filter(Boolean).join(' - ');
  document.title = name ? `Slagpatroon - ${name}` : 'Slagpatroon';
});
window.addEventListener('afterprint', () => { if (oldTitle) document.title = oldTitle; });

const ZOOM_MIN = 1, ZOOM_MAX = 4;
let zoomNow = 1;
function setZoom(z) {
  zoomNow = z;
  $('zoom-now').textContent = `${Math.round(z * 100)}%`;
  $('sheet').style.setProperty('--zoom', z);
  for (const b of $('zoom').children) b.classList.toggle('on', Number(b.dataset.zoom) === z);
  try { localStorage.setItem(ZOOM_KEY, String(z)); } catch (e) { /* */ }
}
// Knijpen met twee vingers. Tijdens het knijpen schaalt alleen een transform (vloeiend);
// bij loslaten wordt het de echte zoom. De transform houdt zich aan dezelfde grenzen als
// het schuiven (randen, midden van het scherm), zodat er bij loslaten niets verspringt.
const wrap = $('sheet-wrap');
let pinch = null;
const spread = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
const mid = t => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
wrap.addEventListener('touchstart', e => {
  if (e.touches.length !== 2) { if (pinch) endPinch(); return; }
  cancelPress();                                          // geen tik of lange druk
  if (e.cancelable) e.preventDefault();
  const m = mid(e.touches), r = sheet.getBoundingClientRect(), w = wrap.getBoundingClientRect();
  pinch = { d0: Math.max(1, spread(e.touches)), z0: zoomNow, z: zoomNow, m, frame: 0,
    // plek op het blad onder de vingers, en de maten bij het begin
    ax: m.x - r.left, ay: m.y - r.top, w0: r.width, h0: r.height, wrapL: w.left, wrapW: w.width,
    left: r.left, sx: wrap.scrollLeft, top: r.top + window.scrollY, vh: window.innerHeight };
  sheet.style.transformOrigin = '0 0';
  sheet.style.willChange = 'transform';
}, { passive: false });
wrap.addEventListener('touchmove', e => {
  if (!pinch || e.touches.length !== 2) return;
  if (e.cancelable) e.preventDefault();
  pinch.m = mid(e.touches);
  pinch.z = clamp(pinch.z0 * spread(e.touches) / pinch.d0, ZOOM_MIN, ZOOM_MAX);
  if (!pinch.frame) pinch.frame = requestAnimationFrame(() => { if (pinch) { pinch.frame = 0; drawPinch(); } });   // één keer per beeldje
}, { passive: false });
// Waar de linkerbovenhoek van het blad op het scherm hoort bij de huidige zoom.
function pinchPos() {
  const p = pinch, k = p.z / p.z0, W = p.w0 * k, H = p.h0 * k;
  const left = W <= p.wrapW ? p.wrapL + (p.wrapW - W) / 2 : clamp(p.m.x - p.ax * k, p.wrapL + p.wrapW - W, p.wrapL);
  return { k, left, top: clamp(p.m.y - p.ay * k, Math.min(p.top, p.vh - H), p.top) };
}
function drawPinch() {
  const p = pinch, { k, left, top } = pinchPos();
  // plek zonder transform; de browser kan intussen nog wat doorgeschoven zijn
  const x0 = p.left - (wrap.scrollLeft - p.sx), y0 = p.top - window.scrollY;
  sheet.style.transform = `translate(${left - x0}px, ${top - y0}px) scale(${k})`;
}
function endPinch() {
  const p = pinch, { left, top } = pinchPos();
  cancelAnimationFrame(p.frame);
  pinch = null;
  sheet.style.transform = sheet.style.willChange = '';
  setZoom(Math.round(p.z * 1000) / 1000);
  const r = sheet.getBoundingClientRect();
  wrap.scrollLeft += r.left - left;
  window.scrollBy({ top: r.top - top, behavior: 'instant' });
}
for (const t of ['touchend', 'touchcancel']) wrap.addEventListener(t, e => { if (pinch && e.touches.length < 2) endPinch(); });
// oudere iOS-versies: de eigen paginazoom van Safari op het blad uitzetten
wrap.addEventListener('gesturestart', e => e.preventDefault());

$('zoom').addEventListener('click', e => {
  const b = e.target.closest('[data-zoom]');
  if (b) { setZoom(Number(b.dataset.zoom)); showMenu(''); }
});

// start
function loadFonts() {
  if (!document.fonts) return Promise.resolve();
  return Promise.all([
    document.fonts.load(`bold 12px 'Roboto Condensed'`, 'CDEFGABm7'),
    document.fonts.load(`12px 'Noto Music'`, '♯♭'),
  ]).catch(() => {});
}
loadFonts();
save();
fillSettings();
drawSheet();
setZoom(Number(localStorage.getItem(ZOOM_KEY)) || (window.innerWidth < 700 ? 2 : 1));
