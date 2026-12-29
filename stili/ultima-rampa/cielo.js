// Il cielo di Roma: tramonto vero (equazione solare NOAA), altezza del sole, fase della luna.
export const ROMA = { lat: 41.9, lon: 12.5, fuso: 'Europe/Rome' };
const RAD = Math.PI / 180, GIORNO = 86400000, MESE_LUNARE = 29.530588853;
const LUNA_NUOVA = Date.UTC(2000, 0, 6, 18, 14);

// Declinazione (gradi) ed equazione del tempo (minuti) nell'istante dato
function sole(istante) {
  const t = (istante / GIORNO + 2440587.5 - 2451545) / 36525;
  const media = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const anomalia = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD;
  const ecc = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const centro = Math.sin(anomalia) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * anomalia) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomalia) * 0.000289;
  const nodo = (125.04 - 1934.136 * t) * RAD;
  const lambda = (media + centro - 0.00569 - 0.00478 * Math.sin(nodo)) * RAD;
  const obliqua = (23.439291 - 0.0130042 * t + 0.00256 * Math.cos(nodo)) * RAD;
  const y = Math.tan(obliqua / 2) ** 2, l = media * RAD;
  const equazione = 4 / RAD * (y * Math.sin(2 * l) - 2 * ecc * Math.sin(anomalia) + 4 * ecc * y * Math.sin(anomalia) * Math.cos(2 * l) - 0.5 * y * y * Math.sin(4 * l) - 1.25 * ecc * ecc * Math.sin(2 * anomalia));
  return { declinazione: Math.asin(Math.sin(obliqua) * Math.sin(lambda)), equazione };
}

// Minuti fra l'ora di Roma e quella universale, ora legale compresa
export function scarto(istante) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ROMA.fuso, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(istante).map((x) => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(istante / 60000) * 60000) / 60000);
}

// Il giorno è la mezzanotte UTC della data; il risultato è in minuti dalla mezzanotte di Roma
export function tramonto(giorno) {
  let minuti = 1020;
  for (let giro = 0; giro < 3; giro++) {
    const { declinazione: d, equazione } = sole(giorno + minuti * 60000), lat = ROMA.lat * RAD;
    const angolo = Math.acos(Math.cos(90.833 * RAD) / (Math.cos(lat) * Math.cos(d)) - Math.tan(lat) * Math.tan(d)) / RAD;
    minuti = 720 - 4 * (ROMA.lon - angolo) - equazione;
  }
  return minuti + scarto(giorno + minuti * 60000);
}

// Altezza del sole in gradi, all'ora di Roma data in minuti
export function altezza(giorno, minutiRoma) {
  const universale = minutiRoma - scarto(giorno + 17 * 3600000), { declinazione: d, equazione } = sole(giorno + universale * 60000);
  const angolo = ((universale + equazione + 4 * ROMA.lon) / 4 - 180) * RAD, lat = ROMA.lat * RAD;
  return Math.asin(Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(angolo)) / RAD;
}

// Fase da 0 (nuova) a 1, e parte illuminata
export function luna(istante) {
  const fase = (((istante - LUNA_NUOVA) / GIORNO / MESE_LUNARE) % 1 + 1) % 1;
  return { fase, luce: (1 - Math.cos(fase * 2 * Math.PI)) / 2 };
}

// La data di servizio: fino all'una di notte è ancora la sera prima
export function sera(istante = Date.now()) {
  const locale = istante + scarto(istante) * 60000, giorno = Math.floor((locale - 3600000) / GIORNO) * GIORNO;
  return { giorno, minuto: Math.floor((locale - giorno) / 60000) };
}
export const orario = (m) => { const t = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
