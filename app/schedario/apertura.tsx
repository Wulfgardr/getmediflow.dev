'use client';

import Image from 'next/image';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useRef, useState, type MouseEvent } from 'react';
import type { Locale } from '../mediflow-copy';
import { fogliDelDiario, partenza } from './fogli';
import { paziente } from './caso.mjs';
import tracce from './tracce.json';

type Modello = ReturnType<typeof import('./modello.js').montaSchedario>;

function punto(event: MouseEvent<HTMLImageElement>, indice: number) {
  const img = event.currentTarget;
  const rect = img.getBoundingClientRect();
  const m = (
    img.currentSrc.includes('/grande-') ? tracce.grande : tracce.piccolo
  ).fogli[indice];
  const x = Math.round(((event.clientX - rect.left) * m.nx) / rect.width);
  const y = ((event.clientY - rect.top) * m.ny) / rect.height;
  const col = m.xs[x] ?? [];
  let hit = -1;
  for (let i = 0; i < col.length && col[i] - 0.5 <= y; i += 2) hit = col[i + 1];
  return hit;
}

export function Apertura({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const [indice, imposta] = useState<number>(partenza);
  const [pronto, mostra] = useState(false);
  const modello = useRef<Modello | null>(null);
  const valore = useRef<number>(partenza);
  const fogli = fogliDelDiario(locale);
  const corrente = fogli[indice];
  const nome = (i: number) => {
    const f = fogli[i];
    const quando = f.data.includes('/')
      ? Number(f.data.slice(0, 2)) + (it ? ' dicembre' : ' December')
      : f.data;
    return quando + ' · ' + f.titolo;
  };
  const seleziona = useCallback((prossima: number) => {
    valore.current = prossima;
    imposta(prossima);
    modello.current?.apri(prossima);
  }, []);
  const monta = useCallback(
    (nodo: HTMLDivElement | null) => {
      if (!nodo) return;
      let attivo = true;
      void import('./modello.js')
        .then(({ montaSchedario }) => {
          if (attivo)
            modello.current = montaSchedario(
              nodo,
              locale,
              valore.current,
              seleziona,
              mostra,
            );
        })
        .catch(() => {
          if (attivo) mostra(false);
        });
      return () => {
        attivo = false;
        modello.current?.distruggi();
        modello.current = null;
      };
    },
    [locale, seleziona],
  );
  const scorri = (direzione: number) => {
    const prossimo = indice + direzione;
    const prima = direzione === 1;
    const etichetta = prima
      ? it
        ? 'Foglio precedente'
        : 'Earlier entry'
      : it
        ? 'Foglio successivo'
        : 'Later entry';
    const testo = etichetta + (fogli[prossimo] ? ', ' + nome(prossimo) : '');
    return (
      <button
        type="button"
        data-verso={direzione}
        aria-disabled={!fogli[prossimo]}
        aria-label={testo}
        title={testo}
        onClick={() => {
          if (fogli[prossimo]) seleziona(prossimo);
        }}
      >
        {prima ? (
          <ArrowLeft aria-hidden size={24} />
        ) : (
          <ArrowRight aria-hidden size={24} />
        )}
      </button>
    );
  };
  return (
    <section className="prima" aria-labelledby="titolo-storia" id="giornata">
      <div className="spazio scena-fogli" id="territorio">
        <div className="testoFogli">
          <div id="storia" aria-live="polite" aria-atomic="true">
            <h1 id="titolo-storia">{corrente.titoloEsteso}</h1>
            <p>{corrente.racconto}</p>
            <span className="sr-only">
              {paziente.nome} {paziente.cognome}. {corrente.stato}{' '}
              {corrente.destra}. {corrente.testo}
            </span>
          </div>
          <div className="decisione">
            <a
              className="azione"
              href={(it ? '/scheda#' : '/en/record#') + corrente.vista}
            >
              {it ? 'Apri la scheda' : 'Open the record'}{' '}
              <ArrowRight size={20} aria-hidden />
            </a>
            <p>{it ? 'Un caso inventato' : 'A fictional case'}</p>
          </div>
        </div>
        <div className="teatro" aria-hidden="true">
          <div ref={monta} className="modello" />
          {!pronto && (
            <picture>
              <source
                media="(max-width: 999px)"
                srcSet={`/schedario/${locale}/piccolo-${indice}.webp`}
              />
              <Image
                className="impronta"
                unoptimized
                loading="eager"
                fetchPriority="high"
                draggable={false}
                alt=""
                width={1360}
                height={1520}
                src={`/schedario/${locale}/grande-${indice}.webp`}
                onMouseMove={(e) => {
                  e.currentTarget.style.cursor =
                    punto(e, indice) >= 0 ? 'pointer' : 'default';
                }}
                onClick={(e) => {
                  const nuovo = punto(e, indice);
                  if (nuovo >= 0) seleziona(nuovo);
                }}
              />
            </picture>
          )}
        </div>
        <fieldset
          className="sfilata"
          aria-label={it ? 'Sfoglia la storia di esempio' : 'Browse this case'}
        >
          {scorri(1)}
          <div className="finestra">
            <select
              aria-label={it ? 'Scegli un foglio' : 'Choose an entry'}
              id="selettore"
              aria-controls="storia"
              value={indice}
              onChange={(e) => seleziona(Number(e.target.value))}
            >
              {fogli
                .map((f, i) => (
                  <option key={f.titolo} value={i}>
                    {nome(i)}
                  </option>
                ))
                .reverse()}
            </select>
            <span aria-hidden="true">{nome(indice)}</span>
          </div>
          {scorri(-1)}
        </fieldset>
      </div>
    </section>
  );
}
