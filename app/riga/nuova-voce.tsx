'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import capture from '../../public/discesa/provenance.json';
import { repository, type Locale } from '../mediflow-copy';
import styles from './nuova-voce.module.css';

type Phase = 'vuota' | 'bozza' | 'rilettura' | 'registrata';

const copy = {
  it: {
    label: 'Nuova voce',
    placeholder: 'Scrivi un appunto',
    states: {
      vuota: '',
      bozza: 'Bozza non registrata',
      rilettura: 'Da confermare',
      registrata: 'Registrata qui',
    },
    insertSample: 'Inserisci un esempio',
    sampleText: 'Richiamo telefonico fissato per venerdì alle 10.',
    review: 'Rileggi',
    clear: 'Cancella bozza',
    confirm: 'Registra nella pagina',
    editAgain: 'Modifica il testo',
    writeAnother: 'Scrivi un’altra voce',
    noteIdle:
      'Usa dati inventati. Se ricarichi la pagina, questa voce si cancella.',
    noteRecorded: 'Questa voce resta qui finché non ricarichi la pagina.',
    whySummary: 'Perché rileggere un dettato?',
    whyBody:
      'In una prova con voce sintetica un farmaco pronunciato bene è stato trascritto come «Rampy».',
    whyLink: 'Leggi la prova di trascrizione',
  },
  en: {
    label: 'New entry',
    placeholder: 'Write a short note',
    states: {
      vuota: '',
      bozza: 'Unrecorded draft',
      rilettura: 'Ready to confirm',
      registrata: 'Recorded here',
    },
    insertSample: 'Insert a sample note',
    sampleText: 'Follow-up call set for Friday at 10.',
    review: 'Review',
    clear: 'Discard draft',
    confirm: 'Record on this page',
    editAgain: 'Edit text',
    writeAnother: 'Write another entry',
    noteIdle:
      'Use sample data only. If you reload the page, this entry is cleared.',
    noteRecorded: 'This entry stays here until you reload the page.',
    whySummary: 'Why read a dictation back?',
    whyBody:
      'In a synthetic-voice test a medicine pronounced clearly came back as “Rampy”.',
    whyLink: 'Read the transcription test',
  },
} as const;

const adrUrl =
  repository +
  '/blob/' +
  capture.sourceCommit +
  '/docs/adr/0218-trascrizione-del-dettato-sul-mac.md#misure';

export function NuovaVoce({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('vuota');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const anotherRef = useRef<HTMLButtonElement>(null);

  function onChange(next: string) {
    setText(next);
    setPhase(next.trim().length > 0 ? 'bozza' : 'vuota');
  }

  function insertSample() {
    if (text.trim().length > 0) return;
    flushSync(() => {
      setText(t.sampleText);
      setPhase('bozza');
    });
    const field = inputRef.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    field.setSelectionRange(t.sampleText.length, t.sampleText.length);
  }

  function startReview() {
    if (text.trim().length === 0) return;
    flushSync(() => {
      setPhase('rilettura');
    });
    confirmRef.current?.focus({ preventScroll: true });
  }

  function backToEdit() {
    flushSync(() => {
      setPhase('bozza');
    });
    const field = inputRef.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
  }

  function confirmRecord() {
    if (text.trim().length === 0) return;
    flushSync(() => {
      setPhase('registrata');
    });
    anotherRef.current?.focus({ preventScroll: true });
  }

  function resetEntry() {
    flushSync(() => {
      setText('');
      setPhase('vuota');
    });
    inputRef.current?.focus({ preventScroll: true });
  }

  const locked = phase === 'rilettura' || phase === 'registrata';
  const mirrorText = text
    ? text.endsWith('\n')
      ? `${text} `
      : text
    : t.placeholder;

  return (
    <div id="voce" className={styles.nuova} data-phase={phase}>
      <div className={styles.capo}>
        <label htmlFor="nuova-voce-testo">{t.label}</label>
        <output
          htmlFor="nuova-voce-testo"
          className={styles.stato}
          data-ink={phase}
        >
          {phase !== 'vuota' && (
            <>
              <span className={styles.punto} aria-hidden="true" />
              {t.states[phase]}
            </>
          )}
        </output>
      </div>

      <div className={styles.foglio}>
        <div className={styles.misura} aria-hidden="true">
          {mirrorText}
        </div>
        <textarea
          ref={inputRef}
          id="nuova-voce-testo"
          className={styles.campo}
          data-ink={phase}
          rows={1}
          maxLength={320}
          placeholder={t.placeholder}
          value={text}
          readOnly={locked}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              if (phase === 'bozza') startReview();
            }
          }}
        />
      </div>

      <div className={styles.sotto}>
        <div className={styles.azioni}>
          {phase === 'vuota' && (
            <button
              type="button"
              className={styles.secondario}
              onClick={insertSample}
            >
              {t.insertSample}
            </button>
          )}
          {phase === 'bozza' && (
            <>
              <button
                type="button"
                className={styles.premi}
                onClick={startReview}
              >
                {t.review}
              </button>
              <button
                type="button"
                className={styles.secondario}
                onClick={resetEntry}
              >
                {t.clear}
              </button>
            </>
          )}
          {phase === 'rilettura' && (
            <>
              <button
                ref={confirmRef}
                type="button"
                className={styles.premi}
                onClick={confirmRecord}
              >
                {t.confirm}
              </button>
              <button
                type="button"
                className={styles.secondario}
                onClick={backToEdit}
              >
                {t.editAgain}
              </button>
            </>
          )}
          {phase === 'registrata' && (
            <button
              ref={anotherRef}
              type="button"
              className={styles.secondario}
              onClick={resetEntry}
            >
              {t.writeAnother}
            </button>
          )}
        </div>

        <p className={styles.nota}>
          {phase === 'registrata' ? t.noteRecorded : t.noteIdle}
        </p>
      </div>

      <details className={styles.domanda}>
        <summary>{t.whySummary}</summary>
        <p>
          {t.whyBody}{' '}
          <a href={adrUrl}>
            {t.whyLink} <span aria-hidden="true">↗</span>
          </a>
        </p>
      </details>
    </div>
  );
}
