// Installed games of the other stores, and loose game folders. Read only.
// Hours are not here: these stores do not keep them in a readable place on the PC, they come from DeckForge if it has them.
const fs = require('fs');
const path = require('path');

const list = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { return []; } };
const read = (file) => { try { return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); } catch { return ''; } };
const game = (store, id, name, dir, uninstall, icon) => ({ id: `${store}:${id}`, store, name, dir: path.resolve(dir), uninstall, icon: icon || null, minutes: null, last: null, lastFrom: null, saves: 'unknown' });

// Riot, EA, Rockstar and Battle.net write each game among the installed programs of Windows, with the command that removes it.
// The stores' own programs (launchers) are left out
const INSTALLED = {
  riot: (e) => /^Riot Game (?!Riot_Client)/i.test(e.key),
  ea: (e) => /\\EAInstaller\\.*Cleanup\.exe/i.test(e.run),
  rockstar: (e) => /Rockstar Games/i.test(e.run) && /-uninstall=(?!launcher)/i.test(e.run),
  battlenet: (e) => /Battle\.net.*--uid=(?!battle\.net)/i.test(e.run),
};
const iconFile = (s) => s.replace(/^"|"$|,-?\d+$/g, '').replace(/"$/, '');
function readInstalled(entries) {
  return entries.flatMap((e) => {
    const store = e.dir && e.name && Object.keys(INSTALLED).find((s) => INSTALLED[s](e));
    return store ? [game(store, e.key, e.name.trim(), e.dir, { kind: 'command', command: e.run }, iconFile(e.icon))] : [];
  });
}

const readGog = (entries) => entries.filter((e) => e.dir && e.run && !e.dlcOf)
  .map((e) => ({ ...game('gog', e.id, e.name || path.basename(e.dir), e.dir, { kind: 'command', command: e.run }, path.join(e.dir, `goggame-${e.id}.ico`)), exe: e.exe }));

const readUbisoft = (installs, entries) => installs.filter((i) => i.dir && /^\d+$/.test(i.id)).map((i) => {
  const e = entries.find((x) => x.key === `Uplay Install ${i.id}`);
  return game('ubisoft', i.id, (e && e.name) || path.basename(path.resolve(i.dir)), i.dir, { kind: 'url', url: `uplay://uninstall/${i.id}` }, e && iconFile(e.icon));
});

// Epic has no address that removes one game: its library opens, the user removes it from there
function readEpic(programData) {
  const dir = path.join(programData, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
  let files = []; try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.item')); } catch { /* Epic not installed */ }
  return files.flatMap((f) => {
    let m; try { m = JSON.parse(read(path.join(dir, f))); } catch { return []; }
    if (!m || !m.InstallLocation || !m.AppName) return [];
    const is = (c) => (m.AppCategories || []).includes(c);
    if ((is('addons') && !is('addons/launchable')) || is('plugins') || is('plugins/engine')) return [];
    return [game('epic', m.AppName, m.DisplayName || path.basename(m.InstallLocation), m.InstallLocation, { kind: 'epic', url: 'com.epicgames.launcher://store/library' }, m.LaunchExecutable && path.join(m.InstallLocation, m.LaunchExecutable))];
  });
}

// .GamingRoot in the root of a drive: "RGBX", how many folders, then their names in UTF-16
function gamingRoots(drive) {
  let b; try { b = fs.readFileSync(path.join(drive, '.GamingRoot')); } catch { return []; }
  if (b.length < 8 || b.toString('latin1', 0, 4) !== 'RGBX') return [];
  return b.toString('utf16le', 8).split('\0').filter(Boolean).map((n) => path.join(drive, n));
}
const xmlText = (s) => s.replace(/&(quot|apos|lt|gt|amp);/g, (_, e) => ({ quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' }[e]));
function readXbox(drives) {
  return drives.flatMap(gamingRoots).flatMap((root) => list(root).flatMap((name) => {
    const content = path.join(root, name, 'Content'), xml = read(path.join(content, 'MicrosoftGame.config')).replace(/<!--[\s\S]*?-->/g, ''); if (!xml) return [];
    const attr = (tag, a) => { const m = new RegExp(`<${tag}\\s[^>]*?\\b${a}="([^"]*)"`).exec(xml); return m ? xmlText(m[1]) : ''; };
    const title = attr('ShellVisuals', 'DefaultDisplayName'), logo = attr('ShellVisuals', 'Square480x480Logo') || attr('ShellVisuals', 'Square150x150Logo');
    return [game('xbox', attr('Identity', 'Name') || name, title && !title.startsWith('ms-resource:') ? title : name, path.join(root, name), { kind: 'xbox', url: 'ms-settings:appsfeatures' }, logo && path.join(content, logo))];
  }));
}

const inside = (child, parent) => child.toLowerCase().startsWith(parent.toLowerCase().replace(/\\?$/, '\\'));
// Each subfolder is a game without a store. Skipped: those that hold games already found (a Steam library, for example).
// One that has a "Games" folder is a launcher: the games are in there
function readFolders(folders, known, entries) {
  return folders.flatMap((root) => list(root).flatMap((name) => {
    const dir = path.join(root, name), sub = path.join(dir, 'Games');
    return fs.existsSync(sub) ? list(sub).map((n) => path.join(sub, n)) : [dir];
  })).filter((dir) => !known.some((g) => inside(g.dir, dir) || inside(dir, g.dir))).map((dir) => {
    const e = entries.find((x) => x.dir && path.resolve(x.dir).toLowerCase() === dir.toLowerCase());
    return game('folder', dir.toLowerCase(), path.basename(dir), dir, e ? { kind: 'command', command: e.run } : { kind: 'folder' });
  });
}

function readStores(win, folders, steamGames, programData = process.env.ProgramData) {
  const found = new Map(); // a game bought on Steam can also be registered by Ubisoft, EA or Rockstar: the first one wins
  const add = (games) => { for (const g of games) { const k = path.resolve(g.dir).toLowerCase(); if (!found.has(k)) found.set(k, g); } };
  add(steamGames); add(readGog(win.gog)); add(readInstalled(win.uninstall)); add(readUbisoft(win.ubisoft, win.uninstall)); add(readEpic(programData)); add(readXbox(win.drives));
  add(readFolders(folders, [...found.values()], win.uninstall));
  return [...found.values()];
}

module.exports = { readStores, readInstalled, readEpic, readXbox, readFolders };
