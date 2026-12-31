# Come contribuire

## Idee benvenute

- Formati di altre banche, carte e app: nella pagina in `kk-leggi.js`, per la skill in `scripts/importa.py`.
- Dati personali che la pulizia non toglie: `kk-pulisci.js`. Descrivete il caso con un esempio inventato.
- Regole per catene ed esercenti italiani: `kk-pulisci.js` e `scripts/classifica.py`.
- Correzioni al metodo (`references/metodo.md`): fiscalità, mutui, bonus.

## Regole

1. **Nessun dato personale.** Niente nomi, IBAN, codici fiscali, importi o esercenti presi da estratti conto reali. Usate dati inventati.
2. Nella pagina c'è **un solo scrittore**: gli script scrivono solo dentro gli elementi `data-draw`. Non cambiate `data-draw`, `data-source`, `data-field` e gli `id` usati dai file `.js`.
3. La pagina non deve mai collegarsi all'esterno. Non togliete `connect-src 'none'` da `app/costruisci.py`.
4. Testi in italiano semplice, frasi brevi.

## Modificare la pagina

I file in `kakebo-famiglia/assets/pagina/` servono sia alla skill sia al telefono. Dopo ogni modifica:

```
python3 app/costruisci.py
```

Riscrive `kakebo.html` e `docs/`. Poi aprite `kakebo.html`, toccate «Prova con dati inventati» e guardate tutte e cinque le schede, anche con il tema scuro e a larghezza telefono.

Le librerie in `kakebo-famiglia/assets/librerie/` si aggiornano così:

```
cd app/librerie && npm install && npm run costruisci
```

## Modificare gli script della skill

Lanciate `python3 kakebo-famiglia/scripts/valida.py <cartella di prova>` su dati inventati.

## Rilasciare una versione

1. Rilanciate `app/costruisci.py`.
2. Create lo zip della cartella `kakebo-famiglia/` e chiamatelo `kakebo-famiglia.skill`.
3. Allegate alla release `kakebo-famiglia.skill` e `kakebo.html`.
