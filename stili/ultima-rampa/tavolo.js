// La prenotazione di prova: il biglietto è un'insegna al neon che si accende con il tuo nome.
import { orario, tramonto } from './cielo.js';

const $ = (id) => document.getElementById(id);
const PERSONE = ['', 'da solo', 'in due', 'in tre', 'in quattro', 'in cinque', 'in sei'];
const SERE = 6;
const formato = (o) => new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', ...o });
const breve = formato({ weekday: 'short', day: 'numeric' }), lungo = formato({ weekday: 'long', day: 'numeric', month: 'long' });

function scelta(nome, valore, testo, sotto, segnata) {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'), b = document.createElement('b');
  Object.assign(i, { type: 'radio', name: nome, value: valore, checked: segnata });
  b.textContent = testo;
  s.append(b, ...(sotto ? [document.createTextNode(sotto)] : []));
  l.append(i, s);
  return l;
}

export function preparaTavolo({ stato, scegliOra, scegliGiorno, ascolta, GIORNO, PASSO }) {
  const modulo = $('modulo'), biglietto = $('biglietto'), errore = $('errore'), nome = $('nome');
  const leggi = (k) => modulo.elements[k].value;
  const quando = () => (stato.giorno === stato.oggi ? 'Stasera' : stato.giorno === stato.oggi + GIORNO ? 'Domani' : lungo.format(stato.giorno));

  $('giorni').append(...Array.from({ length: SERE }, (_, i) => {
    const g = stato.oggi + i * GIORNO;
    return scelta('sera', g, i === 0 ? 'Stasera' : i === 1 ? 'Domani' : breve.format(g), `giù alle ${orario(tramonto(g))}`, i === 0);
  }));
  $('quanti').append(...PERSONE.slice(1).map((p, i) => {
    const l = scelta('quanti', i + 1, String(i + 1), '', i === 1);
    l.firstChild.setAttribute('aria-label', p);
    return l;
  }));
  modulo.hidden = false;

  const spegni = () => { biglietto.dataset.stato = 'spento'; $('esito').textContent = ''; $('ricomincia').hidden = true; };
  function scrivi() {
    if (biglietto.dataset.stato === 'acceso') spegni();
    const d = Math.round(stato.ora - stato.cala);
    $('ora-scelta').textContent = $('t-ora').textContent = orario(stato.ora);
    $('luce-scelta').textContent = d < 0 ? `${-d} minuti prima del tramonto: lo vedi tutto.` : d < 45 ? 'Col cielo ancora rosso.' : 'Col buio, e la città accesa.';
    $('prima').disabled = stato.ora <= +$('ora').min;
    $('dopo').disabled = stato.ora >= +$('ora').max;
    $('t-nome').textContent = nome.value.trim() || 'Il tuo nome';
    $('t-dove').textContent = leggi('dove');
    $('t-giorno').textContent = `${quando()}, ${PERSONE[leggi('quanti')]}`;
    errore.textContent = '';
    nome.removeAttribute('aria-invalid');
  }
  const passata = () => stato.giorno === stato.oggi && stato.ora < stato.minuto;

  $('prima').addEventListener('click', () => scegliOra(stato.ora - PASSO));
  $('dopo').addEventListener('click', () => scegliOra(stato.ora + PASSO));
  modulo.addEventListener('input', scrivi);
  modulo.addEventListener('change', (e) => { if (e.target.name === 'sera') scegliGiorno(+e.target.value); });
  modulo.addEventListener('submit', (e) => {
    e.preventDefault();
    if (passata()) { errore.textContent = `Le ${orario(stato.ora)} di stasera sono già passate. Vai avanti con l’ora, o scegli un’altra sera.`; $('dopo').focus(); return; }
    if (!nome.value.trim()) { errore.textContent = 'Manca il nome: senza, non sappiamo cosa accendere.'; nome.setAttribute('aria-invalid', 'true'); nome.focus(); return; }
    biglietto.dataset.stato = 'acceso';
    $('esito').textContent = `${nome.value.trim()}, ${quando().toLowerCase()} alle ${orario(stato.ora)}, ${leggi('dove').toLowerCase()}, ${PERSONE[leggi('quanti')]}. È una prova: non è partito niente e nessun tavolo è occupato.`;
    $('ricomincia').hidden = false;
    const r = biglietto.getBoundingClientRect();
    if (r.top < 44 || r.bottom > innerHeight) biglietto.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('ricomincia').addEventListener('click', () => {
    modulo.reset();
    scegliGiorno(stato.oggi);
    spegni();
    scrivi();
    modulo.elements.sera[0].focus();
  });
  ascolta.add(scrivi);
}
