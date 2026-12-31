import { dataCampione, paziente } from './schedario/caso.mjs';
import type { Locale } from './mediflow-copy';

export const steps = ['write', 'review', 'registered'] as const;
export type Step = (typeof steps)[number];
export type Stage = 'record' | Step;

function captureDate(days: number) {
  const date = new Date(dataCampione);
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

export function diaryDay(locale: Locale, days = 7) {
  return captureDate(days).toLocaleDateString(
    locale === 'it' ? 'it-IT' : 'en-GB',
    { day: 'numeric', month: 'long', timeZone: 'UTC' },
  );
}

export function diaryDate(locale: Locale) {
  const date = captureDate(7).toLocaleDateString(
    locale === 'it' ? 'it-IT' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' },
  );
  return date.charAt(0).toUpperCase() + date.slice(1).replace(',', '');
}

function daysBeforeCapture(days: number) {
  return captureDate(days).toLocaleDateString('it-IT', {
    timeZone: 'UTC',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const simulationCase = {
  patient: {
    name: paziente.cognome + ' ' + paziente.nome,
    birthDate: '12/06/1947',
    demoId: 87,
    exemptions: '013, 021',
    allergy: 'penicillina',
  },
  lastVisit: { date: daysBeforeCapture(15), author: 'Dott. Sintetico' },
  user: { name: 'Dott. Sintetico', ambulatory: 'Ambulatorio di prova' },
  problems: [
    { name: 'Scompenso cardiaco', code: 'I50.9', since: '03/09/2019' },
    { name: 'Fibrillazione atriale', code: 'I48.91', since: '14/02/2020' },
    { name: 'Diabete mellito tipo 2', code: 'E11.9', since: '28/03/2018' },
    { name: 'Malattia renale cronica', code: 'N18.3', since: '09/11/2023' },
  ],
  therapies: [
    {
      name: 'Furosemide 25 mg cpr',
      dose: '1 cp ore 8 · ½ cp ore 14',
      updated: true,
    },
    { name: 'Apixaban 5 mg cpr', dose: '1 cp ogni 12 ore', updated: false },
    { name: 'Bisoprololo 2,5 mg cpr', dose: '1 cp al mattino', updated: false },
    {
      name: 'Metformina 500 mg cpr',
      dose: '1 cp a pranzo e cena',
      updated: false,
    },
  ],
  suspended: {
    name: 'Spironolattone 25 mg cpr',
    dose: '1 cp al mattino',
    indication: 'Potassio 5,6 mmol/L',
  },
  potassium: {
    label: 'Potassio (K)',
    value: '5,6 mmol/L',
    date: daysBeforeCapture(9),
  },
  measures: [
    {
      code: '29463-7',
      label: 'Peso corporeo',
      value: '71,4 kg',
      date: daysBeforeCapture(7),
      high: false,
    },
    {
      code: '2823-3',
      label: 'Potassio (K)',
      value: '5,6 mmol/L',
      date: daysBeforeCapture(9),
      high: true,
    },
    {
      code: '2160-0',
      label: 'Creatinina',
      value: '1,32 mg/dL',
      date: daysBeforeCapture(9),
      high: false,
    },
  ],
  diary: [
    {
      day: daysBeforeCapture(7).slice(0, 5),
      time: '16:00',
      kind: 'phone',
      author: 'Dott.ssa Prova',
      it: 'Potassio 5,6. Sospeso spironolattone. Ricontrollo elettroliti tra 7 giorni.',
      en: 'Potassium 5.6. Spironolactone stopped. Electrolytes to be rechecked in 7 days.',
    },
    {
      day: daysBeforeCapture(7).slice(0, 5),
      time: '10:00',
      kind: 'access',
      author: 'Inf. Sintetica',
      it: 'Edemi declivi. Peso 71,4 kg. Concordato il prossimo accesso.',
      en: 'Dependent oedema. Weight 71.4 kg. Next visit agreed.',
    },
    {
      day: daysBeforeCapture(15).slice(0, 5),
      time: '09:00',
      kind: 'visit',
      author: 'Dott. Sintetico',
      it: 'Malattia renale cronica stadio 3a. Peso 70,2 kg.',
      en: 'Chronic kidney disease stage 3a. Weight 70.2 kg.',
    },
  ],
} as const;

export const simulationCopy = {
  it: {
    title: 'Una voce nel diario',
    description:
      'Prova a scrivere una voce nel diario di MediFlow. Il caso è inventato.',
    intro:
      'Il caso è inventato. Apri «Nuova voce», modifica la bozza e rileggila. Quando confermi, la ritrovi nel diario. Ricaricando la pagina cancelli la prova.',
    step: 'Passo',
    of: 'di',
    search: 'Cerca',
    areas: {
      today: 'Oggi',
      patients: 'Pazienti',
      inbox: 'Da decidere',
      settings: 'Impostazioni',
    },
    more: 'Altro',
    essential: 'Da sapere subito',
    example: 'Simulazione con dati inventati',
    write: 'Prova a scrivere',
    goToDiary: 'Vai al diario',
    breadcrumb: 'Pazienti',
    meta: ['79 anni', 'Nascita', 'Esenzioni'],
    allergy: 'Allergia',
    adi: 'ADI attiva',
    newEntry: 'Nuova voce',
    closeEntry: 'Chiudi la voce',
    tabs: [
      'Riepilogo',
      'Diario 3',
      'Terapie 4',
      'Documenti',
      'Parametri 6',
      'Controlli',
    ],
    lastVisit: 'Ultima visita',
    columns: {
      stable: 'Stabile',
      changed: 'Cambiato',
      context: 'Contesto',
    },
    problems: 'Problemi',
    problemsCount: '4',
    since: 'Registrata il',
    therapies: 'Terapie attive',
    therapiesCount: '4',
    updated: 'Aggiornata',
    suspended: 'Sospesa',
    outOfRange: 'Fuori intervallo',
    sinceLastVisit: "Dall'ultima visita",
    chips: [
      '2 terapie',
      '1 valore fuori intervallo',
      '1 telefonata · 1 accesso',
    ],
    days: [diaryDay('it'), diaryDay('it', 9)],
    today: 'oggi',
    detail: {
      current: 'Stato attuale',
      before: 'Prima',
      beforeValue: 'Non conservato.',
      note: 'Nota clinica',
      sameDay: 'Stesso giorno',
      sameDayLinks: ['Telefonata', 'Accesso'],
    },
    diaryTitle: 'Diario clinico',
    entries: (count: number) => `${count} voci`,
    kinds: { phone: 'Telefonata', access: 'Accesso', visit: 'Visita' },
    recordedBy: 'Registrata da',
    measures: 'Parametri',
    measuresCount: '3',
    checks: 'Controlli aperti',
    checksCount: '0 aperti',
    noChecks: 'Nessun controllo aperto.',
    documents: 'Documenti recenti',
    noDocuments: 'Nessun documento registrato.',
    composerTitle: 'Nuova voce clinica',
    stepLabels: { write: 'Scrivi', review: 'Rivedi', registered: 'Registrata' },
    typeLabel: 'Tipo',
    typeValue: 'Visita',
    placeLabel: 'Luogo',
    placeValue: 'Ambulatorio',
    draftLabel: 'Resoconto clinico',
    draftState: 'Bozza non registrata',
    draftNote: 'Usa solo dati inventati.',
    initialDraft:
      'Rivista la documentazione portata alla visita. Concordare il prossimo controllo e completare la riconciliazione delle terapie.',
    review: 'Rivedi',
    emptyDraft: 'La bozza è vuota.',
    confirmation:
      'Controlla il testo. Puoi ancora tornare indietro e correggerlo.',
    register: 'Conferma e registra',
    registeredStatus: 'Voce registrata nel diario di prova',
    registeredNote:
      'La trovi in cima al diario, con il nome di chi l’ha scritta.',
    now: 'Ora',
    previous: 'Indietro',
    restart: 'Ricomincia',
    source: 'Come MediFlow registra una voce',
  },
  en: {
    title: 'A new diary entry',
    description: 'Try writing a diary entry in a sample MediFlow record.',
    intro:
      'The case is invented. Select “New entry”, edit the draft and read it back. Once you confirm, the entry appears in the diary. Reloading the page clears your changes.',
    step: 'Step',
    of: 'of',
    search: 'Search',
    areas: {
      today: 'Today',
      patients: 'Patients',
      inbox: 'Pending decisions',
      settings: 'Settings',
    },
    more: 'More',
    essential: 'At a glance',
    example: 'Simulated record with sample data',
    write: 'Try writing an entry',
    goToDiary: 'Go to diary',
    breadcrumb: 'Patients',
    meta: ['79 years', 'Born', 'Exemptions'],
    allergy: 'Allergy',
    adi: 'Home care active',
    newEntry: 'New entry',
    closeEntry: 'Close the entry',
    tabs: [
      'Summary',
      'Diary 3',
      'Treatments 4',
      'Documents',
      'Measurements 6',
      'Check-ups',
    ],
    lastVisit: 'Last visit',
    columns: {
      stable: 'Stable',
      changed: 'Changed',
      context: 'Context',
    },
    problems: 'Problems',
    problemsCount: '4',
    since: 'Recorded on',
    therapies: 'Active treatments',
    therapiesCount: '4',
    updated: 'Updated',
    suspended: 'Suspended',
    outOfRange: 'Out of range',
    sinceLastVisit: 'Since the last visit',
    chips: [
      '2 treatments',
      '1 value out of range',
      '1 phone call · 1 home visit',
    ],
    days: [diaryDay('en'), diaryDay('en', 9)],
    today: 'today',
    detail: {
      current: 'Current status',
      before: 'Before',
      beforeValue: 'Not retained.',
      note: 'Clinical note',
      sameDay: 'Same day',
      sameDayLinks: ['Phone call', 'Home visit'],
    },
    diaryTitle: 'Clinical diary',
    entries: (count: number) => `${count} entries`,
    kinds: { phone: 'Phone call', access: 'Home visit', visit: 'Visit' },
    recordedBy: 'Recorded by',
    measures: 'Measurements',
    measuresCount: '3',
    checks: 'Open check-ups',
    checksCount: '0 open',
    noChecks: 'No open check-up.',
    documents: 'Recent documents',
    noDocuments: 'No document recorded.',
    composerTitle: 'New clinical entry',
    stepLabels: { write: 'Write', review: 'Review', registered: 'Recorded' },
    typeLabel: 'Type',
    typeValue: 'Visit',
    placeLabel: 'Place',
    placeValue: 'Practice',
    draftLabel: 'Clinical report',
    draftState: 'Draft not recorded',
    draftNote: 'Use sample data only.',
    initialDraft:
      'Reviewed the documents brought to the appointment. Agree on the next follow-up and complete medication reconciliation.',
    review: 'Review',
    emptyDraft: 'The draft is empty.',
    confirmation: 'Check the draft. You can still go back and edit it.',
    register: 'Confirm and record',
    registeredStatus: 'Entry added to the sample diary',
    registeredNote:
      'The new entry appears at the top of the diary with the author’s name.',
    now: 'Now',
    previous: 'Previous',
    restart: 'Restart',
    source: 'How MediFlow saves an entry',
  },
} satisfies Record<
  Locale,
  { stepLabels: Record<Step, string> } & Record<string, unknown>
>;
