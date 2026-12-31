import type { Metadata } from 'next';
import DevelopmentPage from '../../development-page';
export const metadata: Metadata = {
  title: 'MediFlow · How it is made',
  description:
    'Who decides, who writes the code, development usage and a map of the MediFlow system.',
  alternates: {
    canonical: 'https://getmediflow.dev/en/how-its-made',
    languages: {
      it: 'https://getmediflow.dev/come-fatto',
      en: 'https://getmediflow.dev/en/how-its-made',
    },
  },
};
export default function Page() {
  return <DevelopmentPage locale="en" />;
}
