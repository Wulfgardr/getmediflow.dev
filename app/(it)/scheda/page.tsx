import type { Metadata } from 'next';
import SchedaReale from '../../schedario/scheda';

export const metadata: Metadata = {
  title: 'MediFlow · La scheda',
  description:
    'Dalla visita agli esami, fino alla telefonata del 23 dicembre. Schermate di MediFlow con un caso inventato.',
  alternates: {
    canonical: 'https://getmediflow.dev/scheda',
    languages: {
      it: 'https://getmediflow.dev/scheda',
      en: 'https://getmediflow.dev/en/record',
    },
  },
};
export default function Page() {
  return <SchedaReale locale="it" />;
}
