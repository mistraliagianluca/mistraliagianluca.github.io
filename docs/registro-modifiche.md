# Registro delle modifiche

[← Indice](README.md)

**Come si scrive:** a ogni push che cambia codice o configurazione, aggiungi **in cima** una voce con la data, cosa è cambiato, perché e cosa deve fare chi usa il sistema. Se manca, il workflow *Documentazione* segna una ❌ (vedi [Sviluppo](06-sviluppo.md#regola-documentazione)). Prezzi, promo, testi, foto e articoli non vanno registrati qui.

```
## AAAA-MM-GG · Titolo breve
- Cosa: …
- Perché: …
- Da fare per chi usa il sistema: … (oppure "niente")
```

---

## 2026-11-29 · Stagioni senza date, nuove schede dei prezzi
- Cosa (`Home.astro`, testi `seasons_note` e `seasons_cal_link` in `src/i18n/`): le tre schede delle stagioni non mostrano più le date dei periodi (si vedono nel calendario, dove ogni giorno ha il colore della sua stagione); diventano tre schede affiancate anche su telefono, con la striscia del colore della stagione in alto, nome, prezzo grande e "a notte", come le schede dei pacchetti sotto. Sotto le schede: *"Ogni giorno del calendario ha il colore della sua stagione. Apri il calendario →"*, poi noleggio minimo e km. Tolto dal codice il calcolo dei periodi per anno, non più usato.
- Perché: richiesta di Gianluca del 29/11 (didascalie con le date inutili, look and feel da sistemare).
- Costi: nessuno.
- Da fare per chi usa il sistema: niente. Le stagioni si cambiano sempre dal pannello → Prezzi e stagioni → *Calendario delle stagioni*.

## 2026-11-29 · Controllo del layout su telefono, tablet e computer
- Cosa (controllo automatico di sbordi e sovrapposizioni su tutte le pagine IT/EN a 360, 390, 768, 1024, 1280 e 1536 px, più controllo visivo):
  - **extra del calcolatore** rifatti come schede, una per riga a tutte le larghezze: casella, nome e prezzo **sotto** il nome, quantità a destra; scheda evidenziata quando è scelta. Prima prezzo e menu si sovrapponevano (es. *Transfer aeroporto*);
  - **riepilogo del prezzo** fisso a lato mentre si compila il modulo (da 821 px), e con il messaggio *"Scegli le date nel calendario per vedere il prezzo"* finché le date mancano;
  - **apertura su telefono stretto** (360 px, inglese): il testo usciva a destra; colonne della griglia con `minmax(0, 1fr)` e voci del riquadro "A bordo" che vanno a capo sotto i 400 px;
  - importi con il separatore delle migliaia anche in italiano (*€4.000*, non *€4000*);
  - titolo della sezione prezzi: *Prezzi e coperture* / *Prices and protection*;
  - riquadro finale degli articoli (`Post.astro`, `global.css`): domanda come titolo e pulsante *Calcola il prezzo*, centrati, al posto di un pulsante su due righe.
- Perché: richiesta di Gianluca del 29/11 (layout degli extra e del sito da rendere impeccabile).
- Costi: nessuno.
- Da fare per chi usa il sistema: niente.

## 2026-11-29 · Sito, pannello e bot allineati al contratto di noleggio
- Cosa:
  - **prezzi a notte** ovunque (sito, calendario, calcolatore, WhatsApp, bollino delle immagini *DA €X A NOTTE* / *FROM €X A NIGHT*, riga 🏷 della bozza, prompt), noleggio minimo in notti;
  - **pacchetti di copertura** al posto di "piani"/"assicurazione": la responsabilità massima per danno (`coperture.json` → `franchigia`) diventa un importo in euro, mostrato nella tabella dei pacchetti e nel calcolatore (*Responsabilità massima per danno*); nuova nota: i pacchetti non sono un'assicurazione e non valgono per dolo, colpa grave, uso vietato, guidatori o Paesi non autorizzati;
  - nuove unità degli extra **a notte** e **a pacchetto** (calcolatore, pannello); l'extra **`secondo-guidatore`** (€5 a notte) è spuntato, bloccato e gratis con i pacchetti che lo includono; nella tabella dei pacchetti *2° guidatore* mostra ✓ o *+€5/notte*;
  - **PEC** nel piè di pagina (`info.json` → `pec`, campo nel pannello → Contatti);
  - pannello: etichette a notte, responsabilità massima come numero, unità nuove, campo PEC;
  - bot: niente camper su spiagge, sabbia, dune, neve, fango o piste nelle immagini (Gemini) e nei testi; mete all'estero solo nei Paesi autorizzati (prompt, radar, sondaggio e verifica, che scarta le altre); ambientazioni della galleria senza spiaggia e dune; esempio "improbabile" della spiaggia sostituito dal lungomare; `documentazione.mjs` riporta responsabilità massima e secondo guidatore; regole aggiornate in `CLAUDE.md`;
  - script una tantum `aggiorna-dati-contratto.mjs` (non resta nel repository): imposta nei dati veri supplementi 0/35/50, cauzioni, responsabilità massima 4.000/1.500/1.000, secondo guidatore e pacchetto km tra gli extra, toglie il barbecue, transfer "aeroporto di Bari" €100 a tratta, 200 km per notte, riconsegna e regole nuove, FAQ (patente, cauzione, pacchetti, quota €200, estero, km, cancellazione, pagamento, consegna altrove, secondo guidatore), PEC; toglie il vecchio link del calendario incorporato; corregge negli articoli italiani del Diario "al giorno", "100 km" e i prezzi "da" vecchi, e toglie i consigli su dove sostare rimasti nei primi articoli (Matera, Lecce, Agnone), contro la regola dell'azienda (gli inglesi li ritraduce il bot).
- Perché: dal 29/11 il contratto di noleggio Mistralia v1.3 prevale su annuncio e appunti, con le decisioni di Gianluca del 29/11 (pulizia finale inclusa nella quota, animali non ammessi, transfer di Bari, km, pagamento, cancellazione, Paesi europei, secondo guidatore €5/notte, niente barbecue).
- Costi: ritraduzione automatica dei 5 articoli italiani corretti, circa $0,10–0,25 una volta sola.
- Da fare per chi usa il sistema: lanciare **una volta** `node aggiorna-dati-contratto.mjs` dopo la copia e prima del commit, poi cancellare lo script. Le immagini già pubblicate degli articoli hanno ancora il bollino "al giorno": restano così (le prossime bozze avranno "a notte"). Correggere il contratto come da elenco nel progetto (*allineamento-contratto*).

## 2026-11-29 · Calendario delle date nel calcolatore, letto dai calendari iCal, con giorni di stacco
- Cosa:
  - via il Google Calendar incorporato (viola, "busy", non personalizzabile): nuovo **calendario del sito** in cima al calcolatore, sempre aperto, 1 mese su telefono e 2 su computer, nei colori del sito, con stagione e **prezzo al giorno** di ogni giorno, giorni non disponibili barrati, oggi in arancio; si scelgono le date toccando ritiro e riconsegna, che compilano il calcolatore (`Home.astro`, testi `cal_*` e `calc_err_busy` in `src/i18n/`);
  - nel calcolatore, se le date toccano giorni non disponibili: avviso e pulsante WhatsApp spento;
  - nuovo `automazione/calendario.mjs`, chiamato dal bot a ogni giro: scarica i calendari iCal del nuovo secret **`CALENDARIO_ICS`** (uno per riga: Google Calendar "Mistralia – occupato", Yescapa, Indie Campers) e salva solo i periodi occupati in `src/data/occupato.json`; se cambiano, il sito si ripubblica. Se un calendario non si legge non tocca le date e dopo un'ora avvisa nel gruppo. I link non finiscono mai nei log;
  - workflow *Bot Telegram*: passa `CALENDARIO_ICS` e fa il commit di `src/data/occupato.json`;
  - **giorni di stacco** tra un noleggio e l'altro: nuovo campo nel pannello → *Prezzi e stagioni* (`prezzi.json` → `giorniStacco`, vuoto = 2), applicati dal sito prima e dopo ogni periodo occupato; letti in `src/lib/site.ts` (`occupato`, `giorniStacco`);
  - la voce *Disponibilità* del menu c'è sempre (`Base.astro`); tolto dal pannello il campo *Link "incorpora" del Google Calendar* (`calendarioEmbedUrl` non è più usato).
- Perché: richiesta di Gianluca del 29/11 (calendario di Google brutto e poco chiaro; 2 giorni liberi tra i noleggi; prenotazioni delle piattaforme visibili senza segnarle a mano).
- Costi: nessuno.
- Da fare per chi usa il sistema: secret `CALENDARIO_ICS` già creato con l'indirizzo segreto iCal di Google; aggiungere sotto, una per riga, i link iCal di Yescapa e Indie Campers. Le prenotazioni dirette si segnano su Google Calendar dal giorno di ritiro al giorno di riconsegna. Facoltativo: il calendario Google può tornare privato. Vedi [Il sito → Calendario](03-sito.md#calendario).

## 2026-11-28 · Logo come nella foto di apertura, sempre in basso a destra; bollino al 18%; immagini dei 4 articoli rifatte
- Cosa:
  - `grafica.mjs`: il logo non ha più il vetro: è il logo completo con un **alone chiaro sfumato** e un'ombra morbida, come nella foto di apertura del sito, **sempre in basso a destra** (in basso a sinistra solo se coprirebbe il muso o troppo camper); bollino a stella di **misura fissa al 18%** della larghezza, senza più rimpicciolirsi: se non c'è spazio libero può coprire un po' il camper, mai il muso;
  - `lib.mjs` (`trovaSoggetti`): Gemini indica anche il **muso** del camper (cabina, parabrezza, mascherina);
  - script una tantum `aggiorna-immagini-articoli.mjs` (non resta nel repository): rifà le immagini di Lecce (con l'offerta del Black Friday), Matera, Napoli e Agnone in italiano e in inglese, aggiorna l'immagine degli articoli inglesi e salva le foto originali in `automazione/immagini-originali/`;
  - galleria e foto di apertura restano senza grafica.
- Perché: scelte di Gianluca sulle anteprime del 28/11.
- Costi: nessuno in più.
- Da fare per chi usa il sistema: lanciare una volta `node aggiorna-immagini-articoli.mjs` sul Mac (serve Google Chrome) prima del commit.

## 2026-11-28 · Bollino a stella di misura fissa, vetro del logo più trasparente
- Cosa (`grafica.mjs`, `lib.mjs`, `prompt.md`):
  - il bollino diventa una **stella da fumetto** con le punte nei colori dell'arcobaleno del logo; **misura fissa** (cerchio 26% della larghezza della foto); si rimpicciolisce solo se l'unico posto libero toccherebbe il camper;
  - il **vetro** dietro al logo è molto più trasparente;
  - Gemini e il prompt chiedono il camper largo al massimo metà della foto, fuori centro, con un'ampia zona tranquilla libera;
  - se la pagina di disegno ha un errore, la grafica fallisce subito invece di aspettare 60 secondi.
- Perché: scelte di Gianluca sulle anteprime del 28/11 (misura come nella foto di Matera, opzioni B + C).
- Costi: nessuno in più.
- Da fare per chi usa il sistema: niente.

## 2026-11-28 · Bollino del prezzo al posto del banner, logo senza sfondo, posizione scelta con Gemini
- Cosa:
  - `grafica.mjs` riscritto: il banner rettangolare diventa un **bollino** tondo e inclinato con gli anelli del logo (*FROM €78 A DAY* / *DA €78 AL GIORNO*; con offerta nastro *−N%*, prezzo pieno barrato e pillola con le date); il **logo** non ha più il riquadro beige: logo completo con i suoi colori su un pannello di vetro smerigliato (foto sotto sfocata e velata di bianco), richiesto da Gianluca;
  - **posizione:** nuova `trovaSoggetti` in `lib.mjs` chiede a Gemini (`modelloVisione`, oggi `gemini-3.6-flash`, Variable `GEMINI_VISION_MODEL`) dove sono il camper e i punti importanti; logo nell'angolo più libero e bollino nello spazio libero più tranquillo, mai sopra il camper; senza risposta di Gemini, scelta in base ai dettagli della foto e avviso nella bozza;
  - prompt di scrittura e istruzioni a Gemini: lasciare spazio tranquillo attorno al camper invece di angoli fissi.
- Perché: il banner copriva il fronte del camper e il riquadro beige del logo non piaceva (Gianluca, 28/11).
- Costi: circa $0,002 in più a immagine per la chiamata a Gemini che trova il camper (meno di 2 centesimi al mese).
- Da fare per chi usa il sistema: niente. Alla prossima bozza controllate posizione e dimensione del bollino.

## 2026-11-28 · Immagini con logo e banner, post per un pubblico straniero, Gemini più realistico
- Cosa:
  - nuovo `automazione/grafica.mjs`: sopra la foto di Gemini il bot mette il logo e un banner nei colori del logo con "Da €X al giorno" (o "Offerta speciale −N%" con prezzo pieno barrato e date di partenza), in **inglese e italiano**. Disegnato con Chrome senza finestra comandato via protocollo DevTools, font del sito in `automazione/grafica/` (Antonio e Nunito, OFL). Se non riesce, foto senza banner e avviso nella bozza;
  - nuovo `automazione/prezzi.mjs`: prezzo minimo al giorno nel periodo del viaggio (nuovo campo `periodo_viaggio` del prompt) o nelle partenze dell'offerta, già scontato, con gli stessi dati del calcolatore; Claude scrive `{PREZZO}` nei testi al posto delle cifre;
  - **pubblico soprattutto straniero**: prompt con il testo inglese come principale, hashtag e TikTok in inglese; bozza, testi social e immagine dei social in inglese per prima; dopo Pubblica il bot manda anche l'immagine con banner italiano; nuova regola 12 in `CLAUDE.md`;
  - articoli: immagine italiana `<chiave>.jpg` e inglese `<chiave>-en.jpg`; `traduzioni.mjs` usa la `-en` per la versione inglese e ora conserva anche il tipo di articolo nell'inglese;
  - immagini "improbabili": luoghi insoliti ma fisicamente possibili (Colosseo, Luna sì; alberi, tetti, acqua no), regole ripetute a Gemini in `lib.mjs`, con spazio libero per logo e banner;
  - messaggio 💬: il controllo dell'immagine comprende realismo e banner.
- Perché: richiesta di Gianluca del 28/11 (immagini più accattivanti con prezzo, camper sull'albero di Natale, pubblico prevalentemente straniero).
- Costi: nessuno in più (la grafica gira gratis su GitHub; stesso numero di chiamate a Claude e Gemini).
- Da fare per chi usa il sistema: niente. La prossima bozza arriva già con logo e banner; controllate che il banner si legga bene e ditemi se va spostato o ingrandito.

## 2026-11-23 · Bot interattivo (radar eventi, sondaggio del lunedì, messaggio 💬), pannello riorganizzato, Diario con tipi e 6 articoli
- Cosa:
  - **Radar eventi** (`automazione/radar.mjs`, `radar.md`): martedì e venerdì dalle 11 (`config.json` → `radar`) il bot cerca 2–3 eventi tra 2 e 8 settimane (concerti, arte, festival, teatro, sagre, sport, fiere) e li propone uno per messaggio con ✍️ *Prepara la bozza*, 🏷 *Post + offerta*, ⏭ *No*; una risposta allo spunto prepara la bozza con quelle indicazioni. *Post + offerta* propone sconto e date, chiede se il camper è libero, accetta ritocchi in risposta e solo con ✅ scrive `src/data/promo.md` (il workflow *Bot Telegram* ora salva anche quel file e ripubblica il sito). Comando `/radar`;
  - **Sondaggio del lunedì** (`automazione/sondaggio.mjs`, `sondaggio.md`): al posto della bozza diretta, un sondaggio con 3 proposte; dopo 4 ore o quando hanno votato tutti il bot prepara la bozza sul vincente (nessun voto o pareggio: la prima). `config.json` → `sondaggio` (`attivo: false` torna alla bozza diretta). Comando `/sondaggio`;
  - **Messaggio 💬 *Che ne pensate?*** sotto ogni bozza, con 1–3 cose da controllare scritte dal verificatore (nuovo campo `da_controllare` in `verifica.md`) più il controllo dell'immagine; le risposte a questo messaggio sono correzioni (`stato.bozza.domandaId`);
  - `/nuovo` accetta indicazioni (`/nuovo un weekend a Matera`); `creaBozza` accetta un tema imposto, indicazioni e un'offerta; nuove funzioni comuni in `lib.mjs` (`oraRoma`, `controllaBudget`, `registraSpesa`, `codiceCorto`…); il prompt prende i km inclusi da `prezzi.json`;
  - **Tipo di articolo** (`categoria`: offerta, evento, idea) scelto dal bot, nel pannello, copiato nell'inglese da `traduzioni.mjs`; un'offerta scade con il banner della promo;
  - **Home:** l'articolo dell'offerta del momento in evidenza in cima al Diario e **6 articoli** (righe compatte su telefono, griglia 3×2 su computer, componente unico `PostCard.astro`); nel calcolatore il riquadro della promo ha *Leggi l'idea di viaggio →*;
  - **Pagina Diario:** filtri *Tutti · Offerte · Eventi · Idee* (anche nell'indirizzo, `#offerte`…), offerta in evidenza, Archivio con eventi e offerte conclusi; nella pagina dell'articolo il tipo e, per le offerte, *"Questa offerta è terminata il …"*;
  - **Pannello riorganizzato:** una voce per argomento nella barra laterale (Diario, Prezzi e stagioni, Piani ed extra, Promozione, A bordo, FAQ, Foto, Contatti), senza anteprima affiancata, elenchi chiusi con un riassunto per riga. Per farlo i dati sono divisi in più file: `prezzi.json` + `coperture.json`, `info.json` + `foto.json` + `bordo.json` + `faq.json` (FAQ con i campi `domanda`, `risposta`, `question`, `answer`); `src/lib/site.ts` li riunisce e funziona anche con i file vecchi; `documentazione.mjs` e `foto-galleria.mjs` leggono i file nuovi;
  - `budgetMensileDollari` da 8 a **15**.
  - per chi sviluppa: con `PROVA_PROMPT=<file>` la modalità PROVA salva i prompt che andrebbero a Claude (vedi `docs/06-sviluppo.md`).
- Perché: richieste di Gianluca del 23/11 (bot più interattivo, pannello "che si scrolla all'infinito", più articoli visibili e distinzione tra offerte e destinazioni).
- Costi: radar ~$0,30–0,50 a giro (8–9 al mese), sondaggio ~$0,15–0,25 a settimana, ritocco dell'offerta ~$0,01. Spesa mensile stimata $6–10 con le bozze.
- Da fare per chi usa il sistema: **lanciare una volta** `node aggiorna-dati-una-volta.mjs` (divide i dati e applica le correzioni della voce *Extra a persona…*) prima del commit; poi `/nuovo` nel gruppo per la bozza di questa settimana. Dal prossimo lunedì arriva il sondaggio; il primo radar martedì alle 11.

## 2026-11-23 · Pagina Diario, bot più robusto, niente consigli su dove dormire
- Cosa:
  - nuova pagina `/diario/` (e `/en/journal/`, componente `DiarioIndice.astro`) con tutti gli articoli attivi e l'Archivio degli eventi conclusi; la voce *Diario* del menu porta lì e compare quando c'è almeno un articolo;
  - in home, sotto gli ultimi 3 articoli, il pulsante *Tutti gli articoli (N)* quando ce ne sono di più; i link "Scopri le prossime idee" e quello della pagina 404 portano alla pagina Diario;
  - `chiediClaude` (`lib.mjs`) riprova da sola in caso di API sovraccarica o risposta vuota, completa le risposte interrotte (`pause_turn`) e, se manca il JSON, lo richiede senza nuove ricerche; limite di risposta 16.000 token;
  - prompt e verificatore: mai suggerire dove dormire o sostare; tolto "aree sosta per camper" dalle ricerche e "dove sostare" dai consigli dell'articolo.
- Perché: con 4 articoli attivi quello di Agnone non era più raggiungibile; la bozza di lunedì 23/11 è fallita con "Unexpected end of JSON input"; richiesta di Gianluca sui luoghi per la notte.
- Da fare: scrivere `/nuovo` nel gruppo per la bozza di questa settimana. Costo dei nuovi tentativi: pochi centesimi, solo quando servono.

## 2026-11-23 · Extra a persona, a letto e a tratta; FAQ complete
- Cosa:
  - gli extra hanno l'unità di prezzo (`unita` in `prezzi.json`, campo *Il prezzo è…* nel pannello): il calcolatore moltiplica gli asciugamani per le persone e fa scegliere quanti letti per le lenzuola e se il transfer è solo andata o andata e ritorno; nei prezzi compare "a persona", "a letto", "a tratta";
  - script una tantum `aggiorna-dati-una-volta.mjs`, non nel repository (consegnato con l'aggiornamento del 23/11, vedi la voce sopra), che sui dati veri imposta le unità, ripulito i nomi degli extra, messo "Pastiglie per il WC" e completa le FAQ (patente con 21 anni, cauzione con importi e pre-autorizzazione Stripe, 100 km al giorno, cancellazione fino a 30 giorni prima) e ne aggiunge due (pagamento con Stripe, consegna solo in aeroporto);
  - nel pannello la voce della preparazione si chiama "Prima di ogni partenza".
- Perché: risposte di Gianluca del 23/11 e dati del pannello.
- Da fare: decidere supplementi e franchigie dei piani (vedi log del progetto).

## 2026-11-22 · Immagini sempre aggiornate dopo una sostituzione
- Cosa: nuova funzione `versionata` in `src/lib/site.ts` che aggiunge agli indirizzi di galleria, foto di apertura e immagini degli articoli una versione calcolata dal contenuto (`?v=…`). Usata in `Home.astro` e `Post.astro`.
- Perché: dopo aver rifatto le foto della galleria con lo stesso nome, browser e GitHub Pages mostravano ancora alcune versioni vecchie.
- Da fare: niente.

## 2026-11-22 · Pulsante Foto nell'intestazione
- Cosa: pulsante verde "📷 Foto" nell'intestazione fissa, visibile anche su telefono; sulla home apre il visore della galleria, dagli articoli porta a `/#galleria`. Testi `nav_photos` in `src/i18n/`.
- Perché: le foto sono la cosa che si guarda di più e su telefono il menu era nascosto.
- Da fare: niente.

## 2026-11-22 · Disponibilità solo quando c'è il calendario
- Cosa: la voce *Disponibilità* del menu e il riquadro sotto il calcolatore compaiono solo se `info.json` → `calendarioEmbedUrl` è compilato; tolta la riga "il calendario arriva a breve".
- Perché: senza calendario c'era un link nel menu che portava a una sola riga di testo.
- Da fare: quando il Google Calendar delle date occupate è pronto, incollare il link nel pannello.

## 2026-11-22 · Foto galleria: interni con luce del giorno dai vetri
- Cosa: negli interni Gemini toglie quello che si vede da finestrini, parabrezza e oblò (auto, parcheggi) e lo sostituisce con luce del giorno chiara, senza paesaggi.
- Perché: il paesaggio visto dall'interno (foto 13) risultava finto, e nella 16 restava il parcheggio.
- Da fare: niente.

## 2026-11-22 · Foto galleria: finestrini coerenti con lo sfondo
- Cosa: in `automazione/foto-galleria.mjs` istruzioni più precise a Gemini su quello che si vede dai finestrini, dal parabrezza e dalle porte aperte (esterni: stesso nuovo sfondo; interni: campagna sfocata o luce del giorno) e sui riflessi; nella documentazione come rimettere l'originale con git prima di rifare una foto.
- Perché: in alcune foto (6, 7, 13, 19) dai finestrini si vedeva uno sfondo innaturale.
- Da fare: niente.

## 2026-11-22 · Nota "ambientazione AI, camper vero" nei post
- Cosa: i testi per Instagram, Facebook e TikTok mandati dal bot dopo Pubblica finiscono con *"📸 Ambientazione creata con l'AI, il camper è quello vero."* (più la versione inglese per Instagram e Facebook); la didascalia sotto l'immagine degli articoli dice lo stesso (prima: "Immagine creata con l'intelligenza artificiale"); il prompt dice a Claude che la nota la aggiunge il bot.
- Perché: dichiarare che solo lo sfondo è generato, non il camper.
- Da fare: niente.

## 2026-11-22 · Foto della galleria ambientate in Puglia
- Cosa: nuovo `automazione/foto-galleria.mjs`, da lanciare una volta dal Mac, che rifà con Gemini le foto della galleria (esterni in ambientazioni pugliesi, interni solo luce e colori) e le ottimizza per il web; copia delle foto vere di riferimento del camper in `automazione/riferimento/`, ora prime in `fotoRiferimento`; `lib.mjs` usa al massimo 2 foto di riferimento; nota sotto la galleria sugli sfondi ricreati con l'AI.
- Perché: foto più accattivanti e coerenti con il territorio, senza alterare il camper.
- Da fare: lanciare il comando (vedi [Il sito → Foto](03-sito.md#rifare-le-foto-della-galleria-con-gemini-una-volta-dal-mac)), controllare le foto, commit e push. Costo una tantum ~$1,50.

## 2026-11-22 · "Completo di tutto per partire" al posto di "tutto incluso tranne le lenzuola"
- Cosa:
  - via il badge "Tutto incluso tranne le lenzuola" dalla foto di apertura; al suo posto, sotto il pulsante, il riquadro "A bordo c'è già tutto" con 4 icone che porta al kit;
  - sottotitolo, primo punto di "Perché" ("Sali e parti"), titolo e descrizione per Google riscritti senza la formula;
  - nel kit la nota che lenzuola e asciugamani non sono inclusi e si aggiungono tra gli extra;
  - nel prompt dei post: passare sempre il concetto "completo di tutto per partire", mai dire che lenzuola e asciugamani sono inclusi, mai "tutto incluso";
  - nel calcolatore il menu Persone è alto quanto gli altri campi, con il numero al centro (su computer era più basso).
- Perché: richiesta di Gianluca; lenzuola e asciugamani sono extra a pagamento.
- Da fare: niente. Il nuovo titolo per Google compare nei risultati dopo il prossimo passaggio del motore di ricerca.

## 2026-11-22 · Nuovo layout della home, prima per il telefono
- Cosa: `src/components/Home.astro` riscritta con layout compatto:
  - niente più scorrimento laterale (`overflow-x: clip`; tabella dei piani sostituita da tre colonne);
  - Diario spostato subito dopo "Perché", con card basse su telefono;
  - kit con icone, scelte per gruppo con il campo `icona` in `info.json` e nel pannello;
  - prezzi in molto meno spazio, con la quota fissa indicata una sola volta e gli extra in una riga;
  - calcolatore con le date affiancate senza sovrapposizioni e la riconsegna che parte dal ritiro, proposta con il noleggio minimo; riquadro promo con angoli più piccoli; calendario delle disponibilità dentro il calcolatore;
  - galleria con 2–3 anteprime e un visore a tutto schermo per tutte le foto;
  - un solo pulsante WhatsApp fisso, ora anche su computer (tolti quelli in apertura, disponibilità, contatti e 404);
  - banner della promo dentro l'intestazione fissa, quindi sempre visibile.

  Testo "20 anni e non sentirli" sostituito da "Affidabile e controllato", per la regola di non citare l'età del camper. Altezza su telefono da circa 11.900 a 6.900 px.
- Perché: richieste di Gianluca sull'esperienza da telefono (scorrimento laterale, pagina troppo lunga, Diario non raggiunto, quota da €200 ripetuta, date sovrapposte).
- Da fare: controllare il sito dal telefono. Le icone del kit si cambiano dal pannello.

## 2026-11-22 · Sottotitolo del Diario
- Cosa: sottotitolo della sezione Diario di bordo da "Idee per il tuo viaggio in Puglia, ogni settimana" a "Idee per partire in camper da Bari, ogni settimana" (in inglese "Ideas for a campervan trip from Bari, every week"), in `src/i18n/`.
- Perché: i post propongono anche altre regioni e mete raggiungibili in traghetto.
- Da fare: niente.

## 2026-11-22 · Articoli archiviati raggiungibili e pagina 404 di Mistralia
- Cosa: un articolo con `nascosto: true` (interruttore *Archivia* nel pannello) esce dalla home ma la sua pagina resta raggiungibile dal link, con l'avviso "in archivio" e `noindex`; prima la pagina spariva. Nuova pagina `src/pages/404.astro` ("Questa pagina non c'è più", con Diario, calcolatore e WhatsApp, in italiano o inglese secondo il link) per articoli eliminati e link sbagliati. Nel pannello lo stato si chiama "⚫ archiviato". `Base.astro` accetta `noindex`.
- Perché: nessun link condiviso sui social deve finire su una pagina d'errore.
- Da fare: per un articolo sbagliato usare *Delete*, per uno non più adatto *Archivia*.

## 2026-11-22 · Ordine degli articoli nel pannello
- Cosa: nel pannello *Diario di bordo* prima gli articoli in vetrina, poi quelli conclusi o nascosti, ognuno dal più recente. Il bot (`traduzioni.mjs`) tiene aggiornati `stato` e `ordine` nei file italiani; il pannello ordina per `ordine` decrescente e mostra lo stato nell'elenco. Provato il pannello in modalità cartella locale: elenco, ordine e salvataggio dei prezzi funzionano.
- Perché: vedere subito cosa è online.
- Da fare: niente. Se l'elenco appare in un altro ordine, *Sort* → *Ordine* decrescente.

## 2026-11-22 · Tolto l'articolo di esempio
- Cosa: eliminati `src/content/diario/esempio-polignano.it.md` ed `.en.md`, l'articolo dimostrativo dell'MVP (non pubblicato, con una foto della galleria al posto dell'immagine generata). Il sito continua a ignorare eventuali articoli con `esempio: true`.
- Perché: compariva nel pannello `/admin` come un articolo vero ma non era sul sito.
- Da fare: niente.

## 2026-11-22 · Articoli solo in italiano, inglese automatico
- Cosa: il pannello mostra solo la versione italiana degli articoli; nuovo `automazione/traduzioni.mjs`, chiamato dal bot a ogni giro, che ritraduce con Claude l'inglese quando cambiano titolo, anteprima o testo italiani, copia data, scadenza, nascosto e immagine, ed elimina l'inglese se l'italiano viene eliminato. Impronta del testo sorgente nel campo `origine` dei file inglesi. Il pannello non scrive più i campi facoltativi vuoti (`omit_empty_optional_fields`) e la scadenza vuota è accettata.
- Perché: modificare una volta sola, nella lingua del team.
- Da fare: niente. Costo stimato ~$0,02–0,05 per articolo modificato, nessun costo se non si modifica niente.

## 2026-11-22 · Articoli con scadenza, nascosti e Diario nel pannello
- Cosa: nuovo campo `scadenza` negli articoli (ultimo giorno dell'evento), scritto dal bot e controllato dal verificatore; dal giorno dopo l'articolo esce dalla home e la sua pagina mostra "evento concluso" (deciso dal browser, senza ricostruire il sito). Nuovo campo `nascosto` per togliere un articolo dal sito senza cancellarlo. La home prepara fino a 9 articoli e ne mostra i 3 più recenti non scaduti. Nuova sezione *Diario di bordo* nel pannello `/admin` per correggere, impostare la scadenza, nascondere o eliminare gli articoli. Il riferimento tecnico mostra lo stato di ogni articolo.
- Perché: non lasciare in vetrina eventi passati, senza rompere i link già condivisi sui social.
- Da fare: nel pannello impostare la **Fine dell'evento** dei due articoli già pubblicati (Matera, 'Ndocciata di Agnone), su tutti e due i file it ed en.

## 2026-11-22 · Date della promo salvate dal pannello
- Cosa: `src/lib/site.ts` legge le date della promo sempre come AAAA-MM-GG. Il pannello le salva senza virgolette e il sito le riceveva come `2026-11-22T00:00:00.000Z`: il banner restava nascosto il primo giorno e la data "fino al" poteva risultare non valida.
- Perché: la promo Black Friday attivata dal pannello con inizio 22/11 non compariva.
- Da fare: niente; dopo il push il banner compare subito.

## 2026-11-22 · Pannello www.mistralia.co/admin
- Cosa: pannello Sveltia CMS (`public/admin/`) per modificare dai moduli prezzi, stagioni, minimi, piani, quota, extra, promo, contatti, ritiro, kit, regole, FAQ e foto; ogni Salva fa un commit e ripubblica il sito. Le stagioni in `prezzi.json` sono ora **periodi** (`periodi`: dal, al, stagione) al posto delle lettere giorno per giorno: il sito li converte da solo e il risultato è identico. Galleria e foto di apertura in `info.json` sono percorsi d'immagine (il vecchio formato a numeri resta accettato). Il "da €X" dei post segue il prezzo più basso di `prezzi.json`.
- Perché: cambiare i parametri senza toccare file JSON, anche dal telefono.
- Da fare: creare il token `pannello-admin` e fare il login ([istruzioni](03-sito.md#il-pannello-wwwmistraliacoadmin)); annotare la scadenza in [Sicurezza](05-sicurezza.md#inventario-dei-segreti); per un anno nuovo, aggiungere i suoi periodi.

## 2026-11-22 · Sveglia cron-job.org e post del lunedì fatto dal bot
- Cosa: sveglia esterna cron-job.org ogni minuto per *Bot Telegram* (il timer di GitHub resta come riserva); la bozza del lunedì la prepara il bot stesso dal lunedì alle 9, una volta a settimana (`postSettimanale` in `config.json`, `settimanale` in `stato.json`); se fallisce non riprova da solo; il workflow *Post settimanale* non ha più un orario e si usa solo a mano.
- Perché: il timer di GitHub ritardava di ore; con una sveglia ogni minuto un workflow separato per il lunedì poteva essere cancellato da un giro del bot.
- Da fare: su cron-job.org tenere **solo** il timer del Bot Telegram; segnare la scadenza del token `cron-job` in [Sicurezza](05-sicurezza.md#inventario-dei-segreti).

## 2026-11-22 · Documentazione integrata nel progetto
- Cosa: nuova cartella `docs/` con architettura, uso quotidiano, sito, automazione, sicurezza, sviluppo, problemi; `docs/riferimento.md` generato in automatico; workflow *Documentazione* che lo rigenera e controlla questo registro a ogni push; `CLAUDE.md` con le regole per gli assistenti AI. *Pubblica sito* non parte più per modifiche a `docs/`, `README.md` e `CLAUDE.md`.
- Perché: chiunque deve poter capire e gestire il sistema; la documentazione deve restare allineata al codice.
- Da fare: leggere [Uso quotidiano](02-uso-quotidiano.md).

## 2026-11-22 · Protezioni per più sveglie
- Cosa: i workflow del bot e del post scaricano sempre l'ultima versione di `main`; il post del lunedì non parte se oggi c'è già una bozza (`UNA_AL_GIORNO`); timer di GitHub del bot spostato ai minuti :07, :22, :37, :52.
- Perché: il timer di GitHub ha avuto ritardi di ore; con due sveglie attive non devono nascere bozze doppie né messaggi letti due volte.
- Da fare: niente (superato dalla voce successiva).

## 2026-11-21 · Costi sotto controllo
- Cosa: modello predefinito Claude Sonnet 5.5 (prima Opus 5.5); ricerche limitate a 3 (scrittura) e 4 (verifica); 2 tentativi di verifica; costo di ogni bozza e spesa del mese mostrati su Telegram; tetto interno `budgetMensileDollari` = $8, che conta anche i tentativi falliti.
- Perché: in tre giorni di prove con Opus e molte ricerche la spesa era arrivata a circa $20.
- Da fare: impostare il limite mensile su console.anthropic.com e il budget su Google Cloud; cancellare l'eventuale Variable `ANTHROPIC_MODEL=claude-opus-5-5`.

## 2026-11-21 · Mete, traghetti e durata dei viaggi
- Cosa: le proposte non sono più solo in Puglia ma su mete entro ~4 ore da Bari o con traghetto diretto da Bari (solo se la linea imbarca camper, verificato due volte); durata del viaggio adatta a distanza e stagione; durata mostrata nella bozza.
- Perché: richiesta del team, i clienti possono andare dove vogliono.
- Da fare: niente.

## 2026-11-21 · Bot più robusto
- Cosa: Rigenera passa a Claude la bozza scartata e chiede un altro evento e un altro luogo; conferme scadute dei tap ignorate, con un messaggio nel gruppo al posto della conferma; pulsanti con codice corto (limite di 64 byte di Telegram); slug senza trattino finale.
- Perché: errori *BUTTON_DATA_INVALID* e *query is too old*; Rigenera riproponeva lo stesso tema.
- Da fare: niente.

## 2026-11-21 · Verifica indipendente dei fatti
- Cosa: una seconda chiamata a Claude verifica sul web ogni fatto (edizione di quest'anno, date, luogo, ingresso) e fa correggere o cambiare tema; bozze non verificate arrivano con ⚠️; testo lungo in un messaggio separato; età del camper mai citata.
- Perché: il team non può controllare a mano ogni evento proposto.
- Da fare: non pubblicare bozze con ⚠️.

## 2026-11-21 · Avvio dell'automazione
- Cosa: post settimanale (Claude + Gemini) e bot Telegram con Pubblica, Rigenera, correzioni, `/nuovo`, `/aiuto`, `/id`; `.gitignore` completo; `node_modules/` e `.astro/` tolti dal repository.
- Perché: blocchi 6–8 del piano MVP.
- Da fare: niente.

## 2026-11 · Sito MVP online
- Cosa: sito bilingue Astro su GitHub Pages con prezzi stagionali, calcolatore, richiesta su WhatsApp, galleria, Diario, FAQ, promo modificabile a mano.
- Perché: prenotazioni dirette senza commissioni delle piattaforme.
- Da fare: completare le voci `DA_CONFERMARE` (vedi [Il sito](03-sito.md#cose-ancora-da-completare)).
