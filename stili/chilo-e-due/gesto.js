// La bilancia: taglio, peso e cottura decidono ago, chili e conto.
const $ = (s) => document.querySelector(s);
const peso = $('#peso'), ago = $('.ago'), NS = 'http://www.w3.org/2000/svg';
const MIN = 0.5, MAX = 2;
const gradi = (kg) => -90 + (kg - MIN) / (MAX - MIN) * 180;
const tacche = $('.tacche');
for (const kg of [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]) {
  const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `rotate(${gradi(kg)} 150 160)`);
  const l = document.createElementNS(NS, 'line'); Object.entries({ x1: 150, x2: 150, y1: 30, y2: 44 }).forEach(([k, v]) => l.setAttribute(k, v));
  const t = document.createElementNS(NS, 'text'); t.setAttribute('x', 150); t.setAttribute('y', 22); t.textContent = String(kg).replace('.', ',');
  g.append(l, t); tacche.append(g);
}
const scelto = () => $('input[name=taglio]:checked'), cottura = () => $('input[name=cottura]:checked').value;
function pesa() {
  const kg = +peso.value, t = scelto(), persone = Math.max(1, Math.round(kg / 0.45));
  ago.style.transform = `rotate(${gradi(kg)}deg)`;
  $('#chili').value = kg.toFixed(2).replace('.', ',');
  $('#persone').textContent = persone === 1 ? 'Per una persona con fame.' : `Per ${persone} persone, a occhio.`;
  $('#cosa').textContent = t.value;
  $('#prezzo').textContent = `€ ${Math.round(kg * +t.dataset.kg)}`;
  $('#nota').textContent = cottura() === 'ben cotta' ? 'Ben cotta si può. Il cuoco ti guarderà un momento, poi la fa.' : t.dataset.nota;
  peso.setAttribute('aria-valuetext', `${$('#chili').value} chili`);
  $('#esito').textContent = '';
}
for (const e of document.querySelectorAll('#banco input')) e.addEventListener('input', pesa);
pesa();
$('#metti').addEventListener('click', () => { $('#esito').textContent = `${scelto().value}, ${$('#chili').value} kg, ${cottura()}. È un esempio: non è stato prenotato niente.`; });

// Prenotazione di prova: non spedisce niente.
const modulo = $('#modulo');
modulo.addEventListener('submit', (e) => {
  e.preventDefault();
  const nome = modulo.nome.value.trim();
  $('#risposta').textContent = nome ? `${nome}, tavolo per ${modulo.persone.value} alle ${modulo.ora.value}. È un esempio: non è stato prenotato niente.` : 'Scrivi un nome per il tavolo.';
});
