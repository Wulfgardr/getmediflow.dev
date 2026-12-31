/* eslint-disable jsx-a11y/prefer-tag-over-role -- An inline SVG chart needs its image role and accessible description. */
import usage from '../public/development/usage.json';
import type { Locale } from './mediflow-copy';

export default function UsageChart({
  locale,
  source,
}: {
  locale: Locale;
  source: string;
}) {
  const it = locale === 'it';
  const number = (value: number) =>
    value.toLocaleString(it ? 'it-IT' : 'en-GB');
  const months = [
    ...new Set(usage.history.map((row) => row.date.slice(0, 7))),
  ].sort();
  const providers = [...new Set(usage.history.map((row) => row.provider))];
  const values = months.map((month) =>
    providers.map((provider) =>
      usage.history
        .filter(
          (row) => row.date.startsWith(month) && row.provider === provider,
        )
        .reduce((sum, row) => sum + row.tokens, 0),
    ),
  );
  const monthName = (month: string, style: 'long' | 'short') =>
    new Date(`${month}-01T12:00:00Z`).toLocaleDateString(
      it ? 'it-IT' : 'en-GB',
      { month: style, timeZone: 'UTC' },
    );
  const firstMonth = months[0];
  const lastMonth = months[months.length - 1];
  const snapshot = new Date(`${usage.snapshotDate}T12:00:00Z`);
  const monthEnd = new Date(snapshot);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
  const lastDay = monthEnd.getUTCDate();
  const partialMonth =
    usage.snapshotDate.slice(0, 7) === lastMonth &&
    snapshot.getUTCDate() < lastDay
      ? lastMonth
      : null;
  const snapshotLabel = snapshot.toLocaleDateString(
    it ? 'it-IT' : 'en-GB',
    { dateStyle: 'long', timeZone: 'UTC' },
  );
  const year = lastMonth.slice(0, 4);
  const step = 815 / months.length;
  const barWidth = Math.min(52, step * 0.6);
  const max =
    Math.ceil(
      Math.max(...values.map((row) => row.reduce((a, b) => a + b, 0))) / 2e9,
    ) * 2e9;
  const total = usage.environments.reduce(
    (sum, row) => sum + row.totalTokens,
    0,
  );
  const models = [...new Set(usage.history.map((row) => row.model))]
    .map((model) => ({
      model,
      tokens: usage.history
        .filter((row) => row.model === model)
        .reduce((sum, row) => sum + row.tokens, 0),
    }))
    .sort((a, b) => b.tokens - a.tokens);
  const effort = [
    ...new Set(
      usage.effort.map((row) => `${row.provider}|${row.model}|${row.effort}`),
    ),
  ]
    .map((key) => {
      const [provider, model, level] = key.split('|');
      return {
        provider,
        model,
        level,
        tokens: usage.effort
          .filter(
            (row) =>
              row.provider === provider &&
              row.model === model &&
              row.effort === level,
          )
          .reduce((sum, row) => sum + row.tokens, 0),
      };
    })
    .sort((a, b) => b.tokens - a.tokens);
  return (
    <div className="usage" data-usage-snapshot={usage.snapshotDate}>
      <div className="usage-heading">
        <div>
          <p className="eyebrow">
            {it ? 'Snapshot' : 'Snapshot'} {usage.snapshotDate}
          </p>
          <p className="usage-total">
            {number(total)}
            <span>{it ? 'token registrati' : 'recorded tokens'}</span>
          </p>
        </div>
        <p>
          {it
            ? 'Contesto elaborato per sviluppare MediFlow, cache compresa. Copertura parziale in entrambi gli ambienti.'
            : 'Context processed while building MediFlow, cache included. Partial coverage in both environments.'}
        </p>
      </div>
      <figure className="usage-figure">
        <svg
          viewBox="0 0 900 350"
          role="img"
          aria-labelledby="usage-title usage-description"
          data-usage-chart
        >
          <title id="usage-title">
            {it
              ? 'Token mensili per provider dedotto'
              : 'Monthly tokens by inferred provider'}
          </title>
          <desc id="usage-description">
            {it
              ? `Da ${monthName(firstMonth, 'long')} a ${monthName(lastMonth, 'long')} ${year}${partialMonth ? `, ${monthName(partialMonth, 'long')} è parziale` : ''}. I valori esatti sono nella tabella seguente.`
              : `${monthName(firstMonth, 'long')} to ${monthName(lastMonth, 'long')} ${year}${partialMonth ? `, ${monthName(partialMonth, 'long')} is partial` : ''}. Exact values are in the table below.`}
          </desc>
          {Array.from({ length: 5 }, (_, index) => (
            <g key={index}>
              <line
                x1="65"
                y1={280 - index * 60}
                x2="880"
                y2={280 - index * 60}
                className="usage-grid"
              />
              <text
                x="55"
                y={285 - index * 60}
                textAnchor="end"
                className="usage-axis"
              >
                {number(((max / 1e9) * index) / 4)}
              </text>
            </g>
          ))}
          <text x="65" y="27" className="usage-axis">
            {it ? 'Miliardi di token' : 'Billions of tokens'}
          </text>
          {values.map((row, index) => {
            let bottom = 280;
            return (
              <g key={months[index]}>
                {row.map((value, j) => {
                  const height = (value / max) * 240;
                  bottom -= height;
                  return (
                    <rect
                      key={providers[j]}
                      x={65 + index * step + (step - barWidth) / 2}
                      y={bottom}
                      width={barWidth}
                      height={height}
                      className={`usage-provider-${j}`}
                    >
                      <title>{`${months[index]} · ${providers[j]}: ${number(value)}`}</title>
                    </rect>
                  );
                })}
                <text
                  x={65 + index * step + step / 2}
                  y="306"
                  textAnchor="middle"
                  className="usage-axis"
                >
                  {monthName(months[index], 'short')}
                </text>
              </g>
            );
          })}
        </svg>
        <figcaption>
          <span className="usage-legend">
            {providers.map((provider, index) => (
              <span key={provider}>
                <i className={`usage-provider-${index}`} />
                {provider}
              </span>
            ))}
          </span>
          {it
            ? `${year}${partialMonth ? ` · ${monthName(partialMonth, 'long')} parziale` : ''} · provider dedotto dal nome del modello`
            : `${year}${partialMonth ? ` · ${monthName(partialMonth, 'long')} partial` : ''} · provider inferred from the model name`}
        </figcaption>
      </figure>
      <details className="usage-exact">
        <summary>
          {it
            ? 'Valori esatti per mese e provider'
            : 'Exact values by month and provider'}
        </summary>
        <div className="table-scroll">
          <table>
            <caption>
              {it
                ? 'Token registrati, cache inclusa'
                : 'Recorded tokens, cache included'}
            </caption>
            <thead>
              <tr>
                <th scope="col">{it ? 'Mese' : 'Month'}</th>
                {providers.map((provider) => (
                  <th scope="col" key={provider}>
                    {provider}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((month, i) => (
                <tr key={month}>
                  <th scope="row">{month}</th>
                  {values[i].map((value, j) => (
                    <td key={providers[j]}>{number(value)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div className="usage-limits">
        <p>
          {it
            ? 'Riguardano solo checkout verificati di MediFlow: altri progetti ed attribuzioni incerte restano fuori. Una sessione mista può includere attività di contorno, e i numeri non sono divisi per release, PR o commit.'
            : 'These records cover verified MediFlow checkouts only; other projects and uncertain attribution are excluded. A mixed session can still include side tasks, and totals are not split by release, PR or commit.'}
        </p>
        <p>
          {it
            ? 'I token non misurano spesa, quota dell’abbonamento, volume di codice o qualità: lo stesso contesto riutilizzato può essere contato più volte. Il provider è dedotto dal nome del modello, non certifica endpoint, fatturazione o modello reale dietro un alias.'
            : 'Tokens do not measure cost, subscription quota, code volume or quality: reused context can be counted repeatedly. The provider is inferred from the model identifier and does not verify endpoints, billing or what sits behind an alias.'}
        </p>
      </div>
      <details>
        <summary>
          {it ? 'Fonti, copertura e modelli' : 'Sources, coverage and models'}
        </summary>
        <div className="table-scroll">
          <table>
            <caption>
              {it
                ? 'Ambienti che registrano i consumi, distinti dai provider'
                : 'Recording environments, separate from providers'}
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  {it ? 'Ambiente e fonte' : 'Environment and source'}
                </th>
                <th scope="col">{it ? 'Periodo' : 'Period'}</th>
                <th scope="col">Token</th>
                <th scope="col">
                  {it ? 'Cache letta, inclusa' : 'Cache read, included'}
                </th>
              </tr>
            </thead>
            <tbody>
              {usage.environments.map((env) => (
                <tr key={env.environment}>
                  <th scope="row">
                    {env.environment === 'codex' ? 'Codex' : 'Claude Code'}
                    <small>{env.source}</small>
                  </th>
                  <td>
                    {env.from} → {env.to}
                    <small>
                      {it ? 'Copertura parziale' : 'Partial coverage'}
                    </small>
                  </td>
                  <td>{number(env.totalTokens)}</td>
                  <td>{number(env.cacheReadTokens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="source-note">
          {it
            ? `Snapshot del ${snapshotLabel}. Le somme tornano, ma non garantiscono completezza storica, e giorni senza record non provano assenza di lavoro. Fra ambienti che delegano i conteggi possono sovrapporsi: il totale riporta registrazioni, non consumo fatturato.`
            : `Snapshot from ${snapshotLabel}. Totals reconcile, yet do not prove historical completeness, and empty days do not mean no work happened. Counts across delegating environments can overlap: the total reflects logs, not billed usage.`}
        </p>
        <div className="table-scroll">
          <table>
            <caption>
              {it
                ? 'Storico principale per identificatore modello'
                : 'Main history by model identifier'}
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  {it ? 'Modello registrato' : 'Recorded model'}
                </th>
                <th scope="col">Token</th>
              </tr>
            </thead>
            <tbody>
              {models.map((row) => (
                <tr key={row.model}>
                  <th scope="row">
                    <code>{row.model}</code>
                  </th>
                  <td>{number(row.tokens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>
          {it
            ? 'Effort registrato: serie separata e parziale'
            : 'Recorded effort: separate, partial series'}
        </summary>
        <p>
          {it
            ? `Dal ${usage.effortSource.from} al ${usage.effortSource.to}: ${number(usage.effortSource.totalTokens)} token in ${number(usage.effortSource.responseRecords)} risposte Codex. ${usage.effortSource.missingFiles} file indicizzati mancanti. Questa serie non si somma allo storico e non lo suddivide.`
            : `From ${usage.effortSource.from} to ${usage.effortSource.to}: ${number(usage.effortSource.totalTokens)} tokens in ${number(usage.effortSource.responseRecords)} Codex responses. ${usage.effortSource.missingFiles} indexed files missing. This series is not added to the history and does not subdivide it.`}
        </p>
        <p className="source-note">
          {it
            ? 'Effort indica il livello di ragionamento registrato nel contesto della risposta, non lo sforzo effettivo o la qualità. Livelli di modelli diversi non sono equivalenti. “Non registrato” indica un dato mancante. Non viene ricostruito l’effort di Claude Code o delle altre registrazioni.'
            : 'Effort is the reasoning level recorded in the response context, not actual work or quality. Levels from different models are not equivalent. “Not recorded” means missing data. No effort is reconstructed for Claude Code or other records.'}
        </p>
        <div className="table-scroll">
          <table>
            <caption>
              {it
                ? 'Provider, modello ed effort della serie separata'
                : 'Provider, model and effort in the separate series'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Provider</th>
                <th scope="col">{it ? 'Modello' : 'Model'}</th>
                <th scope="col">Effort</th>
                <th scope="col">Token</th>
              </tr>
            </thead>
            <tbody>
              {effort.map((row) => (
                <tr key={`${row.model}-${row.level}`}>
                  <td>
                    {row.provider === 'Unknown'
                      ? it
                        ? 'Non determinato'
                        : 'Undetermined'
                      : row.provider}
                  </td>
                  <th scope="row">
                    <code>{row.model}</code>
                  </th>
                  <td>
                    {row.level === 'unknown'
                      ? it
                        ? 'Non registrato'
                        : 'Not recorded'
                      : row.level}
                  </td>
                  <td>{number(row.tokens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="source-note">
        <a href="/development/usage.json" download>
          {it ? 'Dataset pubblico JSON' : 'Public JSON dataset'} ↗
        </a>{' '}
        ·{' '}
        <a href={source}>
          {it
            ? 'Metodo, tabelle e limiti nel repository'
            : 'Method, tables and limits in the repository'}{' '}
          ↗
        </a>
      </p>
    </div>
  );
}
