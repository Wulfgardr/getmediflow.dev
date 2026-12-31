import type { Locale } from '../mediflow-copy';
import { simulationCase } from '../simulation-copy';

import type { Vista } from './viste';

export const partenza = 4;

export function fogliDelDiario(locale: Locale) {
  const it = locale === 'it';
  const [call, access, visit] = simulationCase.diary;
  const diagnosi = [
    ['N18.3', 'Chronic kidney disease'],
    ['I48.91', 'Atrial fibrillation'],
    ['I50.9', 'Heart failure'],
    ['E11.9', 'Type 2 diabetes'],
  ];
  return [
    {
      data: '31/12',
      titolo: it ? 'Oggi' : 'Today',
      destra: it ? 'da scrivere' : 'new entry',
      stato: it ? 'Nessuna bozza' : 'No draft',
      testo: '',
      titoloEsteso: it ? 'Oggi la paziente torna.' : 'She’s back today.',
      racconto: it
        ? 'Dall’ultima visita una terapia è stata sospesa e un’altra è cambiata. Il 23 ci sono due voci nel diario.'
        : 'Since her last visit, one medicine has been stopped and another treatment has changed. There are two entries for 23 December.',
      vista: 'terapia',
    },
    {
      data: call.day,
      titolo: it ? 'Telefonata' : 'Phone call',
      destra: call.time,
      stato: it ? 'Registrata da ' + call.author : 'Recorded by ' + call.author,
      testo: call[locale],
      titoloEsteso: it ? 'Poi una telefonata.' : 'Then a phone call.',
      racconto: it
        ? 'Nella nota registrata alle 16:00 la dottoressa riporta la sospensione dello spironolattone e il prossimo controllo.'
        : 'In the note saved at 16:00, the doctor records that spironolactone has been stopped and a follow-up test is due.',
      vista: 'telefonata',
    },
    {
      data: access.day,
      titolo: it ? 'Accesso' : 'Nursing visit',
      destra: access.time,
      stato: it
        ? 'Registrata da ' + access.author
        : 'Recorded by ' + access.author,
      testo: access[locale],
      titoloEsteso: it ? 'La nota dell’infermiera.' : 'The nurse’s note.',
      racconto: it
        ? 'Il 23 dicembre il peso è di 71,4 kg. Nella nota delle 10:00 l’infermiera scrive che ha concordato il prossimo accesso.'
        : 'On 23 December she weighs 71.4 kg. At 10:00 the nurse notes that the next visit has been arranged.',
      vista: 'accesso',
    },
    {
      data: simulationCase.measures[1].date.slice(0, 5),
      titolo: it ? 'Esami' : 'Lab results',
      destra: '',
      stato: it ? 'Misurati il 21/12/2026' : 'Measured on 21 December 2026',
      testo: it
        ? 'Potassio 5,6 mmol/L, fuori intervallo. Creatinina 1,32 mg/dL.'
        : 'Potassium 5.6 mmol/L, out of range. Creatinine 1.32 mg/dL.',
      titoloEsteso: it
        ? 'Il 21, due risultati.'
        : 'Two results on 21 December.',
      racconto: it
        ? 'Il potassio è fuori intervallo. Accanto al nuovo valore, nella scheda trovi anche quello precedente.'
        : 'The potassium level is out of range. The record shows the previous result alongside the new one.',
      vista: 'esami',
    },
    {
      data: visit.day,
      titolo: it ? 'Visita' : 'Visit',
      destra: visit.time,
      stato: it
        ? 'Registrata da ' + visit.author
        : 'Recorded by ' + visit.author,
      testo: visit[locale],
      titoloEsteso: it
        ? 'L’ultima visita era il 15 dicembre.'
        : 'Her last visit was on 15 December.',
      racconto: it
        ? 'Da allora sono arrivati gli esami. Il 23, una nota dell’infermiera e una telefonata.'
        : 'Since then, the lab results have come in. A nurse’s note and a phone call followed on the 23rd.',
      vista: 'visita',
    },
    ...diagnosi.map(([code, en], i) => {
      const problem = simulationCase.problems.find((p) => p.code === code)!;
      const data = problem.since.slice(-4);
      const titolo = it ? problem.name : en;
      const testo = it
        ? [
            'La malattia renale cronica compare anche nella visita del 15 dicembre. Nella scheda la ritrovi tra i problemi.',
            'La fibrillazione atriale è tra i problemi già noti alla visita del 15 dicembre.',
            'Lo scompenso cardiaco è tra i problemi già noti alla visita del 15 dicembre.',
            'Il diabete mellito di tipo 2 è il primo problema annotato in questa storia. È ancora nella scheda di dicembre.',
          ][i]
        : [
            'Chronic kidney disease is also mentioned in the note from 15 December. It is on the problem list.',
            'Atrial fibrillation was already on the problem list on 15 December.',
            'Heart failure was already on the problem list on 15 December.',
            'Type 2 diabetes is the earliest condition in this record. It is still on the list in December.',
          ][i];
      return {
        data,
        titolo,
        destra: problem.code,
        stato: (it ? 'Registrato il ' : 'Recorded on ') + problem.since,
        testo: titolo,
        titoloEsteso: it
          ? i === 3
            ? 'Il primo dato è del 2018.'
            : 'Una diagnosi del ' + data + '.'
          : i === 3
            ? 'The record starts in 2018.'
            : 'A diagnosis from ' + data + '.',
        racconto: testo,
        vista: 'problemi' as const,
      };
    }),
  ] satisfies {
    data: string;
    titolo: string;
    destra: string;
    stato: string;
    testo: string;
    titoloEsteso: string;
    racconto: string;
    vista: Vista;
  }[];
}
