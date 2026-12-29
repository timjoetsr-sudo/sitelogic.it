// Tutto ciò che cambia senza toccare la pagina: contatti, pubblico, parte sul software.
// Un valore che contiene «DA-INSERIRE» è un segnaposto: il sito lo riconosce, lo dichiara
// e non finge un invio. Sostituiscilo con il dato vero quando c'è.
export const CONFIG = Object.freeze({
  studio: Object.freeze({
    nome: 'SiteLogic',
    email: 'DA-INSERIRE@sitelogic.invalid',     // es. 'ciao@sitelogic.it'
    whatsapp: 'DA-INSERIRE',                     // solo cifre con prefisso, es. '393331234567'
    telefono: 'DA-INSERIRE',                     // come va mostrato, es. '333 123 4567'
    partitaIva: 'DA-INSERIRE',
    sede: 'DA-INSERIRE',                         // città dello studio
    chi: 'DA-INSERIRE',                          // nome e cognome di chi risponde
    zona: 'DA-INSERIRE',                         // dove venite di persona, es. 'in Toscana e Liguria'
    tempi: 'DA-INSERIRE',                        // es. 'in quattro settimane'
  }),
  // Risposta a «Quanto costa?». Finché è un segnaposto resta la risposta senza cifre scritta nella pagina.
  prezzo: 'DA-INSERIRE',                         // es. 'Da 1.500 a 4.000 euro, più 20 euro al mese per dominio e assistenza.'
  // A chi parla la pagina: la frase sotto il titolo.
  pubblico: 'SiteLogic fa siti per ristoranti, pizzerie, bar, enoteche e stabilimenti.',
  // La parte breve sul software su misura per le aziende: metti mostra: false per toglierla.
  software: Object.freeze({
    mostra: true,
    titolo: 'Non hai un locale?',
    testo: 'Per le aziende facciamo anche software su misura: gestionali, prenotazioni, strumenti interni. Stesso metodo: prima capiamo il problema, poi lo togliamo.',
  }),
});

/** @param {string} valore @returns {boolean} vero se il dato è ancora un segnaposto */
export const manca = (valore) => !valore || String(valore).includes('DA-INSERIRE');
