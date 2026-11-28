// Prepara la bozza del post e la manda al gruppo Telegram con i pulsanti Pubblica / Rigenera.
// Uso: node automazione/genera.mjs            (lo lancia il job del lunedì o il comando /nuovo)

import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { componiImmagine } from './grafica.mjs';
import { prezzoNelPeriodo } from './prezzi.mjs';
import { trovaSoggetti } from './lib.mjs';
import { AUTO, config, leggiStato, salvaStato, oggiISO, settimanaISO, slug, temiUsati, chiediClaude, creaImmagine, telegram, chatId, spesaDelGiro, spesaDelMese, meseCorrente, controllaBudget, dataIt } from './lib.mjs';

const BOZZE = path.join(AUTO, 'bozze');
const kmInclusi = () => {
  try { return Number(JSON.parse(fs.readFileSync(path.join(AUTO, '..', 'src/data/prezzi.json'), 'utf8')).kmInclusiGiorno) || 0; } catch { return 0; }
};
export const ETICHETTE = { offerta: '🏷 Offerta', evento: '📅 Evento', idea: '🧭 Idea di viaggio' };
const oggi = () => new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Seconda chiamata a Claude, indipendente: cerca sul web ogni fatto su eventi e luoghi. */
async function verifica(contenuto) {
  const { verifica: _, prompt_immagine, rifai_immagine, ...daVerificare } = contenuto;
  const testo = fs.readFileSync(path.join(AUTO, 'verifica.md'), 'utf8')
    .replaceAll('{{OGGI}}', oggi())
    .replaceAll('{{BOZZA}}', JSON.stringify(daVerificare, null, 2));
  const v = await chiediClaude(testo, { ricerche: config.ricercheVerifica ?? 4, finta: () => ({ esito: 'ok', problemi: [], correzione: '', da_controllare: ['le date sul sito del Comune → example.org'], fonti: ['https://example.org/prova'] }) });
  if (!['ok', 'correggi', 'scarta'].includes(v.esito)) v.esito = 'scarta';
  if (!Array.isArray(v.da_controllare)) v.da_controllare = [];
  return v;
}

/**
 * Crea una bozza e la invia su Telegram.
 * @param {object} opz
 * @param {string} [opz.nota]       correzione scritta dal team (rigenera la stessa bozza tenendone conto)
 * @param {object} [opz.precedente] bozza da correggere
 * @param {object} [opz.scartata]  bozza scartata con Rigenera: la nuova deve avere un altro tema e un altro luogo
 * @param {object} [opz.tema]      tema scelto dal team (spunto del radar o sondaggio del lunedì): { titolo, luogo, date, dettagli, fonte }
 * @param {string} [opz.indicazioni] indicazioni del team per una bozza nuova (es. "/nuovo un weekend a Matera")
 * @param {object} [opz.offerta]   offerta appena attivata sul sito, da citare nel post: { nome, sconto, noleggi_dal, noleggi_al, mostra_al, titolo_it }
 */
export async function creaBozza(opz = {}) {
  const prima = spesaDelGiro();
  try {
    return await preparaBozza(opz);
  } catch (e) {
    // Anche un tentativo fallito ha un costo: lo registriamo nel totale del mese
    const stato = leggiStato();
    stato.spesa = { mese: meseCorrente(), dollari: spesaDelMese(stato) + spesaDelGiro() - prima };
    salvaStato(stato);
    throw e;
  }
}

async function preparaBozza({ nota, precedente, scartata, tema, indicazioni, offerta } = {}) {
  // Una correzione resta sullo stesso tema e sulla stessa offerta della bozza da correggere
  tema ??= precedente?.tema;
  offerta ??= precedente?.offerta;
  const stato = leggiStato();
  // Tetto di spesa: oltre il budget del mese non si chiama più l'API fino al mese successivo
  controllaBudget(stato);
  const partenza = spesaDelGiro();
  const SCRITTURA = { ricerche: config.ricercheScrittura ?? 3 };
  const improbabile = settimanaISO() % config.ogniQuanteSettimaneImprobabile === 0;
  const tipo = precedente?.tipo ?? (improbabile ? 'improbabile' : 'reale');
  const link = `${config.sito}/?utm_source=instagram&utm_medium=social`;

  const prompt = (notaPrompt) => fs.readFileSync(path.join(AUTO, 'prompt.md'), 'utf8')
    .replaceAll('{{OGGI}}', oggi())
    .replaceAll('{{KM}}', kmInclusi() ? `${kmInclusi()} km al giorno inclusi, ` : '')
    .replaceAll('{{ORE_MAX}}', String(config.oreMaxDaBari ?? 4))
    .replaceAll('{{LINK}}', link)
    .replaceAll('{{TEMI_USATI}}', [...temiUsati(stato), ...scartati].map((t) => `"${t}"`).join(', ') || 'nessuno')
    .replaceAll('{{TIPO}}', tipo)
    .replaceAll('{{NOTA}}', TEMA + OFFERTA + INDICAZIONI + notaPrompt + (scartata ? SCARTATA : ''));
  const correggi = (contenuto, testo) => `\n## Correzione richiesta\nRiscrivi questa bozza tenendo lo stesso tema e luogo, applicando la correzione: "${testo}".\nSe la correzione non riguarda l'immagine, metti "rifai_immagine": false e lascia invariato "prompt_immagine".\nBozza attuale:\n\`\`\`json\n${JSON.stringify(contenuto, null, 2)}\n\`\`\`\n`;
  const sc = scartata?.contenuto;
  const SCARTATA = sc ? `\n## Proposta scartata dal team\nIl team ha premuto "Rigenera" su questa proposta: «${sc.titolo_it}» (tema: ${sc.tema}; luogo: ${sc.luogo}).\nProponi qualcosa di **completamente diverso**: un altro evento, in un altro luogo. Non riproporre lo stesso evento, la stessa sagra o lo stesso paese, nemmeno con parole diverse.\n` : '';
  const TEMA = tema ? `\n## Tema scelto dal team\nIl post deve parlare di: «${tema.titolo}»${tema.luogo ? ` a ${tema.luogo}` : ''}${tema.date ? ` (${tema.date})` : ''}.${tema.dettagli ? `\nDettagli: ${tema.dettagli}` : ''}${tema.fonte ? `\nFonte trovata: ${tema.fonte} (verifica comunque date e fatti).` : ''}\nNon cambiare tema: ignora la regola sui temi già usati se riguarda questo stesso tema. Se scopri che l'evento non si tiene con quelle date, parla del luogo e della stagione senza date.\n` : '';
  const OFFERTA = offerta ? `\n## Offerta attiva sul sito\nSul sito è appena partita la promo «${offerta.titolo_it}»: −${offerta.sconto}% sui noleggi che iniziano dal ${dataIt(offerta.noleggi_dal)} al ${dataIt(offerta.noleggi_al)}, prenotando entro ${/^(8|11) /.test(dataIt(offerta.mostra_al)) ? "l'" : 'il '}${dataIt(offerta.mostra_al)}. Citala una volta nel post, nell'articolo e nel testo TikTok, in modo chiaro e senza finta urgenza; per il prezzo scontato usa {PREZZO}. Metti "categoria": "offerta".\n` : '';
  const INDICAZIONI = indicazioni ? `\n## Indicazioni del team\n${indicazioni}\n` : '';
  const SENZA_EVENTI = '\n## Attenzione\nQuesta settimana **non citare eventi né date**: scegli un luogo, un borgo o un itinerario e parla della stagione. Ogni fatto deve essere vero e verificabile.\n';

  // Scrittura + verifica indipendente dei fatti. Se la verifica non conferma, si corregge o si cambia tema.
  const scartati = [];
  let cambiatoTema = false;
  let c = await chiediClaude(prompt(precedente && nota ? correggi(precedente.contenuto, nota) : ''), SCRITTURA);
  let v;
  for (let giro = 1; ; giro++) {
    v = await verifica(c);
    console.log(`Verifica ${giro}: ${v.esito}`, v.problemi);
    if (v.esito === 'ok' || giro >= config.tentativiVerifica) break;
    if (v.esito === 'correggi') {
      const prec = c;
      c = await chiediClaude(prompt(correggi(c, v.correzione)), SCRITTURA);
      if (c.rifai_immagine === false) c.prompt_immagine = prec.prompt_immagine;
    } else {
      scartati.push(c.tema);
      cambiatoTema = true;
      c = await chiediClaude(prompt(giro + 1 >= config.tentativiVerifica ? SENZA_EVENTI : ''), SCRITTURA);
    }
  }
  c.verifica = v;
  // Categoria dell'articolo nel Diario: offerta (se c'è una promo collegata), evento (con una data di fine), idea di viaggio
  c.categoria = offerta ? 'offerta' : ['evento', 'idea'].includes(c.categoria) ? c.categoria : c.scadenza ? 'evento' : 'idea';
  // Un articolo "offerta" esce dalla vetrina quando finisce la promo
  if (offerta) c.scadenza = offerta.mostra_al;

  // Prezzo "da €X al giorno" per il periodo del viaggio (o dell'offerta, già scontato): finisce nel banner
  // dell'immagine e al posto del segnaposto {PREZZO} che Claude scrive nei testi
  const prezzi = { ...prezzoNelPeriodo(c.periodo_viaggio, offerta), offerta };
  for (const k of ['post_it', 'post_en', 'articolo_it', 'articolo_en', 'estratto_it', 'estratto_en', 'tiktok']) {
    if (typeof c[k] === 'string') c[k] = c[k].replaceAll('{PREZZO}', `€${prezzi.prezzo}`);
  }
  c.prezzo = prezzi.prezzo;

  const id = `${oggiISO()}-${slug(c.chiave || c.titolo_it)}`;
  const dir = path.join(BOZZE, id);
  fs.mkdirSync(dir, { recursive: true });

  // Foto di Gemini senza scritte (base.jpg), poi la stessa con logo e banner in italiano e in inglese (grafica.mjs).
  // Se la grafica non riesce si usa la foto senza banner, e la bozza lo dice.
  const base = path.join(dir, 'base.jpg');
  const basePrec = precedente && (precedente.base ?? precedente.immagine);
  if (precedente && !cambiatoTema && c.rifai_immagine === false && basePrec && fs.existsSync(basePrec)) {
    fs.copyFileSync(basePrec, base);
  } else {
    await creaImmagine(c.prompt_immagine, base);
  }
  // Dove sono camper e punti importanti (Gemini), per mettere logo e bollino negli spazi liberi
  const zone = await trovaSoggetti(base);
  const immagini = {};
  let conBanner = true;
  for (const l of ['it', 'en']) {
    immagini[l] = path.join(dir, `immagine-${l}.jpg`);
    if (!(await componiImmagine(base, immagini[l], prezzi, l, zone))) { fs.copyFileSync(base, immagini[l]); conBanner = false; }
  }
  // Sui social il pubblico è soprattutto straniero: l'immagine della bozza (e dei post) è quella in inglese
  const immagine = immagini.en;

  // Telegram accetta al massimo 64 byte nei dati dei pulsanti: usiamo un codice corto al posto dell'id
  const codice = crypto.createHash('sha1').update(id).digest('hex').slice(0, 10);
  const bozza = { id, codice, tipo, creata: new Date().toISOString(), contenuto: c, base, immagini, immagine, ...(tema ? { tema } : {}), ...(offerta ? { offerta } : {}) };
  fs.writeFileSync(path.join(dir, 'bozza.json'), JSON.stringify(bozza, null, 2));

  // Anteprima su Telegram. La didascalia di una foto ha un limite di 1024 caratteri:
  // se il testo è più lungo, la foto porta titolo e istruzioni e il testo completo arriva subito sotto.
  const fonti = (c.verifica.fonti || []).slice(0, 3);
  const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  const esitoVerifica = c.verifica.esito === 'ok'
    ? `🔎 Fatti verificati su: ${fonti.map(dominio).join(', ') || 'fonti web'}`
    : `⚠️ VERIFICA NON SUPERATA, non pubblicare senza controllare:\n${(c.verifica.problemi || []).map((p) => '• ' + p).join('\n')}`;
  const costo = spesaDelGiro() - partenza;
  const delMese = spesaDelMese(stato) + costo;
  const riga$ = `💰 Costo di questa bozza: circa $${costo.toFixed(2)} · nel mese: $${delMese.toFixed(2)} su $${config.budgetMensileDollari ?? 15}`;
  // Il post va prima in inglese (pubblico soprattutto straniero), poi in italiano
  const testo = [`🇬🇧 ${c.post_en}`, '', `🇮🇹 ${c.post_it}`, '', c.hashtag.map((h) => '#' + h).join(' '), '', esitoVerifica, ...fonti, '', riga$].join('\n');
  const testa = `${c.verifica.esito === 'ok' ? '📝' : '⚠️'} Bozza${tipo === 'improbabile' ? ' (immagine improbabile)' : ''} · ${ETICHETTE[c.categoria]}\n«${c.titolo_en}»\n«${c.titolo_it}»${c.durata ? `\n🗓 ${c.durata}` : ''}\n🏷 Bollino: da €${prezzi.prezzo} al giorno${offerta ? ` (−${offerta.sconto}%)` : ''}${conBanner ? (zone?.camper ? '' : ' · posizione scelta senza AI') : ' · ⚠️ grafica non riuscita: immagine senza logo'}`;
  const coda = 'Per correggere: rispondi al messaggio 💬 qui sotto.';
  const intera = [testa, '', testo, '', coda].join('\n');
  const staInFoto = intera.length <= 1024 && c.verifica.esito === 'ok';
  const msg = await telegram('sendPhoto', {
    chat_id: chatId(),
    caption: staInFoto ? intera : [testa, '', 'Testo completo nel messaggio qui sotto.', '', coda].join('\n'),
    reply_markup: { inline_keyboard: [[{ text: '✅ Pubblica', callback_data: `pub:${codice}` }, { text: '🔄 Rigenera', callback_data: `rig:${codice}` }]] },
  }, immagine);
  let testoId = null;
  if (!staInFoto) {
    const t = await telegram('sendMessage', { chat_id: chatId(), text: testo.slice(0, 4096), reply_parameters: { message_id: msg.message_id } });
    testoId = t.message_id;
  }

  // Messaggio di dialogo: il team risponde qui (invece che alla bozza) e trova cosa controllare prima di pubblicare
  const controlli = [...(c.verifica.da_controllare || []).slice(0, 3), "l'immagine: il camper è il Kentucky, la scena è realistica (niente camper su alberi, tetti o in acqua), il bollino ha prezzo e date giusti e non copre il camper"];
  const domanda = await telegram('sendMessage', {
    chat_id: chatId(),
    text: [
      c.verifica.esito === 'ok' ? '💬 Che ne pensate?' : '💬 La verifica non è passata: conviene 🔄 Rigenera, oppure dite qui cosa cambiare.',
      'Rispondete a questo messaggio per chiedere modifiche (es. "tono più ironico", "rifai l\'immagine al tramonto").',
      '',
      'Prima di pubblicare controllate:',
      ...controlli.map((x) => '• ' + x),
    ].join('\n'),
    reply_parameters: { message_id: msg.message_id },
  });

  // Chiude i pulsanti della bozza precedente, se c'era
  if (stato.bozza?.messageId && stato.bozza.id !== id) {
    await telegram('editMessageReplyMarkup', { chat_id: chatId(), message_id: stato.bozza.messageId, reply_markup: { inline_keyboard: [] } }).catch(() => {});
  }

  stato.bozza = { id, codice, messageId: msg.message_id, testoId, domandaId: domanda.message_id, creata: bozza.creata, promemoria: false };
  stato.spesa = { mese: meseCorrente(), dollari: delMese };
  stato.storico = [...(stato.storico || []), { id, tema: c.tema, luogo: c.luogo, data: oggiISO() }].slice(-30);
  salvaStato(stato);
  console.log(`Bozza ${id} inviata su Telegram.`);
  return bozza;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const ultima = leggiStato().storico?.at(-1);
  if (process.env.UNA_AL_GIORNO === '1' && ultima?.data === oggiISO()) {
    console.log(`Oggi c'è già una bozza (${ultima.id}): non ne preparo un'altra.`);
    process.exit(0);
  }
  creaBozza().catch(async (e) => {
    console.error(e);
    await telegram('sendMessage', { chat_id: chatId(), text: `⚠️ Non sono riuscito a preparare il post: ${e.message.slice(0, 300)}` }).catch(() => {});
    process.exit(1);
  });
}
