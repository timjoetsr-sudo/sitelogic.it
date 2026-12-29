/* Il telefono vero: al posto di quello reso in 3D si accende questo. Sotto la schermata «prima», sopra il sito scelto, in dissolvenza con --m.
   Lo schermo è di 390x844 e viene scalato (--scala) sul riquadro .vivo. */
(() => {
  const fermo = matchMedia('(prefers-reduced-motion: reduce)'), dito = matchMedia('(hover: none), (pointer: coarse)');
  // dentro il telefono la fascetta «stile d'esempio» non c'è: che i locali sono inventati lo dice la pagina accanto
  const DENTRO = '.esempio{display:none!important}:root{--esempio:0px!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}html,body{overscroll-behavior:contain}';      // in fondo al sito la rotella non trascina la pagina
  // posizione e scala dello schermo (390x844 con --scala) le dà il foglio di stile; qui solo dissolvenza, tocco e invito a provare
  const BASE = `
.film .vivo>iframe{opacity:0;transition:opacity .4s ease;pointer-events:none}
.film .vivo>iframe.su{opacity:1}
.film .vivo.libero>iframe.su{pointer-events:auto}
.vivo>.prima>iframe{position:absolute;left:0;top:0;width:390px;height:844px;max-width:none;border:0;pointer-events:none}
.film .vivo>.prova{display:flex;position:absolute;inset:0;z-index:2;align-items:flex-end;justify-content:center;width:100%;margin:0;padding:0 0 9%;border:0;background:none;cursor:pointer}
.film .vivo>.prova>span{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:11px;background:#f3f0ea;color:#000;font-weight:560;font-size:15px;white-space:nowrap;box-shadow:0 6px 20px rgb(0 0 0/.5);transition:opacity .2s,transform .2s}
.film .vivo>.prova:focus-visible{outline:none}
.film .vivo>.prova:focus-visible>span{outline:2px solid #fff;outline-offset:3px}
@media (hover:hover) and (pointer:fine){
  .film .vivo>.prova>span{opacity:0;transform:translateY(8px)}
  .film .vivo>.prova:hover>span,.film .vivo>.prova:focus-visible>span{opacity:1;transform:none}
  .film .vivo.libero>.prova{display:none}
}
.film .vivo.libero>.prova{inset:auto -20px 0;height:52px;padding:0;align-items:center}
.film .vivo.spento>.prova{display:none}`;

  window.vivo = function (casa, opz = {}) {
    if (casa.vivo) return casa.vivo;
    document.head.prepend(Object.assign(document.createElement('style'), { textContent: BASE }));
    const radio = [...document.querySelectorAll('fieldset.sei input[name=sito]')];
    const nomeDi = s => radio.find(r => r.value === s)?.parentElement.textContent.trim() || s;
    let slug = window.apertura?.stile || radio.find(r => r.checked)?.value || 'nove-sedie', pronta = false, attiva = false;
    const prova = casa.querySelector('.prova'), sopra = casa.querySelector('.prima') || casa.insertBefore(Object.assign(document.createElement('div'), { className: 'prima' }), casa.firstChild);
    const siti = () => [...casa.querySelectorAll(':scope>iframe')];
    const scelto = () => casa.querySelector(':scope>iframe.su');

    const scala = () => { const w = casa.clientWidth; if (w) casa.style.setProperty('--scala', (w / 390).toFixed(5)); };
    new ResizeObserver(scala).observe(casa); scala();

    // prima: che cosa trova oggi un cliente. È un'immagine da guardare, non si tocca
    if (!sopra.querySelector('img, iframe')) {
      const i = Object.assign(document.createElement('iframe'), { title: 'Prima: la ricerca di un cliente, dove il tuo locale non compare', src: 'schermo/prima.html', tabIndex: -1 });
      i.setAttribute('loading', 'eager');
      i.setAttribute('scrolling', 'no'); sopra.append(i);
    }
    sopra.inert = true;

    function carica (s) {
      const cartella = new URL(`stili/${s}/`, document.baseURI);
      const f = document.createElement('iframe'); f.dataset.stile = s; f.title = `Il sito di ${nomeDi(s)}, da provare. Locale inventato`; f.tabIndex = -1; f.inert = true;      // finché non si entra, da tastiera non esiste
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
      f.addEventListener('load', () => {
        if (s !== slug) return f.remove();
        let d; try { d = f.contentDocument; } catch {} if (!d || !d.body) return;
        d.head.append(Object.assign(d.createElement('style'), { textContent: DENTRO })); f.contentWindow.dispatchEvent(new Event('resize'));
        // chi esce dal sito d'esempio esce anche dal telefono
        d.addEventListener('click', e => {
          const a = e.target.closest?.('a[href]'); if (!a) return; const u = new URL(a.href, d.baseURI);
          if (u.origin === location.origin && u.pathname.startsWith(cartella.pathname)) return;
          e.preventDefault(); if (/^https?:$/.test(u.protocol) && u.origin !== location.origin) window.open(u.href, '_blank', 'noopener'); else location.assign(u.href);
        }, true);
        d.addEventListener('keydown', e => { if (e.key === 'Escape' && casa.classList.contains('libero')) esci(); });
        // due disegni di attesa: caratteri e prime immagini, poi la dissolvenza
        f.contentWindow.requestAnimationFrame(() => f.contentWindow.requestAnimationFrame(() => {
          if (s !== slug) return f.remove();
          f.classList.add('su');
          setTimeout(() => { if (s === slug) siti().forEach(v => v !== f && v.remove()); }, fermo.matches ? 0 : 420);
          if (!pronta) { pronta = true; opz.pronta && opz.pronta(); }
        }));
      });
      // uno per volta: quelli non ancora comparsi si buttano, quello visibile resta finché il nuovo non è pronto
      siti().forEach(v => !v.classList.contains('su') && v.remove());
      // in coda, dopo il tasto: il nuovo copre il vecchio, e da tastiera il tasto viene prima del sito
      f.src = cartella.pathname; casa.append(f);
    }

    function libera (si) {
      casa.classList.toggle('libero', si);
      siti().forEach(f => { const dentro = si && f.classList.contains('su'); f.inert = !dentro; f.tabIndex = dentro ? 0 : -1; });
      if (prova) { prova.setAttribute('aria-pressed', si); const t = prova.querySelector('span') || prova; t.textContent = si ? 'Fatto' : dito.matches ? 'Tocca per provare' : 'Clicca per provare'; }
    }
    // Esc: si esce dal sito e il fuoco torna sul tasto
    function esci () { libera(false); prova?.focus({ preventScroll: true }); }
    document.addEventListener('focusin', e => { if (casa.classList.contains('libero') && !casa.contains(e.target)) libera(false); });
    prova?.addEventListener('click', e => {
      const si = !casa.classList.contains('libero'); libera(si);
      if (si && e.detail === 0) scelto()?.focus();      // dalla tastiera si entra nel sito
    });
    // col mouse: uscendo dal telefono la rotella torna alla pagina
    casa.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && casa.classList.contains('libero')) libera(false); });
    addEventListener('keydown', e => { if (e.key !== 'Escape' || !casa.classList.contains('libero')) return; if (casa.contains(document.activeElement)) esci(); else libera(false); });
    dito.addEventListener('change', () => libera(false));

    // al Prima non c'è niente da provare
    function stato () {
      const spento = (window.luce ? luce.m : 1) < .5; casa.classList.toggle('spento', spento); if (spento && casa.classList.contains('libero')) libera(false);
    }
    document.addEventListener('luce', stato);

    function scegli (s) {
      if (s === slug && casa.querySelector(`:scope>iframe[data-stile="${s}"]`)) return;
      slug = s; libera(false); carica(s); stato();
      document.querySelectorAll('a[data-apri]').forEach(a => { a.href = `stili/${s}/`; });
    }
    radio.forEach(r => r.addEventListener('change', () => r.checked && scegli(r.value)));

    libera(false); stato(); carica(slug);
    document.querySelectorAll('a[data-apri]').forEach(a => { a.href = `stili/${slug}/`; });
    return casa.vivo = {
      attiva (si) { if (attiva === si) return; attiva = si; if (prova) prova.tabIndex = si ? 0 : -1; if (!si) libera(false); },
      get pronta () { return pronta; }, get stile () { return slug; }, scegli
    };
  };

  // la riga sotto i sei e «Aprilo a tutto schermo» seguono la scelta anche se il telefono non è ancora stato acceso
  document.addEventListener('change', e => {
    if (!e.target.matches?.('fieldset.sei input[name=sito]')) return;
    const riga = document.querySelector('.atto-2 .riga'); if (riga && e.target.dataset.riga) riga.textContent = e.target.dataset.riga;
    document.querySelectorAll('a[data-apri]').forEach(a => { a.href = `stili/${e.target.value}/`; });
  });
})();
