---
name: kakebo-famiglia
description: Analisi Kakebo delle finanze di una famiglia dagli estratti conto e dalle carte, con piano 50/30/20 e una pagina con simulatore di scenari. Usala quando qualcuno fornisce movimenti bancari e chiede dove spende, quanto risparmia o come arrivare a un obiettivo.
---

# Kakebo di famiglia

Trasforma gli estratti conto e i movimenti delle carte di una famiglia in tre cose:

- un'analisi Kakebo senza doppi conteggi;
- un piano per avvicinarsi al 50/30/20, verificato sui prezzi di mercato;
- una pagina (artefatto Data) con cinque schede (Oggi, Spese, Piano, Mutuo, File) dove la famiglia guarda i conti, prova le sue ipotesi e aggiunge da sola gli estratti conto nuovi.

Leggi i file di `references/` quando arrivi al passo che li cita. `GUIDA.md` è la guida per la famiglia: dagliela, o riassumila, all'inizio.

## 1. Raccogliere i dati, puliti

Chiedi gli export di tutti i conti e le carte degli ultimi 12 mesi, nel formato più strutturato possibile:

- CBI XML o CSV per i conti;
- XML o CSV per le carte;
- xlsx per Satispay.

Spiega come togliere le informazioni sensibili prima di caricarli (nomi, codici fiscali, IBAN completi). Lo può fare la scheda File della pagina, che legge i file nel browser e dà una copia pulita: la versione da telefono è `kakebo.html` nel repository pubblico (https://github.com/Sheng95/kakebo-famiglia). Chiedi anche:

- il saldo iniziale e finale del conto principale;
- debito residuo, tasso, rata e scadenza del mutuo; il tasso massimo, se c'è un cap; l'offerta di surroga, se ne hanno una;
- il PAC o altri investimenti;
- gli abbonamenti;
- l'obiettivo che la famiglia vuole raggiungere.

Le carte prepagate e di credito spesso compaiono sul conto solo come ricarica o addebito unico: servono i loro movimenti, altrimenti quella spesa resta senza dettaglio.

## 2. Importare

Porta ogni file al formato grezzo comune con `scripts/importa.py`:

- `cbi` per gli estratti conto XML delle banche italiane;
- `satispay` per l'export xlsx di Satispay;
- `csv` e `xmlrows` per tutto il resto, indicando le colonne. Un file scaricato dalla scheda File ha già le colonne `data`, `importo`, `descrizione` e `fonte`.

Per un formato nuovo leggi le prime righe e scegli le colonne giuste. Controlla il segno delle spese: se nel file sono positive, usa `--segno -1`.

## 3. Classificare

Lancia `scripts/classifica.py` su tutti i file grezzi, con `--dal` e `--al` per il periodo comune.

Le regole di base riconoscono catene e servizi italiani comuni. Quelle specifiche della famiglia vanno in `regole_famiglia.csv` (modello in `assets/modelli/`):

- i giroconti verso le sue carte, con la sottocategoria `Giroconto verso <fonte>`;
- i due stipendi;
- il PAC;
- gli esercenti confermati.

Rispetta lo schema di `references/schema-dati.md` e i nomi di `references/tassonomia.md`. Poi sistema a mano, con pandas, i casi che le regole non coprono:

- **giroconti**: niente deve contare due volte;
- **welfare**: spesa più entrata;
- **ordini rimborsati**: diventano `Escluso (rimborsato)`;
- **stime per i mesi senza dettaglio**: con `nota` = `Stima`;
- **privacy delle descrizioni**.

## 4. Chiarire con la famiglia

Raggruppa le righe con `verificare` = `sì` per esercente, dalla più grande. Chiedi in giri brevi, con opzioni pronte da scegliere. Ogni risposta diventa una regola in `regole_famiglia.csv`, poi riclassifica.

Chiedi anche dei periodi in cui la spesa sale, per capire il perché (Natale, nascite, feste, estate).

Correggi le regole che sbagliano. Per esempio, il nome di un Comune che cattura tutti gli acquisti fatti in quella città.

## 5. Configurare e validare

Compila partendo da `assets/modelli/`:

- **voci.csv**: budget proposto, una mossa di poche parole in `azione` e valori già noti, come un'assicurazione rinnovata o un prestito finito;
- **abbonamenti.csv**: quelli attivi, con i prezzi aggiornati detti dalla famiglia;
- **profilo.csv**: mutuo, cap, offerta di surroga, obiettivi, PAC, fondo di emergenza;
- **saldi.csv**;
- **eventi.csv**.

Poi lancia `scripts/valida.py <cartella>`. Non pubblicare finché ci sono errori o dati personali segnalati. Il conto principale deve quadrare con la variazione del saldo: se non quadra, cerca il motivo, per esempio una ricarica persa o un periodo stimato.

## 6. Verificare il mercato e proporre il piano

Prima di proporre un taglio su mutuo, energia, telefonia, carburante, spesa o assicurazione, cerca online i prezzi di questo mese nella città della famiglia (`references/metodo.md`). Correggi i tagli che il mercato non permette.

Nel piano:

- separa le leve sui **bisogni**, che sono strutturali, da quelle sui **desideri**, che sono immediate;
- per ogni leva dai euro al mese e all'anno, punti sulle entrate e quota della distanza dall'obiettivo che percorre;
- di' con chiarezza quando un obiettivo non si raggiunge senza cambiare entrate o mutuo.

## 7. Pubblicare la pagina

Segui `references/dashboard.md`: artefatto Data, CSV, librerie e caratteri come asset, dataset, poi i file di `assets/pagina/` con gli indirizzi al posto dei segnaposto.

Alla famiglia spiega in poche righe:

- cosa trova in ogni scheda;
- che nel Piano accende le mosse e sposta i cursori, e che gli scenari si salvano per ciascuno;
- che «Nascondi importi» lascia solo le percentuali;
- che nella scheda File aggiunge un estratto conto nuovo: il browser toglie i dati personali e scarta i doppioni;
- che chi può aprire la pagina può leggere i movimenti ripuliti.

## 8. Aggiornare

La famiglia può aggiungere i file nuovi da sola, dalla scheda File. Se li dà a te, rifai i passi 2, 3 e 5 con le stesse regole e aggiorna il dataset dei movimenti. Prima leggi `data/famiglia/importi`: quello che hanno già aggiunto non va caricato due volte. Gli scenari salvati restano.

Chi non usa Claude può avere la stessa pagina in un solo file, `kakebo.html`, dal repository pubblico: i dati restano nel suo browser. Non metterci mai dentro i dati di una famiglia.

## Principi

- **Niente doppi conteggi.** Il PAC è risparmio. Il welfare è spesa più entrata.
- **Mai stimare quello che si può chiedere.** Debito del mutuo, rinnovi, rimborsi, bonifici a persone, canoni delle carte.
- **I costi nascosti contano.** Canoni di carte e conto, abbonamenti doppi o dimenticati: cercali nei movimenti e mostrali come voce.
- **Ogni correzione ai numeri va detta.** Se una regola sbagliata spostava soldi tra categorie, di' quanto cambia.
- **Poche parole nella pagina.** Un numero, una frase breve. Le spiegazioni lunghe stanno nella chat.
- **Le cifre mensili hanno accanto quelle annuali.** Le percentuali dicono rispetto a cosa sono.
- **La famiglia decide.** Gli obiettivi e i budget sono proposte: il Piano serve a provarne altri.
