#!/usr/bin/env python3
"""Costruisce la versione da telefono: un solo file HTML, senza rete.
Uso: python3 app/costruisci.py  (basta Python 3, senza altri pacchetti)
Scrive kakebo.html (il file da mandare a qualcuno) e docs/ (la stessa pagina come sito, che si apre anche senza rete)."""
import base64, gzip, hashlib, os, re, shutil
QUI=os.path.dirname(os.path.abspath(__file__)); RAD=os.environ.get('KK_RADICE') or os.path.dirname(QUI)
PAG=os.environ.get('KK_PAGINA') or os.path.join(RAD,'kakebo-famiglia/assets/pagina'); LIB=os.environ.get('KK_LIB') or os.path.join(RAD,'kakebo-famiglia/assets/librerie'); VOCI=os.environ.get('KK_VOCI') or os.path.join(RAD,'kakebo-famiglia/assets/modelli/voci.csv')
app=lambda f:open(os.path.join(QUI,f),encoding='utf-8').read(); pag=lambda f:open(os.path.join(PAG,f),encoding='utf-8').read()
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode(); chiudi=lambda s:s.replace('</script','<\\/script')
h=pag('index.html')
for n in ('500','700','900'): h=h.replace('{{FONT_%s}}'%n,'data:font/woff2;base64,'+b64(f'{LIB}/zen-maru-{n}.woff2'))
for k in ('inizio','mutuo','file'): h=h.replace(f'<!--LOCALE:{k}-->',app(k+'.html'))
h=re.sub(r'<meta name="dash-[^>]*>\n?','',h); script=re.findall(r'<script src="([^"]+)"></script>\n?',h); h=re.sub(r'<script src="[^"]+"></script>\n?','',h)
h=re.sub(r' accept="[^"]*"','',h)   # su iPhone l'elenco delle estensioni blocca i formati bancari
h=h.replace('Chi può aprire la pagina vede questi movimenti ripuliti.','Sono salvati solo su questo telefono.')
assert '{{' not in h and '<!--LOCALE' not in h
stile,corpo=re.search(r'<style>(.*?)</style>(.*)',h,re.S).groups()
lib=lambda f:base64.b64encode(gzip.compress(open(os.path.join(LIB,f),'rb').read(),9,mtime=0)).decode()
icona='data:image/svg+xml;base64,'+b64(os.path.join(QUI,'icona.svg'))
def pagina(web):
    csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:"+(" 'self'" if web else '')+"; connect-src 'none'; form-action 'none'; base-uri 'none'"+("; manifest-src 'self'; worker-src 'self'" if web else '')
    extra='<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icona-180.png">' if web else ''
    s=['<!doctype html>\n<html lang="it">\n<head>\n<meta charset="utf-8">',f'<meta http-equiv="Content-Security-Policy" content="{csp}">','<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">','<title>Kakebo di famiglia</title>','<meta name="description" content="Dove vanno i soldi di casa: legge gli estratti conto nel telefono, toglie i dati personali e propone un piano.">','<meta name="theme-color" content="#f7f7f8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#101114" media="(prefers-color-scheme: dark)">','<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kakebo">',f'<link rel="icon" href="{icona}">{extra}',
     '<!-- Kakebo di famiglia, licenza MIT: https://github.com/Sheng95/kakebo-famiglia\n     Dentro: pdf.js (Apache 2.0, Mozilla), SheetJS CE (Apache 2.0, SheetJS LLC), D3 (ISC, Mike Bostock), Zen Maru Gothic (OFL 1.1, The Zen Maru Gothic Project Authors). Testi completi nel repository: kakebo-famiglia/assets/librerie/licenze. -->',
     f'<style>{app("tema.css")}{stile}</style>\n</head>\n<body>',corpo.strip(),
     f'<script type="text/plain" id="kk-voci">{open(VOCI,encoding="utf-8").read()}</script>',f'<script type="text/plain" id="kk-lib-pdf">{lib("pdf-lettore.js")}</script>',f'<script type="text/plain" id="kk-lib-xls">{lib("xls-lettore.js")}</script>',
     f'<script>{chiudi(open(os.path.join(LIB,"d3-minimo.js"),encoding="utf-8").read())}</script>',f'<script>{chiudi(app("kk-dash.js"))}</script>']
    s+=[f'<script>(() => {{\n{chiudi(pag(f))}\n}})();</script>' for f in script]+[f'<script>(() => {{\n{chiudi(app("kk-locale.js"))}\n}})();</script>','</body>\n</html>\n']
    return '\n'.join(s)
if __name__=='__main__':
    out=os.environ.get('KK_FUORI') or RAD; os.makedirs(os.path.join(out,'docs'),exist_ok=True)
    open(os.path.join(out,'docs/index.html'),'w',encoding='utf-8').write(pagina(True)); open(os.path.join(out,'kakebo.html'),'w',encoding='utf-8').write(pagina(False))
    v=hashlib.sha256(open(os.path.join(out,'docs/index.html'),'rb').read()).hexdigest()[:12]
    open(os.path.join(out,'docs/sw.js'),'w',encoding='utf-8').write(app('sw.js').replace('{{VERSIONE}}',v))
    for f in ('manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png'): shutil.copyfile(os.path.join(QUI,f),os.path.join(out,'docs',f))
    print('docs/index.html',os.path.getsize(os.path.join(out,'docs/index.html'))//1024,'KB · kakebo.html',os.path.getsize(os.path.join(out,'kakebo.html'))//1024,'KB')
