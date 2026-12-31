// ───────── Pulizia dei dati personali e classificazione: tutto nel browser ─────────
const KL = window.KL = window.KL || {};
const spazi = (s) => String(s ?? '').replace(/[\u00a0\s]+/g, ' ').trim();

KL.TIPI = [
  {k: 'persone', nome: 'Nomi di persone', breve: 'persona'}, {k: 'iban', nome: 'IBAN', breve: 'IBAN'}, {k: 'cf', nome: 'Codici fiscali', breve: 'cod. fiscale'},
  {k: 'carte', nome: 'Numeri di carta', breve: 'carta'}, {k: 'contatti', nome: 'Email e telefoni', breve: 'contatto'}, {k: 'indirizzi', nome: 'Indirizzi', breve: 'indirizzo'},
  {k: 'codici', nome: 'Codici e contratti', breve: 'codice'}, {k: 'causali', nome: 'Causali dei bonifici', breve: 'causale'}, {k: 'lavoro', nome: 'Datore di lavoro', breve: 'datore'}, {k: 'parole', nome: 'Parole vostre', breve: 'parola'}];

const NOMI = new Set(('ABDUL ACHILLE ADA ADAM ADELAIDE ADELE ADRIANA ADRIANO AGATA AGNESE AGOSTINO AHMED ALBA ALBERTA ALBERTO ALDO ALESSANDRA ALESSANDRO ALESSIA ALESSIO ALEX ALEXANDRA ALEXANDRU ALFIO ALFONSO ALFREDO ALI ALICE ALINA AMALIA AMBRA AMEDEO AMELIA AMINA ANA ANASTASIA ANDREA ANDREEA ANDREI ANGELA ANGELICA ANGELO ANITA ANNA ANNALISA ANNAMARIA ANNARITA ANTONELLA ANTONELLO ANTONIA ANTONINO ANTONIO ARIANNA ARMANDO ARTURO ASIA ASSUNTA ATTILIO AURORA AZZURRA BARBARA BEATRICE BENEDETTA BENEDETTO BENITO BERNARDO BIAGIO BIANCA BRUNA BRUNO CAMILLA CARLA CARLO CARLOTTA CARMELA CARMELO CARMEN CARMINE CAROLINA CATERINA CECILIA CELESTE CESARE CHIARA CINZIA CLARA CLAUDIA CLAUDIO CONCETTA CORRADO COSIMO COSTANZA CRISTIAN CRISTIANA CRISTIANO CRISTINA DALILA DANIEL DANIELA DANIELE DANILO DARIO DAVID DAVIDE DEBORA DEBORAH DENIS DENISE DESIREE DIANA DIEGO DINO DOMENICA DOMENICO DONATELLA DONATO DORA EDOARDO ELEONORA ELENA ELIA ELIANA ELIO ELISA ELISABETTA EMANUELA EMANUELE EMILIA EMILIO EMMA ENRICA ENRICO ENZO ERIKA ERICA ERMANNO ERNESTO ESTER ETTORE EUGENIA EUGENIO EVA FABIANA FABIO FABRIZIA FABRIZIO FATIMA FAUSTO FEDERICA FEDERICO FELICE FERDINANDO FERNANDA FERNANDO FILIPPO FIORELLA FLAVIA FLAVIO FRANCA FRANCESCA FRANCESCO FRANCO FULVIO GABRIELE GABRIELLA GAETANO GAIA GASPARE GENNARO GERARDO GIACOMO GIADA GIAMPAOLO GIAMPIERO GIANCARLO GIANFRANCO GIANLUCA GIANLUIGI GIANMARCO GIANNA GIANNI GIANPAOLO GILDA GINEVRA GINO GIOELE GIORGIA GIORGIO GIOVANNA GIOVANNI GIULIA GIULIANA GIULIANO GIULIO GIUSEPPA GIUSEPPE GIUSEPPINA GIUSY GLORIA GRAZIA GRAZIELLA GRETA GUGLIELMO GUIDO HASSAN IACOPO IDA IGNAZIO IGOR ILARIA ILENIA IMMACOLATA INES IOANA IOLANDA IRENE IRIS ISABELLA IVAN IVANA IVANO JACOPO JENNIFER JESSICA KATIA KEVIN LAURA LEA LEONARDO LETIZIA LIA LIBERO LIDIA LILIANA LINA LINDA LINO LISA LIVIA LIVIO LOREDANA LORENA LORENZA LORENZO LORETTA LORIS LUANA LUCA LUCIA LUCIANA LUCIANO LUCIO LUCREZIA LUDOVICA LUIGI LUIGIA LUISA MADDALENA MAICOL MANUEL MANUELA MANUELE MARA MARCELLA MARCELLO MARCO MARGHERITA MARIA MARIANGELA MARIANNA MARIANO MARIKA MARILENA MARINA MARINELLA MARINO MARIO MARISA MARTA MARTINA MARZIA MASSIMILIANO MASSIMO MATILDE MATTEO MATTIA MAURA MAURIZIO MAURO MELANIA MELISSA MICAELA MICHELA MICHELANGELO MICHELE MIHAI MILENA MIRELLA MIRIAM MIRKO MOHAMED MONICA MORENO NADIA NATALE NATALIA NATALINA NATASCIA NICCOLO NICO NICOLA NICOLAS NICOLE NICOLETTA NICOLO NINA NOEMI NUNZIA NUNZIO OLGA OLIVIERO ORAZIO ORESTE ORIETTA ORNELLA OSCAR OTTAVIO PAMELA PAOLA PAOLO PASQUALE PASQUALINA PATRIZIA PATRIZIO PIERA PIERLUIGI PIERO PIETRO PINA PINO RACHELE RAFFAELE RAFFAELLA RAFFAELLO RAMONA REBECCA REMO RENATA RENATO RENZO RICCARDO RITA ROBERTA ROBERTO ROCCO RODOLFO ROMANO ROMEO ROMINA ROMOLO ROSA ROSALBA ROSALIA ROSANNA ROSARIA ROSARIO ROSSANA ROSSELLA RUGGERO SABRINA SALVATORE SAMANTHA SAMUEL SAMUELE SANDRA SANDRO SANTINA SANTO SARA SAVERIO SEBASTIANO SERENA SERGIO SHARON SILVANA SILVANO SILVIA SILVIO SIMONA SIMONE SOFIA SONIA STEFANIA STEFANO SUSANNA TAMARA TANIA TERESA TIZIANA TIZIANO TOMMASO UGO UMBERTO URBANO VALENTINA VALENTINO VALERIA VALERIO VANESSA VERA VERONICA VINCENZA VINCENZO VIOLA VIRGINIA VITO VITTORIA VITTORIO VIVIANA VLAD WALTER YLENIA YURI ZOE').split(' '));
const AZIENDA = /\b(S\.?R\.?L\.?S?|S\.?P\.?A|S\.?N\.?C|S\.?A\.?S|S\.?S\.?D|A\.?S\.?D|COOP\w*|LTD|GMBH|INC|LLC|SARL|SCARL|ONLUS|CONDOMINIO|COND|COMUNE|MINISTERO|INPS|INAIL|AGENZIA|BANCA|BANCO|BCC|ISTITUTO|SCUOLA|ASILO|NIDO|ASSOCIAZIONE|STUDIO|FARMACIA|OSPEDALE|POLICLINICO|UNIVERSIT\w+|PARROCCHIA|AMAZON|PAYPAL|SATISPAY|SUPERMERCAT\w+|RISTORANTE|PIZZERIA|BAR|HOTEL|AUTOSCUOLA|PALESTRA|CENTRO|AMMINISTRAZION\w+|ENERGIA|ASSICURAZION\w+|FONDO|FONDI|PAC|CARTA|PREPAGATA|EUROPE|ITALIA|GROUP|SERVICE\w*|SERVIZI)\b/i;
const BONIFICO = /BONIFIC|GIROCONTO|\bGIRO\b|\bSEPA\b|\bSCT\b|POSTAGIRO|\bP2P\b|BANCOMAT PAY|DISPOSIZIONE|A FAVORE|ORDINANTE|BENEF|MITTENTE|VERSAMENTO|INVIATO A|RICEVUTO DA|TRANSFER|REVOLUT USER/i;
const STIP = /STIPENDI|EMOLUMENT|RETRIBUZION|SALARY|CEDOLINO/i;
const NEUTRE = new Set('AFFITTO CONDOMINIO REGALO REGALI COMPLEANNO MATRIMONIO BATTESIMO COMUNIONE CRESIMA NATALE RATA RATE SALDO ACCONTO ANTICIPO CAPARRA RIMBORSO PRESTITO SCUOLA MENSA CORSO CORSI INGLESE SPORT PISCINA PALESTRA CALCIO DANZA CENTRO ESTIVO ASILO NIDO BABYSITTER RETTA GITA VACANZA VACANZE VIAGGIO HOTEL CENA PRANZO SPESA BOLLETTA BOLLETTE LUCE GAS ACQUA INTERNET MEDICO VISITA DENTISTA TERAPIA PSICOLOGO FARMACIA AUTO MECCANICO GOMME ASSICURAZIONE TASSE TARI IMU MULTA MUTUO PAC FONDO INVESTIMENTO RISPARMIO STIPENDIO FATTURA LAVORI RISTRUTTURAZIONE MOBILI DONAZIONE QUOTA QUOTE ISCRIZIONE ABBONAMENTO BIGLIETTI CONCERTO LIBRI ARRETRATI STRAORDINARIA ORDINARIA SPESE CONDOMINIALI RICARICA'.split(' '));

const LUNG = {IT: 27, SM: 27, VA: 22, DE: 22, FR: 27, ES: 24, GB: 22, IE: 22, LT: 20, LU: 20, NL: 18, BE: 16, PT: 25, AT: 20, CH: 21, MT: 31, EE: 20, LV: 21, FI: 18, PL: 28, RO: 24, BG: 22, HR: 21, SI: 19, SK: 24, CZ: 24, HU: 28, GR: 27, CY: 28, DK: 18, SE: 24, NO: 15, LI: 21, MC: 27, AL: 28, MD: 24, UA: 29, TR: 26};
const mod97 = (s) => { let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) { const v = c >= 'A' ? String(c.charCodeAt(0) - 55) : c; for (const d of v) r = (r * 10 + +d) % 97; } return r === 1; };
const trovaIban = (t) => {
  const out = []; const re = /[A-Za-z]{2}\d{2}/g; let m;
  while ((m = re.exec(t))) { const cc = m[0].slice(0, 2).toUpperCase(), L = LUNG[cc]; if (!L || (m.index && /[A-Za-z0-9]/.test(t[m.index - 1]))) continue;
    let s = '', i = m.index; while (i < t.length && s.length < L && /[A-Za-z0-9 ]/.test(t[i])) { if (t[i] !== ' ') s += t[i].toUpperCase(); else if (t[i + 1] === ' ') break; i++; }
    if (s.length === L && mod97(s)) { out.push([m.index, i]); re.lastIndex = i; } }
  return out;
};
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let d = +s[s.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } t += d; } return t % 10 === 0; };
const chiaveNome = (s) => s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z' ]/g, ' ').split(/\s+/).filter(x => x.length > 1).sort().join(' ');
KL.chiaveNome = chiaveNome;
const SCARTI = new Set('DI DA DEL DELLA DELLO DEI DE LA LO LE IL PER CON EUR EURO CAUSALE DATA VALUTA IMPORTO BONIFICO SEPA ISTANTANEO ITALIA ROMA MILANO VOSTRO VOSTRA FAVORE DISPOSTO CONTO CORRENTE CARTA NOTPROVIDED INFO RIF CRO TRN IBAN BIC SCT DEBITORE CREDITORE ORDINANTE BENEFICIARIO ORDINE COMMISSIONI SPESE NOTE NOME'.split(' '));

const M0 = '\u0001', M1 = '\u0002', MS = '\u0003';
const segna = (k, orig, nuovo) => `${M0}${k}${MS}${orig}${MS}${nuovo}${M1}`;
// sostituisce solo fuori dai segni già messi
const fuori = (t, re, f) => t.split(new RegExp(`(${M0}[^${M1}]*${M1})`)).map((p, i) => i % 2 ? p : p.replace(re, f)).join('');
const PAROLA = "[A-Za-zÀ-ÖØ-öø-ÿ'’]{2,}";

KL.pulitore = (op = {}) => {
  const on = (k) => !op.tipi || op.tipi[k] !== false; const persone = new Map(); const tieni = new Set(op.tieni || []);
  const parole = (op.parole || []).map(spazi).filter(p => p.length > 1).sort((a, b) => b.length - a.length);
  const persona = (n) => { const k = chiaveNome(n); if (!persone.has(k)) persone.set(k, {chiave: k, nome: spazi(n), n: persone.size + 1, volte: 0}); const p = persone.get(k); p.volte++; return p; };
  const mask = (n) => { const k = chiaveNome(n); if (!k) return n; const p = persona(n); return tieni.has(k) ? n : segna('persone', n, 'Persona ' + p.n); };
  const taglia = (s) => { const w = s.split(/\s+/), r = []; for (const x of w) { const u = x.toUpperCase().replace(/[^A-ZÀ-Ü'’]/g, ''); if (!u || /\d/.test(x) || (SCARTI.has(u) && r.length && !/^(DI|DE|DEL|DELLA|LO|LA|DA|DEI)$/.test(u))) break; if (NEUTRE.has(u) && r.length >= 2) break; r.push(x); if (r.length === 4) break; } while (r.length && SCARTI.has(r[r.length - 1].toUpperCase())) r.pop(); return r.join(' '); };
  const riga = (r) => {
    let t = spazi(r.testo); const orig = t;
    if (on('lavoro') && r.importo > 0 && STIP.test(t)) t = segna('lavoro', t, 'Accredito stipendio');
    else {
      const persone1 = /persona|friend|contatto|p2p/i.test(r.tipo || ''), negozio = /negozio|shop|merchant|card.?payment|carta/i.test(r.tipo || '');
      const bon = persone1 || /BONIFIC|FAVORE DI|ORDINANTE|BENEF/i.test(orig) || (!negozio && BONIFICO.test(orig));
      if (on('causali') && bon) t = t.replace(/((?:CAUSALE|INFO(?:RMAZIONI)?|NOTE?|MOTIVO)\s*[:.]\s*)(.+?)(?=\s(?:BENEF|ORDINANTE|IBAN|A FAVORE|TRN|CRO|DATA |IMPORTO|COMMISSION|BIC)|$)/i, (m, pre, c) => { const te = c.split(/[^A-Za-zÀ-ÿ]+/).filter(x => NEUTRE.has(x.toUpperCase())); return pre + segna('causali', c, te.length ? Array.from(new Set(te.map(x => x.toLowerCase()))).join(' ') : ''); });
      if (on('iban')) { t = t.split(new RegExp(`(${M0}[^${M1}]*${M1})`)).map((p, i) => { if (i % 2) return p; const f = trovaIban(p); for (let j = f.length - 1; j >= 0; j--) { const [a, b] = f[j]; p = p.slice(0, a).replace(/\bIBAN[ :]*$/i, '') + segna('iban', p.slice(a, b).trim(), '[IBAN]') + (p[b - 1] === ' ' ? ' ' : '') + p.slice(b); } return p; }).join(''); }
      if (on('contatti')) { t = fuori(t, /[\w.+-]+@[\w.-]*/g, m => segna('contatti', m, '[email]')); }
      if (on('cf')) t = fuori(t, /\b[A-Z]{6}[0-9L-NP-V]{2}[ABCDEHLMPRST][0-9L-NP-V]{2}[A-Z][0-9L-NP-V]{3}[A-Z]\b/gi, m => segna('cf', m, '[codice fiscale]'));
      if (on('carte')) {
        t = fuori(t, /\b\d{4}([ -])\d{4}\1\d{4}\1\d{4}\b/g, m => segna('carte', m, '[carta]'));
        t = fuori(t, /\b\d(?:[ -]?\d){12,18}\b/g, m => luhn(m.replace(/\D/g, '')) ? segna('carte', m, '[carta]') : m);
        t = fuori(t, /(?:\b(?:CARTA|CARD|CARTE)\b[ .:n°N]*)?(?:\d{4,6}[ ]?)?[*•xX]{2,}[ -]?\d{2,4}\b|\bCARTA\s*(?:N\.?\s*)?\*?\d{4}\b/gi, m => segna('carte', m, '[carta]'));
      }
      if (on('contatti')) t = fuori(t, /(?:\+39|0039)[ ]?\d(?:[ .]?\d){7,10}\b|\b3\d{2}[ ./-]?\d{3}[ .]?\d{3,4}\b/g, m => segna('contatti', m, '[telefono]'));
      if (on('indirizzi')) t = fuori(t, /\b(?:VIA|VIALE|V\.LE|PIAZZA|P\.ZZA|PIAZZALE|CORSO|C\.SO|LARGO|VICOLO|STRADA|CONTRADA|LOCALIT[AÀ])\s+[A-Za-zÀ-ÿ'’. ]{2,40}?[ ,]+(?:N\.?\s*)?\d{1,4}(?:\/?[A-Z])?\b(?:[ ,-]+\d{5}\b)?/gi, m => segna('indirizzi', m, '[indirizzo]'));
      if (parole.length && on('parole')) parole.forEach(p => { t = fuori(t, new RegExp('(?<![A-Za-zÀ-ÿ])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + '(?![A-Za-zÀ-ÿ])', 'gi'), m => segna('parole', m, '[tolto]')); });
      if (on('persone') && !bon && !negozio && r.nome && !AZIENDA.test(r.nome) && /^[^\d]+$/.test(r.nome) && !/^(da|dal|dai|dalla)\s/i.test(r.nome)) {
        const w = r.nome.toUpperCase().split(/\s+/); if (w.length >= 2 && w.length <= 4 && w.some(x => NOMI.has(x))) t = fuori(t, new RegExp(spazi(r.nome).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), m => mask(m));
      }
      if (on('persone') && bon) {
        if (r.nome && !AZIENDA.test(r.nome) && r.nome.split(/\s+/).length <= 5 && !/\d/.test(r.nome)) { const n = spazi(r.nome); t = fuori(t, new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), m => mask(m)); }
        t = fuori(t, new RegExp(`((?:A FAVORE DI|A VOSTRO FAVORE DA|BENEFICIARIO|BENEF\\.?|ORDINANTE|ORD\\.|DA PARTE DI|A NOME DI|INTESTAT\\w+(?: A)?|PER CONTO DI|DISPOSTO DA|INVIATO A|RICEVUTO DA|MITTENTE|DEBITORE|CREDITORE|NOME|BONIFICO (?:ISTANTANEO |SEPA )?(?:A(?! FAVORE| VOSTRO)|DA|PER)|(?:^|· )A|(?:^|· )DA|TO|FROM)\\s*:?\\s+)((?:${PAROLA}[ .]*){2,5})`, 'gi'),
          (m, pre, n) => { const x = taglia(n); return x.split(' ').length >= 2 && !AZIENDA.test(x) && !x.split(' ').every(w => NEUTRE.has(w.toUpperCase())) ? pre + mask(x) + n.slice(x.length) : m; });
        t = fuori(t, new RegExp(`${PAROLA}(?: ${PAROLA})+`, 'g'), (m) => {
          const w = m.split(' '), U = w.map(x => x.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')); const out = []; let i = 0;
          const buono = (j) => j >= 0 && j < w.length && U[j].length > 1 && !NEUTRE.has(U[j]) && !SCARTI.has(U[j]) && !AZIENDA.test(U[j]) && !BONIFICO.test(U[j]);
          while (i < w.length) {
            if (NOMI.has(U[i]) && (buono(i + 1) || /^(DI|DE|DEL|DELLA|D'|LO|LA)$/.test(U[i + 1] || '') && buono(i + 2))) { let e = i + 1; while (e < w.length && (NOMI.has(U[e]) || /^(DI|DE|DEL|DELLA|LO|LA)$/.test(U[e])) && buono(e + 1)) e++; out.push(mask(w.slice(i, e + 1).join(' '))); i = e + 1; }
            else if (buono(i) && NOMI.has(U[i + 1]) && !NOMI.has(U[i])) { let e = i + 1; while (NOMI.has(U[e + 1])) e++; out.push(mask(w.slice(i, e + 1).join(' '))); i = e + 1; }
            else { out.push(w[i]); i++; }
          }
          return out.join(' ');
        });
      }
      if (on('persone')) { // professionisti e utenti PayPal con nome e cognome
        t = fuori(t, /\b(DOTT\.?\s?(?:SSA)?\.?|DR\.?(?:SSA)?|AVV\.?|ING\.?)\s+([A-Za-zÀ-ÿ'’]+(?:\s[A-Za-zÀ-ÿ'’]+){0,2})/gi, (m, a, n) => n.split(' ').some(w => NOMI.has(w.toUpperCase())) ? a + ' ' + mask(n) : m);
        t = fuori(t, /(PAYPAL ?\*\s?)([a-z]+)[._-]([a-z]+)\b/gi, (m, a, x, y) => NOMI.has(x.toUpperCase()) || NOMI.has(y.toUpperCase()) ? a + mask(x + ' ' + y) : m);
      }
      if (on('codici')) {
        t = fuori(t, /\b(?:CRO|TRN|IDENTIFICATIVO|ID|RIF(?:ERIMENTO)?|MANDATO|MND|E2E|END.?TO.?END|COD(?:ICE)?\.?\s*(?:AUT|DISP|CRED|MAND)\w*|N(?:UM|R)?\.?\s*(?:OP|DISP|PRATICA|CONTRATTO|ORDINE)\w*|SIA|BIC|SWIFT|PRATICA|CONTRATTO)\b[\s.:=#°-]*(?=[A-Z0-9/-]*\d)[A-Z0-9/-]{4,}/gi, m => segna('codici', m, ''));
        t = fuori(t, /\*\d{2,4}\/\d{4,}(?:\/\d{1,4})?|\b\d{2,4}\/\d{5,}(?:\/\d{1,4})?\b|(?<![\d,.])\b\d{7,}\b(?![,.]\d)|\b(?=[A-Z0-9]*\d[A-Z0-9]*\d[A-Z0-9]*\d[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{10,}\b/g, m => segna('codici', m, ''));
        t = fuori(t, /\bNOTPROVIDED\b/gi, m => segna('codici', m, ''));
      }
    }
    const seg = t.split(new RegExp(`${M0}([^${M1}]*)${M1}`)).map((p, i) => { if (i % 2 === 0) return p ? {t: p} : null; const [k, o, n] = p.split(MS); return {k, o, t: n}; }).filter(Boolean);
    const tolti = seg.filter(s => s.k); const testo = spazi(seg.map(s => s.t).join('').replace(/\s*[·|]\s*(?=[·|]|$)/g, ' ').replace(/(^|\s)[-:;,./]+(?=\s|$)/g, ' ').replace(/\s+([,.;:])/g, '$1'));
    return {...r, originale: orig, testo: testo || 'Movimento', seg, tolti};
  };
  return {righe: (rr) => rr.map(riga), persone};
};
// controllo finale sul risultato: quante informazioni riconoscibili sono rimaste
KL.residui = (testi) => testi.reduce((n, t) => n + trovaIban(t).length + (t.match(/[\w.+-]+@[\w-]+\.\w+/g) || []).length + (t.match(/\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi) || []).length + (t.match(/(?:\+39|0039)\s?\d{8,}/g) || []).length, 0);

// ───────── Classificazione: prima quello che la famiglia ha già deciso, poi regole generali ─────────
const RUMORE = /SDD CORE\s*-?\s*RICHIESTA INCASSO SEPA|BONIFICO( SEPA| ISTANTANEO)*( A VS\.? FAVORE| A VOSTRO FAVORE| A FAVORE DI| DISPOSTO DA| DA| A)?|\*?\d{4}-\d{2}-\d{2}\*?|\b(?=[A-Z]*\d)[A-Z0-9]{8,}\b|OPERAZIONE POS( EUROZONA)?|PAGAMENT[OI] (PAGOBANCOMAT|POS|CARTA|E.?COMMERCE)|PAGOBANCOMAT|ACQUISTO (CARTA|POS|ONLINE)|ADDEBITO (DIRETTO|SDD|SEPA)( DISPOSTO A FAVORE DI)?|SEPA DD|\bDEL\b \d+[./]\d+([./]\d+)?|\d{1,2}:\d{2}(:\d{2})?|CARTA \*?\d+|\[[^\]]*\]|PAYPAL ?\*|SUMUP ?\*?|NEXI ?\*?|\bSATISPAY\b(?= )|\b(ITA|IRL|LUX|NLD|GBR|DEU|FRA|ROMA|RM)\b|[^A-ZÀ-Ü&.' ]|\b[A-Z]?\d+\b/g;
KL.chiave = (t) => { const w = String(t || '').toUpperCase().replace(RUMORE, ' ').replace(/[.' ]+/g, ' ').trim().split(' ').filter(x => x.length > 1); return w.slice(0, 2).join(' '); };
const SPLIT = 'Vinted (metà adulti)';
KL.impara = (movimenti) => {
  const m = new Map(), uno = new Map(); const add = (mm, k, r) => { if (!k || k.length < 3) return; const o = mm.get(k) || new Map(); const v = [r.tipo, r.kakebo || '', r.sottocategoria, r.bambini, r.esercente].join('\u0001'); o.set(v, (o.get(v) || 0) + 1); mm.set(k, o); };
  movimenti.forEach(r => { if (r.nota === 'Stima' || /stima/i.test(r.fonte) || r.tipo === 'Escluso (rimborsato)') return; const s = +r.importo > 0 ? '+' : '-'; const k = KL.chiave(r.descrizione); add(m, s + k, r); add(uno, s + k.split(' ')[0], r); });
  const scegli = (mm, soglia) => { const out = new Map(); mm.forEach((o, k) => { const a = Array.from(o).sort((x, y) => y[1] - x[1]), tot = a.reduce((s, x) => s + x[1], 0); if (a[0][1] / tot >= soglia) { const [tipo, kakebo, sottocategoria, bambini, esercente] = a[0][0].split('\u0001'); out.set(k, {tipo, kakebo, sottocategoria, bambini, esercente, n: tot}); } }); return out; };
  const st = new Map(); movimenti.forEach(r => { if (r.tipo === 'Entrata' && /^stipendio/i.test(r.sottocategoria)) { const a = st.get(r.sottocategoria) || []; a.push(+r.importo); st.set(r.sottocategoria, a); } });
  const stipendi = Array.from(st).map(([sottocategoria, a]) => ({sottocategoria, mediana: a.sort((x, y) => x - y)[Math.floor(a.length / 2)]}));
  const VAGHE = new Set('NEGOZIO RICEVUTO ADDEBITO COFFEE SWEET HAPPY EASY PICCOLA TUTTO FRATELLI SORELLE DISCOUNT WORLDPAY ZETTLE FORZA CENTRO NUOVA NUOVO CASA GRAND GRAN BELLA SAN SANTA SHOP STORE MARKET ITALIA GRUPPO DOLCE'.split(' '));
  return {stipendi, due: scegli(m, 0.45), uno: new Map(Array.from(scegli(uno, 0.9)).filter(([k, v]) => v.n >= 3 && k.length > 4 && !VAGHE.has(k.slice(1)))), split: movimenti.some(r => r.sottocategoria === SPLIT)};
};
const S = 'Sopravvivenza', C = 'Cultura e tempo libero', X = 'Extra e imprevisti', P = 'Piaceri e svago';
const REGOLE = [
  [/PRELEVAMENTO|PRELIEVO|\bATM\b/, 'Uscita non dettagliata', '', 'Prelievi contanti'], [/RICARICA (CARTA )?PREPAGATA/, 'Giroconto', '', 'Giroconto verso Carta prepagata'], [/AMERICAN EXPRESS|\bAMEX\b|(ADDEBITO|SALDO|PAGAMENTO|ESTRATTO CONTO|UTILIZZ\w+).{0,20}CARTA DI CREDITO|ADDEBITO.{0,20}(NEXI|CARTASI)/, 'Giroconto', '', 'Giroconto verso Carta di credito'], [/RICARICA SATISPAY|SATISPAY.*(RICARIC|EUROPE)/, 'Giroconto', '', 'Giroconto verso Satispay'],
  [/\bPAC\b|PIANO DI ACCUMULO|FONDI COMUNI|SOTTOSCRIZIONE FOND/, 'Giroconto', '', 'Risparmio / PAC'], [/COMMISSION|CANONE MENSILE|IMPOSTA DI BOLLO|INTERESSI E COMPETENZE|QUOTA ASSOCIATIVA/, 'Uscita', S, 'Spese bancarie'],
  [/RATA MUTUO|ADDEBITO MUTUO|AFFITTO|CANONE LOCAZIONE/, 'Uscita', S, 'Mutuo o affitto'], [/CONDOMINIO/, 'Uscita', S, 'Condominio'], [/ENEL|SORGENIA|EDISON|\bA2A\b|HERA |IREN|ACEA ENERGIA|PLENITUDE|OCTOPUS|ILLUMIA|ENGIE/, 'Uscita', S, 'Luce e gas'], [/ILIAD|\bTIM\b|VODAFONE|WINDTRE|FASTWEB|HO MOBILE|KENA|VERY MOBILE|POSTEMOBILE|COOPVOCE/, 'Uscita', S, 'Telefonia e internet'],
  [/COFIDIS|FINDOMESTIC|AGOS|COMPASS|PERSONAL CREDIT|YOUNITED/, 'Uscita', S, 'Rate finanziamenti'], [/GENERTEL|PRIMA ASSICURAZIONI|ALLIANZ|UNIPOL|ZURICH|\bAXA\b|VERTI|CONTE\.IT|QUIXA/, 'Uscita', S, 'Assicurazioni'], [/PAGOPA|CBILL|BOLLETTINO|\bMAV\b|F24|AGENZIA ENTRATE|PREVIDENZA SOCIALE|ROMA CAPITALE/, 'Uscita', S, 'Tasse, tributi e PagoPA'],
  [/FARMACIA|PARAFARMACIA|OTTICA|DENTIST|ODONTO|LABORATORIO ANALISI|POLIAMBULATORIO|OSPEDALE/, 'Uscita', S, 'Salute: farmacia e visite'], [/PRENATAL|CHICCO|BIMBO STORE|SERGENT MAJOR|OKAIDI|ORIGINAL MARINES/, 'Uscita', S, 'Bambini: abbigliamento e corredo', 'sì'], [/ASILO|SCUOLA DELL.INFANZIA|MENSA SCOLASTICA|\bRETTA\b/, 'Uscita', S, 'Bambini: scuola, nido e mensa', 'sì'], [/CENTRO ESTIVO|CAMPUS ESTIVO/, 'Uscita', C, 'Bambini: centro estivo', 'sì'], [/TOYS|GIOCATTOLI|LEGO/, 'Uscita', P, 'Bambini: giochi e feste', 'sì'],
  [/JUST ?EAT|GLOVO|DELIVEROO|UBER ?EATS/, 'Uscita', P, 'Cibo a domicilio'], [/CONAD|\bCOOP\b|ESSELUNGA|CARREFOUR|LIDL|EUROSPIN|\bMD\b|PENNY|\bALDI\b|\bPAM\b|PANORAMA|DESPAR|EUROSPAR|INTERSPAR|TIGRE|TODIS|IPERCOOP|\bCRAI\b|NATURASI|FRUTTA|MACELLERIA|PANIFICIO|\bFORNO\b|ALIMENTARI|MINIMARKET|SUPERMERCAT|PEWEX/, 'Uscita', S, 'Spesa alimentare'],
  [/ACQUA.{0,3}SAPONE|TIGOTA|RISPARMIO CASA|\bTEDI\b|PEPCO|FLYING TIGER|FERRAMENTA|BRICO|LEROY MERLIN|IKEA|CASALINGHI/, 'Uscita', S, 'Casa e igiene'], [/\bENI\b|ENILIVE|\bIP\b|\bQ8\b|TAMOIL|\bESSO\b|SHELL|TOTALERG|CARBURANT|DISTRIBUTORE/, 'Uscita', S, 'Auto: carburante'],
  [/TELEPASS|AUTOSTRADE|PEDAGG|PARCHEGG|EASYPARK|TRENITALIA|ITALO|\bATAC\b|\bUBER\b|FREE ?NOW|\bLIME\b/, 'Uscita', S, 'Trasporti, pedaggi e parcheggi'], [/OFFICINA|GOMMIST|AUTORICAMBI|CARROZZERIA|REVISIONE|NORAUTO/, 'Uscita', X, 'Auto: manutenzione e ricambi'], [/LAVANDERIA|LAVASECCO/, 'Uscita', S, 'Casa: lavanderia'],
  [/NETFLIX|DISNEY|SPOTIFY|DAZN|PRIME VIDEO|AMAZON PRIME|NOW TV|APPLE\.COM|ITUNES|GOOGLE ONE|ICLOUD|YOUTUBE|CRUNCHYROLL|CHATGPT|OPENAI|ANTHROPIC|CLAUDE|CANVA|MIDJOURNEY/, 'Uscita', C, 'Abbonamenti digitali'], [/FELTRINELLI|MONDADORI|GIUNTI|LIBRERIA|EDICOLA/, 'Uscita', C, 'Libri e giornali'], [/CINEMA|THE SPACE|TEATRO|MUSEO|TICKETONE|VIVATICKET|CONCERT/, 'Uscita', C, 'Cinema, concerti e musei'], [/PALESTRA|PISCINA|FITNESS|MCFIT|VIRGIN ACTIVE/, 'Uscita', C, 'Sport e benessere'],
  [/FIORI|FIORAIO|BOMBONIER|REGAL/, 'Uscita', X, 'Regali e ricorrenze'], [/MULTA|VERBALE|POLIZIA (MUNICIPALE|LOCALE)/, 'Uscita', X, 'Multe'], [/MC ?DONALD|BURGER|\bKFC\b|OLD WILD WEST|ROADHOUSE|PIZZ|RISTORANT|TRATTORIA|OSTERIA|SUSHI|KEBAB|BRACERIA|\bPOKE\b/, 'Uscita', P, 'Ristoranti, pizzerie e fast food'], [/\bBAR\b|CAFF|\bCAFE\b|PASTICC|GELAT|STARBUCKS|AUTOGRILL/, 'Uscita', P, 'Bar, pasticcerie e gelaterie'],
  [/VINTED|SUBITO\.IT|WALLAPOP/, 'Uscita', P, 'Usato (Vinted e simili)'], [/AMZN|AMAZON/, 'Uscita', P, 'Acquisti online'], [/ZARA|\bH&M\b|\bOVS\b|PRIMARK|BERSHKA|CALZEDONIA|INTIMISSIMI|TEZENIS|YAMAMAY|\bCOIN\b|DECATHLON|FOOT ?LOCKER|ZALANDO|SHEIN|\bTEMU\b|MEDIAWORLD|UNIEURO|EURONICS/, 'Uscita', P, 'Abbigliamento, shopping e altri negozi'], [/PARRUCC|BARBIER|ESTETIC|NAILS|SEPHORA|DOUGLAS|\bKIKO\b/, 'Uscita', P, 'Cura della persona'], [/HOTEL|B&B|BOOKING|AIRBNB|AGRITURISMO|RESIDENCE|CAMPING|RYANAIR|EASYJET|STABILIMENTO BALNEARE/, 'Uscita', P, 'Vacanze e gite']];
const ENTRATE = [[STIP, 'Stipendio'], [/ASSEGNO UNICO|NUOVI NATI|BONUS NIDO/, 'Assegno unico e bonus'], [/BUONI PASTO|WELFARE/, 'Welfare aziendale (buoni pasto e buoni acquisto)'], [/\bINPS\b|730|AGENZIA DELLE ENTRATE/, 'Altre entrate (INPS, rimborsi fiscali)']];
const titolo = (t) => { if (/BONIFIC/i.test(t)) { const c = t.match(/(?:CAUSALE|NOTE?|MOTIVO|INFO\w*)\s*[:.]\s*([a-zà-ü ]{3,40})\s*$/); return c ? 'Bonifico: ' + c[1].trim() : /Persona \d/.test(t) ? 'Bonifico a una persona' : 'Bonifico'; } const w = KL.chiave(t); return w ? w.toLowerCase().replace(/(^|[\s.'])([a-zà-ü])/g, (m, a, b) => a + b.toUpperCase()) : 'Senza nome'; };
// restituisce una o più righe pronte per la pagina
KL.classifica = (r, fonte, mem) => {
  const orig = r.originale || r.testo, U = orig.toUpperCase(), s = r.importo > 0 ? '+' : '-', k = KL.chiave(orig); let c = null, sicuro = true;
  const base = (o) => ({fonte, data: r.data, mese: r.data.slice(0, 7), importo: r.importo, tipo: 'Uscita', kakebo: '', sottocategoria: '', bambini: 'no', verificare: 'no', esercente: titolo(r.testo), descrizione: r.testo, nota: '', mutuo_interessi: '', ...o});
  const mu = U.match(/INT\.?:?\s*(\d{1,4},\d{2})/); const inter = /MUTUO/.test(U) && mu ? mu[1].replace(',', '.') : '';
  if (mem && s === '+' && STIP.test(U) && mem.stipendi.length) { const v = mem.stipendi.slice().sort((a, b) => Math.abs(a.mediana - r.importo) - Math.abs(b.mediana - r.importo))[0]; c = {tipo: 'Entrata', kakebo: '', sottocategoria: v.sottocategoria, bambini: 'no', esercente: 'Stipendio'}; }
  else if (mem) { c = mem.due.get(s + k) || (k ? mem.uno.get(s + k.split(' ')[0]) : null); }
  if (c && /Persona|Stipendio/.test(c.esercente)) c = {...c, esercente: c.esercente};
  if (!c) { if (r.importo > 0) { const e = ENTRATE.find(x => x[0].test(U)); if (e) c = {tipo: 'Entrata', kakebo: '', sottocategoria: e[1], bambini: /ASSEGNO|NATI/.test(U) ? 'sì' : 'no'}; }
    if (!c) { const g = REGOLE.find(x => x[0].test(U)); if (g) c = {tipo: g[1], kakebo: g[2], sottocategoria: g[3], bambini: g[4] || 'no'}; } }
  if (r.importo > 0 && fonte !== 'Conto corrente' && /RICARIC|PAGAMENTO RICEVUTO|GRAZIE|ADDEBITO (IN|SU) (C\/?C|CONTO)|SALDO PRECEDENTE/.test(U)) c = {tipo: 'Giroconto', kakebo: '', sottocategoria: 'Ricarica o saldo della carta', bambini: 'no'};
  if (c && r.importo > 0 && c.tipo === 'Uscita') c = {...c, tipo: 'Rimborso (storno)'};
  if (!c) { sicuro = false; c = r.importo > 0 ? {tipo: 'Entrata', kakebo: '', sottocategoria: 'Regali e rimborsi da amici e parenti', bambini: 'no'} : {tipo: 'Uscita', kakebo: P, sottocategoria: 'Altre piccole spese', bambini: 'no'}; }
  const una = base({tipo: c.tipo, kakebo: c.kakebo, sottocategoria: c.sottocategoria, bambini: c.bambini, esercente: c.esercente && !/^Bonifico – /.test(c.esercente) ? c.esercente : titolo(r.testo), verificare: sicuro ? 'no' : 'sì', mutuo_interessi: inter});
  if (mem && mem.split && /VINTED/.test(U) && r.importo < 0) { const a = Math.round(r.importo * 50) / 100, b = Math.round((r.importo - a) * 100) / 100; return [{...una, importo: a, kakebo: P, sottocategoria: SPLIT, bambini: 'no', verificare: 'no'}, {...una, importo: b, kakebo: S, sottocategoria: 'Bambini: abbigliamento e corredo', bambini: 'sì', verificare: 'no', nota: 'Vinted: metà per i bambini'}]; }
  if (r.welfare > 0 && r.importo < 0) return [una, {...una, importo: r.welfare, tipo: 'Entrata', kakebo: '', sottocategoria: 'Welfare aziendale (buoni pasto e buoni acquisto)', bambini: 'no', verificare: 'no', nota: 'Quota pagata con buoni'}];
  return [una];
};

// le carte spesso esportano le spese in positivo: in quel caso il segno va girato
KL.daGirare = (righe) => righe.length >= 3 && righe.filter(r => r.importo > 0).length / righe.length > 0.8;

// Le categorie da proporre quando la famiglia non ha ancora movimenti
KL.CATEGORIE = [
  ['Uscita', S, ['Mutuo o affitto', 'Spesa alimentare', 'Casa e igiene', 'Luce e gas', 'Telefonia e internet', 'Condominio', 'Assicurazioni', 'Auto: carburante', 'Trasporti, pedaggi e parcheggi', 'Salute: farmacia e visite', 'Salute: terapie', 'Tasse, tributi e PagoPA', 'Rate finanziamenti', 'Spese bancarie', 'Casa: lavanderia', 'Bambini: salute e visite', 'Bambini: abbigliamento e corredo', 'Bambini: scuola, nido e mensa']],
  ['Uscita', C, ['Abbonamenti digitali', 'Libri e giornali', 'Cinema, concerti e musei', 'Sport e benessere', 'Bambini: centro estivo', 'Bambini: corsi e attività']],
  ['Uscita', X, ['Regali e ricorrenze', 'Multe', 'Auto: manutenzione e ricambi', 'Casa: lavori straordinari', 'Altre spese occasionali']],
  ['Uscita', P, ['Ristoranti, pizzerie e fast food', 'Bar, pasticcerie e gelaterie', 'Pranzi e snack al lavoro', 'Cibo a domicilio', 'Abbigliamento, shopping e altri negozi', 'Acquisti online', 'Usato (Vinted e simili)', 'Vacanze e gite', 'Cura della persona', 'Bambini: giochi e feste', 'Altre piccole spese']],
  ['Uscita non dettagliata', '', ['Prelievi contanti']], ['Entrata', '', ['Stipendio', 'Lavoro autonomo', 'Assegno unico e bonus', 'Regali e rimborsi da amici e parenti', 'Altre entrate (INPS, rimborsi fiscali)']],
  ['Giroconto', '', ['Risparmio / PAC', 'Giroconto tra conti di famiglia', 'Giroconto verso Carta di credito', 'Giroconto verso Carta prepagata', 'Giroconto verso Satispay']]
].flatMap(([tipo, kakebo, v]) => v.map(sottocategoria => ({tipo, kakebo, sottocategoria, bambini: /^Bambini|Assegno/.test(sottocategoria) ? 'sì' : 'no'})));
