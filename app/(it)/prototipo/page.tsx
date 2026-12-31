import type { Metadata } from 'next';
import Simulation from '../../simulation';
import { simulationCopy } from '../../simulation-copy';
import data from '../../../public/mappa/atlas.json';
export const metadata: Metadata = {
  title: `MediFlow · ${simulationCopy.it.title}`,
  description: simulationCopy.it.description,
  alternates: {
    canonical: 'https://getmediflow.dev/prototipo',
    languages: {
      it: 'https://getmediflow.dev/prototipo',
      en: 'https://getmediflow.dev/en/simulation',
    },
  },
};
export default function Page() {
  return <Simulation locale="it" revision={data.revision} />;
}
