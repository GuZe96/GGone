// Settings in GGoneData\config.json (atomic writes).
const fs = require('fs');
const path = require('path');
const { LANGS } = require('../renderer/i18n');

const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : null);
// lang '' = not chosen yet: the one of Windows, or English; folders null = the "Games" folder of each drive; deckforge '' = looked for on the desktop; updates = looks for new versions
const clean = (c) => ({ lang: Object.hasOwn(LANGS, c.lang) ? c.lang : '', keep: strings(c.keep) || [], folders: strings(c.folders), deckforge: typeof c.deckforge === 'string' ? c.deckforge : '', updates: c.updates !== false });

class Store {
  constructor(file) { this.file = file; this.cfg = clean({}); }
  load() {
    let text; try { text = fs.readFileSync(this.file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return this.cfg; throw e; } // locked does not mean empty
    let c = null; try { c = JSON.parse(text); } catch { /* damaged: set aside */ }
    if (c && typeof c === 'object') this.cfg = clean(c);
    else fs.renameSync(this.file, this.file.replace(/\.json$/, `.broken-${Date.now()}.json`));
    return this.cfg;
  }
  save(change) {
    const cfg = clean({ ...this.cfg, ...change }), tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), { flush: true });
    fs.renameSync(tmp, this.file);
    return (this.cfg = cfg);
  }
}

module.exports = { Store };
