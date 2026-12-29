// La prenotazione di prova: nove sedie attorno al tavolo, da una a quattro, un lume per ognuna. Non parte niente.
const SEDIE = 9, MASSIMO = 4, PREZZO = 110, SERVIZIO = [4, 5, 6], ORA_LIMITE = 18;
const NUMERI = ['', 'Una sedia', 'Due sedie', 'Tre sedie', 'Quattro sedie'];
const PRESE = [[1, 2, 5], [0, 3, 4, 7, 8], [2, 6], [0, 1, 4, 5]]; // d'esempio
const $ = (s, da = document) => da.querySelector(s);

function prossimeSere(quante = 4) {
  const sere = [], g = new Date();
  if (g.getHours() >= ORA_LIMITE) g.setDate(g.getDate() + 1);
  for (; sere.length < quante; g.setDate(g.getDate() + 1)) if (SERVIZIO.includes(g.getDay())) sere.push(new Date(g));
  return sere;
}
const inParole = (data) => data.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const maiuscola = (t) => t[0].toUpperCase() + t.slice(1);

function comeSiete(scelte) {
  if (scelte.length < 2) return 'Tutta la sera per te.';
  const salti = scelte.map((n, i) => (scelte[(i + 1) % scelte.length] - n + SEDIE) % SEDIE);
  if (Math.max(...salti) === SEDIE - scelte.length + 1) return scelte.length === 2 ? 'Una accanto all\'altra.' : 'Tutte vicine.';
  if (scelte.length === 2) return Math.min(...salti) === 4 ? 'Quasi di fronte, per guardarvi.' : 'Un po\' distanti: avete litigato?';
  return 'Un po\' sparse: conoscerete gli altri.';
}

export function apparecchia() {
  const sala = $('.sala'), modulo = $('.scelte form'), frase = $('.frase'), esito = $('.esito'), ancora = $('.ancora'), nome = $('#nome'), titolo = $('#titolo-tavolo'), domanda = titolo.textContent;
  const sere = prossimeSere();
  let sera = 0, volute = [], scelte = [], fatta = false, qui = 0;

  const pezzi = Array.from({ length: SEDIE }, (_, i) => {
    const giro = `${(i * 360) / SEDIE}deg`;
    const sedia = document.createElement('div'), lume = document.createElement('div'), posto = document.createElement('button');
    const img = new Image(512, 512);
    sedia.className = 'sedia'; lume.className = 'lume-posto'; posto.className = 'posto'; posto.type = 'button';
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    img.addEventListener('error', () => { sedia.classList.add('manca'); img.remove(); });
    img.src = 'media/sedia-alto.webp';
    sedia.append(img);
    for (const el of [sedia, lume, posto]) el.style.setProperty('--giro', giro);
    $('.sedie').append(sedia); $('.lumi').append(lume); $('.posti').append(posto);
    posto.addEventListener('click', () => prendi(i));
    posto.addEventListener('focus', () => { qui = i; giroTastiera(); });
    for (const [e, si] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) posto.addEventListener(e, () => sedia.classList.toggle('sotto', si));
    return { sedia, lume, posto };
  });

  $('.giorni').innerHTML = sere.map((d, i) => `<label class="sera"><input type="radio" name="sera" value="${i}"${i ? '' : ' checked'}><span>${d.toLocaleDateString('it-IT', { weekday: 'long' })}</span><b>${d.getDate()}</b><span>${SEDIE - PRESE[i].length} libere</span></label>`).join('');

  const libera = (i) => !PRESE[sera].includes(i);
  const giroTastiera = () => pezzi.forEach(({ posto }, i) => { posto.tabIndex = i === qui ? 0 : -1; });

  function mostra() {
    pezzi.forEach(({ sedia, lume, posto }, i) => {
      const mia = scelte.includes(i);
      sedia.classList.toggle('presa', !libera(i)); sedia.classList.toggle('mia', mia); lume.classList.toggle('acceso', mia);
      posto.disabled = !libera(i) || fatta;
      posto.setAttribute('aria-pressed', String(mia));
      posto.setAttribute('aria-label', `Sedia ${i + 1}, ${!libera(i) ? 'già presa' : mia ? 'tua' : 'libera'}`);
    });
    if (!libera(qui)) qui = pezzi.findIndex((_, i) => libera(i));
    giroTastiera();
    sala.classList.toggle('fatta', fatta);
    const quando = maiuscola(inParole(sere[sera]));
    frase.innerHTML = scelte.length
      ? `${quando}, alle 20:30. <em>${NUMERI[scelte.length]}.</em> ${comeSiete(scelte)} Fanno ${scelte.length * PREZZO}&nbsp;€, vino a parte.`
      : `${quando}, alle 20:30. Ora tocca una sedia.`;
  }
  function prendi(i) {
    if (fatta || !libera(i)) return;
    esito.textContent = '';
    if (scelte.includes(i)) scelte = scelte.filter((n) => n !== i);
    else if (scelte.length === MASSIMO) { esito.textContent = 'Quattro è il massimo. Toccane una delle tue per liberarla.'; return; }
    else scelte = [...scelte, i].sort((a, b) => a - b);
    volute = scelte;
    mostra();
  }

  $('.posti').addEventListener('keydown', (e) => {
    const verso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!verso) return;
    e.preventDefault();
    let n = qui;
    do n = (n + verso + SEDIE) % SEDIE; while (!libera(n));
    pezzi[n].posto.focus();
  });
  $('.giorni').addEventListener('change', (e) => {
    sera = +e.target.value;
    scelte = volute.filter(libera);   // se torni alla sera di prima ritrovi le tue sedie
    esito.textContent = scelte.length < volute.length ? 'Quella sera qualche tua sedia è già presa: scegline un\'altra.' : '';
    mostra();
  });
  modulo.addEventListener('submit', (e) => {
    e.preventDefault();
    const chi = nome.value.trim();
    nome.removeAttribute('aria-invalid');
    if (!scelte.length) { esito.textContent = 'Manca la sedia: toccane una attorno al tavolo.'; pezzi[qui].posto.focus({ preventScroll: matchMedia('(min-width: 760px)').matches }); return; }
    if (!chi) { esito.textContent = 'Ci serve un nome da dire quando apri la porta.'; nome.setAttribute('aria-invalid', 'true'); nome.focus(); return; }
    fatta = true;
    const forte = document.createElement('strong');
    forte.textContent = `${chi}, ${scelte.length === 1 ? 'il tuo lume è acceso' : 'i vostri lumi sono accesi'} per ${inParole(sere[sera])}.`;
    esito.replaceChildren(forte, 'Per finta: è una prova e non è partito niente. Nessuno ti aspetta, puoi restare in pigiama.');
    titolo.textContent = 'È fatta.';
    modulo.hidden = true; ancora.hidden = false;
    mostra();
    esito.focus({ preventScroll: true });
    sala.parentElement.scrollIntoView({ block: 'start' });
  });
  ancora.addEventListener('click', () => {
    fatta = false; volute = []; scelte = []; esito.textContent = ''; nome.value = '';
    titolo.textContent = domanda;
    modulo.hidden = false; ancora.hidden = true;
    mostra();
    pezzi[qui].posto.focus();
  });
  mostra();
}
