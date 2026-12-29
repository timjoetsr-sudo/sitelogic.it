/* La luce dell'insegna: 0 = prima (spento), 1 = dopo (acceso). La muove l'interruttore in testata; film, telefono, strada e tutta la pagina leggono --m da qui. */
(() => {
  const R = document.documentElement, fermo = matchMedia('(prefers-reduced-motion: reduce)');
  const tieni = q => Math.min(1, Math.max(0, +q || 0));
  let m = fermo.matches ? 1 : 0, meta = 1, V = 0, giro = 0, prima = 0, attesa = !fermo.matches, scossa = 0, ultimo = false, toccato = false;
  const F = document.querySelector('.interruttore'), levetta = F?.querySelector('.levetta'), corsa = F?.querySelector('.corsa');

  window.luce = { get m () { return m; }, get meta () { return meta; }, get accende () { return attesa || !!scossa; }, imposta, vai };
  // quanto si è scoperto il «dopo» sul telefono. Segue m, tranne nell'accensione: il neon sfarfalla, la tendina parte solo all'ultimo colpo e va una volta sola
  const tendina = () => attesa ? 0 : scossa ? (ultimo ? tieni(m * 2 - 1) : 0) : m;

  function veste () {
    R.style.setProperty('--m', m.toFixed(4)); R.style.setProperty('--s', tendina().toFixed(4)); R.classList.toggle('spento', m < .5);
    if (F) {
      F.setAttribute('aria-valuenow', Math.round(meta * 100)); F.setAttribute('aria-valuetext', nome(meta));
      // durante l'accensione la levetta resta su Dopo: il tremolio è dell'insegna, non del comando
      if (attesa || scossa) F.style.setProperty('--m', '1'); else F.style.removeProperty('--m');
    }
    document.querySelectorAll('#stasera input[name=versione]').forEach(r => { r.checked = +r.value === (meta >= .5 ? 1 : 0); });
    document.dispatchEvent(new CustomEvent('luce', { detail: m }));
  }
  const nome = q => q <= .02 ? 'Prima. Insegna spenta, ecco che cosa trova oggi un cliente.' : q >= .98 ? 'Dopo. Insegna accesa, ecco che cosa trova con il sito.' : 'A metà fra prima e dopo.';

  function ferma () { cancelAnimationFrame(giro); cancelAnimationFrame(scossa); giro = scossa = 0; attesa = false; toccato = true; }
  function imposta (q) { ferma(); m = meta = tieni(q); V = 0; veste(); }      // subito: chi trascina decide il ritmo
  function vai (q) { ferma(); meta = tieni(q); if (fermo.matches) return imposta(meta); prima = 0; giro = requestAnimationFrame(passo); veste(); }
  function passo (ora) {      // una molla senza rimbalzo
    const dt = prima ? Math.min(.05, (ora - prima) / 1000) : .016; prima = ora; const W = 9;
    for (let n = Math.ceil(dt / .006), h = dt / n, i = 0; i < n; i++) { V += (W * W * (meta - m) - 2 * W * V) * h; m += V * h; }
    if (Math.abs(meta - m) < .0015 && Math.abs(V) < .02) { m = meta; V = 0; giro = 0; } else giro = requestAnimationFrame(passo);
    m = tieni(m); veste();
  }

  // l'accensione: il neon prende al terzo colpo. Due lampi in 1,2 secondi, e la soglia di metà si passa una volta sola
  const COLPI = [[0, 0], [90, .42], [170, .05], [360, .05], [470, .48], [560, .16], [700, .16], [1200, 1]];
  function accendi () {
    if (!attesa) return; attesa = false; const t0 = performance.now();
    // in calce --m muove il fondo di tutta la pagina: niente lampi, un'alba sola
    const colpi = R.dataset.tema === 'calce' ? [[0, 0], [1200, 1]] : COLPI;
    const batti = ora => {
      const t = Math.max(0, ora - t0); let i = 1; while (i < colpi.length - 1 && colpi[i][0] < t) i++;
      const [a, x] = colpi[i - 1], [b, y] = colpi[i], k = Math.min(1, Math.max(0, (t - a) / (b - a)));
      ultimo = t > colpi[colpi.length - 2][0]; m = x + (y - x) * k * k * (3 - 2 * k); scossa = t < 1200 ? requestAnimationFrame(batti) : 0; if (!scossa) { m = 1; fattiNotare(); } veste();
    };
    scossa = requestAnimationFrame(batti);
  }

  // dopo l'accensione (una per pagina aperta) l'interruttore si fa notare: la levetta accenna il gesto e torna
  function fattiNotare () {
    toccato = false; if (!levetta || !levetta.animate) return;
    setTimeout(() => {
      if (toccato || meta !== 1 || scrollY > 80 || document.hidden) return;
      F.classList.add('notami'); levetta.animate([{ translate: '0 0' }, { translate: '-9px 0', offset: .3 }, { translate: '0 0', offset: .55 }, { translate: '-5px 0', offset: .75 }, { translate: '0 0' }], { duration: 1300, easing: 'ease-in-out' }).onfinish = () => F.classList.remove('notami');
    }, 3200);
  }

  if (F) {
    F.style.touchAction = 'none'; F.style.userSelect = F.style.webkitUserSelect = 'none';
    let tiene = false, x0 = 0, t0 = 0, strada = 0, larga = 40, sopra = null;
    const calamita = q => q < .06 ? 0 : q > .94 ? 1 : q;
    F.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); F.focus({ preventScroll: true }); try { F.setPointerCapture(e.pointerId); } catch {}
      ferma(); tiene = true; x0 = e.clientX; t0 = m; strada = 0; sopra = e.target.closest('.parola-prima, .parola-dopo'); veste();
      larga = Math.max(24, (corsa?.getBoundingClientRect().width || F.getBoundingClientRect().width) - (levetta?.getBoundingClientRect().width || 0));
    });
    F.addEventListener('pointermove', e => { if (!tiene) return; const d = e.clientX - x0; strada = Math.max(strada, Math.abs(d)); if (strada >= 4) imposta(calamita(t0 + d / larga)); });
    const lascia = e => {
      if (!tiene) return; tiene = false; F.classList.remove('preso');
      if (strada < 4 && e.type === 'pointerup') vai(sopra ? (sopra.matches('.parola-dopo') ? 1 : 0) : meta > .5 ? 0 : 1);
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => F.addEventListener(t, lascia));
    F.addEventListener('keydown', e => {
      const d = { ArrowRight: .1, ArrowUp: .1, ArrowLeft: -.1, ArrowDown: -.1, PageUp: .25, PageDown: -.25 }[e.key], c = meta > .5 ? 0 : 1;
      const q = d !== undefined ? calamita(tieni(Math.round((meta + d) * 100) / 100)) : { Home: 0, End: 1, Enter: c, ' ': c }[e.key];
      if (q === undefined || e.altKey || e.metaKey || e.ctrlKey) return; e.preventDefault(); vai(q);
    });
  }
  document.addEventListener('change', e => { if (e.target.matches?.('#stasera input[name=versione]')) vai(+e.target.value); });
  // «Accendi»: porta a Dopo; il tasto sparisce, e il fuoco passa al telefono appena si può provare (altrimenti all'interruttore)
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-accendi]')) return;
    const posa = () => (document.querySelector('.film .vivo.acceso:not(.spento)>.prova') || F)?.focus({ preventScroll: true });
    const attendi = () => { if (meta !== 1) return document.removeEventListener('luce', attendi); if (m < .5) return; document.removeEventListener('luce', attendi); setTimeout(posa, 0); };
    document.addEventListener('luce', attendi); vai(1);
  });
  document.querySelectorAll('[data-luce]').forEach(b => b.addEventListener('click', () => vai(+b.dataset.luce)));
  veste();

  // l'insegna si accende quando le foto dell'apertura sono pronte: prima si vede solo al buio
  if (attesa) {
    // solo le foto del tema in uso: quelle dell'altro restano pigre
    const foto = [...document.querySelectorAll(`.film .quadro picture:not(.t-${R.dataset.tema === 'calce' ? 'nero' : 'calce'}) img`)]; foto.forEach(i => { i.loading = 'eager'; });
    Promise.race([Promise.all(foto.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2600))]).then(() => setTimeout(accendi, 180));
  }
})();
