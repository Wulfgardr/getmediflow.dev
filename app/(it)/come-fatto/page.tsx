import type { Metadata } from 'next';
import DevelopmentPage from '../../development-page';
export const metadata: Metadata = {
  title: 'MediFlow · Come è fatto',
  description:
    'Chi decide, chi scrive il codice, i consumi dello sviluppo e la mappa del sistema MediFlow.',
  alternates: {
    canonical: 'https://getmediflow.dev/come-fatto',
    languages: {
      it: 'https://getmediflow.dev/come-fatto',
      en: 'https://getmediflow.dev/en/how-its-made',
    },
  },
};
export default function Page() {
  return <DevelopmentPage locale="it" />;
}
