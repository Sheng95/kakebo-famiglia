# Kakebo di famiglia

Mostra dove vanno i soldi di casa, partendo dagli estratti conto. Si usa in due modi:

| | Pagina da telefono | Skill per Claude |
| --- | --- | --- |
| Cosa fa | Legge gli estratti conto, toglie i dati personali, divide le spese e propone un piano | Le stesse cose, più le domande sulle spese dubbie, i prezzi di mercato e un piano su misura |
| Cosa serve | Un browser | Un account Claude |
| Dove stanno i dati | Solo nel browser del telefono | Nella vostra pagina privata di Claude |

Il metodo è il **Kakebo** (Sopravvivenza, Optional, Cultura, Extra, con le spese dei bambini a parte) insieme alla regola **50/30/20**.

## Usare la pagina da telefono

Tutta la pagina sta in un file: [`kakebo.html`](kakebo.html). Funziona anche senza rete.

- **Android**: scaricate il file e apritelo con Chrome. Se la pagina avvisa che il browser non conserva i dati, scaricate la copia di sicurezza prima di chiudere, oppure usate l'indirizzo web come su iPhone.
- **iPhone**: l'anteprima di File, Mail e WhatsApp non fa funzionare la pagina. Serve un indirizzo web: chi gestisce il repository può attivarlo con GitHub Pages (Settings → Pages → ramo `main`, cartella `/docs`). Poi da Safari: Condividi → Aggiungi alla schermata Home. Serve iOS 16.4 o successivo.
- **Computer**: doppio clic sul file.

Per provarla senza i vostri dati toccate «Prova con dati inventati».

La pagina non può inviare niente: una regola nel file (`connect-src 'none'`) blocca ogni collegamento verso l'esterno. I dati stanno solo in quel browser, quindi scaricate ogni tanto la copia di sicurezza dalla scheda File.

## Installare la skill in Claude

1. Scaricate `kakebo-famiglia.skill` dall'ultima [release](https://github.com/Sheng95/kakebo-famiglia/releases), oppure create lo zip della cartella `kakebo-famiglia/`.
2. Da computer (sito o app desktop): Plugins → Add → Upload plugin, e scegliete il file. Poi la skill funziona anche nelle chat da telefono.
3. Scrivete, per esempio: «Fammi un'analisi Kakebo delle nostre spese degli ultimi 12 mesi».

La guida per la famiglia è in [`kakebo-famiglia/GUIDA.md`](kakebo-famiglia/GUIDA.md).

## Cosa c'è nel repository

| Percorso | Contenuto |
| --- | --- |
| `kakebo.html` | La pagina da telefono, pronta. La crea `app/costruisci.py` |
| `docs/` | La stessa pagina come sito, per GitHub Pages. La crea `app/costruisci.py` |
| `app/` | Quello che serve solo alla versione da telefono: archivio locale, primi passi, dati inventati |
| `kakebo-famiglia/SKILL.md` | Istruzioni per Claude, passo per passo |
| `kakebo-famiglia/references/` | Schema dei dati, tassonomia, metodo, pagina |
| `kakebo-famiglia/scripts/` | `importa.py`, `classifica.py`, `valida.py` |
| `kakebo-famiglia/assets/pagina/` | La pagina: `index.html` e otto file `kk-*.js`, usati da tutte e due le versioni |
| `kakebo-famiglia/assets/librerie/` | Lettori PDF ed Excel, grafici e caratteri, con le loro licenze |
| `kakebo-famiglia/assets/modelli/` | I CSV da compilare: voci, profilo, abbonamenti, eventi, saldi, regole |

## Contribuire

Vedi [CONTRIBUTING.md](CONTRIBUTING.md). Regola numero uno: **mai dati reali** nel repository, né negli esempi né nelle issue.

## Licenza

Il codice è [MIT](LICENSE). pdf.js e SheetJS sono Apache 2.0, D3 è ISC, il carattere Zen Maru Gothic è OFL 1.1: i testi sono in `kakebo-famiglia/assets/librerie/licenze/`.

La pagina dà informazioni, non consulenza finanziaria. Prima di firmare una surroga controllate i conti con la banca.
