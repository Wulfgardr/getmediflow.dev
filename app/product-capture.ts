import visita from '../public/visita/provenance.json';
import { release } from './release-state';
import { captureViews } from './capture-views.mjs';

const [diario] = visita.assets;

export const diaryCapture = {
  view: captureViews[diario.view as keyof typeof captureViews],
  themes: visita.assets.map((asset) => {
    const detail = visita.derivatives.find(
      (item) => item.source === asset.file,
    );
    if (!detail) throw new Error(`Manca il dettaglio di ${asset.file}`);
    return {
      theme: asset.theme,
      src: asset.file.replace('..', ''),
      width: asset.width,
      height: asset.height,
      detail: {
        src: `/visita/${detail.file}`,
        width: detail.width,
        height: detail.height,
        alt: detail.alt,
      },
    };
  }),
  commit: diario.sourceCommit.slice(0, 8),
  isRelease:
    release.stage === 'published' && diario.sourceCommit === release.revision,
  date: {
    it: new Intl.DateTimeFormat('it-IT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Rome',
    }).format(new Date(diario.capturedAt)),
    en: new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Rome',
    }).format(new Date(diario.capturedAt)),
  },
};
