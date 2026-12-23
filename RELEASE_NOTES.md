# Disinstallo 1.0.0

*Testo in italiano più in basso.*

First public version: it tells you which games to remove to free up space.

- Games from Steam, Epic, GOG, Xbox, Riot, Ubisoft, EA, Rockstar, Battle.net and folders of your choice.
- Write how much space you need and it suggests which games are enough.
- Uninstall opens the official uninstaller. The program never deletes games by itself.
- From here on, it updates itself.

## Install
Download `Disinstallo-portable.exe`, put it in a folder of your own and start it. Settings stay in `DisinstalloData/` next to the exe.
The exe is not signed: Windows SmartScreen may show a warning. To check the file, compare its fingerprint with the one in `Disinstallo-portable.exe.sha256`:

```powershell
Get-FileHash .\Disinstallo-portable.exe
```

## Known limits
- Windows only.
- Outside Steam, hours are known only if you use DeckForge.
- Epic, Ubisoft, EA, Rockstar and Battle.net have not been tried on a real installation yet.

---

# Disinstallo 1.0.0 (italiano)

Prima versione pubblica: ti dice quali giochi togliere per liberare spazio.

- Giochi di Steam, Epic, GOG, Xbox, Riot, Ubisoft, EA, Rockstar, Battle.net e di cartelle scelte da te.
- Scrivi quanto spazio ti serve e propone quali giochi bastano.
- Disinstalla apre il disinstallatore ufficiale. Il programma non cancella mai giochi da solo.
- Da qui in poi si aggiorna da solo.

## Installazione
Scarica `Disinstallo-portable.exe`, mettilo in una cartella tua e avvialo. Le impostazioni restano in `DisinstalloData/` accanto all'exe.
L'exe non è firmato: Windows SmartScreen può mostrare un avviso. Per controllare il file, confronta la sua impronta con quella in `Disinstallo-portable.exe.sha256`:

```powershell
Get-FileHash .\Disinstallo-portable.exe
```

## Limiti noti
- Solo Windows.
- Fuori da Steam le ore si conoscono solo se usi DeckForge.
- Epic, Ubisoft, EA, Rockstar e Battle.net non sono ancora stati provati su un'installazione vera.
