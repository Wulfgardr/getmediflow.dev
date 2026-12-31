import type { Metadata } from 'next';
import { releaseSummary } from '../../release-state';
import ReleaseNotes from '../../release-notes';
export const metadata: Metadata = {
  title: 'MediFlow · Novità',
  description: releaseSummary.it,
  alternates: {
    canonical: 'https://getmediflow.dev/novita',
    languages: {
      it: 'https://getmediflow.dev/novita',
      en: 'https://getmediflow.dev/en/changes',
    },
  },
};
export default function Page() {
  return <ReleaseNotes locale="it" />;
}
