# <img src="assets/logo.svg" width="40" align="top" alt=""> GGone

[English](README.md) · **Italiano**

Quale gioco tolgo per liberare spazio? GGone confronta quanto pesa ogni gioco con quanto tempo è passato dall'ultima volta che ci hai giocato, e te lo dice.

[**Scarica l'ultima versione**](https://github.com/GuZe96/GGone/releases/latest) · Windows, un solo exe, niente da installare · in italiano, inglese, francese, spagnolo, tedesco e portoghese

![L'elenco dei giochi con una proposta per 150 GB](docs/it/main.png)

Se ti è utile, puoi offrirmi un caffè:

[![Offrimi un caffè](https://img.shields.io/badge/Offrimi%20un%20caff%C3%A8-Ko--fi-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/guze96)

## Cosa fa

- **Un solo elenco per tutti i giochi**, con in cima quelli grandi che non tocchi da tempo: negozio, disco, peso, ore giocate, ultima volta.
- **Scrivi quanto spazio ti serve** e propone quali giochi bastano. Quelli usati negli ultimi 30 giorni non li propone mai.
- **Spunta tu i giochi** e vedi quanto guadagna ogni disco.
- **Tieni** un gioco e non viene più proposto.
- **Disinstalla** apre il disinstallatore ufficiale del negozio. Prima ti dice quello che sa sui salvataggi.
- **File residui**: quando il gioco non c'è più, mostra cosa è rimasto sul disco. Spunti cosa togliere, e finisce nel Cestino.
- **Si aggiorna da solo** da questa pagina, dopo aver controllato l'impronta SHA-256. Nelle Impostazioni puoi disattivarlo, o controllare tu se c'è una nuova versione.

![La finestra che avvisa sui salvataggi prima di disinstallare](docs/it/uninstall.png)

![I residui di un gioco rimosso, con spuntati quelli da togliere](docs/it/leftovers.png)

I giochi nelle immagini sono inventati.

## Cosa non fa mai

- **Non cancella mai un gioco.** Lo fa il disinstallatore del negozio, quando lo avvii tu.
- **Non toglie mai i residui da solo.** Li spunti tu e premi il pulsante, e vanno nel Cestino: puoi recuperarli. Se Windows non può metterci qualcosa, resta dov'è. Gli unici file che elimina davvero sono le copie vecchie del proprio exe, dopo un aggiornamento.
- **Non manda i tuoi dati da nessuna parte.** Nessun account, nessuna statistica. L'unico collegamento è a GitHub, per cercare una nuova versione.
- **Non tira a indovinare.** Se le ore non si conoscono scrive «ore sconosciute», non «mai giocato». Lo stesso vale per i salvataggi.

## Da dove arrivano i dati

| Negozio | Giochi e peso | Ore | Come disinstalla |
| --- | --- | --- | --- |
| Steam | sì, tutte le librerie | sì, per ogni account sul PC | Steam |
| GOG, Riot, EA, Rockstar, Battle.net | sì | da DeckForge | il disinstallatore registrato in Windows |
| Ubisoft | sì | da DeckForge | Ubisoft Connect |
| Epic Games | sì | da DeckForge | apre la libreria: il gioco lo togli da lì |
| Xbox | sì | da DeckForge | apre l'elenco delle app di Windows |
| Cartelle scelte da te | ogni sottocartella è un gioco | da DeckForge | il disinstallatore di Windows se c'è, altrimenti apre solo la cartella |

- Fuori da Steam le ore arrivano da [DeckForge](https://github.com/GuZe96/DeckForge/blob/main/README.it.md), se lo usi: misura quanto ogni gioco resta in primo piano.
- Fuori da Steam l'ultima volta può venire dall'ultimo avvio che Windows ricorda. È segnata «almeno», perché potresti aver giocato dopo, dal launcher.
- Mod e file del Workshop vengono pesati, ma non promessi come spazio liberato: Steam potrebbe lasciarli sul disco.

Steam, GOG, Riot e Xbox sono stati controllati su giochi veri. Epic, Ubisoft, EA, Rockstar e Battle.net seguono il formato conosciuto dei loro dati, ma non sono ancora stati provati su un'installazione vera: se manca qualcosa, [apri una segnalazione](https://github.com/GuZe96/GGone/issues).

## File residui

Li cerca quando disinstalli da GGone, appena il disinstallatore ha finito.

| Cosa | Già spuntato |
| --- | --- |
| Resti della cartella del gioco | sì, a meno che contengano salvataggi o ci sia ancora quasi tutto il gioco |
| Mod del Workshop e cache di Steam per il gioco | sì |
| Collegamenti al gioco rimosso | sì |
| Impostazioni e salvataggi: cartelle scritte dal gioco, o con il suo nome esatto | mai |

- Le cartelle usate da un altro gioco installato non compaiono. Se lo stesso gioco è installato anche da un altro negozio, non compaiono nemmeno le sue impostazioni.
- Il registro di Windows non viene toccato, e nemmeno la cartella di Steam Cloud.
- Lo spazio si libera quando svuoti il Cestino.

## Installazione

1. Scarica `GGone-portable.exe` dall'[ultima release](https://github.com/GuZe96/GGone/releases/latest) e mettilo in una cartella tua.
2. Avvialo. Le impostazioni vengono salvate in `GGoneData/`, accanto all'exe.

L'exe non è firmato, quindi Windows SmartScreen può mostrare un avviso. Per controllare il file, confronta la sua impronta con quella in `GGone-portable.exe.sha256`:

```powershell
Get-FileHash .\GGone-portable.exe
```

## Sviluppo

Serve Node.js su Windows. Si comincia con `npm install`.

| Comando | Cosa fa |
| --- | --- |
| `npm start` | avvia l'app |
| `npm test` | esegue i test |
| `npm run dist` | crea `dist/GGone-portable.exe` |
| `npx electron tools/icon.js` | ridisegna `assets/icon.ico` dal file SVG |

- I testi dell'interfaccia sono scritti in inglese dentro `tr('…')`; le traduzioni sono in `renderer/it.js`, `fr.js`, `es.js`, `de.js` e `pt.js`. Se manca un testo, un test fallisce.
- Un altro test fallisce se un file diverso dall'aggiornamento contiene codice che cancella file, o se qualcosa arriva al Cestino da più di un punto.
- Nuova versione: aggiorna `version` in `package.json` e `RELEASE_NOTES.md` (inglese e italiano), poi pubblica un tag `v` + versione. GitHub Actions prova, compila e pubblica l'exe con il suo SHA-256, e le app in uso si aggiornano da sole.

I nomi dei negozi appartengono ai rispettivi proprietari. GGone non è affiliato a nessuno di loro.

## Licenza

ISC, vedi [LICENSE](LICENSE).
