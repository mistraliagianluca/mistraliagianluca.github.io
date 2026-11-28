// Prezzo "da €X al giorno" per un periodo, letto da src/data/prezzi.json (gli stessi dati del calcolatore del sito).
// Serve al banner delle immagini e al segnaposto {PREZZO} nei testi dei post.

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, config, eData, oraRoma } from './lib.mjs';

const giorno = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function leggiPrezzi() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/prezzi.json'), 'utf8')); } catch { return null; }
}

/**
 * Stagione di un giorno (B, M, A), con le stesse regole del sito (src/lib/site.ts):
 * il periodo che lo contiene; un anno senza periodi usa quelli dell'ultimo anno presente; altrimenti media (M).
 */
function stagioneDi(iso, periodi) {
  const cerca = (d) => periodi.find((p) => String(p.dal).slice(0, 10) <= d && d <= String(p.al).slice(0, 10))?.stagione;
  const s = cerca(iso);
  if (s) return s;
  const anni = periodi.flatMap((p) => [String(p.dal).slice(0, 4), String(p.al).slice(0, 4)]);
  if (anni.length && !anni.includes(iso.slice(0, 4))) {
    const ultimo = anni.sort().at(-1);
    return cerca(ultimo + iso.slice(4)) ?? 'M';
  }
  return 'M';
}

/**
 * Prezzo minimo al giorno per partire nel periodo indicato.
 * - offerta: contano i giorni di partenza scontati (noleggi_dal → noleggi_al), con lo sconto applicato
 * - periodo { dal, al }: i giorni del viaggio proposto nel post
 * - niente: i prossimi 12 mesi
 * @returns {{ prezzo: number, prezzoPieno: number }} prezzo da mostrare e prezzo senza sconto (per il barrato)
 */
export function prezzoNelPeriodo(periodo, offerta) {
  const p = leggiPrezzi();
  if (!p?.prezzoGiorno) return { prezzo: config.prezzoDa, prezzoPieno: config.prezzoDa };
  const periodi = p.periodi || [];
  let dal, al;
  if (offerta && eData(offerta.noleggi_dal) && eData(offerta.noleggi_al)) [dal, al] = [offerta.noleggi_dal, offerta.noleggi_al];
  else if (periodo && eData(periodo.dal) && eData(periodo.al) && periodo.al >= periodo.dal) [dal, al] = [periodo.dal, periodo.al];
  else [dal, al] = [oraRoma().data, giorno(oraRoma().data, 365)];

  let prezzo = Infinity, prezzoPieno = Infinity;
  for (let d = dal, n = 0; d <= al && n < 400; d = giorno(d, 1), n++) {
    const pieno = Number(p.prezzoGiorno[stagioneDi(d, periodi)]);
    if (!pieno) continue;
    const scontato = offerta ? Math.round(pieno * (1 - Number(offerta.sconto) / 100)) : pieno;
    if (scontato < prezzo) { prezzo = scontato; prezzoPieno = pieno; }
  }
  if (!Number.isFinite(prezzo)) return { prezzo: config.prezzoDa, prezzoPieno: config.prezzoDa };
  return { prezzo, prezzoPieno };
}
