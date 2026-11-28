// Correzione UNA TANTUM dei dati del sito (novembre 2026). Lavora sui file di src/data al loro posto,
// senza toccare quello che hai cambiato dal pannello:
//   1-3. corregge extra, preparazione e domande frequenti;
//   4.   divide i dati in un file per sezione del pannello (coperture, foto, bordo, faq), spostando i valori così come sono.
// Uso, dalla cartella del repository:
//   node aggiorna-dati-una-volta.mjs && rm aggiorna-dati-una-volta.mjs
// Si può lanciare più volte: se i dati sono già divisi non fa niente.

import fs from 'node:fs';

const P = 'src/data/prezzi.json', I = 'src/data/info.json';
// Già fatto (i file sono già divisi): niente da cambiare
if (fs.existsSync('src/data/faq.json')) {
  console.log('Niente da cambiare: i dati erano già aggiornati.');
  process.exit(0);
}
const prezzi = JSON.parse(fs.readFileSync(P, 'utf8'));
const info = JSON.parse(fs.readFileSync(I, 'utf8'));
const fatto = [];

// 1. Extra: unità di prezzo (a persona, a letto, a tratta) e nomi senza l'unità scritta tra parentesi
const pulisci = (s) => String(s).replace(/\s*\((per letto|per persona|per bed|per person|andata o ritorno|andata e ritorno|pick-up or drop-off|pick-up and drop-off)\)\s*$/i, '').trim();
for (const e of prezzi.extra) {
  const testo = `${e.id} ${e.it} ${e.en}`.toLowerCase();
  const unita = e.unita ?? (/persona|person/.test(testo) ? 'persona' : /letto|bed/.test(testo) ? 'letto' : /transfer|aeroporto|airport/.test(testo) ? 'tratta' : 'noleggio');
  if (e.unita !== unita) { e.unita = unita; fatto.push(`extra ${e.id}: prezzo ${unita === 'noleggio' ? 'a noleggio' : 'a ' + unita}`); }
  for (const l of ['it', 'en']) { const n = pulisci(e[l]); if (n !== e[l]) { e[l] = n; fatto.push(`extra ${e.id}: nome ${l} → "${n}"`); } }
}
// Note interne superate
prezzi._servizio = 'Quota obbligatoria, una volta per noleggio (confermata €200).';
prezzi._piani = 'Supplemento al giorno, cauzione e franchigia di ogni piano: si modificano dal pannello.';
prezzi._extra = 'Extra facoltativi: "unita" dice se il prezzo è a noleggio, a persona, a letto o a tratta.';

// 2. Preparazione: pastiglie per il WC
const sost = { 'Prodotti chimici per il WC': 'Pastiglie per il WC', 'Toilet chemicals': 'Toilet tablets' };
for (const l of ['it', 'en']) info.preparazione[l] = info.preparazione[l].map((v) => {
  if (sost[v]) { fatto.push(`preparazione ${l}: "${sost[v]}"`); return sost[v]; }
  return v;
});

// 3. Domande frequenti
const eur = (n, sep = '.') => '€' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
const piano = (id) => prezzi.piani.find((p) => p.id === id) ?? {};
const km = prezzi.kmInclusiGiorno;
const kmExtra = String(prezzi.prezzoKmExtra).replace('.', ',');
const risposte = [
  [/patente/i, ['Che patente serve?', 'Serve la patente B e almeno 21 anni di età.'], ['Which licence do I need?', 'A standard car licence (category B) and a minimum age of 21.']],
  [/cauzione/i, ['Quanto è la cauzione?', `${eur(piano('basic').cauzione)} con il piano Basic, ${eur(piano('plus').cauzione)} con Plus e ${eur(piano('premium').cauzione)} con Premium. Viene pre-autorizzata sulla carta tramite Stripe, cioè bloccata e non addebitata, e sbloccata alla riconsegna se il camper torna senza danni.`],
    ['How much is the deposit?', `${eur(piano('basic').cauzione, ',')} with the Basic plan, ${eur(piano('plus').cauzione, ',')} with Plus and ${eur(piano('premium').cauzione, ',')} with Premium. It is pre-authorised on your card via Stripe (blocked, not charged) and released at drop-off if the camper comes back undamaged.`]],
  [/km/i, ['Ci sono km inclusi?', km ? `Sì, ${km} km al giorno inclusi. Oltre, ogni km costa €${kmExtra}.` : `Ogni km costa €${kmExtra}.`],
    ['Are kilometres included?', km ? `Yes, ${km} km per day are included. Beyond that, each km costs €${kmExtra.replace(',', '.')}.` : `Each km costs €${kmExtra.replace(',', '.')}.`]],
  [/cancell/i, ['Posso cancellare?', 'Sì, puoi cancellare la prenotazione fino a 30 giorni prima della partenza.'], ['Can I cancel?', 'Yes, you can cancel your booking up to 30 days before departure.']],
];
for (const [re, it, en] of risposte) {
  const f = info.faq.find((x) => re.test(x.it[0]));
  if (!f) continue;
  if (f.it[1] !== it[1] || f.en[1] !== en[1]) { f.it = it; f.en = en; fatto.push(`FAQ "${it[0]}"`); }
}
const nuove = [
  [/paga/i, ['Come si paga?', 'Tutto online con carta, tramite Stripe: noleggio, extra e cauzione.'], ['How do I pay?', 'Everything online by card, via Stripe: rental, extras and deposit.']],
  [/altrove|consegna/i, ['Potete consegnare il camper altrove?', 'Solo in aeroporto, con il servizio transfer tra gli extra. Per altre esigenze scrivici su WhatsApp.'], ['Can you deliver the camper elsewhere?', 'Only at the airport, with the transfer service among the extras. For anything else, message us on WhatsApp.']],
];
for (const [re, it, en] of nuove) {
  if (!info.faq.some((x) => re.test(x.it[0]))) { info.faq.push({ it, en }); fatto.push(`FAQ nuova "${it[0]}"`); }
}

// 4. Un file per sezione del pannello. I valori vengono spostati così come sono; un file già creato non viene toccato.
const scrivi = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
function sposta(da, verso, chiavi, intestazione, trasforma = (o) => o) {
  const f = `src/data/${verso}.json`;
  if (fs.existsSync(f)) return;
  const nuovo = { _leggimi: intestazione };
  for (const k of chiavi) if (k in da) { nuovo[k] = da[k]; delete da[k]; }
  scrivi(f, trasforma(nuovo));
  fatto.push(`creato ${f} (${chiavi.filter((k) => k in nuovo).join(', ')})`);
}
const nota = 'Si modifica dal pannello www.mistralia.co/admin';
sposta(prezzi, 'coperture', ['piani', '_piani', 'servizio', '_servizio', 'extra', '_extra'], `Piani di copertura, quota obbligatoria ed extra facoltativi. ${nota} → Piani ed extra.`);
sposta(info, 'foto', ['fotoApertura', 'fotoAperturaRiserva', '_fotoApertura', 'galleria'], `Foto del sito. ${nota} → Foto.`);
sposta(info, 'bordo', ['kit', 'preparazione', 'riconsegna', 'regole'], `Cosa c'è a bordo, preparazione, riconsegna e regole. ${nota} → A bordo.`);
sposta(info, 'faq', ['faq'], `Domande frequenti. ${nota} → FAQ. Una risposta con DA_CONFERMARE non viene mostrata.`,
  (o) => ({ ...o, faq: o.faq.map((f) => (f.it ? { domanda: f.it[0], risposta: f.it[1], question: f.en[0], answer: f.en[1] } : f)) }));
prezzi._leggimi = `Prezzi, stagioni, noleggio minimo e km. ${nota} → Prezzi e stagioni: al salvataggio il sito si aggiorna in circa 2 minuti.`;
info._leggimi = `Contatti, ritiro, calendario e dati dell'azienda. ${nota} → Contatti.`;

fs.writeFileSync(P, JSON.stringify(prezzi, null, 2) + '\n');
fs.writeFileSync(I, JSON.stringify(info, null, 2) + '\n');
console.log(fatto.length ? 'Fatto:\n- ' + fatto.join('\n- ') : 'Niente da cambiare: i dati erano già aggiornati.');
