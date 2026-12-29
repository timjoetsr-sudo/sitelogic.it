// Bagno Tre Ore Dopo: il conto delle tre ore, il sole sulla pianta, l'ombrellone da scegliere, le lettere che scappano.
import { accendi } from './mare.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const fermo = matchMedia('(prefers-reduced-motion: reduce)');
const orario = (m) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;

/* ——— Il mare ——— */
if (!fermo.matches) for (const d of $$('[data-mare]')) accendi(d).catch(() => { /* resta la foto */ });

/* ——— Le materie di sotto arrivano quando si comincia a scendere ——— */
const scarica = () => document.documentElement.classList.remove('attende');
if (scrollY > 40 || location.hash) scarica();
for (const e of ['scroll', 'pointerdown', 'keydown']) addEventListener(e, scarica, { once: true, passive: true });

/* ——— Le lettere galleggiano: se passi la mano, si scansano e tornano ——— */
const MOLLA = 26, FRENO = 3.4, SPINTA = 2400;
const lettere = $$('.nome .lettera').map((el) => ({ el, x: 0, y: 0, g: 0, vx: 0, vy: 0, vg: 0 }));
let gira = false, prima = 0;
function onda(ora) {
  const t = Math.min(.033, (ora - prima) / 1000 || .016); prima = ora;
  let moto = 0;
  for (const l of lettere) {
    l.vx += (-MOLLA * l.x - FRENO * l.vx) * t; l.vy += (-MOLLA * l.y - FRENO * l.vy) * t; l.vg += (-MOLLA * l.g - FRENO * l.vg) * t;
    l.x += l.vx * t; l.y += l.vy * t; l.g += l.vg * t;
    moto += Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.x) + Math.abs(l.y);
    l.el.style.transform = `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) rotate(${l.g.toFixed(2)}deg)`;
  }
  gira = moto > .6;
  if (gira) requestAnimationFrame(onda); else for (const l of lettere) l.el.style.transform = '';
}
function spingi(e) {
  if (fermo.matches || (e.type === 'pointermove' && e.pointerType !== 'mouse')) return;
  const forte = e.type === 'pointerdown' ? 3.2 : .22;
  for (const l of lettere) {
    const r = l.el.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY, d = Math.hypot(dx, dy) || 1, vicino = Math.max(0, 1 - d / (r.width * 1.25));
    l.vx += dx / d * vicino * SPINTA * forte * .09; l.vy += dy / d * vicino * SPINTA * forte * .09; l.vg += dx / d * vicino * 40 * forte;
  }
  if (!gira) { gira = true; prima = performance.now(); requestAnimationFrame(onda); }
}
$('.scena').addEventListener('pointermove', spingi); $('.scena').addEventListener('pointerdown', spingi);

/* ——— Le tre ore ——— */
const ATTESA = 180;
const BATTUTE = { parmigiana: 'Tre ore. Con la parmigiana, anche tre e un quarto.', panino: 'Un panino? Tre ore.', oliva: 'Un’oliva sola? Tre ore lo stesso.' };
const pranzo = $('#pranzo'), cifre = $('.cifre');
let scritte = '', annuncia = 0;
function cifra(c, i) {
  const f = c === ':' ? 'due' : 'c' + c, s = document.createElement('span');
  s.className = 'lettera' + (c === ':' ? ' due' : ''); s.style.setProperty('--i', i * 2 + 1);
  s.innerHTML = `<span class="tuffo"><img class="fondale" src="media/${f}.webp" alt="" width="440" height="440"><img class="vinile" src="media/${f}.webp" alt="" width="440" height="440"></span>`;
  return s;
}
function conta() {
  const da = +pranzo.value, ora = orario(da + ATTESA), battuta = BATTUTE[$('[name=mangiato]:checked').value];
  $('#finito').textContent = orario(da);
  pranzo.setAttribute('aria-valuetext', `Finito alle ${orario(da)}, bagno alle ${ora}`);
  for (const t of $$('[data-dopo]')) t.textContent = orario(da + +t.dataset.dopo);
  $('#battuta').textContent = da + ATTESA >= 1170 ? 'A quell’ora il bagnino sta già cenando. Però è bellissimo.' : battuta;
  if (ora !== scritte) {
    [...ora].forEach((c, i) => { if (scritte[i] === c) return; const n = cifra(c, i); if (cifre.children[i]) cifre.children[i].replaceWith(n); else cifre.append(n); });
    scritte = ora;
  }
  clearTimeout(annuncia);
  annuncia = setTimeout(() => { const s = `Puoi fare il bagno alle ${ora}. ${$('#battuta').textContent}`; if ($('#bagno').textContent !== s) $('#bagno').textContent = s; }, 600);
}
pranzo.addEventListener('input', conta);
for (const b of $$('.boa')) b.addEventListener('click', () => { pranzo.value = +pranzo.value + +b.dataset.passo; conta(); });
for (const r of $$('[name=mangiato]')) r.addEventListener('change', conta);
conta();

/* ——— La pianta: cinque file, sei ombrelloni; il mare è in alto ——— */
const FILE = 5, POSTI = 6, PREZZI = [34, 30, 27, 25, 24], NUMERI = ['', 'Un lettino', 'Due lettini', 'Tre lettini'];
const campo = $('#campo'), stato = { giorno: 0, scelto: null };
const oggi = new Date(), giorni = [0, 1, 2, 3, 4].map((n) => new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + n));
const giornoLungo = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), giornoCorto = new Intl.DateTimeFormat('it-IT', { weekday: 'short' });
const caso = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const occupato = (f, n, g) => { const d = giorni[g]; return caso(d.getDate() * 31 + d.getMonth() * 7 + f * 13 + n * 5.3) < [.55, .42, .36, .28, .22][f - 1]; };

$('#giorni').innerHTML = giorni.map((d, i) => `<label><input type="radio" name="giorno" value="${i}"${i ? '' : ' checked'}><span aria-label="${giornoLungo.format(d)}">${i === 0 ? 'oggi' : i === 1 ? 'domani' : giornoCorto.format(d)}<small>${d.getDate()}/${d.getMonth() + 1}</small></span></label>`).join('');

const righe = (dentro) => Array.from({ length: FILE }, (_, f) => `<div class="fila"${dentro.ruolo}>${dentro.capo(f + 1)}${Array.from({ length: POSTI }, (_, n) => dentro.posto(f + 1, n + 1)).join('')}</div>`).join('');
$('#ombre').innerHTML = righe({ ruolo: '', capo: () => '<span></span>', posto: (f, n) => `<div class="ombra-posto" data-o="${f}-${n}"><i class="ombra asta"></i><div class="velo-ombra"><i class="ombra tonda"></i></div></div>` });
$('#file').innerHTML = righe({ ruolo: ' role="presentation"', capo: (f) => `<span aria-hidden="true">${f}</span>`,
  posto: (f, n) => `<button type="button" class="posto" role="radio" aria-checked="false" tabindex="-1" data-f="${f}" data-n="${n}"><span class="brande"><img src="media/lettino.webp" alt="" width="256" height="512" loading="lazy"><img src="media/lettino.webp" alt="" width="256" height="512" loading="lazy"><img src="media/lettino.webp" alt="" width="256" height="512" loading="lazy"></span><span class="tela chiusa"></span><span class="tela aperta"></span><span class="numero">${n}</span></button>` });
const posti = $$('.posto'), chiave = (b) => `${b.dataset.f}-${b.dataset.n}`, lettini = () => +$('[name=lettini]:checked').value;
const quando = () => ['oggi, ', 'domani, '][stato.giorno] || '';

function aggiorna(detto = '') {
  const q = lettini();
  for (const b of posti) {
    const f = +b.dataset.f, n = +b.dataset.n, preso = occupato(f, n, stato.giorno), scelto = stato.scelto === chiave(b), brande = preso ? 1 + Math.floor(caso(f * 7 + n * 3) * 2) : scelto ? q : 0;
    b.classList.toggle('preso', preso);
    b.setAttribute('aria-checked', scelto); b.setAttribute('aria-disabled', preso);
    b.setAttribute('aria-label', `Fila ${f}, ombrellone ${n}, ${preso ? 'già preso' : scelto ? 'aperto per te' : 'libero'}`);
    $$('.brande img', b).forEach((i, k) => i.toggleAttribute('data-via', k >= brande));
    const o = $(`[data-o="${chiave(b)}"]`); o.classList.toggle('aperto', preso || scelto);
  }
  const liberi = posti.filter((b) => !b.classList.contains('preso')), porta = posti.find((b) => chiave(b) === stato.scelto) || liberi[0];
  for (const b of posti) b.tabIndex = b === porta ? 0 : -1;
  const [f, n] = (stato.scelto || '').split('-').map(Number);
  $('#riepilogo').textContent = f ? `Fila ${f}, ombrellone ${n}. ${NUMERI[q]}, ${quando()}${giornoLungo.format(giorni[stato.giorno])}.` : detto || 'Tocca un ombrellone chiuso e lo apriamo.';
  $('#totale').textContent = f ? `${PREZZI[f - 1] + [0, -4, 0, 6][q]} €` : 'da 20 €';
}
function azzeraEsito() { $('#esito').textContent = ''; $('#daccapo').hidden = true; }
function apri(b) {
  if (b.classList.contains('preso')) { azzeraEsito(); $('#esito').textContent = 'Quello è già preso. I liberi sono quelli chiusi.'; return; }
  stato.scelto = stato.scelto === chiave(b) ? null : chiave(b);
  azzeraEsito(); aggiorna();
}
$('#file').addEventListener('click', (e) => { const b = e.target.closest('.posto'); if (b) apri(b); });
$('#file').addEventListener('keydown', (e) => {
  const passo = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key], b = e.target.closest('.posto');
  if (!passo || !b) return;
  e.preventDefault();
  let f = +b.dataset.f - 1, n = +b.dataset.n - 1;
  for (let i = 0; i < FILE * POSTI; i++) { // salta i presi, e in fondo alla fila ricomincia
    f = (f + passo[0] + FILE) % FILE; n = (n + passo[1] + POSTI) % POSTI;
    const m = posti[f * POSTI + n];
    if (!m.classList.contains('preso')) { for (const p of posti) p.tabIndex = p === m ? 0 : -1; m.focus(); return; }
  }
});
$('#prenota').addEventListener('change', (e) => {
  azzeraEsito();
  if (e.target.name === 'giorno') {
    stato.giorno = +e.target.value;
    const [f, n] = (stato.scelto || '').split('-').map(Number);
    if (f && occupato(f, n, stato.giorno)) { stato.scelto = null; aggiorna(`Quel giorno il ${n} della fila ${f} è preso. Scegline un altro.`); return; }
  }
  aggiorna();
});
$('#prenota').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!stato.scelto) { $('#esito').textContent = 'Manca l’ombrellone: toccane uno chiuso sulla spiaggia.'; const b = posti.find((p) => p.tabIndex === 0); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: 'center', behavior: fermo.matches ? 'auto' : 'smooth' }); return; }
  $('#esito').textContent = 'Fatto, ma per finta: è una prova e non è partito niente. Se fosse vero, saresti già sotto l’ombrellone.';
  $('#daccapo').hidden = false;
});
$('#daccapo').addEventListener('click', () => {
  stato.giorno = 0; stato.scelto = null; $('#prenota').reset(); azzeraEsito(); aggiorna();
  posti.find((p) => p.tabIndex === 0)?.focus({ preventScroll: true });
});
aggiorna();

/* ——— Il sole vero di luglio a 42° nord: da dove viene e quanto è alto. In pianta il mare, in alto, è a ovest ——— */
const GRADI = Math.PI / 180, LAT = 42 * GRADI, DECL = 20 * GRADI, MEZZODI = 13.2;
const LUCE = [[8, 255, 222, 205], [10.5, 255, 246, 232], [13, 255, 255, 255], [16, 255, 243, 220], [18.2, 255, 220, 176], [20, 248, 172, 138]];
const DETTI = [[10, 'L’ombra va verso il mare. Coi piedi al fresco, per ora.'], [12, 'Il sole sale e l’ombra si accorcia. La crema, adesso.'], [15, 'Ombra corta, tutta sotto l’ombrellone. È l’ora della pennica.'], [18, 'L’ombra scappa verso il chiosco. Anche tu, di solito.'], [21, 'Ombre lunghe, luce arancione. Si resta per questa.']];
const sole = $('#sole');
function gira_sole() {
  const h = +sole.value, a = (h - MEZZODI) * 15 * GRADI;
  const alto = Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(a), est = -Math.cos(DECL) * Math.sin(a), nord = Math.cos(LAT) * Math.sin(DECL) - Math.sin(LAT) * Math.cos(DECL) * Math.cos(a);
  const piano = Math.hypot(est, nord), c = piano / Math.max(alto, .05), lungo = .3 * c / (1 + c * .16), dx = -nord / piano, dy = -est / piano;
  const p = $('.spiaggia').style;
  p.setProperty('--sx', (dx * lungo).toFixed(3)); p.setProperty('--sy', (dy * lungo).toFixed(3)); p.setProperty('--lungo', Math.max(.2, lungo).toFixed(3)); p.setProperty('--giro', `${(Math.atan2(-dx, dy) / GRADI).toFixed(1)}deg`);
  const i = Math.max(1, LUCE.findIndex((l) => l[0] >= h)), [A, B] = [LUCE[i - 1], LUCE[i]], k = (h - A[0]) / (B[0] - A[0]);
  p.setProperty('--tinta', `rgb(${[1, 2, 3].map((q) => Math.round(A[q] + (B[q] - A[q]) * k)).join(' ')})`);
  $('#ora-sole').textContent = orario(h * 60); sole.setAttribute('aria-valuetext', orario(h * 60));
  $('#detto-sole').textContent = DETTI.find((d) => h < d[0])[1];
}
sole.addEventListener('input', gira_sole);
gira_sole();
