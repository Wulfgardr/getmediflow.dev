'use client';

import {
  Activity,
  ArrowLeft,
  CalendarDays,
  HeartPulse,
  History,
  Inbox,
  MoreHorizontal,
  Pill,
  Plus,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { repository, type Locale } from './mediflow-copy';
import { SiteShell } from './site-shell';
import './simulation-tokens.css';
import {
  simulationCase as sample,
  simulationCopy,
  steps,
  type Stage,
  type Step,
} from './simulation-copy';

const areas = [
  { name: 'today', Icon: CalendarDays },
  { name: 'patients', Icon: Users },
  { name: 'inbox', Icon: Inbox },
  { name: 'settings', Icon: Settings },
] as const;

function AreaList({
  items,
  labels,
}: {
  items: readonly (typeof areas)[number][];
  labels: Record<(typeof areas)[number]['name'], string>;
}) {
  return (
    <ul>
      {items.map(({ name, Icon }) => (
        <li key={name}>
          <span aria-current={name === 'patients' ? 'page' : undefined}>
            <Icon size={15} aria-hidden="true" />
            {labels[name]}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function Simulation({
  locale,
  revision,
}: {
  locale: Locale;
  revision: string;
}) {
  const copy = simulationCopy[locale];
  const [stage, setStage] = useState<Stage>('record');
  const [draft, setDraft] = useState(copy.initialDraft);
  const [recorded, setRecorded] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const newEntry = useRef<HTMLButtonElement>(null);
  const hasDraft = draft.trim().length > 0;
  const step: Step | null = stage === 'record' ? null : stage;
  const diaryCount = sample.diary.length + (recorded === null ? 0 : 1);
  const shown = step === 'registered' ? (recorded ?? '') : draft;

  function goTo(next: Step) {
    if (next === 'registered') setRecorded(draft);
    setStage(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function close() {
    if (stage === 'registered') setDraft(copy.initialDraft);
    setStage('record');
    requestAnimationFrame(() => newEntry.current?.focus());
  }

  function restart() {
    setRecorded(null);
    setDraft(copy.initialDraft);
    setStage('record');
    requestAnimationFrame(() => newEntry.current?.focus());
  }

  const drug = (name: string) => {
    const [first, ...rest] = name.split(' ');
    return (
      <>
        <strong>{first}</strong> {rest.join(' ')}
      </>
    );
  };

  const changed = (
    <section
      className="sim-island sim-changed"
      aria-label={copy.sinceLastVisit}
    >
      <header>
        <History size={16} aria-hidden="true" />
        <h3>{copy.sinceLastVisit}</h3>
        <span>
          {sample.lastVisit.date} → {copy.today}
        </span>
      </header>
      <p className="sim-chips">
        <span data-tone="warm">{copy.chips[0]}</span>
        <span data-tone="alert">{copy.chips[1]}</span>
        <span>{copy.chips[2]}</span>
      </p>
      <p className="sim-day">{copy.days[0]}</p>
      <details className="sim-variation" open>
        <summary>
          <span>{drug(sample.suspended.name)}</span>
          <span className="sim-badge" data-tone="warm">
            {copy.suspended}
          </span>
        </summary>
        <dl>
          <dt>{copy.detail.current}</dt>
          <dd>{copy.suspended}</dd>
          <dt>{copy.detail.before}</dt>
          <dd>{copy.detail.beforeValue}</dd>
          <dt>{copy.detail.note}</dt>
          <dd>{sample.suspended.indication}</dd>
          <dt>{copy.detail.sameDay}</dt>
          <dd className="sim-links">
            {copy.detail.sameDayLinks.map((item, index) => (
              <a href={'#' + sample.diary[index].kind} key={item}>
                {item}
              </a>
            ))}
          </dd>
        </dl>
      </details>
      <p className="sim-line">
        <span>{drug(sample.therapies[0].name)}</span>
        <span className="sim-badge" data-tone="warm">
          {copy.updated}
        </span>
      </p>
      <p className="sim-day">{copy.days[1]}</p>
      <p className="sim-line">
        <span>
          <strong>{sample.potassium.label}</strong>{' '}
          <span className="sim-quiet">{sample.potassium.value}</span>
        </span>
        <span className="sim-badge" data-tone="alert">
          {copy.outOfRange}
        </span>
      </p>
    </section>
  );

  const diary = (
    <section className="sim-island" aria-label={copy.diaryTitle}>
      <header>
        <h3>{copy.diaryTitle}</h3>
        <span>{copy.entries(diaryCount)}</span>
      </header>
      <ol className="sim-diary" id="diary">
        {recorded !== null && (
          <li className="sim-fresh">
            <span>{copy.now}</span>
            <div>
              <strong>{copy.kinds.visit}</strong>
              <p>{recorded.trim() ? recorded : copy.emptyDraft}</p>
              <small>
                {copy.recordedBy} {sample.user.name}
              </small>
            </div>
          </li>
        )}
        {sample.diary.map((entry) => (
          <li key={entry.kind} id={entry.kind} tabIndex={-1}>
            <span>
              {entry.day}
              <br />
              {entry.time}
            </span>
            <div>
              <strong>{copy.kinds[entry.kind]}</strong>
              <p>{entry[locale]}</p>
              <small>
                {copy.recordedBy} {entry.author}
              </small>
            </div>
          </li>
        ))}
      </ol>
      {!step && (
        <a className="sim-after" href="#new-entry">
          {copy.write} <span aria-hidden="true">↑</span>
        </a>
      )}
    </section>
  );

  return (
    <SiteShell locale={locale} page="simulation">
      <section className="explorer-intro simulation-intro">
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
        <p className="sim-jump">
          <a href={step ? '#simulation-step' : '#new-entry'}>{copy.write}</a>
          {(!step || step === 'registered') && (
            <>
              {' '}
              · <a href="#diary">{copy.goToDiary}</a>
            </>
          )}
        </p>
      </section>
      <section className="simulation-workspace" aria-label={copy.title}>
        <div className="simulation-device">
          <div className="device-bar">
            <span className="device-dot" aria-hidden="true" />
            MediFlow
            <span>{copy.example}</span>
          </div>
          <div className="simulation-desktop">
            <aside className="simulation-sidebar">
              <p className="sim-brand">
                <span aria-hidden="true">•••</span> MediFlow
              </p>
              <p className="sim-search">
                <Search size={14} aria-hidden="true" />
                {copy.search}
                <kbd>⌘K</kbd>
              </p>
              <AreaList items={areas} labels={copy.areas} />
              <p className="sim-user">
                <span>
                  <strong>{sample.user.name}</strong>
                  {sample.user.ambulatory}
                </span>
              </p>
            </aside>
            <div className="simulation-screen" data-stage={stage}>
              <div className="sim-record-header">
                <div>
                  <p className="sim-breadcrumb">{copy.breadcrumb}</p>
                  <p className="sim-name">{sample.patient.name}</p>
                  <p className="sim-meta">
                    {copy.meta[0]} · {copy.meta[1]} {sample.patient.birthDate} ·{' '}
                    {copy.meta[2]} {sample.patient.exemptions}
                  </p>
                  <p className="sim-chips">
                    <span data-tone="alert">
                      ▲ {copy.allergy}: {sample.patient.allergy}
                    </span>
                    <span data-tone="green">{copy.adi}</span>
                  </p>
                </div>
                <div className="sim-actions">
                  {step ? (
                    <button className="plain-button" onClick={close}>
                      <ArrowLeft size={16} aria-hidden="true" />
                      <span>{copy.closeEntry}</span>
                    </button>
                  ) : null}
                </div>
              </div>
              {!step && (
                <p className="sim-tabs">
                  <span className="sim-tab-group">
                    {copy.tabs.map((tab, index) => (
                      <span
                        key={tab}
                        data-current={index === 0 ? '' : undefined}
                      >
                        {index === 1
                          ? tab.replace(/\d+$/, String(diaryCount))
                          : tab}
                      </span>
                    ))}
                  </span>
                  <span className="sim-last">
                    {copy.lastVisit} {sample.lastVisit.date} ·{' '}
                    {sample.lastVisit.author}
                  </span>
                </p>
              )}
              {!step && (
                <button
                  id="new-entry"
                  type="button"
                  className="sim-start"
                  ref={newEntry}
                  onClick={() => goTo('write')}
                >
                  <Plus size={18} aria-hidden="true" />
                  <span>{copy.newEntry}</span>
                </button>
              )}
              <div className="sim-columns">
                {!step && (
                  <div className="sim-column sim-stable">
                    <p className="sim-zone">{copy.columns.stable}</p>
                    <section className="sim-island" aria-label={copy.problems}>
                      <header>
                        <HeartPulse size={16} aria-hidden="true" />
                        <h3>{copy.problems}</h3>
                        <span>{copy.problemsCount}</span>
                      </header>
                      <ul className="sim-list">
                        {sample.problems.map((item) => (
                          <li key={item.code}>
                            <strong>{item.name}</strong>
                            <code>{item.code}</code>
                            <small>
                              {copy.since} {item.since}
                            </small>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section className="sim-island" aria-label={copy.therapies}>
                      <header>
                        <Pill size={16} aria-hidden="true" />
                        <h3>{copy.therapies}</h3>
                        <span>{copy.therapiesCount}</span>
                      </header>
                      <ul className="sim-list">
                        {sample.therapies.map((item) => (
                          <li key={item.name}>
                            <span>{drug(item.name)}</span>
                            {item.updated && (
                              <span className="sim-badge" data-tone="warm">
                                {copy.updated}
                              </span>
                            )}
                            <small>{item.dose}</small>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                )}
                <div className="sim-column sim-change">
                  <p className="sim-zone" data-tone="blue">
                    {copy.columns.changed}
                  </p>
                  {changed}
                  {diary}
                </div>
                {step ? (
                  <div className="simulation-sheet" data-step={step}>
                    <ol className="simulation-steps">
                      {steps.map((item, index) => (
                        <li
                          key={item}
                          aria-current={item === step ? 'step' : undefined}
                        >
                          {index + 1} · {copy.stepLabels[item]}
                        </li>
                      ))}
                    </ol>
                    <h2 ref={heading} id="simulation-step" tabIndex={-1}>
                      {copy.composerTitle}
                      <span className="visually-hidden">
                        {' '}
                        · {copy.step} {steps.indexOf(step) + 1} {copy.of}{' '}
                        {steps.length}: {copy.stepLabels[step]}
                      </span>
                    </h2>
                    <p className="sim-fields">
                      <span>
                        {copy.typeLabel} <strong>{copy.typeValue}</strong>
                      </span>
                      <span>
                        {copy.placeLabel} <strong>{copy.placeValue}</strong>
                      </span>
                    </p>
                    {step === 'write' ? (
                      <>
                        <label className="draft-label">
                          <span>
                            {copy.draftLabel}
                            <small>{copy.draftState}</small>
                          </span>
                          <textarea
                            value={draft}
                            maxLength={1200}
                            aria-describedby="simulation-draft-note"
                            onChange={(event) => setDraft(event.target.value)}
                          />
                        </label>
                        <p className="scene-note" id="simulation-draft-note">
                          {copy.draftNote}
                        </p>
                      </>
                    ) : (
                      <blockquote className="simulation-entry">
                        {shown.trim() ? shown : copy.emptyDraft}
                      </blockquote>
                    )}
                    {step === 'review' && (
                      <p className="simulation-note">{copy.confirmation}</p>
                    )}
                    {step === 'registered' && (
                      <>
                        <output className="simulation-status">
                          {copy.registeredStatus}
                        </output>
                        <p className="simulation-note">{copy.registeredNote}</p>
                      </>
                    )}
                    <div className="simulation-controls">
                      {step === 'write' && (
                        <button
                          className="solid-button"
                          onClick={() => goTo('review')}
                        >
                          {copy.review}
                        </button>
                      )}
                      {step === 'review' && (
                        <>
                          <button
                            className="plain-button"
                            onClick={() => goTo('write')}
                          >
                            {copy.previous}
                          </button>
                          <button
                            className="solid-button"
                            disabled={!hasDraft}
                            onClick={() => goTo('registered')}
                          >
                            {copy.register}
                          </button>
                        </>
                      )}
                      {step === 'registered' && (
                        <button className="plain-button" onClick={restart}>
                          {copy.restart}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="sim-column sim-context">
                    <p className="sim-zone">{copy.columns.context}</p>
                    <section className="sim-island" aria-label={copy.essential}>
                      <header>
                        <h3>{copy.essential}</h3>
                      </header>
                      <p>
                        {copy.allergy} · {sample.patient.allergy}
                      </p>
                    </section>
                    <section className="sim-island" aria-label={copy.measures}>
                      <header>
                        <Activity size={16} aria-hidden="true" />
                        <h3>{copy.measures}</h3>
                        <span>{copy.measuresCount}</span>
                      </header>
                      <ul className="sim-list">
                        {sample.measures.map((item) => (
                          <li key={item.code}>
                            <strong>{item.label}</strong>
                            <span
                              className="sim-value"
                              data-high={item.high ? '' : undefined}
                            >
                              {item.high ? '↑ ' : ''}
                              {item.value}
                            </span>
                            <small>{item.date}</small>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section className="sim-island" aria-label={copy.checks}>
                      <header>
                        <h3>{copy.checks}</h3>
                        <span>{copy.checksCount}</span>
                      </header>
                      <p className="sim-quiet">{copy.noChecks}</p>
                    </section>
                    <section className="sim-island" aria-label={copy.documents}>
                      <header>
                        <h3>{copy.documents}</h3>
                      </header>
                      <p className="sim-quiet">{copy.noDocuments}</p>
                    </section>
                  </div>
                )}
              </div>
              <nav className="simulation-tabbar" aria-hidden="true">
                {areas.slice(0, 3).map(({ name, Icon }) => (
                  <span
                    key={name}
                    data-current={name === 'patients' ? '' : undefined}
                  >
                    <Icon size={18} />
                    {copy.areas[name]}
                  </span>
                ))}
                <span>
                  <MoreHorizontal size={18} />
                  {copy.more}
                </span>
              </nav>
            </div>
          </div>
        </div>
        <a
          className="textlink"
          href={`${repository}/blob/${revision}/docs/clinical-write-roster.md`}
        >
          {copy.source} <span aria-hidden="true">↗</span>
        </a>
      </section>
    </SiteShell>
  );
}
