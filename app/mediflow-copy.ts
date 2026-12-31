export const repository = 'https://github.com/Wulfgardr/mediflow';

export type Locale = 'it' | 'en';

export const measurementsRegisterUrl = (revision: string) =>
  `https://github.com/Wulfgardr/mediflow/blob/${revision}/docs/quality/intelligence/registro-0.9.1.json`;

export const pullUrl = (number: number) =>
  `https://github.com/Wulfgardr/mediflow/pull/${number}`;

type SiteCopy = {
  nav: Record<'release' | 'map' | 'simulation', string>;
  footer: { text: string };
};

export const copy: Record<Locale, SiteCopy> = {
  it: {
    nav: {
      release: 'Novità',
      map: 'Mappa',
      simulation: 'Prova',
    },
    footer: {
      text: 'MediFlow è gratuito. Hardware, modelli e servizi di terzi possono avere costi propri.',
    },
  },
  en: {
    nav: {
      release: 'Releases',
      map: 'Map',
      simulation: 'Try it',
    },
    footer: {
      text: 'MediFlow is free. Hardware, models and third-party services may have their own costs.',
    },
  },
};
