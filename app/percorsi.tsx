'use client';

import { scorrimento } from './schedario/scorrimento';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { useCallback, useState, useSyncExternalStore } from 'react';
import type { AtlasData, Flow, Structure } from './atlas-types';
import type { Locale } from './mediflow-copy';

const argomenti = {
  entry: { it: 'Diario', en: 'Diary' },
  document: { it: 'Referto', en: 'Report' },
  visit: {
    it: 'Visita senza rete (in prova)',
    en: 'Offline visit (in testing)',
  },
  chat: { it: 'Chat', en: 'Chat' },
  backup: { it: 'Copia di sicurezza', en: 'Backup' },
};
const stati = {
  main: { it: 'Nel codice', en: 'In the code' },
  trial: { it: 'In prova', en: 'In testing' },
  off: { it: 'Da attivare', en: 'Optional' },
};
const leggi = () => location.hash;
const vuoto = () => '';
function segui(cambia: () => void) {
  window.addEventListener('hashchange', cambia);
  return () => window.removeEventListener('hashchange', cambia);
}
function Codice({
  source,
  title,
  locale,
}: {
  source: Flow['nodes'][number]['source'];
  title: string;
  locale: Locale;
}) {
  const it = locale === 'it';
  const [start, end] = source.lines;
  const righe = start + '–' + end;
  const file = source.path.split('/').at(-1);
  const chiave = source.proof.trim().split('\n')[0].trim();
  return (
    <details className="frammento">
      <summary>
        <span>
          {it ? 'Vedi il codice' : 'View code'}
          <span className="sr-only">{' · ' + title}</span>
        </span>
        <code>
          {file} {righe}
        </code>
      </summary>
      <div className="pezzo">
        <section
          className="listato"
          ref={scorrimento}
          aria-label={file + (it ? ', righe ' : ', lines ') + righe}
        >
          {source.fragment.map((line, i) => (
            <span
              className={
                line.includes(chiave) ? 'rigaCode trovata' : 'rigaCode'
              }
              key={start + i}
            >
              <span aria-hidden>{start + i}</span>
              <code>{line}</code>
            </span>
          ))}
        </section>
        <div className="linkfile">
          <code>{source.path}</code>
          <a href={source.url}>
            {it
              ? 'Apri le righe ' + righe + ' su GitHub'
              : 'Open lines ' + righe + ' on GitHub'}
          </a>
        </div>
      </div>
    </details>
  );
}
export function Percorsi({
  data,
  locale,
}: {
  data: AtlasData;
  locale: Locale;
}) {
  const it = locale === 'it';
  const hash = useSyncExternalStore(segui, leggi, vuoto);
  const attivo =
    data.flows.find((f) => hash === '#percorso-' + f.id) ?? data.flows[0];
  return (
    <div className="dipartimenti" data-atlas>
      <nav
        className="gesti"
        aria-label={it ? 'Percorso da seguire' : 'Choose a path'}
      >
        {data.flows.map((f) => (
          <a
            key={f.id}
            href={'#percorso-' + f.id}
            id={'percorso-' + f.id}
            aria-current={attivo === f ? 'location' : undefined}
            aria-controls="percorso"
          >
            {argomenti[f.id as keyof typeof argomenti][locale]}
            <ArrowRight size={18} className="freccia" aria-hidden />
          </a>
        ))}
      </nav>
      <div id="percorso">
        <p aria-live="polite" className="sr-only">
          {attivo.title[locale]} {attivo.note[locale]}
        </p>
        {data.flows.map((f) => (
          <section
            key={f.id}
            hidden={attivo !== f}
            aria-labelledby={'domanda-' + f.id}
          >
            <h2 id={'domanda-' + f.id}>{f.title[locale]}</h2>
            <p className="risposta">{f.note[locale]}</p>
            <ol className="passi">
              {f.nodes.map((n, i) => (
                <li key={n.source.url} data-step={f.id + ':' + i}>
                  <h3>{n.title[locale]}</h3>
                  <div className="testostep">
                    <p>{n.text[locale]}</p>
                    {n.stop && (
                      <p className="stop">
                        <TriangleAlert
                          size={15}
                          aria-hidden
                          className="avviso"
                        />
                        <span>{n.stop[locale]}</span>
                      </p>
                    )}
                    <Codice
                      source={n.source}
                      title={n.title[locale]}
                      locale={locale}
                    />
                  </div>
                </li>
              ))}
            </ol>
            <div className="cambiopagina">
              {f.id === 'entry' && (
                <a href={it ? '/scheda#visita' : '/en/record#visita'}>
                  {it ? 'Guarda la scheda' : 'View the record'}
                </a>
              )}
              {f.id === 'visit' && (
                <a href={it ? '/#telefono' : '/en#telefono'}>
                  {it ? 'Guarda iPhone Duo' : 'See iPhone Duo'}
                </a>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
function normalizza(s: string) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
function contiene(n: Structure, parole: string[], locale: Locale) {
  const testo = normalizza(
    [
      n.title[locale],
      n.summary[locale],
      n.what[locale],
      n.how[locale],
      ...n.steps.flatMap((s) => [s.title[locale], s.description[locale]]),
      ...n.conditions.map((c) => c.text[locale]),
      ...n.sources.map((s) => s.path),
      ...n.documents.map((s) => s.path),
      ...n.decisions.map((s) => s.path),
    ].join(' '),
  );
  return parole.every((p) => testo.includes(p));
}
export function Aree({ data, locale }: { data: AtlasData; locale: Locale }) {
  const it = locale === 'it';
  const [cerca, imposta] = useState('');
  const parole = normalizza(cerca).trim().split(/\s+/).filter(Boolean);
  const elenco = data.structures.filter((s) => contiene(s, parole, locale));
  const monta = useCallback((elemento: HTMLDivElement | null) => {
    if (!elemento) return;
    function apri() {
      const target = document.getElementById(location.hash.slice(1));
      if (
        !(target instanceof HTMLDetailsElement) ||
        !elemento?.contains(target)
      )
        return;
      if (target.hidden) imposta('');
      target.open = true;
      requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    }
    apri();
    window.addEventListener('hashchange', apri);
    return () => window.removeEventListener('hashchange', apri);
  }, []);
  return (
    <>
      <div className="doppia">
        <h2 id="argomenti">
          {it ? 'Il codice per argomento' : 'Browse the code by topic'}
        </h2>
        <label className="cerca">
          {it
            ? 'Cerca per argomento o nome del file'
            : 'Search topics or filenames'}
          <input
            type="search"
            value={cerca}
            onChange={(e) => imposta(e.target.value)}
            aria-controls="elenco-aree"
            placeholder={
              it ? 'Es. diario, voce, db.ts' : 'E.g. diary, voice, db.ts'
            }
          />
        </label>
      </div>
      <output id="totale">
        {elenco.length}{' '}
        {it
          ? elenco.length === 1
            ? 'argomento'
            : 'argomenti'
          : elenco.length === 1
            ? 'topic'
            : 'topics'}
      </output>
      {elenco.length === 0 && (
        <button type="button" className="tutti" onClick={() => imposta('')}>
          {it ? 'Mostra tutti gli argomenti' : 'Show all topics'}
        </button>
      )}
      <div ref={monta} id="elenco-aree">
        {data.structures.map((n) => (
          <details
            key={n.id}
            id={'area-' + n.id}
            data-structure={n.id}
            className="ambito"
            hidden={!elenco.includes(n)}
            name="argomento"
          >
            <summary id={n.id === 'documents' ? '_R_qdi_-panel' : undefined}>
              <h3>{n.title[locale]}</h3>
              <span>{n.summary[locale]}</span>
              <span>{stati[n.state as keyof typeof stati][locale]}</span>
            </summary>
            <div className="spiega">
              <div>
                <p>{n.what[locale]}</p>
                <p>{n.how[locale]}</p>
                <ol>
                  {n.steps.map((s) => (
                    <li key={s.title[locale]}>
                      <strong>{s.title[locale]}.</strong>{' '}
                      {s.description[locale]}{' '}
                      <a href={s.source.url}>{it ? 'Fonte' : 'Source'}</a>
                    </li>
                  ))}
                </ol>
                {n.conditions.map((c) => (
                  <p className="limite" key={c.quote}>
                    <strong>{it ? 'Limite. ' : 'Limit. '}</strong>
                    {c.text[locale]}{' '}
                    <a href={c.source.url}>{it ? 'Fonte' : 'Source'}</a>
                  </p>
                ))}
              </div>
              <div className="percorsi">
                <h4>
                  {it
                    ? 'Codice, documenti e decisioni'
                    : 'Code, documents and decisions'}
                </h4>
                {[...n.sources, ...n.documents, ...n.decisions].map((s) => (
                  <a key={s.path} href={s.url}>
                    <code>{s.path}</code>
                  </a>
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
