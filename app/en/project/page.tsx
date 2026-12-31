import type { Metadata } from 'next';
import Progetto from '../../schedario/progetto';

export const metadata: Metadata = {
  title: 'MediFlow · The project',
  description:
    'Why MediFlow was built, where records stay and how to check the code and the limits of the published release.',
  alternates: {
    canonical: 'https://getmediflow.dev/en/project',
    languages: {
      it: 'https://getmediflow.dev/progetto',
      en: 'https://getmediflow.dev/en/project',
    },
  },
};
export default function Page() {
  return <Progetto locale="en" />;
}
