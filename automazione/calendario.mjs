// Date occupate del camper, lette dai calendari iCal (Google Calendar "Mistralia – occupato", Yescapa, Indie Campers).
//
// I link sono nel GitHub Secret CALENDARIO_ICS, uno per riga. Sono link segreti: chi li ha vede le prenotazioni,
// quindi non vengono MAI scritti nei log (che su un repository pubblico sono pubblici) né nei messaggi.
//
// A ogni giro del bot si scaricano tutti i calendari e si salvano in src/data/occupato.json SOLO i periodi occupati
// (dal giorno di ritiro al giorno di riconsegna, compresi), senza nomi né note. Se l'elenco cambia il sito si ripubblica.
// I giorni liberi tra un noleggio e l'altro (prezzi.json → giorniStacco) li aggiunge il sito, non questo file.
//
// Se un calendario non si legge, il file NON viene toccato (il sito continua a mostrare le ultime date note) e,
// se il problema dura più di ORE_PRIMA_DI_AVVISARE, il bot avvisa una volta nel gruppo; avvisa anche quando torna a posto.
//
// Con PROVA=1 non si scarica niente: le righe di CALENDARIO_ICS possono essere percorsi di file .ics locali.

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, AUTO, PROVA, scrivi, oraRoma } from './lib.mjs';

const FILE = path.join(ROOT, 'src/data/occupato.json');
const ORE_PRIMA_DI_AVVISARE = 1;
const GIORNI_PASSATI = 14;   // i noleggi finiti da più di così non servono più
const MESI_FUTURI = 24;      // oltre non si guarda

/** Nome leggibile di un calendario, senza mai mostrare il link. */
function nomeFonte(riga, i) {
  if (/google\./i.test(riga)) return 'Google Calendar';
  if (/yescapa/i.test(riga)) return 'Yescapa';
  if (/indie/i.test(riga)) return 'Indie Campers';
  return `calendario ${i + 1}`;
}

/** Righe del secret: link https (in PROVA invece solo file .ics locali). */
export function fontiCalendario(valore = process.env.CALENDARIO_ICS ?? '') {
  return valore.split(/\r?\n/).map((r) => r.trim()).filter(Boolean)
    .map((riga, i) => ({ riga, nome: nomeFonte(riga, i) }))
    .filter((f) => (PROVA ? fs.existsSync(f.riga) : /^https?:\/\//i.test(f.riga))); // in PROVA solo file locali, nessun link
}

async function scarica(f) {
  if (!/^https?:\/\//i.test(f.riga)) return fs.readFileSync(f.riga, 'utf8');
  let r;
  try {
    r = await fetch(f.riga, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mistralia-bot (calendario disponibilita)' } });
  } catch {
    throw new Error(`${f.nome}: non raggiungibile`); // il messaggio originale potrebbe contenere il link
  }
  if (!r.ok) throw new Error(`${f.nome}: risposta ${r.status}${r.status === 404 ? ' (link sbagliato o calendario cancellato)' : ''}`);
  const testo = await r.text();
  if (!testo.includes('BEGIN:VCALENDAR')) throw new Error(`${f.nome}: il link non è un calendario iCal`);
  return testo;
}

// ---------- lettura del formato iCal (RFC 5545), solo quello che serve ----------
const piu = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const romaISO = (d) => oraRoma(d).data;

/** Valore di una proprietà iCal → { data: 'AAAA-MM-GG', soloData, mezzanotte }. */
function leggiData(prop) {
  if (!prop) return null;
  const v = prop.valore;
  let m = v.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return { data: `${m[1]}-${m[2]}-${m[3]}`, soloData: true };
  m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return null;
  if (m[7]) { // ora UTC → data italiana
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
    const r = oraRoma(d);
    return { data: r.data, soloData: false, mezzanotte: r.r.getHours() === 0 && r.r.getMinutes() === 0 };
  }
  // ora locale (con o senza TZID): conta la data scritta
  return { data: `${m[1]}-${m[2]}-${m[3]}`, soloData: false, mezzanotte: m[4] === '00' && m[5] === '00' };
}

/** Testo .ics → periodi { dal, al } (giorni compresi), uno per evento non cancellato. */
export function periodiDaIcs(testo) {
  const righe = testo.replace(/\r?\n[ \t]/g, '').split(/\r?\n/); // le righe lunghe sono spezzate e continuano con uno spazio
  const out = [];
  let ev = null;
  for (const r of righe) {
    if (r === 'BEGIN:VEVENT') { ev = {}; continue; }
    if (r === 'END:VEVENT') {
      if (ev && ev.STATUS?.valore?.toUpperCase() !== 'CANCELLED') {
        const ini = leggiData(ev.DTSTART);
        const fin = leggiData(ev.DTEND);
        if (ini) {
          let al = ini.data;
          // DTEND di un evento "tutto il giorno" è il giorno DOPO l'ultimo; con l'ora conta il giorno, salvo la mezzanotte esatta
          if (fin) al = fin.soloData || fin.mezzanotte ? piu(fin.data, -1) : fin.data;
          if (al < ini.data) al = ini.data;
          out.push({ dal: ini.data, al });
        }
      }
      ev = null;
      continue;
    }
    if (!ev) continue;
    const m = r.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/);
    if (m && ['DTSTART', 'DTEND', 'STATUS'].includes(m[1])) ev[m[1]] = { parametri: m[2], valore: m[3].trim() };
  }
  return out;
}

/** Unisce i periodi che si sovrappongono o si toccano e tiene solo quelli utili (non troppo vecchi né troppo lontani). */
export function unisciPeriodi(periodi, oggi = romaISO(new Date())) {
  const da = piu(oggi, -GIORNI_PASSATI);
  const fine = new Date(oggi + 'T12:00:00Z'); fine.setUTCMonth(fine.getUTCMonth() + MESI_FUTURI);
  const a = fine.toISOString().slice(0, 10);
  const ordinati = periodi.filter((p) => p.al >= da && p.dal <= a).sort((x, y) => x.dal.localeCompare(y.dal));
  const out = [];
  for (const p of ordinati) {
    const ultimo = out.at(-1);
    if (ultimo && p.dal <= piu(ultimo.al, 1)) { if (p.al > ultimo.al) ultimo.al = p.al; } else out.push({ ...p });
  }
  return out;
}

/** Messaggio nel gruppo; un errore di Telegram non deve fermare il giro. */
async function avvisa(testo) {
  try { await scrivi(testo); } catch (e) { console.error('Telegram:', e.message); }
}

function leggiFile() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return null; }
}

/**
 * Un giro: scarica i calendari, aggiorna src/data/occupato.json se le date sono cambiate, gestisce gli avvisi.
 * Modifica `stato.calendario` solo quando cambia la situazione (errore iniziato, avviso mandato, tornato a posto),
 * così non nasce un commit a ogni giro.
 */
export async function aggiornaCalendario(stato) {
  const fonti = fontiCalendario();
  if (!fonti.length) return; // secret non impostato: il sito mostra tutto libero (o le ultime date salvate)

  const errori = [];
  const periodi = [];
  for (const f of fonti) {
    try { periodi.push(...periodiDaIcs(await scarica(f))); } catch (e) { errori.push(e.message); }
  }

  if (errori.length) {
    console.error(`Calendario: ${errori.join(' · ')}`);
    const c = stato.calendario ?? {};
    if (!c.erroreDal) stato.calendario = { erroreDal: new Date().toISOString() };
    else if (!c.avvisato && Date.now() - Date.parse(c.erroreDal) > ORE_PRIMA_DI_AVVISARE * 3.6e6) {
      await avvisa(`⚠️ Calendario delle date occupate: non riesco a leggere ${errori.join(', ')} da più di ${ORE_PRIMA_DI_AVVISARE === 1 ? "un'ora" : `${ORE_PRIMA_DI_AVVISARE} ore`}.\nIl sito mostra le ultime date che conosco. Controllate il link nel secret CALENDARIO_ICS (GitHub → Settings → Secrets and variables → Actions), uno per riga.`);
      stato.calendario = { ...c, avvisato: true };
    }
    return; // con un calendario illeggibile non si toccano le date: meglio vecchie che sbagliate
  }

  if (stato.calendario) {
    if (stato.calendario.avvisato) await avvisa('✅ Calendario delle date occupate di nuovo leggibile: il sito è aggiornato.');
    delete stato.calendario;
  }

  const nuovi = unisciPeriodi(periodi);
  const prima = leggiFile();
  const nomi = fonti.map((f) => f.nome);
  if (prima && JSON.stringify(prima.periodi ?? []) === JSON.stringify(nuovi) && JSON.stringify(prima.calendari ?? []) === JSON.stringify(nomi)) return;

  const r = oraRoma();
  fs.writeFileSync(FILE, JSON.stringify({
    _leggimi: 'File scritto dal bot (automazione/calendario.mjs) leggendo i calendari del secret CALENDARIO_ICS: NON modificarlo a mano. Periodi occupati, dal giorno di ritiro al giorno di riconsegna compresi. Le date si segnano su Google Calendar "Mistralia – occupato".',
    aggiornato: `${r.data} ${String(r.ora).padStart(2, '0')}:${String(r.r.getMinutes()).padStart(2, '0')}`,
    calendari: nomi,
    periodi: nuovi,
  }, null, 2) + '\n');
  console.log(`Calendario: ${nuovi.length} periodi occupati da ${fonti.length} calendari, sito da ripubblicare`);
  if (!fs.existsSync(path.join(AUTO, '.da-pubblicare'))) fs.writeFileSync(path.join(AUTO, '.da-pubblicare'), 'calendario');
}
