# GGone 1.2.0

*Testo in italiano più in basso.*

## What changes
- **Leftovers.** When a game is gone, GGone shows what it left on the disk: rest of its folder, mods, Steam cache, dead shortcuts, settings and saves. You tick what to remove and it goes to the Recycle Bin. What may hold saves is never ticked for you.
- **New icon and new look.** Lime and ink, with a "life bar" that shows at a glance how long ago you played each game.

## Install
Download `GGone-portable.exe`, put it in a folder of your own and start it. Settings stay in `GGoneData/` next to the exe.
The exe is not signed: Windows SmartScreen may show a warning. To check the file, compare its fingerprint with the one in `GGone-portable.exe.sha256`:

```powershell
Get-FileHash .\GGone-portable.exe
```

## Known limits
- Windows only.
- Leftovers are looked for only after uninstalling from GGone. The Windows registry is not touched.
- Outside Steam, hours are known only if you use DeckForge.
- Epic, Ubisoft, EA, Rockstar and Battle.net have not been tried on a real installation yet.

---

# GGone 1.2.0 (italiano)

## Cosa cambia
- **File residui.** Quando un gioco non c'è più, GGone mostra cosa ha lasciato sul disco: resti della cartella, mod, cache di Steam, collegamenti morti, impostazioni e salvataggi. Spunti cosa togliere e finisce nel Cestino. Quello che può contenere salvataggi non è mai già spuntato.
- **Nuova icona e nuovo aspetto.** Lime e inchiostro, con una «barra della vita» che mostra a colpo d'occhio da quanto non giochi a ogni gioco.

## Installazione
Scarica `GGone-portable.exe`, mettilo in una cartella tua e avvialo. Le impostazioni restano in `GGoneData/` accanto all'exe.
L'exe non è firmato: Windows SmartScreen può mostrare un avviso. Per controllare il file, confronta la sua impronta con quella in `GGone-portable.exe.sha256`:

```powershell
Get-FileHash .\GGone-portable.exe
```

## Limiti noti
- Solo Windows.
- I residui si cercano solo dopo aver disinstallato da GGone. Il registro di Windows non viene toccato.
- Fuori da Steam le ore si conoscono solo se usi DeckForge.
- Epic, Ubisoft, EA, Rockstar e Battle.net non sono ancora stati provati su un'installazione vera.
