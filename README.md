# <img src="assets/logo.svg" width="40" align="top" alt=""> Disinstallo

**English** · [Italiano](README.it.md)

Which game should I remove to free up space? Disinstallo compares how much each game weighs with how long ago you played it, and tells you.

[**Download the latest version**](https://github.com/GuZe96/Disinstallo/releases/latest) · Windows, one exe, nothing to install · English and Italian

![The list of games with a suggestion for 150 GB](docs/en/main.png)

If you find it useful, you can buy me a coffee:

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-Ko--fi-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/guze96)

## What it does

- **One list for all your games**, with the big ones you have not played for a long time at the top: store, disk, size, hours played, last time.
- **Write how much space you need** and it suggests which games are enough. Games played in the last 30 days are never suggested.
- **Tick the games yourself** and see how much each disk gains.
- **Keep** a game, and it is never suggested again.
- **Uninstall** opens the official uninstaller of the store. Before that, it tells you what it knows about your saves.
- **Updates itself** from this page, after checking the SHA-256 fingerprint. It can be turned off in Settings.

![The window that warns about saves before uninstalling](docs/en/uninstall.png)

The pictures show invented games.

## What it never does

- **It never deletes a game or its files.** The store's uninstaller does that, after you start it. The only files it deletes are older copies of its own exe, after an update.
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

Steam, GOG, Riot and Xbox were checked on real games. Epic, Ubisoft, EA, Rockstar and Battle.net follow the known format of their data but have not been tried on a real installation yet: if something is missing, [open an issue](https://github.com/GuZe96/Disinstallo/issues).

## Install

1. Download `Disinstallo-portable.exe` from the [latest release](https://github.com/GuZe96/Disinstallo/releases/latest) and put it in a folder of your own.
2. Start it. Settings are saved in `DisinstalloData/`, next to the exe.

The exe is not signed, so Windows SmartScreen may show a warning. To check the file, compare its fingerprint with the one in `Disinstallo-portable.exe.sha256`:

```powershell
Get-FileHash .\Disinstallo-portable.exe
```

## Development

Needs Node.js on Windows. Start with `npm install`.

| Command | What it does |
| --- | --- |
| `npm start` | starts the app |
| `npm test` | runs the tests |
| `npm run dist` | builds `dist/Disinstallo-portable.exe` |
| `npx electron tools/icon.js` | redraws `assets/icon.ico` from the SVG file |

- Interface texts are written in English inside `tr('…')`; the Italian ones are in `renderer/it.js`. A test fails if one is missing.
- Another test fails if a file other than the updater contains code that deletes files.
- New version: update `version` in `package.json` and `RELEASE_NOTES.md` (English and Italian), then push a `v` + version tag. GitHub Actions tests, builds and publishes the exe with its SHA-256, and the apps in use update themselves.

Store names belong to their owners. Disinstallo is not affiliated with any of them.

## License

ISC, see [LICENSE](LICENSE).
