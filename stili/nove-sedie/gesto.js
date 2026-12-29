// Nove Sedie: la candela la tieni tu. Qui il gesto; la luce sta in luce.js, il tavolo in tavolo.js.
import { creaLuce } from './luce.js';
import { apparecchia } from './tavolo.js';
const radice = document.documentElement, $ = (s, da = document) => da.querySelector(s);
const fermo = matchMedia('(prefers-reduced-motion: reduce)'), largo = matchMedia('(min-width: 760px)');
const stringi = (v, a, b) => Math.min(b, Math.max(a, v));
radice.classList.add('viva-js');

function candela() {
  const apertura = $('.apertura'), scena = $('.scena'), foto = $('img', scena), guida = $('.guida'), fiammella = $('i', guida), buio = $('.buio');
  const righe = [...document.querySelectorAll('.riga')];
  let luce = null, box, quadro, posti, visibile = true, tenuta = false, giro = 0, nata = 0;
  let meta = { x: 0, y: 0 }, qui = null, storta = 0;

  const misura = () => {
    const a = apertura.getBoundingClientRect(), s = scena.getBoundingClientRect();
    box = { w: a.width, h: a.height };
    quadro = { x: s.left - a.left, y: s.top - a.top, w: s.width, h: s.height };
    posti = righe.map((r) => { const b = r.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top }; });
    luce?.misura();
  };
  // a riposo la candela sta accanto al piatto; sul telefono scende con lo scorrimento
  const riposo = (t) => {
    const p = stringi((window.scrollY || 0) / (box.h * .8), 0, 1), calma = fermo.matches ? 0 : 1;
    const da = largo.matches ? [.40, .33] : [.41, .33], a = largo.matches ? [.44, .62] : [.60, .72];
    return { x: quadro.x + quadro.w * (da[0] + (a[0] - da[0]) * p + calma * .012 * Math.sin(t * .37)), y: quadro.y + quadro.h * (da[1] + (a[1] - da[1]) * p + calma * .014 * Math.sin(t * .53 + 1)) };
  };
  const dipingi = (t) => {
    const u = (qui.x - quadro.x) / quadro.w, v = (qui.y - quadro.y) / quadro.h;
    const trema = fermo.matches ? 1 : 1 + .035 * Math.sin(t * 7.1) * Math.sin(t * 2.3) + .05 * Math.sin(t * 1.1);
    const forza = fermo.matches ? 1 : 1 - Math.pow(1 - stringi((t - nata) / 2.2, 0, 1), 3);
    if (luce) luce.disegna(u, v, trema * (.25 + .75 * forza), t);
    else { buio.style.setProperty('--bx', `${u * 33.33}%`); buio.style.setProperty('--by', `${v * 22.22}%`); }
    guida.style.transform = `translate3d(${qui.x}px, ${qui.y}px, 0)`;
    fiammella.style.rotate = `${storta.toFixed(2)}deg`;
    righe.forEach((r, i) => { r.style.setProperty('--lx', `${(qui.x - posti[i].x).toFixed(1)}px`); r.style.setProperty('--ly', `${(qui.y - posti[i].y).toFixed(1)}px`); });
  };
  const passo = (ms) => {
    giro = 0;
    const t = ms / 1000;
    if (!nata) nata = t;
    if (!tenuta) meta = riposo(t);
    qui ??= { ...meta };
    const lena = fermo.matches ? 1 : .065, dx = (meta.x - qui.x) * lena;
    qui = { x: qui.x + dx, y: qui.y + (meta.y - qui.y) * lena };
    storta += (stringi(-dx * 1.5, -26, 26) - storta) * .12;   // muovi la candela e la fiamma resta indietro
    dipingi(t);
    if (!fermo.matches) chiedi();
  };
  const chiedi = () => { if (!giro && visibile && !document.hidden) giro = requestAnimationFrame(passo); };
  const segui = (e) => {
    const a = apertura.getBoundingClientRect();
    tenuta = true; meta = { x: stringi(e.clientX - a.left, 0, box.w), y: stringi(e.clientY - a.top, 0, box.h) };
    chiedi();
  };
  const lascia = () => { tenuta = false; chiedi(); };

  misura();
  apertura.addEventListener('pointermove', segui, { passive: true });
  apertura.addEventListener('pointerdown', segui, { passive: true });
  apertura.addEventListener('pointerleave', lascia); apertura.addEventListener('pointercancel', lascia);
  apertura.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') lascia(); });
  addEventListener('scroll', chiedi, { passive: true });
  addEventListener('resize', () => { misura(); chiedi(); });
  document.addEventListener('visibilitychange', chiedi);
  document.fonts.ready.then(() => { misura(); chiedi(); });
  new IntersectionObserver(([v]) => { visibile = v.isIntersecting; chiedi(); }).observe(apertura);
  foto.decode().then(() => { luce = creaLuce(scena, foto); radice.classList.toggle('viva', Boolean(luce)); chiedi(); }, () => { /* resta la luce in CSS */ });
  radice.classList.add('accesa');
  chiedi();
}

function serata() {
  const filo = $('.filo'), lume = $('.fiamma', filo), foto = $('.foto'), orologio = $('.orologio'), passi = [...document.querySelectorAll('.passi li')];
  const minuti = passi.map((p) => { const [h, m] = $('time', p).dateTime.split(':'); return +h * 60 + +m; });
  let atteso = false, ora = -1;
  const guarda = () => {
    atteso = false;
    const f = filo.getBoundingClientRect();
    if (f.bottom < -innerHeight || f.top > innerHeight * 2) return;
    const l = lume.getBoundingClientRect(), y = l.bottom - 6, cime = passi.map((p) => p.getBoundingClientRect().top);
    filo.style.setProperty('--bruciato', stringi((y - f.top) / f.height, 0, 1).toFixed(4));
    let n = 0;
    cime.forEach((c, i) => { if (c < y) n = i; });
    if (n !== ora) {
      ora = n;
      passi.forEach((p, i) => p.classList.toggle('ora-questo', i === n));
      foto.dataset.piatto = n >= 6 ? 'barbabietola' : 'capasanta';
      foto.classList.toggle('attesa', !(passi[n].dataset.foto || passi[n - 1]?.dataset.foto));   // la foto resta accesa anche al passo dopo
    }
    const tratto = n < passi.length - 1 ? stringi((y - cime[n]) / (cime[n + 1] - cime[n]), 0, 1) : 0;
    const m = Math.round(minuti[n] + tratto * ((minuti[n + 1] ?? minuti[n]) - minuti[n]));
    orologio.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  };
  const chiedi = () => { if (!atteso) { atteso = true; requestAnimationFrame(guarda); } };
  addEventListener('scroll', chiedi, { passive: true });
  addEventListener('resize', chiedi);
  guarda();
}

function soffio() {
  const fine = $('.fine'), comando = $('.soffia'), saluto = $('.saluto'), prima = saluto.innerHTML;
  comando.hidden = false;
  saluto.setAttribute('aria-live', 'polite');
  comando.addEventListener('click', () => {
    const spenta = fine.classList.toggle('spenta');
    saluto.innerHTML = spenta ? 'Buonanotte.' : prima;
    comando.textContent = spenta ? 'Riaccendi' : 'Soffia tu';
  });
}

candela();
serata();
apparecchia();
soffio();
