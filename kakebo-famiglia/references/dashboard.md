# Creare la pagina della famiglia

La pagina è un artefatto di tipo **Data** (dashboard). Il contenuto vive nel database dell'artefatto: dataset che puntano ai CSV caricati, e file di testo per la pagina.

## Passi

1. Crea l'artefatto dal tipo Data con il titolo «Kakebo di famiglia» (o quello che sceglie la famiglia). Leggi le istruzioni che il tipo restituisce: valgono più di questo file dove dicono altro.
2. Carica come asset i CSV:
   - movimenti.csv
   - saldi.csv
   - eventi.csv
   - voci.csv
   - abbonamenti.csv
   - profilo.csv

   Ogni caricamento restituisce un url `/_blob/<id>`.
3. Scrivi i documenti, uno alla volta o pochi per chiamata (ogni chiamata resta sotto i 64 KB):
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
     {"title": "I vostri scenari", "description": "Gli scenari salvati nel simulatore: ognuno vede e modifica solo i propri.",
      "source": {"kind": "store", "path": "data/users/me/kakebo/scenari"}}
     ```
   - `files/kk-model.js`, `files/kk-draw.js` e `files/kk-sim.js`: `{"text": <contenuto del file in assets/pagina>}`
   - `files/index.html` per ultimo: `{"text": <assets/pagina/index.html personalizzato>}`
4. Personalizza index.html:
   - riscrivi i punti segnati con `<!-- PERSONALIZZA -->` guardando i dati della famiglia, poi togli i commenti;
   - aggiungi le opzioni del filtro per fonte;
   - scrivi in «Come ho classificato i movimenti» le fonti, il periodo e le risposte della famiglia.

   Non cambiare `data-draw`, `data-source`, `data-field` e gli `id`: i file .js li cercano.
5. Leggi `data/users/<id della persona>/check` (l'id lo dà db_whoami) finché arriva a `passed` o `failed`. Se è `failed`, correggi quello che segnala. Se non compare, nessuno ha la pagina aperta: dillo e chiedi di aprirla.

## Cosa fa la pagina

- **Testata**: numeri chiave e la casella «Nascondi gli importi», che toglie gli euro e lascia le percentuali, come nelle app delle banche.
- **Simulatore**: scenari salvati per persona. Si modificano entrate, obiettivo, periodo delle medie, mutuo (debito, tasso, durata), abbonamenti (attiva, disattiva, cambia prezzo, aggiungi) e ogni voce di spesa, con pulsanti rapidi (−10%, budget, come oggi). La pagina mostra:
  - risparmio al mese e all'anno, con la differenza da oggi in euro e in punti;
  - la distanza dall'obiettivo e la quota percorsa;
  - il Kakebo del mese, con il budget settimanale;
  - il fondo di emergenza, con i mesi per arrivarci;
  - le rate sul reddito;
  - le leve ordinate per effetto;
  - la proiezione a 5 anni del conto e del PAC;
  - il mutuo in cinque varianti;
  - il confronto tra scenari.
- **50/30/20, piano e budget**: dai file voci.csv e profilo.csv.
- **Categorie e sottocategorie** con le percentuali, esercenti, bambini, periodi dell'anno, andamento mensile con mappa di calore, spese aumentate, voci da chiarire, riconciliazione del conto e tutti i movimenti filtrabili.

## Dettagli di layout da non perdere

- Le barre divise 50/30/20 (`.kk-split`) mostrano un riquadro al passaggio del mouse, al tocco o al focus: voce, percentuale ed euro al mese. Lo fa `K.tipSu(el)` in kk-draw.js leggendo `data-tip` su ogni segmento. Una nuova barra divisa deve impostare `data-tip` e chiamare `K.tipSu`.
- Nelle griglie a due colonne (`.kk-two`) i figli hanno `min-width:0`, altrimenti un testo lungo spinge la colonna sopra quella accanto. Le righe di «Cosa sposta il risparmio» (`#sim-leve`) vanno a capo invece di uscire dalla scheda.
- Nel grafico «I prossimi 5 anni» l'asse x lascia 18 px ai lati e, sotto i 420 px di larghezza, mostra un anno sì e uno no, così le etichette non si sovrappongono.
- Dopo ogni modifica leggi il check: `labels_overlap` o testo tagliato vanno corretti prima di dire che è fatto.

## Aggiornare con nuovi dati

- Rilancia importa.py e classifica.py con le stesse regole_famiglia.csv, poi valida.py.
- Carica il nuovo movimenti.csv e aggiorna `datasets/movimenti` (`source.url`, `updated.at`).
- Cancella l'asset vecchio.
- Gli scenari salvati restano.
