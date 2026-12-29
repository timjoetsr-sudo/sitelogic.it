/* Stasera: un quartiere inventato, di notte, come un plastico nero. Le persone sono punti di luce che cercano dove mangiare.
   È un'illustrazione, non dati. WebGL 2, nessuna libreria. Legge window.luce.m (0 = prima, 1 = dopo) e i radio name=momento. */
(() => {
  const sez = document.querySelector('[data-strada]'); if (!sez) return;
  const campo = sez.querySelector('.campo'), tela = campo && campo.querySelector('canvas'); if (!tela) return;
  const fermo = matchMedia('(prefers-reduced-motion: reduce)'), piccolo = matchMedia('(max-width: 760px)');
  const MOMENTI = ['piatto', 'menu', 'orario', 'prenota'];
  const limita = (v, a, b) => v < a ? a : v > b ? b : v, misto = (a, b, t) => a + (b - a) * t, liscio = (a, b, v) => { const t = limita((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const leggiM = () => window.luce && Number.isFinite(window.luce.m) ? limita(window.luce.m, 0, 1) : 1;
  let momento = (sez.querySelector('input[name=momento]:checked') || {}).value || 'piatto';

  // ------------------------------------------------------------------ testi del verdetto: cambiano quando m attraversa .5, una volta sola
  const elV = sez.querySelector('.verdetto'), elS = sez.querySelector('.spiega'); let testi = null, attesaTesto = 0, latoDetto = null;
  try { testi = JSON.parse(document.getElementById('momenti').textContent); } catch { testi = null; }
  let inAccensione = leggiM() < .5 && !!window.luce && window.luce.meta >= .5;   // il sito si apre buio e poi si accende: il testo resta sul Dopo
  function parole (subito) {
    if (leggiM() >= .5) inAccensione = false;
    const dopo = inAccensione || leggiM() >= .5, chiave = momento + dopo; if (chiave === latoDetto) return; latoDetto = chiave; clearTimeout(attesaTesto);
    const scrivi = () => { const g = testi && testi[momento], t = g && (g[dopo ? 'dopo' : 'prima'] || g[dopo ? '1' : '0']); if (!t) return; if (elV && elV.textContent !== t.verdetto) elV.textContent = t.verdetto; if (elS && elS.textContent !== t.spiega) elS.textContent = t.spiega; };
    if (subito) scrivi(); else attesaTesto = setTimeout(scrivi, 260);
  }

  let gl = null;                                                             // il contesto si crea a riposo: costa decine di millisecondi
  if (!tela.hasAttribute('aria-label')) { tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', 'Illustrazione: un quartiere di notte visto dall\u2019alto. Le persone sono punti di luce. Con l\u2019insegna accesa svoltano verso il tuo locale.'); }
  function senza () {
    sez.classList.add('senza-gl'); tela.style.display = 'none';
    if (!sez.querySelector('.ripiego')) { const p = document.createElement('p'); p.className = 'ripiego'; p.textContent = 'La strada in 3D ha bisogno di WebGL 2, che in questo browser è spento. Il senso resta: con l\u2019insegna spenta ti passano davanti, con l\u2019insegna accesa entrano.'; p.style.cssText = 'max-width:34em;margin:32px auto;padding:0 24px;text-align:center;line-height:1.5'; campo.after(p); }
  }
  let cambiaMomento = v => { momento = v; parole(true); };
  sez.addEventListener('change', e => { if (e.target.name === 'momento') cambiaMomento(e.target.value); });
  document.addEventListener('luce', () => parole(false)); parole(true);
  window.strada = { get momento () { return momento; }, vai: m => { if (!MOMENTI.includes(m)) return; const i = sez.querySelector(`input[name=momento][value="${m}"]`); if (i) i.checked = true; cambiaMomento(m); }, fps: 0 };
  if (!window.WebGL2RenderingContext) { senza(); return; }

  // ------------------------------------------------------------------ il quartiere (sempre lo stesso: caso con seme)
  let seme = 7; const caso = () => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const tra = (a, b) => a + caso() * (b - a);
  const NX = 14, NZ = 12, CI = 7, CJ = 6;                                   // nodi; (CI,CJ) è l'isolato del tuo locale, sotto di lui la piazzetta
  const colX = [], rigaZ = [];
  for (let i = 0, x = 0; i < NX; i++) { colX.push(x); x += i === CI ? 4.5 : tra(2.75, 3.7); }
  for (let j = 0, z = 0; j < NZ; j++) { rigaZ.push(z); z += j === CJ + 1 ? 3.5 : j === CJ ? 3.0 : tra(2.55, 3.1); }
  const ox = (colX[CI] + colX[CI + 1]) / 2, oz = rigaZ[CJ + 1];             // origine: il filo di strada davanti al locale
  const nodi = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const vicino = (i === CI || i === CI + 1) && (j >= CJ && j <= CJ + 2);
    nodi.push({ x: colX[i] - ox + (vicino ? tra(-.08, .08) : tra(-.55, .55)), z: rigaZ[j] - oz + (vicino ? tra(-.06, .06) : tra(-.45, .45)), v: [] });
  }
  const N = (i, j) => j * NX + i;

  const V = [];                                                             // vertici: posizione, normale, uv nella faccia, misure della faccia, tipo, parametro
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vett = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norma = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function faccia (p, tipo, par = 0, fuori) {                                // poligono convesso piano
    let n = norma(vett(sub(p[1], p[0]), sub(p[p.length - 1], p[0]))); if (fuori && punto(n, fuori) < 0) n = [-n[0], -n[1], -n[2]];
    const u = norma(sub(p[1], p[0])); let v = vett(n, u); const uv = p.map(q => [punto(sub(q, p[0]), u), punto(sub(q, p[0]), v)]);
    const min = [Math.min(...uv.map(q => q[0])), Math.min(...uv.map(q => q[1]))], max = [Math.max(...uv.map(q => q[0])), Math.max(...uv.map(q => q[1]))], W = max[0] - min[0], H = max[1] - min[1];
    const metti = k => { let a = uv[k][0] - min[0], b = uv[k][1] - min[1]; if (Math.abs(n[1]) < .3 && v[1] < 0) b = H - b; V.push(...p[k], ...n, a, b, W, H, tipo, par); };
    for (let k = 1; k < p.length - 1; k++) { metti(0); metti(k); metti(k + 1); }
  }
  const muro = (a, b, y0, y1, tipo, par, fuori) => faccia([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], tipo, par, fuori);
  const centro = q => q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]);
  function prisma (q, y0, y1, tipoM, tipoT, par = 0) {                       // q = pianta [[x,z]...]
    const c = centro(q);
    q.forEach((a, k) => { const b = q[(k + 1) % q.length]; muro(a, b, y0, y1, tipoM, par, [(a[0] + b[0]) / 2 - c[0], 0, (a[1] + b[1]) / 2 - c[1]]); });
    if (tipoT !== null) faccia(q.map(p => [p[0], y1, p[1]]), tipoT, par, [0, 1, 0]);
  }
  const rett = (x, z, w, d, r = 0) => { const c = Math.cos(r), s = Math.sin(r); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]); };
  const scatola = (x, z, w, d, y0, y1, tm, tt, par, r) => prisma(rett(x, z, w, d, r), y0, y1, tm, tt, par);
  const allarga = (q, k) => { const c = centro(q); return q.map(p => { const dx = p[0] - c[0], dz = p[1] - c[1], l = Math.hypot(dx, dz) || 1; return [p[0] + dx / l * k, p[1] + dz / l * k]; }); };
  const bil = (q, u, v) => { const a = [misto(q[0][0], q[1][0], u), misto(q[0][1], q[1][1], u)], b = [misto(q[3][0], q[2][0], u), misto(q[3][1], q[2][1], u)]; return [misto(a[0], b[0], v), misto(a[1], b[1], v)]; };
  const piante = [];                                                         // per ombre a terra e luce

  function casa (q, h, falde) {
    piante.push(q); const c = centro(q), par = caso();
    prisma(q, 0, h, 0, null, par);
    const lato = k => Math.hypot(q[(k + 1) % 4][0] - q[k][0], q[(k + 1) % 4][1] - q[k][1]);
    const gronda = allarga(q, .06), yg = h + .045;
    prisma(gronda, h, yg, 2, 2, par);
    if (falde) {                                                            // tetto a padiglione
      const lungo = lato(0) + lato(2) > lato(1) + lato(3) ? 0 : 1, g = k => gronda[(k + lungo) % 4];
      const m1 = [(g(3)[0] + g(0)[0]) / 2, (g(3)[1] + g(0)[1]) / 2], m2 = [(g(1)[0] + g(2)[0]) / 2, (g(1)[1] + g(2)[1]) / 2], corto = Math.min(lato(lungo + 1), lato(lungo)) / 2;
      const l = Math.hypot(m2[0] - m1[0], m2[1] - m1[1]), k = Math.min(.42, corto * .8 / l), hr = yg + Math.min(.42, corto * tra(.34, .5));
      const r1 = [misto(m1[0], m2[0], k), hr, misto(m1[1], m2[1], k)], r2 = [misto(m2[0], m1[0], k), hr, misto(m2[1], m1[1], k)], P = k2 => [g(k2)[0], yg, g(k2)[1]];
      const su = a => [a[0] - c[0], 1.5, a[1] - c[1]];
      faccia([P(0), P(1), r2, r1], 1, par, su(g(0).map((v, i) => (v + g(1)[i]) / 2)));
      faccia([P(2), P(3), r1, r2], 1, par, su(g(2).map((v, i) => (v + g(3)[i]) / 2)));
      faccia([P(1), P(2), r2], 1, par, su(m2)); faccia([P(3), P(0), r1], 1, par, su(m1));
      if (caso() < .65) { const p = bil(q, tra(.2, .8), tra(.25, .75)); scatola(p[0], p[1], .13, .11, h, hr + .07, 2, 2, par); scatola(p[0], p[1], .17, .15, hr + .07, hr + .1, 2, 2, par); }
    } else {                                                                 // terrazzo con parapetto
      const dentro = allarga(q, -.09);
      q.forEach((a, k) => { const b = q[(k + 1) % 4], a2 = dentro[k], b2 = dentro[(k + 1) % 4]; faccia([[a[0], h + .15, a[1]], [b[0], h + .15, b[1]], [b2[0], h + .15, b2[1]], [a2[0], h + .15, a2[1]]], 2, par, [0, 1, 0]); muro(a, b, yg, h + .15, 2, par, [(a[0] + b[0]) / 2 - c[0], 0, (a[1] + b[1]) / 2 - c[1]]); muro(a2, b2, yg, h + .15, 2, par, [c[0] - (a2[0] + b2[0]) / 2, 0, c[1] - (a2[1] + b2[1]) / 2]); });
      for (let n = caso() * 3 | 0; n >= 0; n--) { const p = bil(q, tra(.25, .75), tra(.25, .75)); scatola(p[0], p[1], tra(.12, .34), tra(.12, .26), yg, yg + tra(.07, .19), 2, 2, par); }
    }
  }
  function isolato (q, vicino) {
    const W = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), D = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    const alto = () => vicino ? tra(.45, .7) : tra(.55, 1.3);
    const pezzo = (u0, u1, v0, v1) => casa([bil(q, u0, v0), bil(q, u1, v0), bil(q, u1, v1), bil(q, u0, v1)], alto(), caso() < .74);
    const tagli = (n) => { const t = [0]; for (let i = 1; i < n; i++) t.push((i + tra(-.22, .22)) / n); t.push(1); return t; };
    if (W > 1.9 && D > 1.7 && caso() < .75) {                                // corte al centro
      const a = .74 / W, b = .66 / D, su = tagli(W > 2.6 ? 3 : 2), giu = tagli(2 + (caso() < .4)), sv = [b, 1 - b];
      for (let i = 0; i < su.length - 1; i++) pezzo(su[i], su[i + 1] - .006, 0, b);
      for (let i = 0; i < giu.length - 1; i++) pezzo(giu[i], giu[i + 1] - .006, 1 - b, 1);
      pezzo(0, a, sv[0] + .006, sv[1] - .006); pezzo(1 - a, 1, sv[0] + .006, sv[1] - .006);
      if (caso() < .55) { const p = bil(q, .5, .5); albero(p[0], p[1], tra(.14, .24)); }
    } else {
      const su = tagli(W > 2.4 ? 3 : 2), giu = D > 1.7 ? tagli(2) : [0, 1];
      for (let i = 0; i < su.length - 1; i++) for (let j = 0; j < giu.length - 1; j++) pezzo(su[i], su[i + 1] - .006, giu[j], giu[j + 1] - .006);
    }
  }
  function cono (x, z, r, y0, y1, tipo, lati = 9, rt = 0) {
    for (let k = 0; k < lati; k++) { const a = k / lati * 6.2832, b = (k + 1) / lati * 6.2832, m = (a + b) / 2, P = (t, rr, y) => [x + Math.cos(t) * rr, y, z + Math.sin(t) * rr];
      faccia(rt ? [P(a, r, y0), P(b, r, y0), P(b, rt, y1), P(a, rt, y1)] : [P(a, r, y0), P(b, r, y0), [x, y1, z]], tipo, 0, [Math.cos(m), .3, Math.sin(m)]);
      if (rt) faccia([[x, y1, z], P(a, rt, y1), P(b, rt, y1)], tipo, 0, [0, 1, 0]); }
  }
  function albero (x, z, r) { cono(x, z, .025, 0, .2, 11, 5, .025); cono(x, z, r, .16, .26, 11, 8, r * 1.15); cono(x, z, r * 1.15, .26, .26 + r * 1.5, 11, 8); }
  const cipresso = (x, z) => { cono(x, z, .06, 0, .12, 11, 7, .12); cono(x, z, .12, .12, .78, 11, 7); };

  // ---- il tuo locale: facciata a sud, sulla piazzetta
  const LOC = { x: 0, z: -.52, w: 2.9, d: 1.5, h: 1.42 };
  const porta = { x: LOC.x, z: LOC.z + .34 };
  const quadro = (cx, y0, w, h, z, tipo, par) => faccia([[cx - w / 2, y0, z], [cx + w / 2, y0, z], [cx + w / 2, y0 + h, z], [cx - w / 2, y0 + h, z]], tipo, par, [0, 0, 1]);
  const barra = (x0, x1, y0, y1, z0, z1, tipo, par) => scatola((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1, tipo, tipo, par);
  function tuoLocale () {
    const { x, z, w, d, h } = LOC, q = [[x - w / 2, z - d], [x + w / 2, z - d], [x + w / 2, z], [x - w / 2, z]]; piante.push(q);
    prisma(q, 0, h, 9, null, .5);
    prisma(allarga(q, .08), h, h + .07, 2, 2, .5);
    const g = allarga(q, .03), yg = h + .07;
    const colmo = [[x - w * .3, h + .5, z - d / 2], [x + w * .3, h + .5, z - d / 2]], P = k => [g[k][0], yg, g[k][1]];
    faccia([P(0), P(1), colmo[1], colmo[0]], 1, .3, [0, 1, -1]); faccia([P(2), P(3), colmo[0], colmo[1]], 1, .3, [0, 1, 1]); faccia([P(1), P(2), colmo[1]], 1, .3, [1, 1, 0]); faccia([P(3), P(0), colmo[0]], 1, .3, [-1, 1, 0]);
    scatola(x - .8, z - d * .7, .16, .13, h, h + .66, 2, 2, .3);
    // vetrine a terra (0..3) e finestre sopra (4..7), nell'ordine in cui si riempiono
    const giu = [-.52, .52, -1.08, 1.08], su = [-.34, .34, -1.02, 1.02];
    giu.forEach((dx, i) => { quadro(x + dx, .05, .44, .47, z + .012, 3, i); barra(x + dx - .25, x + dx + .25, .02, .05, z, z + .07, 2, 0); });
    su.forEach((dx, i) => { quadro(x + dx, .99, .34, .33, z + .012, 3, i + 4); barra(x + dx - .2, x + dx + .2, .955, .985, z, z + .06, 2, 0); });
    quadro(x, 0, .42, .52, z + .014, 5, 0);                                  // porta
    quadro(x, 0, .46, .55, z + .03, 8, 0);                                   // serranda
    barra(x - 1.38, x + 1.38, .56, .6, z, z + .1, 2, 0);                     // marcapiano
    // l'insegna: fondo scuro, tubo di luce tutto intorno e tre tratti dentro
    const y0 = .63, y1 = .93, a = x - .95, b = x + .95, zi = z + .1;
    barra(a - .05, b + .05, y0 - .03, y1 + .03, z, z + .07, 2, 0);
    barra(a + .05, b - .05, y1 - .035, y1, z + .07, zi, 4, 0); barra(a + .05, b - .05, y0, y0 + .035, z + .07, zi, 4, 0);
    barra(a, a + .035, y0 + .05, y1 - .05, z + .07, zi, 4, 0); barra(b - .035, b, y0 + .05, y1 - .05, z + .07, zi, 4, 0);
    [[-.62, -.22], [-.14, .14], [.22, .62]].forEach(([m, n]) => barra(x + m, x + n, .755, .81, z + .07, zi, 4, 0));
    // insegna a bandiera sull'angolo: un cerchio di luce
    barra(x - w / 2 - .03, x - w / 2 + .01, .9, .93, z, z + .36, 2, 0);
    for (let k = 0; k < 18; k++) { const A = k / 18 * 6.2832, B = (k + 1) / 18 * 6.2832, X = x - w / 2 - .01, P2 = (t, rr) => [X, .72 + Math.sin(t) * rr, z + .34 + Math.cos(t) * rr]; faccia([P2(A, .17), P2(B, .17), P2(B, .125), P2(A, .125)], 4, 1, [-1, 0, 0]); }
    quadro(x + .34, .1, .3, .46, z + .2, 7, 0);                               // il menu su un leggio accanto alla porta
  }
  const tavoli = [[-1.25, .42], [-.66, .78], [.72, .72], [1.3, .38]].map(([a, b]) => ({ x: LOC.x + a, z: LOC.z + b }));

  // ---- altri locali ai margini
  const altri = [];
  const celleAltri = [[CI - 2, CJ + 1], [CI + 2, CJ], [CI - 1, CJ - 2]];
  function piantaCella (i, j) {
    const P = [nodi[N(i, j)], nodi[N(i + 1, j)], nodi[N(i + 1, j + 1)], nodi[N(i, j + 1)]].map(p => [p.x, p.z]), c = centro(P), s = .44;
    return P.map(p => [p[0] + Math.sign(c[0] - p[0]) * s, p[1] + Math.sign(c[1] - p[1]) * s]);
  }
  function* quartiere () {
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      if (i === CI && (j === CJ || j === CJ + 1)) continue;
      yield;
      const q = piantaCella(i, j), iv = celleAltri.findIndex(c => c[0] === i && c[1] === j);
      if (iv >= 0) {                                                         // un altro locale: fronte a sud
        const za = Math.min(q[2][1], q[3][1]), xa = (q[2][0] + q[3][0]) / 2 + (iv === 0 ? .4 : 0), w = Math.min(2.0, q[2][0] - q[3][0]), h = .95;
        const f = [[xa - w / 2, za - 1], [xa + w / 2, za - 1], [xa + w / 2, za], [xa - w / 2, za]]; casa(f, h, iv !== 1);
        for (let k = 0; k < 3; k++) quadro(xa + (k - 1) * w * .3, .06, w * .23, .42, za + .012, 6, iv + k * .1);
        barra(xa - w * .36, xa + w * .36, .6, .66, za, za + .09, 10, iv);
        altri.push({ x: xa, z: za, i, j });
        const resto = [q[0], q[1], [q[1][0], za - 1.02], [q[0][0], za - 1.02]]; if (resto[3][1] - resto[0][1] > .6) casa(resto, tra(.55, 1), true);
        continue;
      }
      isolato(q, j === CJ + 2 && Math.abs(i - CI) <= 1);
    }
    // isolato del locale: ai lati due case basse, dietro un fabbricato
    const q = piantaCella(CI, CJ), zr = LOC.z, x0 = q[3][0], x1 = q[2][0];
    casa([[x0, q[0][1]], [x1, q[1][1]], [x1, zr - LOC.d - .06], [x0, zr - LOC.d - .06]], 1.02, true);
    if (LOC.x - LOC.w / 2 - x0 > .35) casa([[x0, zr - LOC.d], [LOC.x - LOC.w / 2 - .12, zr - LOC.d], [LOC.x - LOC.w / 2 - .12, zr - .42], [x0, zr - .42]], .82, true);
    if (x1 - LOC.x - LOC.w / 2 > .35) casa([[LOC.x + LOC.w / 2 + .12, zr - LOC.d], [x1, zr - LOC.d], [x1, zr - .12], [LOC.x + LOC.w / 2 + .12, zr - .12]], .9, false);
    tuoLocale();
    tavoli.forEach(t => { cono(t.x, t.z, .025, 0, .13, 2, 6, .025); cono(t.x, t.z, .13, .13, .155, 12, 12, .13); scatola(t.x - .2, t.z, .09, .09, 0, .09, 2, 2, 0); scatola(t.x + .2, t.z, .09, .09, 0, .09, 2, 2, 0); });
    // piazzetta: il pozzo e i cipressi
    cono(-1.5, 2.25, .34, 0, .09, 2, 8, .34); cono(-1.5, 2.25, .24, .09, .2, 2, 8, .2); cono(-1.5, 2.25, .17, .2, .26, 2, 8, .17); cono(-1.5, 2.25, .2, .26, .42, 2, 8);
    cipresso(-1.72, -.28); cipresso(1.75, -.25); cipresso(1.72, 2.55);
    for (let i = 0; i < 5; i++) scatola(-.9 + i * .45, 2.85 + tra(-.02, .02), .06, .06, 0, .13, 2, 2, 0);
  }
  let MESH = null;

  // ---- grafo delle vie
  const lega = (a, b) => { nodi[a].v.push(b); nodi[b].v.push(a); }, slega = (a, b) => { nodi[a].v = nodi[a].v.filter(k => k !== b); nodi[b].v = nodi[b].v.filter(k => k !== a); };
  const agg = (x, z) => nodi.push({ x, z, v: [] }) - 1;
  let DOOR = 0, PIAZZA = 0, passi = [], vicini = [];
  function grafo () {
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (i < NX - 1) lega(N(i, j), N(i + 1, j)); if (j < NZ - 1) lega(N(i, j), N(i, j + 1)); }
    slega(N(CI, CJ + 1), N(CI + 1, CJ + 1));
    DOOR = agg(porta.x, porta.z); PIAZZA = agg(.25, 1.55);
    lega(DOOR, N(CI, CJ + 1)); lega(DOOR, N(CI + 1, CJ + 1)); lega(DOOR, PIAZZA); lega(PIAZZA, N(CI, CJ + 2)); lega(PIAZZA, N(CI + 1, CJ + 2)); lega(PIAZZA, N(CI, CJ + 1)); lega(PIAZZA, N(CI + 1, CJ + 1));
    altri.forEach(a => { const s = N(a.i, a.j + 1), d = N(a.i + 1, a.j + 1); a.nodo = agg(a.x, a.z + .26); slega(s, d); lega(a.nodo, s); lega(a.nodo, d); });
    passi = nodi.map(() => null);
    vicini = nodi.map((n, i) => i).filter(i => Math.abs(nodi[i].x) < 11.5 && nodi[i].z > -7.5 && nodi[i].z < 8 && i !== DOOR && !altri.some(a => a.nodo === i));
    LUCI = [{ x: LOC.x, y: .86, z: LOC.z + .5 }, ...altri.map(a => ({ x: a.x, y: .72, z: a.z + .42 }))];
    LUCI.forEach((l, i) => { Lp[i * 3] = l.x; Lp[i * 3 + 1] = l.y; Lp[i * 3 + 2] = l.z; });
  }                                        // prossimo passo verso ogni meta, calcolato quando serve
  function verso (meta) {
    if (passi[meta]) return passi[meta];
    const dist = new Float32Array(nodi.length).fill(1e9), pros = new Int16Array(nodi.length).fill(-1), visto = new Uint8Array(nodi.length); dist[meta] = 0; pros[meta] = meta;
    for (;;) { let m = -1; for (let i = 0; i < nodi.length; i++) if (!visto[i] && dist[i] < 1e9 && (m < 0 || dist[i] < dist[m])) m = i; if (m < 0) break; visto[m] = 1;
      for (const k of nodi[m].v) { const d = dist[m] + Math.hypot(nodi[m].x - nodi[k].x, nodi[m].z - nodi[k].z) * (1 + ((m * 31 + k * 17) % 7) * .025); if (d < dist[k]) { dist[k] = d; pros[k] = m; } } }
    return passi[meta] = pros;
  }
  const nodoEntro = (x, z, da, a) => { const l = vicini.filter(i => { const d = Math.hypot(nodi[i].x - x, nodi[i].z - z); return d >= da && d <= a; }); return l.length ? l[caso() * l.length | 0] : vicini[caso() * vicini.length | 0]; };

  // ------------------------------------------------------------------ le persone
  const NP = piccolo.matches ? 90 : 180, NS = 8, gente = [];                 // NS = i primi otto sono i protagonisti del momento
  let M = leggiM(), tempo = 0;
  const finestre = new Float32Array(8), scade = new Float32Array(8), altreLuci = [0, 0, 0], insegna = { lampo: 0 };
  let menu = 0, filo = null, cerchi = [], prenotato = tavoli.map(() => 0), prossimoScena = 0;
  function nasci (p, nodo) {
    const n = nodi[nodo]; p.a = nodo; p.b = nodo; p.s = 1; p.l = 1; p.meta = vicini[caso() * vicini.length | 0]; p.x = n.x; p.z = n.z; p.stato = 'va'; p.alfa = 0; p.fermo = 0; p.battito = 9; p.ruolo = null; p.caldo = 0; p.lanciato = false; p.eta = 0;
    avanza(p); p.s = caso() * p.l * .9; const q = dove(p); posto(p, q[0], q[1]);
  }
  const posto = (p, x, z) => { p.x = x; p.z = z; for (let i = 0; i < 9; i++) { p.scia[i * 2] = x; p.scia[i * 2 + 1] = z; } };
  function avanza (p) {                                                      // prende il tratto successivo
    const da = p.b; if (da === p.meta) return false; let k = verso(p.meta)[da]; if (k < 0) k = nodi[da].v[0];
    p.a = da; p.b = k; p.l = Math.hypot(nodi[k].x - nodi[da].x, nodi[k].z - nodi[da].z) || .01; p.s = 0; return true;
  }
  const dove = p => { const a = nodi[p.a], b = nodi[p.b], t = limita(p.s / p.l, 0, 1), dx = (b.x - a.x) / p.l, dz = (b.z - a.z) / p.l, f = p.b === DOOR || p.a === DOOR ? p.corsia * .35 : p.corsia; return [misto(a.x, b.x, t) - dz * f, misto(a.z, b.z, t) + dx * f]; };
  const gira = p => { const a = p.a; p.a = p.b; p.b = a; p.s = p.l - p.s; };
  const altrove = p => altri[(p.gusto * 997 | 0) % altri.length].nodo;
  const scelta = p => { if (p.voglia < M * .68) return DOOR; if (p.gusto < (M < .5 ? .62 : .3)) return altrove(p); return vicini[caso() * vicini.length | 0]; };
  function decidi (p) { if (p.ruolo) return; if (p.meta === DOOR ? p.voglia < M * .68 : p.voglia >= M * .68) return; p.meta = scelta(p); const k = verso(p.meta); if (p.b !== p.meta && k[p.b] === p.a) gira(p); }
  function inizia () {
    seme = 91; gente.length = 0; tempo = 0; finestre.fill(0); scade.fill(0); altreLuci.fill(0); cerchi = []; filo = null; prenotato = tavoli.map(() => 0); prossimoScena = .6; menu = 0;
    for (let i = 0; i < NP; i++) { const p = { voglia: caso(), gusto: caso(), vel: tra(.26, .62), corsia: tra(.07, .21), scia: new Float32Array(18), ts: 0 }; gente.push(p); nasci(p, vicini[caso() * vicini.length | 0]); p.meta = scelta(p); p.alfa = 1; p.prossima = tra(1, 14); if (i < NS) p.stato = 'riposo'; }
  }
  const occupa = () => { let k = 0; while (k < 8 && scade[k] > tempo) k++; if (k === 8) { k = 0; for (let i = 1; i < 8; i++) if (scade[i] < scade[k]) k = i; } scade[k] = tempo + tra(26, 48); };
  const cerchio = (x, z, max, caldo, forza, fine) => { if (cerchi.length < 40) cerchi.push({ x, z, t: 0, max, caldo, forza, dur: .5 + max * .34, fine }); };

  function protagonista (nodo) {
    let p = null; for (let i = 0; i < NS; i++) if (gente[i].stato === 'riposo') { p = gente[i]; break; } if (!p) return null;
    nasci(p, nodo); p.meta = DOOR; p.a = p.b = nodo; p.s = p.l = 1; avanza(p); posto(p, nodi[nodo].x, nodi[nodo].z); p.ruolo = momento; p.corsia = .05; p.vel = .66; return p;
  }
  function scena () {                                                        // ogni pochi secondi comincia una storia
    if (tempo < prossimoScena) return; prossimoScena = tempo + (momento === 'piatto' ? 3.6 : 2.7);
    const lontano = momento === 'piatto' || momento === 'prenota', nodo = lontano ? nodoEntro(porta.x, porta.z, 3, 5.6) : caso() < .25 ? nodoEntro(porta.x, porta.z, 2.2, 3.9) : PIAZZA;
    const p = protagonista(nodo); if (!p || !lontano) return;
    p.a = p.b = nodo; p.s = 0; p.l = 1; p.fermo = 9; p.battito = 0; p.stato = momento === 'piatto' ? 'cerca' : 'prenota';
    if (momento === 'prenota') { let t = prenotato.findIndex(v => v < tempo); if (t < 0) t = 0; filo = { p, t, q: 0, x: p.x, z: p.z, riesce: M >= .5, fatto: false }; }
  }
  const lascia = p => { p.stato = 'va'; p.ruolo = 'via'; p.eta = 0; p.meta = altrove(p); p.vel = .52; if (!avanza(p)) p.stato = 'riposo'; };

  function passo (dt) {
    tempo += dt; scena();
    for (let i = 0; i < NP; i++) {
      const p = gente[i]; if (p.stato === 'riposo') continue;
      p.battito += dt; const caldo = p.meta === DOOR && p.ruolo !== 'via' ? M : 0; p.caldo += (caldo - p.caldo) * Math.min(1, dt * 1.6);
      if (p.stato === 'dentro') { p.fermo -= dt; if (p.fermo <= 0) { nasci(p, vicini[caso() * vicini.length | 0]); p.meta = scelta(p); p.prossima = tra(3, 16); } continue; }
      if (p.stato === 'entra') { p.alfa -= dt * 1.9; p.z -= dt * .42; if (p.alfa <= 0) { p.alfa = 0; if (p.meta === DOOR) occupa(); else for (let k = 0; k < altri.length; k++) if (altri[k].nodo === p.meta) altreLuci[k] = 1; if (i < NS) p.stato = 'riposo'; else { p.stato = 'dentro'; p.fermo = tra(3, 9); } } continue; }
      p.alfa = Math.min(1, p.alfa + dt * 1.8);
      if (p.stato === 'porta') {                                             // davanti alla porta: legge, guarda, decide
        p.fermo -= dt; if (p.ruolo === 'menu') menu = Math.min(1, menu + dt * 3);
        if (p.fermo <= 0) { if (M >= .5) p.stato = 'entra'; else lascia(p); }
        continue;
      }
      if (p.stato === 'cerca') {                                             // chi cerca un piatto: l'onda parte dal telefono
        p.eta += dt; if (p.battito > 1.05 && p.eta < 2) { p.battito = 0; cerchio(p.x, p.z, 1.15, 0, .9); }
        if (p.eta > 1.25 && !p.lanciato) {
          p.lanciato = true; const d = Math.hypot(p.x - porta.x, p.z - porta.z);
          if (M >= .5) cerchio(p.x, p.z, d, 1, 1.9, () => { if (p.stato !== 'cerca') return; insegna.lampo = 1; cerchio(porta.x, porta.z, .9, 1, 1.8); p.stato = 'va'; avanza(p); });
          else cerchio(p.x, p.z, d * .55, 0, 1, () => { if (p.stato === 'cerca') lascia(p); });
        }
        continue;
      }
      if (p.stato === 'prenota') { p.eta += dt; if (p.battito > 1.3) p.battito = 0; continue; }
      if (p.stato === 'tavolo') { p.fermo -= dt; const t = tavoli[p.tavolo]; if (p.fermo <= 0) { p.stato = 'entra'; p.meta = DOOR; } else { p.x += (t.x + .2 - p.x) * Math.min(1, dt * 4); p.z += (t.z + .02 - p.z) * Math.min(1, dt * 4); } continue; }
      if (p.stato === 'alTavolo') { const t = tavoli[p.tavolo], dx = t.x + .2 - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), v = p.vel * dt; if (d <= v + .03) { p.stato = 'tavolo'; p.fermo = 5; } else { p.x += dx / d * v; p.z += dz / d * v; } scia(p, dt); continue; }
      if (p.stato === 'guarda') { p.fermo -= dt; if (p.fermo <= 0) p.stato = 'va'; continue; }
      // cammina
      if (!p.ruolo) { p.prossima -= dt; if (p.prossima <= 0) { p.prossima = tra(7, 19); if (Math.abs(p.x) < 10 && Math.abs(p.z) < 8) { p.stato = 'guarda'; p.fermo = tra(1.1, 2.6); p.battito = 0; decidi(p); if (momento === 'piatto' && caso() < .55) cerchio(p.x, p.z, tra(.55, .95), 0, .55); continue; } } }
      p.s += p.vel * dt;
      if (p.s >= p.l) {
        if (!avanza(p)) {
          if (p.meta === DOOR) { if (p.ruolo === 'menu' || p.ruolo === 'orario') { p.stato = 'porta'; p.fermo = p.ruolo === 'menu' ? 2.4 : 1.2; p.battito = 0; } else if (M >= .5) p.stato = 'entra'; else lascia(p); }
          else if (altri.some(a => a.nodo === p.meta)) p.stato = 'entra';
          else { if (p.ruolo === 'via') { if (i < NS) { p.stato = 'riposo'; continue; } p.ruolo = null; } p.meta = scelta(p); avanza(p); }
        }
      }
      if (i < NS && p.ruolo === 'via') { p.eta += dt; if (p.eta > 9) { p.alfa -= dt * 3.2; if (p.alfa <= 0) { p.stato = 'riposo'; continue; } } }
      const q = dove(p), k = 1 - Math.exp(-dt * 7); p.x += (q[0] - p.x) * k; p.z += (q[1] - p.z) * k; scia(p, dt);
    }
    // chi è fermo non si sovrappone
    for (let i = 0; i < NP; i++) { const p = gente[i]; if (p.stato !== 'guarda') continue; for (let j = i + 1; j < NP; j++) { const o = gente[j]; if (o.stato !== 'guarda') continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < .14 && d > .001) { const s = dt * .1 / d; p.x += dx * s; p.z += dz * s; o.x -= dx * s; o.z -= dz * s; } } }
    // la prenotazione
    if (filo) {
      filo.q += dt / 1.25; const t = tavoli[filo.t];
      if (filo.q >= 1 && !filo.fatto) { filo.fatto = true; const p = filo.p; if (p.stato === 'prenota') { if (filo.riesce) { prenotato[filo.t] = tempo + 11; cerchio(t.x, t.z, .55, 1, 1.9); p.tavolo = filo.t; p.stato = 'alTavolo'; p.vel = .66; } else lascia(p); } }
      if (filo.q > 2.4) filo = null;
    }
    for (let i = cerchi.length - 1; i >= 0; i--) { const c = cerchi[i]; c.t += dt / c.dur; if (c.t >= 1) { cerchi.splice(i, 1); if (c.fine) c.fine(); } }
    for (let k = 0; k < 8; k++) { const acceso = scade[k] > tempo && M > .5 ? 1 : 0; finestre[k] += (acceso - finestre[k]) * Math.min(1, dt * 2.4); }
    if (M < .5) for (let k = 0; k < 8; k++) scade[k] = Math.min(scade[k], tempo + k * .12);
    for (let k = 0; k < 3; k++) altreLuci[k] = Math.max(0, altreLuci[k] - dt * .25);
    insegna.lampo = Math.max(0, insegna.lampo - dt * 1.4);
    let legge = false; for (let i = 0; i < NS; i++) if (gente[i].stato === 'porta' && gente[i].ruolo === 'menu') legge = true; if (!legge) menu = Math.max(0, menu - dt * 1.3);
  }
  function scia (p, dt) { p.ts += dt; if (p.ts > .12) { p.ts = 0; p.scia.copyWithin(2, 0, 16); p.scia[0] = p.x; p.scia[1] = p.z; } }
  function cambiaM () {                                                      // l'insegna cambia: chi è per strada guarda il telefono, uno dopo l'altro
    for (const p of gente) if (!p.ruolo && p.stato !== 'riposo') p.prossima = Math.min(p.prossima, .2 + caso() * 3.2);
  }

  // ------------------------------------------------------------------ programmi
  let LUCI = []; const Lp = new Float32Array(12);
  const LUCE = norma([-.78, .56, .34]);
  const COMUNE = `
uniform vec3 uEye, uLp[4], uLc[4]; uniform float uM; uniform sampler2D uMap; uniform vec4 uArea;
const vec3 SOLE=vec3(${LUCE.map(v => v.toFixed(4))});
vec4 mappa(vec2 xz){ return texture(uMap,(xz-uArea.xy)/uArea.zw); }
vec3 lampade(vec3 p, vec3 n){
  vec4 mp=mappa(p.xz+n.xz*.16); vec3 s=vec3(0);
  for(int i=0;i<4;i++){ vec3 d=uLp[i]-p; float r2=dot(d,d); float vis=i==0?mp.g:mp.b; float nl=max(dot(n,d*inversesqrt(r2+1e-4)),0.);
    float cad=i==0? 1./(1.+r2*1.0+r2*r2*.08) : 1./(1.+r2*2.6+r2*r2*.5);
    s+=uLc[i]*nl*cad*vis*smoothstep(64.,9.,r2); }
  return s; }
float nebbia(vec3 p){ vec2 d=(p.xz-vec2(-.6,.4))/vec2(12.8,8.6); return 1.-smoothstep(.34,1.12,length(d)); }`;
  const VC = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aU; layout(location=3) in vec2 aT;
uniform mat4 uVP, uSVP; uniform float uSpec; out vec3 vP, vN; out vec4 vU, vS; flat out vec2 vT;
void main(){ vP=aP; vN=aN; vU=aU; vT=aT; vS=uSVP*vec4(aP+aN*.025,1.); vec3 p=aP; p.y*=uSpec; gl_Position=uVP*vec4(p,1.); }`;
  const FC = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN; in vec4 vU, vS; flat in vec2 vT; uniform sampler2DShadow uOm; uniform float uWin[8], uAlt[3], uMenu, uSerr, uSegno, uPorta; out vec4 o;
${COMUNE}
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ombra(){ vec3 q=vS.xyz/vS.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.; float s=0.; vec2 t=vec2(1./2048.);
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uOm,vec3(q.xy+vec2(i,j)*t*1.3,q.z-.0012)); return s/9.; }
float buco(vec2 p, vec2 b, float aa){ vec2 d=abs(p)-b; return 1.-smoothstep(-aa,aa,max(d.x,d.y)); }
void main(){
  int k=int(vT.x+.5); vec3 n=normalize(vN), v=normalize(uEye-vP); vec2 uv=vU.xy, dim=vU.zw; float aa=max(fwidth(uv.x),fwidth(uv.y))*.75+1e-4;
  vec3 alb=vec3(.027,.0283,.031); float lucido=.10, lucen=24.; vec3 emi=vec3(0);
  float bordo=1.-smoothstep(0.,.016+aa,min(min(uv.x,dim.x-uv.x),min(uv.y,dim.y-uv.y)));
  if(k==1){ float riga=abs(fract(uv.y/.085)-.5)*2.; float coppo=abs(fract(uv.x/.07+floor(uv.y/.085)*.5)-.5)*2.; float f=smoothstep(.02,.09,aa); alb=mix(vec3(.026,.027,.029)*(.45+.75*smoothstep(.0,.8,riga))*(.82+.3*coppo),vec3(.024,.025,.027),f); alb*=.85+.35*h21(vec2(vT.y,3.)); lucido=.34; lucen=18.; }
  else if(k==2){ alb=vec3(.040,.042,.046); lucido=.3; }
  else if(k==11){ alb=vec3(.022,.028,.028)*(.7+.6*h21(floor(vP.xz*40.)+floor(vP.y*40.))); lucido=.05; }
  else if(k==12){ alb=vec3(.055,.055,.060); lucido=.5; lucen=60.; }
  else { alb*=.8+.45*h21(vec2(vT.y,7.)); }
  if(k==0){
    float passo=.30+vT.y*.08; float n_=max(1.,floor((dim.x-.12)/passo)); float cw=(dim.x-.12)/n_; float ix=floor((uv.x-.06)/cw); float iy=floor((uv.y-.10)/.36);
    vec2 f=vec2((uv.x-.06)-(ix+.5)*cw,(uv.y-.10)-(iy+.5)*.36);
    float dentro=step(0.,ix)*step(ix,n_-1.)*step(0.,iy)*step(.10+(iy+1.)*.36,dim.y+.04);
    float tel=buco(f,vec2(.068,.108),aa)*dentro, vetro=buco(f,vec2(.052,.092),aa)*dentro;
    alb=mix(alb,vec3(.062,.065,.075),tel); alb=mix(alb,vec3(.006,.008,.012),vetro); lucido=mix(lucido,.9,vetro); lucen=mix(lucen,90.,vetro);
    float davanzale=buco(f+vec2(0,.122),vec2(.082,.012),aa)*dentro; alb=mix(alb,vec3(.095),davanzale);
    float r=h21(vec2(ix+vT.y*91.,iy*7.3+dim.x*13.+floor(vP.x+vP.z)));
    float acc=step(.935,r); float tenda=.55+.45*smoothstep(-.09,.09,f.y); float croce=1.-buco(f,vec2(.006,.2),aa)*.7;
    vec3 tono=mix(vec3(.55,.66,.9),vec3(1.,.66,.36),step(.95,r));
    emi+=vetro*acc*tono*tenda*croce*(.28+.5*h21(vec2(r,2.)));
    float zoc=1.-smoothstep(.07,.09,uv.y); alb=mix(alb,vec3(.055,.057,.064),zoc*.6);
  }
  if(k==9){ float corso=smoothstep(.82,.96,abs(fract(uv.y/.07)-.5)*2.); alb=mix(vec3(.040,.042,.048),vec3(.115,.106,.096),uM)*(1.-.18*corso*step(uv.y,.58)); lucido=.15; }
  float alto=clamp(vP.y/.5,0.,1.); vec4 mp=mappa(vP.xz+n.xz*.22);
  float ao=mix(.30,1.,alto)*(1.-.45*mp.r*(1.-clamp(vP.y,0.,1.)));
  float omb=ombra(); float nl=max(dot(n,SOLE),0.);
  vec3 luna=mix(vec3(.60,.65,.76),vec3(.68,.70,.77),uM);
  vec3 cielo=mix(vec3(.130,.140,.172),vec3(.170,.175,.198),uM)*(.35+.65*max(n.y,0.))+vec3(.056,.060,.074)*max(n.z,0.);
  vec3 lamp=lampade(vP,n);
  vec3 c=alb*(cielo*ao*1.15+luna*nl*omb*2.7+lamp*4.2*ao);
  vec3 hh=normalize(SOLE+v); c+=luna*pow(max(dot(n,hh),0.),lucen)*lucido*omb*.55;
  for(int i=0;i<2;i++){ vec3 d=uLp[i]-vP; vec3 l=normalize(d); vec3 h2=normalize(l+v); c+=uLc[i]*pow(max(dot(n,h2),0.),lucen)*lucido*.5/(1.+dot(d,d)*.9)*(i==0?mp.g:mp.b)*step(0.,dot(n,l)); }
  c+=bordo*(luna*mix(.85,1.,uM)*(.024+.17*omb*max(nl,.15))+lamp*.34+vec3(.007,.008,.010))*(k==11?0.:1.)*ao;
  c+=pow(1.-max(dot(n,v),0.),4.)*vec3(.014,.016,.022);
  if(k==3){ int i=int(vT.y+.5); float a=uWin[i]; vec2 p=uv-dim*.5; float telaio=1.-buco(p,dim*.5-.025,aa); float montanti=max(buco(p,vec2(.008,1.),aa),buco(p-vec2(0,dim.y*.16),vec2(1.,.007),aa));
    float base=(i<4?uPorta*.34:uPorta*.028); float sagoma=a*smoothstep(.0,.35,1.-abs(fract(uv.x*7.+float(i)*.37)-.5)*2.)*step(uv.y,dim.y*(.34+.12*h21(vec2(floor(uv.x*7.),float(i)))));
    vec3 int_=vec3(1.,.66,.34)*(base+a*1.15)*(.65+.55*smoothstep(0.,dim.y,uv.y))*(1.-.65*sagoma*step(float(i),3.5));
    c=vec3(.004,.005,.008)+pow(max(dot(n,normalize(SOLE+v)),0.),60.)*.2+vec3(.008,.012,.02)*smoothstep(0.,dim.y,uv.x+uv.y*.6); emi+=int_*(1.-montanti*.75)*(1.-telaio); c=mix(c,vec3(.10,.095,.09)*(.25+lamp*2.),telaio); }
  if(k==4){ vec3 caldo=vec3(1.,.77,.52); c=vec3(.09,.09,.095)*(.5+.5*nl); emi+=caldo*uSegno*(vT.y>.5?1.25:1.45); }
  if(k==5){ vec2 p=uv-dim*.5; float anta=max(buco(p,vec2(.006,1.),aa),1.-buco(p,dim*.5-.022,aa)); c=vec3(.006); emi+=vec3(1.,.72,.42)*uPorta*(1.-anta)*(1.5-.8*uv.y/dim.y); c+=anta*.03; }
  if(k==8){ if(uv.y<dim.y*(1.-uSerr)) discard; float lama=smoothstep(.55,.95,abs(fract(uv.y/.05)-.5)*2.); c=alb*.6+vec3(.085,.10,.14)*(1.-lama*.8)*(.5+omb); c+=lamp*.3; emi=vec3(0); }
  if(k==7){ if(uMenu<.01) discard; vec2 p=uv/dim; float righe=step(.5,fract(p.y*8.))*step(.14,p.x)*step(p.x,.52+.3*h21(vec2(floor(p.y*8.),1.)))*step(.12,p.y)*step(p.y,.8); float tit=step(.84,p.y)*step(p.y,.9)*step(.25,p.x)*step(p.x,.75);
    c=vec3(.03); emi=mix(vec3(.05,.07,.11)*(1.+righe*2.),vec3(1.,.9,.76)*(1.05-(righe+tit)*.95),smoothstep(.2,.8,uM))*uMenu; }
  if(k==6){ int i=int(vT.y); vec3 tono=mix(vec3(.62,.76,1.),vec3(.78,.80,.86),uM); float a=mix(1.,.34,uM)*(1.+uAlt[i]*.5); vec2 p=uv-dim*.5; float m_=max(buco(p,vec2(.006,1.),aa),1.-buco(p,dim*.5-.02,aa));
    c=vec3(.01); emi+=tono*a*(1.-m_*.85)*(.45+.6*smoothstep(0.,dim.y,uv.y))*(1.-.5*step(uv.y,dim.y*(.3+.2*h21(vec2(floor(uv.x*11.),2.))))*step(.4,fract(uv.x*11.))); }
  if(k==10){ vec3 tono=mix(vec3(.7,.83,1.),vec3(.72,.76,.86),uM); c=vec3(.02); emi+=tono*mix(1.7,.5,uM); }
  float neb=nebbia(vP); o=vec4((c+emi)*neb*neb,1.); }`;
  const VT = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec4 uArea; out vec3 vP; void main(){ vP=vec3(uArea.x+aP.x*uArea.z,0.,uArea.y+aP.y*uArea.w); gl_Position=uVP*vec4(vP,1.); }`;
  const FT = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 vP; uniform sampler2DShadow uOm; uniform sampler2D uRif; uniform mat4 uSVP; uniform vec2 uRis; uniform float uPorta; uniform vec4 uPiazza; out vec4 o;
${COMUNE}
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vec3 v=normalize(uEye-vP); vec4 mp=mappa(vP.xz);
  float piazza=step(abs(vP.x-uPiazza.x),uPiazza.z)*step(abs(vP.z-uPiazza.y),uPiazza.w);
  vec2 g=vP.xz/mix(vec2(.11,.085),vec2(.19,.13),piazza); g.x+=step(1.,mod(g.y,2.))*.5;
  vec2 id=floor(g), f=fract(g)-.5; float fw=max(fwidth(g.x),fwidth(g.y)); float sfuma=1.-smoothstep(.35,.9,fw);
  float fuga=smoothstep(.34,.50,max(abs(f.x),abs(f.y)))*sfuma*(1.-piazza*.72); float r=h21(id);
  vec3 n=normalize(vec3((f.x*.55+(h21(id+3.1)-.5)*.22)*sfuma*(1.-piazza*.7),1.,(f.y*.55+(h21(id+9.7)-.5)*.22)*sfuma*(1.-piazza*.7)));
  float bagnato=smoothstep(.25,.75,.5+.3*sin(vP.x*1.7+sin(vP.z*1.3))+.25*sin(vP.z*2.6-vP.x*.8));
  vec3 alb=vec3(.037,.038,.042)*(.75+.5*r)*(1.-fuga*.72)*(1.+piazza*.18);
  vec4 q4=uSVP*vec4(vP,1.); vec3 q=q4.xyz/q4.w*.5+.5; float omb=1.;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ omb=0.; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) omb+=texture(uOm,vec3(q.xy+vec2(i,j)/900.,q.z-.0009)); omb/=9.; }
  float ao=1.-.82*mp.r;
  vec3 luna=mix(vec3(.60,.65,.76),vec3(.68,.70,.77),uM);
  vec3 lamp=lampade(vP+vec3(0,.01,0),vec3(0,1,0));
  vec3 c=alb*(mix(vec3(.135,.148,.185),vec3(.18,.19,.22),uM)*ao+luna*SOLE.y*omb*1.7*ao+lamp*6.6*mix(1.,ao,.6));
  vec3 h=normalize(SOLE+v); c+=luna*pow(max(dot(n,h),0.),70.)*omb*.16*(.4+bagnato)*(1.-fuga);
  for(int i=0;i<4;i++){ vec3 d=uLp[i]-vP; float r2=dot(d,d); vec3 l=d*inversesqrt(r2); float s=pow(max(dot(n,normalize(l+v)),0.),mix(24.,130.,bagnato)); float vis=i==0?mp.g:mp.b; c+=uLc[i]*s*vis*(.10+.28*bagnato)/(1.+r2*(i==0?.32:.8))*(1.-fuga*.8); }
  vec2 st=gl_FragCoord.xy/uRis+n.xz*.011; float sp=mix(3.4,1.2,bagnato)/uRis.y;
  vec3 rif=texture(uRif,st).rgb*.28; for(int i=1;i<=3;i++){ rif+=(texture(uRif,st+vec2(0,sp*float(i)*1.6)).rgb+texture(uRif,st-vec2(0,sp*float(i)*1.6)).rgb)*(.19-.045*float(i))*1.2; }
  float fre=.34+.66*pow(1.-max(v.y,0.),3.);
  c+=(alb*2.2+vec3(.004))*uLc[0]*exp(-length(vP.xz-uLp[0].xz)*.34)*(.35+.65*mp.g)*ao*(1.-fuga*.5)*1.35;
  c+=rif*fre*(.5+1.5*bagnato+piazza*.35)*(1.-fuga*.6);
  c+=uLc[0]*uPorta*exp(-pow((vP.x)/(.22+max(0.,vP.z+.5)*.34),2.))*smoothstep(1.9,-.4,vP.z)*step(-.52,vP.z)*.055*(.6+.4*r)*(1.-fuga*.6);
  float neb=nebbia(vP); o=vec4(c*neb*neb,1.); }`;
  const VO = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uSVP; void main(){ gl_Position=uSVP*vec4(aP,1.); }`, FO = `#version 300 es
precision highp float; void main(){}`;
  // tratti di luce: capsule orientate sullo schermo, da un punto a un altro
  const VG = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC;
uniform mat4 uVP; uniform vec2 uRis; uniform float uSpec; out vec2 vQ; out vec4 vC; out float vL;
void main(){ vec3 A=aA.xyz, B=aB.xyz; A.y*=uSpec; B.y*=uSpec; vec4 a=uVP*vec4(A,1.), b=uVP*vec4(B,1.);
  vec2 sa=a.xy/a.w*uRis*.5, sb=b.xy/b.w*uRis*.5; vec2 d=sb-sa; float l=length(d); vec2 u=l>.01?d/l:vec2(1,0), v=vec2(-u.y,u.x);
  float ra=aA.w*uRis.y*1.7/a.w, rb=aB.w*uRis.y*1.7/b.w; float capo=step(0.,aQ.x); float r=mix(ra,rb,capo);
  vec2 p=mix(sa,sb,capo)+u*aQ.x*r+v*aQ.y*r; vec4 c=mix(a,b,capo); vQ=vec2((capo*l+aQ.x*r)/max(r,.01),aQ.y); vL=l/max(r,.01); vC=aC;
  gl_Position=vec4(p/(uRis*.5)*c.w,c.z-.04,c.w); }`;
  const FG = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; in float vL; out vec4 o;
void main(){ float x=vQ.x-clamp(vQ.x,0.,vL); float d=length(vec2(x,vQ.y)); float a=exp(-d*d*13.)+.20*exp(-d*d*3.2); a*=smoothstep(1.,.6,d); o=vec4(vC.rgb*vC.a*a,1.); }`;
  // aloni e onde a terra
  const VA = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aC; uniform mat4 uVP; out vec2 vQ; out vec4 vC; flat out float vT;
void main(){ vQ=aQ; vC=aC; vT=aA.w; gl_Position=uVP*vec4(aA.x+aQ.x*aA.z,.012,aA.y+aQ.y*aA.z,1.); }`;
  const FA = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; flat in float vT; out vec4 o;
void main(){ float d=length(vQ); if(d>1.) discard; float a; if(vT<0.){ a=exp(-d*d*5.)*(1.-d); } else { float w=clamp(vT,.008,.3); a=exp(-pow((d-(1.-w*2.2))/w,2.))+.16*smoothstep(1.-w*9.,1.-w*2.,d)*step(d,1.-w*2.2); } o=vec4(vC.rgb*vC.a*a,1.); }`;
  const VQ = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vU=p; gl_Position=vec4(p*2.-1.,0,1); }`;
  const FB = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uS; uniform vec2 uPx; uniform float uSoglia; out vec4 o;
void main(){ vec3 c=vec3(0); c+=texture(uS,vU).rgb*4.; c+=texture(uS,vU+uPx*vec2(1,1)).rgb; c+=texture(uS,vU+uPx*vec2(-1,1)).rgb; c+=texture(uS,vU+uPx*vec2(1,-1)).rgb; c+=texture(uS,vU+uPx*vec2(-1,-1)).rgb; c/=8.;
  if(uSoglia>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-uSoglia)/max(l,1e-4); } o=vec4(c,1.); }`;
  const FF = `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uS, uB0, uB1, uB2, uB3; uniform float uBassa; out vec4 o;
vec3 aces(vec3 c){ return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }
void main(){ vec3 c=texture(uS,vU).rgb; vec3 bl=texture(uB0,vU).rgb*.20+texture(uB1,vU).rgb*.24+texture(uB2,vU).rgb*.26+texture(uB3,vU).rgb*.30;
  c+=bl*.85;
  vec2 q=vU-vec2(.5,.5); c*=1.-.45*smoothstep(.30,.72,length(q*vec2(1.,.8)));
  c=aces(c*1.08); c=pow(c,vec3(1./2.2));
  float f=smoothstep(0.,uBassa,vU.y)*smoothstep(1.,.86,vU.y)*smoothstep(0.,.07,vU.x)*smoothstep(1.,.93,vU.x); c*=f;
  float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g/255.*step(.002,max(c.r,max(c.g,c.b)))*1.6;
  o=vec4(c,1.); }`;

  // ------------------------------------------------------------------ risorse GL
  let P = null, VAO = null, FBO = null, TEX = null, sonoPronto = false, larga = 0, alta = 0, W = 0, H = 0, scalaQ = 1, hdr = false, nCampioni = 4;
  const AREA = [-20, -16, 40, 30], SVP = new Float32Array(16), VP = new Float32Array(16);
  const tampone = (dati, uso = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dati, uso); return b; };
  const attr = (i, n, passoB, off, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, passoB, off); gl.vertexAttribDivisor(i, div); };
  const NG = 4200, NA = 420, datiG = new Float32Array(NG * 12), datiA = new Float32Array(NA * 8); let nG = 0, nA = 0, bufG, bufA;
  const SM = 512;
  function* mappaTerra () {                                                  // R = ombra di contatto, G = luce del tuo locale, B = luce degli altri
    const S = SM, d = new Uint8Array(S * S * 4), px = w => (w - AREA[0]) / AREA[2] * S, py = w => (w - AREA[1]) / AREA[3] * S;
    let a = new Float32Array(S * S), b = new Float32Array(S * S); const somma = new Float32Array(S * S);
    for (const q of piante) {                                                // sagome piene, riga per riga
      const P = q.map(p => [px(p[0]), py(p[1])]), y0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[1])))), y1 = Math.min(S - 1, Math.ceil(Math.max(...P.map(p => p[1]))));
      for (let y = y0; y <= y1; y++) { const c = y + .5; let s = 1e9, e = -1e9; for (let i = 0; i < P.length; i++) { const u = P[i], v = P[(i + 1) % P.length]; if ((u[1] <= c) === (v[1] <= c)) continue; const x = u[0] + (c - u[1]) / (v[1] - u[1]) * (v[0] - u[0]); s = Math.min(s, x); e = Math.max(e, x); } for (let x = Math.max(0, Math.round(s)); x < Math.min(S, Math.round(e)); x++) a[y * S + x] = 1; }
      yield;
    }
    for (const [r, peso] of [[1, .42], [3, .36], [7, .24]]) {
      for (let giro = 0; giro < 3; giro++) for (let asse = 0; asse < 2; asse++) {
        const lungo = asse ? S : 1, salto = asse ? 1 : S, n = 2 * r + 1;
        for (let j = 0; j < S; j++) { const o = j * salto; let t = 0; for (let i = -r; i <= r; i++) t += a[o + limita(i, 0, S - 1) * lungo]; for (let i = 0; i < S; i++) { b[o + i * lungo] = t / n; t += a[o + Math.min(S - 1, i + r + 1) * lungo] - a[o + Math.max(0, i - r) * lungo]; } if ((j & 31) === 31) yield; }
        const c = a; a = b; b = c;
      }
      for (let k = 0; k < S * S; k++) somma[k] += a[k] * peso; yield;
    }
    for (let k = 0; k < S * S; k++) { d[k * 4] = Math.min(255, somma[k] * 255); d[k * 4 + 3] = 255; }
    yield;
    const lati = []; for (const q of piante) q.forEach((u, i) => { const v = q[(i + 1) % q.length]; lati.push([u[0], u[1], v[0], v[1]]); });
    for (let l = 0; l < LUCI.length; l++) {
      const lx = LUCI[l].x, lz = LUCI[l].z, raggio = l ? 5 : 8, canale = l ? 2 : 1, G = l ? 112 : 160, liv = new Float32Array(G * G), passoG = raggio * 2 / G;
      const vicino = lati.filter(s => Math.min(Math.hypot(s[0] - lx, s[1] - lz), Math.hypot(s[2] - lx, s[3] - lz)) < raggio + 1);
      for (let j = 0; j < G; j++) { for (let i = 0; i < G; i++) { const tx = lx - raggio + (i + .5) * passoG, tz = lz - raggio + (j + .5) * passoG; let tot = 0;
          for (let o = -1; o <= 1; o++) { const ax = lx + o * .55, az = lz; let libero = 1;
            for (let q = 0; q < vicino.length; q++) { const s = vicino[q], rx = tx - ax, rz = tz - az, sx = s[2] - s[0], sz = s[3] - s[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue; const t = ((s[0] - ax) * sz - (s[1] - az) * sx) / den, u = ((s[0] - ax) * rz - (s[1] - az) * rx) / den; if (t > .001 && t < .985 && u >= 0 && u <= 1) { libero = 0; break; } }
            tot += libero; }
          liv[j * G + i] = tot / 3; }
        if ((j & 3) === 3) yield; }
      for (let y = Math.max(0, Math.floor(py(lz - raggio))); y < Math.min(S, py(lz + raggio)); y++) { for (let X = Math.max(0, Math.floor(px(lx - raggio))); X < Math.min(S, px(lx + raggio)); X++) {
          const gx = limita(((AREA[0] + X / S * AREA[2]) - (lx - raggio)) / passoG - .5, 0, G - 1.001), gz = limita(((AREA[1] + y / S * AREA[3]) - (lz - raggio)) / passoG - .5, 0, G - 1.001), i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j;
          const v = misto(misto(liv[j * G + i], liv[j * G + i + 1], fx), misto(liv[(j + 1) * G + i], liv[(j + 1) * G + i + 1], fx), fz);
          const k = (y * S + X) * 4 + canale; d[k] = Math.max(d[k], v * 255); }
        if ((y & 31) === 31) yield; }
    }
    return d;
  }
  let terra = null;
  const avviaProgramma = (v, f) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.linkProgram(p); return { p, sh }; };
  function chiudiProgramma ({ p, sh }) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sh.map(q => gl.getShaderInfoLog(q)).join('\n') || gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  function* prepara () {
    if (!MESH) { yield* quartiere(); yield true; MESH = new Float32Array(V); V.length = 0; grafo(); yield true; }
    const parallelo = gl.getExtension('KHR_parallel_shader_compile');
    hdr = !!gl.getExtension('EXT_color_buffer_float'); nCampioni = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    const attesi = { citta: [VC, FC], terra: [VT, FT], ombra: [VO, FO], tratti: [VG, FG], aloni: [VA, FA], sfoca: [VQ, FB], fine: [VQ, FF] }, inCorso = {};
    for (const k in attesi) { inCorso[k] = avviaProgramma(...attesi[k]); yield true; }
    if (parallelo) while (Object.values(inCorso).some(o => !gl.getProgramParameter(o.p, parallelo.COMPLETION_STATUS_KHR))) yield true;
    P = {}; for (const k in inCorso) { P[k] = chiudiProgramma(inCorso[k]); yield true; }
    terra = terra || (yield* mappaTerra()); yield true;
    VAO = {};
    VAO.citta = gl.createVertexArray(); gl.bindVertexArray(VAO.citta); tampone(MESH); attr(0, 3, 48, 0); attr(1, 3, 48, 12); attr(2, 4, 48, 24); attr(3, 2, 48, 40);
    const quad = new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), quad2 = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    VAO.terra = gl.createVertexArray(); gl.bindVertexArray(VAO.terra); tampone(quad); attr(0, 2, 8, 0);
    VAO.tratti = gl.createVertexArray(); gl.bindVertexArray(VAO.tratti); tampone(quad2); attr(0, 2, 8, 0); bufG = tampone(datiG, gl.DYNAMIC_DRAW); attr(1, 4, 48, 0, 1); attr(2, 4, 48, 16, 1); attr(3, 4, 48, 32, 1);
    VAO.aloni = gl.createVertexArray(); gl.bindVertexArray(VAO.aloni); tampone(quad2); attr(0, 2, 8, 0); bufA = tampone(datiA, gl.DYNAMIC_DRAW); attr(1, 4, 32, 0, 1); attr(2, 4, 32, 16, 1);
    VAO.vuoto = gl.createVertexArray(); gl.bindVertexArray(null);
    TEX = {};
    TEX.terra = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TEX.terra); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, terra); gl.generateMipmap(gl.TEXTURE_2D); param(gl.LINEAR_MIPMAP_LINEAR);
    yield true;
    // ombra della luce di taglio: la città non si muove, si calcola una volta
    TEX.ombra = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TEX.ombra); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048); param(gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, TEX.ombra, 0); gl.drawBuffers([gl.NONE]);
    { const z = LUCE, x = norma(vett([0, 1, 0], z)), y = vett(z, x), R = 19, c = [-.6, 0, 0], D = 30, e = [c[0] + z[0] * D, c[1] + z[1] * D, c[2] + z[2] * D];
      const Vs = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, e), -punto(y, e), -punto(z, e), 1], Q = [1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / 60, 0, 0, 0, -1, 1]; moltiplica(SVP, Q, Vs); }
    gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.ombra.p); gl.uniformMatrix4fv(P.ombra.u.uSVP, false, SVP); gl.bindVertexArray(VAO.citta); gl.drawArrays(gl.TRIANGLES, 0, MESH.length / 12);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
    yield true;
  }
  function param (min) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  function moltiplica (o, a, b) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } }
  function quadroColore (w, h, profondo, msaa) {
    const fb = gl.createFramebuffer(), o = { fb, w, h, rb: [], tex: null }; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const fmt = hdr ? gl.RGBA16F : gl.RGBA8;
    if (msaa) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, msaa, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); o.rb.push(r); }
    else { o.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); param(gl.LINEAR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0); }
    if (profondo) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (msaa) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, msaa, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); o.rb.push(r); }
    return o;
  }
  const libera = o => { gl.deleteFramebuffer(o.fb); o.rb.forEach(r => gl.deleteRenderbuffer(r)); if (o.tex) gl.deleteTexture(o.tex); };
  function misura () {
    const r = tela.getBoundingClientRect(); larga = r.width; alta = r.height; if (!larga || !alta) return;
    const dpr = Math.min(devicePixelRatio || 1, 2) * scalaQ, w = Math.max(2, Math.round(larga * dpr)), h = Math.max(2, Math.round(alta * dpr)); if (w === W && h === H && FBO) { inquadra(); return; }
    W = w; H = h; tela.width = w; tela.height = h; if (!sonoPronto) return; inquadra();
    if (FBO) [FBO.ms, FBO.scena, FBO.rif, ...FBO.giu].forEach(libera);
    FBO = { ms: quadroColore(w, h, true, nCampioni), scena: quadroColore(w, h, false, 0), rif: quadroColore(w >> 1, h >> 1, true, 0), giu: [] };
    for (let i = 1; i <= 4; i++) FBO.giu.push(quadroColore(Math.max(2, w >> i), Math.max(2, h >> i), false, 0));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ------------------------------------------------------------------ la macchina
  const punta = { x: 0, y: 0, mx: 0, my: 0 }; let scorre = 0, giu = 0, lontano = 1, tetto = 0, fondo = 1e9; const occhio = [0, 0, 0], Vm = new Float32Array(16), Pm = new Float32Array(16);
  function macchina () {
    const asp = larga / alta, st = asp < 1.05, fov = 23 * Math.PI / 180, t = Math.tan(fov / 2);
    const larghezza = st ? 6.6 : limita(6.4 + asp * 3.2, 10, 12.6), dist = Math.max(larghezza / (2 * t * asp), (st ? 9 : 7.9) / (2 * t)) * .87 * lontano;
    const mira = st ? [.02, .5, .35] : [-larghezza * .11, .35, .45];
    const imb = -.23 + punta.mx * .07 + scorre * .03, pit = .76 - punta.my * .045 + scorre * .04;
    occhio[0] = mira[0] + Math.sin(imb) * Math.cos(pit) * dist; occhio[1] = mira[1] + Math.sin(pit) * dist; occhio[2] = mira[2] + Math.cos(imb) * Math.cos(pit) * dist;
    const z = norma(sub(occhio, mira)), x = norma(vett([0, 1, 0], z)), y = vett(z, x), f = 1 / t, n = 2, l = 90;
    Vm.set([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, occhio), -punto(y, occhio), -punto(z, occhio), 1]);
    Pm.set([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]); Pm[9] = 2 * giu / alta; moltiplica(VP, Pm, Vm);
  }
  const proietta = (x, y, z) => { const q = i => VP[i] * x + VP[4 + i] * y + VP[8 + i] * z + VP[12 + i], w = q(3); return [(q(0) / w * .5 + .5) * larga, (.5 - q(1) / w * .5) * alta]; };
  function inquadra () {                                                     // locale, insegna ed etichetta stanno fra i comandi e i testi, misurati
    if (!larga || !alta) return; const c = tela.getBoundingClientRect(), banco = sez.querySelector('.banco');
    const sotto = e => e ? e.getBoundingClientRect() : null, b = sotto(banco);
    tetto = b && b.height && b.top < c.top + c.height / 2 ? Math.max(0, b.bottom - c.top) : 0;
    fondo = c.height; for (const e of [elV, elS]) { const r = sotto(e); if (r && r.height && r.top > c.top + c.height * .3) fondo = Math.min(fondo, r.top - c.top); }
    const salva = [punta.mx, punta.my, scorre]; punta.mx = punta.my = scorre = 0; giu = 0; lontano = 1;
    const misure = () => { macchina(); return [proietta(LOC.x, LOC.h + .55, LOC.z - LOC.d / 2)[1] - 24 - (qui.offsetHeight || 30), proietta(LOC.x, 0, LOC.z + .25)[1]]; };
    let [a, z] = misure(); const libero = fondo - tetto - 16; if (z - a > libero && libero > 60) { lontano = Math.min(1.6, (z - a) / libero); [a, z] = misure(); }
    const spazio = Math.max(0, libero - (z - a)); giu = tetto + 8 + Math.min(spazio * .55, spazio) - a;
    [punta.mx, punta.my, scorre] = salva;
  }
  // l'etichetta
  let qui = campo.querySelector('.qui'); if (!qui) { qui = document.createElement('p'); qui.className = 'qui'; campo.append(qui); }
  if (!qui.textContent.trim()) qui.textContent = 'Il tuo locale';
  qui.style.cssText += ';position:absolute;left:0;top:0;margin:0;pointer-events:none;white-space:nowrap;font-size:14px;line-height:1;font-weight:450;color:#f4efe8;background:rgba(0,0,0,.74);padding:8px 12px;border-radius:8px;z-index:1';
  const stelo = document.createElement('i'); stelo.setAttribute('aria-hidden', 'true'); stelo.style.cssText = 'position:absolute;left:50%;top:100%;width:1px;height:24px;background:linear-gradient(#f4efe8aa,#f4efe800)'; qui.append(stelo);

  // ------------------------------------------------------------------ disegno
  const colore = (p) => { const k = p.caldo; return [misto(misto(.56, .80, M), 1, k), misto(misto(.72, .83, M), .66, k), misto(misto(1, .92, M), .32, k)]; };
  function tratto (ax, ay, az, ar, bx, by, bz, br, c, a) { if (nG >= NG || a <= .004) return; const o = nG++ * 12; datiG[o] = ax; datiG[o + 1] = ay; datiG[o + 2] = az; datiG[o + 3] = ar; datiG[o + 4] = bx; datiG[o + 5] = by; datiG[o + 6] = bz; datiG[o + 7] = br; datiG[o + 8] = c[0]; datiG[o + 9] = c[1]; datiG[o + 10] = c[2]; datiG[o + 11] = a; }
  const luce = (x, y, z, r, c, a) => tratto(x, y, z, r, x, y, z, r, c, a);
  function alone (x, z, r, tipo, c, a) { if (nA >= NA || a <= .004) return; const o = nA++ * 8; datiA[o] = x; datiA[o + 1] = z; datiA[o + 2] = r; datiA[o + 3] = tipo; datiA[o + 4] = c[0]; datiA[o + 5] = c[1]; datiA[o + 6] = c[2]; datiA[o + 7] = a; }
  const CALDO = [1, .76, .48], BIANCO = [1, .82, .62], FREDDO = [.55, .72, 1], SCHERMO = [.78, .88, 1], LAMPIONE = [1, .8, .58];
  const neb = (x, z) => 1 - liscio(.34, 1.12, Math.hypot((x + .6) / 12.8, (z - .4) / 8.6));
  const lampioni = [N(CI - 1, CJ), N(CI + 2, CJ + 2), N(CI - 2, CJ + 3), N(CI + 3, CJ - 1), N(CI - 4, CJ - 1)];
  function raccogli () {
    nG = nA = 0;
    for (let i = 0; i < NP; i++) {
      const p = gente[i]; if (p.stato === 'riposo' || p.stato === 'dentro') continue;
      const eroe = i < NS && p.ruolo !== null, c = colore(p), f = neb(p.x, p.z) * p.alfa; if (f <= .01) continue;
      const r = eroe ? .14 : .067, forza = (eroe ? 2.5 : 1.6 + p.gusto * .5) * f, Y = .13, lunga = eroe ? 8 : 5;
      let px = p.x, pz = p.z, pr = r * .62;
      if (p.stato === 'va' || p.stato === 'entra' || p.stato === 'alTavolo') for (let k = 0; k < lunga; k++) { const x = p.scia[k * 2 + 2], z = p.scia[k * 2 + 3], nr = r * .62 * (1 - k / 10); tratto(px, Y, pz, pr, x, Y, z, nr, c, forza * .36 * (1 - k / lunga)); px = x; pz = z; pr = nr; }
      luce(p.x, Y, p.z, r, c, forza);
      if (eroe && p.stato !== 'entra') { alone(p.x, p.z, .34, .055, c, .7 * f); tratto(p.x, Y, p.z, .03, p.x, Y + .34, p.z, .012, c, .7 * f); }   // il protagonista del momento si riconosce
      alone(p.x, p.z, eroe ? .7 : .36, -1, c, (eroe ? .24 : .17) * f);
      if (p.stato === 'guarda' || p.stato === 'cerca' || p.stato === 'porta' || p.stato === 'prenota') {      // guarda il telefono: un battito
        const b = p.battito / .9; if (b < 1) alone(p.x, p.z, .1 + b * (eroe ? .5 : .3), .1, c, (1 - b) * (eroe ? 1 : .55) * f);
        luce(p.x + .025, Y + .075, p.z, r * .42, SCHERMO, 2 * f);
      }
    }
    for (const q of cerchi) { const lento = q.fine ? q.t : 1 - (1 - q.t) * (1 - q.t), R = Math.max(.05, q.max * lento), c = q.caldo ? BIANCO : FREDDO; alone(q.x, q.z, R, limita(.030 / R, .008, .3), c, q.forza * (q.fine ? .65 + .35 * (1 - q.t) : 1 - q.t) * .62); }
    // il menu letto: una pagina di righe sopra chi legge; spento resta illeggibile
    for (let i = 0; i < NS; i++) { const p = gente[i]; if (p.stato !== 'porta' || p.ruolo !== 'menu') continue;
      const ok = M >= .5, a = liscio(0, .4, menu) * p.alfa, tinta = ok ? BIANCO : FREDDO, x = p.x + .22, z = p.z + .3;
      for (let k = 0; k < 6; k++) { const y = 1.02 - k * .15, l = [.55, .98, .8, .92, .66, .86][k];
        if (ok) tratto(x, y, z, k ? .03 : .045, x + l * liscio(k * .08, k * .08 + .3, 2.4 - p.fermo), y, z, k ? .03 : .045, tinta, (k ? 1.25 : 2) * a);
        else for (let q = 0; q < 5; q++) { const s0 = x + q * .19 + .04 * Math.sin(tempo * 9 + k * 5 + q * 3); tratto(s0, y, z, .022, s0 + .05, y, z, .022, tinta, .6 * a * (.55 + .45 * Math.sin(tempo * 13 + k + q * 2))); } } }
    // candele sui tavoli
    tavoli.forEach((t, i) => { const pren = liscio(0, .5, limita(prenotato[i] - tempo, 0, 1)), a = Math.max(liscio(.4, 1, M) * (i === 1 || i === 2 ? .9 : .5), pren * 2.6); if (a < .02) return; luce(t.x, .2, t.z, .030 + pren * .03, CALDO, a * (1 + .08 * Math.sin(tempo * 7 + i * 2))); alone(t.x, t.z, .34 + pren * .22, -1, CALDO, a * .42); if (pren > .1) alone(t.x, t.z, .3, .09, BIANCO, pren * .9); });
    // il filo di luce dal telefono al tavolo
    if (filo) {
      const t = tavoli[filo.t], fine = filo.riesce ? 1 : .46, q = Math.min(fine, filo.q), svan = filo.riesce ? limita(2.2 - filo.q, 0, 1) : limita(1.35 - filo.q, 0, 1), tinta = filo.riesce ? BIANCO : FREDDO;
      let ax = filo.x, ay = .16, az = filo.z; const n = 40;
      for (let k = 1; k <= n; k++) { const u = k / n; if (u > q) break; const bx = misto(filo.x, t.x, u), by = .16 + Math.sin(u * Math.PI) * 1.25 + u * .04, bz = misto(filo.z, t.z, u), coda = .35 + .65 * Math.pow(u / Math.max(q, .01), 2); tratto(ax, ay, az, .024, bx, by, bz, .024, tinta, coda * svan * .9); ax = bx; ay = by; az = bz; }
      if (filo.q < fine) luce(ax, ay, az, .08, tinta, 2.8);
    }
    // aloni di insegna e vetrine
    const s = accensione(); if (s > .02) { alone(0, LOC.z + .35, 2.1, -1, BIANCO, .15 * s); luce(-.62, .8, LOC.z + .16, .17, BIANCO, .10 * s); luce(.62, .8, LOC.z + .16, .17, BIANCO, .10 * s); luce(-LOC.w / 2 - .03, .72, LOC.z + .34, .15, BIANCO, .22 * s); }
    altri.forEach((a, k) => alone(a.x, a.z + .3, 1.0 + altreLuci[k] * .2, -1, [misto(.6, .75, M), misto(.74, .77, M), misto(1, .86, M)], misto(.34, .1, M) * neb(a.x, a.z)));
    // lampioni lontani e fiochi
    for (const k of lampioni) { const n = nodi[k], f = neb(n.x, n.z); luce(n.x + .3, .62, n.z + .3, .045, LAMPIONE, 1.3 * f); alone(n.x + .2, n.z + .2, .9, -1, LAMPIONE, .085 * f); }
  }
  let tremo = 0;
  function accensione () {                                                   // il neon trema mentre si accende
    let a = liscio(.08, .92, M); if (!fermo.matches && tremo > 0) a *= tremo > .55 ? .18 : tremo > .42 ? 1 : tremo > .3 ? .35 : 1;
    return Math.min(1.3, a * (1 + insegna.lampo * .35) * (fermo.matches ? 1 : 1 + .015 * Math.sin(tempo * 31)));
  }
  const uW = new Float32Array(8), uAlt = new Float32Array(3), Lc = new Float32Array(12);
  function luci () {
    const s = accensione() * 1.2; Lc[0] = s; Lc[1] = .76 * s; Lc[2] = .50 * s;
    for (let k = 0; k < 3; k++) { const a = misto(.95, .26, M) * (1 + altreLuci[k] * .35); Lc[3 + k * 3] = misto(.55, .74, M) * a; Lc[4 + k * 3] = misto(.72, .78, M) * a; Lc[5 + k * 3] = misto(1, .9, M) * a; }
  }
  function uniformi (pr) {
    const u = pr.u; gl.useProgram(pr.p); luci();
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSVP, false, SVP); gl.uniform3fv(u.uEye, occhio); gl.uniform3fv(u.uLp, Lp); gl.uniform3fv(u.uLc, Lc); gl.uniform1f(u.uM, M); gl.uniform1i(u.uMap, 0); gl.uniform1i(u.uOm, 1); gl.uniform1i(u.uRif, 2); gl.uniform4fv(u.uArea, AREA);
  }
  function citta (spec) {
    const pr = P.citta, u = pr.u; uniformi(pr); const s = accensione();
    for (let k = 0; k < 8; k++) uW[k] = finestre[k] * s; uAlt.set(altreLuci);
    gl.uniform1fv(u.uWin, uW); gl.uniform1fv(u.uAlt, uAlt); gl.uniform1f(u.uMenu, momento === 'menu' ? Math.max(liscio(0, 1, menu), .28) : 0); gl.uniform1f(u.uSerr, 1 - liscio(.25, .8, M)); gl.uniform1f(u.uSegno, s); gl.uniform1f(u.uPorta, liscio(.3, .95, M) * (momento === 'orario' ? 1.25 : .7)); gl.uniform1f(u.uSpec, spec);
    gl.bindVertexArray(VAO.citta); gl.drawArrays(gl.TRIANGLES, 0, MESH.length / 12);
  }
  function punti (spec, w, h) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const t = P.tratti; gl.useProgram(t.p); gl.uniformMatrix4fv(t.u.uVP, false, VP); gl.uniform2f(t.u.uRis, w, h); gl.uniform1f(t.u.uSpec, spec); gl.bindVertexArray(VAO.tratti); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nG);
    gl.disable(gl.BLEND); gl.depthMask(true);
  }
  function disegna () {
    if (!sonoPronto) return; if (!FBO) misura(); if (!FBO) return; macchina(); raccogli();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, datiG, 0, nG * 12); gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, datiA, 0, nA * 8);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TEX.terra); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TEX.ombra); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1);
    // riflesso: la città capovolta sotto il selciato
    gl.bindFramebuffer(gl.FRAMEBUFFER, FBO.rif.fb); gl.viewport(0, 0, FBO.rif.w, FBO.rif.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); citta(-1); punti(-1, FBO.rif.w, FBO.rif.h);
    // scena
    gl.bindFramebuffer(gl.FRAMEBUFFER, FBO.ms.fb); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); citta(1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, FBO.rif.tex);
    const g = P.terra; uniformi(g); gl.uniform2f(g.u.uRis, W, H); gl.uniform1f(g.u.uPorta, liscio(.3, .95, M) * (momento === 'orario' ? 2.8 : 1)); gl.uniform4f(g.u.uPiazza, 0, 1.45, 1.95, 1.85); gl.bindVertexArray(VAO.terra); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const a = P.aloni; gl.useProgram(a.p); gl.uniformMatrix4fv(a.u.uVP, false, VP); gl.bindVertexArray(VAO.aloni); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nA);
    gl.disable(gl.BLEND); gl.depthMask(true); punti(1, W, H);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FBO.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FBO.scena.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // bagliore
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(VAO.vuoto); gl.useProgram(P.sfoca.p); gl.uniform1i(P.sfoca.u.uS, 3); gl.activeTexture(gl.TEXTURE3);
    let da = FBO.scena; for (let i = 0; i < 4; i++) { const f = FBO.giu[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.viewport(0, 0, f.w, f.h); gl.bindTexture(gl.TEXTURE_2D, da.tex); gl.uniform2f(P.sfoca.u.uPx, 1.2 / da.w, 1.2 / da.h); gl.uniform1f(P.sfoca.u.uSoglia, i ? 0 : (hdr ? .62 : .55)); gl.drawArrays(gl.TRIANGLES, 0, 3); da = f; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const fi = P.fine; gl.useProgram(fi.p); gl.uniform1i(fi.u.uS, 3); gl.bindTexture(gl.TEXTURE_2D, FBO.scena.tex);
    for (let i = 0; i < 4; i++) { gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, FBO.giu[i].tex); gl.uniform1i(fi.u['uB' + i], 4 + i); } gl.uniform1f(fi.u.uBassa, larga / alta < 1.05 ? .08 : .12); gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (let i = 0; i < 8; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    const [x, y] = proietta(LOC.x, LOC.h + .55, LOC.z - LOC.d / 2), mezzo = qui.offsetWidth / 2;
    const base = Math.max(y - 24, tetto + 8 + qui.offsetHeight), insegnaSu = proietta(LOC.x, .96, LOC.z + .1)[1];
    qui.style.opacity = base > insegnaSu - 4 ? 0 : 1; stelo.style.height = limita(y - base, 0, 24) + 'px';
    qui.style.transform = `translate(${limita(x, mezzo + 8, larga - mezzo - 8).toFixed(1)}px,${base.toFixed(1)}px) translate(-50%,-100%)`;
  }

  // ------------------------------------------------------------------ fermo immagine (movimento ridotto)
  function* posa () {
    M = leggiM() < .5 ? 0 : 1; tremo = 0; inizia(); prossimoScena = 1e9;
    for (let t = 0; t < 30; t += .1) { passo(.1); yield; }
    prossimoScena = 0; const prima = scade.slice(); prima.fill(0); scade.set(prima); finestre.fill(0);
    const quanto = { piatto: M ? 2.3 : 1.9, menu: 4.9, orario: M ? 4.9 : 5.6, prenota: M ? 1.1 : .5 }[momento];
    for (let t = 0; t < quanto; t += .05) { passo(.05); yield; }
    if (momento === 'menu') { for (let t = 0; t < 4; t += .05) { let ok = false; for (let i = 0; i < NS; i++) if (gente[i].stato === 'porta' && gente[i].fermo < 1) ok = true; if (ok) break; passo(.05); yield; } }
    insegna.lampo = 0; const pieni = !M ? 0 : momento === 'prenota' ? 5 : 6; for (let k = 0; k < 8; k++) { finestre[k] = k < pieni ? 1 : 0; scade[k] = k < pieni ? tempo + 30 : 0; }
  }

  // ------------------------------------------------------------------ ciclo
  let visibile = false, giro = 0, orologio = 0, latoM = M < .5, medio = 16.7, lenti = 0, veloci = 0;
  function ciclo (ora) {
    giro = 0; if (!visibile || document.hidden || !sonoPronto) { orologio = 0; return; }
    const reale = orologio ? ora - orologio : 16.7; orologio = ora; const dt = Math.min(.05, reale / 1000);
    M = leggiM(); const lato = M < .5; if (lato !== latoM) { latoM = lato; cambiaM(); if (!lato) tremo = .75; else filo = null; }
    tremo = Math.max(0, tremo - dt);
    const e = 1 - Math.exp(-dt * 2.5); punta.mx += (punta.x - punta.mx) * e; punta.my += (punta.y - punta.my) * e;
    passo(dt); disegna();
    // misura e qualità
    if (reale < 250) { medio += (reale - medio) * .05; window.strada.fps = Math.round(1000 / medio); if (medio > 19.5) { lenti += reale; veloci = 0; } else if (medio < 17.4) { veloci += reale; lenti = 0; } else lenti = veloci = 0;
      if (lenti > 1500 && scalaQ > .5) { scalaQ = Math.max(.5, scalaQ - .12); lenti = 0; misura(); } else if (veloci > 6000 && scalaQ < 1) { scalaQ = Math.min(1, scalaQ + .08); veloci = 0; misura(); } }
    giro = requestAnimationFrame(ciclo);
  }
  const chiedi = () => { if (giro || !visibile || document.hidden || !sonoPronto) return; if (fermo.matches) giro = requestAnimationFrame(() => { giro = 0; disegna(); }); else giro = requestAnimationFrame(ciclo); };
  let statoFermo = '';
  function rifai () { if (!sonoPronto || !fermo.matches) return; const s = momento + (leggiM() < .5); if (s !== statoFermo) { statoFermo = s; for (const x of posa()) void x; } chiedi(); }
  cambiaMomento = v => {
    if (v === momento) return; momento = v; parole(true);
    if (!gente.length) return; filo = null; cerchi.length = 0; menu = 0; prossimoScena = tempo + .25;
    for (let i = 0; i < NS; i++) { const p = gente[i]; if (p.stato === 'riposo') continue; if (p.stato === 'va' || p.stato === 'porta') { p.ruolo = 'via'; p.stato = 'va'; p.eta = 9; } else p.stato = 'riposo'; }
    if (fermo.matches) rifai(); else chiedi();
  };

  // il lavoro d'avvio va in fette di pochi millisecondi: a riposo dopo il caricamento, più in fretta se la sezione è già in vista
  let inAvvio = false; const canale = new MessageChannel(); let prossimaFetta = null; canale.port1.onmessage = () => prossimaFetta();
  const respiro = f => { if (visibile) { prossimaFetta = f; canale.port2.postMessage(0); } else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 120 }); else setTimeout(f, 24); };
  function* accendi () {
    gl = gl || tela.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) { senza(); return; }
    yield true;
    yield* prepara();
    M = leggiM(); latoM = M < .5;
    if (fermo.matches) { statoFermo = momento + (M < .5); yield* posa(); }
    else { const m = M; inizia(); yield true; prossimoScena = 1e9; for (let t = 0; t < 9; t += .1) { passo(.1); yield; } prossimoScena = tempo + .4; M = m; scade.fill(0); finestre.fill(0); }
    FBO = null; W = H = 0; sonoPronto = true; misura(); yield true;
  }
  function avvia () {
    if (inAvvio || sonoPronto) return; inAvvio = true; const lavoro = accendi();
    const fetta = () => { const t0 = performance.now(); let r; try { do r = lavoro.next(); while (!r.done && !r.value && performance.now() - t0 < 7); } catch (e) { console.error('strada', e); inAvvio = false; senza(); return; }
      if (!r.done) respiro(fetta); else { inAvvio = false; chiedi(); } };
    respiro(fetta);
  }
  const prestoQui = () => setTimeout(avvia, 1400); if (document.readyState === 'complete') prestoQui(); else addEventListener('load', prestoQui, { once: true });
  document.addEventListener('luce', () => { if (fermo.matches) rifai(); else chiedi(); });
  document.addEventListener('visibilitychange', () => { orologio = 0; chiedi(); });
  campo.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || fermo.matches) return; const r = campo.getBoundingClientRect(); punta.x = (e.clientX - r.left) / r.width - .5; punta.y = (e.clientY - r.top) / r.height - .5; });
  campo.addEventListener('pointerleave', () => { punta.x = punta.y = 0; });
  const scorrimento = () => { if (fermo.matches || !visibile) return; const r = campo.getBoundingClientRect(); scorre = limita((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1); };
  addEventListener('scroll', scorrimento, { passive: true });
  { const ro = new ResizeObserver(() => { if (!sonoPronto) return; misura(); disegna(); }); [tela, sez.querySelector('.banco'), elV, elS].forEach(e => e && ro.observe(e)); }
  document.addEventListener('tema', () => requestAnimationFrame(() => { if (!sonoPronto) return; misura(); disegna(); }));
  new IntersectionObserver(v => { visibile = v[v.length - 1].isIntersecting; if (visibile) { avvia(); scorrimento(); orologio = 0; chiedi(); } }, { rootMargin: '8% 0px' }).observe(campo);
  fermo.addEventListener('change', () => { if (giro) cancelAnimationFrame(giro); giro = 0; statoFermo = ''; if (fermo.matches) rifai(); else chiedi(); });
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); sonoPronto = false; if (giro) cancelAnimationFrame(giro); giro = 0; senza(); });
  tela.addEventListener('webglcontextrestored', () => { sez.classList.remove('senza-gl'); tela.style.display = ''; sez.querySelector('.ripiego')?.remove(); FBO = null; avvia(); });
})();
