# Creare la pagina della famiglia

La pagina è un artefatto di tipo **Data** (dashboard). Il contenuto vive nel database dell'artefatto: dataset che puntano ai CSV caricati e file di testo per la pagina.

## Passi

1. Crea l'artefatto dal tipo Data con il titolo «Kakebo di famiglia» (o quello che sceglie la famiglia). Leggi le istruzioni che il tipo restituisce: valgono più di questo file dove dicono altro.
2. Carica come asset, e segna l'url `/_blob/<id>` di ognuno:
   - i CSV: movimenti, saldi, eventi, voci, abbonamenti, profilo;
   - da `assets/librerie/`: `pdf-lettore.js`, `xls-lettore.js`, `zen-maru-500.woff2`, `zen-maru-700.woff2`, `zen-maru-900.woff2`. `d3-minimo.js` non serve: il tipo Data ha già D3.
3. Copia `assets/pagina/` nella cartella di lavoro e sostituisci i segnaposto con gli url:

   | Segnaposto | File | Asset |
   | --- | --- | --- |
   | `{{FONT_500}}`, `{{FONT_700}}`, `{{FONT_900}}` | index.html | i tre caratteri |
   | `{{LIB_PDF}}`, `{{LIB_XLS}}` | kk-file.js | i due lettori |

   Togli i commenti `<!--LOCALE:…-->`: servono solo alla versione da telefono. Controlla che non resti nessun `{{`.
4. Scrivi i documenti, pochi per chiamata (ogni chiamata resta sotto i 64 KB: `kk-leggi.js`, `kk-pulisci.js` e `index.html` vanno da soli):
   - `dash/meta`: `{"title": "Kakebo di famiglia", "lang": "it"}`
   - `dash/params`: `{"scenario": ""}`
   - per ogni CSV, `datasets/<id>` con id `movimenti`, `saldi`, `eventi`, `voci`, `abbonamenti` e `profilo`:
     ```json
     {"title": "…", "description": "…", "fixed": true,
      "source": {"kind": "file", "url": "/_blob/<id>", "name": "<nome>.csv", "format": "csv"},
      "updated": {"at": "<ora attuale ISO con fuso>", "by": "Claude"}}
     ```
   - `datasets/scenari`:
     ```json
     {"title": "I vostri scenari", "description": "Gli scenari del Piano: ognuno vede e modifica solo i propri.",
      "source": {"kind": "store", "path": "data/users/me/kakebo/scenari"}}
     ```
   - `datasets/importi`:
     ```json
     {"title": "File aggiunti dalla pagina", "description": "Movimenti ripuliti nel browser e aggiunti dalla famiglia.",
      "source": {"kind": "store", "path": "data/famiglia/importi"}}
     ```
   - `files/<nome>` per ognuno degli otto `kk-*.js`: `{"text": <contenuto>}`
   - `files/index.html` per ultimo.
5. Leggi `data/users/<id della persona>/check` (l'id lo dà db_whoami) finché arriva a `passed` o `failed`. Se è `failed`, correggi quello che segnala. Se non compare, nessuno ha la pagina aperta: dillo e chiedi di aprirla.

## I file

| File | Cosa fa |
| --- | --- |
| `kk-model.js` | Tutti i conti: medie, mesi completi, piano, scenari, mutuo, proiezione |
| `kk-base.js` | Formati, menu, tema, «Nascondi importi» |
| `kk-oggi.js`, `kk-spese.js`, `kk-piano.js` | Le prime tre schede. `kk-piano.js` disegna anche il Mutuo |
| `kk-leggi.js` | Legge CSV, Excel, ODS, PDF, XML bancario, OFX, QIF, MT940, JSON, HTML, ZIP e testo incollato |
| `kk-pulisci.js` | Toglie i dati personali e assegna le categorie, imparando dai movimenti già presenti |
| `kk-file.js` | La scheda File: controllo, copia pulita da scaricare, salvataggio |

## Regole da non rompere

- **Un solo scrittore**: gli script scrivono solo dentro gli elementi `data-draw`. Non cambiare `data-draw`, `data-source`, `data-field` e gli `id`.
- **Il file originale resta nel browser**: si salvano solo le righe ripulite, e solo dopo che la famiglia le ha viste.
- **Poche parole**: niente paragrafi nella pagina. Se serve una spiegazione, dalla in chat.
- Senza i dati del mutuo la scheda Mutuo spiega cosa serve; senza entrate la scheda Oggi lo dice. Non riempire i buchi con stime.
- Dopo ogni modifica guarda la pagina a larghezza telefono e con il tema scuro, poi leggi il check: `labels_overlap` o testo tagliato vanno corretti prima di dire che è fatto.

## Aggiornare con nuovi dati

- La famiglia aggiunge i file dalla scheda File: non devi fare niente.
- Se i file li dà a te: rilancia importa.py e classifica.py con le stesse regole_famiglia.csv, poi valida.py. Carica il nuovo movimenti.csv e aggiorna `datasets/movimenti` (`source.url`, `updated.at`).
- Se in `data/famiglia/importi` ci sono mesi che ora stanno in movimenti.csv, di' alla famiglia di toglierli dalla scheda File, altrimenti contano due volte.
- Gli scenari salvati restano. L'asset vecchio si può cancellare quando la nuova versione funziona.
