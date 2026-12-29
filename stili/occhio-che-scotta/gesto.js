// Occhio che Scotta: il fuoco, la pizza che gira, la comanda che si stampa e si strappa.
const $ = (id) => document.getElementById(id);
const fermo = matchMedia('(prefers-reduced-motion: reduce)');
const euro = (n) => n.toFixed(2).replace('.', ',');
const due = (n) => String(n).padStart(2, '0');
const ora = (d) => `${d.getHours()}:${due(d.getMinutes())}`;
const MINUTO = 60000;

// ---------- la pizza gira con lo scorrimento ----------
const pizza = $('pizza');
let inAttesa = false;
function gira() {
  inAttesa = false;
  const q = Math.min(1, scrollY / innerHeight);
  pizza.style.setProperty('--giro', `${(q * 75).toFixed(2)}deg`);
  pizza.style.setProperty('--cala', `${(q * -3).toFixed(2)}%`);
}
if (!fermo.matches) addEventListener('scroll', () => { if (!inAttesa) { inAttesa = true; requestAnimationFrame(gira); } }, { passive: true });

// ---------- il fuoco: la foto vera, mossa dal calore ----------
const VERTICI = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FIAMMA = `precision mediump float;varying vec2 v;uniform float t;uniform sampler2D f;
float c(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float r(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(c(i),c(i+vec2(1,0)),u.x),mix(c(i+vec2(0,1)),c(i+vec2(1,1)),u.x),u.y);}
vec3 vampa(vec2 q,float s){float a=smoothstep(.12,.95,q.y);
 float n=r(vec2(q.x*5.+s,q.y*3.5-t*2.1+s))-.5,m=r(vec2(q.x*11.-s,q.y*7.-t*3.7))-.5;
 q.x+=(n*.13+m*.05)*a;q.y+=(n*.16+m*.06)*a-.02*sin(t*3.+s)*a;
 return texture2D(f,clamp(vec2(q.x,1.-q.y),.01,.99)).rgb;}
void main(){vec2 q=v;vec3 a=vampa(vec2(q.x*1.55,q.y),0.),b=vampa(vec2((1.-q.x)*1.5,q.y*.94),7.3);
 vec3 k=mix(a,b,smoothstep(.38,.62,q.x))*(.95+.14*r(vec2(t*5.,1.)));
 for(int i=0;i<9;i++){float z=float(i),y=fract(t*(.16+.05*c(vec2(z,2.)))+c(vec2(z,5.)));vec2 s=vec2(c(vec2(z,9.))+.05*sin(t*2.+z*3.),y);
  k+=vec3(1.,.55,.15)*smoothstep(.009,.0,length((q-s)*vec2(1.3,1.)))*(1.-y);}
 gl_FragColor=vec4(k,1.);}`;

function accendi() {
  const tela = $('fuoco'), foto = tela.previousElementSibling, gl = tela.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return tela.remove();
  const prog = gl.createProgram();
  for (const [tipo, testo] of [[gl.VERTEX_SHADER, VERTICI], [gl.FRAGMENT_SHADER, FIAMMA]]) {
    const s = gl.createShader(tipo); gl.shaderSource(s, testo); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return tela.remove(); // resta la foto ferma
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  tela.width = 480; tela.height = 344; gl.viewport(0, 0, 480, 344);
  const tempo = gl.getUniformLocation(prog, 't');
  let vede = false, ultimo = 0, giro = 0;
  const disegna = (ms) => {
    if (ms - ultimo > 30) { ultimo = ms; gl.uniform1f(tempo, (ms / 1000) % 600); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    giro = vede && !fermo.matches ? requestAnimationFrame(disegna) : 0;
  };
  tela.addEventListener('webglcontextlost', () => { cancelAnimationFrame(giro); tela.remove(); });
  new IntersectionObserver(([e]) => { vede = e.isIntersecting; if (vede && !giro) giro = requestAnimationFrame(disegna); }).observe(tela);
}
const fotoFuoco = $('fuoco').previousElementSibling;
if (fotoFuoco.complete && fotoFuoco.naturalWidth) accendi(); else fotoFuoco.addEventListener('load', accendi, { once: true });

// ---------- gli orari: forno acceso dalle 11 alle 2 di notte ----------
const APRE = 11, CHIUDE = 2, PASSO = 10;
const dorme = (d) => d.getHours() >= CHIUDE && d.getHours() < APRE;
function orari() {
  const adesso = new Date(), inizio = new Date(adesso);
  if (dorme(adesso)) inizio.setHours(APRE, 0, 0, 0);
  const primo = Math.ceil((inizio.getTime() + PASSO * MINUTO) / (PASSO * MINUTO)) * PASSO * MINUTO;
  const fine = new Date(inizio); if (inizio.getHours() >= APRE) fine.setDate(fine.getDate() + 1); fine.setHours(CHIUDE, 0, 0, 0);
  const lista = [];
  for (let t = primo; t <= fine.getTime(); t += PASSO * MINUTO) lista.push(new Date(t));
  return lista.length ? lista : [new Date(primo)];
}
{
  const d = new Date(), giorno = d.toLocaleDateString('it-IT', { weekday: 'long' });
  $('forno').textContent = dorme(d) ? `Oggi è ${giorno}. Il forno adesso dorme: si riaccende alle 11.` : `È ${giorno}, sono le ${ora(d)} e il forno è acceso. Si spegne alle 2.`;
}

// ---------- la comanda ----------
const PERSONE_MAX = 12, TIRA = 70;
const iniziale = () => ({ voci: [], modo: 'ritiro', orari: orari(), quale: 0, persone: 2, strappata: false });
let stato = iniziale(), orologi = [];
const totale = () => stato.voci.reduce((s, v) => s + v.prezzo * v.quanti, 0);
const riparti = (el, classe) => { el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe); };
const di = (testo) => { $('esito').textContent = testo; };
const alla = (modo = stato.modo) => (modo === 'ritiro' ? `La ritiro alle ${ora(stato.orari[stato.quale])}` : `Mi siedo: ${stato.persone === 1 ? 'una persona' : stato.persone + ' persone'}`);

function riga(v, nuova) {
  const li = document.createElement('li');
  li.dataset.id = v.id;
  if (nuova) li.className = 'stampa';
  const q = document.createElement('b'), n = document.createElement('span'), p = document.createElement('b'), x = document.createElement('button');
  q.textContent = v.quanti; n.textContent = v.nome; p.textContent = euro(v.prezzo * v.quanti);
  x.type = 'button'; x.textContent = '−'; x.setAttribute('aria-label', `Togli una ${v.nome}`); x.dataset.togli = v.id;
  li.append(q, n, p, x);
  return li;
}

function mostra(cambiata) {
  const { voci, modo, quale, persone, strappata } = stato, ritiro = modo === 'ritiro';
  $('righe').replaceChildren(...voci.map((v) => riga(v, v.id === cambiata)));
  $('vuota').hidden = voci.length > 0;
  $('totale').textContent = euro(totale());
  $('come').textContent = alla();
  $('etichetta').textContent = ritiro ? 'alle' : 'siamo in';
  $('valore').textContent = ritiro ? ora(stato.orari[quale]) : persone;
  const f = $('finestra'), min = ritiro ? 0 : 1, max = ritiro ? stato.orari.length - 1 : PERSONE_MAX, val = ritiro ? quale : persone;
  for (const [k, x] of Object.entries({ label: ritiro ? 'Ora del ritiro' : 'Quante persone', valuemin: min, valuemax: max, valuenow: val, valuetext: alla() })) f.setAttribute(`aria-${k}`, x);
  $('meno').disabled = val <= min; $('piu').disabled = val >= max;
  $('meno').setAttribute('aria-label', ritiro ? 'Dieci minuti prima' : 'Una persona in meno');
  $('piu').setAttribute('aria-label', ritiro ? 'Dieci minuti dopo' : 'Una persona in più');
  $('stampante').classList.toggle('strappata', strappata);
  $('strappa').textContent = strappata ? 'Un’altra comanda' : 'Strappa la comanda';
  for (const b of document.querySelectorAll('.piu')) { const v = voci.find((x) => x.id === b.dataset.id); if (v) b.dataset.quanti = v.quanti; else delete b.dataset.quanti; }
  const ultima = voci.find((v) => v.id === cambiata) || voci.at(-1);
  $('ultima').textContent = ultima ? `${ultima.quanti} ${ultima.nome}` : '';
  $('parziale').textContent = euro(totale());
  striscia();
}

function aggiungi({ id, nome, prezzo }) {
  if (stato.strappata) ricomincia();
  const c = stato.voci.find((v) => v.id === id);
  stato = { ...stato, voci: c ? stato.voci.map((v) => (v === c ? { ...v, quanti: v.quanti + 1 } : v)) : [...stato.voci, { id, nome, prezzo: +prezzo, quanti: 1 }] };
  mostra(id);
  const carta = $('carta'); $('righe').querySelector(`[data-id="${id}"]`)?.scrollIntoView && (carta.scrollTop = c ? carta.scrollTop : carta.scrollHeight);
  riparti($('foglio'), 'scatta'); riparti($('striscia'), 'scatta');
  di(`${nome}: segnata. Totale ${euro(totale())} euro.`);
}

function togli(id) {
  const i = stato.voci.findIndex((v) => v.id === id), v = stato.voci[i];
  stato = { ...stato, voci: stato.voci.map((x) => (x.id === id ? { ...x, quanti: x.quanti - 1 } : x)).filter((x) => x.quanti > 0) };
  mostra();
  const tasti = $('righe').querySelectorAll('button');
  ($('righe').querySelector(`[data-togli="${id}"]`) || tasti[Math.min(i, tasti.length - 1)] || $('carta')).focus({ preventScroll: true });
  di(`Tolta una ${v.nome}. Totale ${euro(totale())} euro.`);
}

function sposta(passo) {
  const chiuso = (v, a, b) => Math.max(a, Math.min(b, v));
  stato = stato.modo === 'ritiro' ? { ...stato, quale: chiuso(stato.quale + passo, 0, stato.orari.length - 1) } : { ...stato, persone: chiuso(stato.persone + passo, 1, PERSONE_MAX) };
  mostra(); riparti($('valore'), 'gira-cifra');
}

const FASI = [['Stesa', 'L’impasto è steso.'], ['Condita', 'Condita, senza lesinare.'], ['In forno', 'In forno. Novanta secondi, ma qui facciamo prima.']];
const soloContorno = () => stato.voci.every((v) => document.querySelector(`[data-id="${v.id}"]`).closest('[aria-labelledby=g-fritti], [aria-labelledby=g-bere]'));
function strappa() {
  if (!stato.voci.length) { di('È ancora bianca: tocca un + sul listone e poi la strappi.'); riparti($('foglio'), 'scatta'); return; }
  stato = { ...stato, strappata: true };
  mostra();
  $('carta').style.removeProperty('transform'); $('foglio').classList.remove('scatta');
  $('carta').scrollTop = $('carta').scrollHeight;
  di('Strappata! Adesso guarda.');
  $('esito').scrollIntoView({ block: 'nearest', behavior: 'instant' });
  const dopo = (ms, f) => orologi.push(setTimeout(f, ms));
  FASI.forEach(([nome, frase], i) => dopo(700 + i * 1200, () => {
    const li = document.createElement('li'), s = document.createElement('small');
    li.style.setProperty('--r', `${[-7, 4, -3][i]}deg`); s.textContent = ora(new Date()); li.append(nome, s);
    $('timbri').append(li); $('carta').scrollTop = $('carta').scrollHeight; di(frase);
  }));
  dopo(700 + FASI.length * 1200, () => {
    $('arrivo').hidden = false;
    di(`Occhio che scotta! ${soloContorno() ? 'La margherita la offriamo noi. ' : ''}${alla()}, ${euro(totale())} euro. Però era una prova: al forno non è arrivato niente.`);
  });
}

function ricomincia() {
  orologi.forEach(clearTimeout); orologi = [];
  stato = iniziale();
  $('timbri').replaceChildren(); $('arrivo').hidden = true; $('macchina').elements.modo.value = 'ritiro';
  mostra(); riparti($('foglio'), 'scatta'); di('Carta nuova. Si ricomincia dal listone.');
}

document.querySelector('.listone').addEventListener('click', (e) => {
  const b = e.target.closest('.piu'); if (!b) return;
  aggiungi(b.dataset); b.classList.add('preme'); setTimeout(() => b.classList.remove('preme'), 130);
});
$('righe').addEventListener('click', (e) => { const b = e.target.closest('[data-togli]'); if (b) togli(b.dataset.togli); });
$('macchina').addEventListener('change', (e) => { if (e.target.name === 'modo') { stato = { ...stato, modo: e.target.value }; mostra(); riparti($('valore'), 'gira-cifra'); } });
$('macchina').addEventListener('submit', (e) => { e.preventDefault(); if (stato.strappata) ricomincia(); else strappa(); });
$('meno').addEventListener('click', () => sposta(-1));
$('piu').addEventListener('click', () => sposta(1));
$('finestra').addEventListener('keydown', (e) => {
  const passo = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 6, PageDown: -6, Home: -999, End: 999 }[e.key];
  if (passo) { e.preventDefault(); sposta(passo); }
});

// strappare con la mano: si tira il lembo, la carta fa resistenza e poi cede
const presa = $('presa'), foglio = $('foglio');
let mano = null;
const molla = () => { mano = null; foglio.style.transform = ''; };
presa.addEventListener('pointerdown', (e) => { mano = { x: e.clientX, y: e.clientY }; presa.setPointerCapture(e.pointerId); foglio.classList.remove('scatta'); });
presa.addEventListener('pointermove', (e) => {
  if (!mano) return;
  const dx = e.clientX - mano.x, dy = Math.min(0, e.clientY - mano.y), forza = Math.hypot(dx, dy);
  if (forza > TIRA) { molla(); strappa(); return; }
  foglio.style.transform = `rotate(${(dx * .06).toFixed(2)}deg) translateY(${(dy * .22).toFixed(1)}px)`;
});
presa.addEventListener('pointerup', molla);
presa.addEventListener('pointercancel', molla);

// sul telefono la comanda sbuca dal bordo finché non arrivi alla cassa
let allaCassa = false;
function striscia() { $('striscia').hidden = allaCassa || !stato.voci.length || stato.strappata; }
new IntersectionObserver(([e]) => { allaCassa = e.isIntersecting || e.boundingClientRect.top < 0; striscia(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('comanda'));

const oggi = new Date();
$('quando').textContent = `${oggi.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}  ${ora(oggi)}`;
mostra();
