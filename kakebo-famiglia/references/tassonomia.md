# Categorie Kakebo e sottocategorie

Le quattro categorie del Kakebo e il gruppo 50/30/20 che la pagina ne ricava:

| Kakebo | Cosa contiene | 50/30/20 |
|---|---|---|
| Sopravvivenza | Ciò che serve per vivere: casa, cibo, utenze, salute, trasporti, tasse, rate, spese essenziali per i figli | Bisogni |
| Cultura e tempo libero | Libri, abbonamenti, eventi, sport, corsi | Desideri |
| Extra e imprevisti | Regali, multe, riparazioni, spese straordinarie | Bisogni, tranne «Regali e ricorrenze», che va nei Desideri |
| Piaceri e svago | Ristoranti, bar, shopping, vacanze, cura della persona | Desideri |

I prelievi di contante (`Uscita non dettagliata`) si dividono tra bisogni e desideri nella stessa proporzione delle altre spese.

## Sottocategorie standard

Usa questi nomi: i calcoli e il file voci.csv li cercano così come sono scritti. Se serve, aggiungi altre sottocategorie e assegnale a una voce di voci.csv.

**Sopravvivenza**: Mutuo o affitto · Spesa alimentare · Casa e igiene · Luce e gas · Telefonia e internet · Condominio · Assicurazioni · Auto: carburante · Trasporti, pedaggi e parcheggi · Salute: farmacia e visite · Salute: terapie · Tasse, tributi e PagoPA · Rate finanziamenti · Spese bancarie · Casa: lavanderia · Bambini: salute e visite · Bambini: abbigliamento e corredo · Bambini: scuola, nido e mensa

**Cultura e tempo libero**: Abbonamenti digitali · Libri e giornali · Cinema, concerti e musei · Sport e benessere · Bambini: centro estivo · Bambini: corsi e attività

**Extra e imprevisti**: Regali e ricorrenze · Multe · Auto: manutenzione e ricambi · Casa: lavori straordinari · Altre spese occasionali

**Piaceri e svago**: Ristoranti, pizzerie e fast food · Bar, pasticcerie e gelaterie · Pranzi e snack al lavoro · Cibo a domicilio · Abbigliamento, shopping e altri negozi · Acquisti online · Usato (Vinted e simili) · Vacanze e gite · Cura della persona · Bambini: giochi e feste · Altre piccole spese

**Contanti**: Prelievi contanti

**Entrate**: Stipendio · Stipendio titolare · Stipendio partner · Lavoro autonomo · Assegno unico e bonus · Welfare aziendale (buoni pasto e buoni acquisto) · Regali e rimborsi da amici e parenti · Altre entrate (INPS, rimborsi fiscali)

**Giroconti**: Giroconto verso <fonte> · Risparmio / PAC · Giroconto tra conti di famiglia

## Casi che tornano spesso

- **Acquisti online generici (Amazon e simili).** Chiedi alla famiglia cosa compra di solito. Se sono soprattutto cose per la casa, vanno in Sopravvivenza › Casa e igiene; se giochi o film, in Piaceri.
- **Vinted e usato.** Spesso è per i bambini e per gli adulti insieme: chiedi se dividerlo.
- **PayPal.** È solo un intermediario: classifica in base all'esercente dopo «PAYPAL *».
- **Bonifici a persone.** Non indovinare: chiedi sempre. Possono essere regali, rimborsi, baby-sitter, affitto o giroconti verso altri conti della famiglia.
- **Ospedali, medici, ottici.** Salute, anche quando è una visita per un figlio (in quel caso `bambini` = `sì`).
- **Pagamenti con lo stesso nome di una città** (un Comune, una provincia). Controlla che la regola non catturi tutti gli acquisti fatti in quella città.
