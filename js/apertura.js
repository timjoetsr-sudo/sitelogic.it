/* L'apertura: sullo schermo del telefono girano i sei siti nostri. Lo schermo è un elemento di 390x844 posato in prospettiva esatta sopra
   la foto e i fotogrammi del film, con le stesse formule della scena (scene/scena_film.py). Si carica in linea, subito dopo .quadro. */
(() => {
  const sez = document.querySelector('[data-film]'), quadro = sez?.querySelector('.quadro'); if (!quadro) return;
  const SITI = [
    ['nove-sedie', 'Nove Sedie', 'Ristorante, inventato da noi'],
    ['tre-ore-dopo', 'Bagno Tre Ore Dopo', 'Stabilimento balneare, inventato da noi'],
    ['occhio-che-scotta', 'Occhio che Scotta', 'Pizzeria, inventata da noi'],
    ['chilo-e-due', 'Chilo e Due', 'Bisteccheria, inventata da noi'],
    ['dito-di-rosso', 'Un Dito di Rosso', 'Enoteca, inventata da noi'],
    ['cugina-iole', 'Cugina Iole', 'Trattoria, inventata da noi']];
  const N = SITI.length, DURATA = 5000, CHIAVE = 'sitelogic.apertura';
  const fermo = matchMedia('(prefers-reduced-motion: reduce)'), alto = matchMedia('(max-aspect-ratio: 9/10), (max-width: 760px) and (max-aspect-ratio: 1/1)');
  const scritto = () => { try { return localStorage.getItem(CHIAVE); } catch { return null; } };
  const scrivi = s => { try { localStorage.setItem(CHIAVE, s); } catch {} };
  const dove = s => SITI.findIndex(x => x[0] === s);
  const prima_ = dove(scritto());
  let qui = prima_ < 0 ? Math.floor(Math.random() * N) : (prima_ + 1) % N;      // a ogni visita il sito dopo quello di prima

  /* ---- lo schermo */
  const fuoriDiQui = s => `media/schermi/${s}.webp`;
  const nuova = s => Object.assign(new Image(), { alt: '', draggable: false, src: fuoriDiQui(s) });
  const schermo = Object.assign(document.createElement('div'), { className: 'schermo' }), dopo = Object.assign(document.createElement('div'), { className: 'dopo' });
  schermo.setAttribute('aria-hidden', 'true');
  const sotto = nuova('prima'); sotto.className = 'sotto';
  dopo.append(nuova(SITI[qui][0])); schermo.append(sotto, dopo); quadro.append(schermo); scrivi(SITI[qui][0]);

  /* ---- la prospettiva */
  const U = 1 / 864, ZC = 433 * U, YS = -24 * U, HC = .8, MARGINE = .6;      // YS: piano dello schermo; MARGINE copre l'orlo sfumato di quello reso
  const FORME = {
    largo: { w: 1600, f: 3800, s0: 522, x0: 800, y0: 577, s1: .78 * 900 / (844 * U), x1: .70 * 1600, y1: .52 * 900, giro: 31 },
    alto: { w: 780, f: 3000, s0: 940, x0: 390, y0: 699, s1: .66 * 1560 / (844 * U), x1: .50 * 780, y1: .58 * 1560, giro: 26 }
  };
  const liscio = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * q * (q * (q * 6 - 15) + 10); };
  const mix = (a, b, q) => a + (b - a) * q;
  /** I quattro angoli dello schermo (alto sinistra, alto destra, basso destra, basso sinistra) nei pixel del quadro. */
  function angoli (t) {
    const F = FORME[alto.matches ? 'alto' : 'largo'], k = quadro.offsetWidth / F.w, q = liscio(0, 1, t), a = mix(F.giro, 0, liscio(.03, .9, t)) * Math.PI / 180;
    const S = F.s0 * Math.pow(F.s1 / F.s0, q), cx = mix(F.x0, F.x1, liscio(.08, .96, t)), cy = mix(F.y0, F.y1, q) + S * (ZC - HC), d = F.f / S;
    const x = (195 + MARGINE) * U, z = (422 + MARGINE) * U;
    return [[-x, z], [x, z], [x, -z], [-x, -z]].map(([px, pz]) => {
      const mx = px * Math.cos(a) - YS * Math.sin(a), my = px * Math.sin(a) + YS * Math.cos(a), prof = my - (YS - d);
      return [(cx + F.f * mx / prof) * k, (cy - F.f * (ZC + pz - HC) / prof) * k];
    });
  }
  let t = 0, posato = '';
  function posa (q = t) {
    t = q; schermo.classList.toggle('fermo', t > 0);
    const chiave = t.toFixed(5) + quadro.offsetWidth + alto.matches; if (chiave === posato || !quadro.offsetWidth) return; posato = chiave;
    // l'omografia dal rettangolo 390x844 ai quattro angoli, scritta come matrix3d
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = angoli(t);
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / det, h = (dx1 * sy - sx * dy1) / det;
    schermo.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / 390, (y1 - y0 + g * y1) / 390, 0, g / 390, (x3 - x0 + h * x3) / 844, (y3 - y0 + h * y3) / 844, 0, h / 844, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
  }
  new ResizeObserver(() => posa()).observe(quadro); alto.addEventListener('change', () => posa()); posa(0);

  /* ---- il cambio di sito: il nuovo entra da un lato, il vecchio scivola sotto e si scurisce */
  const MOTO = { duration: 900, easing: 'cubic-bezier(.65,0,.1,1)', fill: 'forwards' };
  let turno = 0;
  async function mostra (s, verso) {
    const mio = ++turno, img = nuova(s);
    try { await img.decode(); } catch {}
    if (mio !== turno) return;
    const vecchia = dopo.lastElementChild;
    if (fermo.matches || !img.animate) return dopo.replaceChildren(img);
    dopo.append(img);
    if (vecchia) {      // si somma al movimento in corso: un comando a metà non fa salti
      vecchia.animate([{ transform: 'translateX(0%)' }, { transform: `translateX(${-30 * verso}%)` }], { ...MOTO, composite: 'add' });
      vecchia.animate([{ opacity: .35 }], MOTO);
    }
    img.animate([{ transform: `translateX(${100 * verso}%)` }, { transform: 'translateX(0%)' }], MOTO).onfinish = () => { while (img.previousElementSibling) img.previousElementSibling.remove(); };
  }

  /* ---- il telefono vero e la scelta a fine film seguono */
  let scrivo = false;
  const scorso = () => { const r = sez.getBoundingClientRect(), c = r.height - innerHeight; return c > 0 ? Math.max(0, -r.top / c) : 0; };
  function allinea () {
    const r = sez.querySelector(`.sei input[value="${SITI[qui][0]}"]`); if (!r || r.checked) return;
    // in cima, col telefono vero già caricato e nascosto, non gli si fa aprire un sito ogni cinque secondi: si allinea appena si scorre
    if (sez.querySelector('.vivo')?.vivo && scorso() <= .02) return;
    r.checked = true; scrivo = true; r.dispatchEvent(new Event('change', { bubbles: true })); scrivo = false;
  }

  /* ---- il comando e la rotazione */
  let ui = null, pausa = false, sopra = false, fuoco = false, tiene = false, barra = null;
  const fermata = () => pausa || sopra || fuoco || tiene || fermo.matches || document.hidden || !window.luce || luce.accende || luce.m < .5 || scorso() > .02;
  function regola () {
    if (scorso() > .02) allinea();
    ui?.box.classList.toggle('spenta', !!window.luce && !luce.accende && luce.m < .5);
    if (!barra) return;
    if (fermata()) barra.pause(); else if (barra.playState === 'paused') barra.play();
  }
  function segna () {
    if (!ui) return;
    const [, nome, riga] = SITI[qui];
    ui.nome.textContent = nome; ui.riga.textContent = riga;
    ui.passi.forEach((b, i) => { if (i === qui) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    barra?.cancel(); barra = null;
    ui.box.classList.toggle('in-pausa', pausa); ui.gioca.setAttribute('aria-label', pausa ? 'Fai ripartire la rotazione' : 'Metti in pausa la rotazione');
    ui.gioca.hidden = fermo.matches;
    if (pausa || fermo.matches) return;      // ferma: il segmento del sito resta pieno
    barra = ui.passi[qui].firstElementChild.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: DURATA, fill: 'both' });
    barra.onfinish = () => vai(SITI[(qui + 1) % N][0], { auto: true });
    regola();
  }
  // una scelta a mano mostra il sito e la rotazione riparte da lì; ferma solo il tasto pausa, o la scelta fra i sei a fine film
  function vai (slug, { auto = false, verso = 0, ferma = false } = {}) {
    const i = dove(slug); if (i < 0) return;
    if (ferma) pausa = true;
    if (i !== qui) { verso ||= auto || i > qui ? 1 : -1; qui = i; scrivi(slug); mostra(slug, verso); allinea(); if (!auto && ui) ui.detto.textContent = `${SITI[i][1]}. ${SITI[i][2]}.`; }
    segna();
  }

  function vetrina () {
    const box = sez.querySelector('.vetrina'); if (!box || ui) return;
    ui = { box, nome: box.querySelector('b'), riga: box.querySelector('.genere'), passi: [...box.querySelectorAll('.passi-siti button')], gioca: box.querySelector('.gioca'), detto: box.querySelector('[role=status]') };
    ui.passi.forEach((b, i) => b.addEventListener('click', () => vai(SITI[i][0])));
    ui.gioca.addEventListener('click', () => { pausa = !pausa; sopra = fuoco = false; segna(); });
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { sopra = true; regola(); } });
    box.addEventListener('pointerleave', () => { sopra = false; regola(); });
    box.addEventListener('focusin', e => { fuoco = e.target.matches(':focus-visible'); regola(); });
    box.addEventListener('focusout', () => { fuoco = false; regola(); });
    segna();
  }

  // sul telefono: un tocco passa al successivo, trascinando si va avanti o indietro. Solo in apertura
  let x0 = 0, y0 = 0;
  const passo = d => vai(SITI[(qui + d + N) % N][0], { verso: d });
  schermo.addEventListener('pointerdown', e => { if (e.button || t > 0 || (window.luce && luce.m < .5)) return; tiene = true; x0 = e.clientX; y0 = e.clientY; if (e.pointerType === 'mouse') e.preventDefault(); try { schermo.setPointerCapture(e.pointerId); } catch {} regola(); });
  schermo.addEventListener('pointerup', e => {
    if (!tiene) return; tiene = false; const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) passo(dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 10) passo(1); else regola();
  });
  schermo.addEventListener('pointercancel', () => { tiene = false; regola(); });

  addEventListener('scroll', regola, { passive: true });
  document.addEventListener('luce', regola);
  document.addEventListener('visibilitychange', regola);
  fermo.addEventListener('change', segna);
  document.addEventListener('change', e => { if (!scrivo && e.target.matches?.('fieldset.sei input[name=sito]') && e.target.checked) vai(e.target.value, { ferma: true }); });
  document.addEventListener('DOMContentLoaded', allinea);
  // le altre cinque si scaricano a riposo
  addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => SITI.forEach(s => nuova(s[0]))));

  window.apertura = { posa, vai, vetrina, angoli, get stile () { return SITI[qui][0]; }, get pausa () { return pausa; } };
})();
