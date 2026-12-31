import {
  approvedDisclosure,
  approvedDisclosureEn,
} from './italian-site-copy.mjs';
/* eslint-disable next/no-html-link-for-pages -- Static export uses document navigation and downloadable JSON assets. */
import { Fragment } from 'react';
import { testi } from './riga/testi';
import { SiteShell } from './site-shell';
import UsageChart from './usage-chart';
import atlas from '../public/mappa/atlas.json';
import disclosure from '../public/development/disclosure.json';
import provenance from '../public/development/provenance.json';
import type { Locale } from './mediflow-copy';

const italianResponsibilityLabels = new Map([
  ['Leonardo', 'Io'],
  [
    'Leonardo, con agenti che propongono alternative',
    'Io, con agenti che propongono alternative',
  ],
  [
    'Leonardo le stabilisce, agenti e CI le eseguono',
    'Io stabilisco le prove. Gli agenti e la CI le eseguono.',
  ],
]);

const italianRows = disclosure.table.map(
  ([stage, responsibility, evidence]) => [
    stage,
    italianResponsibilityLabels.get(responsibility) ?? responsibility,
    evidence,
  ],
);

const mergeCopy = {
  it: 'Non delego decisioni in modo implicito. Quando autorizzo per una sessione di lavoro un agente coordinatore a eseguire il merge, fisso le condizioni per iscritto. I controlli obbligatori devono essere verdi. Nessun commento di review deve restare aperto. La verifica locale deve essere completata. Fuori da queste condizioni, eseguo io il merge.',
  en: 'I do not delegate decisions implicitly. When I authorise a coordinating agent to merge during a work session, I set the conditions in writing. Required checks must pass. No review comments may remain open. Local verification must be complete. Outside those conditions, I do the merge myself.',
};

const englishRows = [
  [
    'Intent: which problem to solve, and for whom',
    'I',
    'Issue, [PRODUCT.md](../PRODUCT.md)',
  ],
  [
    'Planning and architecture: boundaries, data, security, contracts',
    'I, with agents proposing alternatives',
    '[ADR](./adr/), [ARCHITECTURE.md](../ARCHITECTURE.md)',
  ],
  [
    'Writing code and tests',
    'Coding agents',
    'Commits with a Co-Authored-By line, PRs with model and tool',
  ],
  [
    'Evidence required to accept a change',
    'I set the evidence requirements. Agents and CI run the checks.',
    '“Evidence” and “Not verified” sections of each PR, CI workflow',
  ],
  ['Acceptance and merge', 'I', 'GitHub PR history'],
  [
    'Release and communication',
    'I',
    '[Release notes](../CHANGELOG.md), website',
  ],
];

function CanonicalCell({ value }: { value: string }) {
  const clean = value.replaceAll('**', '').replaceAll('`', '');
  return (
    <>
      {clean.split(/(\[[^\]]+\]\([^)]+\))/).map((part, index) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        const href = link
          ? new URL(
              link[2],
              `${provenance.repository}/${link[2].endsWith('/') ? 'tree' : 'blob'}/${provenance.revision}/docs/`,
            ).href.replace(/\/$/, '')
          : '';
        return (
          <Fragment key={index}>
            {link ? <a href={href}>{link[1]} ↗</a> : part}
          </Fragment>
        );
      })}
    </>
  );
}

export function SourceProvenance({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  return (
    <aside
      className="development-provenance"
      aria-label={it ? 'Provenienza' : 'Provenance'}
    >
      <span className="eyebrow">
        {it ? 'Revisione MediFlow' : 'MediFlow revision'}
      </span>
      <a href={`${provenance.repository}/tree/${provenance.revision}`}>
        <code>{provenance.revision}</code> ↗
      </a>
      <p>
        {it
          ? `La dichiarazione canonica, i dati dei token e la mappa derivano da questa revisione. ${
              provenance.release
                ? `È la release ${String(provenance.release)}.`
                : `È il ramo principale dopo la release ${provenance.previousRelease ?? ''}, non ancora una nuova release.`
            }`
          : `The canonical disclosure, token data and map derive from this revision. ${
              provenance.release
                ? `This is release ${String(provenance.release)}.`
                : `This is the main branch after release ${provenance.previousRelease ?? ''}, not yet a new release.`
            }`}
      </p>
      <a href="/development/provenance.json">
        {it ? 'Provenienza ed impronte dei file' : 'Provenance and file hashes'}{' '}
        ↗
      </a>
    </aside>
  );
}

export function AtlasAttribution({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  return (
    <p className="source-note atlas-attribution">
      {it
        ? `Prima stesura delle descrizioni (${atlas.descriptions.author}). ${
            atlas.descriptions.approval === 'approved'
              ? `Le ho approvate io il ${String(atlas.descriptions.approvedOn)}.`
              : 'La revisione attuale è in attesa di approvazione.'
          }`
        : `Original descriptions (${atlas.descriptions.author}). ${
            atlas.descriptions.approval === 'approved'
              ? `I approved them on ${String(atlas.descriptions.approvedOn)}.`
              : 'The revised text is awaiting approval.'
          }`}{' '}
      <a href="/mappa/atlas.json" download>
        {it ? 'Dati della mappa (JSON)' : 'Map data (JSON)'} ↗
      </a>
    </p>
  );
}

export function AtlasCredits({ locale }: { locale: Locale }) {
  return (
    <p>
      {locale === 'it'
        ? 'La prima versione della mappa riprendeva “Rivers of Empire” di '
        : 'The first version of the map drew on “Rivers of Empire” by '}
      <a href="https://x.com/fleetingbits/status/2088016749849682120">
        FleetingBits
      </a>
      {locale === 'it'
        ? ' ed il lavoro di Harshyt Goel su '
        : ' and Harshyt Goel’s '}
      <a href="https://github.com/inkboard/system-atlas/tree/f7005f275861f5aa2faa8e7416b3d73d52d07338">
        System Atlas
      </a>{' '}
      (MIT).{' '}
      <a href="/notices/system-atlas.txt">
        {locale === 'it' ? 'Licenza e copyright' : 'License and copyright'} ↗
      </a>
    </p>
  );
}

export default function DevelopmentPage({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const source = `${provenance.repository}/blob/${provenance.revision}/docs/development-usage.md`;
  return (
    <SiteShell locale={locale} page="development">
      <section className="development-intro" id="sviluppo">
        <h1>{testi[locale].titleComeFatto}</h1>
        <div data-development-declaration className="development-declaration">
          <p>{it ? approvedDisclosure : approvedDisclosureEn}</p>
          <p>{mergeCopy[locale]}</p>
        </div>
        <p className="source-note">
          <a href={source}>
            {it
              ? 'Dichiarazione nel progetto'
              : 'Development statement in the repository'}{' '}
            ↗
          </a>
        </p>
        <SourceProvenance locale={locale} />
      </section>
      <section className="development-responsibilities" id="responsabilita">
        <h2>{it ? 'Chi fa che cosa' : 'Who does what'}</h2>
        <div className="table-scroll">
          <table className="responsibility-table">
            <caption className="sr-only">
              {it
                ? 'Passaggi dello sviluppo e responsabilità'
                : 'Development stages and responsibilities'}
            </caption>
            <thead>
              <tr>
                {(it
                  ? ['Passaggio', 'Chi lo compie', 'Dove si vede']
                  : ['Stage', 'Who does it', 'Where to see it']
                ).map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(it ? italianRows : englishRows).map((row, index) => (
                <tr key={index}>
                  <th scope="row">
                    <CanonicalCell value={row[0]} />
                  </th>
                  <td>
                    <CanonicalCell value={row[1]} />
                  </td>
                  <td>
                    <CanonicalCell value={row[2]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="development-principle">
          {it
            ? 'Decido che cosa costruire, come deve funzionare e quali prove mi servono per accettarlo. Gli agenti scrivono gran parte del codice.'
            : 'I decide what to build, how it should work and what evidence I need to accept it. The agents write much of the code.'}
        </p>
        <details>
          <summary>
            {it
              ? 'Principi dell’autore ed attribuzione'
              : 'Author’s principles and attribution'}
          </summary>
          <ul className="development-principles">
            {(it
              ? [
                  'Prima l’intento, poi il codice.',
                  'Prove sul comportamento osservabile. Ciò che non è verificato si dichiara.',
                  'Un problema per PR, con uno scopo riconoscibile.',
                  'Locale prima di tutto, senza dati reali di pazienti nel repository.',
                  'Il medico deve capire azioni e conseguenze.',
                  'Fra due soluzioni corrette si sceglie la più semplice.',
                ]
              : [
                  'Intent before code.',
                  'Evidence of observable behaviour. Unverified work is declared.',
                  'One problem per PR, with a recognisable purpose.',
                  'Local first, without real patient data in the repository.',
                  'Physicians must understand actions and consequences.',
                  'Of two correct solutions, choose the simpler one.',
                ]
            ).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p>
            {it
              ? 'Dal 6 novembre 2026 i commit scritti con agenti indicano il modello in Co-Authored-By, e le PR riportano modello e strumento. Nei commit precedenti il modello non compare sempre. Quando riprendo idee o codice altrui indico fonte e licenza. Test e review automatiche non decidono al mio posto e non equivalgono a una validazione clinica.'
              : 'Since 6 November 2026, agent-written commits name the model in Co-Authored-By and PRs list both model and tool. Earlier commits do not always include the model. When I reuse someone else’s ideas or code, I note the source and licence. Automated tests and reviews do not make decisions for me and do not amount to clinical validation.'}
          </p>
        </details>
      </section>
      <section className="development-consumption" id="consumi">
        <h2>{it ? 'Consumi dei modelli' : 'Model usage'}</h2>
        <p>
          {it
            ? 'Nello storico compaiono anche Claude Mythos 5.2 e GPT Daybreak Blue, usati per le verifiche di sicurezza. I token sono attribuiti ai checkout verificati del progetto, con copertura parziale: le tabelle mostrano identificatori e periodi registrati.'
            : 'The log also includes Claude Mythos 5.2 and GPT Daybreak Blue, used for security checks. Tokens are attributed to verified project checkouts with partial coverage; the tables give the recorded identifiers and dates.'}
        </p>
        <details>
          <summary>
            {it ? 'Mythos e Daybreak Blue' : 'Mythos and Daybreak Blue'}
          </summary>
          <p>
            {it
              ? 'Anthropic concede Mythos 5.2 tramite il Cyber Verification Program alle organizzazioni ammesse. Daybreak Blue è il livello di accesso OpenAI per lavoro difensivo autorizzato: riduce i rifiuti sui modelli supportati mantenendo le altre protezioni. Nello storico figura con l’alias gpt-daybreak-blue-latest.'
              : 'Anthropic makes Mythos 5.2 available to approved organisations through the Cyber Verification Program. Daybreak Blue is OpenAI’s tier for authorised defensive work: it lowers refusals on supported models while keeping other safeguards in place. The history logs it under the alias gpt-daybreak-blue-latest.'}
          </p>
          <p>
            <a href="https://www.anthropic.com/news/cyber-verification-program">
              Anthropic Cyber Verification Program
            </a>
            {' · '}
            <a href="https://www.anthropic.com/claude/mythos">
              Claude Mythos 5.2
            </a>
            {' · '}
            <a href="https://help.openai.com/en/articles/20001258-openai-daybreak-trusted-access-for-cyber-overview">
              OpenAI Daybreak Blue
            </a>
          </p>
        </details>
        <UsageChart locale={locale} source={source} />
      </section>
      <section className="development-map" id="mappa">
        <h2 id="_R_3idi_-panel">{it ? 'Mappa del codice' : 'Code map'}</h2>
        <p className="section-intro">
          {it
            ? 'Cinque gesti seguiti passo per passo, con la riga di codice di ciascuno, e quindici aree con il loro stato.'
            : 'Five everyday actions followed step by step, each with its line of code, plus fifteen areas and their status.'}{' '}
          <a href={it ? '/mappa' : '/en/map'}>
            {it ? 'Apri la mappa' : 'Open the map'}
          </a>
        </p>
      </section>
      <section className="development-credits" id="crediti">
        <h2>{it ? 'Crediti e fonti' : 'Credits and sources'}</h2>
        <p>
          {it
            ? 'T3 Code ha ispirato la dichiarazione dello sviluppo con agenti, il modello di PR e la regola di valutare le prove.'
            : 'T3 Code inspired the agent-assisted development disclosure, the PR template and the practice of evaluating evidence.'}{' '}
          <a href="https://github.com/pingdotgg/t3code">T3 Code ↗</a> ·{' '}
          <a
            href={`${provenance.repository}/blob/${provenance.revision}/CREDITS.md`}
          >
            {it ? 'Crediti canonici di MediFlow' : 'Canonical MediFlow credits'}{' '}
            ↗
          </a>
        </p>
        <AtlasCredits locale={locale} />
      </section>
    </SiteShell>
  );
}
