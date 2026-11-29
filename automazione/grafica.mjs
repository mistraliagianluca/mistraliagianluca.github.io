// Grafica dei post: sopra la foto creata da Gemini mette il logo Mistralia e un bollino a stella con il prezzo
// ("From €X a night" / "Da €X a notte", con "−N%" se c'è un'offerta), in inglese o in italiano.
// Il testo NON lo scrive Gemini (sbaglierebbe lettere e prezzi): lo disegna questo file, sempre identico.
//
// Logo: quello completo (tondo, MISTRALIA, mistralia.co) con i suoi colori, sempre in basso a destra, su un alone
// chiaro sfumato e con un'ombra morbida, come nella foto di apertura del sito. Va in basso a sinistra solo se a destra
// coprirebbe il muso del camper o troppo camper.
// Bollino: stella da fumetto di misura fissa (cerchio = 18% della larghezza della foto) nello spazio libero più
// tranquillo; se non c'è spazio può coprire un po' il camper, mai il muso.
// Dove sono camper, muso e punti importanti lo dice Gemini (trovaSoggetti in lib.mjs); senza quelle informazioni
// si usano le zone con meno dettagli della foto (cielo, strada, prato) e si evita il centro.
//
// Come: una pagina HTML con un <canvas> aperta da Chrome senza finestra (headless), comandata con il protocollo
// DevTools di Node 22. Chrome c'è già sui server di GitHub Actions; sul Mac si usa Google Chrome. Nessuna libreria.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, AUTO } from './lib.mjs';

const GRAFICA = path.join(AUTO, 'grafica');
const LOGO = path.join(ROOT, 'public/assets/brand/logo.png');   // logo completo: tondo, MISTRALIA, mistralia.co (sfondo trasparente)

// Colori del logo (gli stessi di src/styles/global.css)
const COLORI = { verde: '#0c4b42', teal: '#2e9d8d', arancio: '#f2763a', giallo: '#f6c545', crema: '#fff7e4' };

const MESI = {
  it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
/** "12–16 dic" / "12–16 Dec" (o "28 dic – 3 gen" se cambia mese). */
export function periodoBreve(dal, al, lingua) {
  const [a, b] = [new Date(dal + 'T12:00:00Z'), new Date(al + 'T12:00:00Z')];
  const m = MESI[lingua];
  if (dal === al) return `${a.getUTCDate()} ${m[a.getUTCMonth()]}`;
  return a.getUTCMonth() === b.getUTCMonth()
    ? `${a.getUTCDate()}–${b.getUTCDate()} ${m[b.getUTCMonth()]}`
    : `${a.getUTCDate()} ${m[a.getUTCMonth()]} – ${b.getUTCDate()} ${m[b.getUTCMonth()]}`;
}

/** Testi del bollino nelle due lingue. */
export function testiBollino({ prezzo, prezzoPieno, offerta }, lingua) {
  const it = lingua === 'it';
  return {
    sopra: it ? 'DA' : 'FROM',
    prezzo: `€${prezzo}`,
    sotto: it ? 'A NOTTE' : 'A NIGHT',
    nastro: offerta ? `−${offerta.sconto}%` : '',
    barrato: offerta && prezzoPieno > prezzo ? `€${prezzoPieno}` : '',
    date: offerta ? (it ? `Partenze ${periodoBreve(offerta.noleggi_dal, offerta.noleggi_al, 'it')}` : `Departures ${periodoBreve(offerta.noleggi_dal, offerta.noleggi_al, 'en')}`) : '',
  };
}

/** Il programma Chrome da usare: CHROME_BIN, poi i percorsi soliti su Linux (GitHub) e Mac. */
function chrome() {
  const candidati = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidati.find((c) => fs.existsSync(c));
}

const url = (f) => 'file://' + path.resolve(f).split(path.sep).map(encodeURIComponent).join('/');
// unref(): un'attesa ancora in corso non tiene acceso Node a lavoro finito
const pausa = (ms) => new Promise((r) => setTimeout(r, ms).unref());

/**
 * Apre Chrome senza finestra, carica la pagina e restituisce il valore di window.fatto (una Promise).
 * Parla con Chrome con il protocollo DevTools (WebSocket, già incluso in Node 22): nessuna libreria esterna.
 */
async function eseguiInChrome(bin, pagina, dir) {
  const proc = spawn(bin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', '--hide-scrollbars', '--allow-file-access-from-files',
    '--remote-debugging-port=0', `--user-data-dir=${path.join(dir, 'profilo')}`, 'about:blank',
  ], { stdio: 'ignore' });
  try {
    let porta;
    for (const inizio = Date.now(); !porta && Date.now() - inizio < 30000; await pausa(100)) {
      try { porta = fs.readFileSync(path.join(dir, 'profilo', 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* non ancora pronto */ }
    }
    if (!porta) throw new Error('Chrome non si è avviato');
    const schede = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
    const ws = new WebSocket(schede.find((x) => x.type === 'page').webSocketDebuggerUrl);
    await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error('collegamento a Chrome non riuscito')); });
    let n = 0;
    const attese = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); attese.get(m.id)?.(m); attese.delete(m.id); };
    const comando = (method, params = {}) => new Promise((ok) => { const id = ++n; attese.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
    await comando('Page.navigate', { url: url(pagina) });
    const r = await Promise.race([
      comando('Runtime.evaluate', {
        expression: 'new Promise((ok) => { const c = () => (window.fatto ? ok(window.fatto) : setTimeout(c, 50)); c(); })',
        awaitPromise: true, returnByValue: true,
      }),
      pausa(60000).then(() => { throw new Error('tempo scaduto'); }),
    ]);
    ws.close();
    return r.result?.result?.value;
  } finally {
    // Chiude Chrome e aspetta che sia uscito, così la cartella temporanea si può cancellare
    const uscito = new Promise((ok) => proc.once('exit', ok));
    proc.kill();
    await Promise.race([uscito, pausa(5000)]);
  }
}

/**
 * Compone l'immagine finale: foto + logo + bollino col prezzo.
 * @param {string} base     foto di partenza (JPEG di Gemini)
 * @param {string} uscita   file JPEG da scrivere
 * @param {object} dati     { prezzo, prezzoPieno, offerta } (vedi prezzi.mjs)
 * @param {'it'|'en'} lingua
 * @param {object} [zone]   { camper: [ymin,xmin,ymax,xmax], importanti: [[…]] } in millesimi, da trovaSoggetti (lib.mjs)
 * @returns {Promise<boolean>} false se Chrome non c'è o qualcosa è andato storto (allora resta la foto senza grafica)
 */
export async function componiImmagine(base, uscita, dati, lingua, zone = null) {
  const bin = chrome();
  if (!bin) { console.log('Grafica: Chrome non trovato, immagine senza logo e bollino'); return false; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grafica-'));
  const pagina = path.join(dir, 'pagina.html');
  fs.writeFileSync(pagina, html({ foto: url(base), logo: url(LOGO), antonio: url(path.join(GRAFICA, 'Antonio.ttf')), nunito: url(path.join(GRAFICA, 'Nunito.ttf')), testi: testiBollino(dati, lingua), zone }));
  try {
    const v = await eseguiInChrome(bin, pagina, dir);
    const m = String(v ?? '').match(/^data:image\/jpeg;base64,(.+)$/);
    if (!m) throw new Error(String(v ?? 'nessuna immagine restituita').slice(0, 200));
    fs.writeFileSync(uscita, Buffer.from(m[1], 'base64'));
    return true;
  } catch (e) {
    console.log(`Grafica: non riuscita (${String(e.message).slice(0, 200)}), immagine senza logo e bollino`);
    return false;
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch { /* cartella temporanea: non importa */ }
  }
}


/**
 * Pagina che disegna tutto su un canvas grande come la foto e restituisce il JPEG in window.fatto.
 * Passi: mappa dei dettagli della foto → posto del logo → posto e misura del bollino → disegno.
 */
function html({ foto, logo: logoUrl, antonio, nunito, testi, zone }) {
  return `<!doctype html><meta charset="utf-8"><body><script>window.onerror = (m) => { window.fatto = 'ERRORE: ' + m; };</script><script>
const C = ${JSON.stringify(COLORI)};
const T = ${JSON.stringify(testi)};
const Z = ${JSON.stringify(zone || null)};
const carica = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('immagine ' + src)); i.src = src; });
const tondoP = (x, y, r) => { const g = new Path2D(); g.arc(x, y, r, 0, Math.PI * 2); return g; };
const pillola = (x, y, w, h) => { const g = new Path2D(); g.roundRect(x, y, w, h, h / 2); return g; };

window.fatto = (async () => {
  try {
    for (const f of [new FontFace('Antonio', 'url(${antonio})', { weight: '100 700' }), new FontFace('Nunito', 'url(${nunito})', { weight: '200 1000' })]) document.fonts.add(await f.load());
    const [img, logo] = await Promise.all([carica('${foto}'), carica('${logoUrl}')]);
    const W = img.naturalWidth, H = img.naturalHeight, u = W / 100, M = 3 * u;
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const x = cv.getContext('2d');
    x.drawImage(img, 0, 0, W, H);

    // --- Mappa dei dettagli: foto rimpicciolita, luminosità e "movimento" (differenza tra pixel vicini) per cella
    const GC = 64, GR = Math.round(GC * H / W), cw = W / GC, ch = H / GR;
    const g = Object.assign(document.createElement('canvas'), { width: GC, height: GR }).getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, GC, GR);
    const px = g.getImageData(0, 0, GC, GR).data;
    const L = new Float32Array(GC * GR);
    for (let i = 0; i < GC * GR; i++) L[i] = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
    const B = new Float32Array(GC * GR);
    for (let r = 0; r < GR; r++) for (let c = 0; c < GC; c++) {
      const v = L[r * GC + c]; let s = 0, n = 0;
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < GR && cc >= 0 && cc < GC) { s += Math.abs(v - L[rr * GC + cc]); n++; } }
      B[r * GC + c] = s / n;
    }
    const media = (arr, b) => {
      const c0 = Math.max(0, Math.floor(b.x / cw)), c1 = Math.min(GC - 1, Math.floor((b.x + b.w) / cw));
      const r0 = Math.max(0, Math.floor(b.y / ch)), r1 = Math.min(GR - 1, Math.floor((b.y + b.h) / ch));
      let s = 0, n = 0; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { s += arr[r * GC + c]; n++; } return n ? s / n : 0;
    };

    // --- Zone da non coprire (da Gemini, in millesimi [ymin, xmin, ymax, xmax]), allargate un po'
    const daBox = (b, pad) => b && b.length === 4 ? { x: b[1] / 1000 * W - pad, y: b[0] / 1000 * H - pad, w: (b[3] - b[1]) / 1000 * W + 2 * pad, h: (b[2] - b[0]) / 1000 * H + 2 * pad } : null;
    const camper = daBox(Z?.camper, 1.5 * u);
    const fronte = daBox(Z?.fronte, 0.5 * u);   // muso del camper (cabina, parabrezza, mascherina): il punto da non coprire mai
    const importanti = (Z?.importanti || []).map((b) => daBox(b, 0.5 * u)).filter(Boolean);
    const sovr = (a, b) => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? (w * h) / (a.w * a.h) : 0; };
    // Senza sapere dov'è il camper si evita il centro della foto, dove di solito sta il soggetto
    const centro = { x: W * 0.3, y: H * 0.3, w: W * 0.4, h: H * 0.4 };
    const costo = (b, extra = []) => {
      let k = media(B, b) * 10;
      if (camper) k += sovr(b, camper) * 100; else k += sovr(b, centro) * 3;
      for (const i of importanti) k += sovr(b, i) * 20;
      for (const e of extra) k += sovr(b, e) * 1000;
      return k;
    };

    // --- Logo: il tondo a colori (senza sfondo) e sotto la scritta, nell'angolo più libero
    // Logo come nella foto di apertura del sito: logo completo, nessuno sfondo, ombra morbida in basso a destra.
    const lw = 19 * u, lh = lw * logo.naturalHeight / logo.naturalWidth, gw = lw, gh = lh;
    // Posizione FISSA: in basso a destra. Può coprire un po' il camper, ma non il muso e non troppo (più di un quarto
    // del logo sul camper): solo in quel caso va in basso a sinistra, se lì va meglio.
    const destra = { x: W - M - gw, y: H - M - gh, w: gw, h: gh }, sinistra = { x: M, y: H - M - gh, w: gw, h: gh };
    const troppo = (b) => (fronte && sovr(b, fronte) > 0) || (camper && sovr(b, camper) > 0.25);
    const peso = (b) => (fronte ? sovr(b, fronte) * 10 : 0) + (camper ? sovr(b, camper) : 0);
    const logoBox = troppo(destra) && peso(sinistra) < peso(destra) ? sinistra : destra;

    // --- Bollino: dal più grande al più piccolo, il primo posto libero (niente camper, logo o punti importanti)
    const ingombro = (cx, cy, R) => ({ x: cx - R * 1.05, y: cy - R * (T.nastro ? 1.25 : 1.05), w: R * 2.1 + (T.nastro ? R * 0.3 : 0), h: R * (T.nastro ? 1.25 : 1.05) + R * (T.date ? 1.45 : 1.05) });
    // Misura FISSA, sempre uguale: diametro del cerchio = 18% della larghezza della foto (con le punte circa il 20%).
    // Si sceglie solo DOVE metterlo, in quest'ordine: (1) spazio libero da camper, logo e punti importanti;
    // (2) può coprire un punto importante ma non il camper; (3) se non c'è posto, dove copre meno camper e mai il muso.
    const posti = (R) => {
      const lista = [];
      for (let cy = M + R * 1.3; cy <= H - M - R * 1.5; cy += 1.5 * u) for (let cx = M + R * 1.1; cx <= W - M - R * 1.4; cx += 1.5 * u) {
        const b = ingombro(cx, cy, R);
        const bordo = Math.min(cx, W - cx, cy, H - cy) / W;   // leggera preferenza per i bordi
        lista.push({ cx, cy, R, k: costo(b) + bordo * 0.8, suCamper: camper ? sovr(b, camper) : 0, suFronte: fronte ? sovr(b, fronte) : 0, suLogo: sovr(b, logoBox), suImportanti: Math.max(0, ...importanti.map((i) => sovr(b, i))) });
      }
      return lista;
    };
    const migliore = (lista) => lista.sort((a, c) => a.k - c.k)[0];
    const fissi = posti(9 * u);
    const bollino = migliore(fissi.filter((p) => p.suCamper === 0 && p.suLogo === 0 && p.suImportanti <= 0.05))
      ?? migliore(fissi.filter((p) => p.suCamper === 0 && p.suLogo === 0))
      ?? fissi.filter((p) => p.suLogo === 0).sort((a, c) => (a.suFronte > 0) - (c.suFronte > 0) || a.suCamper - c.suCamper || a.k - c.k)[0]
      ?? migliore(fissi);

    // --- Disegno del logo: ombra morbida in basso a destra (come nella foto di apertura)
    // Alone chiaro come nella foto di apertura del sito: una macchia bianca sfumata, più forte al centro e sotto la scritta,
    // che svanisce verso l'esterno senza bordi. Poi un bagliore stretto attorno alle lettere e l'ombra del logo.
    const scuroSotto = media(L, { x: logoBox.x, y: logoBox.y + lh * 0.6, w: lw, h: lh * 0.4 }) < 0.5;
    const aloneForza = scuroSotto ? 0.85 : 0.7;
    const cxL = logoBox.x + lw / 2, cyL = logoBox.y + lh * 0.62;
    x.save(); x.translate(cxL, cyL); x.scale(1, 0.72);
    const ga = x.createRadialGradient(0, 0, 0, 0, 0, lw * 0.78);
    ga.addColorStop(0, 'rgba(255,253,245,' + aloneForza + ')');
    ga.addColorStop(0.45, 'rgba(255,253,245,' + aloneForza * 0.75 + ')');
    ga.addColorStop(0.75, 'rgba(255,253,245,' + aloneForza * 0.3 + ')');
    ga.addColorStop(1, 'rgba(255,253,245,0)');
    x.fillStyle = ga; x.beginPath(); x.arc(0, 0, lw * 0.78, 0, Math.PI * 2); x.fill(); x.restore();
    const sagoma = Object.assign(document.createElement('canvas'), { width: Math.ceil(lw), height: Math.ceil(lh) }).getContext('2d');
    sagoma.drawImage(logo, 0, 0, lw, lh); sagoma.globalCompositeOperation = 'source-in'; sagoma.fillStyle = '#fff'; sagoma.fillRect(0, 0, lw, lh);
    x.save(); x.filter = 'blur(' + 0.9 * u + 'px)'; x.globalAlpha = 0.9; x.drawImage(sagoma.canvas, logoBox.x, logoBox.y); x.restore();
    x.save(); x.shadowColor = 'rgba(0,0,0,0.4)'; x.shadowBlur = 0.6 * u; x.shadowOffsetX = 0.3 * u; x.shadowOffsetY = 0.35 * u;
    x.drawImage(logo, logoBox.x, logoBox.y, lw, lh); x.restore();

    // --- Disegno del bollino (leggermente inclinato, come un'etichetta)
    const { cx, cy, R } = bollino;
    x.save(); x.translate(cx, cy); x.rotate(-7 * Math.PI / 180);
    // Stella "da fumetto": tre stelle una dentro l'altra con i colori dell'arcobaleno del logo, poi il cerchio verde
    const stella = (esterno, interno, punte = 16) => {
      const g = new Path2D();
      for (let i = 0; i < punte * 2; i++) {
        const a = (i * Math.PI) / punte - Math.PI / 2, r = i % 2 ? interno : esterno * (i % 4 === 0 ? 1 : 0.94);
        i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath(); return g;
    };
    x.save(); x.shadowColor = 'rgba(0,0,0,0.38)'; x.shadowBlur = 0.12 * R; x.shadowOffsetY = 0.04 * R;
    x.fillStyle = C.arancio; x.fill(stella(R * 1.08, R * 0.86)); x.restore();
    x.fillStyle = C.giallo; x.fill(stella(R * 0.99, R * 0.8));
    x.fillStyle = C.teal; x.fill(stella(R * 0.9, R * 0.75));
    x.fillStyle = C.verde; x.fill(tondoP(0, 0, R * 0.74));
    x.strokeStyle = 'rgba(255,247,228,0.35)'; x.lineWidth = R * 0.012; x.setLineDash([R * 0.03, R * 0.03]); x.stroke(tondoP(0, 0, R * 0.68)); x.setLineDash([]);
    x.save(); x.scale(0.9, 0.9);   // testi un po' più piccoli: il cerchio verde è più stretto per far posto alle punte
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    // Riga sopra: FROM (e il prezzo pieno barrato, se c'è un'offerta)
    x.font = '800 ' + R * 0.17 + 'px Nunito'; x.letterSpacing = R * 0.02 + 'px';
    const ws = x.measureText(T.sopra).width;
    x.font = '700 ' + R * 0.17 + 'px Nunito';
    const wb = T.barrato ? x.measureText(T.barrato).width + R * 0.08 : 0;
    const ys = -R * 0.33;
    x.textAlign = 'left'; x.fillStyle = C.giallo; x.font = '800 ' + R * 0.17 + 'px Nunito';
    x.fillText(T.sopra, -(ws + wb) / 2, ys);
    if (T.barrato) {
      const bx = -(ws + wb) / 2 + ws + R * 0.08; x.font = '700 ' + R * 0.17 + 'px Nunito'; x.fillStyle = 'rgba(255,247,228,0.75)';
      x.fillText(T.barrato, bx, ys); x.strokeStyle = C.arancio; x.lineWidth = R * 0.025;
      x.beginPath(); x.moveTo(bx - R * 0.02, ys - R * 0.055); x.lineTo(bx + wb - R * 0.06, ys - R * 0.055); x.stroke();
    }
    // Prezzo grande, adattato alla larghezza
    x.textAlign = 'center'; x.letterSpacing = '0px';
    let fp = R * 0.66; x.font = '700 ' + fp + 'px Antonio';
    while (x.measureText(T.prezzo).width > R * 1.3 && fp > R * 0.3) { fp -= R * 0.02; x.font = '700 ' + fp + 'px Antonio'; }
    x.fillStyle = C.crema; x.fillText(T.prezzo, 0, R * 0.26);
    x.font = '800 ' + R * 0.15 + 'px Nunito'; x.letterSpacing = R * 0.02 + 'px'; x.fillStyle = C.giallo;
    x.fillText(T.sotto, 0, R * 0.5); x.letterSpacing = '0px';
    x.restore();
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.letterSpacing = '0px';
    // Offerta: nastro arancio con lo sconto, in alto a destra
    if (T.nastro) {
      x.save(); x.translate(R * 0.78, -R * 0.84); x.rotate(14 * Math.PI / 180);
      x.font = '700 ' + R * 0.3 + 'px Antonio'; const wn = x.measureText(T.nastro).width + R * 0.34, hn = R * 0.42;
      x.save(); x.shadowColor = 'rgba(0,0,0,0.3)'; x.shadowBlur = R * 0.06; x.fillStyle = C.arancio; x.fill(pillola(-wn / 2, -hn / 2, wn, hn)); x.restore();
      x.strokeStyle = C.crema; x.lineWidth = R * 0.025; x.stroke(pillola(-wn / 2, -hn / 2, wn, hn));
      x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(T.nastro, 0, R * 0.01); x.restore();
    }
    // Offerta: date di partenza in una pillola sotto il bollino
    if (T.date) {
      x.font = '800 ' + R * 0.14 + 'px Nunito'; const wd = x.measureText(T.date).width + R * 0.3, hd = R * 0.3;
      x.save(); x.shadowColor = 'rgba(0,0,0,0.3)'; x.shadowBlur = R * 0.06; x.fillStyle = C.crema; x.fill(pillola(-wd / 2, R * 1.1, wd, hd)); x.restore();
      x.fillStyle = C.verde; x.textBaseline = 'middle'; x.fillText(T.date, 0, R * 1.1 + hd / 2 + R * 0.01);
    }
    x.restore();

    // Solo per le prove: riquadri del camper e dei punti importanti
    if (Z?.debug) { x.lineWidth = 0.3 * u; x.strokeStyle = 'red'; if (camper) x.strokeRect(camper.x, camper.y, camper.w, camper.h); x.strokeStyle = 'blue'; importanti.forEach((i) => x.strokeRect(i.x, i.y, i.w, i.h)); }
    return cv.toDataURL('image/jpeg', 0.9);
  } catch (e) {
    return 'ERRORE: ' + e.message;
  }
})();
</script>`;
}
