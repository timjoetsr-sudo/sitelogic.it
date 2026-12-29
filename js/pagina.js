// SiteLogic · la pagina: menu del telefono, lettere di TAVOLA, filtri degli stili, metodo, modulo, firma e dati di configurazione.
import { CONFIG, manca } from '../config.js';

const $ = (id) => document.getElementById(id);
const tutti = (s, dove = document) => [...dove.querySelectorAll(s)];
const FERMO = matchMedia('(prefers-reduced-motion: reduce)');
/** Chiama fai() una volta sola, quando l'elemento è davvero in vista. */
function quandoInVista(elemento, fai, soglia) {
  const occhio = new IntersectionObserver(([v]) => { if (v.isIntersecting) { occhio.disconnect(); fai(); } }, { threshold: soglia });
  occhio.observe(elemento);
}

/** Nomi degli stili, letti dalla pagina: i sei disegnati da noi e quelli dell'elenco. */
const STILI = Object.freeze({
  ...Object.fromEntries(tutti('fieldset.sei input[name=sito]').map((r) => [r.value, r.parentElement.textContent.trim()])),
  ...Object.fromEntries(tutti('#galleria li[data-stile]').map((li) => [li.dataset.stile, li.dataset.nome])),
});

function configurazione() {
  const { studio, pubblico, software, prezzo } = CONFIG;
  for (const e of tutti('[data-config=pubblico]')) e.textContent = pubblico;
  const blocco = $('software');
  if (blocco) {
    blocco.hidden = !software.mostra;
    const t = blocco.querySelector('[data-config=software-titolo]'), d = blocco.querySelector('[data-config=software-testo]');
    if (software.mostra && t) t.textContent = software.titolo;
    if (software.mostra && d) d.textContent = software.testo;
  }
  // chi siamo, dove, in quanto tempo, a quanto: compaiono solo quando sono dati veri
  const frasi = [
    manca(studio.chi) ? '' : `Ti risponde ${studio.chi}${manca(studio.sede) ? '' : ', da ' + studio.sede}.`,
    manca(studio.zona) ? '' : `Veniamo di persona ${studio.zona}.`,
    manca(studio.tempi) ? '' : `Il sito è online ${studio.tempi}.`,
  ].filter(Boolean);
  const chi = $('chi-siamo');
  if (chi && frasi.length) { chi.hidden = false; chi.textContent = frasi.join(' '); }
  const risposta = document.querySelector('[data-domanda=prezzo] p');
  if (risposta && !manca(prezzo)) risposta.textContent = prezzo;
  const veri = [['E-mail', studio.email], ['Telefono', studio.telefono], ['Partita IVA', studio.partitaIva], ['Sede', studio.sede]].filter(([, v]) => !manca(v));
  // Nel piede si legge quello che c'è; di quello che manca si dichiara solo la partita IVA.
  if (veri.length && $('p-recapiti')) {
    const voci = veri.map(([n, v]) => {
      if (n !== 'E-mail') return [`${n}: ${v}. `];
      const a = document.createElement('a'); a.href = `mailto:${v}`; a.textContent = v;
      return [`${n}: `, a, '. '];
    });
    if (manca(studio.partitaIva)) voci.push(['Partita IVA: da inserire.']);
    $('p-recapiti').replaceChildren(...voci.flat());
  } else if ($('p-recapiti')) $('p-recapiti').textContent = 'E-mail, telefono e partita IVA: da inserire.';
  if (manca(studio.email) && manca(studio.whatsapp) && $('m-onesta')) {
    $('m-onesta').textContent += ' I recapiti di SiteLogic non sono ancora inseriti in questa pagina: per ora il messaggio si può solo copiare.';
  }
}

function testata() {
  const radice = document.documentElement, testa = document.querySelector('.testa'), apri = document.querySelector('.apri'), voci = document.querySelector('.voci');
  if (!testa) return;
  const ferma = () => testa.classList.toggle('ferma', scrollY > 24);
  ferma(); addEventListener('scroll', ferma, { passive: true });
  if (!apri || !voci) return;
  const stretto = matchMedia('(max-width: 900px)');
  const metti = (si) => {
    radice.classList.toggle('aperto', si); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu';
    for (const e of [$('contenuto'), document.querySelector('.piede-sito')]) if (e) e.inert = si;
  };
  apri.addEventListener('click', () => metti(!radice.classList.contains('aperto')));
  voci.addEventListener('click', (e) => e.target.closest('a') && metti(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && radice.classList.contains('aperto')) { metti(false); apri.focus(); } });
  stretto.addEventListener('change', () => metti(false));
}

/** TAVOLA: passando su una lettera (o arrivandoci da tastiera) il riquadro mostra il suo sito. */
function tavola() {
  const mostra = document.querySelector('.mostra'), lettere = tutti('a.lettera[data-stile]');
  if (!mostra || !lettere.length) return;
  const source = mostra.querySelector('source'), img = mostra.querySelector('img'), nome = mostra.querySelector('figcaption b'), riga = mostra.querySelector('figcaption span'), apri = mostra.querySelector('figcaption a');
  const metti = (lettera) => {
    const slug = lettera.dataset.stile, n = STILI[slug] || lettera.textContent.trim();
    for (const l of lettere) l.classList.toggle('scelta-ora', l === lettera);
    if (mostra.dataset.stile === slug) return;
    mostra.dataset.stile = slug;
    if (source) source.srcset = `media/vetrine/${slug}-t.webp`;
    if (img) { img.src = `media/vetrine/${slug}-g.webp`; img.alt = `Il primo schermo del sito ${n}`; }
    if (nome) nome.textContent = n;
    if (riga) riga.textContent = lettera.dataset.riga || '';
    if (apri) apri.href = `stili/${slug}/`;
  };
  for (const l of lettere) for (const gesto of ['pointerenter', 'focus']) l.addEventListener(gesto, () => metti(l));
  metti(lettere[0]);
}

/** Gli altri venti stili: il filtro per tipo sull'elenco (la giostra, js/giostra.js, ascolta gli stessi radio). */
function galleria() {
  const lista = $('galleria');
  if (!lista) return;
  const voci = tutti('li', lista);
  const filtra = (tipo) => {
    for (const li of voci) li.hidden = tipo !== 'tutti' && li.dataset.tipo !== tipo;
    const quanti = voci.filter((li) => !li.hidden).length;
    if ($('conta-filtro')) $('conta-filtro').textContent = quanti === 1 ? 'Uno stile.' : `${quanti} stili.`;
  };
  $('filtri')?.addEventListener('change', (e) => filtra(e.target.value));
  filtra(document.querySelector('[name=tipo-stile]:checked')?.value || 'tutti');
}

/** Telefono in verticale: durante il film il quadro sale, così sotto il telefono ci sta il secondo atto. */
function telefonoSu() {
  const film = document.querySelector('[data-film]'), quadro = document.querySelector('.quadro'), atto = document.querySelector('.atto-2');
  if (!film || !quadro || !atto) return;
  const alto = matchMedia('(max-aspect-ratio: 9/10), (max-width: 760px) and (max-aspect-ratio: 1/1)');
  let salita = 0, giro = 0, fino = 0;
  const metti = () => {
    const c = film.offsetHeight - innerHeight, p = window.film?.p ?? (c > 0 ? Math.min(1, Math.max(0, -film.getBoundingClientRect().top / c)) : 0);
    const x = Math.min(1, Math.max(0, (p - 0.16) / 0.34)), k = x * x * (3 - 2 * x);
    quadro.style.translate = salita ? `0 ${(-salita * k).toFixed(1)}px` : '';
  };
  // il film insegue lo scorrimento con un po' di ritardo: si continua a seguirlo per un attimo
  const segui = () => { metti(); giro = performance.now() < fino ? requestAnimationFrame(segui) : 0; };
  const chiedi = () => { fino = performance.now() + 900; if (!giro) giro = requestAnimationFrame(segui); };
  const misura = () => {
    salita = 0;
    if (alto.matches) {
      const testa = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--testa')) || 60;
      const cima = quadro.offsetTop, h = quadro.offsetHeight;
      // il corpo del telefono nel 3D va dal 24,2 al 91,8 per cento del riquadro
      salita = Math.max(0, Math.min(cima + h * 0.918 - (atto.offsetTop - 8), cima + h * 0.242 - testa - 4));
    }
    chiedi();
  };
  addEventListener('scroll', chiedi, { passive: true });
  new ResizeObserver(misura).observe(atto);
  addEventListener('resize', misura);
  misura();
}

/** «Il sito risponde»: le tre comande si sbrigano da sole quando arrivi, e il tasto le rimette in carta. */
function comande() {
  const elenco = tutti('.comanda');
  if (!elenco.length) return;
  const sbriga = elenco.map((comanda) => {
    const tasto = comanda.querySelector('button'), timbro = comanda.querySelector('.timbro'), prima = tasto.textContent;
    let toccata = false;
    const metti = (fatta) => {
      comanda.classList.toggle('fatta', fatta);
      timbro.textContent = fatta ? comanda.dataset.esito : '';
      tasto.textContent = fatta ? tasto.dataset.fatto : prima;
    };
    tasto.addEventListener('click', () => { toccata = true; metti(!comanda.classList.contains('fatta')); });
    return () => { if (!toccata) metti(true); };
  });
  quandoInVista(elenco[0], () => sbriga.forEach((f, i) => setTimeout(f, FERMO.matches ? 0 : 900 + i * 1300)), 0.4);
}

/** Un'e-mail plausibile, oppure un telefono: solo cifre e segni, da 8 a 15 cifre non tutte uguali. */
function recapitoBuono(v) {
  if (v.includes('@')) return /^[^\s@,;]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(v) && !v.includes('..');
  const cifre = v.replace(/\D/g, '');
  return /^[\d\s+.\-()]+$/.test(v) && cifre.length >= 8 && cifre.length <= 15 && new Set(cifre).size > 1;
}

/** Il modulo prepara il messaggio e lo copia: non spedisce niente e non finge di farlo. */
function modulo() {
  const forma = $('modulo');
  if (!forma) return;
  const area = $('m-messaggio'), esito = $('m-esito'), wa = $('m-whatsapp'), posta = $('m-email'), copiaTasto = $('m-copia');
  let messaggioToccato = false, stile = '';
  const valore = (id) => $(id).value.trim();

  const testo = () => {
    const nome = valore('m-locale'), citta = valore('m-citta'), recapito = valore('m-recapito'), tipo = $('m-tipo').value;
    const chiede = /azienda/i.test(tipo) ? 'Vorrei parlarvi di un sito o di un software.' : 'Vorrei un sito.';
    return [
      nome ? `Ciao SiteLogic, scrivo per ${nome}${citta ? ', a ' + citta : ''}.` : 'Ciao SiteLogic.',
      `Attività: ${tipo}.`,
      stile ? `Lo stile che mi piace è «${STILI[stile]}».` : '',
      chiede + (recapito ? ` Potete rispondermi qui: ${recapito}.` : ''),
      `Il momento migliore è: ${forma.querySelector('[name=quando]:checked').value}.`,
    ].filter(Boolean).join('\n');
  };

  const componi = () => {
    if (!messaggioToccato) area.value = testo();
    const { studio } = CONFIG, t = encodeURIComponent(area.value);
    wa.hidden = manca(studio.whatsapp);
    posta.hidden = manca(studio.email);
    // il comando principale è WhatsApp se c'è il numero, altrimenti l'e-mail; «Copia» diventa il ripiego
    const primo = !wa.hidden ? wa : !posta.hidden ? posta : null;
    if (primo) { primo.className = 'tasto'; copiaTasto.className = 'tasto cavo'; }
    if (!wa.hidden) wa.href = `https://wa.me/${studio.whatsapp}?text=${t}`;
    if (!posta.hidden) posta.href = `mailto:${studio.email}?subject=${encodeURIComponent('Un sito per il mio locale')}&body=${t}`;
  };

  const sbaglio = (campo) => {
    const v = campo.value.trim();
    if (campo.id === 'm-locale') return v ? '' : "Scrivi il nome del locale o dell'azienda.";
    if (campo.id === 'm-recapito') {
      if (!v) return "Scrivi un telefono o un'e-mail, così possiamo risponderti.";
      return recapitoBuono(v) ? '' : "Controlla il telefono o l'e-mail: manca qualcosa.";
    }
    return v ? '' : 'Il messaggio è vuoto. Scrivi due righe.';
  };
  const dici = (frase, errore = false) => { esito.textContent = frase; esito.classList.toggle('errore', errore); };
  const campi = ['m-locale', 'm-recapito', 'm-messaggio'].map($);
  /** Scrive (o toglie) l'errore sotto il suo campo. */
  const segna = (campo, frase) => {
    const riga = $(campo.id + '-sbaglio');
    riga.textContent = frase; riga.hidden = !frase;
    if (frase) { campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', riga.id); }
    else { campo.removeAttribute('aria-invalid'); campo.removeAttribute('aria-describedby'); }
  };
  /** Controlla i tre campi; se qualcosa manca lo scrive accanto e porta il cursore sul primo, col suo messaggio in vista. */
  const controlla = () => {
    for (const c of campi) segna(c, sbaglio(c));
    const rotti = campi.filter((c) => c.hasAttribute('aria-invalid'));
    dici('');
    if (!rotti.length) return true;
    rotti[0].focus({ preventScroll: true });
    rotti[0].closest('.voce').scrollIntoView({ block: 'center' });
    return false;
  };
  /** La riga compare quando il messaggio è stato cambiato a mano e le risposte non ci entrano più. */
  const ritocco = () => { $('m-ritocco').hidden = !messaggioToccato || area.value === testo(); };
  /** Un errore resta solo finché il campo è sbagliato. */
  const riguarda = () => { for (const c of campi) if (c.hasAttribute('aria-invalid')) segna(c, sbaglio(c)); };

  const copia = async () => {
    try { await navigator.clipboard.writeText(area.value); return true; } catch { /* si prova alla vecchia maniera */ }
    area.focus(); area.select();
    try { return document.execCommand('copy'); } catch { return false; }
  };
  const manda = async () => {
    if (!controlla()) return;
    const riuscita = await copia();
    dici(riuscita ? 'Copiato. Non è ancora partito: incollalo dove vuoi e mandalo.' : 'Non siamo riusciti a copiarlo. Selezionalo e copialo a mano.', !riuscita);
  };

  area.addEventListener('input', () => { messaggioToccato = area.value.trim() !== ''; });
  const aggiorna = (e) => {
    // un messaggio svuotato a mano resta vuoto finché non si tocca un altro campo
    if (e.target !== area) componi();
    riguarda(); ritocco();
  };
  forma.addEventListener('input', aggiorna);
  forma.addEventListener('change', aggiorna);
  $('m-riscrivi').addEventListener('click', () => { messaggioToccato = false; componi(); riguarda(); ritocco(); area.focus(); });
  // niente finisce nell'indirizzo, nemmeno premendo Invio
  forma.addEventListener('submit', (e) => { e.preventDefault(); manda(); });
  forma.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); manda(); } });
  copiaTasto.addEventListener('click', manda);
  area.addEventListener('change', () => {
    const t = encodeURIComponent(area.value);
    if (!wa.hidden) wa.href = `https://wa.me/${CONFIG.studio.whatsapp}?text=${t}`;
    if (!posta.hidden) posta.href = posta.href.replace(/body=.*/, 'body=' + t);
  });
  wa.addEventListener('click', (e) => { if (!controlla()) e.preventDefault(); else dici('Apri WhatsApp e premi invio: il messaggio parte solo allora.'); });
  posta.addEventListener('click', (e) => { if (!controlla()) e.preventDefault(); else dici('Si apre la tua posta. Il messaggio parte quando lo mandi.'); });

  const slug = new URLSearchParams(location.search).get('stile');
  if (Object.hasOwn(STILI, slug ?? '')) {
    stile = slug;
    const avviso = $('stile-scelto');
    if (avviso) { avviso.hidden = false; avviso.textContent = `Ti è piaciuto lo stile «${STILI[slug]}». Lo abbiamo scritto nel messaggio.`; }
  }
  componi();
}

/** La firma in fondo si scrive quando ci arrivi: i tratti sono nella pagina, il movimento nel foglio di stile. */
function firma() {
  const svg = document.querySelector('.firma');
  if (!svg?.querySelector('path') || FERMO.matches) return;
  svg.classList.add('attesa');
  quandoInVista(svg, () => svg.classList.replace('attesa', 'scrive'), 0.35);
}

configurazione();
testata();
tavola();
galleria();
telefonoSu();
comande();
modulo();
firma();
