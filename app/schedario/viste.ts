export const schermate = {
  problemi: {
    it: [
      'Problemi',
      'Nel riepilogo ogni problema ha un codice e una data. Il primo, il diabete di tipo 2, risale al 2018.',
    ],
    en: [
      'Problems',
      'Each condition has a code and a date. The earliest entry is type 2 diabetes, recorded in 2018.',
    ],
  },
  visita: {
    it: [
      'Visita',
      'Nel diario ritrovi la visita del 15 dicembre e il nome di chi l’ha registrata. Quel giorno la paziente pesava 70,2 kg.',
    ],
    en: [
      'Visit',
      'The diary shows the visit on 15 December and who recorded it. The patient weighed 70.2 kg that day.',
    ],
  },
  esami: {
    it: [
      'Esami',
      'Il 21 dicembre il potassio è fuori intervallo, a 5,6 mmol/L. Apri la riga e trovi anche il valore dell’8 dicembre, 4,7 mmol/L.',
    ],
    en: [
      'Lab results',
      'On 21 December, potassium is out of range at 5.6 mmol/L. The expanded row also shows the result from 8 December, 4.7 mmol/L.',
    ],
  },
  terapia: {
    it: [
      'Terapia sospesa',
      'Lo spironolattone risulta sospeso dal 23 dicembre. Sotto «Stesso giorno» trovi la telefonata e l’accesso.',
    ],
    en: [
      'Stopped medication',
      'The record shows that spironolactone was stopped on 23 December. “Stesso giorno” links to a phone call and a nursing visit on the same day.',
    ],
  },
  telefonata: {
    it: [
      'Telefonata',
      'Nella telefonata del 23 dicembre la dottoressa annota la sospensione dello spironolattone e il prossimo controllo.',
    ],
    en: [
      'Phone call',
      'In the phone note from 23 December the doctor records that spironolactone has been stopped and a follow-up test is due.',
    ],
  },
  accesso: {
    it: [
      'Accesso',
      'Il 23 dicembre l’infermiera annota il peso, 71,4 kg, e scrive di aver concordato il prossimo accesso. Nel diario la voce si chiama «Nota ADI».',
    ],
    en: [
      'Nursing visit',
      'On 23 December the nurse records a weight of 71.4 kg and writes that the next visit has been arranged. The diary entry is called “Nota ADI”.',
    ],
  },
} as const;
export type Vista = keyof typeof schermate;
export const viste = Object.keys(schermate) as Vista[];
