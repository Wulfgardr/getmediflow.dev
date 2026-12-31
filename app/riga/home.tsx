import { repository, type Locale } from '../mediflow-copy';
import capture from '../../public/discesa/provenance.json';
import { release } from '../release-state';
import { SiteShell } from '../site-shell';
import { Apertura } from '../schedario/apertura';
import { Canali } from '../schedario/canali';
import { Scheda, Duo } from './interazioni';
import { NuovaVoce } from './nuova-voce';
import { testi } from './testi';

export default function Home({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const t = testi[locale];
  const simulazione = it ? '/prototipo' : '/en/simulation';
  return (
    <SiteShell locale={locale} page="home">
      <Apertura locale={locale} />
      <section className="spazio parte origine" id="progetto">
        <h2 id="persone">
          {it ? 'Quando la persona torna' : 'When a patient comes back'}
        </h2>
        <div>
          <p>
            {it
              ? 'In ambulatorio arriva anche chi non ha documenti o un medico di famiglia. Alla visita successiva serve sapere che cosa è successo nel frattempo.'
              : 'Some patients come to the clinic without ID or a family doctor. When they come back, you need to know what happened since you last saw them.'}
          </p>
          <p id="cassetto">
            {it
              ? 'MediFlow è nato dal lavoro di un medico. È gratuito e a codice aperto. L’archivio resta sul computer dello studio.'
              : 'A doctor built MediFlow for this work. It’s free and open source. The records stay on the computer at the practice.'}
          </p>
          <a href={it ? '/progetto' : '/en/project'}>
            {it ? 'Perché è nato MediFlow' : 'Why MediFlow was built'}
          </a>
        </div>
      </section>
      <Canali locale={locale} />
      <section className="scrivania" id="diario">
        <div className="spazio">
          <div className="titolo-prova">
            <h2>
              {it
                ? 'Scrivi una voce nel diario di prova.'
                : 'Write a note in the sample diary.'}
            </h2>
            <a href={simulazione}>
              {it ? 'Prova la cartella' : 'Try the sample record'}
            </a>
          </div>
          <NuovaVoce locale={locale} />
        </div>
      </section>
      <section className="spazio parte originali" id="scheda">
        <div id="ambulatorio">
          <h2>
            {it
              ? 'Nella scheda del 23 dicembre'
              : 'In the record for 23 December'}
          </h2>
          <p>
            {it
              ? 'Il 23 sono state registrate due voci. Una telefonata alle 16:00 e un accesso alle 10:00. Nella scheda puoi leggere entrambe accanto alla terapia sospesa.'
              : 'There are two entries for the 23rd. A phone call was recorded at 16:00 and a nursing visit at 10:00. You can open both notes from the medication that was stopped.'}
          </p>
          <a href={it ? '/scheda#telefonata' : '/en/record#telefonata'}>
            {it ? 'Apri la telefonata' : 'Open the phone note'}
          </a>
        </div>
        <figure className="riga-sito casa-sito presentazione">
          <Scheda locale={locale} />
          <figcaption>
            {it
              ? 'Schermata web con dati inventati.'
              : 'Web app with fictional records. Screenshots are in Italian.'}{' '}
            <a href={repository + '/tree/' + capture.sourceCommit}>
              {t.source} <code>{capture.sourceCommit.slice(0, 9)}</code>
            </a>
          </figcaption>
        </figure>
      </section>
      <section
        className="spazio parte riga-sito casa-sito presentazione"
        id="telefono"
      >
        <Duo locale={locale} />
      </section>
      <section className="spazio parte chiusura" id="prova">
        <h2 id="computer">{t.install}</h2>
        <div>
          <p>
            <a
              href={
                repository +
                '/blob/v' +
                release.published +
                '/README.md#provalo'
              }
            >
              {t.installLink}
            </a>{' '}
            {t.or} <a href={repository}>{t.code}</a>.
          </p>
          <p>
            {t.limit.replace('{version}', release.published)}{' '}
            <a href={it ? '/novita' : '/en/changes'}>{t.limits}</a>.
          </p>
          <a id="codice" href={it ? '/come-fatto' : '/en/how-its-made'}>
            {it ? 'Come è fatto MediFlow' : 'How MediFlow is built'}
          </a>
        </div>
      </section>
    </SiteShell>
  );
}
