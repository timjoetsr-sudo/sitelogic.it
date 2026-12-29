// Un Dito di Rosso: la lampada, le bottiglie, il calice che si riempie, il cartellino.
const cerca = (s, da = document) => da.querySelector(s);
const tutti = (s, da = document) => [...da.querySelectorAll(s)];
const pagina = document.documentElement;
const fermo = matchMedia('(prefers-reduced-motion: reduce)');
const euro = (n) => `€ ${n}`;

// La carta stampata nel catalogo è l'unica fonte di nomi e prezzi.
const vini = tutti('#vini tbody tr').map((riga, i) => ({
  n: i + 1, nome: cerca('b', riga).textContent, uva: riga.dataset.uva, nota: riga.dataset.nota, tinta: riga.dataset.tinta,
  prezzi: tutti('td', riga).map((c) => +c.textContent), mezza: i === 5,
}));
const DOSI = ['Un dito', 'Due dita', 'La bottiglia'];
const stato = { vino: 0, dose: 0 };

/* ---------- molla: un oggetto pesante che torna a posto ---------- */
function molla(applica, { rigidezza = 60, freno = 5 } = {}) {
  let x = 0, v = 0, prima = 0, giro = 0;
  const passo = (t) => {
    const dt = Math.min(0.032, (t - prima) / 1000 || 0.016);
    prima = t;
    v += (-rigidezza * x - freno * v) * dt;
    x += v * dt;
    if (Math.abs(x) + Math.abs(v) < 0.02) { x = v = giro = 0; applica(0); return; }
    applica(x);
    giro = requestAnimationFrame(passo);
  };
  return (spinta, da) => {
    if (fermo.matches) return applica(0);
    v += spinta;
    if (da !== undefined) x = da;
    if (!giro) { prima = performance.now(); giro = requestAnimationFrame(passo); }
  };
}

/* ---------- catenelle ---------- */
const CORSA = 34, SCATTO = 15;
function catenella(bottone, scatta) {
  const tira = (px) => bottone.style.setProperty('--tira', `${px}px`);
  const torna = molla(tira, { rigidezza: 210, freno: 13 });
  const oscilla = molla((g) => bottone.style.setProperty('--gira', `${g}deg`), { rigidezza: 34, freno: 1.9 });
  let y0 = null, x0 = 0, giu = 0, fatto = false;
  bottone.addEventListener('pointerdown', (e) => {
    y0 = e.clientY; x0 = e.clientX; giu = 0; fatto = false;
    bottone.classList.add('presa');
    bottone.setPointerCapture(e.pointerId);
  });
  bottone.addEventListener('pointermove', (e) => {
    if (y0 === null) return;
    giu = Math.max(0, Math.min(CORSA, (e.clientY - y0) * 0.8));
    tira(giu);
    if (giu > SCATTO && !fatto) { fatto = true; scatta(); }
  });
  const molla_ = (e) => {
    if (y0 === null) return;
    oscilla(Math.max(-60, Math.min(60, (x0 - e.clientX) * 1.4)) + 14);
    if (giu) torna(0, giu);
    y0 = null;
    setTimeout(() => bottone.classList.remove('presa'), 2600);
  };
  bottone.addEventListener('pointerup', molla_);
  bottone.addEventListener('pointercancel', molla_);
  bottone.addEventListener('click', () => {
    if (fatto) { fatto = false; return; }
    bottone.classList.add('presa');
    torna(0, 24); oscilla(16); scatta();
  });
}
const lampada = cerca('[data-lampada]');
function accendi(si) {
  pagina.classList.toggle('buio', !si);
  pagina.classList.toggle('accende', si);
  lampada.setAttribute('aria-pressed', String(si));
  cerca('.talloncino i', lampada).textContent = si ? 'Ecco.' : 'Tirami';
}
catenella(lampada, () => accendi(pagina.classList.contains('buio')));
const spegni = cerca('[data-spegni]'), ultimo = cerca('#ultimo');
catenella(spegni, () => {
  const spenta = pagina.classList.toggle('spenta');
  spegni.setAttribute('aria-pressed', String(spenta));
  ultimo.textContent = spenta ? 'Buonanotte. Riaccendi?' : 'L\'ultimo spegne la luce.';
});

// Scorrendo, la lampada si accende da sola e il nome scende dietro il banco.
const nome = cerca('.nome'), apertura = cerca('.apertura');
let inCoda = false;
function scorri() {
  inCoda = false;
  const alta = apertura.offsetHeight, y = scrollY;
  if (y > alta * 0.09 && pagina.classList.contains('buio') && !lampada.classList.contains('usata')) accendi(true);
  if (y > alta * 0.09) lampada.classList.add('usata');
  if (!fermo.matches && y <= alta) nome.style.transform = `translate3d(0, ${(y * 0.24).toFixed(1)}px, 0)`;
}
addEventListener('scroll', () => { if (!inCoda) { inCoda = true; requestAnimationFrame(scorri); } }, { passive: true });
scorri();

/* ---------- il calice ---------- */
const calice = cerca('.calice'), tela = cerca('canvas', calice), penna = tela.getContext('2d');
// Interno della coppa nella foto: [y, sinistra, destra]
const COPPA = [[240, 132, 556], [270, 125, 562], [300, 120, 566], [330, 118, 568], [360, 120, 567], [390, 125, 560], [420, 135, 550], [450, 151, 533], [480, 174, 509], [510, 210, 473], [525, 236, 446], [540, 275, 407], [555, 304, 379], [572, 318, 364]];
const FONDO = 572, LIVELLI = [468, 391, 296];
const TINTE = {
  rosso: { rampa: [[34, 2, 10, 1], [98, 6, 26, 1], [214, 26, 48, .97]], cima: '#7d1025', luce: '#b3122f' },
  collina: { rampa: [[66, 5, 14, .98], [146, 14, 32, .95], [232, 52, 58, .9]], cima: '#a81f35', luce: '#c82440' },
  bianco: { rampa: [[190, 164, 62, .74], [222, 200, 98, .62], [250, 240, 176, .55]], cima: '#eadf9a', luce: '#dccb62' },
  rosato: { rampa: [[208, 80, 74, .84], [232, 120, 106, .74], [255, 190, 172, .66]], cima: '#f0a595', luce: '#ee8f80' },
  frizzante: { rampa: [[196, 150, 48, .84], [224, 186, 84, .76], [248, 228, 150, .68]], cima: '#eed98c', luce: '#dcbb4c' },
  passito: { rampa: [[138, 58, 6, .96], [204, 102, 16, .9], [252, 178, 66, .84]], cima: '#dd8a2c', luce: '#e0902c' },
};
const bordi = (y) => {
  const i = Math.max(1, COPPA.findIndex((p) => p[0] >= y)), a = COPPA[i - 1], b = COPPA[i], k = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const corpi = new Map();
let mappa = null;
function corpo(tinta) {
  if (corpi.has(tinta)) return corpi.get(tinta);
  const o = document.createElement('canvas'), k = o.getContext('2d', { willReadFrequently: true });
  o.width = mappa.width; o.height = mappa.height;
  k.drawImage(mappa, 0, 0);
  const d = k.getImageData(0, 0, o.width, o.height), [a, b, c] = TINTE[tinta].rampa;
  for (let i = 0; i < d.data.length; i += 4) {
    const t = d.data[i] / 255, [p, q, s] = t < .4 ? [a, b, t / .4] : [b, c, (t - .4) / .6];
    for (let j = 0; j < 3; j++) d.data[i + j] = p[j] + (q[j] - p[j]) * s;
    d.data[i + 3] = 255 * (p[3] + (q[3] - p[3]) * s);
  }
  k.putImageData(d, 0, 0);
  corpi.set(tinta, o);
  return o;
}
const vino = { y: FONDO - 6, tinta: 'rosso', getto: 0, onda: 0, t: 0 };
const bolle = Array.from({ length: 26 }, (_, i) => ({ u: .1 + .8 * ((i * .618) % 1), v: (i * .377) % 1, r: 1.3 + (i % 4) * .7 }));
function disegna() {
  penna.clearRect(0, 0, 688, 1024);
  if (!mappa) return;
  const { rampa, cima, luce } = TINTE[vino.tinta], y = vino.y;
  if (y < FONDO - 8) {
    const immagine = corpo(vino.tinta), alto = immagine.height, pende = Math.sin(vino.t * 9) * vino.onda * 15;
    for (let r = Math.ceil(y); r < FONDO; r++) {
      const [s, d] = bordi(r);
      penna.drawImage(immagine, 0, Math.min(alto - 1, ((r - y) / (FONDO - y)) * alto), immagine.width, 1, s, r, d - s, 1);
    }
    const [s, d] = bordi(y), rx = (d - s) / 2, cx = (s + d) / 2, ry = Math.max(3, rx * .094), chiara = rampa[0][3] < .9;
    penna.save();
    penna.translate(cx, y); penna.rotate(pende / 240);
    const velo = penna.createLinearGradient(-rx, 0, rx, 0);
    velo.addColorStop(0, cima); velo.addColorStop(.3, `rgb(${rampa[1].slice(0, 3)})`); velo.addColorStop(.72, cima); velo.addColorStop(1, luce);
    penna.beginPath(); penna.ellipse(0, 0, rx, ry, 0, 0, 7);
    penna.fillStyle = velo; penna.globalAlpha = chiara ? .82 : 1; penna.fill();
    penna.globalAlpha = 1; penna.lineWidth = 2.4; penna.strokeStyle = chiara ? 'rgba(255,255,255,.6)' : 'rgba(255,150,150,.5)';
    penna.beginPath(); penna.ellipse(0, 0, rx - 2, ry - 1, 0, Math.PI, 7 - .7); penna.stroke();
    penna.fillStyle = 'rgba(255,255,255,.2)';
    penna.beginPath(); penna.ellipse(-rx * .3, -ry * .3, rx * .38, ry * .36, 0, 0, 7); penna.fill();
    if (vino.onda > .04) for (let i = 1; i < 4; i++) {
      const k = ((vino.t * 1.3 + i / 3) % 1);
      penna.globalAlpha = (1 - k) * vino.onda * .7; penna.lineWidth = 2; penna.strokeStyle = '#fff';
      penna.beginPath(); penna.ellipse(rx * .06, 0, rx * k * .8, ry * k * .8, 0, 0, 7); penna.stroke();
    }
    penna.restore();
    if (vino.tinta === 'frizzante') for (const b of bolle) {
      const q = FONDO - 24 - (((b.v + vino.t * .16) % 1) * (FONDO - 24 - y)), [l, m] = bordi(q);
      penna.fillStyle = 'rgba(255,255,240,.75)'; penna.beginPath(); penna.arc(l + (m - l) * b.u, q, b.r, 0, 7); penna.fill();
    }
  }
  if (vino.getto > .02) {
    const x = 352, largo = 9 * vino.getto, g = penna.createLinearGradient(x - largo, 0, x + largo, 0), v = (c, a = c[3]) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    g.addColorStop(0, v(rampa[1])); g.addColorStop(.3, v(rampa[2], 1)); g.addColorStop(.5, v(rampa[0])); g.addColorStop(1, v(rampa[1]));
    penna.fillStyle = g; penna.beginPath(); penna.moveTo(x - largo, 0);
    for (let q = 0; q <= y; q += 14) penna.lineTo(x - largo * (1 - q / 1100) + Math.sin(q / 34 - vino.t * 17) * 1.6, q);
    for (let q = y; q >= 0; q -= 14) penna.lineTo(x + largo * (1 - q / 1100) + Math.sin(q / 29 - vino.t * 15) * 1.6, q);
    penna.fill();
    const f = penna.createLinearGradient(0, 0, 0, 70);
    f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent');
    penna.globalCompositeOperation = 'destination-out'; penna.fillStyle = f; penna.fillRect(300, 0, 110, 70); penna.globalCompositeOperation = 'source-over';
  }
}
// Le foto lontane arrivano quando servono, così la prima schermata pesa poco.
const vicino = new IntersectionObserver((viste) => viste.filter((v) => v.isIntersecting).forEach(({ target: img }) => {
  vicino.unobserve(img);
  if (img.dataset.srcset) img.srcset = img.dataset.srcset;
  img.src = img.dataset.src;
}), { rootMargin: '180px 0px' });
tutti('img[data-src]').forEach((img) => vicino.observe(img));

let versata = 0;
const dolce = (k) => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
function versa({ svuota = false } = {}) {
  const arrivo = LIVELLI[stato.dose], tinta = vini[stato.vino].tinta, giro = ++versata, partenza = vino.y;
  calice.style.setProperty('--luce-vino', TINTE[tinta].luce);
  if (fermo.matches) { Object.assign(vino, { y: arrivo, tinta, getto: 0, onda: 0 }); disegna(); return; }
  const via = svuota ? 340 : 0, sale = arrivo < partenza || svuota, durata = sale ? 720 + Math.abs(arrivo - (svuota ? FONDO : partenza)) * 3.2 : 700;
  const inizio = performance.now();
  let prima = inizio;
  const passo = (t) => {
    if (giro !== versata) return;
    const dt = Math.max(0, (t - prima) / 1000), q = Math.max(0, t - inizio);
    prima = t; vino.t += dt;
    if (q < via) vino.y = partenza + (FONDO - 6 - partenza) * dolce(q / via);
    else {
      vino.tinta = tinta;
      const k = Math.min(1, (q - via) / durata), da = svuota ? FONDO - 6 : partenza;
      vino.y = da + (arrivo - da) * dolce(k);
      vino.getto = sale ? Math.min(1, k * 9) * Math.min(1, Math.max(0, (.93 - k) * 9)) : 0;
      vino.onda = k < 1 ? Math.min(1, k * 5) : vino.onda * Math.exp(-dt * 2.1);
    }
    disegna();
    if (q < via + durata || vino.onda > .02) requestAnimationFrame(passo);
    else if (vino.tinta === 'frizzante' && inVista) requestAnimationFrame(perla);
  };
  requestAnimationFrame(passo);
}
let inVista = false, ultima = 0;
function perla(t) {
  if (!inVista || vino.tinta !== 'frizzante' || vino.onda > .02 || fermo.matches) return;
  if (t - ultima > 32) { vino.t += Math.min(.05, (t - ultima) / 1000); ultima = t; disegna(); }
  requestAnimationFrame(perla);
}
const foto = new Image();
foto.onload = () => { mappa = foto; if (inVista) versa(); };
let versato = false;
new IntersectionObserver(([v]) => {
  inVista = v.isIntersecting;
  if (inVista && !foto.src) foto.src = 'media/vino.webp';
  else if (inVista && versato) disegna();
  if (inVista && versato && vino.tinta === 'frizzante') requestAnimationFrame(perla);
  versato ||= inVista;
}, { threshold: .25 }).observe(calice);

// I richiami: dal livello nel calice alla scritta, come in una tavola d'enciclopedia.
const tavola = cerca('.tavola'), fili = tutti('.richiami path');
function richiami() {
  const t = tavola.getBoundingClientRect(), c = calice.getBoundingClientRect(), k = c.width / 688;
  tutti('.dosi label').forEach((l, i) => {
    const dose = 2 - i, r = cerca('b', l).getBoundingClientRect(), y = c.top - t.top + LIVELLI[dose] * k, x = c.left - t.left + bordi(LIVELLI[dose])[1] * k;
    const a = r.left - t.left - 5, b = r.top - t.top + r.height / 2 + 2;
    fili[i].setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + (a - x) * .45).toFixed(1)} ${y.toFixed(1)}L${(a - 3).toFixed(1)} ${b.toFixed(1)}L${a.toFixed(1)} ${b.toFixed(1)}`);
    fili[i].classList.toggle('vivo', dose === stato.dose);
  });
}
new ResizeObserver(richiami).observe(tavola);
document.fonts?.ready.then(richiami);

/* ---------- le bottiglie e il foglio ---------- */
const mensola = cerca('.mensola'), foglio = cerca('.foglio');
const CONSIGLI = {
  carne: [[1, 2], 'Ci vuole uno che le tenga testa: il numero 1. Se è una braciola in piedi, il 2.'],
  pesce: [[3, 4, 5], 'Qui si sta leggeri. Il 3 per il crudo, il 4 per la zuppa, il 5 se è fritto.'],
  formaggi: [[6, 2, 1], 'Più puzza, più ci vuole il 6. Con lo stagionato vanno bene anche il 2 e l\'1.'],
  niente: [[5, 4, 6], 'Niente? Comincia dal 5. Poi vedrai che un tagliere lo chiedi.'],
};
function mostra(cambiaVino = false) {
  const v = vini[stato.vino];
  cerca('#partita').textContent = v.n;
  cerca('#uva').textContent = v.uva;
  cerca('#nome-vino').textContent = v.nome;
  cerca('#nota-vino').textContent = v.nota;
  cerca('#misura-bottiglia').textContent = v.mezza ? 'mezza, che è già tanta' : 'sei calici, se siete onesti';
  tutti('[data-prezzo]').forEach((p) => { p.textContent = euro(v.prezzi[+p.dataset.prezzo]); });
  const prezzo = document.createElement('b');
  prezzo.textContent = euro(v.prezzi[stato.dose]);
  cerca('#conto').replaceChildren(`${DOSI[stato.dose]} di ${v.nome}: `, prezzo);
  richiami();
  if (cambiaVino) { foglio.classList.remove('cambia'); void foglio.offsetWidth; foglio.classList.add('cambia'); }
}
function scegliVino(i, { bicchiere = true } = {}) {
  stato.vino = (i + vini.length) % vini.length;
  cerca(`[name=bottiglia][value="${stato.vino + 1}"]`).checked = true;
  mostra(true);
  if (bicchiere) versa({ svuota: true });
  aggiornaCartellino(9);
}
mensola.addEventListener('change', (e) => scegliVino(+e.target.value - 1));
cerca('.dosi').addEventListener('change', (e) => { stato.dose = +e.target.value; mostra(); versa(); });
cerca('.piatti').addEventListener('change', (e) => {
  const [giuste, frase] = CONSIGLI[e.target.value];
  mensola.classList.add('scelto-piatto');
  tutti('.bottiglia').forEach((b) => b.classList.toggle('pronta', giuste.includes(+b.dataset.n)));
  cerca('#consiglio').textContent = frase;
  if (giuste[0] !== stato.vino + 1) scegliVino(giuste[0] - 1);
});
tutti('.vetro img').forEach((img) => {
  const manca = () => { img.parentElement.dataset.nome = vini[+img.closest('.bottiglia').dataset.n - 1].nome; img.parentElement.classList.add('manca'); };
  if (img.complete && img.currentSrc && !img.naturalWidth) manca(); else img.addEventListener('error', manca);
});

/* ---------- da parte ---------- */
const registro = cerca('#registro'), primoPiano = cerca('.primo-piano'), grande = cerca('#bottiglia-grande'), esito = cerca('#esito');
const ricomincia = cerca('.ricomincia'), manda = cerca('[type=submit]', registro);
const pendolo = molla((g) => primoPiano.style.setProperty('--pendolo', g.toFixed(2)), { rigidezza: 30, freno: 1.7 });
const ORE = [18, 19.5, 21, 22.5], scriviOra = (o) => `${Math.floor(o)}:${o % 1 ? '30' : '00'}`;
const maiuscola = (s) => s[0].toUpperCase() + s.slice(1);
const formato = (d, o) => new Intl.DateTimeFormat('it-IT', o).format(d);
const chiuso = (d) => d.getDay() === 1 || ['25/12', '1/1'].includes(`${d.getDate()}/${d.getMonth() + 1}`);
const adesso = new Date(), oraAdesso = adesso.getHours() + adesso.getMinutes() / 60;
const giorni = [];
for (let i = 0; giorni.length < 5; i++) {
  const d = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate() + i, 12);
  if (!chiuso(d) && !(i === 0 && oraAdesso >= ORE.at(-1))) giorni.push({ d, oggi: i === 0, domani: i === 1 });
}
function scelta(gruppo, valore, grandeTesto, piccolo) {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  Object.assign(i, { type: 'radio', name: gruppo, value: valore });
  if (piccolo) { const p = document.createElement('small'); p.textContent = piccolo; s.append(p); }
  s.append(grandeTesto); l.append(i, s);
  return l;
}
cerca('#giorni').append(...giorni.map((g, i) => scelta('giorno', i, String(g.d.getDate()), g.oggi ? 'oggi' : g.domani ? 'domani' : formato(g.d, { weekday: 'short' }))));
cerca('#ore').append(...ORE.map((o) => scelta('ora', o, scriviOra(o))));
cerca('[name=ora][value="19.5"]').checked = true;
const dato = (n) => registro.elements[n]?.value ?? '';
const giornoScelto = () => (dato('giorno') === '' ? null : giorni[+dato('giorno')]);
const diGiorno = (g) => (g.oggi ? 'oggi' : g.domani ? 'domani' : formato(g.d, { weekday: 'long', day: 'numeric', month: 'long' }));

function regolaOre() {
  const oggi = giornoScelto()?.oggi;
  const ore = tutti('[name=ora]', registro);
  ore.forEach((o) => { o.disabled = Boolean(oggi && +o.value <= oraAdesso); });
  const presa = ore.find((o) => o.checked);
  if (!presa || presa.disabled) ore.find((o) => !o.disabled).checked = true;
}
function aggiornaCartellino(spinta = 0) {
  const v = vini[stato.vino], g = giornoScelto();
  cerca('#quale').textContent = cerca('#cosa').textContent = v.nome;
  cerca('#cosa-prezzo').textContent = euro(v.prezzi[2]);
  cerca('#chi').textContent = maiuscola(dato('nome').trim() || 'chi?');
  if (!dato('nome').trim()) cerca('#chi').textContent = 'chi?';
  cerca('#quando').textContent = g ? `${maiuscola(diGiorno(g))}, verso le ${scriviOra(+dato('ora'))}` : 'passa quando?';
  const nuova = `media/bottiglia-${v.n}.webp`;
  if (grande.getAttribute('src') !== nuova) { grande.src = nuova; grande.alt = `Bottiglia di ${v.nome}`; }
  primoPiano.classList.toggle('mezza', v.mezza);
  if (spinta) pendolo(spinta);
}
function sciogli() {
  if (!primoPiano.classList.contains('messa')) return;
  primoPiano.classList.remove('messa');
  esito.textContent = 'Hai cambiato idea: il cartellino va legato di nuovo.';
  manda.hidden = false; ricomincia.hidden = true;
}
const errore = (id, testo) => { cerca(id).textContent = testo; };
registro.addEventListener('input', (e) => {
  sciogli();
  if (e.target.name === 'giorno') { regolaOre(); errore('#sbaglio-giorno', ''); }
  if (e.target.name === 'nome') { errore('#sbaglio-nome', ''); e.target.removeAttribute('aria-invalid'); }
  aggiornaCartellino(e.target.name === 'nome' ? 5 : 16);
});
tutti('[data-passo]').forEach((b) => b.addEventListener('click', () => { sciogli(); scegliVino(stato.vino + +b.dataset.passo, { bicchiere: false }); vino.y = FONDO - 6; versato = true; versa(); }));
registro.addEventListener('submit', (e) => {
  e.preventDefault();
  const chi = dato('nome').trim(), g = giornoScelto(), campo = registro.elements.nome;
  errore('#sbaglio-nome', chi ? '' : 'Senza nome la beve il primo che passa.');
  errore('#sbaglio-giorno', g ? '' : 'Scegli un giorno, così la teniamo d\'occhio.');
  campo.toggleAttribute('aria-invalid', !chi);
  if (!chi) return campo.focus();
  if (!g) return cerca('[name=giorno]', registro).focus();
  primoPiano.classList.add('messa');
  aggiornaCartellino(70);
  esito.textContent = `Legato: ${vini[stato.vino].nome} per ${maiuscola(chi)}, ${diGiorno(g)} verso le ${scriviOra(+dato('ora'))}. È una prova: non è partito niente e nessuna bottiglia si è mossa.`;
  manda.hidden = true; ricomincia.hidden = false;
  ricomincia.focus({ preventScroll: true });
  if (innerWidth < 900) cerca('.fine').scrollIntoView({ block: 'start', behavior: fermo.matches ? 'auto' : 'smooth' });
});
registro.addEventListener('reset', () => setTimeout(() => {
  cerca('[name=ora][value="19.5"]').checked = true;
  primoPiano.classList.remove('messa');
  manda.hidden = false; ricomincia.hidden = true; esito.textContent = '';
  regolaOre(); aggiornaCartellino(-24);
  registro.elements.nome.focus({ preventScroll: true });
}));

cerca('#stasera').textContent = chiuso(adesso) ? 'Oggi è chiuso.' : oraAdesso < 17 ? 'Oggi apriamo alle 17.' : 'Adesso la lampada è accesa.';
const giaScelto = cerca('[name=bottiglia]:checked'), giaDose = cerca('[name=dose]:checked');
stato.vino = giaScelto ? +giaScelto.value - 1 : 0;
stato.dose = giaDose ? +giaDose.value : 0;
regolaOre(); mostra(); aggiornaCartellino();
