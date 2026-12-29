// Ultima Rampa: una sola ora, scelta sull'arco, comanda cielo, neon, carta e biglietto.
import { altezza, luna, orario, sera, tramonto } from './cielo.js';
import { preparaTavolo } from './tavolo.js';

const $ = (id) => document.getElementById(id);
const radice = document.documentElement, FERMO = matchMedia('(prefers-reduced-motion: reduce)');
const PASSO = 15, CHIUSURA = 1500, GIORNO = 86400000;
const ascolta = new Set();
const adesso = sera();
export const stato = { oggi: adesso.giorno, giorno: adesso.giorno, minuto: adesso.minuto, ora: 0, cala: 0, apre: 0 };
let mostrata = 0, giro = 0, ultimo = 0, lento = false, turnoAttivo = '';

const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sfuma = (a, b, v) => { const t = limita((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mischia = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const inizioCena = () => Math.max(1200, Math.ceil((stato.cala + 30) / PASSO) * PASSO);
const turno = (m) => (m < inizioCena() ? 'aperitivo' : m < 1380 ? 'cena' : 'dopo');
const inizi = { aperitivo: () => Math.ceil((stato.cala + 10) / PASSO) * PASSO, cena: inizioCena, dopo: () => 1380 };

function frase(m) {
  const d = m - stato.cala;
  if (d < -30) return 'Il sole è alto. Il banco pure.';
  if (d < 0) return `Mancano ${Math.round(-d)} minuti al tramonto.`;
  if (d < 35) return 'Il sole è andato. Si accende l’insegna.';
  if (d < 95) return 'Ora blu: non parla nessuno.';
  if (m < 1380) return 'È buio, la città è accesa.';
  return m < 1470 ? 'Si sente la strada, piano.' : 'Ultimo giro, poi si scende.';
}

// La scena segue l'altezza vera del sole
function dipingi(m) {
  const h = altezza(stato.giorno, m), s = radice.style;
  const oro = sfuma(-2.2, 3.2, h), notte = 1 - sfuma(-17, -6.5, h), neon = 1 - sfuma(-2.5, 1.5, h);
  s.setProperty('--oro', oro.toFixed(3));
  s.setProperty('--notte', notte.toFixed(3));
  s.setProperty('--neon', neon.toFixed(3));
  s.setProperty('--sole-h', h.toFixed(2));
  s.setProperty('--sole-c', sfuma(-9, -1, h).toFixed(3));
  const salita = sfuma(stato.cala + 70, CHIUSURA, m);
  s.setProperty('--luna-s', salita.toFixed(3));
  const muro = mischia(mischia([44, 20, 58], [58, 34, 62], oro), [16, 12, 44], notte);
  s.setProperty('--muro', `rgb(${muro})`);
  const input = $('ora'), t = (m - input.min) / (input.max - input.min);
  pomello(t);
  $('adesso').textContent = orario(Math.round(m / 5) * 5);
}

// L'arco: un quadrante d'acciaio di raggio grande, le tacche ruotano attorno al suo centro
let arco = { largo: 0, raggio: 0, margine: 0, freccia: 0 };
const punto = (t) => { const x = (t - 0.5) * (arco.largo - 2 * arco.margine); return { x: x + arco.largo / 2, y: arco.raggio - Math.sqrt(arco.raggio ** 2 - x * x), a: Math.asin(x / arco.raggio) }; };
const posa = (el, t) => { const p = punto(t); el.style.transform = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px) rotate(${p.a.toFixed(4)}rad)`; };
const pomello = (t) => posa($('pomello'), t);

function incidi() {
  const largo = $('quadrante').clientWidth, freccia = Math.min(78, largo * 0.075, $('quadrante').clientHeight * 0.4), margine = Math.max(30, largo * 0.055);
  arco = { largo, freccia, margine, raggio: (largo * largo / 4 + freccia * freccia) / (2 * freccia) };
  $('quadrante').style.setProperty('--raggio', `${arco.raggio}px`);
  const { min, max } = $('ora'), pezzi = [], fitto = largo < 620;
  for (let m = +min; m <= +max; m += PASSO) {
    const i = document.createElement('i'), piena = m % 60 === 0;
    i.className = piena ? 'ora' : m % 30 === 0 ? 'mezza' : 'quarto';
    if (piena) i.dataset.ora = String((m / 60) % 24).padStart(2, '0') + (fitto ? '' : ':00');
    posa(i, (m - min) / (max - min));
    pezzi.push(i);
  }
  const giu = document.createElement('i');
  giu.className = 'cala';
  posa(giu, (stato.cala - min) / (max - min));
  $('tacche').replaceChildren(...pezzi, giu);
}

function anima(t) {
  const passo = Math.min(50, t - ultimo || 16); ultimo = t;
  const manca = stato.ora - mostrata;
  if (Math.abs(manca) < 0.4) { mostrata = stato.ora; giro = 0; lento = false; dipingi(mostrata); return; }
  mostrata += manca * (1 - Math.exp(-passo / (lento ? 1100 : 190)));
  dipingi(mostrata);
  giro = requestAnimationFrame(anima);
}

function muovi() {
  if (FERMO.matches) { mostrata = stato.ora; dipingi(mostrata); return; }
  if (!giro) { ultimo = performance.now(); giro = requestAnimationFrame(anima); }
}

export function luce(colore) { radice.style.setProperty('--luce', colore); }

function accendiGradino(b) {
  for (const x of document.querySelectorAll('.gradino')) x.setAttribute('aria-pressed', String(x === b));
  luce(b.dataset.luce);
}

function mostraCarta() {
  const t = turno(stato.ora);
  $('ora-carta').textContent = `La carta delle ${orario(stato.ora)}`;
  if (t === turnoAttivo) return;
  turnoAttivo = t;
  for (const c of document.querySelectorAll('.carta')) c.hidden = c.dataset.carta !== t;
  for (const b of $('turni').children) b.setAttribute('aria-pressed', String(b.dataset.turno === t));
  accendiGradino($('carta-' + t).querySelector('li:last-child .gradino'));
}

export function scegliOra(m, { piano = false } = {}) {
  const input = $('ora');
  stato.ora = limita(Math.round(m / PASSO) * PASSO, +input.min, +input.max);
  lento = piano;
  input.value = stato.ora;
  $('aria').textContent = frase(stato.ora);
  input.setAttribute('aria-valuetext', `${orario(stato.ora)}. ${frase(stato.ora)}`);
  mostraCarta();
  muovi();
  for (const f of ascolta) f(stato);
}

export function scegliGiorno(giorno) {
  const rispetto = stato.ora - stato.cala, prima = stato.cala;
  stato.giorno = giorno;
  stato.cala = tramonto(giorno);
  stato.apre = Math.floor((stato.cala - 60) / PASSO) * PASSO;
  $('ora').min = stato.apre;
  $('ora').max = CHIUSURA;
  incidi();
  if (prima && Math.abs(stato.cala - prima) > 20) scegliOra(stato.cala + rispetto); else if (prima) scegliOra(stato.ora);
}

function disegnaLuna() {
  const { fase, luce: parte } = luna(stato.oggi + 21 * 3600000), R = 12, cresce = fase < 0.5;
  const rx = Math.abs(Math.cos(fase * 2 * Math.PI)) * R, gobba = parte > 0.5;
  // bordo illuminato: a destra quando cresce
  $('spicchio').setAttribute('d', `M0 ${-R}A${R} ${R} 0 0 ${cresce ? 1 : 0} 0 ${R}A${rx.toFixed(2)} ${R} 0 0 ${cresce === gobba ? 1 : 0} 0 ${-R}`);
  radice.style.setProperty('--luna', parte < 0.04 ? 0 : 1);
  const nome = parte > 0.97 ? 'luna piena' : parte < 0.04 ? 'niente luna, più stelle' : `luna ${cresce ? 'che cresce' : 'che cala'}, accesa al ${Math.round(parte * 100)}%`;
  $('luna-testo').textContent = `Stasera ${nome}. Se piove, il banco è al coperto.`;
}

function consiglia() {
  const migliore = Math.floor((stato.cala - 15) / PASSO) * PASSO, p = $('consiglio'), forte = document.createElement('b');
  forte.textContent = orario(stato.cala);
  const finito = stato.minuto > stato.cala;
  p.replaceChildren(finito ? 'Stasera il sole è andato giù alle ' : 'Stasera il sole va giù alle ', forte, finito ? '. Il cielo resta aperto fino all’una.' : `: il tavolo migliore è quello delle ${orario(migliore)}.`);
  $('orari').textContent = `Stasera dalle ${orario(stato.apre)} all’una`;
}

// Il sole si trascina anche direttamente nel cielo
function trascinaCielo() {
  const scena = $('scena'), input = $('ora');
  let presa = null;
  scena.addEventListener('pointerdown', (e) => { if (e.button === 0) { presa = { x: e.clientX, ora: stato.ora }; scena.setPointerCapture(e.pointerId); } });
  scena.addEventListener('pointermove', (e) => { if (presa) scegliOra(presa.ora + (e.clientX - presa.x) / scena.clientWidth * (input.max - input.min)); });
  for (const fine of ['pointerup', 'pointercancel']) scena.addEventListener(fine, () => { presa = null; });
}

function avvia() {
  radice.classList.add('vivo');
  $('ora').disabled = false;
  $('turni').hidden = false;
  scegliGiorno(stato.oggi);
  const cartolina = Math.ceil((stato.cala + 10) / PASSO) * PASSO;
  mostrata = cartolina;
  const parte = Math.max(cartolina, Math.min(CHIUSURA, Math.ceil(stato.minuto / PASSO) * PASSO));
  disegnaLuna();
  consiglia();
  $('ora').addEventListener('input', (e) => scegliOra(+e.target.value));
  for (const b of $('turni').children) b.addEventListener('click', () => scegliOra(inizi[b.dataset.turno]()));
  for (const b of document.querySelectorAll('.gradino')) b.addEventListener('click', () => accendiGradino(b));
  preparaTavolo({ stato, scegliOra, scegliGiorno, ascolta, GIORNO, PASSO });
  dipingi(mostrata);
  scegliOra(parte, { piano: true });
  trascinaCielo();
  new ResizeObserver(() => { if ($('quadrante').clientWidth !== arco.largo) { incidi(); dipingi(mostrata); } }).observe($('quadrante'));
}
avvia();
