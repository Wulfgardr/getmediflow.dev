import type { Metadata } from 'next';
import RepoMap from '../../repo-map';
export const metadata: Metadata = {
  title: 'MediFlow · Code map',
  description:
    'Explore the MediFlow code, its functions and the documentation for the stated version.',
  alternates: {
    canonical: 'https://getmediflow.dev/en/map',
    languages: {
      it: 'https://getmediflow.dev/mappa',
      en: 'https://getmediflow.dev/en/map',
    },
  },
};
export default function Page() {
  return <RepoMap locale="en" />;
}
