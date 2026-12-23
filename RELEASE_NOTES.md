# GGone 1.1.0

*Testo in italiano più in basso.*

## What changes
- **New name.** Disinstallo is now GGone: GG, the "good game" at the end of a match, and gone. Nothing else changes.

## Updating from Disinstallo 1.0.0
The exe has a new name, so this one time it does not replace itself. Download `GGone-portable.exe` and delete the old exe. To keep your settings, put the new exe in the same folder and rename `DisinstalloData` to `GGoneData`. From here on, it updates itself.

## Install
Download `GGone-portable.exe`, put it in a folder of your own and start it. Settings stay in `GGoneData/` next to the exe.
The exe is not signed: Windows SmartScreen may show a warning. To check the file, compare its fingerprint with the one in `GGone-portable.exe.sha256`:

```powershell
Get-FileHash .\GGone-portable.exe
```

## Known limits
- Windows only.
- Outside Steam, hours are known only if you use DeckForge.
- Epic, Ubisoft, EA, Rockstar and Battle.net have not been tried on a real installation yet.

---

# GGone 1.1.0 (italiano)

## Cosa cambia
- **Nuovo nome.** Disinstallo ora si chiama GGone: GG, il «good game» di fine partita, e gone, «andato». Non cambia altro.

## Aggiornare da Disinstallo 1.0.0
L'exe ha un nome nuovo, quindi solo per questa volta non si sostituisce da solo. Scarica `GGone-portable.exe` ed elimina l'exe vecchio. Per tenere le impostazioni, metti l'exe nuovo nella stessa cartella e rinomina `DisinstalloData` in `GGoneData`. Da qui in poi si aggiorna da solo.

## Installazione
Scarica `GGone-portable.exe`, mettilo in una cartella tua e avvialo. Le impostazioni restano in `GGoneData/` accanto all'exe.
L'exe non è firmato: Windows SmartScreen può mostrare un avviso. Per controllare il file, confronta la sua impronta con quella in `GGone-portable.exe.sha256`:

```powershell
Get-FileHash .\GGone-portable.exe
```

## Limiti noti
- Solo Windows.
- Fuori da Steam le ore si conoscono solo se usi DeckForge.
- Epic, Ubisoft, EA, Rockstar e Battle.net non sono ancora stati provati su un'installazione vera.
