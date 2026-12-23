'use strict';
// Italian texts: English (as written in the code) → Italian. A test checks that none is missing.
const IT = {
  // Top
  'I need': 'Mi servono', 'GB on': 'GB su', 'all disks': 'tutti i dischi', 'Suggest what to remove': 'Proponi cosa togliere', 'Refresh': 'Aggiorna', 'Reading…': 'Leggo…', 'Settings': 'Impostazioni',
  '{0} free of {1}': '{0} liberi su {1}', '{0} after removing': '{0} dopo la rimozione', 'Games: {0}': 'Giochi: {0}', 'Games: {0}. Selected: {1}.': 'Giochi: {0}. Selezionati: {1}.',
  '{0} still missing: what is left was played in the last {1} days or is marked to keep.': 'Mancano ancora {0}: quello che resta è stato usato negli ultimi {1} giorni o è da tenere.',
  '1 game is enough: {0}.': 'Basta 1 gioco: {0}.', '{0} games are enough: {1}.': 'Bastano {0} giochi: {1}.',
  // List
  'Game': 'Gioco', 'Disk': 'Disco', 'Size': 'Peso', 'Hours played': 'Ore giocate', 'Last time': 'Ultima volta', 'No store': 'Senza negozio',
  'hours unknown': 'ore sconosciute', 'date unknown': 'data sconosciuta', 'DeckForge, since {0}': 'DeckForge, dal {0}', 'at least': 'almeno', 'at least {0}': 'almeno {0}',
  'Last start seen by Windows. You may have played later, from the launcher.': 'Ultimo avvio visto da Windows. Potresti averci giocato anche dopo, dal launcher.', 'Seen by DeckForge.': 'Visto da DeckForge.',
  '{0} mods or Workshop': '{0} di mod o Workshop', 'Files that Steam does not list as its own: they may stay on the disk.': 'File che Steam non dichiara come suoi: potrebbero restare sul disco.',
  'Select {0}': 'Seleziona {0}', 'Keep': 'Tieni', 'Kept': 'Da tenere', 'Never suggest this game': 'Non proporre mai questo gioco', 'Uninstall…': 'Disinstalla…', 'Open folder…': 'Apri cartella…',
  '1 game': '1 gioco', '{0} games': '{0} giochi', 'big ones not played for a long time first': 'prima quelli grandi che non tocchi da tempo', 'Back to the suggested order': 'Torna all\'ordine consigliato',
  'No games found. You can add the folders where you keep them.': 'Nessun gioco trovato. Puoi aggiungere le cartelle dove li tieni.',
  // Bottom
  'Tick the games to remove, or write how much space you need.': 'Spunta i giochi da togliere, o scrivi quanto spazio ti serve.', '1 game, {0} freed': '1 gioco, {0} liberati', '{0} games, {1} freed': '{0} giochi, {1} liberati',
  'another {0} of mods or Workshop may stay': 'altri {0} di mod o Workshop potrebbero restare', 'Clear selection': 'Deseleziona tutto',
  // Uninstall
  'Uninstall': 'Disinstalla', 'Uninstall one at a time': 'Disinstalla uno alla volta', 'Open folder': 'Apri cartella', 'Open again': 'Riapri', 'Removed': 'Rimosso', 'Close': 'Chiudi',
  'Saves synchronized with Steam Cloud.': 'Salvataggi sincronizzati con Steam Cloud.',
  'Careful: some saves are not on Steam Cloud yet. Start Steam and wait for it to synchronize.': 'Attenzione: alcuni salvataggi non sono ancora su Steam Cloud. Avvia Steam e aspetta che li sincronizzi.',
  'Careful: there seem to be saves inside the game folder. They could be lost.': 'Attenzione: sembra che ci siano salvataggi nella cartella del gioco. Potrebbero andare persi.',
  'I do not know where the saves are: check before you remove it.': 'Non so dove siano i salvataggi: controlla prima di toglierlo.',
  '{0} opens and asks you to confirm.': 'Si apre {0}, che ti chiede conferma.', 'The official uninstaller of the game opens. Some start without asking again.': 'Si apre il disinstallatore ufficiale del gioco. Alcuni partono senza chiedere altro.',
  'The Epic library opens: find the game, then the three dots, then Uninstall.': 'Si apre la libreria di Epic: trova il gioco, poi i tre puntini, poi Disinstalla.',
  'The list of Windows apps opens: look for “{0}”, then Uninstall.': 'Si apre l\'elenco delle app di Windows: cerca «{0}», poi Disinstalla.',
  'This game has no uninstaller. Only its folder opens: what to delete is up to you.': 'Questo gioco non ha un disinstallatore. Si apre solo la sua cartella: cosa cancellare lo decidi tu.',
  'The uninstaller did not start: {0}': 'Il disinstallatore non è partito: {0}', 'This game is no longer in the list: refresh it.': 'Questo gioco non è più nell\'elenco: aggiornalo.',
  // Leftovers
  'Leftovers': 'File residui', 'removed': 'rimosso', 'Looking for what it left behind…': 'Cerco cosa ha lasciato…', 'It left nothing behind.': 'Non ha lasciato niente.',
  'It left this behind. Tick what you want to remove; what may hold saves is never ticked for you.': 'Ha lasciato questo. Spunta cosa vuoi togliere: quello che può contenere salvataggi non è mai già spuntato.',
  'What is left of the game folder': 'Resti della cartella del gioco', 'What is left of the game folder, with saves inside': 'Resti della cartella del gioco, con dentro dei salvataggi',
  'Workshop mods': 'Mod del Workshop', 'Steam cache of the game': 'Cache di Steam per il gioco', 'Shortcut that opens nothing': 'Collegamento che non apre più niente',
  'Settings, and maybe saves': 'Impostazioni, e forse salvataggi', 'Folder with the same name: settings, and maybe saves': 'Cartella con lo stesso nome: impostazioni, e forse salvataggi',
  'Show': 'Mostra', 'Show {0}': 'Mostra {0}', 'Move to the Recycle Bin ({0})': 'Sposta nel Cestino ({0})', 'Open the Recycle Bin': 'Apri il Cestino',
  'Moved to the Recycle Bin: {0}. The space is free when you empty it.': 'Spostati nel Cestino: {0}. Lo spazio si libera quando lo svuoti.', 'Not moved, still in place: {0}': 'Non spostati, sono ancora al loro posto: {0}',
  'The game is installed again: nothing was touched.': 'Il gioco è di nuovo installato: non ho toccato niente.',
  // Settings
  'Language': 'Lingua', 'Same as Windows': 'Quella di Windows', 'Folders with games': 'Cartelle con giochi', 'For games without a store. Each subfolder counts as a game.': 'Per i giochi senza negozio. Ogni sottocartella conta come un gioco.',
  'Remove from the list': 'Togli dall\'elenco', 'Add folder…': 'Aggiungi cartella…', 'Folder with games': 'Cartella con giochi', 'DeckForge history': 'Cronologia di DeckForge',
  'Adds the hours the stores do not know. It is only read.': 'Aggiunge le ore che i negozi non sanno. Viene solo letta.', 'Not found': 'Non trovata', 'Find it by itself': 'Trovala da solo', 'Choose…': 'Scegli…',
  'New versions': 'Nuove versioni', 'Update by itself': 'Aggiorna da solo', 'Looks on GitHub, downloads and checks the new version, uses it from the next start. Off = connects only when you press the button.': 'Cerca su GitHub, scarica e controlla la nuova versione, la usa dal prossimo avvio. Spento = si collega solo quando premi il pulsante.',
  'Version {0} is ready: it starts the next time you open GGone.': 'La versione {0} è pronta: parte al prossimo avvio di GGone.', 'Version {0} is available, but it could not be installed: {1}': 'C\'è la versione {0}, ma non riesco a installarla: {1}',
  'Version {0} is available.': 'C\'è la versione {0}.', 'Restart now': 'Riavvia ora', 'Open the page': 'Apri la pagina', 'the downloaded file is damaged': 'il file scaricato è danneggiato', 'Buy me a coffee': 'Offrimi un caffè',
  'Check for updates': 'Controlla aggiornamenti', 'Checking…': 'Controllo…', 'You have the latest version.': 'Hai già la versione più recente.',
  'GitHub does not answer. Check the connection and try again later.': 'GitHub non risponde. Controlla la connessione e riprova più tardi.',
  // Reading
  'Looking for the installed games…': 'Cerco i giochi installati…', 'Measuring {0} of {1}: {2}': 'Peso {0} di {1}: {2}', 'The games could not be read: {0}': 'Non riesco a leggere i giochi: {0}', 'Try again': 'Riprova',
};
if (typeof module !== 'undefined') module.exports = IT;
