import state from '../public/product/release.json';

type Common = {
  revision: string;
  published: string;
  publishedUrl: string;
  superseded: string[];
  upgradeFrom: string;
  upgradeFromUrl: string;
  schema: { source: string; from: number; to: number };
  app: { source: string; version: string; build: number };
};

type ReleaseState =
  | (Common & { stage: 'candidate'; upcoming: string | null })
  | (Common & { stage: 'published'; upcoming: null });

export const release = state as ReleaseState;

export const releaseStatus = {
  it:
    release.stage === 'published'
      ? `È disponibile la versione ${release.published}.`
      : `La versione disponibile è la ${release.published}. La prossima è in sviluppo${release.upcoming ? ` (${release.upcoming})` : ''}.`,
  en:
    release.stage === 'published'
      ? `Version ${release.published} is available.`
      : `Version ${release.published} is out. The next release is in development${release.upcoming ? ` (${release.upcoming})` : ''}.`,
};

export const releaseSummary = {
  it:
    release.stage === 'published'
      ? `MediFlow: ${release.published} pubblicata.`
      : `MediFlow: ${release.published} pubblicata, prossima versione in lavorazione.`,
  en:
    release.stage === 'published'
      ? `MediFlow: ${release.published} published.`
      : `MediFlow: ${release.published} out, next release in development.`,
};
