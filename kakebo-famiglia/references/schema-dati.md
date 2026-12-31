# Schema dei file

Tutti i file sono CSV in UTF-8, separati da virgola, con il punto come separatore decimale e le date nel formato AAAA-MM-GG.

## movimenti.csv: una riga per movimento

| Colonna | Contenuto |
|---|---|
| id | Numero progressivo, unico |
| fonte | Conto o carta di provenienza, con gli stessi nomi che usa la scheda File: «Conto corrente», «Carta di credito», «Carta prepagata», «Satispay». Con due carte uguali aggiungi un nome, per esempio «Carta prepagata 2». Il conto principale si chiama sempre «Conto corrente»: decide quali mesi sono completi. Una stima ha la sua fonte, per esempio «Carta prepagata (stima)», e `nota` = `Stima` |
| data | Data del movimento |
| mese | AAAA-MM, uguale ai primi 7 caratteri di `data` |
| importo | Negativo per le uscite, positivo per le entrate |
| tipo | `Uscita`, `Entrata`, `Giroconto`, `Uscita non dettagliata` (contanti), `Rimborso (storno)` (un rimborso che riduce una spesa), `Escluso (rimborsato)` (spesa e rimborso che si annullano fuori dal conto) |
| kakebo | Per `Uscita` e `Rimborso (storno)`: `Sopravvivenza`, `Cultura e tempo libero`, `Extra e imprevisti`, `Piaceri e svago`. Vuoto per gli altri tipi |
| sottocategoria | Una di `tassonomia.md`. Per i giroconti verso una carta: `Giroconto verso <fonte della carta>`. Per il risparmio investito: `Risparmio / PAC` |
| bambini | `sì` se la spesa o l'entrata riguarda i figli, altrimenti `no` |
| verificare | `sì` finché la famiglia non ha confermato la classificazione |
| esercente | Nome breve e leggibile del negozio o del servizio, senza codici |
| descrizione | Descrizione della banca, ripulita da nomi di persone, codici fiscali, IBAN, telefoni e causali personali |
| nota | Spiegazione breve: «Stima», «Confermato dalla famiglia», «Festa di compleanno»… |
| mutuo_interessi | Solo per le rate del mutuo: la quota interessi, se l'estratto conto la riporta |

Regole che i calcoli della pagina danno per scontate:

- **Niente doppi conteggi.** Il pagamento del saldo di una carta, la ricarica di una prepagata o di un'app sono `Giroconto`. Al loro posto ci sono gli acquisti della carta, con la loro fonte.
- **Il PAC è risparmio.** I versamenti sono `Giroconto` con sottocategoria `Risparmio / PAC`. Non sono spese e restano dentro «entrate meno uscite».
- **Il welfare compare due volte.** Un acquisto pagato con buoni pasto o welfare aziendale è un'`Uscita` per l'importo intero, e ha accanto un'`Entrata` con sottocategoria che inizia per `Welfare` per la parte pagata con i buoni.
- **Gli ordini rimborsati.** Se il rimborso è arrivato sul conto, l'ordine e il rimborso diventano entrambi `Escluso (rimborsato)`. Se il rimborso è arrivato in contanti o come credito, l'ordine resta `Escluso (rimborsato)` con `nota` che lo dice.
- **I mesi senza dettaglio.** Se una carta non ha il dettaglio di alcuni mesi, le sue ricariche di quei mesi diventano `Giroconto`. La spesa si stima ripartendo l'importo come la spesa media della carta negli altri mesi, con `nota` = `Stima`.

## saldi.csv

`voce,data,saldo` con due righe, `Saldo iniziale` e `Saldo finale` del conto principale. È il conto indicato in `profilo.csv` come `conto_principale`.

## voci.csv: le voci del budget

| Colonna | Contenuto |
|---|---|
| ordine | Ordine di visualizzazione |
| gruppo | `Bisogni`, `Desideri` o `Contanti` |
| voce | Nome mostrato nella pagina |
| sottocategorie | Le sottocategorie che la voce raccoglie, separate da `\|`. Quelle non assegnate a nessuna voce finiscono da sole in «Altre voci» |
| natura | `fissa` (contratti), `debito` (rate), `annuale` (spese non mensili da accantonare), `variabile` |
| calcolo | `mutuo` (la rata si calcola dal profilo), `abbonamenti` (somma di abbonamenti.csv) o vuoto |
| previsto | Valore mensile già noto per il futuro, per esempio un'assicurazione rinnovata o un prestito finito. Vuoto vuol dire «media del periodo» |
| budget | Tetto mensile proposto |
| taglio_piano | Riduzione proposta nel piano, da 0 a 1. Vuoto se la voce non è una leva |
| azione | La mossa in poche parole, senza cifre: «Pranzo da casa più spesso». Si legge accanto all'interruttore |

Chi è in affitto lascia vuoto `calcolo` nella voce della casa e scrive il canone in `previsto`.

## abbonamenti.csv

`nome,prezzo,frequenza,stato,note`, con `frequenza` = `mensile` o `annuale` e `stato` = `attivo` o `chiuso`.

## profilo.csv: `chiave,valore,descrizione`

| Chiave | Significato |
|---|---|
| conto_principale | Fonte del conto dei saldi |
| mutuo_debito, mutuo_tasso, mutuo_tipo | Debito residuo, tasso della prossima rata in %, `variabile` o `fisso` |
| mutuo_rata | Rata di oggi, se la sai. Vuota: la pagina la calcola |
| mutuo_tasso_cap, mutuo_rata_cap | Tasso massimo in % e rata massima, se il variabile ha un tetto. La rata massima vuota si calcola |
| offerta_tasso, offerta_anni | Tasso fisso e durata offerti per la surroga |
| mutuo_riferimento, mutuo_scadenza | Mese della prossima rata e dell'ultima (AAAA-MM) |
| inizio_simulazione | Primo mese delle proiezioni |
| mese_dati_completi | Primo mese in cui tutte le carte hanno il dettaglio (per i confronti tra periodi) |
| pac_mensile, pac_valore, rendimento_pac | Versamento mensile, valore attuale, rendimento annuo ipotizzato in % |
| obiettivo_bisogni, obiettivo_desideri, obiettivo_risparmio | Quote obiettivo in % |
| piano_aggiornato | Data dell'ultima revisione del piano |
| fondo_emergenza_mesi | Mesi di bisogni da tenere liquidi |
| soglia_rata_reddito | Soglia delle rate sulle entrate nette, in % (di solito 33). Serve a Claude, la pagina non la mostra |

Senza `mutuo_debito`, `mutuo_riferimento` e `mutuo_scadenza` la scheda Mutuo resta vuota e spiega cosa serve.

## eventi.csv: i momenti dell'anno che spostano il bilancio

`ordine,nome,dal,al,sottocategorie,perche`: le sottocategorie sono separate da `|` e senza virgole. `perche` è la spiegazione, una frase breve scritta dopo aver guardato i movimenti e chiesto alla famiglia. Non scriverci importi: la pagina calcola da sola quanto si è speso in più, e «Nascondi importi» non coprirebbe una cifra scritta nel testo.

## data/famiglia/importi: i file aggiunti dalla pagina

Li scrive la scheda File, uno o più documenti per file (al massimo 400 righe ciascuno): `nome`, `fonte`, `n`, `dal`, `al`, `creato` e `righe`, un testo JSON con le colonne di movimenti.csv. La pagina li somma a movimenti.csv da sola e scarta i doppioni: stesso importo e fonte, entro 4 giorni.
