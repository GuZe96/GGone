const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { Store } = require('./core/store');
const { readWindows, runUninstaller, runAfter, openBin } = require('./core/windows');
const { findUsage } = require('./core/deckforge');
const { scan } = require('./core/scan');
const { clues, isRemoved, findLeftovers, safe } = require('./core/leftovers');
const { checkUpdate, downloadUpdate, pendingUpdate, swapScript, dropOld, RELEASES } = require('./core/update');
const { tr, setLang, pickLang } = require('./renderer/i18n');

// Portable: all data next to the exe (or to the project in development)
const baseDir = process.env.PORTABLE_EXECUTABLE_DIR || (app.isPackaged ? path.dirname(process.execPath) : __dirname);
const DATA = path.join(baseDir, 'GGoneData');
fs.mkdirSync(DATA, { recursive: true });
app.setPath('userData', path.join(DATA, 'electron'));

const store = new Store(path.join(DATA, 'config.json'));
let win = null, games = new Map(), scanning = null;
const emit = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };

function loadPage() {
  const lang = pickLang(store.cfg.lang || app.getLocale()); setLang(lang);
  return win.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query: { lang } });
}

// Cover or icon → address the page can show
async function picture(g) {
  if (g.cover) return pathToFileURL(g.cover).href;
  if (!g.icon) return '';
  if (/\.(ico|png|jpe?g)$/i.test(g.icon)) return pathToFileURL(g.icon).href;
  try { return (await app.getFileIcon(g.icon, { size: 'large' })).toDataURL(); } catch { return ''; }
}

async function runScan() {
  const w = await readWindows();
  const folders = store.cfg.folders || w.drives.map((d) => path.join(d, 'Games')).filter((d) => fs.existsSync(d));
  const usageFile = store.cfg.deckforge || findUsage(app.getPath('desktop'));
  const found = await scan({ win: w, folders, usageFile, onProgress: (done, total, name) => emit('progress', { done, total, name }) });
  games = new Map(found.map((g) => [g.id, g]));
  const disks = [...new Set(found.map((g) => g.disk))].sort().flatMap((disk) => {
    try { const s = fs.statfsSync(disk + '\\'); return [{ disk, total: s.blocks * s.bsize, free: s.bavail * s.bsize }]; } catch { return []; }
  });
  // the page never gets the commands: it asks for a game by its id
  const list = await Promise.all(found.map(async (g) => ({
    id: g.id, store: g.store, name: g.name, dir: g.dir, disk: g.disk, size: g.size, freed: g.freed, partial: g.partial, minutes: g.minutes, minutesSince: g.minutesSince,
    accounts: g.accounts, last: g.last, lastFrom: g.lastFrom, saves: g.saves, how: g.uninstall.kind, picture: await picture(g), cover: !!g.cover,
  })));
  return { games: list, disks, folders, usageFile };
}

// --- New versions: the portable exe updates itself, a development copy only tells ---
const EXE = process.env.PORTABLE_EXECUTABLE_FILE;
let update = null, looking = null, asked = false, restart = false; // update = { version, ready, error }
async function findUpdate(retry) {
  if (update && update.ready) return;
  const u = await checkUpdate(app.getVersion()); if (!u || (!retry && update && update.version === u.version)) return; // failed once: only the user tries again
  let ready = false, error;
  if (EXE && u.url) try { await downloadUpdate(u, EXE); ready = true; } catch (e) { error = e.message; }
  update = { version: u.version, ready, error }; emit('update', update);
}
const lookForUpdate = (retry) => (looking = looking || findUpdate(retry).finally(() => { looking = null; }));
const autoUpdate = () => { if (store.cfg.updates) lookForUpdate(false).catch(() => {}); }; // no connection: not worth a message
app.on('will-quit', (e) => {
  if (!update || !update.ready || !(restart || asked || store.cfg.updates)) return;
  e.preventDefault(); runAfter(swapScript(EXE, update.version, restart)).catch(() => {}).finally(() => app.exit());
});

// --- What a game leaves behind: noted when its uninstaller starts, looked for when the game is gone ---
const env = process.env, watched = new Map(); // id → { clues, items }
function places() {
  const at = (n) => app.getPath(n), local = env.LOCALAPPDATA, localLow = path.join(path.dirname(local), 'LocalLow'), docs = at('documents'), mine = path.join(docs, 'My Games'), saved = path.join(at('home'), 'Saved Games');
  const desktops = [at('desktop'), path.join(env.PUBLIC, 'Desktop')], startMenus = [at('appData'), env.ProgramData].map((d) => path.join(d, 'Microsoft', 'Windows', 'Start Menu', 'Programs'));
  return { localLow, desktops, startMenus, data: [local, localLow, at('appData'), env.ProgramData, mine, saved], documents: [docs, path.join(env.PUBLIC, 'Documents')],
    keep: [baseDir, at('home'), at('appData'), local, localLow, env.ProgramData, docs, mine, saved, env.PUBLIC, env.SystemRoot, env.ProgramFiles, env['ProgramFiles(x86)'], ...desktops, ...startMenus, ...(store.cfg.folders || [])] };
}
const isGone = (id) => isRemoved(watched.get(id).clues, games.has(id));
const leftover = (id, i) => { const w = watched.get(id), x = w && w.items && w.items[i]; if (!x) throw new Error(tr('This game is no longer in the list: refresh it.')); return x; };

const game = (id) => { const g = games.get(id); if (!g) throw new Error(tr('This game is no longer in the list: refresh it.')); return g; };
const handlers = {
  init: () => ({ cfg: store.cfg, version: app.getVersion(), update }),
  scan: () => (scanning = scanning || runScan().finally(() => { scanning = null; })),
  save: (change) => { const cfg = store.save(change); if (change.updates) autoUpdate(); return cfg; },
  checkUpdate: async () => { asked = true; await lookForUpdate(true); return update; }, // works even if the automatic one is off
  restart: () => { restart = true; app.quit(); },
  openRelease: () => shell.openExternal(RELEASES),
  kofi: () => shell.openExternal('https://ko-fi.com/guze96'),
  lang: (lang) => { store.save({ lang }); loadPage(); },
  pickFolder: async () => { const r = await dialog.showOpenDialog(win, { title: tr('Folder with games'), properties: ['openDirectory'] }); return r.filePaths[0] || null; },
  pickUsage: async () => { const r = await dialog.showOpenDialog(win, { title: tr('DeckForge history'), filters: [{ name: 'usage.json', extensions: ['json'] }], properties: ['openFile'] }); return r.filePaths[0] || null; },
  openFolder: async (id) => { const e = await shell.openPath(game(id).dir); if (e) throw new Error(e); },
  // Only official ways out: the store, the uninstaller registered in Windows, or the folder opened for the user. Nothing is deleted here
  uninstall: async (id) => {
    const { uninstall: u, dir } = game(id); watched.set(id, { clues: clues(game(id), places()) });
    if (u.kind === 'folder') { const e = await shell.openPath(dir); if (e) throw new Error(e); }
    else if (u.kind === 'command') { try { await runUninstaller(u.command); } catch (e) { throw new Error(tr('The uninstaller did not start: {0}', e.message)); } }
    else await shell.openExternal(u.url);
  },
  gone: async () => { const ids = []; for (const id of watched.keys()) if (await isGone(id)) ids.push(id); return ids; },
  leftovers: async (id) => {
    const w = watched.get(id); w.items = await findLeftovers(w.clues, [...games.values()], places(), (f) => shell.readShortcutLink(f).target);
    return w.items.map(({ path: file, bytes, kind, saves, on }) => ({ file, bytes, kind, saves, on }));
  },
  showLeftover: (id, i) => shell.showItemInFolder(leftover(id, i).path),
  // The only place that removes something: what the user ticked, to the Recycle Bin. If Windows cannot recycle it, it stays where it is
  clean: async (id, picks) => {
    const failed = []; let bytes = 0; if (!await isGone(id)) throw new Error(tr('The game is installed again: nothing was touched.'));
    for (const x of picks.map((i) => leftover(id, i))) {
      try {
        if (!safe(x.path, [...games.values()].filter((g) => g.dir.toLowerCase() !== watched.get(id).clues.dir.toLowerCase()), places())) throw new Error(x.path);
        for (const f of [x.path, ...x.also]) if (fs.existsSync(f)) await shell.trashItem(f);
        bytes += x.bytes;
      } catch { failed.push(x.path); }
    }
    return { bytes, failed };
  },
  openBin,
};
for (const [name, fn] of Object.entries(handlers)) ipcMain.handle(name, (_e, ...a) => fn(...a));

function createWindow() {
  win = new BrowserWindow({ width: 1180, height: 800, minWidth: 860, minHeight: 520, title: 'GGone', icon: path.join(__dirname, 'assets', 'icon.ico'), show: false, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true } });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  loadPage();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (!win) return; if (win.isMinimized()) win.restore(); win.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    store.load();
    // An update left waiting (Windows shut down without quitting the app) is put in place now. --updated = just tried, do not loop
    const waiting = EXE && store.cfg.updates && pendingUpdate(EXE, app.getVersion());
    if (waiting) { update = { version: waiting, ready: true }; if (!process.argv.includes('--updated')) { restart = true; return app.quit(); } }
    createWindow();
    if (EXE) setTimeout(() => dropOld(EXE), 15000);
    setTimeout(autoUpdate, 5000); setInterval(autoUpdate, 3 * 3600 * 1000);
  }).catch((e) => { dialog.showErrorBox('GGone', e.message); app.exit(1); });
}
