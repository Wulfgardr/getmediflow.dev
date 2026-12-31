'use client';

import { scorrimento } from './scorrimento';
import Image from 'next/image';
import { useRef, useState, useSyncExternalStore } from 'react';
import { Maximize2, X } from 'lucide-react';
import { repository, type Locale } from '../mediflow-copy';
import { SiteShell } from '../site-shell';
import { schermate, viste, type Vista } from './viste';
import catture from '../../public/scheda/provenance.json';

const iniziale = (): Vista => 'visita';
function leggi(): Vista {
  const id = location.hash.slice(1);
  return viste.find((k) => k === id) ?? iniziale();
}
function segui(cambia: () => void) {
  window.addEventListener('hashchange', cambia);
  return () => window.removeEventListener('hashchange', cambia);
}
export default function SchedaReale({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const vista = useSyncExternalStore(segui, leggi, iniziale);
  const [scala, imposta] = useState('auto');
  const [grande, ingrandisci] = useState(false);
  const finestra = useRef<HTMLDialogElement>(null);
  const [nome, didascalia] = schermate[vista][locale];
  const chiudi = it ? 'Chiudi' : 'Close';
  const titolo = it ? 'Dall’ultima visita' : 'Since the last visit';
  const etichetta = it
    ? 'Schermate dell’app web in sviluppo, con dati inventati.'
    : 'Screenshots of the web app in development. The records are fictional. The interface is in Italian.';
  const piccola = '/scheda/' + vista + '-390.png';
  function foto() {
    return (
      <picture className="cattura" data-formato={scala}>
        {scala === 'auto' && (
          <source
            media="(max-width: 680px)"
            srcSet={piccola}
            width={780}
            height={1688}
          />
        )}
        <Image
          unoptimized
          src={scala === 'mobile' ? piccola : '/scheda/' + vista + '.png'}
          alt={didascalia}
          width={scala === 'mobile' ? 780 : 2880}
          height={scala === 'mobile' ? 1688 : 1800}
          loading="eager"
        />
      </picture>
    );
  }
  return (
    <SiteShell locale={locale} page="record">
      <section className="spazio cartella" aria-labelledby="titolo">
        <header className="introduci">
          <div>
            <h1 id="titolo">{titolo}</h1>
            <p>{etichetta}</p>
          </div>
          <a href={it ? '/prototipo' : '/en/simulation'}>
            {it ? 'Prova a scrivere una voce' : 'Try writing an entry'}
          </a>
        </header>
        <div className="scelta-vista">
          <nav
            className="sottoviste"
            aria-label={it ? 'Parte della scheda' : 'Record section'}
          >
            {viste.map((id) => (
              <a
                key={id}
                id={id}
                href={'#' + id}
                aria-current={id === vista ? 'location' : undefined}
              >
                {schermate[id][locale][0]}
              </a>
            ))}
          </nav>
          <select
            value={scala}
            onChange={(e) => imposta(e.target.value)}
            aria-label={it ? 'Formato della schermata' : 'Screenshot size'}
          >
            <option value="auto">
              {it ? 'Adatta allo schermo' : 'Fit to screen'}
            </option>
            <option value="intera">
              {it ? 'Scheda intera' : 'Desktop view'}
            </option>
            <option value="mobile">
              {it ? 'Web a 390 px' : 'Web at 390 px'}
            </option>
          </select>
        </div>
        <figure>
          <div className="soprafoto">
            <p aria-live="polite" aria-atomic="true">
              {didascalia}
            </p>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                ingrandisci(false);
                finestra.current?.showModal();
              }}
            >
              <Maximize2 size={17} aria-hidden />
              {it ? 'Ingrandisci' : 'Enlarge'}
            </button>
          </div>
          {foto()}
          <figcaption>
            {it ? 'MediFlow in sviluppo' : 'MediFlow in development'} ·{' '}
            <a href={repository + '/tree/' + catture.sourceCommit}>
              <code>{catture.sourceCommit.slice(0, 9)}</code>
            </a>{' '}
            ·{' '}
            <a href={it ? '/mappa#percorso-entry' : '/en/map#percorso-entry'}>
              {it ? 'Come si registra una voce' : 'How an entry is saved'}
            </a>
          </figcaption>
        </figure>
        <dialog ref={finestra} aria-labelledby="vista-intera">
          <div className="barra-foto">
            <h2 id="vista-intera">{nome}</h2>
            <button type="button" onClick={() => ingrandisci(!grande)}>
              {grande
                ? it
                  ? 'Adatta'
                  : 'Fit'
                : it
                  ? 'Dimensioni reali'
                  : 'Actual size'}
            </button>
            <button
              type="button"
              aria-label={chiudi}
              title={chiudi}
              onClick={() => finestra.current?.close()}
            >
              <X size={22} aria-hidden />
            </button>
          </div>
          <section
            className="ingrandimento"
            data-grande={grande}
            ref={scorrimento}
            aria-label={nome}
          >
            {foto()}
          </section>
        </dialog>
      </section>
    </SiteShell>
  );
}
