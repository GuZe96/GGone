// Hours from DeckForge (DeckForgeData\usage.json, format in its core/usage.js). Read only.
const fs = require('fs');
const path = require('path');

// the portable DeckForge is usually on the desktop: the one used last wins
function findUsage(desktop) {
  let dirs = []; try { dirs = fs.readdirSync(desktop).filter((n) => /^deckforge/i.test(n)); } catch { /* no desktop */ }
  return dirs.map((n) => path.join(desktop, n, 'DeckForgeData', 'usage.json')).filter((f) => fs.existsSync(f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || null;
}

// file → { since: first day, apps: Map(id → { sec, last }) }, null if it cannot be read
function readUsage(file) {
  let data; try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
  if (!data || typeof data.days !== 'object' || !data.days) return null;
  const apps = new Map(), days = Object.keys(data.days).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
  for (const day of days) {
    const [y, m, d] = day.split('-').map(Number);
    for (const [id, u] of Object.entries(data.days[day] || {})) {
      const hours = Object.entries((u && u.h) || {}).filter(([, sec]) => sec > 0); if (!hours.length) continue;
      const a = apps.get(id) || { sec: 0, last: 0 }; apps.set(id, a);
      for (const [h, sec] of hours) { a.sec += sec; a.last = Math.max(a.last, new Date(y, m - 1, d, Number(h)).getTime()); }
    }
  }
  return { since: days[0] || null, apps };
}

// Known games are "game:" + folder; the others go by the name of their exe
function usageOf(usage, dir, exes) {
  const folders = dir.split(/[\\/]/).slice(-2).map((n) => `game:${n.toLowerCase()}`); // Riot adds a "Live" folder after the name
  const found = [...new Set([...folders, ...exes])].map((id) => usage.apps.get(id)).filter(Boolean);
  return found.length ? { minutes: Math.round(found.reduce((t, a) => t + a.sec, 0) / 60), last: Math.max(...found.map((a) => a.last)) } : null;
}

module.exports = { findUsage, readUsage, usageOf };
