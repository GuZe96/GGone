'use strict';
const STORES = { steam: 'Steam', epic: 'Epic Games', gog: 'GOG', xbox: 'Xbox', riot: 'Riot', ubisoft: 'Ubisoft', ea: 'EA', rockstar: 'Rockstar', battlenet: 'Battle.net', folder: tr('No store') };
const GB = 2 ** 30;
const $ = (id) => document.getElementById(id);
const S = { games: [], disks: [], folders: [], usageFile: null, cfg: null, version: '', update: null, sel: new Set(), keep: new Set(), sort: null, back: false, goal: '', disk: '', note: '', busy: false, opened: new Map(), left: new Map() };

// el('button', { class: 'btn', onclick }, 'text', child): names of games are always text, never HTML
function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, ''); else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v);
  }
  e.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
  return e;
}
const btn = (text, onclick, cls = '', more = {}) => el('button', { type: 'button', class: `btn ${cls}`, onclick, ...more }, text);
function toast(text, error) { const t = el('div', { class: error ? 'toast err' : 'toast' }, text); $('toast').append(t); setTimeout(() => t.remove(), 8000); }
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };

// --- Numbers and dates ---
const num = (n, digits = 0) => n.toLocaleString(LOCALE, { maximumFractionDigits: digits });
const size = (b) => (b >= GB / 10 ? `${num(b / GB, b < 10 * GB ? 1 : 0)} GB` : b && b < 2 ** 20 ? '< 1 MB' : `${num(b / 2 ** 20)} MB`);
const hours = (m) => (m < 60 ? `${num(m)} min` : `${num(m / 60, m < 600 ? 1 : 0)} h`);
const date = (ms) => new Date(ms).toLocaleDateString(LOCALE);
function ago(ms) {
  const d = Math.floor(daysAgo({ last: ms }, Date.now())), rel = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  return d < 45 ? rel.format(-d, 'day') : d < 540 ? rel.format(-Math.round(d / 30.4), 'month') : rel.format(-Math.round(d / 365), 'year');
}

// --- Top: space needed and disks ---
function drawTop() {
  const goal = el('input', { id: 'goal', type: 'number', min: 1, max: 100000, step: 'any', inputmode: 'decimal', placeholder: '100', value: S.goal, oninput: (e) => { S.goal = e.target.value; } });
  const disk = el('select', { 'aria-label': tr('Disk'), onchange: (e) => { S.disk = e.target.value; } }, el('option', { value: '' }, tr('all disks')), S.disks.map((d) => el('option', { value: d.disk, selected: S.disk === d.disk }, d.disk)));
  $('top').replaceChildren(
    S.update ? drawUpdate(S.update) : '',
    el('div', { class: 'ask' }, el('div', { class: 'brand' }, el('img', { src: '../assets/logo.svg', alt: '' }), el('b', {}, 'GGone')),
      el('form', { onsubmit: (e) => { e.preventDefault(); suggest(); } }, el('label', { for: 'goal' }, tr('I need')), goal, el('span', {}, tr('GB on')), disk, el('button', { class: 'btn primary', disabled: !S.games.length }, tr('Suggest what to remove'))),
      el('div', { class: 'row' }, btn(S.busy ? tr('Reading…') : tr('Refresh'), refresh, '', { disabled: S.busy }), btn(tr('Settings'), settings))),
    S.note && el('p', { class: 'note', role: 'status' }, S.note),
    el('div', { class: 'disks' }, S.disks.map(drawDisk)));
}
const updateText = ({ version, ready, error }) => (ready ? tr('Version {0} is ready: it starts the next time you open GGone.', version) : error ? tr('Version {0} is available, but it could not be installed: {1}', version, error) : tr('Version {0} is available.', version));
const restartButton = () => btn(tr('Restart now'), guard(() => api.restart()), 'sm on');
function drawUpdate(u) {
  return el('div', { class: 'update', role: 'status' }, el('span', {}, updateText(u)), u.ready ? restartButton() : btn(tr('Open the page'), guard(() => api.openRelease()), 'sm on'));
}
const coffee = () => el('button', { type: 'button', class: 'btn kofi', onclick: guard(() => api.kofi()) }, el('img', { src: 'coffee.svg', alt: '' }), tr('Buy me a coffee'));
function drawDisk({ disk, total, free }) {
  const on = S.games.filter((g) => g.disk === disk), all = on.reduce((t, g) => t + g.size, 0), out = on.filter((g) => S.sel.has(g.id)).reduce((t, g) => t + g.freed, 0);
  const part = (cls, bytes) => el('i', { class: cls, style: `width:${Math.max(0, bytes / total * 100)}%` });
  return el('div', { class: 'disk' },
    el('div', { class: 'disk-h' }, el('b', {}, disk), el('span', {}, tr('{0} free of {1}', size(free), size(total))), out > 0 && el('span', { class: 'gain' }, tr('{0} after removing', size(free + out)))),
    el('div', { class: 'meter', role: 'img', 'aria-label': tr('Games: {0}. Selected: {1}.', size(all), size(out)) }, part('other', total - free - all), part('games', all - out), part('out', out)),
    el('small', {}, tr('Games: {0}', size(all))));
}
function suggest() {
  const goal = Number(S.goal); if (!(goal > 0)) { $('goal').focus(); return; }
  const r = propose(S.games, goal * GB, S.disk, S.keep, Date.now());
  S.sel = new Set(r.ids); S.sort = null; S.back = false;
  S.note = r.missing ? tr('{0} still missing: what is left was played in the last {1} days or is marked to keep.', size(r.missing), RECENT) : r.ids.length === 1 ? tr('1 game is enough: {0}.', size(r.bytes)) : tr('{0} games are enough: {1}.', r.ids.length, size(r.bytes));
  draw(); $('list').scrollTop = 0;
}

// --- List ---
const COLUMNS = {
  name: [() => tr('Game'), (a, b) => a.name.localeCompare(b.name, LOCALE)],
  disk: [() => tr('Disk'), (a, b) => a.disk.localeCompare(b.disk) || b.size - a.size],
  size: [() => tr('Size'), (a, b) => b.size - a.size],
  minutes: [() => tr('Hours played'), (a, b) => b.minutes - a.minutes],
  last: [() => tr('Last time'), (a, b) => a.last - b.last],
};
function sorted() {
  const now = Date.now(); if (!S.sort) return [...S.games].sort((a, b) => score(b, now) - score(a, now));
  const by = COLUMNS[S.sort][1], unknown = (g) => g[S.sort] === null;
  return [...S.games].sort((a, b) => unknown(a) - unknown(b) || (S.back ? by(b, a) : by(a, b))); // unknown values at the bottom, both ways
}
function hoursCell(g) {
  if (g.minutes === null) return el('td', { class: 'unknown' }, tr('hours unknown'));
  const many = (g.accounts || []).length > 1, list = many ? g.accounts.map((a) => `${a.name}: ${a.minutes === null ? tr('hours unknown') : hours(a.minutes)}`) : [];
  return el('td', {}, hours(g.minutes), g.minutesSince && el('small', {}, tr('DeckForge, since {0}', date(new Date(`${g.minutesSince}T12:00`)))), list.map((t) => el('small', {}, t)));
}
// Like the life bar of a game: five blocks if played this month, one after a year. The date next to it says the same
function life(g) {
  const d = daysAgo(g, Date.now()), n = d <= RECENT ? 5 : d <= 90 ? 4 : d <= 180 ? 3 : d <= 365 ? 2 : 1;
  return el('span', { class: `life l${n}`, 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((i) => el('i', { class: i <= n ? 'on' : '' })));
}
function lastCell(g) {
  if (!g.last) return el('td', { class: 'unknown' }, tr('date unknown'));
  const from = { windows: tr('Last start seen by Windows. You may have played later, from the launcher.'), deckforge: tr('Seen by DeckForge.') }[g.lastFrom];
  return el('td', { title: from }, el('span', { class: 'when' }, life(g), ago(g.last)), el('small', {}, date(g.last), g.lastFrom === 'windows' && ` · ${tr('at least')}`));
}
function drawRow(g, _i, all) {
  const biggest = Math.max(...all.map((x) => x.size)), kept = S.keep.has(g.id), rest = g.size - g.freed;
  const box = el('input', { type: 'checkbox', 'aria-label': tr('Select {0}', g.name), disabled: kept, onchange: (e) => { S.sel[e.target.checked ? 'add' : 'delete'](g.id); S.note = ''; draw(); } });
  box.checked = S.sel.has(g.id);
  const letter = () => el('span', { class: 'pic letter', 'aria-hidden': 'true' }, g.name.slice(0, 1).toUpperCase());
  const pic = g.picture ? el('img', { class: g.cover ? 'pic cover' : 'pic', src: g.picture, alt: '', loading: 'lazy', onerror: (e) => e.target.replaceWith(letter()) }) : letter();
  return el('tr', { 'data-id': g.id, class: `${S.sel.has(g.id) ? 'sel' : ''} ${kept ? 'kept' : ''}` },
    el('td', { class: 'check' }, box),
    el('td', {}, el('div', { class: 'game' }, pic, el('div', {}, el('b', { title: g.dir }, g.name), el('small', {}, STORES[g.store])))),
    el('td', {}, g.disk),
    el('td', {}, el('span', { class: 'weight' }, g.partial ? tr('at least {0}', size(g.size)) : size(g.size)), el('span', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: `width:${g.size / biggest * 100}%` })), rest > GB / 10 && el('small', { title: tr('Files that Steam does not list as its own: they may stay on the disk.') }, tr('{0} mods or Workshop', size(rest)))),
    hoursCell(g), lastCell(g),
    el('td', {}, el('div', { class: 'do' }, btn(kept ? tr('Kept') : tr('Keep'), () => keep(g.id), kept ? 'sm on' : 'sm', { 'aria-pressed': String(kept), title: tr('Never suggest this game') }),
      btn(g.how === 'folder' ? tr('Open folder…') : tr('Uninstall…'), () => confirmUninstall([g.id]), 'sm'))));
}
function drawList() {
  if (S.busy && !S.games.length) return; // the progress is showing
  if (!S.games.length) { $('list').replaceChildren(el('div', { class: 'empty' }, el('p', {}, tr('No games found. You can add the folders where you keep them.')), btn(tr('Settings'), settings))); return; }
  const head = Object.entries(COLUMNS).map(([k, [title]]) => el('th', { 'aria-sort': S.sort === k ? (S.back ? 'descending' : 'ascending') : 'none' },
    el('button', { type: 'button', 'data-sort': k, onclick: () => { S.back = S.sort === k && !S.back; S.sort = k; draw(); } }, title(), S.sort === k ? (S.back ? ' ↑' : ' ↓') : '')));
  $('list').replaceChildren(
    el('div', { class: 'order' }, S.games.length === 1 ? tr('1 game') : tr('{0} games', S.games.length), ' · ', S.sort ? el('button', { type: 'button', class: 'link', onclick: () => { S.sort = null; S.back = false; draw(); } }, tr('Back to the suggested order')) : tr('big ones not played for a long time first')),
    el('table', {}, el('thead', {}, el('tr', {}, el('td'), head, el('td'))), el('tbody', {}, sorted().map(drawRow))));
}
const keep = guard(async (id) => {
  const next = new Set(S.keep); if (!next.delete(id)) next.add(id);
  S.cfg = await api.save({ keep: [...next] }); S.keep = next; if (next.has(id)) S.sel.delete(id);
  draw();
});

// --- Bottom: total of the selection ---
function drawBar() {
  const sel = S.games.filter((g) => S.sel.has(g.id)), sum = (list, k) => list.reduce((t, g) => t + g[k], 0), rest = sum(sel, 'size') - sum(sel, 'freed');
  if (!sel.length) { $('bar').replaceChildren(el('span', { class: 'hint' }, tr('Tick the games to remove, or write how much space you need.')), coffee()); return; }
  const disks = [...new Set(sel.map((g) => g.disk))].sort().map((d) => `${d} ${size(sum(sel.filter((g) => g.disk === d), 'freed'))}`);
  $('bar').replaceChildren(
    el('div', {}, el('b', {}, sel.length === 1 ? tr('1 game, {0} freed', size(sum(sel, 'freed'))) : tr('{0} games, {1} freed', sel.length, size(sum(sel, 'freed')))), el('small', {}, disks.join(' · '), rest > GB / 10 && ` · ${tr('another {0} of mods or Workshop may stay', size(rest))}`)),
    el('div', { class: 'row' }, btn(tr('Clear selection'), () => { S.sel.clear(); S.note = ''; draw(); }), btn(tr('Uninstall…'), () => confirmUninstall(sel.map((g) => g.id)), 'primary')));
}
function draw() {
  // redrawing must not take the keyboard away from the control in use
  const a = document.activeElement, row = a && a.closest && a.closest('tr[data-id]'), at = row ? [row.dataset.id, [...row.querySelectorAll('input, button')].indexOf(a)] : null, sort = a && a.dataset && a.dataset.sort, goal = a && a.id === 'goal', top = $('list').scrollTop;
  drawTop(); drawList(); drawBar(); $('list').scrollTop = top;
  const to = at ? [...document.querySelectorAll('tr[data-id]')].find((r) => r.dataset.id === at[0])?.querySelectorAll('input, button')[at[1]] : sort ? document.querySelector(`[data-sort="${sort}"]`) : goal ? $('goal') : null;
  if (to) to.focus({ preventScroll: true });
}

// --- Uninstall: first what may be lost, then the store does the rest ---
const SAVES = {
  cloud: [tr('Saves synchronized with Steam Cloud.'), 'ok'],
  pending: [tr('Careful: some saves are not on Steam Cloud yet. Start Steam and wait for it to synchronize.'), 'warn'],
  inside: [tr('Careful: there seem to be saves inside the game folder. They could be lost.'), 'warn'],
  unknown: [tr('I do not know where the saves are: check before you remove it.'), 'ask'],
};
const HOW = {
  url: (g) => tr('{0} opens and asks you to confirm.', STORES[g.store]),
  command: () => tr('The official uninstaller of the game opens. Some start without asking again.'),
  epic: () => tr('The Epic library opens: find the game, then the three dots, then Uninstall.'),
  xbox: (g) => tr('The list of Windows apps opens: look for “{0}”, then Uninstall.', g.name),
  folder: () => tr('This game has no uninstaller. Only its folder opens: what to delete is up to you.'),
};
let dialogIds = null, dialogGames = new Map();
function confirmUninstall(ids) { dialogIds = ids; dialogGames = new Map(S.games.filter((g) => ids.includes(g.id)).map((g) => [g.id, g])); drawDialog(); if (!$('dlg').open) $('dlg').showModal(); }
function drawDialog() {
  if (!dialogIds) return;
  const top = $('dlg').querySelector('.items')?.scrollTop || 0;
  $('dlg').replaceChildren(el('h2', {}, dialogIds.every((id) => S.left.has(id)) ? tr('Leftovers') : dialogIds.length === 1 ? tr('Uninstall') : tr('Uninstall one at a time')),
    el('div', { class: 'items' }, dialogIds.map((id) => {
      const g = dialogGames.get(id), gone = S.left.has(id) || !S.games.some((x) => x.id === id), [text, level] = SAVES[g.saves];
      if (S.left.has(id)) return drawLeftovers(id, g);
      return el('div', { class: 'item' }, el('div', {}, el('b', {}, g.name), ' ', el('span', { class: 'hint' }, `${size(g.freed)} · ${g.disk}`), !gone && [el('p', { class: level }, text), el('p', { class: 'hint' }, HOW[g.how](g))]),
        gone ? el('span', { class: 'done' }, tr('Removed')) : btn(g.how === 'folder' ? tr('Open folder') : S.opened.has(id) ? tr('Open again') : tr('Uninstall'), guard(() => openUninstaller(id)), S.opened.has(id) ? '' : 'primary'));
    })),
    el('div', { class: 'row end' }, btn(tr('Close'), () => $('dlg').close(), '', { autofocus: true })));
  $('dlg').querySelector('.items').scrollTop = top;
}
async function openUninstaller(id) { S.left.delete(id); S.opened.set(id, { at: Date.now(), g: dialogGames.get(id) }); drawDialog(); try { await api.uninstall(id); } catch (e) { S.opened.delete(id); drawDialog(); throw e; } }
$('dlg').addEventListener('close', () => { dialogIds = null; showLeft(); });
// back from the uninstaller: read again, so the games really removed disappear
window.addEventListener('focus', () => {
  if (S.opened.size) refresh();
});

// --- After: what the game left on the disk. Nothing is removed until the user presses the button ---
const LEFT = {
  game: tr('What is left of the game folder'), mods: tr('Workshop mods'), cache: tr('Steam cache of the game'), link: tr('Shortcut that opens nothing'),
  data: tr('Settings, and maybe saves'), name: tr('Folder with the same name: settings, and maybe saves'),
};
function drawLeftovers(id, g) {
  const l = S.left.get(id), items = l.items || [], sum = [...l.picks].reduce((t, i) => t + items[i].bytes, 0);
  const redraw = () => { const a = document.activeElement.dataset?.pick; drawDialog(); if (a) $('dlg').querySelector(`[data-pick="${CSS.escape(a)}"]`)?.focus(); };
  const line = (x, i) => {
    const box = el('input', { type: 'checkbox', id: `left-${id}-${i}`, 'data-pick': `${id}-${i}`, disabled: l.busy, onchange: () => { l.picks[box.checked ? 'add' : 'delete'](i); redraw(); } }); box.checked = l.picks.has(i);
    return el('div', { class: 'left' }, box, el('label', { for: `left-${id}-${i}` }, el('span', { class: x.saves ? 'warn' : '' }, x.kind === 'game' && x.saves ? tr('What is left of the game folder, with saves inside') : LEFT[x.kind]), el('small', {}, x.file)),
      el('span', { class: 'hint' }, size(x.bytes)), btn(tr('Show'), guard(() => api.showLeftover(id, i)), 'sm', { 'aria-label': tr('Show {0}', x.file) }));
  };
  return el('div', { class: 'item gone' }, el('div', {},
    el('div', { class: 'gg' }, el('b', { class: 'tag' }, 'GG!'), el('b', {}, g.name), el('span', { class: 'hint' }, tr('removed'))),
    !l.items ? el('p', { class: 'hint', role: 'status' }, tr('Looking for what it left behind…'))
      : l.done ? el('p', { class: 'hint', role: 'status' }, l.done)
        : !items.length ? el('p', { class: 'ok', role: 'status' }, tr('It left nothing behind.'))
          : [el('p', { class: 'hint' }, tr('It left this behind. Tick what you want to remove; what may hold saves is never ticked for you.')), items.map(line),
            btn(tr('Move to the Recycle Bin ({0})', size(sum)), guard(() => clean(id)), 'primary', { disabled: !l.picks.size || l.busy })],
    l.done && btn(tr('Open the Recycle Bin'), guard(() => api.openBin()), 'sm')));
}
async function clean(id) {
  const l = S.left.get(id); l.busy = true; drawDialog();
  try {
    const { bytes, failed } = await api.clean(id, [...l.picks]);
    l.done = [bytes || !failed.length ? tr('Moved to the Recycle Bin: {0}. The space is free when you empty it.', size(bytes)) : '', failed.length ? tr('Not moved, still in place: {0}', failed.join(', ')) : ''].filter(Boolean).join(' ');
  } finally { l.busy = false; drawDialog(); }
  await refresh();
}
// The dialog may be closed, or show something else, when the uninstaller ends
function showLeft() {
  const ids = [...S.left].filter(([, l]) => !l.seen).map(([id]) => id);
  if (dialogIds) { for (const id of ids) if (dialogIds.includes(id)) S.left.get(id).seen = true; drawDialog(); return; }
  if (!ids.length || $('dlg').open) return;
  for (const id of ids) S.left.get(id).seen = true;
  dialogIds = ids; dialogGames = new Map(ids.map((id) => [id, S.left.get(id).g])); drawDialog(); $('dlg').showModal();
}
let watching = false;
setInterval(guard(async () => {
  if (!S.opened.size || watching) return; watching = true;
  try {
    for (const id of await api.gone()) {
      const o = S.opened.get(id); if (!o) continue;
      const l = { g: o.g, items: null, picks: new Set() }; S.opened.delete(id); S.left.set(id, l); S.sel.delete(id); showLeft();
      try { l.items = await api.leftovers(id); } catch (e) { l.items = []; throw e; } finally { (l.items || []).forEach((x, i) => { if (x.on) l.picks.add(i); }); drawDialog(); }
      while (S.busy) await new Promise((r) => setTimeout(r, 200));
      await refresh();
    }
    for (const [id, o] of S.opened) if (Date.now() - o.at > 3600000) S.opened.delete(id); // cancelled
  } finally { watching = false; }
}), 2000);

// --- Settings ---
function settings() {
  const save = guard(async (change) => { S.cfg = await api.save(change); await refresh(); settings(); });
  const lang = el('select', { id: 'lang', onchange: guard((e) => api.lang(e.target.value)) }, el('option', { value: '' }, tr('Same as Windows')), Object.entries(LANGS).map(([k, n]) => el('option', { value: k, selected: S.cfg.lang === k }, n)));
  const box = el('input', { type: 'checkbox', onchange: guard(async () => { S.cfg = await api.save({ updates: box.checked }); }) }), updates = el('label', { class: 'tick' }, box, tr('Update by itself'));
  const answer = el('p', { class: 'hint answer', role: 'status' }, S.update && updateText(S.update));
  const check = btn(tr('Check for updates'), async () => {
    check.disabled = true; check.textContent = tr('Checking…'); answer.textContent = '';
    try {
      const u = S.update = await api.checkUpdate(); answer.textContent = u ? updateText(u) : tr('You have the latest version.'); draw();
      if (u && u.ready) { const b = restartButton(); check.replaceWith(b); b.focus(); }
    } catch (e) { answer.textContent = e.message; }
    check.disabled = false; check.textContent = tr('Check for updates'); if (check.isConnected) check.focus();
  }, 'sm');
  box.checked = S.cfg.updates; dialogIds = null;
  $('dlg').replaceChildren(el('h2', {}, tr('Settings')),
    el('label', { for: 'lang' }, tr('Language')), lang,
    el('h3', {}, tr('Folders with games')), el('p', { class: 'hint' }, tr('For games without a store. Each subfolder counts as a game.')),
    ...S.folders.map((f) => el('div', { class: 'line' }, el('span', {}, f), btn(tr('Remove from the list'), () => save({ folders: S.folders.filter((x) => x !== f) }), 'sm'))),
    btn(tr('Add folder…'), guard(async () => { const f = await api.pickFolder(); if (f && !S.folders.includes(f)) await save({ folders: [...S.folders, f] }); }), 'sm'),
    el('h3', {}, tr('DeckForge history')), el('p', { class: 'hint' }, tr('Adds the hours the stores do not know. It is only read.')),
    el('div', { class: 'line' }, el('span', {}, S.usageFile || tr('Not found')), S.cfg.deckforge && btn(tr('Find it by itself'), () => save({ deckforge: '' }), 'sm'), btn(tr('Choose…'), guard(async () => { const f = await api.pickUsage(); if (f) await save({ deckforge: f }); }), 'sm')),
    el('h3', {}, tr('New versions')), el('p', { class: 'hint' }, tr('Looks on GitHub, downloads and checks the new version, uses it from the next start. Off = connects only when you press the button.')),
    updates, answer,
    el('div', { class: 'row end' }, el('span', { class: 'hint' }, `GGone ${S.version}`), S.update && S.update.ready ? restartButton() : check, el('span', { class: 'grow' }), coffee(), btn(tr('Close'), () => $('dlg').close())));
  if (!$('dlg').open) $('dlg').showModal();
}

// --- Reading the games ---
async function refresh() {
  if (S.busy) return;
  S.busy = true; draw();
  if (!S.games.length) $('list').replaceChildren(el('div', { class: 'empty' }, el('img', { class: 'big', src: '../assets/logo.svg', alt: '' }), el('p', { id: 'step' }, tr('Looking for the installed games…')), el('progress', { id: 'progress' })));
  let failed = null;
  try {
    Object.assign(S, await api.scan());
    const ids = new Set(S.games.map((g) => g.id)); S.sel = new Set([...S.sel].filter((id) => ids.has(id)));
  } catch (e) { failed = e.message; }
  S.busy = false; draw(); drawDialog();
  if (failed) { toast(tr('The games could not be read: {0}', failed), true); if (!S.games.length) $('list').replaceChildren(el('div', { class: 'empty' }, btn(tr('Try again'), refresh, 'primary'))); }
}
api.on('update', (u) => { S.update = u; draw(); });
api.on('progress', ({ done, total, name }) => { const p = $('progress'); if (p) { p.max = total; p.value = done; $('step').textContent = tr('Measuring {0} of {1}: {2}', done + 1, total, name); } });
guard(async () => { const { cfg, version, update } = await api.init(); Object.assign(S, { cfg, version, update, keep: new Set(cfg.keep) }); await refresh(); })();
