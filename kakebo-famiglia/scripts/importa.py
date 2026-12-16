#!/usr/bin/env python3
"""Converte gli export di banca e carte nel formato grezzo comune.

Formato grezzo (CSV, una riga per movimento):
  fonte, data (AAAA-MM-GG), importo (negativo = uscita), descrizione, codice, extra

Uso:
  importa.py cbi      estratto.xml  --fonte "Conto corrente"          > grezzo_conto.csv
  importa.py satispay export.xlsx                                     > grezzo_satispay.csv
  importa.py csv      file.csv --fonte "Carta X" --data Data --importo Importo --descrizione Descrizione [--segno -1] [--sep ;] [--decimale ,]
  importa.py xmlrows  file.xml --fonte "Carta Y" --tag Transaction --data DateISO --importo Amount --descrizione Description [--segno -1]

Il formato CBI (urn:CBI:xsd:CBIDlyStmtReqLogMsg) è l'estratto conto XML standard delle banche italiane.
I saldi iniziale e finale del CBI vanno su stderr: copiali in saldi.csv.
"""
import argparse, csv, re, sys
import xml.etree.ElementTree as ET

OUT = ['fonte', 'data', 'importo', 'descrizione', 'codice', 'extra']


def scrivi(rows):
    w = csv.DictWriter(sys.stdout, fieldnames=OUT)
    w.writeheader()
    for r in rows:
        w.writerow({k: r.get(k, '') for k in OUT})


def cbi(path, fonte):
    root = ET.parse(path).getroot()
    ns = ''
    for el in root.iter():  # lo spazio dei nomi dei movimenti può essere diverso da quello della radice
        if el.tag.split('}')[-1] == 'Ntry':
            ns = el.tag[:el.tag.index('}') + 1] if el.tag.startswith('{') else ''
            break
    rows, saldi = [], []
    for st in root.iter(ns + 'Stmt'):
        for b in st.findall(ns + 'Bal'):
            cd = b.find('.//' + ns + 'Cd'); amt = b.find(ns + 'Amt'); ind = b.find(ns + 'CdtDbtInd')
            dtx = next((x.text.strip() for x in b.iter(ns + 'Dt') if x.text and x.text.strip()), '')
            if amt is not None:
                v = float(amt.text) * (-1 if ind is not None and ind.text == 'DBIT' else 1)
                saldi.append(((cd.text or '').strip() if cd is not None else '', dtx[:10], v))
        for n in st.findall(ns + 'Ntry'):
            amt = float(n.find(ns + 'Amt').text)
            segno = -1 if n.find(ns + 'CdtDbtInd').text == 'DBIT' else 1
            data = n.find(ns + 'BookgDt/' + ns + 'Dt').text[:10]
            cd = n.find('.//' + ns + 'BkTxCd//' + ns + 'Cd')
            info = ' | '.join((x.text or '').strip() for x in n.iter(ns + 'AddtlTxInf'))
            rows.append({'fonte': fonte, 'data': data, 'importo': round(segno * amt, 2),
                         'descrizione': re.sub(r'\s+', ' ', info), 'codice': cd.text if cd is not None else ''})
    for s in saldi:
        print('saldo', *s, sep='\t', file=sys.stderr)
    return rows


def satispay(path):
    import pandas as pd
    t = pd.read_excel(path, sheet_name='Transactions')
    rows = []
    for _, r in t.iterrows():
        if 'Approvato' not in str(r.get('Stato', 'Approvato')):
            continue
        tipo = str(r.get('Tipo', ''))
        imp = float(r['Importo'])
        data = pd.to_datetime(r['Data']).strftime('%Y-%m-%d')
        nome = str(r.get('Nome', '') or '')
        if 'Dalla Banca' in tipo or nome.lower().startswith('ricarica'):
            continue  # ricariche: si contano sul conto come giroconto
        welfare = sum(abs(float(r[c])) for c in ('Buoni Pasto', 'Buoni Acquisto', 'FlexBen') if c in t.columns and pd.notna(r[c]))
        desc = (nome + ' ' + str(r.get('Descrizione', '') if pd.notna(r.get('Descrizione', None)) else '')).strip()
        rows.append({'fonte': 'Satispay', 'data': data, 'importo': round(imp, 2), 'descrizione': desc, 'codice': tipo})
        if welfare > 0 and imp < 0:
            rows.append({'fonte': 'Satispay', 'data': data, 'importo': round(welfare, 2), 'descrizione': 'WELFARE AZIENDALE ' + desc, 'codice': 'welfare'})
    return rows


def num(s, decimale):
    s = str(s).strip().replace('€', '').replace(' ', '')
    if decimale == ',':
        s = s.replace('.', '').replace(',', '.')
    return float(s)


def data_iso(s):
    s = str(s).strip()[:19]
    m = re.match(r'(\d{4})-(\d{2})-(\d{2})', s)
    if m:
        return m.group(0)
    m = re.match(r'(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})', s)
    if m:
        d, mo, y = m.groups(); y = ('20' + y) if len(y) == 2 else y
        return f'{y}-{int(mo):02d}-{int(d):02d}'
    raise ValueError('data non riconosciuta: ' + s)


def csvgen(a):
    rows = []
    with open(a.file, encoding=a.encoding, newline='') as f:
        for r in csv.DictReader(f, delimiter=a.sep):
            rows.append({'fonte': a.fonte, 'data': data_iso(r[a.data]), 'importo': round(a.segno * num(r[a.importo], a.decimale), 2),
                         'descrizione': r.get(a.descrizione, ''), 'codice': r.get(a.codice, '') if a.codice else '',
                         'extra': r.get(a.extra, '') if a.extra else ''})
    return rows


def xmlrows(a):
    root = ET.parse(a.file).getroot()
    rows = []
    for t in root.iter(a.tag):
        v = {c.tag: (c.text or '') for c in t}
        rows.append({'fonte': a.fonte, 'data': data_iso(v[a.data]), 'importo': round(a.segno * num(v[a.importo], a.decimale), 2),
                     'descrizione': v.get(a.descrizione, ''), 'codice': v.get(a.codice, '') if a.codice else '',
                     'extra': v.get(a.extra, '') if a.extra else ''})
    return rows


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('formato', choices=['cbi', 'satispay', 'csv', 'xmlrows'])
    p.add_argument('file')
    p.add_argument('--fonte', default='Conto corrente')
    p.add_argument('--data'); p.add_argument('--importo'); p.add_argument('--descrizione')
    p.add_argument('--codice'); p.add_argument('--extra', help='colonna con la categoria della banca, se c\'è')
    p.add_argument('--segno', type=float, default=1.0, help='-1 se nel file le spese sono positive')
    p.add_argument('--sep', default=','); p.add_argument('--decimale', default='.'); p.add_argument('--encoding', default='utf-8-sig')
    p.add_argument('--tag', default='Transaction')
    a = p.parse_args()
    if a.formato == 'cbi':
        scrivi(cbi(a.file, a.fonte))
    elif a.formato == 'satispay':
        scrivi(satispay(a.file))
    elif a.formato == 'csv':
        scrivi(csvgen(a))
    else:
        scrivi(xmlrows(a))
