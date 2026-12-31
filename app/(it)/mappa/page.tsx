import type { Metadata } from 'next';
import RepoMap from '../../repo-map';
export const metadata: Metadata = {
  title: 'MediFlow · Mappa del codice',
  description:
    'Esplora il codice di MediFlow, le sue funzioni e la documentazione della versione indicata.',
  alternates: {
    canonical: 'https://getmediflow.dev/mappa',
    languages: {
      it: 'https://getmediflow.dev/mappa',
      en: 'https://getmediflow.dev/en/map',
    },
  },
};
export default function Page() {
  return <RepoMap locale="it" />;
}
