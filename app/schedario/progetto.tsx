import { repository, type Locale } from '../mediflow-copy';
import { SiteShell } from '../site-shell';
import { release } from '../release-state';
import { Canali } from './canali';

export default function Progetto({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const fonte = repository + '/blob/' + release.revision + '/';
  const mappa = it ? '/mappa' : '/en/map';
  return (
    <SiteShell locale={locale} page="project">
      <article className="spazio storia">
        <h1>
          {it ? 'Perché una cartella clinica?' : 'Why build a medical record?'}
        </h1>
        <blockquote cite={fonte + 'README.md'}>
          <p>
            {it
              ? '«Penso soprattutto ai pazienti che il sistema non vede (senza documenti, senza medico di famiglia) e che tornano, con una storia che deve restare.»'
              : '“I think especially of the patients the system misses (people without papers or a family doctor) who come back, with a history we need to keep.”'}
          </p>
          <cite>
            <a href={fonte + 'README.md'}>
              {it
                ? 'Dalla presentazione del progetto'
                : 'From the project introduction, translated from Italian'}
            </a>
          </cite>
        </blockquote>
        <section className="parte origine">
          <h2>
            {it ? 'Quando la persona torna' : 'When a patient comes back'}
          </h2>
          <div>
            <p>
              {it
                ? 'La visita può essere in studio o a domicilio. Nella scheda, accanto al diario, trovi le terapie in corso, le misure e i documenti. Dall’ultima visita puoi aver ricevuto un referto o una telefonata.'
                : 'You might see someone in the clinic or at home. The record brings current medicines, measurements and documents together with the diary. A report or a phone call may have come in since the last visit.'}
            </p>
            <a href={it ? '/scheda#visita' : '/en/record#visita'}>
              {it ? 'Apri la scheda' : 'Open the record'}
            </a>
          </div>
        </section>
        <section className="parte origine">
          <h2>{it ? 'Dove resta l’archivio' : 'Where the records stay'}</h2>
          <div>
            <p>
              {it
                ? 'Apri MediFlow nel browser sul computer che conserva l’archivio. Se attivi una chat esterna, ciò che scrivi direttamente in chat arriva al suo fornitore. La cartella funziona anche senza intelligenza artificiale.'
                : 'You open MediFlow in a browser on the computer that holds your records. If you connect a chat service, anything you type directly into chat goes to its provider. You can also use the record without AI.'}
            </p>
            <a href={mappa + '#percorso-backup'}>
              {it
                ? 'Come si controlla una copia di sicurezza'
                : 'How to check a backup'}
            </a>
          </div>
        </section>
        <section className="parte origine">
          <h2>{it ? 'Che cosa puoi verificare' : 'What you can check'}</h2>
          <div>
            <p>
              {it
                ? `MediFlow è gratuito e a codice aperto. La versione pubblicata è la ${release.published}. Le schermate del 30 e 31 dicembre 2026 mostrano la versione in sviluppo con dati inventati.`
                : `MediFlow is free and open source. The published release is ${release.published}. The screenshots from 30 and 31 December 2026 show a development version with fictional records.`}
            </p>
            <p>
              {it
                ? `La versione ${release.published} non è autorizzata per l’uso clinico.`
                : `Version ${release.published} is not authorised for clinical use.`}
            </p>
            <div className="riferimenti">
              <a href={release.publishedUrl}>
                {it
                  ? 'Note della versione ' + release.published
                  : 'Release notes for ' + release.published}
              </a>
              <a href={fonte + 'docs/known-limitations.md'}>
                {it ? 'Limiti noti' : 'Known limitations'}
              </a>
              <a href={mappa}>{it ? 'Mappa del codice' : 'Code map'}</a>
            </div>
          </div>
        </section>
      </article>
      <Canali locale={locale} />
    </SiteShell>
  );
}
