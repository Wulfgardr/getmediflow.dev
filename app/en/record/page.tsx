import type { Metadata } from 'next';
import SchedaReale from '../../schedario/scheda';

export const metadata: Metadata = {
  title: 'MediFlow · The record',
  description:
    'Follow one fictional patient from a visit to lab results and a phone call on 23 December in MediFlow.',
  alternates: {
    canonical: 'https://getmediflow.dev/en/record',
    languages: {
      it: 'https://getmediflow.dev/scheda',
      en: 'https://getmediflow.dev/en/record',
    },
  },
};
export default function Page() {
  return <SchedaReale locale="en" />;
}
