import type { Metadata } from 'next';
import Progetto from '../../schedario/progetto';

export const metadata: Metadata = {
  title: 'MediFlow · Il progetto',
  description:
    'Perché è nato MediFlow, dove resta l’archivio e come controllare il codice e i limiti della versione pubblicata.',
  alternates: {
    canonical: 'https://getmediflow.dev/progetto',
    languages: {
      it: 'https://getmediflow.dev/progetto',
      en: 'https://getmediflow.dev/en/project',
    },
  },
};
export default function Page() {
  return <Progetto locale="it" />;
}
