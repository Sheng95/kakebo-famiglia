#!/usr/bin/env python3
"""Classifica i movimenti grezzi nelle 4 categorie Kakebo e produce movimenti.csv.

Uso:
  classifica.py grezzo1.csv grezzo2.csv ... --regole regole_famiglia.csv --dal 2025-11-01 --al 2026-12-03 > movimenti.csv

regole_famiglia.csv (facoltativo, vince sulle regole di base) ha le colonne:
  regex, tipo, kakebo, sottocategoria, bambini, nota
  tipo: Uscita | Entrata | Giroconto | Uscita non dettagliata | Escluso (rimborsato)
  Per i giroconti verso una carta: tipo Giroconto, sottocategoria «Giroconto verso <fonte della carta>».

Le righe che nessuna regola riconosce finiscono con verificare = sì: vanno chiarite con la famiglia.
Le regole di base sono catene e servizi italiani comuni: aggiungi quelle della famiglia, non modificare queste.
"""
import argparse, csv, re, sys

S, C, E, P = 'Sopravvivenza', 'Cultura e tempo libero', 'Extra e imprevisti', 'Piaceri e svago'
U, IN, G, ND = 'Uscita', 'Entrata', 'Giroconto', 'Uscita non dettagliata'

# (regex sulla descrizione in maiuscolo, tipo, kakebo, sottocategoria, bambini)
BASE = [
    # giroconti e contanti (da verificare: dipendono dalle carte della famiglia)
    (r'RICARICA (CARTA )?PREPAGATA', G, '', 'Giroconto verso Carta prepagata', False),
    (r'AMERICAN EXPRESS|\bAMEX\b', G, '', 'Giroconto verso Carta di credito', False),
    (r'SATISPAY', G, '', 'Giroconto verso Satispay', False),
    (r'\bPAC\b|PIANO DI ACCUMULO|FONDI COMUNI|SOTTOSCRIZIONE FONDO', G, '', 'Risparmio / PAC', False),
    (r'^COMMISSIONI|CANONE MENSILE|IMPOSTA DI BOLLO|INTERESSI E COMPETENZE', U, S, 'Spese bancarie', False),
    (r'PRELEVAMENTO|PRELIEVO|\bATM\b', ND, '', 'Prelievi contanti', False),
    # entrate
    (r'STIPENDIO|EMOLUMENTI|RETRIBUZIONE|ACCREDITO COMPETENZE', IN, '', 'Stipendio', False),
    (r'ASSEGNO UNICO|BONUS NUOVI NATI|BONUS NASCITA|BONUS ASILO', IN, '', 'Assegno unico e bonus', True),
    (r'WELFARE AZIENDALE|BUONI PASTO', IN, '', 'Welfare aziendale (buoni pasto e buoni acquisto)', False),
    (r'NASPI|TFR|INPS.*(PRESTAZIONE|INDENNITA)|RIMBORSO 730|AGENZIA DELLE ENTRATE.*RIMBORSO', IN, '', 'Altre entrate (INPS, rimborsi fiscali)', False),
    # casa e utenze
    (r'RATA MUTUO|ADDEBITO MUTUO', U, S, 'Mutuo o affitto', False),
    (r'AFFITTO|CANONE LOCAZIONE', U, S, 'Mutuo o affitto', False),
    (r'CONDOMINIO', U, S, 'Condominio', False),
    (r'ENEL|SORGENIA|EDISON|\bA2A\b|HERA|IREN|ACEA ENERGIA|PLENITUDE|ENI GAS|OCTOPUS|ILLUMIA|ENGIE|E\.ON|DOLOMITI ENERGIA|SERVIZIO ELETTRICO', U, S, 'Luce e gas', False),
    (r'ACEA ATO|ACQUEDOTTO|SERVIZIO IDRICO|\bTARI\b', U, S, 'Tasse, tributi e PagoPA', False),
    (r'ILIAD|\bTIM\b|TELECOM|VODAFONE|WIND|\bTRE\b|FASTWEB|HO\. MOBILE|HO MOBILE|KENA|VERY MOBILE|SKY WIFI|POSTEMOBILE|COOPVOCE', U, S, 'Telefonia e internet', False),
    (r'LAVANDERIA|LAVASECCO|DREAM WASH', U, S, 'Casa: lavanderia', False),
    # finanziamenti, assicurazioni, PA
    (r'COFIDIS|FINDOMESTIC|AGOS|COMPASS|SANTANDER CONSUMER|PERSONAL CREDIT|YOUNITED|FIDITALIA|PRESTITO', U, S, 'Rate finanziamenti', False),
    (r'GENERTEL|PRIMA ASSICURAZIONI|PRIMA\.IT|ALLIANZ|UNIPOL|GENERALI|ZURICH|AXA|VERTI|CONTE\.IT|LINEAR|QUIXA|DIRECT LINE|REALE MUTUA|ITAS', U, S, 'Assicurazioni', False),
    (r'PAGOPA|CBILL|BOLLETTINO|\bMAV\b|F24|AGENZIA ENTRATE|PREVIDENZA SOCIALE|COMUNE DI|SPID', U, S, 'Tasse, tributi e PagoPA', False),
    # salute e bambini
    (r'FARMACIA|PARAFARMACIA|OTTICA|ODONTOI|DENTIST|POLIAMBULATORIO|LABORATORIO ANALISI|CENTRO MEDICO|OSPEDALE|ASL |TICKET SANITARIO', U, S, 'Salute: farmacia e visite', False),
    (r'PRENATAL|CHICCO|BIMBO STORE|IDEA BELLEZZA BIMBI|SERGENT MAJOR|OKAIDI|IANA|BRUMS', U, S, 'Bambini: abbigliamento e corredo', True),
    (r'ASILO NIDO|SCUOLA DELL.INFANZIA|MENSA SCOLASTICA|RETTA', U, S, 'Bambini: scuola, nido e mensa', True),
    (r'CENTRO ESTIVO|CAMPUS ESTIVO', U, C, 'Bambini: centro estivo', True),
    (r'TOYS|GIOCATTOLI|LEGO|GAME STOP|GAMESTOP|PARTY|FESTE', U, P, 'Bambini: giochi e feste', True),
    # spesa
    (r'CONAD|COOP|ESSELUNGA|CARREFOUR|LIDL|EUROSPIN|\bMD\b|PENNY|ALDI|PAM |PANORAMA|DESPAR|EUROSPAR|INTERSPAR|TIGRE|TODIS|IPERCOOP|SIMPLY|CRAI|DECO|SIGMA|BENNET|FAMILA|IPER|NATURASI|FRUTTA|MACELLERIA|PANIFICIO|FORNO|ALIMENTARI|MINIMARKET|SUPERMERCATO|PEWEX', U, S, 'Spesa alimentare', False),
    (r'ACQUA.{0,3}SAPONE|TIGOTA|RISPARMIO CASA|CASA ?& ?CO|DM DROGERIE|TEDI|PEPCO|TIGER|FERRAMENTA|BRICO|LEROY MERLIN|OBI |IKEA', U, S, 'Casa e igiene', False),
    # trasporti
    (r'\bENI\b|ENILIVE|\bIP\b|Q8|TAMOIL|ESSO|SHELL|API |TOTALERG|AREA DI SERVIZIO|CARBURANT|DISTRIBUTORE|FUEL', U, S, 'Auto: carburante', False),
    (r'TELEPASS|AUTOSTRADE|PEDAGGI|PARCHEGGI|EASYPARK|MYCICERO|TRENITALIA|ITALO|ATAC|ATM MILANO|\bGTT\b|TPER|UBER|FREE NOW|\bLIME\b|DOTT|BOLT', U, S, 'Trasporti, pedaggi e parcheggi', False),
    (r'OFFICINA|GOMMISTA|AUTORICAMBI|CARROZZERIA|REVISIONE|NORAUTO|MIDAS|SPEEDY', U, E, 'Auto: manutenzione e ricambi', False),
    # cultura e abbonamenti
    (r'NETFLIX|DISNEY|SPOTIFY|DAZN|PRIME VIDEO|AMAZON PRIME|NOW TV|SKY|APPLE\.COM|ITUNES|GOOGLE ONE|ICLOUD|YOUTUBE|CRUNCHYROLL|PARAMOUNT|AUDIBLE|KINDLE UNLIMITED|CHATGPT|OPENAI|ANTHROPIC|CANVA|MIDJOURNEY', U, C, 'Abbonamenti digitali', False),
    (r'FELTRINELLI|MONDADORI|GIUNTI|LIBRERIA|EDICOLA|IBS', U, C, 'Libri e giornali', False),
    (r'CINEMA|UCI |THE SPACE|TEATRO|MUSEO|TICKETONE|VIVATICKET|CONCERT', U, C, 'Cinema, concerti e musei', False),
    (r'PALESTRA|PISCINA|DECATHLON|FITNESS|MCFIT|VIRGIN ACTIVE|SPORT', U, C, 'Sport e benessere', False),
    # extra
    (r'FIORI|FIORAIO|BOMBONIER|CONFETTI|LISTA NOZZE|REGAL', U, E, 'Regali e ricorrenze', False),
    (r'MULTA|VERBALE|POLIZIA MUNICIPALE|POLIZIA LOCALE', U, E, 'Multe', False),
    # piaceri
    (r'JUST ?EAT|GLOVO|DELIVEROO|UBER ?EATS', U, P, 'Cibo a domicilio', False),
    (r'MC ?DONALD|BURGER KING|KFC|OLD WILD WEST|ROADHOUSE|PIZZ|RISTORANT|TRATTORIA|OSTERIA|SUSHI|KEBAB|STEAKHOUSE|BRACERIA|POKE', U, P, 'Ristoranti, pizzerie e fast food', False),
    (r'\bBAR\b|CAFF|CAFE|PASTICC|GELAT|CORNETTERIA|STARBUCKS|AUTOGRILL', U, P, 'Bar, pasticcerie e gelaterie', False),
    (r'AMZN|AMAZON', U, P, 'Acquisti online', False),
    (r'VINTED|SUBITO\.IT|WALLAPOP', U, P, 'Usato (Vinted e simili)', False),
    (r'ZARA|H&M|\bHM\b|OVS|PRIMARK|BERSHKA|PULL.?BEAR|STRADIVARIUS|UNIQLO|CALZEDONIA|INTIMISSIMI|TEZENIS|YAMAMAY|COIN|BENETTON|FOOT ?LOCKER|ZALANDO|SHEIN|TEMU|ALIEXPRESS|MEDIAWORLD|UNIEURO|EURONICS', U, P, 'Abbigliamento, shopping e altri negozi', False),
    (r'PARRUCCH|BARBIER|ESTETIC|NAILS|UNGHIE|SPA |SEPHORA|DOUGLAS|KIKO', U, P, 'Cura della persona', False),
    (r'HOTEL|B&B|BOOKING|AIRBNB|AGRITURISMO|RESIDENCE|CAMPING|RYANAIR|EASYJET|ITA AIRWAYS|WIZZ|VOLOTEA|TRAGHETT|STABILIMENTO BALNEARE|LIDO ', U, P, 'Vacanze e gite', False),
]

NOMI_STIPENDIO = []  # la famiglia può distinguere i due stipendi con regole_famiglia.csv


def carica_regole(path):
    out = []
    if not path:
        return out
    with open(path, encoding='utf-8-sig', newline='') as f:
        for r in csv.DictReader(f):
            out.append((r['regex'], r.get('tipo') or U, r.get('kakebo', ''), r['sottocategoria'], (r.get('bambini', '') or '').lower() in ('sì', 'si', 'true', '1'), r.get('nota', '')))
    return out


def esercente(desc):
    d = re.sub(r'(?i)operazione pos( eurozona)?|pagamento pos|del \d\d\.\d\d\.\d\d( \d\d:\d\d)?|carta \*?\d+|\b\d{6,}\b|paypal \*', ' ', desc)
    d = re.sub(r'\[[^\]]*\]|[|*]', ' ', d)
    d = re.sub(r'\s+', ' ', d).strip()
    return ' '.join(d.split()[:3]).title() or 'Senza nome'


def classifica(r, regole):
    desc = (r.get('descrizione') or '').upper()
    imp = float(r['importo'])
    for rx, tipo, kak, sub, kid, *nota in regole:
        if re.search(rx, desc):
            if tipo == IN and imp < 0:   # una regola di entrata su un'uscita: storno
                continue
            if tipo == U and imp > 0:    # rimborso di un acquisto: storno nella stessa sottocategoria
                tipo = 'Rimborso (storno)'
            return tipo, kak, sub, kid, 'no', (nota[0] if nota else '')
    if imp > 0:
        return IN, '', 'Altre entrate', False, 'sì', ''
    return U, P, 'Altre piccole spese', False, 'sì', ''


def main():
    p = argparse.ArgumentParser()
    p.add_argument('grezzi', nargs='+')
    p.add_argument('--regole', help='regole_famiglia.csv')
    p.add_argument('--dal'); p.add_argument('--al')
    a = p.parse_args()
    regole = carica_regole(a.regole) + [(rx, t, k, s, b, '') for rx, t, k, s, b in BASE]
    out = []
    for path in a.grezzi:
        with open(path, encoding='utf-8-sig', newline='') as f:
            for r in csv.DictReader(f):
                if a.dal and r['data'] < a.dal or a.al and r['data'] > a.al:
                    continue
                tipo, kak, sub, kid, ver, nota = classifica(r, regole)
                if tipo in (IN, G, ND, 'Escluso (rimborsato)'):
                    kak = '' if tipo != 'Rimborso (storno)' else kak
                out.append({'fonte': r['fonte'], 'data': r['data'], 'mese': r['data'][:7], 'importo': r['importo'], 'tipo': tipo,
                            'kakebo': kak, 'sottocategoria': sub, 'bambini': 'sì' if kid else 'no', 'verificare': ver,
                            'esercente': esercente(r.get('descrizione', '')), 'descrizione': r.get('descrizione', ''), 'nota': nota, 'mutuo_interessi': ''})
    out.sort(key=lambda r: (r['data'], r['fonte']))
    for i, r in enumerate(out, 1):
        r['id'] = i
    cols = ['id', 'fonte', 'data', 'mese', 'importo', 'tipo', 'kakebo', 'sottocategoria', 'bambini', 'verificare', 'esercente', 'descrizione', 'nota', 'mutuo_interessi']
    w = csv.DictWriter(sys.stdout, fieldnames=cols); w.writeheader(); w.writerows(out)
    n = sum(1 for r in out if r['verificare'] == 'sì')
    print(f'{len(out)} movimenti, {n} da chiarire', file=sys.stderr)


if __name__ == '__main__':
    main()
