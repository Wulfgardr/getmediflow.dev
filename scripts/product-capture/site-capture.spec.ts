import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { bootstrapUnlockedSession, unlockIfNeeded } from '../e2e/utils';
import { createSitePatient, unlockSyntheticSheet } from './site-patient';

const output = process.env.SITE_CAPTURE_OUTPUT!;
const people = [
  {
    firstName: 'Elena',
    lastName: 'Moretti',
    birthDate: '1959-03-12',
    visits: [
      [
        1,
        'Condizioni generali buone. Pressione 138/84 da seduta, 136/82 dopo cinque minuti. Terapia confermata. Prossimo controllo fra tre mesi.',
      ],
      [
        40,
        'Rivista la documentazione portata alla visita. Concordato il prossimo controllo.',
      ],
    ],
  },
  {
    firstName: 'Giovanni',
    lastName: 'Ferri',
    birthDate: '1948-07-02',
    visits: [
      [
        2,
        'Condizioni generali buone. Saturazione 93% in aria ambiente, murmure ridotto alle basi. Terapia confermata. Prossimo controllo fra tre mesi.',
      ],
    ],
  },
  {
    firstName: 'Lucia',
    lastName: 'Bassi',
    birthDate: '1952-11-20',
    visits: [
      [
        3,
        'Condizioni generali discrete. Dolore all’anca destra dopo il cammino, 4 su 10. Terapia confermata.',
      ],
    ],
  },
] as const;

async function shot(page: Page, info: TestInfo, name: string, route: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  const folder = path.join(output, info.project.name);
  mkdirSync(folder, { recursive: true });
  await page.screenshot({
    path: path.join(folder, `${name}.png`),
    animations: 'disabled',
    caret: 'hide',
  });
  writeFileSync(
    path.join(folder, `${name}.json`),
    JSON.stringify({ route, capturedAt: new Date().toISOString() }),
  );
}

async function openView(page: Page, destination: string, pin: string) {
  await page.goto(destination);
  const workspace = page.getByRole('navigation', {
    name: 'Navigazione principale',
    exact: true,
  });
  const locked = page.getByRole('heading', {
    name: 'Sblocca MediFlow',
    exact: true,
  });
  await expect(locked.or(workspace).first()).toBeVisible();
  if (await locked.isVisible()) await unlockIfNeeded(page, pin);
  await expect(workspace).toBeVisible();
}

test('site captures', async ({ page, baseURL }, info) => {
  const pin = process.env.E2E_PIN ?? '1234';
  const viewport = page.viewportSize();
  const wideSetup = viewport && viewport.width < 1024 && unlockSyntheticSheet;
  if (wideSetup) await page.setViewportSize({ width: 1440, height: 900 });
  const sheet = unlockSyntheticSheet
    ? await unlockSyntheticSheet(page, baseURL)
    : null;
  if (wideSetup) await page.setViewportSize(viewport);
  if (!sheet) {
    await bootstrapUnlockedSession(page, pin, {
      displayName: 'Dott. Sintetico',
      ambulatoryName: 'Ambulatorio di prova',
    });
  }
  const revision = await page.evaluate(
    async () =>
      (await (await fetch('/api/system/revision')).json()).revision as string,
  );
  writeFileSync(path.join(output, 'revision.txt'), revision);
  const fixture = path.join(output, 'fixture.json');
  const ids: string[] = existsSync(fixture)
    ? JSON.parse(readFileSync(fixture, 'utf8'))
    : [];
  if (!ids.length) {
    for (const person of people) {
      const id = await page.evaluate(
        async (body) => {
          const response = await fetch('/api/patients', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          if (!response.ok)
            throw new Error(`Fixture paziente: ${response.status}`);
          return (await response.json()).id as string;
        },
        {
          firstName: person.firstName,
          lastName: person.lastName,
          taxCode: `SYN${person.lastName.toUpperCase()}`.padEnd(16, 'X'),
          birthDate: `${person.birthDate}T00:00:00.000Z`,
          diagnoses: [],
        },
      );
      ids.push(id);
    }
    const db = new Database(
      path.join(process.env.MEDIFLOW_DATA_DIR!, 'medical.db'),
    );
    try {
      const now = Math.floor(Date.now() / 1000);
      people.forEach((person, index) =>
        person.visits.forEach(([days, content], visit) =>
          db
            .prepare(
              'INSERT INTO entries(id,patient_id,type,date,content) VALUES (?,?,?,?,?)',
            )
            .run(
              `${ids[index]}-v${visit}`,
              ids[index],
              'visit',
              now - days * 86400,
              content,
            ),
        ),
      );
      db.prepare(
        'INSERT INTO therapies(id,patient_id,drug_name,dosage,status,start_date) VALUES (?,?,?,?,?,?)',
      ).run(
        `${ids[0]}-t1`,
        ids[0],
        'Ramipril 5 mg',
        '1 compressa al mattino',
        'active',
        now - 86400 * 200,
      );
    } finally {
      db.close();
    }
    writeFileSync(fixture, JSON.stringify(ids));
  }
  await openView(page, '/?area=diario', pin);
  await expect(page.getByText(people[0].visits[0][1]).first()).toBeVisible();
  await shot(page, info, 'diario', '/?area=diario');
  const richSample = !!sheet;
  let recordId = ids[0];
  if (sheet && createSitePatient) {
    const file = path.join(output, 'scheda-sintetica.json');
    if (existsSync(file)) {
      recordId = JSON.parse(readFileSync(file, 'utf8')).patientId;
    } else {
      recordId = (await createSitePatient(sheet)).id;
      writeFileSync(file, JSON.stringify({ patientId: recordId }));
    }
  }
  await openView(page, `/patients/${recordId}/modules`, pin);
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText(
    richSample ? 'Pisano Laura' : people[0].lastName,
  );
  if (sheet && createSitePatient) {
    const comparison = page.getByRole('region', {
      name: 'Variazioni dall’ultima visita',
    });
    const medicine = comparison
      .locator('details')
      .filter({ has: page.locator('summary', { hasText: 'Spironolattone' }) });
    await expect(medicine).toHaveCount(1);
    if (!(await medicine.evaluate((el: HTMLDetailsElement) => el.open)))
      await medicine.locator('summary').click();
    await expect(page.getByText('ADI attiva', { exact: true })).toBeVisible();
  }
  await shot(page, info, 'scheda', '/patients/<sintetico>/modules');
  const editor = page.getByRole('textbox', {
    name: 'Scrivi la visita',
    exact: true,
  });
  const button = page.getByRole('button', { name: 'Nuova voce', exact: true });
  const link = page.getByRole('link', { name: 'Nuova voce', exact: true });
  await editor.or(button).or(link).first().click({ timeout: 12_000 });
  const form = page.getByRole('form', { name: 'Nuova voce clinica' });
  await expect(form).toBeVisible();
  const note = form.locator('[contenteditable="true"]').first();
  await note.fill('Rivista la documentazione portata alla visita.');
  await note.press('End');
  await note.press('Shift+Enter');
  await note.pressSequentially('Concordare il prossimo controllo e completare');
  await note.press('Shift+Enter');
  await note.pressSequentially('la riconciliazione delle terapie.');
  await form.getByText('Resoconto clinico', { exact: true }).click();
  await expect(note).toContainText('la riconciliazione delle terapie.');
  await shot(
    page,
    info,
    'nuova-voce',
    '/patients/<sintetico>/modules · Nuova voce',
  );
});
