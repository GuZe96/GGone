'use strict';
// Which games to remove first, and which ones to reach the space needed. Used by the page and by the tests.
const DAY = 86400000;
const RECENT = 30; // played in the last 30 days: never proposed

const daysAgo = (g, now) => (g.last ? Math.max(0, (now - g.last) / DAY) : null);
// size × days since the last time. Date unknown: counted as 30 days, so it is neither first nor last
const score = (g, now) => g.size * (daysAgo(g, now) ?? RECENT);

// goal in bytes, disk '' = all → { ids, bytes, missing }
function propose(games, goal, disk, keep, now) {
  const free = games.filter((g) => !keep.has(g.id) && (!disk || g.disk === disk) && g.freed > 0 && (daysAgo(g, now) ?? RECENT) >= RECENT).sort((a, b) => score(b, now) - score(a, now));
  let picked = [], bytes = 0;
  for (const g of free) { if (bytes >= goal) break; picked.push(g); bytes += g.freed; }
  // a later big game can make an earlier small one useless
  for (const g of [...picked].reverse()) if (bytes - g.freed >= goal) { picked = picked.filter((x) => x !== g); bytes -= g.freed; }
  return { ids: picked.map((g) => g.id), bytes, missing: Math.max(0, goal - bytes) };
}

if (typeof module !== 'undefined') module.exports = { propose, score, daysAgo, RECENT };
