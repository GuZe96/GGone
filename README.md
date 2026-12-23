# <img src="assets/logo.svg" width="40" align="top" alt=""> GGone

**English** · [Italiano](README.it.md)

Which game should I remove to free up space? GGone compares how much each game weighs with how long ago you played it, and tells you.

[**Download the latest version**](https://github.com/GuZe96/GGone/releases/latest) · Windows, one exe, nothing to install · in English, Italian, French, Spanish, German and Portuguese

![The list of games with a suggestion for 150 GB](docs/en/main.png)

If you find it useful, you can buy me a coffee:

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-Ko--fi-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/guze96)

## What it does

- **One list for all your games**, with the big ones you have not played for a long time at the top: store, disk, size, hours played, last time.
- **Write how much space you need** and it suggests which games are enough. Games played in the last 30 days are never suggested.
- **Tick the games yourself** and see how much each disk gains.
- **Keep** a game, and it is never suggested again.
- **Uninstall** opens the official uninstaller of the store. Before that, it tells you what it knows about your saves.
- **Leftovers**: when the game is gone, it shows what was left on the disk. You tick what to remove, and it goes to the Recycle Bin.
- **Updates itself** from this page, after checking the SHA-256 fingerprint. In Settings you can turn it off, or check for a new version yourself.

![The window that warns about saves before uninstalling](docs/en/uninstall.png)

![The leftovers of a removed game, with the ones to remove ticked](docs/en/leftovers.png)

The pictures show invented games.

## What it never does

- **It never deletes a game.** The store's uninstaller does that, after you start it.
- **It never removes leftovers by itself.** You tick them and press the button, and they go to the Recycle Bin, so you can take them back. If Windows cannot recycle something, it stays where it is. The only files it really deletes are older copies of its own exe, after an update.
- **It never sends your data anywhere.** No account, no statistics. The only connection is to GitHub, to look for a new version.
- **It never guesses.** If the hours are not known it says "hours unknown", not "never played". The same goes for saves.

## Where the data comes from

| Store | Games and size | Hours | How it uninstalls |
| --- | --- | --- | --- |
| Steam | yes, all libraries | yes, for every account on the PC | Steam |
| GOG, Riot, EA, Rockstar, Battle.net | yes | from DeckForge | the uninstaller registered in Windows |
| Ubisoft | yes | from DeckForge | Ubisoft Connect |
| Epic Games | yes | from DeckForge | opens the library: you remove the game from there |
| Xbox | yes | from DeckForge | opens the list of Windows apps |
| Folders of your choice | each subfolder is a game | from DeckForge | the Windows uninstaller if there is one, otherwise it only opens the folder |

- Outside Steam, hours come from [DeckForge](https://github.com/GuZe96/DeckForge) if you use it: it measures how long each game stays in the foreground.
- Outside Steam, the last time can come from the last start Windows remembers. It is marked "at least", because you may have played later from the launcher.
- Mods and Workshop files are weighed, but not promised as freed space: Steam may leave them on the disk.

Steam, GOG, Riot and Xbox were checked on real games. Epic, Ubisoft, EA, Rockstar and Battle.net follow the known format of their data but have not been tried on a real installation yet: if something is missing, [open an issue](https://github.com/GuZe96/GGone/issues).

## Leftovers

It looks for them when you uninstall from GGone, once the uninstaller has finished.

| What | Ticked for you |
| --- | --- |
| What is left of the game folder | yes, unless it holds saves or most of the game is still there |
| Workshop mods and Steam cache of the game | yes |
| Shortcuts to the removed game | yes |
| Settings and saves: folders written by the game, or with exactly its name | never |

- Folders used by another installed game are not shown. If the same game is also installed from another store, its settings are not shown either.
- The Windows registry is not touched, and neither is the Steam Cloud folder.
- The space is free when you empty the Recycle Bin.

## Install

1. Download `GGone-portable.exe` from the [latest release](https://github.com/GuZe96/GGone/releases/latest) and put it in a folder of your own.
2. Start it. Settings are saved in `GGoneData/`, next to the exe.

The exe is not signed, so Windows SmartScreen may show a warning. To check the file, compare its fingerprint with the one in `GGone-portable.exe.sha256`:

```powershell
Get-FileHash .\GGone-portable.exe
```

## Development

Needs Node.js on Windows. Start with `npm install`.

| Command | What it does |
| --- | --- |
| `npm start` | starts the app |
| `npm test` | runs the tests |
| `npm run dist` | builds `dist/GGone-portable.exe` |
| `npx electron tools/icon.js` | redraws `assets/icon.ico` from the SVG file |

- Interface texts are written in English inside `tr('…')`; the translations are in `renderer/it.js`, `fr.js`, `es.js`, `de.js` and `pt.js`. A test fails if one is missing.
- Another test fails if a file other than the updater contains code that deletes files, or if something reaches the Recycle Bin from more than one place.
- New version: update `version` in `package.json` and `RELEASE_NOTES.md` (English and Italian), then push a `v` + version tag. GitHub Actions tests, builds and publishes the exe with its SHA-256, and the apps in use update themselves.

Store names belong to their owners. GGone is not affiliated with any of them.

## License

ISC, see [LICENSE](LICENSE).
