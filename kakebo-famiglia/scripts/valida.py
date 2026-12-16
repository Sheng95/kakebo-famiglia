#!/usr/bin/env python3
"""Controlla i file della dashboard prima di caricarli e stampa un riepilogo.

Uso: valida.py cartella_con_i_csv/
Cerca movimenti.csv, saldi.csv, voci.csv, profilo.csv, abbonamenti.csv, eventi.csv.
Esce con codice 1 se trova errori; gli avvisi non bloccano.
"""
import csv, os, re, sys
from collections import defaultdict

TIPI = {'Uscita', 'Entrata', 'Giroconto', 'Uscita non dettagliata', 'Rimborso (storno)', 'Escluso (rimborsato)'}
KAKEBO = {'Sopravvivenza', 'Cultura e tempo libero', 'Extra e imprevisti', 'Piaceri e svago'}
COLONNE = {
    'movimenti.csv': ['id', 'fonte', 'data', 'mese', 'importo', 'tipo', 'kakebo', 'sottocategoria', 'bambini', 'verificare', 'esercente', 'descrizione', 'nota', 'mutuo_interessi'],
    'saldi.csv': ['voce', 'data', 'saldo'],
    'voci.csv': ['ordine', 'gruppo', 'voce', 'sottocategorie', 'natura', 'calcolo', 'previsto', 'budget', 'taglio_piano', 'azione'],
    'profilo.csv': ['chiave', 'valore', 'descrizione'],
    'abbonamenti.csv': ['nome', 'prezzo', 'frequenza', 'stato', 'note'],
    'eventi.csv': ['ordine', 'nome', 'dal', 'al', 'sottocategorie', 'perche'],
}
PRIVACY = [(r'\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b', 'codice fiscale'), (r'\bIT\d{2}[A-Z]\d{10}[0-9A-Z]{12}\b', 'IBAN'),
           (r'[\w.+-]+@[\w-]+\.[\w.]+', 'email'), (r'(?<![\d*])(\+39[\s.]?)?3[1-9]\d[\s.]?\d{3}[\s.]?\d{4}(?![\d])', 'cellulare')]

err, warn = [], []


def leggi(cart, nome):
    p = os.path.join(cart, nome)
    if not os.path.exists(p):
        (err if nome in ('movimenti.csv', 'saldi.csv', 'voci.csv', 'profilo.csv') else warn).append(f'{nome}: manca')
        return []
    with open(p, encoding='utf-8-sig', newline='') as f:
        r = csv.DictReader(f)
        manca = [c for c in COLONNE[nome] if c not in (r.fieldnames or [])]
        if manca:
            err.append(f'{nome}: colonne mancanti {manca}')
        return list(r)


def main(cart):
    mov = leggi(cart, 'movimenti.csv'); saldi = leggi(cart, 'saldi.csv'); voci = leggi(cart, 'voci.csv')
    prof = {r['chiave']: r['valore'] for r in leggi(cart, 'profilo.csv')}; abb = leggi(cart, 'abbonamenti.csv'); leggi(cart, 'eventi.csv')
    if not mov:
        return
    ids = set(); privacy = defaultdict(list)
    for r in mov:
        if r['id'] in ids: err.append(f"id ripetuto {r['id']}")
        ids.add(r['id'])
        if r['tipo'] not in TIPI: err.append(f"riga {r['id']}: tipo sconosciuto «{r['tipo']}»")
        if r['tipo'] in ('Uscita', 'Rimborso (storno)') and r['kakebo'] not in KAKEBO: err.append(f"riga {r['id']}: kakebo mancante o sconosciuto")
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', r['data']) or r['mese'] != r['data'][:7]: err.append(f"riga {r['id']}: data o mese non validi")
        try: float(r['importo'])
        except ValueError: err.append(f"riga {r['id']}: importo non numerico")
        for rx, cosa in PRIVACY:
            if re.search(rx, r['descrizione'] or ''): privacy[cosa].append(r['id'])
    for cosa, righe in privacy.items(): warn.append(f'{len(righe)} descrizioni sembrano contenere un {cosa} (righe {righe[:5]}…): controllale e toglilo prima di pubblicare')
    usate = {r['sottocategoria'] for r in mov if r['tipo'] in ('Uscita', 'Uscita non dettagliata', 'Rimborso (storno)')}
    in_voci = {s for v in voci for s in (v['sottocategorie'] or '').split('|') if s}
    for s in sorted(usate - in_voci): warn.append(f'sottocategoria senza voce di budget (finisce in «Altre voci»): {s}')
    for s in sorted(in_voci - usate): warn.append(f'voce di budget con sottocategoria mai usata: {s}')
    for k in ('mutuo_debito', 'mutuo_tasso', 'mutuo_riferimento', 'mutuo_scadenza', 'obiettivo_risparmio', 'inizio_simulazione'):
        if k not in prof: warn.append(f'profilo: manca {k}')
    da = [r for r in mov if r['verificare'] == 'sì']
    if da: warn.append(f'{len(da)} movimenti da chiarire con la famiglia ({-sum(float(r["importo"]) for r in da if float(r["importo"]) < 0):.0f} € di uscite)')
    # riconciliazione del conto principale
    principale = prof.get('conto_principale', 'Conto corrente')
    sal = {r['voce']: float(r['saldo']) for r in saldi}
    if 'Saldo iniziale' in sal and 'Saldo finale' in sal:
        somma = sum(float(r['importo']) for r in mov if r['fonte'] == principale)
        delta = sal['Saldo finale'] - sal['Saldo iniziale']
        (warn if abs(somma - delta) > 1 else []).append(f'{principale}: movimenti {somma:.2f} contro variazione del saldo {delta:.2f}: manca qualcosa')
    # riepilogo
    mesi = defaultdict(lambda: defaultdict(float))
    for r in mov:
        v = float(r['importo'])
        if r['tipo'] == 'Entrata': mesi[r['mese']]['entrate'] += v
        elif r['tipo'] in ('Uscita', 'Rimborso (storno)'): mesi[r['mese']][r['kakebo']] -= v
        elif r['tipo'] == 'Uscita non dettagliata': mesi[r['mese']]['contanti'] -= v
    print('mese      entrate  ' + '  '.join(k[:12].ljust(12) for k in sorted(KAKEBO)) + '  contanti')
    for m in sorted(mesi):
        x = mesi[m]
        print(m, f"{x['entrate']:9.0f}", '  '.join(f'{x[k]:12.0f}' for k in sorted(KAKEBO)), f"{x['contanti']:9.0f}")
    print(f'\nfonti: {sorted({r["fonte"] for r in mov})}')
    print(f'abbonamenti attivi: {sum(1 for a in abb if a["stato"] == "attivo")}')
    for w in warn: print('AVVISO', w)
    for e in err[:50]: print('ERRORE', e)
    if err: sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
