// Steam: installed games from the appmanifest files, hours and last time from localconfig.vdf. Read only.
const fs = require('fs');
const path = require('path');

const NOT_GAMES = new Set(['228980']); // Steamworks Common Redistributables: other games need it
const FIRST_ID64 = 76561197960265728n; // steamID64 = this + the account number used as folder name in userdata
const COVERS = ['library_600x900.jpg', 'library_capsule.jpg', 'library_header.jpg', 'header.jpg'];

// Valve's text format: "key" "value" or "key" { ... }
function parseVdf(text) {
  const re = /"((?:\\.|[^"\\])*)"|([{}])/g, stack = [{}];
  let key = null, m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[2] === '{') { if (key === null) throw new Error('VDF'); stack.push(top[key] = {}); key = null; }
    else if (m[2] === '}') { if (stack.length < 2) throw new Error('VDF'); stack.pop(); key = null; }
    else if (key === null) key = m[1].replace(/\\(.)/g, '$1');
    else { top[key] = m[1].replace(/\\(.)/g, '$1'); key = null; }
  }
  return stack[0];
}
// Steam is not consistent with capital letters (apps / Apps, valve / Valve)
const dig = (o, ...keys) => keys.reduce((at, k) => (at && typeof at === 'object' ? at[Object.keys(at).find((x) => x.toLowerCase() === k.toLowerCase())] : undefined), o);
const read = (file) => { try { return parseVdf(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const list = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
// seconds → milliseconds; 0 and the placeholder dates of 1970 mean "unknown"
const when = (sec) => (Number(sec) > 1e9 ? Number(sec) * 1000 : null);

function cover(steam, id) {
  const dir = path.join(steam, 'appcache', 'librarycache', id), found = new Map();
  for (const f of list(dir)) {
    if (f.isDirectory()) for (const g of list(path.join(dir, f.name))) found.set(g.name, path.join(dir, f.name, g.name));
    else found.set(f.name, path.join(dir, f.name));
  }
  return found.get(COVERS.find((n) => found.has(n))) || null;
}

// Every account that used Steam on this PC: { name, apps }
function readAccounts(steam) {
  const names = dig(read(path.join(steam, 'config', 'loginusers.vdf')), 'users') || {};
  return list(path.join(steam, 'userdata')).filter((d) => d.isDirectory() && /^[1-9]\d*$/.test(d.name)).map((d) => {
    const dir = path.join(steam, 'userdata', d.name), user = names[String(BigInt(d.name) + FIRST_ID64)];
    return { dir, name: dig(user, 'PersonaName') || d.name, apps: dig(read(path.join(dir, 'config', 'localconfig.vdf')), 'UserLocalConfigStore', 'Software', 'Valve', 'Steam', 'apps') || {} };
  });
}

// "cloud" only if every account that has the game is synchronized and has a list of files in the cloud:
// Steam writes "synchronized" also for games that save nothing there
function saves(accounts, id) {
  const mine = accounts.filter((a) => a.apps[id]);
  const state = (a) => dig(a.apps[id], 'cloud', 'last_sync_state');
  if (mine.some((a) => state(a) && state(a) !== 'synchronized')) return 'pending';
  return mine.length && mine.every((a) => state(a) && fs.existsSync(path.join(a.dir, id, 'remotecache.vdf'))) ? 'cloud' : 'unknown';
}

function readSteam(steam) {
  if (!steam || !fs.existsSync(steam)) return [];
  const accounts = readAccounts(steam);
  const folders = Object.values(dig(read(path.join(steam, 'steamapps', 'libraryfolders.vdf')), 'libraryfolders') || {}).map((l) => l && l.path).filter(Boolean);
  const libs = new Map([steam, ...folders].map((l) => [path.resolve(l).toLowerCase(), path.resolve(l)])); // the main one can be listed twice
  const games = [];
  for (const lib of libs.values()) {
    const apps = path.join(lib, 'steamapps');
    for (const f of list(apps)) {
      if (!/^appmanifest_\d+\.acf$/.test(f.name)) continue;
      const m = dig(read(path.join(apps, f.name)), 'AppState');
      if (!m || !m.installdir || !/^\d+$/.test(m.appid) || NOT_GAMES.has(m.appid)) continue;
      const played = accounts.filter((a) => a.apps[m.appid]).map((a) => {
        const { Playtime, LastPlayed } = a.apps[m.appid];
        return { name: a.name, minutes: Playtime === undefined ? null : Number(Playtime), last: when(LastPlayed) };
      }).filter((p) => p.minutes !== null || p.last);
      const known = played.filter((p) => p.minutes !== null), last = Math.max(0, when(m.LastPlayed), ...played.map((p) => p.last));
      games.push({
        id: `steam:${m.appid}`, store: 'steam', name: m.name || m.installdir, dir: path.join(apps, 'common', m.installdir),
        extraDir: path.join(apps, 'workshop', 'content', m.appid), declared: Number(m.SizeOnDisk) || 0, cover: cover(steam, m.appid),
        minutes: known.length ? known.reduce((t, p) => t + p.minutes, 0) : null, accounts: played, last: last || null, lastFrom: last ? 'steam' : null,
        saves: saves(accounts, m.appid), uninstall: { kind: 'url', url: `steam://uninstall/${m.appid}` },
      });
    }
  }
  return games;
}

module.exports = { parseVdf, readSteam };
