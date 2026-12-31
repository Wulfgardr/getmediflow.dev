import type { Metadata } from 'next';
import { releaseSummary } from '../../release-state';
import ReleaseNotes from '../../release-notes';
export const metadata: Metadata = {
  title: 'MediFlow · What’s new',
  description: releaseSummary.en,
  alternates: {
    canonical: 'https://getmediflow.dev/en/changes',
    languages: {
      it: 'https://getmediflow.dev/novita',
      en: 'https://getmediflow.dev/en/changes',
    },
  },
};
export default function Page() {
  return <ReleaseNotes locale="en" />;
}
