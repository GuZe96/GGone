// Puts everything together: games of all the stores, real size on disk, hours, last time.
const fs = require('fs');
const path = require('path');
const { readSteam } = require('./steam');
const { readStores } = require('./stores');
const { readUsage, usageOf } = require('./deckforge');

// exes that are not the game, or with a name so common that they could belong to something else
const TOOL = /unins|setup|crs-|vconsole|subprocess|install|redist|crash|report|update|patch|cleanup|helper|^(launcher|game|start|client|electron|nw|python|java|dxwebsetup|quicksfv|rapidcrc|client-win64-shipping)$/i;
const SAVES = /^(saves?|savegames?|savedgames|savedata|saved)$/i;

// Size of a folder. Links are not followed: what they point to is elsewhere. "partial" = something could not be read
async function measure(dir) {
  const out = { bytes: 0, saves: false, partial: false, exes: [] };
  const walk = async (at, depth) => {
    let items; try { items = await fs.promises.readdir(at, { withFileTypes: true }); } catch (e) { if (e.code !== 'ENOENT') out.partial = true; return; }
    await Promise.all(items.map(async (d) => {
      const file = path.join(at, d.name);
      if (d.isDirectory()) { if (SAVES.test(d.name)) out.saves = true; await walk(file, depth + 1); }
      else if (d.isFile()) {
        try {
          const { size } = await fs.promises.lstat(file); out.bytes += size;
          if (/\.exe$/i.test(d.name) && !TOOL.test(d.name.slice(0, -4)) && !/redist/i.test(at)) out.exes.push({ file, name: d.name.slice(0, -4).toLowerCase(), depth, size });
        } catch { out.partial = true; }
      }
    }));
  };
  await walk(dir, 0);
  out.exes.sort((a, b) => a.depth - b.depth || b.size - a.size);
  return out;
}

// Last start Windows remembers: an exe inside the folder, or a shortcut with the name of the game
function lastStart(starts, g) {
  const dir = g.dir.toLowerCase() + '\\', link = `\\${g.name.toLowerCase()}.lnk`;
  return Math.max(0, ...starts.filter((s) => (s.file.startsWith(dir) && s.file.endsWith('.exe') && !TOOL.test(path.basename(s.file, '.exe'))) || s.file.endsWith(link)).map((s) => s.at));
}

async function scan({ win, folders, usageFile, onProgress = () => {} }) {
  const usage = usageFile ? readUsage(usageFile) : null;
  const all = readStores(win, folders, readSteam(win.steam)), games = [];
  for (const [i, g] of all.entries()) {
    onProgress(i, all.length, g.name);
    const main = await measure(g.dir), extra = g.extraDir ? await measure(g.extraDir) : { bytes: 0 };
    g.size = main.bytes + extra.bytes; if (!g.size) continue; // leftover of a removed game, or an empty folder
    // Steam says how much is its own: mods and Workshop files may stay on the disk
    g.freed = g.declared ? Math.min(g.declared, main.bytes) : g.size;
    g.partial = main.partial; g.disk = path.parse(g.dir).root.slice(0, 2).toUpperCase();
    if (main.saves && g.saves === 'unknown') g.saves = 'inside';
    g.exes = main.exes.map((e) => e.file);
    g.icon = [g.icon, g.exe, main.exes[0] && main.exes[0].file].find((f) => f && fs.existsSync(f)) || null;
    const played = usage && usageOf(usage, g.dir, main.exes.map((e) => e.name));
    if (played) {
      if (g.minutes === null) { g.minutes = played.minutes; g.minutesSince = usage.since; } // never added to Steam's: it is the same time
      if (played.last > g.last) { g.last = played.last; g.lastFrom = 'deckforge'; }
    }
    const started = g.lastFrom === 'steam' ? 0 : lastStart(win.starts, g);
    if (started > g.last) { g.last = started; g.lastFrom = 'windows'; }
    games.push(g);
  }
  return games;
}

module.exports = { scan, measure, lastStart };
