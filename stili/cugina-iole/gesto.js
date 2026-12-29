// Cugina Iole: il foglio del giorno, l'ora che tira via i piatti, la tavola che si apparecchia.
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const ORDINE = [1, 2, 3, 4, 5, 6, 0];
const LUNEDI = 1, DOMENICA = 0, MASSIMO = 8, DATE_OFFERTE = 6;
const CERCHIO = '<svg viewBox="0 0 60 46" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M12 8C26 0 57 3 57 22S38 44 24 43 2 36 4 20 22 4 42 6"/></svg>';
const $ = (dove, chi = document) => chi.querySelector(dove);
const $$ = (dove, chi = document) => [...chi.querySelectorAll(dove)];
const adesso = new Date();
const fraGiorni = (n) => new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate() + n);
const maiuscola = (t) => t[0].toUpperCase() + t.slice(1);

/* ---------- il foglio ---------- */
const giorni = $('.giorni');
const fogli = new Map($$('.foglio').map((f) => [+f.dataset.giorno, f]));
let tardi = adesso.getHours() === 14 || adesso.getHours() === 15;

function mostraFoglio(giorno, posando = true) {
  for (const [g, foglio] of fogli) {
    foglio.classList.toggle('sopra', g === giorno);
    foglio.classList.toggle('cade', g === giorno && posando);
  }
  for (const b of $$('button', giorni)) {
    const scelto = +b.dataset.giorno === giorno;
    b.setAttribute('aria-selected', scelto);
    b.tabIndex = scelto ? 0 : -1;
  }
  const oggi = giorno === adesso.getDay();
  $('#titolo-menu').textContent = oggi ? 'Il foglio di oggi' : `Il foglio di ${GIORNI[giorno]}`;
  segnaFiniti();
}

function preparaGiorni() {
  for (const g of ORDINE) {
    const data = fraGiorni((g - adesso.getDay() + 7) % 7), foglio = fogli.get(g);
    $('.data', foglio).textContent = `${data.getDate()} ${MESI[data.getMonth()]}`;
    foglio.setAttribute('role', 'tabpanel');
    const b = document.createElement('button');
    b.type = 'button';
    b.id = `giorno-${g}`;
    b.dataset.giorno = g;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', foglio.id);
    b.setAttribute('aria-label', g === adesso.getDay() ? `${GIORNI[g]}, oggi` : GIORNI[g]);
    b.innerHTML = GIORNI[g].slice(0, 3) + CERCHIO;
    b.addEventListener('click', () => mostraFoglio(g));
    giorni.append(b);
  }
  giorni.addEventListener('keydown', (e) => {
    const tutti = $$('button', giorni), qui = tutti.indexOf(document.activeElement);
    const dove = { ArrowRight: qui + 1, ArrowLeft: qui - 1, Home: 0, End: tutti.length - 1 }[e.key];
    if (dove === undefined || qui < 0) return;
    e.preventDefault();
    const nuovo = tutti[(dove + tutti.length) % tutti.length];
    mostraFoglio(+nuovo.dataset.giorno);
    nuovo.focus();
  });
}

/* ---------- che ore sono ---------- */
function segnaFiniti() {
  $$('[data-finito]').forEach((riga) => {
    const posizione = $$('[data-finito]', riga.closest('.foglio')).indexOf(riga);
    riga.style.setProperty('--attesa', `${0.35 + posizione * 0.3}s`);
    riga.classList.toggle('finito', tardi);
    $('.solo-voce', riga)?.remove();
    if (tardi) riga.insertAdjacentHTML('beforeend', '<span class="solo-voce">, finito</span>');
  });
  const chiuso = $('.foglio.sopra')?.dataset.giorno === String(LUNEDI);
  $('.detto').textContent = chiuso ? 'È lunedì: l’ora non conta, dormo.'
    : tardi ? 'Quelli con la riga sono finiti. La pasta e un uovo te li faccio lo stesso.'
      : 'C’è ancora tutto. Hai fatto bene a venire presto.';
  $('.menu').classList.toggle('tardi', tardi);
}

for (const scelta of $$('[name=ora]')) {
  scelta.checked = (scelta.value === '1430') === tardi;
  scelta.addEventListener('change', () => { tardi = scelta.value === '1430'; segnaFiniti(); });
}

/* ---------- la tavola ---------- */
const COMMENTI = ['', 'Da solo? Ti metto dove passo io, così due parole le facciamo.', 'In due: vi metto vicino alla finestra.', 'In tre: il pane basta, il dolce si litiga.', 'In quattro: il tavolo buono.',
  'In cinque: qualcuno fa il capotavola.', 'In sei: porto la pentola direttamente.', 'In sette: stringetevi che ci state.', 'In otto è già Natale. Di più non ci state.'];
const SINISTRA = 24, DESTRA = 76, CIMA = 21, FONDO = 79;
const posto = (x, y, verso) => ({ x, y, verso });
const lato = (x, verso, ...altezze) => altezze.map((y) => posto(x, y, verso));
const DISPOSIZIONI = [[],
  lato(SINISTRA, 90, 50),
  [...lato(SINISTRA, 90, 50), ...lato(DESTRA, -90, 50)],
  [...lato(SINISTRA, 90, 35), ...lato(DESTRA, -90, 35), posto(50, FONDO, 0)],
  [...lato(SINISTRA, 90, 33), ...lato(DESTRA, -90, 33), ...lato(SINISTRA, 90, 67), ...lato(DESTRA, -90, 67)],
  [...lato(SINISTRA, 90, 36), ...lato(DESTRA, -90, 36), ...lato(SINISTRA, 90, 66), ...lato(DESTRA, -90, 66), posto(50, CIMA, 180)],
  [...lato(SINISTRA, 90, 22), ...lato(DESTRA, -90, 22), ...lato(SINISTRA, 90, 50), ...lato(DESTRA, -90, 50), ...lato(SINISTRA, 90, 78), ...lato(DESTRA, -90, 78)],
  [...lato(SINISTRA, 90, 22), ...lato(DESTRA, -90, 22), ...lato(SINISTRA, 90, 50), ...lato(DESTRA, -90, 50), ...lato(SINISTRA, 90, 78), ...lato(DESTRA, -90, 78), posto(50, CIMA, 180)],
  [...lato(SINISTRA, 90, 22), ...lato(DESTRA, -90, 22), ...lato(SINISTRA, 90, 50), ...lato(DESTRA, -90, 50), ...lato(SINISTRA, 90, 78), ...lato(DESTRA, -90, 78), posto(50, CIMA, 180), posto(50, FONDO, 0)]];
const modulo = $('.quaderno'), cartoncino = $('.cartoncino'), nome = $('#nome'), esito = $('.esito'), ricomincia = $('.ricomincia');
let persone = 2;

function oggetto(classe, file) {
  const cosa = document.createElement('div');
  cosa.className = `${classe} nuovo`;
  const foto = new Image(420, 420);
  foto.alt = '';
  foto.addEventListener('error', () => cosa.classList.add('senza'), { once: true });
  foto.src = `media/${file}.webp`;
  cosa.append(foto);
  return cosa;
}

function disponi(contenitore, classe, file, dove) {
  while (contenitore.children.length > dove.length) contenitore.lastElementChild.remove();
  while (contenitore.children.length < dove.length) contenitore.append(oggetto(classe, file));
  dove.forEach(({ x, y, verso }, i) => {
    const s = contenitore.children[i].style;
    s.setProperty('--x', `${x}%`);
    s.setProperty('--y', `${y}%`);
    s.setProperty('--verso', `${verso}deg`);
  });
}

const fuori = ({ x, y, verso }) => verso === 90 ? posto(8, y, 90) : verso === -90 ? posto(92, y, -90) : verso === 180 ? posto(50, 5, 180) : posto(50, 95, 0);

// in pochi si sta comodi: piatti più grandi e un po' più in dentro
const versoIlCentro = ({ x, y, verso }) => posto(x + (50 - x) * .12, y === FONDO ? FONDO - 3 : y, verso);

function apparecchia() {
  const larghi = persone <= 4;
  const posti = DISPOSIZIONI[persone].map((p) => larghi ? versoIlCentro(p) : p);
  $('.posti').classList.toggle('larghi', larghi);
  disponi($('.posti'), 'posto', 'coperto', posti);
  disponi($('.sedie'), 'sedia', 'sedia', posti.map(fuori));
  $('.posti').classList.toggle('stretti', persone > 6);
  $('#numero').textContent = persone;
  $('.commento').textContent = COMMENTI[persone];
  $('[data-passo="-1"]').disabled = persone === 1;
  $('[data-passo="1"]').disabled = persone === MASSIMO;
}

function togliCartoncino() {
  if (cartoncino.hidden) return;
  cartoncino.hidden = true;
  ricomincia.hidden = true;
  esito.textContent = 'Hai cambiato qualcosa: rimetti il cartoncino quando sei pronto.';
}

function preparaDate() {
  const chiusoStasera = adesso.getHours() >= 21, aperte = [];
  for (let n = chiusoStasera ? 1 : 0; aperte.length < DATE_OFFERTE; n++) {
    const d = fraGiorni(n);
    const soloPranzoPassato = n === 0 && d.getDay() === DOMENICA && adesso.getHours() >= 14;
    if (d.getDay() !== LUNEDI && !soloPranzoPassato) aperte.push({ n, d });
  }
  $('.date').innerHTML = aperte.map(({ n, d }, i) => {
    const testo = n === 0 ? 'oggi' : n === 1 ? 'domani' : `${GIORNI[d.getDay()].slice(0, 3)} ${d.getDate()}`;
    const intero = `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}`;
    return `<label><input type="radio" name="data" value="${intero}" data-fra="${n}" data-giorno="${d.getDay()}" aria-label="${intero}"${i ? '' : ' checked'}><span>${testo}</span></label>`;
  }).join('');
}

function aggiornaPasti() {
  const { fra, giorno } = $('[name=data]:checked').dataset;
  const pranzo = $('[value=pranzo]'), cena = $('[value=cena]');
  pranzo.disabled = fra === '0' && adesso.getHours() >= 14;
  cena.disabled = +giorno === DOMENICA;
  if (pranzo.disabled) cena.checked = true;
  if (cena.disabled) pranzo.checked = true;
}

function segnaErrore(testo) {
  $('#errore-nome').textContent = testo;
  nome.toggleAttribute('aria-invalid', false);
  if (testo) nome.setAttribute('aria-invalid', 'true');
}

function conferma(evento) {
  evento.preventDefault();
  const chi = nome.value.trim().replace(/\s+/g, ' ');
  if (chi.length < 2) {
    segnaErrore('Un nome me lo devi dare, sennò chi chiamo?');
    nome.focus();
    return;
  }
  segnaErrore('');
  const data = $('[name=data]:checked').value, pasto = $('[name=pasto]:checked').value;
  const extra = [modulo.seggiolone.checked && 'il seggiolone', modulo.cane.checked && 'la ciotola per il cane'].filter(Boolean).join(' e ');
  $('.chi').textContent = chi;
  $('.quando').textContent = `${data}, ${pasto}`;
  cartoncino.hidden = false;
  cartoncino.classList.remove('giu');
  void cartoncino.offsetWidth;
  cartoncino.classList.add('giu');
  esito.textContent = `${maiuscola(data)}, ${pasto}, ${persone === 1 ? 'un posto' : `${persone} posti`} a nome ${chi}${extra ? `, con ${extra}` : ''}. È una prova: non è partito niente e nessuno ti aspetta davvero.`;
  ricomincia.hidden = false;
  const r = $('.scena').getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) $('.scena').scrollIntoView({ block: 'end' });
}

function sparecchia() {
  modulo.reset();
  persone = 2;
  cartoncino.hidden = true;
  ricomincia.hidden = true;
  segnaErrore('');
  esito.textContent = 'Sparecchiato. Si ricomincia.';
  mostraOspiti();
  aggiornaPasti();
  apparecchia();
  $('[data-passo="1"]').focus();
}

function mostraOspiti() {
  $('.seggiolone').hidden = !modulo.seggiolone.checked;
  for (const cosa of $$('.ciotola, .coda')) cosa.hidden = !modulo.cane.checked;
}

for (const b of $$('[data-passo]')) b.addEventListener('click', () => {
  persone = Math.min(MASSIMO, Math.max(1, persone + +b.dataset.passo));
  togliCartoncino();
  apparecchia();
  if (b.disabled) $(`[data-passo="${-b.dataset.passo}"]`).focus();
});
modulo.addEventListener('change', (e) => { if (e.target === nome) return; mostraOspiti(); aggiornaPasti(); togliCartoncino(); });
nome.addEventListener('input', () => { segnaErrore(''); togliCartoncino(); });
modulo.addEventListener('submit', conferma);
ricomincia.addEventListener('click', sparecchia);

preparaGiorni();
mostraFoglio(adesso.getDay(), false);
preparaDate();
aggiornaPasti();
apparecchia();

/* la tendina si muove solo dove la guardi */
const vista = new IntersectionObserver((voci) => { for (const v of voci) v.target.classList.toggle('ferma', !v.isIntersecting); });
$$('.luce').forEach((l) => vista.observe(l));
