# Come contribuire

## Idee benvenute

- Nuovi formati di import (altre banche, carte, app di pagamento) in `scripts/importa.py`.
- Regole di classificazione per catene ed esercenti italiani in `scripts/classifica.py`.
- Nuove sezioni o grafici della pagina in `assets/pagina/`.
- Correzioni al metodo (`references/metodo.md`): fiscalità, mutui, bonus.

## Regole

1. **Nessun dato personale.** Niente nomi, IBAN, codici fiscali, importi o esercenti presi da estratti conto reali. Usa dati inventati.
2. Prima di aprire una pull request lancia `python3 kakebo-famiglia/scripts/valida.py <cartella di prova>` su dati di esempio.
3. Nella pagina rispetta la regola «un solo scrittore»: gli script scrivono solo dentro gli elementi `data-draw`. Non cambiare `data-draw`, `data-source`, `data-field` e gli `id` usati dai file `.js`.
4. Testi in italiano semplice, frasi brevi.

## Rilasciare una versione

Crea lo zip della cartella `kakebo-famiglia/` e allegalo a una release di GitHub, così chi la usa può scaricarlo e caricarlo in Claude.
