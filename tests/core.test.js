const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseVdf, readSteam } = require('../core/steam');
const { readStores, readInstalled, readEpic, readXbox, readFolders } = require('../core/stores');
const { readUsage, usageOf, findUsage } = require('../core/deckforge');
const { splitCommand, startPath } = require('../core/windows');
const { scan, lastStart } = require('../core/scan');
const { Store } = require('../core/store');
const { LANGS, pickLang } = require('../renderer/i18n');
const { propose, score } = require('../renderer/pick');
const { clues, isRemoved, findLeftovers, safe } = require('../core/leftovers');
const { newer, checkUpdate, downloadUpdate, pendingUpdate, swapScript, dropOld } = require('../core/update');

const root = path.join(__dirname, '..');
const tmp = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const put = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); };
const NOW = new Date(2026, 11, 23, 12).getTime(), GB = 2 ** 30, ago = (d) => NOW - d * 86400000;
const noWin = { gog: [], uninstall: [], ubisoft: [], drives: [], starts: [] };

// A small Steam with two accounts. Hours and dates are in localconfig, the manifest says "never"
function fakeSteam(dir) {
  const app = (id, name, size, last = 0) => put(path.join(dir, 'steamapps', `appmanifest_${id}.acf`), `"AppState"\n{\n"appid" "${id}"\n"name" "${name}"\n"installdir" "${name}"\n"LastPlayed" "${last}"\n"SizeOnDisk" "${size}"\n}`);
  const conf = (acc, apps) => put(path.join(dir, 'userdata', acc, 'config', 'localconfig.vdf'), `"UserLocalConfigStore"\n{ "Software" { "Valve" { "Steam" { "Apps" { ${apps} } } } } }`);
  put(path.join(dir, 'steamapps', 'libraryfolders.vdf'), `"libraryfolders" { "0" { "path" "${dir.replace(/\\/g, '\\\\')}" } }`);
  put(path.join(dir, 'config', 'loginusers.vdf'), '"users" { "76561197960265729" { "PersonaName" "Ann" } }');
  app('10', 'Hades', 100); app('20', 'Modded', 60); app('30', 'New', 5); app('228980', 'Redist', 5);
  put(path.join(dir, 'steamapps', 'common', 'Hades', 'Hades.exe'), Buffer.alloc(100));
  put(path.join(dir, 'steamapps', 'common', 'Modded', 'a.bin'), Buffer.alloc(80));
  put(path.join(dir, 'steamapps', 'workshop', 'content', '20', 'map'), Buffer.alloc(40));
  put(path.join(dir, 'steamapps', 'common', 'New', 'Saves', 'a'), Buffer.alloc(5));
  conf('1', '"10" { "LastPlayed" "1779400000" "Playtime" "131" "cloud" { "last_sync_state" "synchronized" } } "20" { "LastPlayed" "1700000000" "cloud" { "last_sync_state" "changeslocally" } }');
  conf('2', '"10" { "LastPlayed" "1716000000" "Playtime" "390" "cloud" { "last_sync_state" "synchronized" } }');
  for (const a of ['1', '2']) put(path.join(dir, 'userdata', a, '10', 'remotecache.vdf'), '');
  put(path.join(dir, 'appcache', 'librarycache', '10', 'abc', 'library_capsule.jpg'), '');
}

test('VDF: nested blocks, escaped quotes and backslashes', () => {
  assert.deepStrictEqual(parseVdf('"a" { "p" "C:\\\\x" "n" "say \\"hi\\"" "b" { } }'), { a: { p: 'C:\\x', n: 'say "hi"', b: {} } });
  assert.throws(() => parseVdf('}'));
});
test('Steam: hours of all accounts, newest date, saves, unknown hours', (t) => {
  const dir = tmp(t); fakeSteam(dir);
  const games = readSteam(dir), by = (n) => games.find((g) => g.name === n);
  assert.deepStrictEqual(games.map((g) => g.name).sort(), ['Hades', 'Modded', 'New']); // no redistributables, library listed twice read once
  assert.strictEqual(by('Hades').minutes, 521); assert.strictEqual(by('Hades').last, 1779400000000);
  assert.deepStrictEqual(by('Hades').accounts.map((a) => a.name), ['Ann', '2']);
  assert.strictEqual(by('Hades').saves, 'cloud'); assert.match(by('Hades').cover, /library_capsule\.jpg$/);
  assert.strictEqual(by('Modded').minutes, null); assert.strictEqual(by('Modded').saves, 'pending');
  assert.strictEqual(by('New').minutes, null); assert.strictEqual(by('New').last, null);
  assert.deepStrictEqual(readSteam(path.join(dir, 'missing')), []);
});
test('scan: mods and Workshop are weighed but not promised as freed', async (t) => {
  const dir = tmp(t); fakeSteam(dir);
  const games = await scan({ win: { ...noWin, steam: dir }, folders: [] }), by = (n) => games.find((g) => g.name === n);
  assert.deepStrictEqual([by('Modded').size, by('Modded').freed], [120, 60]);
  assert.strictEqual(by('New').saves, 'inside'); assert.strictEqual(by('Hades').disk, dir.slice(0, 2).toUpperCase());
});
test('DeckForge: only where Steam has no hours, never added twice', async (t) => {
  const dir = tmp(t), desktop = path.join(dir, 'Desktop'), file = path.join(desktop, 'DeckForge 1.0.0', 'DeckForgeData', 'usage.json'); fakeSteam(path.join(dir, 'steam'));
  put(file, JSON.stringify({ apps: {}, days: { '2026-12-22': { 'game:hades': { n: 1, max: 1, h: { 19: 1520, 20: 10 } }, 'game:modded': { n: 1, max: 1, h: { 21: 600 } } }, '2026-12-23': { 'game:hades': { n: 1, max: 1, h: { 17: 80 } } } } }));
  put(path.join(desktop, 'DeckForge 1.0.0', 'Backup', 'usage.json'), '{}');
  assert.strictEqual(findUsage(desktop), file); assert.strictEqual(findUsage(path.join(dir, 'no')), null);
  const usage = readUsage(file); assert.strictEqual(usage.since, '2026-12-22');
  assert.deepStrictEqual(usageOf(usage, 'D:\\Riot Games\\Hades\\Live', []), { minutes: 27, last: new Date(2026, 11, 23, 17).getTime() });
  assert.strictEqual(usageOf(usage, 'D:\\x\\Other', ['other']), null); assert.strictEqual(readUsage(path.join(dir, 'none.json')), null);
  const games = await scan({ win: { ...noWin, steam: path.join(dir, 'steam') }, folders: [], usageFile: file }), by = (n) => games.find((g) => g.name === n);
  assert.strictEqual(by('Hades').minutes, 521); assert.strictEqual(by('Hades').lastFrom, 'deckforge');
  assert.deepStrictEqual([by('Modded').minutes, by('Modded').minutesSince], [10, '2026-12-22']);
});
test('installed programs of Windows: games yes, launchers no', () => {
  const e = (key, name, run, dir = 'D:\\g\\' + name) => ({ key, name, run, dir, icon: '"D:\\i.exe",0' });
  const got = readInstalled([
    e('Riot Game league_of_legends.live', 'League of Legends', '"D:\\Riot Games\\Riot Client\\RiotClientServices.exe" --uninstall-product=league_of_legends --uninstall-patchline=live'),
    e('Riot Game Riot_Client.', 'Riot Client', '"D:\\Riot Games\\Riot Client\\RiotClientServices.exe" --uninstall-product=Riot_Client'),
    e('{1}', 'Mass Effect', '"C:\\Program Files\\Common Files\\EAInstaller\\Mass Effect\\Cleanup.exe" uninstall_game -autologging'),
    e('{2}', 'EA app', '"C:\\Program Files\\Electronic Arts\\EA Desktop\\EA Desktop\\EAUninstall.exe" /uninstall'),
    e('{3}', 'Grand Theft Auto V', '"C:\\Program Files\\Rockstar Games\\Launcher\\Launcher.exe" -enableFullMode -uninstall=gta5'),
    e('Rockstar Games Launcher', 'Rockstar Games Launcher', '"C:\\Program Files\\Rockstar Games\\Launcher\\uninstall.exe" -enableFullMode -uninstall=launcher'),
    e('Diablo IV', 'Diablo IV', '"C:\\ProgramData\\Battle.net\\Agent\\Blizzard Uninstaller.exe" --lang=enUS --uid=fenris --displayname="Diablo IV"'),
    e('Battle.net', 'Battle.net', '"C:\\ProgramData\\Battle.net\\Agent\\Blizzard Uninstaller.exe" --lang=enUS --uid=battle.net --displayname="Battle.net"'),
    e('Git_is1', 'Git', '"C:\\Program Files\\Git\\unins000.exe"'),
  ]);
  assert.deepStrictEqual(got.map((g) => [g.store, g.name]), [['riot', 'League of Legends'], ['ea', 'Mass Effect'], ['rockstar', 'Grand Theft Auto V'], ['battlenet', 'Diablo IV']]);
  assert.strictEqual(got[0].icon, 'D:\\i.exe'); assert.ok(got.every((g) => g.minutes === null));
});
test('Epic: games yes; add-ons, engine plugins and damaged files no', (t) => {
  const dir = tmp(t), put1 = (n, o) => put(path.join(dir, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests', `${n}.item`), typeof o === 'string' ? o : JSON.stringify(o));
  put1('a', { AppName: 'Fortnite', DisplayName: 'Fortnite', InstallLocation: 'D:\\Epic Games\\Fortnite', AppCategories: ['public', 'games', 'applications'], LaunchExecutable: 'x.exe' });
  put1('b', { AppName: 'dlc', DisplayName: 'DLC', InstallLocation: 'D:\\Epic Games\\Fortnite', AppCategories: ['addons'] }); put1('c', ''); put1('d', { AppName: 'p', InstallLocation: 'D:\\p', AppCategories: ['plugins/engine'] });
  assert.deepStrictEqual(readEpic(dir).map((g) => g.id), ['epic:Fortnite']); assert.deepStrictEqual(readEpic(path.join(dir, 'no')), []);
});
test('Xbox: .GamingRoot, name from the config, examples in comments ignored', (t) => {
  const dir = tmp(t), content = path.join(dir, 'XboxGames', 'Mine', 'Content');
  put(path.join(dir, '.GamingRoot'), Buffer.concat([Buffer.from('RGBX\x01\0\0\0', 'latin1'), Buffer.from('XboxGames\0', 'utf16le')]));
  put(path.join(content, 'MicrosoftGame.config'), '<Game><!-- <ShellVisuals DefaultDisplayName="Example"/> --><Identity Name="Ms.Mine"\n Version="1"/><ShellVisuals DefaultDisplayName="Tom &amp; Co"\n Square150x150Logo="Logo.png"/></Game>');
  fs.mkdirSync(path.join(dir, 'XboxGames', 'GameSave'));
  const [g, ...rest] = readXbox([dir]);
  assert.deepStrictEqual([g.id, g.name, g.icon, rest.length], ['xbox:Ms.Mine', 'Tom & Co', path.join(content, 'Logo.png'), 0]); assert.deepStrictEqual(readXbox([content]), []);
});
test('loose folders: launchers opened, folders of known games skipped, Windows uninstaller used', (t) => {
  const dir = tmp(t); for (const d of ['Alone', 'Boxed', 'Launcher\\Games\\Deep', 'SteamLibrary\\steamapps\\common\\X']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const got = readFolders([dir], [{ dir: path.join(dir, 'SteamLibrary', 'steamapps', 'common', 'X') }], [{ key: 'b', dir: path.join(dir, 'Boxed') + '\\', run: 'u.exe' }]);
  assert.deepStrictEqual(got.map((g) => [g.name, g.uninstall.kind]), [['Alone', 'folder'], ['Boxed', 'command'], ['Deep', 'folder']]);
});
test('the same folder in two stores counts once', () => {
  const same = { store: 'steam', name: 'GTA', dir: 'D:\\S\\GTA' };
  const win = { ...noWin, uninstall: [{ key: '{3}', name: 'GTA V', dir: 'd:/s/gta/', run: '"C:\\Rockstar Games\\Launcher.exe" -uninstall=gta5', icon: '' }] };
  assert.deepStrictEqual(readStores(win, [], [same], 'C:\\none').map((g) => g.store), ['steam']);
});
test('uninstall command and Windows start history', () => {
  assert.deepStrictEqual(splitCommand('"D:\\a b\\x.exe" --one --two'), { exe: 'D:\\a b\\x.exe', args: '--one --two' });
  assert.deepStrictEqual(splitCommand('D:\\GOG Games\\End - x\\unins000.exe'), { exe: 'D:\\GOG Games\\End - x\\unins000.exe', args: '' });
  assert.strictEqual(splitCommand('nothing'), null);
  assert.strictEqual(startPath('Q:\\Tnzrf\\N.rkr'), 'd:\\games\\a.exe');
  const starts = [{ file: 'd:\\games\\mew\\mew.exe', at: 5 }, { file: 'd:\\games\\mew\\unins000.exe', at: 9 }, { file: 'd:\\games\\mewtwo\\b.exe', at: 8 }, { file: 'c:\\users\\public\\desktop\\mew.lnk', at: 6 }];
  assert.strictEqual(lastStart(starts, { dir: 'D:\\Games\\Mew', name: 'Mew' }), 6); assert.strictEqual(lastStart(starts, { dir: 'D:\\Games\\Z', name: 'Z' }), 0);
});
test('proposal: big and old first, recent and kept never, no useless game', () => {
  const g = (id, gb, days, disk = 'D:') => ({ id, size: gb * GB, freed: gb * GB, last: days === null ? null : ago(days), disk });
  const games = [g('big', 80, 70), g('old', 6, 1000), g('played', 90, 2), g('unknown', 60, null), g('c', 40, 90, 'C:')];
  const ids = (goal, disk = '', keep = []) => propose(games, goal * GB, disk, new Set(keep), NOW).ids;
  assert.deepStrictEqual(ids(5), ['old']); assert.deepStrictEqual(ids(80), ['big']); // "old" was picked first, then became useless
  assert.deepStrictEqual(ids(30, 'C:'), ['c']); assert.deepStrictEqual(ids(5, '', ['old']), ['big']);
  const all = propose(games, 500 * GB, '', new Set(), NOW); assert.ok(!all.ids.includes('played')); assert.strictEqual(all.missing, (500 - 186) * GB);
  assert.ok(score(g('u', 10, null), NOW) < score(g('k', 10, 31), NOW)); assert.deepStrictEqual(ids(0), []);
});
test('settings: saved, checked, damaged file set aside', (t) => {
  const dir = tmp(t), file = path.join(dir, 'config.json'), s = new Store(file);
  assert.strictEqual(s.load().folders, null); s.save({ keep: ['steam:1', 5], lang: 'xx' });
  assert.deepStrictEqual(new Store(file).load(), { lang: '', keep: ['steam:1'], folders: null, deckforge: '', updates: true });
  fs.writeFileSync(file, '{'); assert.deepStrictEqual(new Store(file).load().keep, []); assert.ok(fs.readdirSync(dir).some((f) => f.includes('.broken-')));
});
test('new version: comparison, clear error if GitHub does not answer, exe only with its fingerprint', async () => {
  assert.deepStrictEqual([['1.10.0', '1.9.9'], ['v2.0', '1.9'], ['1.0.0', '1.0.0'], ['1.0.0', '1.1.0'], ['foo', '1.0.0']].map(([a, b]) => newer(a, b)), [true, true, false, false, false]);
  const reply = (ok, tag, assets) => async () => ({ ok, json: async () => ({ tag_name: tag, assets }) }), sha256 = 'a'.repeat(64);
  const exe = (digest) => [{ name: 'GGone-portable.exe.sha256', digest: 'sha256:' + 'b'.repeat(64) }, { name: 'GGone-portable.exe', browser_download_url: 'https://x/y.exe', digest }];
  assert.deepStrictEqual(await checkUpdate('1.0.0', reply(true, 'v1.2.0', exe('sha256:' + sha256))), { version: '1.2.0', url: 'https://x/y.exe', sha256 });
  assert.deepStrictEqual(await checkUpdate('1.0.0', reply(true, 'v1.2.0', exe(null))), { version: '1.2.0' });
  assert.strictEqual(await checkUpdate('1.2.0', reply(true, 'v1.2.0')), null); await assert.rejects(checkUpdate('1.0.0', reply(false)), /GitHub does not answer/);
  await assert.rejects(checkUpdate('1.0.0', async () => { throw new Error('network'); }), /GitHub does not answer/);
});
test('update: waits until the exe is free, then swaps it; a damaged download changes nothing; other files stay', async (t) => {
  const { createHash } = require('crypto'), { spawn, execFileSync } = require('child_process');
  const d = path.join(tmp(t), "it's ’here’"), exe = path.join(d, 'app.exe'), u = { version: '1.3.0', url: 'u', sha256: createHash('sha256').update('NEW').digest('hex') };
  put(exe, 'OLD'); put(path.join(d, 'mine.new'), ''); put(path.join(d, 'app.exe.mine.old'), '');
  await assert.rejects(downloadUpdate(u, exe, async (_u, f) => fs.writeFileSync(f, 'NE'))); await assert.rejects(downloadUpdate(u, exe, async () => { throw new Error('cut'); }), /cut/);
  assert.deepStrictEqual(fs.readdirSync(d), ['app.exe', 'app.exe.mine.old', 'mine.new']); assert.strictEqual(pendingUpdate(exe, '1.2.0'), null);
  await downloadUpdate(u, exe, async (_u, f) => fs.writeFileSync(f, 'NEW')); fs.writeFileSync(exe + '.1.1.0.new', 'OLDER');
  assert.strictEqual(pendingUpdate(exe, '1.2.0'), '1.3.0'); assert.ok(!fs.existsSync(exe + '.1.1.0.new'));
  // locked like the launcher of the portable exe does: others can only read it
  const lock = spawn('powershell.exe', ['-NoProfile', '-Command', "$f = [IO.File]::Open($env:GG_F, 'Open', 'Read', 'Read'); 'locked'; Start-Sleep 2; $f.Close()"], { env: { ...process.env, GG_F: exe }, windowsHide: true });
  await new Promise((r) => lock.stdout.once('data', r)); assert.throws(() => fs.renameSync(exe, exe + '.x'));
  execFileSync('powershell.exe', ['-NoProfile', '-EncodedCommand', Buffer.from(swapScript(exe, '1.3.0'), 'utf16le').toString('base64')], { windowsHide: true });
  assert.strictEqual(fs.readFileSync(exe, 'utf8'), 'NEW'); assert.strictEqual(fs.readFileSync(exe + '.old', 'utf8'), 'OLD'); assert.strictEqual(pendingUpdate(exe, '1.3.0'), null);
  dropOld(exe); assert.deepStrictEqual(fs.readdirSync(d), ['app.exe', 'app.exe.mine.old', 'mine.new']);
});
test('rule: only the updater deletes, and only its own exe; what the user ticks goes to the Recycle Bin from one place', () => {
  const sources = ['main.js', 'preload.js', ...['core', 'renderer'].flatMap((d) => fs.readdirSync(path.join(root, d)).map((n) => `${d}/${n}`))].map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]);
  for (const [f, text] of sources.filter(([n]) => n !== 'core/update.js')) assert.doesNotMatch(text, /\b(unlink|rm|rmdir|rimraf|Remove-Item)(Sync)?\b\s*[('"-]/, f);
  assert.deepStrictEqual(sources.flatMap(([f, text]) => [...text.matchAll(/trashItem/g)].map(() => f)), ['main.js']);
});
// A PC with one game just removed: something is left everywhere, next to things that must not be touched
function fakeLeftovers(t) {
  const d = tmp(t), at = (...p) => path.join(d, ...p), apps = at('Steam', 'steamapps'), dir = path.join(apps, 'common', 'Neon Harbor'), KB = Buffer.alloc(1024);
  const places = { localLow: at('LocalLow'), desktops: [at('Desktop')], startMenus: [at('Start')], data: [at('Local'), at('LocalLow'), at('Roaming'), at('ProgramData'), at('Docs', 'My Games'), at('Saved Games')], documents: [at('Docs')], keep: [at('Docs'), at('Docs', 'My Games'), at('Local')] };
  put(path.join(dir, 'Neon.exe'), Buffer.alloc(9000)); put(path.join(dir, 'Neon_Data', 'app.info'), 'Blue Fox\nNeon Harbor DX'); put(path.join(dir, 'mods', 'a.pak'), KB);
  const g = { id: 'steam:77', store: 'steam', name: 'Neon Harbor™', dir, size: 9000 + 1024 + 23, exes: [path.join(dir, 'Neon.exe')] };
  return { at, apps, dir, places, KB, g, c: clues(g, places), find: (c, others = []) => findLeftovers(c, others, places, (f) => fs.readFileSync(f, 'utf8'), 0) };
}
test('leftovers: finds what is of the game, ticks only what is safe', async (t) => {
  const { at, apps, dir, KB, g, c, find } = fakeLeftovers(t);
  assert.strictEqual(await isRemoved(c, false), false); // out of the list, but its exe is still there
  put(path.join(apps, 'appmanifest_77.acf'), ''); fs.rmSync(path.join(dir, 'Neon.exe')); assert.strictEqual(await isRemoved(c, false), false); // Steam is still deleting
  fs.rmSync(path.join(apps, 'appmanifest_77.acf')); assert.strictEqual(await isRemoved(c, true), true);
  put(path.join(apps, 'workshop', 'content', '77', 'm'), KB); put(path.join(apps, 'workshop', 'appworkshop_77.acf'), ''); put(path.join(apps, 'shadercache', '77', 's'), KB); put(path.join(apps, 'shadercache', '770', 's'), KB);
  put(at('Desktop', 'Neon.lnk'), path.join(dir, 'Neon.exe')); put(at('Desktop', 'Neon.url'), 'URL=steam://rungameid/77'); put(at('Desktop', 'Other.url'), 'URL=steam://rungameid/770'); put(at('Desktop', 'Other.lnk'), dir + ' 2\\x.exe');
  put(at('LocalLow', 'Blue Fox', 'Neon Harbor DX', 'save.dat'), KB); put(at('LocalLow', 'Blue Fox', 'Another', 'x'), KB); put(at('Roaming', 'Blue Fox', 'neon_harbor', 'x'), KB); put(at('Docs', 'My Games', 'Neon Harbor', 'x'), KB);
  put(at('Local', 'Neon Harbor 2', 'x'), KB); put(at('Local', 'Microsoft', 'Neon Harbor', 'x'), KB); put(at('Docs', 'My drawings', 'Neon Harbor', 'x'), KB); // similar, of Windows, personal
  put(at('elsewhere', 'x'), KB); fs.symlinkSync(at('elsewhere'), at('Local', 'Neon Harbor'), 'junction');
  const items = await find(c), show = items.map((x) => [x.kind, path.relative(at(), x.path), x.on]);
  assert.deepStrictEqual(show, [['game', path.relative(at(), dir), true], ['mods', 'Steam\\steamapps\\workshop\\content\\77', true], ['cache', 'Steam\\steamapps\\shadercache\\77', true],
    ['link', 'Desktop\\Neon.lnk', true], ['link', 'Desktop\\Neon.url', true], ['data', 'LocalLow\\Blue Fox\\Neon Harbor DX', false], ['name', 'Roaming\\Blue Fox\\neon_harbor', false], ['name', 'Docs\\My Games\\Neon Harbor', false]]);
  assert.deepStrictEqual(items[1].also, [path.join(apps, 'workshop', 'appworkshop_77.acf')]); assert.ok(items.slice(5).every((x) => x.saves));
  // the same game is also installed from another store: the settings are shared, they are not proposed
  assert.ok((await find(c, [{ name: 'Neon Harbor', dir: at('GOG', 'nh') }])).every((x) => !['data', 'name'].includes(x.kind)));
  assert.ok((await find(c, [{ name: 'Mod', dir: path.join(dir, 'mods') }])).every((x) => x.kind !== 'game')); // another game lives in there
  put(path.join(dir, 'Saved', 's'), KB); assert.deepStrictEqual((await find(c)).filter((x) => x.kind === 'game').map((x) => [x.on, x.saves]), [[false, true]]);
  assert.strictEqual((await find({ ...c, size: 100 }))[0].on, false); // most of the game is still there
  assert.strictEqual(await isRemoved({ ...c, dir: 'Q:\\x', main: 'Q:\\x\\a.exe' }, false), false); // drive not connected
  assert.strictEqual(await isRemoved({ ...c, main: null }, false), true); assert.strictEqual(await isRemoved({ ...c, main: null }, true), false);
  assert.deepStrictEqual([...clues({ ...g, name: 'Steam', dir: 'D:\\G\\Rally-3345', exes: ['D:\\G\\Rally-3345\\SkyRally\\Binaries\\Win64\\SkyRally-Win64-Shipping.exe'] }, { localLow: '' }).names], ['rally3345', 'rally', 'skyrally']);
});
test('leftovers: never a drive, a folder of the user or one that holds another game', () => {
  const places = { keep: ['C:\\Users\\a\\Documents', undefined] };
  assert.deepStrictEqual(['C:\\', 'C:\\Users\\a', 'c:\\users\\A\\documents', 'D:\\Games', 'D:\\Games\\X\\sub', 'D:\\Games\\X'].map((f) => safe(f, [{ dir: 'D:\\Games\\X' }], places)), Array(6).fill(false));
  assert.ok(safe('C:\\Users\\a\\Documents\\Y', [{ dir: 'D:\\Games\\X' }], places)); assert.ok(safe('D:\\Games\\X2', [{ dir: 'D:\\Games\\X' }], places));
});
test('every text is translated in every language with the same {0}, and none is left over', () => {
  const src = ['main.js', 'core/update.js', 'renderer/app.js'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n'), holes = (s) => s.match(/\{\d\}/g)?.sort();
  const used = [...new Set([...src.matchAll(/\btr\('((?:\\.|[^'\\])*)'/g)].map((m) => m[1].replace(/\\(.)/g, '$1')))].sort(), page = fs.readFileSync(path.join(root, 'renderer/index.html'), 'utf8');
  for (const l of Object.keys(LANGS).filter((x) => x !== 'en')) {
    const texts = require(`../renderer/${l}`); assert.deepStrictEqual(Object.keys(texts).sort(), used, l); assert.ok(page.includes(`src="${l}.js"`), l);
    for (const [k, v] of Object.entries(texts)) { assert.ok(v.trim(), `${l}: ${k}`); assert.deepStrictEqual(holes(v), holes(k), `${l}: ${k}`); }
  }
  assert.deepStrictEqual(['fr-CA', 'pt-PT', 'de', 'IT-it', 'ja-JP', ''].map(pickLang), ['fr', 'pt', 'de', 'it', 'en', 'en']);
});
