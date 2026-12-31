'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ZoomIn, Minimize2, X } from 'lucide-react';
import type { Locale } from '../mediflow-copy';
import { testi } from './testi';

type Shot = { file: string; alt: string; width: number; height: number };

function Cattura({ file, alt, width, height }: Shot) {
  return (
    <>
      {(['light', 'dark'] as const).map((theme) => (
        <Image
          unoptimized
          key={theme}
          className={theme === 'light' ? 'tema-chiaro' : 'tema-scuro'}
          src={'/discesa/' + file + '-' + theme + '.webp'}
          width={width}
          height={height}
          loading="lazy"
          alt={alt}
        />
      ))}
    </>
  );
}

function Fotografia({
  locale,
  shots,
  index = 0,
}: {
  locale: Locale;
  shots: Shot[];
  index?: number;
}) {
  const t = testi[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [fit, setFit] = useState(false);
  const imageArea = useRef<HTMLElement>(null);
  const active = shots[index];
  function focusDetail() {
    requestAnimationFrame(() => {
      const view = imageArea.current;
      if (!view || !dialog.current?.open) return;
      const isChart = active.file === 'scheda';
      const centerX = isChart
        ? 0.59
        : active.file.startsWith('duo-aperto')
          ? 0.62
          : 0.5;
      const centerY = isChart ? 0.67 : 0.45;
      view.scrollLeft = view.scrollWidth * centerX - view.clientWidth / 2;
      view.scrollTop = view.scrollHeight * centerY - view.clientHeight / 2;
    });
  }
  function openDialog() {
    setFit(false);
    setZoomed(true);
    dialog.current?.showModal();
    focusDetail();
  }
  return (
    <>
      <button
        className="fotografia"
        type="button"
        aria-haspopup="dialog"
        onClick={openDialog}
      >
        {shots.map((shot, i) => (
          <span className="posa" key={shot.file} hidden={i !== index}>
            <Cattura {...shot} />
          </span>
        ))}
        <span className="lente">
          <ZoomIn aria-hidden size={18} />
          {t.zoom}
        </span>
      </button>
      <dialog
        className="ingrandita"
        ref={dialog}
        aria-label={active.alt}
        onClose={() => setZoomed(false)}
        closedby="any"
      >
        <div className="comandi-foto">
          <button
            type="button"
            onClick={() => {
              setFit(!fit);
              if (fit) focusDetail();
            }}
          >
            {fit ? (
              <ZoomIn size={17} aria-hidden />
            ) : (
              <Minimize2 size={17} aria-hidden />
            )}
            {fit ? t.zoom : t.fit}
          </button>
          <button type="button" onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden />
            {t.close}
          </button>
        </div>
        {zoomed && (
          <section
            className="originale"
            ref={imageArea}
            data-fit={fit}
            aria-label={active.alt}
          >
            <Cattura {...active} />
          </section>
        )}
      </dialog>
    </>
  );
}

export function Scheda({ locale }: { locale: Locale }) {
  return (
    <div className="scheda-vera">
      <div className="ampia">
        <Fotografia
          locale={locale}
          shots={[
            {
              file: 'scheda',
              alt: testi[locale].chartAlt,
              width: 2000,
              height: 1250,
            },
          ]}
        />
      </div>
      <div className="stretta">
        <Fotografia
          locale={locale}
          shots={[
            {
              file: 'scheda-mobile',
              alt: testi[locale].mobileAlt,
              width: 780,
              height: 1688,
            },
          ]}
        />
      </div>
    </div>
  );
}

export function Duo({ locale }: { locale: Locale }) {
  const t = testi[locale];
  const [open, setOpen] = useState(true);
  const [therapies, setTherapies] = useState(false);
  const shots = [
    { file: 'duo-chiuso-scheda', alt: t.outerScreen, width: 699, height: 1017 },
    {
      file: 'duo-aperto-scheda',
      alt: t.innerScreen,
      width: 1426,
      height: 1003,
    },
    {
      file: 'duo-chiuso-terapie',
      alt: t.outerTherapies,
      width: 699,
      height: 1017,
    },
    {
      file: 'duo-aperto-terapie',
      alt: t.innerTherapies,
      width: 1426,
      height: 1003,
    },
  ];
  return (
    <div
      className="duo"
      data-stato={open ? 'aperto' : 'chiuso'}
      data-sezione={therapies ? 'terapie' : 'scheda'}
    >
      <div className="regia">
        <h2 id="domicilio">{t.phoneTitle}</h2>
        <p>{t.phoneText}</p>
        <fieldset aria-label={t.section}>
          <button
            type="button"
            aria-pressed={!therapies}
            onClick={() => setTherapies(false)}
          >
            {t.overview}
          </button>
          <button
            type="button"
            aria-pressed={therapies}
            onClick={() => setTherapies(true)}
          >
            {t.therapies}
          </button>
        </fieldset>
        <fieldset aria-label={t.display}>
          <button
            type="button"
            aria-pressed={open}
            onClick={() => setOpen(true)}
          >
            {t.open}
          </button>
          <button
            type="button"
            aria-pressed={!open}
            onClick={() => setOpen(false)}
          >
            {t.closed}
          </button>
        </fieldset>
      </div>
      <figure>
        <div className="telefono">
          <Fotografia
            locale={locale}
            shots={shots}
            index={Number(therapies) * 2 + Number(open)}
          />
        </div>
        <figcaption>{t.duoCaption}</figcaption>
      </figure>
    </div>
  );
}
