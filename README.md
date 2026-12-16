# Kakebo di famiglia

Una skill per Claude che trasforma gli estratti conto di una famiglia in un'analisi **Kakebo** (Sopravvivenza, Optional, Cultura, Extra, con la sottocategoria Bambini), un piano **50/30/20** verificato sui prezzi di mercato e una pagina interattiva con un **simulatore di scenari**.

Per chi la usa: leggi [`kakebo-famiglia/GUIDA.md`](kakebo-famiglia/GUIDA.md).

## Installazione

1. Scarica il repository come zip, oppure crea lo zip della sola cartella `kakebo-famiglia/` (con `SKILL.md` al primo livello o dentro la cartella).
2. In Claude: Impostazioni → Capacità → Skill → carica lo zip.
3. Scrivi a Claude, per esempio: «Fammi un'analisi Kakebo delle nostre spese degli ultimi 12 mesi».

## Struttura

| Percorso | Contenuto |
| --- | --- |
| `kakebo-famiglia/SKILL.md` | Istruzioni per Claude, passo per passo |
| `kakebo-famiglia/GUIDA.md` | Guida per la famiglia |
| `kakebo-famiglia/references/` | Schema dei dati, tassonomia, metodo, pagina |
| `kakebo-famiglia/scripts/` | `importa.py` (CBI, Satispay, CSV, XML), `classifica.py`, `valida.py` |
| `kakebo-famiglia/assets/pagina/` | Pagina modello: `index.html`, `kk-model.js`, `kk-draw.js`, `kk-sim.js` |
| `kakebo-famiglia/assets/modelli/` | CSV di configurazione da compilare (voci, profilo, abbonamenti, eventi, saldi, regole) |

## Contribuire

Vedi [CONTRIBUTING.md](CONTRIBUTING.md). Regola numero uno: **mai dati reali** nel repository, né negli esempi né nelle issue.
