'use client';

import { useState } from 'react';
import type { Locale } from '../mediflow-copy';

const canali = [
  {
    anchor: 'percorso-entry',
    it: [
      'Nella scheda',
      'Apri la scheda del paziente, scrivi la visita e rileggila. Finché non confermi, la voce resta una bozza.',
      'Dalla bozza al diario',
    ],
    en: [
      'In the record',
      'Open the patient’s record, write your note and read it back. The entry stays a draft until you confirm it.',
      'From draft to diary',
    ],
  },
  {
    anchor: 'area-voice',
    it: [
      'A voce',
      'Su un Mac con Apple Silicon puoi dettare la visita. Il Mac trascrive il testo. Puoi correggerlo prima di registrarlo nel diario. La funzione è in prova.',
      'Come funziona il dettato',
    ],
    en: [
      'By voice',
      'On a Mac with Apple silicon, you can dictate a visit note. Your Mac transcribes it locally. You can edit the text before saving it. Dictation is in testing.',
      'How dictation works',
    ],
  },
  {
    anchor: 'percorso-document',
    it: [
      'Da un referto',
      'Confronti i dati proposti con il testo del referto. Puoi salvare la revisione e decidere più avanti che cosa aggiungere alla scheda.',
      'Dal referto alla scheda',
    ],
    en: [
      'From a report',
      'Check the suggested entries against the original report. You can save your review and decide later what to add to the record.',
      'From report to record',
    ],
  },
  {
    anchor: 'percorso-chat',
    it: [
      'Dalla chat',
      'Se colleghi una chat, puoi rivedere le sue proposte. Quello che scrivi direttamente in chat arriva al suo fornitore prima dei controlli di MediFlow.',
      'Quali dati può ricevere la chat',
    ],
    en: [
      'From a chat',
      'If you connect a chat service, you can review its suggestions. Anything you type directly into the chat goes to its provider before MediFlow can check it.',
      'What the chat service can see',
    ],
  },
];
export function Canali({ locale }: { locale: Locale }) {
  const [active, select] = useState(0);
  const canale = canali[active];
  const it = locale === 'it';
  return (
    <section className="spazio parte vie">
      <div>
        <h2 id="ingressi">{it ? 'Da dove cominci?' : 'Where do you start?'}</h2>
        <p className="secondario">
          {it
            ? 'Puoi lavorare senza intelligenza artificiale. Se la usi, decidi tu cosa entra in cartella.'
            : 'You can work without AI. If you use it, you decide what goes into the record.'}
        </p>
      </div>
      <div>
        <fieldset className="entrate" aria-labelledby="ingressi">
          {canali.map((c, i) => (
            <button
              type="button"
              key={c.anchor}
              aria-pressed={i === active}
              aria-controls="scelta"
              onClick={() => select(i)}
            >
              {c[locale][0]}
            </button>
          ))}
        </fieldset>
        <div id="scelta" aria-live="polite">
          <p>{canale[locale][1]}</p>
          <a href={(it ? '/mappa#' : '/en/map#') + canale.anchor}>
            {canale[locale][2]}
          </a>
        </div>
      </div>
    </section>
  );
}
