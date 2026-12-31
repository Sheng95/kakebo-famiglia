# Metodo e criteri

## Il Kakebo

Il metodo giapponese parte da quattro domande, da porsi a inizio e fine mese:

1. Quanto entra?
2. Quanto voglio mettere da parte?
3. Quanto spendo davvero?
4. Come posso migliorare?

Il budget del mese si ricava come **entrate − spese fisse − risparmio deciso prima**. Quello che resta è quanto si può spendere per spesa, svago e contanti: diviso per 4,33 dà il budget di ogni settimana. La pagina lo mostra nel Piano, in «Da spendere ogni settimana».

## 50/30/20 e varianti

- 50% bisogni, 30% desideri, 20% risparmio è il riferimento.
- Con un mutuo alto o figli piccoli, 55/30/15 o 60/25/15 sono tappe realistiche.
- Nel Piano la famiglia sceglie l'obiettivo e vede quanto manca in euro al mese.
- Quando parli di avvicinamento all'obiettivo, usa i **punti sulle entrate** (per esempio dal 2,8% al 3,4%) o la **quota della distanza percorsa** (per esempio il 5% di quello che manca). Di' sempre quale delle due usi.
- Accanto a ogni cifra mensile metti quella annuale.

## Spese non mensili da accantonare

Assicurazioni pagate a rate, tasse, vacanze, regali di Natale, manutenzione dell'auto, centri estivi: costo annuo ÷ 12 = quota da mettere da parte ogni mese. In voci.csv hanno natura `annuale`: restano fuori dal budget della settimana.

## Fondo di emergenza

Si consigliano da 3 a 6 mesi di spese essenziali (i bisogni):

- verso 3 mesi con due redditi stabili;
- verso 6 con mutuo e figli;
- da 6 a 12 mesi per gli autonomi.

Va tenuto liquido (conto o conto deposito svincolabile), non investito. Il Piano calcola in quanto tempo la famiglia ci arriva.

## Rate sul reddito

Le banche considerano sostenibile che mutuo più prestiti stiano entro il 30-35% delle entrate nette; la Banca d'Italia indica circa un terzo. La pagina non mostra questa quota: calcolala tu, confrontala con `soglia_rata_reddito` e dilla alla famiglia se è alta.

## Il mutuo

- Rata alla francese: `rata = D·i / (1 − (1+i)^−n)`, con `i` = tasso annuo / 1200 e `n` = mesi residui.
- Quota interessi del primo mese: `D·i`.
- Per le simulazioni servono tre dati dal piano di ammortamento: debito residuo, tasso della prossima rata e mese dell'ultima rata. Chiedili, non stimarli.
- **Variabile con il cap**: in alcuni contratti la quota capitale segue il piano calcolato al tasso massimo e cambia solo la quota interessi, ogni mese. Si riconosce dalle ultime rate: se la quota capitale non dipende dal tasso, compila `mutuo_tasso_cap` e, se la sai, `mutuo_rata_cap`. Non dire che la rata «salta» a una revisione senza averlo letto nel contratto.
- La surroga è gratuita per legge. Confronta sempre tre ipotesi: stessa scadenza, allungamento, e rialzi del variabile di +0,5 e +1 punto.
- Una surroga "realistica" usa il tasso di surroga del mese trovato online per profili simili (LTV, reddito, durata residua), non il migliore pubblicizzato. Mostra la rata con la stessa scadenza e quella con 30 anni, e di' quanto costa in interessi l'allungamento.
- **Vendere e ricomprare**: equity = prezzo di vendita − debito residuo − costi di vendita (agenzia ~3% + IVA). Il nuovo mutuo = prezzo d'acquisto + costi d'acquisto (imposte, notaio, agenzia, perizia) − equity. Controlla l'LTV (80% è la soglia normale, oltre serve garanzia Consap o costa di più) e la rata sulle entrate. Ricorda la decadenza dalle agevolazioni prima casa se si vende entro 5 anni senza ricomprare entro un anno, e il credito d'imposta per il riacquisto.
- Gli interessi del mutuo prima casa sono detraibili al 19% fino a 4.000 € l'anno. Prima di proporla come leva, chiedi se la famiglia la recupera già con il 730.

## Verifiche di mercato prima di proporre un taglio

I prezzi cambiano: cercali online ogni volta, per la città della famiglia, e cita le fonti.

- **Mutui**: tassi fissi e variabili di surroga del mese, Euribor e IRS, previsioni sulla BCE.
- **Luce e gas**: PUN e PSV del mese, migliori offerte a prezzo fisso e indicizzato (Portale Offerte di ARERA). Chiedi una bolletta per i consumi annui.
- **Telefonia e internet**: prezzi attuali dell'operatore della famiglia e dei concorrenti. Se la famiglia paga già poco, il taglio è piccolo: dillo.
- **Carburante**: prezzo medio self della regione e pompe bianche (Osservaprezzi del Mimit).
- **Spesa**: indagini Altroconsumo sui supermercati della città.
- **Assicurazione auto**: chiedi la data di rinnovo e il premio.
- **Carte e conti**: cerca nei movimenti i canoni delle carte (Amex, carte oro, carte di credito con quota mensile) e del conto. Finiscono in Spese bancarie e sono facili da dimenticare. Spesso la banca concede un canone più basso se lo chiedi: quando cambia, metti in voci.csv il nuovo costo mensile (un canone annuo diviso per 12).

Un taglio che il mercato non permette va corretto. Per esempio, una famiglia che paga già 22 € di fibra non può risparmiarne il 30%.

## Domande alla famiglia

- Raggruppa i movimenti da chiarire per esercente, dal più grande, e chiedi in giri da 4 domande al massimo, con opzioni pronte.
- Chiedi sempre degli acquisti rimborsati, dei bonifici a persone, dei pagamenti ricorrenti sconosciuti e di chi paga cosa.
- Le risposte diventano righe di regole_famiglia.csv, così la classificazione si può rifare uguale.

## Quando e perché

- Cerca nei movimenti i periodi con spesa molto sopra la media: Natale, nascite, comunioni, estate, matrimoni, rientro a scuola. Chiedi conferma alla famiglia del perché.
- Scrivili in eventi.csv.
- Una spesa che sembra un pasto ma è una festa, o un regalo, cambia la lettura: chiedi.

## Privacy

- Prima di pubblicare togli dalle descrizioni nomi di persone, codici fiscali, IBAN, telefoni, email e causali personali.
- Gli stipendi diventano «Stipendio titolare» e «Stipendio partner».
- Lancia valida.py: segnala codici fiscali, IBAN, email e cellulari rimasti.
- Chiunque possa aprire la pagina può leggere tutti i file allegati e i movimenti aggiunti dalla scheda File.
