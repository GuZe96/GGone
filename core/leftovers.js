// What a removed game leaves on the disk. Read only: the user chooses, main.js moves the choice to the Recycle Bin.
// The clues are noted while the game is still installed: afterwards its folder can no longer tell anything.
const fs = require('fs');
const path = require('path');
const { measure } = require('./scan');

const norm = (s) => s.replace(/[™®©]/g, '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const inside = (child, parent) => child.toLowerCase().startsWith(parent.toLowerCase().replace(/\\?$/, '\\'));
const touches = (a, b) => a.toLowerCase() === b.toLowerCase() || inside(a, b) || inside(b, a);
const list = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
const text = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };

// Folders of Windows and of other programs: never a game, even if a game has the same name
const SHARED = new Set(['microsoft', 'windows', 'packages', 'programs', 'temp', 'tmp', 'google', 'mozilla', 'games', 'mygames', 'savedgames', 'steam', 'epic', 'epicgameslauncher', 'unity', 'unrealengine', 'nvidia', 'nvidiacorporation', 'amd', 'intel',
  'data', 'saved', 'saves', 'common', 'launcher', 'public', 'default', 'desktop', 'documents', 'cache', 'logs', 'crashdumps', 'discord', 'packagecache', 'startmenu', 'game', 'client', 'content', 'engine', 'electron']);
// "Name-1234", as some downloads are called → also "Name"
const names = (...all) => new Set(all.filter(Boolean).flatMap((n) => [n, n.replace(/-\d{3,5}$/, '')]).map(norm).filter((n) => n.length > 3 && !SHARED.has(n)));

function clues(g, places) {
  const steam = g.store === 'steam' ? g.id.slice(6) : null;
  const c = { id: g.id, name: g.name, dir: g.dir, size: g.size, main: (g.exes || [])[0] || null, steam, data: [],
    manifest: steam && path.join(path.dirname(path.dirname(g.dir)), `appmanifest_${steam}.acf`) }; // Steam deletes it when it has finished
  let product, project;
  for (const exe of g.exes || []) {
    // Unity writes company and product in app.info: together they are the folder with settings and saves
    const [company, name] = text(path.join(exe.replace(/\.exe$/i, '_Data'), 'app.info')).split(/\r?\n/).map((s) => s.trim());
    if (company && name && ![company, name].some((s) => /[\\/:*?"<>|]|^\.+$/.test(s))) { product = name; c.data.push(path.join(places.localLow, company, name)); }
    // Unreal: <project>\Binaries\Win64\x.exe → %LOCALAPPDATA%\<project>
    const m = /\\([^\\]+)\\Binaries\\Win(?:64|GDK)\\[^\\]+$/i.exec(exe); if (m && !/^engine$/i.test(m[1])) project = project || m[1];
  }
  c.names = names(g.name, path.basename(g.dir), product, project);
  return c;
}

// Really gone? The list alone is not enough: a file being written or a disconnected drive also make a game disappear from it
async function isRemoved(c, listed) {
  if (!fs.existsSync(path.parse(c.dir).root) || (c.manifest && fs.existsSync(c.manifest))) return false;
  return c.main ? !fs.existsSync(c.main) : !listed && (await measure(c.dir)).bytes < c.size / 2;
}

function shortcuts(c, places, readLink) {
  const found = [], walk = (dir, depth) => { for (const d of list(dir)) {
    const file = path.join(dir, d.name);
    if (d.isDirectory() && depth) walk(file, depth - 1);
    else if (/\.lnk$/i.test(d.name)) { let to = ''; try { to = readLink(file); } catch { /* damaged shortcut */ } if (to && inside(to, c.dir)) found.push(file); }
    else if (c.steam && /\.url$/i.test(d.name) && new RegExp(`steam://rungameid/${c.steam}\\b`).test(text(file))) found.push(file);
  } };
  places.desktops.forEach((d) => walk(d, 0)); places.startMenus.forEach((d) => walk(d, 3));
  return found;
}

// Folders with exactly the name of the game: <place>\<game>, and <place>\<publisher>\<game> where programs keep their data.
// Not in the user's documents: there the folders in between are personal
function sameName(c, places) {
  const match = (dir) => list(dir).filter((d) => d.isDirectory() && c.names.has(norm(d.name))).map((d) => path.join(dir, d.name));
  const deep = (dir) => list(dir).filter((d) => d.isDirectory() && !SHARED.has(norm(d.name))).flatMap((d) => match(path.join(dir, d.name)));
  return [...places.data.flatMap((d) => [...match(d), ...deep(d)]), ...places.documents.flatMap(match)];
}

// others = the games still installed; pause = between two measures: the uninstaller has finished when three in a row are the same
// → [{ path, also, bytes, kind, saves, on }], on = already ticked: only what is surely of the game and holds no saves
async function findLeftovers(c, others, places, readLink, pause = 1000) {
  for (let i = 0, same = 0, last = (await measure(c.dir)).bytes; i < 60 && last && same < 3; i++) { await new Promise((r) => setTimeout(r, pause)); const { bytes } = await measure(c.dir); same = bytes === last ? same + 1 : 0; last = bytes; }
  others = others.filter((g) => g.dir.toLowerCase() !== c.dir.toLowerCase());
  const taken = new Set(others.flatMap((g) => [...names(g.name, path.basename(g.dir))])), shared = [...c.names].some((n) => taken.has(n));
  const apps = path.dirname(path.dirname(c.dir)), items = [];
  const add = async (file, kind, also = []) => {
    let s; try { s = fs.lstatSync(file); } catch { return; }
    if (s.isSymbolicLink() || !safe(file, others, places) || items.some((x) => touches(x.path, file))) return;
    const m = s.isDirectory() ? await measure(file) : { bytes: s.size, saves: false };
    const data = kind === 'data' || kind === 'name';
    items.push({ path: file, also, bytes: m.bytes, kind, saves: data || m.saves, on: !data && !m.saves && !(kind === 'game' && m.bytes > c.size / 2) });
  };
  await add(c.dir, 'game');
  if (c.steam) {
    // the list of the installed mods goes with them: without it Steam would believe they are still there
    await add(path.join(apps, 'workshop', 'content', c.steam), 'mods', [path.join(apps, 'workshop', `appworkshop_${c.steam}.acf`)]);
    for (const d of ['shadercache', 'downloading', 'temp']) await add(path.join(apps, d, c.steam), 'cache');
  }
  for (const f of shortcuts(c, places, readLink)) await add(f, 'link');
  if (!shared) { for (const d of c.data) await add(d, 'data'); for (const d of sameName(c, places)) await add(d, 'name'); }
  return items;
}

// Never a folder that belongs to another game, nor one that contains a place of Windows, of the user or of this program
const safe = (file, others, places) => path.dirname(file) !== file && !others.some((g) => touches(g.dir, file)) && !places.keep.some((k) => k && (k.toLowerCase() === file.toLowerCase() || inside(k, file)));

module.exports = { clues, isRemoved, findLeftovers, safe };
