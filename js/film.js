/* Il film d'apertura: fotogrammi resi in 3D legati allo scorrimento, uno spento (s) e uno acceso (a). All'ultimo fotogramma il telefono è di fronte e al suo posto si accende quello vero.
   I fotogrammi si scaricano a maglie sempre più fitte, si tengono compressi e se ne decodifica solo una finestra attorno a quello che si vede. Stesso motore del sito TSR AUDIO. */
(() => {
  const sez = document.querySelector('[data-film]'); if (!sez) return;
  const tela = sez.querySelector('canvas'), g = tela.getContext('2d', { alpha: true }), a1 = sez.querySelector('.atto-1'), a2 = sez.querySelector('.atto-2'), casa = sez.querySelector('.vivo');
  const fermo = matchMedia('(prefers-reduced-motion: reduce)'), alto = matchMedia('(max-aspect-ratio: 9/10), (max-width: 760px) and (max-aspect-ratio: 1/1)');
  const FORME = { largo: { n: 127, w: 1600, h: 900 }, alto: { n: 79, w: 780, h: 1560 } };
  let forma = alto.matches ? 'alto' : 'largo', F = FORME[forma], p = 0, meta = 0, giro = 0, finestra = null, arrivo = false, disegnato = '', prima = 0, inVista = true, tDisegnato = 0;
  const luceOra = () => window.luce ? luce.m : 1;

  // ogni tema ha le sue pellicole e i suoi arrivi (nero nella radice, calce nella sottocartella); in memoria restano solo quelle del tema attivo
  const temaOra = () => window.tema?.ora || 'nero', dentro = t => t === 'calce' ? 'calce/' : '';
  const nomeFoto = (t, m, f, i) => `film/${dentro(t)}${m}_${f}_${String(i).padStart(3, '0')}.webp`;
  let pronteArrivo = null;

  let tutto = false;      // si scaricano tutti i fotogrammi solo quando servono davvero
  class Pellicola {      // uno stato in un formato, di un tema
    constructor (m, f, t) { this.m = m; this.f = f; this.t = t; this.morta = false; this.n = FORME[f].n; this.crudi = []; this.pronti = new Map(); this.incorso = new Set(); this.avviata = false; this.manca = false; }
    async tira (i) { try { const r = await fetch(nomeFoto(this.t, this.m, this.f, i)); if (!r.ok) return false; const b = await r.blob(); if (this.morta) return false; this.crudi[i] = b; chiedi(); return true; } catch { return false; } }
    async avvia () {
      if (this.avviata) return; this.avviata = true;
      // prima la maglia rada (un fotogramma su 8, più l'ultimo): il resto quando si scorre o a riposo
      const ord = [], visti = new Set(); for (const s of [32, 16, 8, 4, 2, 1]) for (let i = 0; i < this.n; i += s) { const k = Math.min(i, this.n - 1); if (!visti.has(k)) { visti.add(k); ord.push(k); } }
      ord.splice(1, 0, this.n - 1); const tutti = [...new Set(ord)], rado = i => i % 8 === 0 || i === this.n - 1, coda = this.coda = tutti.filter(rado); this.resto = tutti.filter(i => !rado(i));
      // se non c'è nemmeno il primo fotogramma, il film non è stato reso: resta la foto ferma e non si chiedono gli altri
      if (!await this.tira(coda.shift())) { if (!this.morta) { this.manca = true; if (this.t === temaOra()) sez.classList.add('senza-film'); } return; }
      this.viva = true; this.lavora(); this.completa();
    }
    lavora () { const operaio = async () => { while (this.coda.length && !this.morta) await this.tira(this.coda.shift()); }; for (let i = 0; i < 6; i++) operaio(); }
    completa () { if (!tutto || !this.viva || this.piena || this.morta) return; this.piena = true; this.coda.push(...this.resto.filter(i => !this.crudi[i])); this.lavora(); }
    chiudi () { this.morta = true; this.pronti.forEach(b => b.close()); this.pronti.clear(); this.crudi = []; }
    vicino (i) { for (let d = 0; d < this.n; d++) { if (this.crudi[i - d]) return i - d; if (this.crudi[i + d]) return i + d; } return -1; }
    async apri (i) {
      if (this.pronti.has(i) || this.incorso.has(i) || !this.crudi[i]) return; this.incorso.add(i);
      try { const b = await createImageBitmap(this.crudi[i]); if (this.morta) return b.close(); this.pronti.set(i, b); if (this.pronti.size > 26) { const c = p * (this.n - 1), l = [...this.pronti.keys()].sort((a, z) => Math.abs(z - c) - Math.abs(a - c))[0]; this.pronti.get(l).close(); this.pronti.delete(l); } chiedi(); } catch {}
      this.incorso.delete(i);
    }
    prendi (x) { const c = Math.round(x); for (const d of [0, 1, 2, -1, 3, 4, 5, -2, 6, 7]) { const i = c + d * (meta >= p ? 1 : -1); if (i >= 0 && i < this.n) this.apri(i); } let b = -1, q = 1e9; for (const i of this.pronti.keys()) { const d = Math.abs(i - x); if (d < q) { q = d; b = i; } } if (b < 0 || q > 3) { const v = this.vicino(c); if (v >= 0) this.apri(v); } return b; }
    scegli (x) { const i = Math.round(x), v = this.prendi(x), giusta = this.pronti.has(i), q = giusta ? i : v; return { foto: this.pronti.get(q), i: q, giusta }; }      // un fotogramma solo: due sfumati insieme farebbero un fantasma
  }
  const casse = {}, pellicola = (m, t = temaOra()) => casse[t + m + forma] = casse[t + m + forma] || new Pellicola(m, forma, t);
  const liscia = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function misura () {
    const f = alto.matches ? 'alto' : 'largo'; if (f !== forma) { forma = f; F = FORME[f]; disegnato = ''; arrivo = false; sez.classList.remove('gira'); sez.querySelectorAll('.arrivo').forEach(i => i.remove()); if (!fermo.matches) avvia(); }
    const r = tela.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.min(F.w, Math.round(r.width * d));
    if (w && tela.width !== w) { tela.width = w; tela.height = Math.round(w * F.h / F.w); disegnato = ''; }
  }
  function dove () { const r = sez.getBoundingClientRect(), c = r.height - innerHeight; return c > 0 ? Math.min(1, Math.max(0, -r.top / c)) : 0; }
  function atto (el, v) { if (!el) return; el.setAttribute('aria-hidden', v < .02); el.inert = v < .02; }
  function mostra () {
    const t = Math.min(1, p / .86), x = t * (F.n - 1), m = luceOra(), chiave = Math.round(x) + forma + m.toFixed(3);      // l'ultimo tratto di scorrimento è fermo: il telefono sta davanti, da provare
    const primo = Math.round(x) === 0;      // finché si è al primo fotogramma resta la foto ad alta definizione
    if (!primo && !fermo.matches && chiave !== disegnato) {
      const buio = m < .999 ? (pellicola('s').avvia(), pellicola('s').scegli(x)) : null, acceso = m > .001 ? (pellicola('a').avvia(), pellicola('a').scegli(x)) : null;
      if ((!buio || buio.foto) && (!acceso || acceso.foto)) { g.globalAlpha = 1; g.clearRect(0, 0, tela.width, tela.height); if (buio) g.drawImage(buio.foto, 0, 0, tela.width, tela.height); if (acceso) { g.globalAlpha = buio ? m : 1; g.drawImage(acceso.foto, 0, 0, tela.width, tela.height); } sez.classList.add('gira'); tDisegnato = ((m > .5 ? acceso || buio : buio || acceso).i) / (F.n - 1); }      // finché manca un fotogramma resta quello di prima
      disegnato = (!buio || buio.giusta) && (!acceso || acceso.giusta) ? chiave : '';
    } else if (primo) { sez.classList.remove('gira'); disegnato = ''; }
    if (p > .2 && !arrivo) { arrivo = true; for (const q of ['s', 'a']) { const i = new Image(); i.alt = ''; i.className = 'arrivo ' + q; i.src = `img/${dentro(temaOra())}arrivo_${q}_${forma}.webp`; casa.before(i); i.decode().then(() => { i.classList.add('ok'); chiedi(); }).catch(() => { i.remove(); sez.classList.add('senza-arrivo'); }); } }
    sez.classList.toggle('fine', p >= .862);
    // lo schermo dell'apertura si posa sull'immagine che si vede davvero, non sullo scorrimento: così non si stacca dal telefono
    window.apertura?.posa(p >= .862 && sez.querySelector('.arrivo.ok') ? 1 : sez.classList.contains('gira') ? tDisegnato : 0);
    // il primo atto resta finché il telefono non gli arriva accanto, il secondo entra appena l'altro è uscito: mai insieme, niente vuoto
    const s1 = 1 - liscia(.3, .43, p), s2 = liscia(.43, .55, p);
    a1.style.setProperty('--a1', s1); a1.style.setProperty('--y1', `${(alto.matches ? 40 : -40) * (1 - s1)}px`); a2.style.setProperty('--a2', s2); atto(a1, s1); atto(a2, s2);
    if (p > .22 && !finestra && window.vivo) finestra = window.vivo(casa, { pronta: () => chiedi() });
    const su = p > .872 && inVista && finestra && finestra.pronta; casa.classList.toggle('acceso', !!su); casa.inert = !su; if (finestra) finestra.attiva(!!su);
  }
  function passo (ora) {
    giro = 0; const dt = prima ? Math.min(.05, (ora - prima) / 1000) : .016; prima = ora;
    if (fermo.matches) p = meta < .5 ? 0 : 1; else p += (meta - p) * (1 - Math.exp(-dt * 11)); if (Math.abs(meta - p) < .0004) p = meta;
    mostra(); if (p !== meta) giro = requestAnimationFrame(passo); else prima = 0;
  }
  const chiedi = () => { if (!giro) giro = requestAnimationFrame(passo); };
  const riempi = () => { if (tutto) return; tutto = true; Object.values(casse).forEach(c => c.completa()); };
  const avvia = () => { const m = window.luce ? luce.meta : 1; if (m < .999) pellicola('s').avvia(); if (m > .001) pellicola('a').avvia(); };

  /* ---- il cambio di tema: prima si prepara il fotogramma che si sta guardando, poi lo si scambia in un colpo, senza buchi */
  const fotogramma = () => Math.round(Math.min(1, p / .86) * (F.n - 1));
  const stati = () => { const m = luceOra(); return [...(m < .999 ? ['s'] : []), ...(m > .001 ? ['a'] : [])]; };
  async function prepara (t) {
    const attese = [];
    if (arrivo) {
      pronteArrivo = { t, forma, foto: ['s', 'a'].map(q => { const i = new Image(); i.alt = ''; i.className = 'arrivo ' + q; i.src = `img/${dentro(t)}arrivo_${q}_${forma}.webp`; return i; }) };
      for (const i of pronteArrivo.foto) attese.push(i.decode().then(() => i.classList.add('ok')).catch(() => {}));
    }
    const i = fotogramma();
    if (i > 0 && !fermo.matches) for (const m of stati()) attese.push((async () => { const c = pellicola(m, t); c.avvia(); if (!c.crudi[i]) await c.tira(i); await c.apri(i); })());
    await Promise.all(attese);
  }
  /** Scarica i fotogrammi dell'altro tema senza tenerli in memoria: restano nella cache del browser. */
  async function scarica (t) {
    if (fermo.matches || t === temaOra()) return; const f = forma;
    for (const m of stati()) for (let i = 0; i < FORME[f].n; i++) { if (t === temaOra()) return; try { const r = await fetch(nomeFoto(t, m, f, i)); if (!r.ok) return; await r.arrayBuffer(); } catch { return; } }
  }
  function cambia () {
    const t = temaOra();
    for (const [k, c] of Object.entries(casse)) if (c.t !== t) { c.chiudi(); delete casse[k]; }
    sez.querySelectorAll('.arrivo').forEach(i => i.remove()); sez.classList.remove('gira', 'senza-film', 'senza-arrivo'); g.clearRect(0, 0, tela.width, tela.height); disegnato = '';
    if (arrivo) {
      if (pronteArrivo?.t === t && pronteArrivo.forma === forma) for (const i of pronteArrivo.foto) { if (i.complete && !i.naturalWidth) sez.classList.add('senza-arrivo'); else { casa.before(i); if (!i.classList.contains('ok')) i.decode().then(() => i.classList.add('ok')).catch(() => i.remove()); } }
      else arrivo = false;
    }
    pronteArrivo = null; if (!fermo.matches) avvia(); mostra();
  }
  document.addEventListener('tema', cambia);

  addEventListener('scroll', () => { meta = dove(); if (meta > 0) riempi(); chiedi(); }, { passive: true });
  addEventListener('resize', () => { misura(); meta = dove(); disegnato = ''; chiedi(); });
  document.addEventListener('luce', chiedi);
  // chi sta per usare l'interruttore vedrà anche l'altro stato: si scarica in anticipo
  document.querySelector('.interruttore')?.addEventListener('pointerenter', () => { if (!fermo.matches) pellicola('s').avvia(); }, { once: true });
  new IntersectionObserver(v => { inVista = v[0].isIntersecting; chiedi(); }).observe(sez);
  misura(); meta = p = dove(); mostra();
  const parti = () => { if (!fermo.matches) (window.requestIdleCallback || (f => setTimeout(f, 200)))(avvia); };
  if (document.readyState === 'complete') parti(); else addEventListener('load', parti);
  const riposo = () => setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 200)))(riempi), 5000);
  if (document.readyState === 'complete') riposo(); else addEventListener('load', riposo);
  if (p > 0) riempi();
  window.film = {
    vai: q => { meta = p = q; mostra(); }, prepara, scarica, get p () { return p; }, get forma () { return forma; },
    get casse () { return Object.values(casse).map(c => ({ tema: c.t, stato: c.m, decodificati: c.pronti.size })); },
    get manca () { return pellicola('a').manca || pellicola('s').manca; },
    get pronti () { return pellicola(luceOra() > .5 ? 'a' : 's').crudi.filter(Boolean).length; }
  };
})();
